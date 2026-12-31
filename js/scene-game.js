/**
 * Main Food Chain Builder gameplay scene.
 * Supports responsive phone-portrait and desktop layouts, drag-and-drop AND tap-to-place,
 * lock-in bounce + sparkles, friendly wrong-card explanations, sun-to-chain energy ball animation,
 * and a celebratory "Well done!" screen with Play Again.
 */
window.GameScene = (function () {
  var cfg = window.FoodChainConfig;

  function shuffleDifferentFromSolved(items) {
    var arr = items.slice();
    for (var attempt = 0; attempt < 10; attempt++) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
      var isSolved = true;
      for (var k = 0; k < arr.length; k++) {
        if (arr[k].order !== k) {
          isSolved = false;
          break;
        }
      }
      if (!isSolved) return arr;
    }
    var swap = arr[0];
    arr[0] = arr[1];
    arr[1] = swap;
    return arr;
  }

  function setContainerHitBox(container, w, h, extraOpts) {
    container.setSize(w, h);
    if (!container.input) {
      var opts = {
        hitArea: new Phaser.Geom.Rectangle(0, 0, w, h),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      };
      if (extraOpts) {
        for (var key in extraOpts) {
          if (Object.prototype.hasOwnProperty.call(extraOpts, key)) {
            opts[key] = extraOpts[key];
          }
        }
      }
      container.setInteractive(opts);
    } else {
      container.input.hitArea.setSize(w, h);
    }
  }

  function GameScene() {
    Phaser.Scene.call(this, { key: 'GameScene' });
  }

  GameScene.prototype = Object.create(Phaser.Scene.prototype);
  GameScene.prototype.constructor = GameScene;

  GameScene.prototype.init = function (data) {
    this.biomeId = (data && data.biomeId) || 'grassland';
  };

  GameScene.prototype.create = function () {
    this.dpr = this.game.registry.get('dpr') || Math.min(window.devicePixelRatio || 1, 2);
    this.level = cfg.getBiomeLevel(this.biomeId);
    this.biome = this.level.biome;
    this.inputLocked = false;
    this.selectedCard = null;
    this.lockedCount = 0;
    this.winShown = false;
    this.isPortrait = false;
    this.slots = [];
    this.cards = [];
    this.trayZone = { x: 0, top: 0, w: 300, h: 160 };
    this.whatIf = {
      active: false,
      phase: 'idle',
      removedCardId: null,
      scenario: null,
      shuffledChoices: [],
      chosenIndex: -1,
      predictionCorrect: false,
      cardEffects: {},
      brokenLinks: [],
      testedIds: {},
    };

    this.input.dragDistanceThreshold = Math.round(10 * this.dpr);

    // 1. Biome-specific animated backdrop
    this.backdrop = new window.GrasslandBackdrop(this, this.dpr, this.biome.id);

    // 2. Layers
    this.boardLayer = this.add.container(0, 0).setDepth(10);
    this.arrowsGfx = this.add.graphics().setDepth(11);
    this.slotsLayer = this.add.container(0, 0).setDepth(12);
    this.hudLayer = this.add.container(0, 0).setDepth(18);
    this.cardsLayer = this.add.container(0, 0).setDepth(25);
    this.whatIfLayer = this.add.container(0, 0).setDepth(26).setVisible(false);
    this.fxLayer = this.add.container(0, 0).setDepth(40);
    this.modalLayer = this.add.container(0, 0).setDepth(60).setVisible(false);

    // 3. Particle emitters (Phaser 3.60+ ParticleEmitter API)
    this.sparkleEmitter = this.add.particles(0, 0, 'sparkle_star', {
      speed: { min: 70 * this.dpr, max: 210 * this.dpr },
      angle: { min: 0, max: 360 },
      scale: { start: 0.95, end: 0 },
      alpha: { start: 1, end: 0 },
      rotate: { min: -180, max: 180 },
      lifespan: { min: 420, max: 720 },
      tint: [0xffd93d, 0xfff3a1, 0x5ce07a, 0xffffff],
      emitting: false,
    });
    this.sparkleEmitter.setDepth(45);

    this.trailEmitter = this.add.particles(0, 0, 'sparkle_dot', {
      speed: { min: 15 * this.dpr, max: 55 * this.dpr },
      angle: { min: 0, max: 360 },
      scale: { start: 0.72, end: 0 },
      alpha: { start: 0.9, end: 0 },
      lifespan: 380,
      frequency: 24,
      tint: [0xfff08a, 0xffd23f, 0xffffff],
      emitting: false,
    });
    this.trailEmitter.setDepth(44);

    // 4. Header + Feedback UI + Sound Button
    this._createHeaderAndFeedback();

    // 5. Create 4 Slots
    this._createSlots();

    // 6. Create 4 Shuffled Cards
    this._createCards();

    // 7. Create Win Modal & What-If Panel (hidden until needed)
    this._createWinModal();
    this._createWhatIfUI();

    // 8. Global drag / pointer handlers
    this._bindSceneInput();

    // 9. Layout and entrance animations
    this._layout(this.scale.width, this.scale.height);
    this._animateIntro();

    this.scale.on('resize', this._onResize, this);
    this.events.once('shutdown', this._cleanup, this);
  };

  GameScene.prototype._createHeaderAndFeedback = function () {
    var self = this;
    this.headerTitle = this.add
      .text(0, 0, this.biome.name + ' Food Chain', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '28px',
        fontStyle: '700',
        color: '#1E4631',
        stroke: '#FFFFFF',
        strokeThickness: 6 * this.dpr,
      })
      .setOrigin(0.5);

    this.rulePillGfx = this.add.graphics();
    this.rulePillText = this.add
      .text(0, 0, 'Arrows (➔) point from food to eater', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '14px',
        fontStyle: '600',
        color: '#22593B',
      })
      .setOrigin(0.5);

    this.biomesBtnGfx = this.add.graphics();
    this.biomesBtnText = this.add
      .text(0, 0, '🗺️', {
        fontFamily: cfg.EMOJI_FONT_FAMILY,
        fontSize: '19px',
        padding: { x: 6 * this.dpr, y: 6 * this.dpr },
      })
      .setOrigin(0.5);
    this.biomesBtn = this.add.container(0, 0, [this.biomesBtnGfx, this.biomesBtnText]);
    this.biomesBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      self.scene.start('BiomeSelectScene');
    });

    this.soundBtnGfx = this.add.graphics();
    this.soundBtnText = this.add
      .text(0, 0, window.SoundFX.isMuted() ? '🔇' : '🔊', {
        fontFamily: cfg.EMOJI_FONT_FAMILY,
        fontSize: '20px',
        padding: { x: 6 * this.dpr, y: 6 * this.dpr },
      })
      .setOrigin(0.5);
    this.soundBtn = this.add.container(0, 0, [this.soundBtnGfx, this.soundBtnText]);
    this.soundBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      var muted = window.SoundFX.toggleMute();
      this.soundBtnText.setText(muted ? '🔇' : '🔊');
      this._drawSoundButton(Math.round((this.isPortrait ? 38 : 42) * this.dpr));
      if (!muted) window.SoundFX.playTap();
    }, this);

    this.feedbackBgGfx = this.add.graphics();
    this.feedbackText = this.add
      .text(0, 0, 'Drag or tap a card into a numbered box!', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '16px',
        fontStyle: '600',
        color: '#1E4631',
        align: 'center',
      })
      .setOrigin(0.5);
    this.feedbackContainer = this.add.container(0, 0, [this.feedbackBgGfx, this.feedbackText]);
    this.feedbackState = {
      message: 'Drag or tap a card into a numbered box!',
      type: 'info',
    };

    this.hudLayer.add([
      this.headerTitle,
      this.rulePillGfx,
      this.rulePillText,
      this.biomesBtn,
      this.soundBtn,
      this.feedbackContainer,
    ]);
  };

  GameScene.prototype._createSlots = function () {
    for (var i = 0; i < 4; i++) {
      var shadowGfx = this.add.graphics();
      var bgGfx = this.add.graphics();
      var glowGfx = this.add.graphics().setAlpha(0);
      var numBadgeGfx = this.add.graphics();

      var numText = this.add
        .text(0, 0, String(i + 1), {
          fontFamily: cfg.FONT_FAMILY,
          fontSize: '18px',
          fontStyle: '700',
          color: '#FFFFFF',
        })
        .setOrigin(0.5);

      var hintText = this.add
        .text(0, 0, i === 0 ? this.biome.firstSlotHint : 'Box ' + (i + 1), {
          fontFamily: cfg.FONT_FAMILY,
          fontSize: '15px',
          fontStyle: '600',
          color: '#5C8A6D',
          align: 'center',
        })
        .setOrigin(0.5);

      var slot = this.add.container(0, 0, [
        shadowGfx,
        bgGfx,
        glowGfx,
        numBadgeGfx,
        numText,
        hintText,
      ]);

      slot.slotIndex = i;
      slot.occupiedCard = null;
      slot.isHovered = false;
      slot.slotW = 140;
      slot.slotH = 160;
      slot.shadowGfx = shadowGfx;
      slot.bgGfx = bgGfx;
      slot.glowGfx = glowGfx;
      slot.numBadgeGfx = numBadgeGfx;
      slot.numText = numText;
      slot.hintText = hintText;

      this._bindSlotInput(slot);
      this.slots.push(slot);
      this.slotsLayer.add(slot);
    }
  };

  GameScene.prototype._bindSlotInput = function (slot) {
    var self = this;
    slot.on('pointerdown', function () {
      if (self.inputLocked || slot.occupiedCard) return;
      window.SoundFX.unlock();
      if (self.selectedCard) {
        self._evaluatePlacement(self.selectedCard, slot);
      } else {
        window.SoundFX.playTap();
        self._setFeedback('Pick a card first, then drag or tap it here!', 'info');
        self._nudgeAvailableCards();
      }
    });
  };

  GameScene.prototype._createCards = function () {
    var shuffled = shuffleDifferentFromSolved(this.level.cards);
    for (var i = 0; i < shuffled.length; i++) {
      var data = shuffled[i];
      var shadowGfx = this.add.graphics();
      var bgGfx = this.add.graphics();
      var artDecorGfx = this.add.graphics();

      // Emoji placeholder art — swap for this.add.image(0, 0, data.imageKey) when art assets are ready
      var emojiText = this.add
        .text(0, 0, data.emoji, {
          fontFamily: cfg.EMOJI_FONT_FAMILY,
          fontSize: '46px',
          padding: { x: 12 * this.dpr, y: 12 * this.dpr },
        })
        .setOrigin(0.5);

      var nameText = this.add
        .text(0, 0, data.name, {
          fontFamily: cfg.FONT_FAMILY,
          fontSize: '20px',
          fontStyle: '700',
          color: cfg.COLORS.inkDark,
          align: 'center',
        })
        .setOrigin(0.5);

      var checkBg = this.add.graphics();
      var checkMark = this.add
        .text(0, 0, '✓', {
          fontFamily: cfg.FONT_FAMILY,
          fontSize: '15px',
          fontStyle: '700',
          color: '#FFFFFF',
        })
        .setOrigin(0.5);
      var checkBadge = this.add.container(0, 0, [checkBg, checkMark]).setVisible(false);

      var statusBg = this.add.graphics();
      var statusText = this.add
        .text(0, 0, '', {
          fontFamily: cfg.FONT_FAMILY,
          fontSize: '13px',
          fontStyle: '700',
          color: '#FFFFFF',
        })
        .setOrigin(0.5);
      var statusBadge = this.add.container(0, 0, [statusBg, statusText]).setVisible(false);

      var card = this.add.container(0, 0, [
        shadowGfx,
        bgGfx,
        artDecorGfx,
        emojiText,
        nameText,
        checkBadge,
        statusBadge,
      ]);

      card.trayIndex = i;
      card.cardData = data;
      card.isLocked = false;
      card.isDragging = false;
      card.isSelected = false;
      card.isAnimating = false;
      card.visualState = 'default';
      card.homeX = 0;
      card.homeY = 0;
      card.cardW = 140;
      card.cardH = 160;
      card.shadowGfx = shadowGfx;
      card.bgGfx = bgGfx;
      card.artDecorGfx = artDecorGfx;
      card.emojiText = emojiText;
      card.nameText = nameText;
      card.checkBg = checkBg;
      card.checkMark = checkMark;
      card.checkBadge = checkBadge;
      card.statusBg = statusBg;
      card.statusText = statusText;
      card.statusBadge = statusBadge;
      card.extraSprites = [];

      this._bindCardInput(card);
      this.cards.push(card);
      this.cardsLayer.add(card);
    }
  };

  GameScene.prototype._bindCardInput = function (card) {
    var self = this;

    card.on('pointerover', function (pointer) {
      if (self.whatIf.active) {
        if (pointer && pointer.wasTouch) return;
        if (self.whatIf.phase === 'choose') {
          self.tweens.add({ targets: card, scaleX: 1.05, scaleY: 1.05, duration: 110, ease: 'Sine.easeOut' });
        }
        return;
      }
      if (pointer && pointer.wasTouch) return;
      if (self.inputLocked || card.isLocked || card.isDragging || card.isAnimating) return;
      if (!card.isSelected) {
        self.tweens.add({ targets: card, scaleX: 1.04, scaleY: 1.04, duration: 110, ease: 'Sine.easeOut' });
      }
    });

    card.on('pointerout', function (pointer) {
      if (self.whatIf.active) {
        if (pointer && pointer.wasTouch) return;
        if (self.whatIf.phase === 'choose') {
          self.tweens.add({ targets: card, scaleX: 1, scaleY: 1, duration: 110, ease: 'Sine.easeOut' });
        }
        return;
      }
      if (pointer && pointer.wasTouch) return;
      if (self.inputLocked || card.isLocked || card.isDragging || card.isAnimating) return;
      if (!card.isSelected) {
        self.tweens.add({ targets: card, scaleX: 1, scaleY: 1, duration: 110, ease: 'Sine.easeOut' });
      }
    });

    card.on('pointerdown', function () {
      if (self.whatIf.active) {
        if (self.whatIf.phase === 'choose') {
          window.SoundFX.unlock();
          card._whatIfDown = true;
        }
        return;
      }
      if (self.inputLocked || card.isLocked || card.isAnimating) return;
      window.SoundFX.unlock();
      card._pointerDown = true;
      card._dragTriggered = false;
    });

    card.on('dragstart', function () {
      if (self.whatIf.active || self.inputLocked || card.isLocked || card.isAnimating) return;
      card._dragTriggered = true;
      card.isDragging = true;
      self._selectCard(null);
      self.cardsLayer.bringToTop(card);
      window.SoundFX.playPickup();
      self.tweens.killTweensOf(card);
      self.tweens.add({
        targets: card,
        scaleX: 1.08,
        scaleY: 1.08,
        duration: 120,
        ease: 'Sine.easeOut',
      });
      self._drawCardVisual(card, card.cardW, card.cardH, 'lifted');
    });

    card.on('drag', function (pointer, dragX, dragY) {
      if (!card.isDragging) return;
      card.x = dragX;
      card.y = dragY;
      var hovered = self._findBestEmptySlot(card);
      self._setHoveredSlot(hovered);
    });

    card.on('dragend', function () {
      if (!card.isDragging) return;
      card.isDragging = false;
      var targetSlot = self._findBestEmptySlot(card);
      self._setHoveredSlot(null);
      if (targetSlot) {
        self._evaluatePlacement(card, targetSlot);
      } else {
        self._returnCardHome(card);
      }
    });

    card.on('pointerup', function () {
      if (self.whatIf.active) {
        var wasWhatIfTap = card._whatIfDown;
        card._whatIfDown = false;
        if (wasWhatIfTap && self.whatIf.phase === 'choose') {
          self._selectWhatIfRemoval(card);
        }
        return;
      }
      var wasTap = card._pointerDown && !card._dragTriggered;
      card._pointerDown = false;
      if (!wasTap || self.inputLocked || card.isLocked || card.isAnimating) return;
      if (self.selectedCard === card) {
        self._selectCard(null);
      } else {
        self._selectCard(card);
      }
    });
  };

  GameScene.prototype._bindSceneInput = function () {
    var self = this;
    this.input.on('pointerup', function () {
      for (var i = 0; i < self.cards.length; i++) {
        if (!self.cards[i].isDragging) {
          self.cards[i]._pointerDown = false;
        }
        self.cards[i]._whatIfDown = false;
      }
    });
  };

  GameScene.prototype._selectCard = function (card) {
    if (this.selectedCard && this.selectedCard !== card && !this.selectedCard.isLocked) {
      var prev = this.selectedCard;
      prev.isSelected = false;
      this.tweens.killTweensOf(prev);
      this.tweens.add({ targets: prev, scaleX: 1, scaleY: 1, duration: 120, ease: 'Sine.easeOut' });
      this._drawCardVisual(prev, prev.cardW, prev.cardH, 'default');
    }

    this.selectedCard = card;
    if (card) {
      card.isSelected = true;
      this.cardsLayer.bringToTop(card);
      window.SoundFX.playTap();
      this.tweens.killTweensOf(card);
      this.tweens.add({
        targets: card,
        scaleX: 1.07,
        scaleY: 1.07,
        duration: 140,
        ease: 'Back.easeOut',
      });
      this._drawCardVisual(card, card.cardW, card.cardH, 'selected');
      this._setFeedback('Now tap a numbered box for ' + card.cardData.name + '!', 'info');
    }
  };

  GameScene.prototype._findBestEmptySlot = function (card) {
    var bestSlot = null;
    var bestDist = Infinity;
    var cardRect = new Phaser.Geom.Rectangle(
      card.x - card.cardW * 0.42,
      card.y - card.cardH * 0.42,
      card.cardW * 0.84,
      card.cardH * 0.84
    );

    // If card center is directly inside an already-occupied slot, don't steal onto an adjacent empty slot
    for (var occ = 0; occ < this.slots.length; occ++) {
      var occSlot = this.slots[occ];
      if (!occSlot.occupiedCard) continue;
      if (
        Math.abs(card.x - occSlot.x) < occSlot.slotW * 0.36 &&
        Math.abs(card.y - occSlot.y) < occSlot.slotH * 0.36
      ) {
        return null;
      }
    }

    var pad = (this.isPortrait ? 6 : 14) * this.dpr;
    for (var i = 0; i < this.slots.length; i++) {
      var slot = this.slots[i];
      if (slot.occupiedCard) continue;
      var slotRect = new Phaser.Geom.Rectangle(
        slot.x - slot.slotW / 2 - pad,
        slot.y - slot.slotH / 2 - pad,
        slot.slotW + pad * 2,
        slot.slotH + pad * 2
      );
      if (Phaser.Geom.Intersects.RectangleToRectangle(cardRect, slotRect)) {
        var dist = Phaser.Math.Distance.Between(card.x, card.y, slot.x, slot.y);
        if (dist < bestDist) {
          bestDist = dist;
          bestSlot = slot;
        }
      }
    }
    return bestSlot;
  };

  GameScene.prototype._setHoveredSlot = function (hoveredSlot) {
    for (var i = 0; i < this.slots.length; i++) {
      var s = this.slots[i];
      var shouldHover = s === hoveredSlot;
      if (s.isHovered !== shouldHover) {
        s.isHovered = shouldHover;
        this._drawSlotVisual(s);
        this.tweens.add({
          targets: s,
          scaleX: shouldHover ? 1.05 : 1,
          scaleY: shouldHover ? 1.05 : 1,
          duration: 110,
          ease: 'Sine.easeOut',
        });
      }
    }
  };

  GameScene.prototype._evaluatePlacement = function (card, slot) {
    if (this.inputLocked || card.isLocked || slot.occupiedCard) return;
    this._selectCard(null);
    this._setHoveredSlot(null);

    if (card.cardData.order === slot.slotIndex) {
      this._handleCorrect(card, slot);
    } else {
      this._handleWrong(card, slot);
    }
  };

  GameScene.prototype._handleCorrect = function (card, slot) {
    var self = this;
    card.isLocked = true;
    card.isAnimating = true;
    if (this.input && typeof this.input.setDraggable === 'function') {
      this.input.setDraggable(card, false);
    }
    card.disableInteractive();
    slot.occupiedCard = card;
    this.lockedCount += 1;
    this.cardsLayer.bringToTop(card);

    window.SoundFX.playCorrect();
    this._drawSlotVisual(slot);
    this._setFeedback(card.cardData.correctReason, 'success');

    // Adapt card geometry cleanly to fit the target slot
    this._drawCardVisual(card, slot.slotW, slot.slotH, 'locked');

    this.tweens.killTweensOf(card);
    this.tweens.add({
      targets: card,
      x: slot.x,
      y: slot.y,
      scaleX: 1,
      scaleY: 1,
      duration: 220,
      ease: 'Back.easeOut',
      onComplete: function () {
        card.isAnimating = false;
        self.sparkleEmitter.explode(22, slot.x, slot.y);
        self.tweens.add({
          targets: card,
          scaleX: 1.12,
          scaleY: 1.12,
          duration: 130,
          yoyo: true,
          ease: 'Back.easeOut',
        });

        if (self.lockedCount === 4) {
          self.inputLocked = true;
          self.time.delayedCall(580, function () {
            self._playEnergySequence();
          });
        }
      },
    });
  };

  GameScene.prototype._handleWrong = function (card, slot) {
    var self = this;
    card.isAnimating = true;
    this.cardsLayer.bringToTop(card);
    window.SoundFX.playWrong();

    var reason = card.cardData.wrongReasons[slot.slotIndex] || 'Try a different box!';
    this._setFeedback('💡 ' + reason, 'wrong');
    this._drawCardVisual(card, card.cardW, card.cardH, 'wrong');

    // Flash the attempted slot gently
    this.tweens.add({
      targets: slot,
      scaleX: 0.96,
      scaleY: 0.96,
      duration: 90,
      yoyo: true,
      ease: 'Sine.easeInOut',
    });

    var startShake = function () {
      var originX = card.x;
      var amp = 11 * self.dpr;
      self.tweens.add({
        targets: card,
        x: originX - amp,
        duration: 55,
        yoyo: true,
        repeat: 2,
        ease: 'Sine.easeInOut',
        onComplete: function () {
          card.x = originX;
          self._returnCardHome(card);
        },
      });
    };

    var distToSlot = Phaser.Math.Distance.Between(card.x, card.y, slot.x, slot.y);
    this.tweens.killTweensOf(card);
    if (distToSlot > 48 * this.dpr) {
      // If tapped from tray, hop near the slot before shaking so the student sees the mismatch clearly
      this.tweens.add({
        targets: card,
        x: slot.x,
        y: slot.y,
        scaleX: 1.03,
        scaleY: 1.03,
        duration: 150,
        ease: 'Sine.easeOut',
        onComplete: startShake,
      });
    } else {
      startShake();
    }
  };

  GameScene.prototype._returnCardHome = function (card) {
    this.tweens.killTweensOf(card);
    this._drawCardVisual(card, card.cardW, card.cardH, 'default');
    this.tweens.add({
      targets: card,
      x: card.homeX,
      y: card.homeY,
      scaleX: 1,
      scaleY: 1,
      duration: 280,
      ease: 'Back.easeOut',
      onComplete: function () {
        card.isAnimating = false;
      },
    });
  };

  GameScene.prototype._nudgeAvailableCards = function () {
    for (var i = 0; i < this.cards.length; i++) {
      var c = this.cards[i];
      if (!c.isLocked && !c.isDragging && !c.isAnimating) {
        this.tweens.add({
          targets: c,
          y: c.homeY - 7 * this.dpr,
          duration: 120,
          delay: i * 40,
          yoyo: true,
          ease: 'Sine.easeOut',
        });
      }
    }
  };

  GameScene.prototype._playEnergySequence = function () {
    var self = this;
    this._setFeedback('✨ Watch the sun send energy through your food chain!', 'energy');
    this.backdrop.pulseSun();
    window.SoundFX.playEnergyHop(0);

    var sunPos = this.backdrop.getSunCenter();
    this.sparkleEmitter.explode(20, sunPos.x, sunPos.y);

    // Build glowing energy ball
    var outerHalo = this.add.image(0, 0, 'sparkle_dot').setTint(0xffe052).setAlpha(0.55);
    outerHalo.setDisplaySize(54 * this.dpr, 54 * this.dpr);
    var midOrb = this.add.image(0, 0, 'sparkle_dot').setTint(0xffef9e).setAlpha(0.9);
    midOrb.setDisplaySize(32 * this.dpr, 32 * this.dpr);
    var hotCore = this.add.image(0, 0, 'sparkle_dot').setTint(0xffffff).setAlpha(1);
    hotCore.setDisplaySize(16 * this.dpr, 16 * this.dpr);

    var energyBall = this.add.container(sunPos.x, sunPos.y, [outerHalo, midOrb, hotCore]).setDepth(46);
    energyBall.setScale(0.2);

    this.tweens.add({
      targets: energyBall,
      scaleX: 1,
      scaleY: 1,
      duration: 240,
      ease: 'Back.easeOut',
    });

    this.tweens.add({
      targets: outerHalo,
      alpha: 0.8,
      duration: 220,
      yoyo: true,
      repeat: -1,
    });

    this.trailEmitter.setPosition(sunPos.x, sunPos.y);
    this.trailEmitter.start();

    var targets = [
      { x: this.slots[0].x, y: this.slots[0].y, slot: this.slots[0] },
      { x: this.slots[1].x, y: this.slots[1].y, slot: this.slots[1] },
      { x: this.slots[2].x, y: this.slots[2].y, slot: this.slots[2] },
      { x: this.slots[3].x, y: this.slots[3].y, slot: this.slots[3] },
    ];

    var travelToStep = function (stepIdx) {
      if (stepIdx >= targets.length) {
        self.trailEmitter.stop();
        self.tweens.add({
          targets: energyBall,
          scaleX: 1.8,
          scaleY: 1.8,
          alpha: 0,
          duration: 340,
          ease: 'Sine.easeOut',
          onComplete: function () {
            energyBall.destroy();
            self._showWinModal();
          },
        });
        return;
      }

      var fromX = energyBall.x;
      var fromY = energyBall.y;
      var target = targets[stepIdx];
      var ctrlX;
      var ctrlY;
      if (self.isPortrait) {
        if (stepIdx === 0) {
          ctrlX = Math.max(12 * self.dpr, target.x - target.slot.slotW * 0.62);
          ctrlY = (fromY + target.y) * 0.56;
        } else {
          ctrlX = (fromX + target.x) / 2;
          ctrlY = (fromY + target.y) / 2;
        }
      } else {
        ctrlX = (fromX + target.x) / 2;
        ctrlY = Math.min(fromY, target.y) - (stepIdx === 0 ? 24 * self.dpr : 34 * self.dpr);
      }
      var curve = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(fromX, fromY),
        new Phaser.Math.Vector2(ctrlX, ctrlY),
        new Phaser.Math.Vector2(target.x, target.y)
      );

      var progress = { t: 0 };
      var pt = new Phaser.Math.Vector2();
      self.tweens.add({
        targets: progress,
        t: 1,
        duration: stepIdx === 0 ? (self.isPortrait ? 760 : 640) : 520,
        ease: 'Sine.easeInOut',
        onUpdate: function () {
          curve.getPoint(progress.t, pt);
          energyBall.x = pt.x;
          energyBall.y = pt.y;
          self.trailEmitter.setPosition(pt.x, pt.y);
        },
        onComplete: function () {
          window.SoundFX.playEnergyHop(stepIdx + 1);
          self.sparkleEmitter.explode(18, target.x, target.y);

          // Glow ring flash & card bounce
          var slotObj = target.slot;
          slotObj.glowGfx.setAlpha(0.95);
          self.tweens.add({
            targets: slotObj.glowGfx,
            alpha: 0,
            duration: 420,
            ease: 'Sine.easeOut',
          });
          if (slotObj.occupiedCard) {
            self.tweens.add({
              targets: slotObj.occupiedCard,
              scaleX: 1.13,
              scaleY: 1.13,
              duration: 150,
              yoyo: true,
              ease: 'Back.easeOut',
            });
          }

          self.time.delayedCall(170, function () {
            travelToStep(stepIdx + 1);
          });
        },
      });
    };

    this.time.delayedCall(200, function () {
      travelToStep(0);
    });
  };

  GameScene.prototype._createWinModal = function () {
    var self = this;
    this.winBackdrop = this.add.graphics();
    this.winCardGfx = this.add.graphics();

    this.winEmoji = this.add
      .text(0, 0, '🌟', {
        fontFamily: cfg.EMOJI_FONT_FAMILY,
        fontSize: '54px',
        padding: { x: 10 * this.dpr, y: 10 * this.dpr },
      })
      .setOrigin(0.5);

    this.winTitle = this.add
      .text(0, 0, 'Well done!', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '42px',
        fontStyle: '700',
        color: '#1E4631',
      })
      .setOrigin(0.5);

    this.winChainText = this.add
      .text(0, 0, this.level.winChainText, {
        fontFamily: cfg.EMOJI_FONT_FAMILY,
        fontSize: '28px',
        color: '#D97706',
        padding: { x: 8 * this.dpr, y: 8 * this.dpr },
      })
      .setOrigin(0.5);

    this.winDesc = this.add
      .text(0, 0, this.biome.winDescription, {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '18px',
        fontStyle: '500',
        color: '#466D57',
        align: 'center',
        lineSpacing: 4,
      })
      .setOrigin(0.5);

    this.whatIfModalBtnGfx = this.add.graphics();
    this.whatIfModalLabel = this.add
      .text(0, 0, '🔬  What if?', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '23px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    this.whatIfModalBtn = this.add.container(0, 0, [this.whatIfModalBtnGfx, this.whatIfModalLabel]);

    this.whatIfModalBtn.on('pointerover', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      self.tweens.add({ targets: self.whatIfModalBtn, scaleX: 1.06, scaleY: 1.06, duration: 120 });
    });
    this.whatIfModalBtn.on('pointerout', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      self.tweens.add({ targets: self.whatIfModalBtn, scaleX: 1, scaleY: 1, duration: 120 });
    });
    this.whatIfModalBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      self.tweens.add({
        targets: self.whatIfModalBtn,
        scaleX: 0.94,
        scaleY: 0.94,
        duration: 80,
        yoyo: true,
        onComplete: function () {
          self._enterWhatIfMode();
        },
      });
    });

    this.livingWorldModalBtnGfx = this.add.graphics();
    this.livingWorldModalLabel = this.add
      .text(0, 0, '🌍  Living World', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '20px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    this.livingWorldModalBtn = this.add.container(0, 0, [
      this.livingWorldModalBtnGfx,
      this.livingWorldModalLabel,
    ]);

    this.livingWorldModalBtn.on('pointerover', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      self.tweens.add({ targets: self.livingWorldModalBtn, scaleX: 1.06, scaleY: 1.06, duration: 120 });
    });
    this.livingWorldModalBtn.on('pointerout', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      self.tweens.add({ targets: self.livingWorldModalBtn, scaleX: 1, scaleY: 1, duration: 120 });
    });
    this.livingWorldModalBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      self.tweens.add({
        targets: self.livingWorldModalBtn,
        scaleX: 0.94,
        scaleY: 0.94,
        duration: 80,
        yoyo: true,
        onComplete: function () {
          self.scene.start('LivingWorldScene', { biomeId: self.biomeId });
        },
      });
    });

    this.playAgainBtnGfx = this.add.graphics();
    this.playAgainLabel = this.add
      .text(0, 0, '🔄  Play Again', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '20px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    this.playAgainBtn = this.add.container(0, 0, [this.playAgainBtnGfx, this.playAgainLabel]);

    this.playAgainBtn.on('pointerover', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      self.tweens.add({ targets: self.playAgainBtn, scaleX: 1.06, scaleY: 1.06, duration: 120 });
    });
    this.playAgainBtn.on('pointerout', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      self.tweens.add({ targets: self.playAgainBtn, scaleX: 1, scaleY: 1, duration: 120 });
    });
    this.playAgainBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      self.tweens.add({
        targets: self.playAgainBtn,
        scaleX: 0.94,
        scaleY: 0.94,
        duration: 80,
        yoyo: true,
        onComplete: function () {
          self.scene.restart({ biomeId: self.biomeId });
        },
      });
    });

    this.biomesModalBtnGfx = this.add.graphics();
    this.biomesModalLabel = this.add
      .text(0, 0, '🗺️  Biomes', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '20px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    this.biomesModalBtn = this.add.container(0, 0, [this.biomesModalBtnGfx, this.biomesModalLabel]);

    this.biomesModalBtn.on('pointerover', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      self.tweens.add({ targets: self.biomesModalBtn, scaleX: 1.06, scaleY: 1.06, duration: 120 });
    });
    this.biomesModalBtn.on('pointerout', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      self.tweens.add({ targets: self.biomesModalBtn, scaleX: 1, scaleY: 1, duration: 120 });
    });
    this.biomesModalBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      self.tweens.add({
        targets: self.biomesModalBtn,
        scaleX: 0.94,
        scaleY: 0.94,
        duration: 80,
        yoyo: true,
        onComplete: function () {
          self.scene.start('BiomeSelectScene');
        },
      });
    });

    this.winCardGroup = this.add.container(0, 0, [
      this.winCardGfx,
      this.winEmoji,
      this.winTitle,
      this.winChainText,
      this.winDesc,
      this.whatIfModalBtn,
      this.livingWorldModalBtn,
      this.playAgainBtn,
      this.biomesModalBtn,
    ]);

    this.modalLayer.add([this.winBackdrop, this.winCardGroup]);
  };

  GameScene.prototype._drawPillButton = function (gfx, w, h, topCol, lipCol, radius) {
    var dpr = this.dpr;
    var r = radius !== undefined ? radius : h / 2;
    gfx.clear();
    gfx.fillStyle(cfg.COLORS.shadow, 0.18);
    gfx.fillRoundedRect(-w / 2, -h / 2 + 6 * dpr, w, h, r);
    gfx.fillStyle(lipCol, 1);
    gfx.fillRoundedRect(-w / 2, -h / 2 + 3 * dpr, w, h, r);
    gfx.fillStyle(topCol, 1);
    gfx.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    gfx.fillStyle(0xffffff, 0.2);
    gfx.fillRoundedRect(-w / 2 + 10 * dpr, -h / 2 + 4 * dpr, w - 20 * dpr, h * 0.34, Math.max(4 * dpr, r * 0.45));
  };

  GameScene.prototype._showWinModal = function () {
    window.FoodChainProgress.markCompleted(this.biome.id);
    this.winChainText.setText(this.level.winChainText);
    this.winDesc.setText(this.biome.winDescription);
    this.winShown = true;
    this.modalLayer.setVisible(true);
    this._layoutWinModal(this.scale.width, this.scale.height);

    window.SoundFX.playWin();
    this.winBackdrop.setAlpha(0);
    this.winCardGroup.setScale(0.8);
    this.winCardGroup.setAlpha(0);

    this.tweens.add({
      targets: this.winBackdrop,
      alpha: 1,
      duration: 240,
      ease: 'Sine.easeOut',
    });
    this.tweens.add({
      targets: this.winCardGroup,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 420,
      ease: 'Back.easeOut',
    });

    // Celebratory sparkles around modal
    var cx = this.scale.width / 2;
    var cy = this.scale.height / 2;
    this.sparkleEmitter.explode(26, cx - 80 * this.dpr, cy - 60 * this.dpr);
    this.sparkleEmitter.explode(26, cx + 80 * this.dpr, cy - 60 * this.dpr);
  };

  GameScene.prototype._layoutWinModal = function (width, height) {
    var dpr = this.dpr;
    var cssW = width / dpr;
    var cssH = height / dpr;
    var isPortrait = cssW < 640;

    this.winBackdrop.clear();
    this.winBackdrop.fillStyle(0x0b2a19, 0.48);
    this.winBackdrop.fillRect(0, 0, width, height);
    // Block clicks behind modal without recreating input handler on resize
    if (!this.winBackdrop.input) {
      this.winBackdrop.setInteractive(new Phaser.Geom.Rectangle(0, 0, width, height), Phaser.Geom.Rectangle.Contains);
    } else {
      this.winBackdrop.input.hitArea.setSize(width, height);
    }

    var modalW = Math.min(cssW - 32, isPortrait ? 370 : 470) * dpr;
    var modalH = Math.min(cssH - 34, isPortrait ? 416 : 404) * dpr;
    this.winCardGroup.setPosition(width / 2, height / 2);

    var g = this.winCardGfx;
    var r = 30 * dpr;
    g.clear();
    g.fillStyle(cfg.COLORS.shadow, 0.24);
    g.fillRoundedRect(-modalW / 2, -modalH / 2 + 10 * dpr, modalW, modalH, r);
    g.fillStyle(0xfffdf7, 1);
    g.fillRoundedRect(-modalW / 2, -modalH / 2, modalW, modalH, r);
    g.lineStyle(5 * dpr, 0x30b55b, 1);
    g.strokeRoundedRect(-modalW / 2, -modalH / 2, modalW, modalH, r);

    var topY = -modalH / 2;
    this.winEmoji.setFontSize(Math.round(46 * dpr) + 'px');
    this.winEmoji.setPosition(0, topY + 42 * dpr);

    this.winTitle.setFontSize(Math.round((isPortrait ? 34 : 40) * dpr) + 'px');
    this.winTitle.setPosition(0, topY + 94 * dpr);

    var stripW = modalW - 44 * dpr;
    var stripH = 50 * dpr;
    var stripY = topY + 148 * dpr;
    g.fillStyle(0xf1fcef, 1);
    g.fillRoundedRect(-stripW / 2, stripY - stripH / 2, stripW, stripH, 16 * dpr);
    g.lineStyle(2 * dpr, 0xcbe8cf, 1);
    g.strokeRoundedRect(-stripW / 2, stripY - stripH / 2, stripW, stripH, 16 * dpr);

    this.winChainText.setFontSize(Math.round(Math.min(25, (stripW / dpr) * 0.082) * dpr) + 'px');
    this.winChainText.setPosition(0, stripY);

    this.winDesc.setFontSize(Math.round((isPortrait ? 15.5 : 17.5) * dpr) + 'px');
    this.winDesc.setPosition(0, stripY + 52 * dpr);

    var btnW = Math.min(modalW * 0.84, 300 * dpr);
    var btnH = Math.min(50 * dpr, Math.max(40 * dpr, (modalH - 250 * dpr) * 0.36));
    var btnGap = 12 * dpr;
    var bottomBtnY = modalH / 2 - btnH / 2 - 20 * dpr;
    var topBtnY = bottomBtnY - btnH - btnGap;

    var halfGap = 10 * dpr;
    var halfW = (btnW - halfGap) / 2;
    var halfFont = Math.round(Math.min(17.5 * dpr, halfW * 0.135, btnH * 0.38));

    if (this.biome && this.biome.hasLivingWorld) {
      this.livingWorldModalBtn.setVisible(true);
      this.whatIfModalBtn.setPosition(-halfW / 2 - halfGap / 2, topBtnY);
      this._drawPillButton(this.whatIfModalBtnGfx, halfW, btnH, 0xff9f1c, 0xd97706);
      this.whatIfModalLabel.setFontSize(halfFont + 'px');
      this.whatIfModalLabel.setPosition(0, -1 * dpr);
      setContainerHitBox(this.whatIfModalBtn, halfW, btnH);

      this.livingWorldModalBtn.setPosition(halfW / 2 + halfGap / 2, topBtnY);
      this._drawPillButton(this.livingWorldModalBtnGfx, halfW, btnH, 0x14b8a6, 0x0d9488);
      this.livingWorldModalLabel.setFontSize(halfFont + 'px');
      this.livingWorldModalLabel.setPosition(0, -1 * dpr);
      setContainerHitBox(this.livingWorldModalBtn, halfW, btnH);
    } else {
      this.livingWorldModalBtn.setVisible(false);
      this.whatIfModalBtn.setPosition(0, topBtnY);
      this._drawPillButton(this.whatIfModalBtnGfx, btnW, btnH, 0xff9f1c, 0xd97706);
      this.whatIfModalLabel.setFontSize(Math.round(Math.min(21 * dpr, btnH * 0.44)) + 'px');
      this.whatIfModalLabel.setPosition(0, -1 * dpr);
      setContainerHitBox(this.whatIfModalBtn, btnW, btnH);
    }

    this.playAgainBtn.setPosition(-halfW / 2 - halfGap / 2, bottomBtnY);
    this._drawPillButton(this.playAgainBtnGfx, halfW, btnH, cfg.COLORS.btnGreen, cfg.COLORS.btnGreenDark);
    this.playAgainLabel.setFontSize(halfFont + 'px');
    this.playAgainLabel.setPosition(0, -1 * dpr);
    setContainerHitBox(this.playAgainBtn, halfW, btnH);

    this.biomesModalBtn.setPosition(halfW / 2 + halfGap / 2, bottomBtnY);
    this._drawPillButton(this.biomesModalBtnGfx, halfW, btnH, 0x0ea5e9, 0x0284c7);
    this.biomesModalLabel.setFontSize(halfFont + 'px');
    this.biomesModalLabel.setPosition(0, -1 * dpr);
    setContainerHitBox(this.biomesModalBtn, halfW, btnH);
  };

  GameScene.prototype._setFeedback = function (message, type) {
    this.feedbackState = { message: message, type: type || 'info' };
    this._drawFeedbackBanner();
    this.tweens.killTweensOf(this.feedbackContainer);
    this.feedbackContainer.setScale(0.95);
    this.tweens.add({
      targets: this.feedbackContainer,
      scaleX: 1,
      scaleY: 1,
      duration: 200,
      ease: 'Back.easeOut',
    });
  };

  GameScene.prototype._drawFeedbackBanner = function () {
    var dpr = this.dpr;
    var width = this.scale.width;
    var cssW = width / dpr;
    var maxW = Math.min(cssW - 24, 620) * dpr;
    var msg = this.feedbackState.message;
    var type = this.feedbackState.type;

    var palette = {
      info: { bg: 0xfffdf7, border: 0xb7dfbe, text: '#1E4631' },
      success: { bg: 0xeafcf0, border: 0x30b55b, text: '#176634' },
      wrong: { bg: 0xfff2f0, border: 0xff7575, text: '#9E2A2B' },
      energy: { bg: 0xfff9db, border: 0xffb703, text: '#8C5300' },
    }[type] || { bg: 0xfffdf7, border: 0xb7dfbe, text: '#1E4631' };

    var fontSize = Math.round((cssW < 420 ? 14 : 16.5) * dpr);
    this.feedbackText.setStyle({
      fontFamily: cfg.FONT_FAMILY,
      fontSize: fontSize + 'px',
      fontStyle: '600',
      color: palette.text,
      align: 'center',
      wordWrap: { width: maxW - 34 * dpr },
    });
    this.feedbackText.setText(msg);

    var textBounds = this.feedbackText.getBounds();
    var pillW = Math.min(maxW, Math.max(240 * dpr, textBounds.width + 38 * dpr));
    var pillH = Math.max(40 * dpr, textBounds.height + 16 * dpr);
    var r = Math.min(22 * dpr, pillH / 2);

    var g = this.feedbackBgGfx;
    g.clear();
    g.fillStyle(cfg.COLORS.shadow, 0.14);
    g.fillRoundedRect(-pillW / 2, -pillH / 2 + 4 * dpr, pillW, pillH, r);
    g.fillStyle(palette.bg, 0.98);
    g.fillRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, r);
    g.lineStyle(3 * dpr, palette.border, 1);
    g.strokeRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, r);
  };

  GameScene.prototype._drawSlotVisual = function (slot) {
    var dpr = this.dpr;
    var w = slot.slotW;
    var h = slot.slotH;
    var r = Math.min(22 * dpr, Math.min(w, h) * 0.25);
    var isHorizontalSlot = w > h * 1.45;
    var isOccupied = Boolean(slot.occupiedCard);

    var bg = isOccupied ? 0xe7faec : slot.isHovered ? cfg.COLORS.slotHoverBg : cfg.COLORS.slotBg;
    var border = isOccupied ? 0x30b55b : slot.isHovered ? cfg.COLORS.slotHoverBorder : 0x73c488;

    slot.shadowGfx.clear();
    slot.shadowGfx.fillStyle(cfg.COLORS.shadow, 0.12);
    slot.shadowGfx.fillRoundedRect(-w / 2, -h / 2 + 5 * dpr, w, h, r);

    slot.bgGfx.clear();
    slot.bgGfx.fillStyle(bg, 0.92);
    slot.bgGfx.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    slot.bgGfx.lineStyle((slot.isHovered ? 4 : 3) * dpr, border, 1);
    slot.bgGfx.strokeRoundedRect(-w / 2, -h / 2, w, h, r);

    // Subtle inner dashed frame when empty
    if (!isOccupied) {
      this._drawDashedRoundedRect(slot.bgGfx, -w / 2 + 7 * dpr, -h / 2 + 7 * dpr, w - 14 * dpr, h - 14 * dpr, Math.max(8 * dpr, r - 6 * dpr), border);
    }

    // Energy glow ring
    slot.glowGfx.clear();
    slot.glowGfx.lineStyle(7 * dpr, 0xffd93d, 1);
    slot.glowGfx.strokeRoundedRect(-w / 2 - 4 * dpr, -h / 2 - 4 * dpr, w + 8 * dpr, h + 8 * dpr, r + 4 * dpr);

    // Number badge
    var badgeR = Math.round(Math.min(16 * dpr, Math.min(w, h) * 0.24));
    var bx = isHorizontalSlot ? -w / 2 + badgeR + 12 * dpr : 0;
    var by = isHorizontalSlot ? 0 : -h / 2 + badgeR + 10 * dpr;

    slot.numBadgeGfx.clear();
    slot.numBadgeGfx.fillStyle(isOccupied ? 0x2ec45c : slot.isHovered ? 0xff9f1c : 0x4ca969, 1);
    slot.numBadgeGfx.fillCircle(bx, by, badgeR);

    slot.numText.setFontSize(Math.round(badgeR * 1.1) + 'px');
    slot.numText.setPosition(bx, by);

    slot.hintText.setVisible(!isOccupied);
    if (!isOccupied) {
      var label = slot.slotIndex === 0 ? this.biome.firstSlotHint : 'Box ' + (slot.slotIndex + 1);
      var baseFont = Math.min(15.5, Math.max(12, (isHorizontalSlot ? h * 0.24 : w * 0.1) / dpr));
      slot.hintText.setScale(1);
      slot.hintText.setFontSize(Math.round(baseFont * dpr) + 'px');
      slot.hintText.setWordWrapWidth(isHorizontalSlot ? null : Math.max(50 * dpr, w - 16 * dpr));
      slot.hintText.setText(label);
      if (isHorizontalSlot) {
        var availW = Math.max(40 * dpr, w - (badgeR * 2 + 34 * dpr));
        if (slot.hintText.width > availW) {
          slot.hintText.setScale(availW / slot.hintText.width);
        }
        slot.hintText.setPosition(badgeR + 6 * dpr, 0);
      } else {
        slot.hintText.setPosition(0, badgeR + 6 * dpr);
      }
    }

    setContainerHitBox(slot, w, h);
  };

  GameScene.prototype._drawDashedRoundedRect = function (gfx, x, y, w, h, r, color) {
    var dpr = this.dpr;
    gfx.lineStyle(2 * dpr, color, 0.35);
    var seg = 7 * dpr;
    var gap = 6 * dpr;
    var topStart = x + r;
    var topEnd = x + w - r;
    for (var px = topStart; px < topEnd; px += seg + gap) {
      gfx.lineBetween(px, y, Math.min(px + seg, topEnd), y);
      gfx.lineBetween(px, y + h, Math.min(px + seg, topEnd), y + h);
    }
    var sideStart = y + r;
    var sideEnd = y + h - r;
    for (var py = sideStart; py < sideEnd; py += seg + gap) {
      gfx.lineBetween(x, py, x, Math.min(py + seg, sideEnd));
      gfx.lineBetween(x + w, py, x + w, Math.min(py + seg, sideEnd));
    }
  };

  GameScene.prototype._drawCardVisual = function (card, w, h, state) {
    var dpr = this.dpr;
    card.visualState = state || 'default';
    var r = Math.min(22 * dpr, Math.min(w, h) * 0.25);
    var isHorizontal = w > h * 1.45;

    var borderCol = cfg.COLORS.cardBorder;
    var borderW = 3 * dpr;
    var bgCol = cfg.COLORS.cardBg;
    var shadowOffset = 6 * dpr;
    var shadowAlpha = 0.18;

    if (state === 'selected') {
      borderCol = cfg.COLORS.cardSelectedBorder;
      borderW = 4.5 * dpr;
      shadowOffset = 9 * dpr;
      shadowAlpha = 0.24;
    } else if (state === 'lifted') {
      borderCol = cfg.COLORS.cardSelectedBorder;
      borderW = 4 * dpr;
      shadowOffset = 14 * dpr;
      shadowAlpha = 0.26;
    } else if (state === 'locked') {
      bgCol = cfg.COLORS.cardLockedBg;
      borderCol = cfg.COLORS.cardLockedBorder;
      borderW = 4 * dpr;
      shadowOffset = 4 * dpr;
      shadowAlpha = 0.14;
    } else if (state === 'wrong') {
      borderCol = cfg.COLORS.cardWrongBorder;
      borderW = 4.5 * dpr;
    } else if (state === 'whatif-choose') {
      bgCol = 0xfffdf7;
      borderCol = 0xffa62b;
      borderW = 3.5 * dpr;
      shadowOffset = 5 * dpr;
      shadowAlpha = 0.16;
    } else if (state === 'whatif-removed') {
      bgCol = 0xf2f4f3;
      borderCol = 0xc97b7b;
      borderW = 3 * dpr;
      shadowOffset = 2 * dpr;
      shadowAlpha = 0.08;
    } else if (state === 'whatif-grow') {
      bgCol = 0xe9ffef;
      borderCol = 0x2ec45c;
      borderW = 4.5 * dpr;
      shadowOffset = 7 * dpr;
      shadowAlpha = 0.2;
    } else if (state === 'whatif-shrink') {
      bgCol = 0xfff4ee;
      borderCol = 0xe07a5f;
      borderW = 3.5 * dpr;
      shadowOffset = 3 * dpr;
      shadowAlpha = 0.12;
    }

    card.shadowGfx.clear();
    card.shadowGfx.fillStyle(cfg.COLORS.shadow, shadowAlpha);
    card.shadowGfx.fillRoundedRect(-w / 2, -h / 2 + shadowOffset, w, h, r);

    card.bgGfx.clear();
    card.bgGfx.fillStyle(bgCol, 1);
    card.bgGfx.fillRoundedRect(-w / 2, -h / 2, w, h, r);

    // Soft pastel accent inside card
    var pad = 8 * dpr;
    var artAlpha = state === 'whatif-removed' ? 0.45 : 0.9;
    if (isHorizontal) {
      var artBox = Math.min(h - pad * 2, w * 0.32);
      card.bgGfx.fillStyle(card.cardData.tintHex, artAlpha);
      card.bgGfx.fillRoundedRect(-w / 2 + pad, -artBox / 2, artBox, artBox, Math.max(10 * dpr, r - 6 * dpr));
    } else {
      card.bgGfx.fillStyle(card.cardData.tintHex, artAlpha);
      card.bgGfx.fillRoundedRect(-w / 2 + pad, -h / 2 + pad, w - pad * 2, h * 0.56, Math.max(10 * dpr, r - 6 * dpr));
    }

    card.bgGfx.lineStyle(borderW, borderCol, 1);
    card.bgGfx.strokeRoundedRect(-w / 2, -h / 2, w, h, r);

    // Check whether a What-If status pill should appear on the card
    var statusInfo = this._getCardStatusPillInfo(card);
    var hasStatus = Boolean(statusInfo);
    var statusW = 0;

    if (hasStatus) {
      card.statusBadge.setVisible(true);
      var stFontPx = Math.round(Math.min(isHorizontal ? h * 0.22 : w * 0.092, 12.5 * dpr));
      card.statusText.setFontSize(Math.max(9.5 * dpr, stFontPx) + 'px');
      card.statusText.setText(statusInfo.label);
      var stTextW = card.statusText.width;
      var stTextH = card.statusText.height;
      statusW = Math.min(isHorizontal ? w * 0.36 : w - 12 * dpr, stTextW + 14 * dpr);
      var statusH = Math.max(20 * dpr, stTextH + 6 * dpr);
      card.statusText.setScale(stTextW > statusW - 10 * dpr ? (statusW - 10 * dpr) / stTextW : 1);

      card.statusBg.clear();
      card.statusBg.fillStyle(statusInfo.color, 1);
      card.statusBg.fillRoundedRect(-statusW / 2, -statusH / 2, statusW, statusH, statusH / 2);
      card.statusBg.lineStyle(2 * dpr, 0xffffff, 0.95);
      card.statusBg.strokeRoundedRect(-statusW / 2, -statusH / 2, statusW, statusH, statusH / 2);

      if (isHorizontal) {
        card.statusBadge.setPosition(w / 2 - statusW / 2 - 8 * dpr, 0);
      } else {
        card.statusBadge.setPosition(0, -h / 2 + 2 * dpr);
      }
    } else {
      card.statusBadge.setVisible(false);
    }

    // Layout emoji & label cleanly for either horizontal slot pill or vertical card
    if (isHorizontal) {
      var artBoxSize = Math.min(h - pad * 2, w * 0.32);
      var artCx = -w / 2 + pad + artBoxSize / 2;
      var emojiPx = Math.round(Math.min(artBoxSize * 0.72, 42 * dpr));
      var namePx = Math.round(Math.min(h * 0.33, 21 * dpr));
      var labelZoneStart = -w / 2 + pad + artBoxSize + 6 * dpr;
      var rightReserved = hasStatus ? statusW + 14 * dpr : state === 'locked' ? 36 * dpr : pad;
      var labelZoneEnd = w / 2 - rightReserved;
      var maxLabelW = Math.max(40 * dpr, labelZoneEnd - labelZoneStart);

      this._drawCardArtDecor(card, artCx, 0, artBoxSize, artBoxSize, emojiPx);
      card.nameText.setScale(1);
      card.nameText.setFontSize(namePx + 'px');
      if (card.nameText.width > maxLabelW) {
        card.nameText.setScale(maxLabelW / card.nameText.width);
      }
      card.nameText.setPosition((labelZoneStart + labelZoneEnd) / 2, 0);
    } else {
      var emojiPxV = Math.round(Math.min(h * 0.4, w * 0.4, 52 * dpr));
      var namePxV = Math.round(Math.min(h * 0.19, w * 0.145, 21 * dpr));
      var maxLabelWV = Math.max(40 * dpr, w - pad * 2);

      this._drawCardArtDecor(card, 0, -h * 0.14, w - pad * 2, h * 0.56, emojiPxV);
      card.nameText.setScale(1);
      card.nameText.setFontSize(namePxV + 'px');
      if (card.nameText.width > maxLabelWV) {
        card.nameText.setScale(maxLabelWV / card.nameText.width);
      }
      card.nameText.setPosition(0, h * 0.28);
    }

    // Checkmark badge on locked cards during normal build phase
    var showLockedCheck = state === 'locked' && !this.whatIf.active;
    card.checkBadge.setVisible(showLockedCheck);
    if (showLockedCheck) {
      var br = Math.round(Math.min(13 * dpr, Math.min(w, h) * 0.2));
      card.checkBg.clear();
      card.checkBg.fillStyle(0x2ec45c, 1);
      card.checkBg.fillCircle(0, 0, br);
      card.checkBg.lineStyle(2 * dpr, 0xffffff, 1);
      card.checkBg.strokeCircle(0, 0, br);
      card.checkMark.setFontSize(Math.round(br * 1.2) + 'px');
      card.checkBadge.setPosition(w / 2 - br - 8 * dpr, isHorizontal ? 0 : -h / 2 + br + 8 * dpr);
    }

    if (this.whatIf.active) {
      if (this.whatIf.phase === 'choose') {
        setContainerHitBox(card, w, h, { draggable: false });
        card.input.enabled = true;
      } else {
        card.disableInteractive();
      }
    } else {
      setContainerHitBox(card, w, h, { draggable: !card.isLocked });
    }
  };

  GameScene.prototype._drawCardArtDecor = function (card, cx, cy, boxW, boxH, emojiPx) {
    var dpr = this.dpr;
    var g = card.artDecorGfx;
    var variant = card.cardData.artVariant || 'default';
    g.clear();
    card.emojiText.setFlipX(false);
    card.emojiText.setScale(1);
    card.emojiText.setFontSize(emojiPx + 'px');

    if (variant === 'heron') {
      // Tall wading heron facing right, standing on long orange legs in pond ripples
      card.emojiText.setFlipX(true);
      card.emojiText.setScale(0.84, 1.12);
      card.emojiText.setPosition(cx - 2 * dpr, cy - emojiPx * 0.14);

      var waterY = cy + Math.min(boxH * 0.36, emojiPx * 0.56);
      g.lineStyle(2 * dpr, 0x38bdf8, 0.85);
      g.strokeEllipse(cx, waterY, Math.min(boxW * 0.72, emojiPx * 1.15), 7 * dpr);

      // Long slender wading legs
      var legTop = cy + emojiPx * 0.1;
      g.lineStyle(2.4 * dpr, 0xea580c, 1);
      g.lineBetween(cx - 4 * dpr, legTop, cx - 5 * dpr, waterY);
      g.lineBetween(cx + 3 * dpr, legTop, cx + 4 * dpr, waterY);

      // White heron crest & longer orange pointed beak
      g.fillStyle(0xffffff, 0.95);
      g.fillTriangle(cx - emojiPx * 0.18, cy - emojiPx * 0.42, cx - emojiPx * 0.42, cy - emojiPx * 0.56, cx - emojiPx * 0.28, cy - emojiPx * 0.32);
      g.fillStyle(0xf59e0b, 1);
      g.fillTriangle(cx + emojiPx * 0.22, cy - emojiPx * 0.32, cx + emojiPx * 0.56, cy - emojiPx * 0.26, cx + emojiPx * 0.22, cy - emojiPx * 0.2);
    } else if (variant === 'small_bird') {
      // Compact plump songbird facing left, perched on a leafy forest twig
      card.emojiText.setFlipX(false);
      card.emojiText.setScale(0.8, 0.8);
      card.emojiText.setPosition(cx, cy - emojiPx * 0.08);

      g.fillStyle(0xfef08a, 0.75);
      g.fillCircle(cx, cy - emojiPx * 0.06, emojiPx * 0.44);

      var branchY = cy + Math.min(boxH * 0.32, emojiPx * 0.42);
      var bw = Math.min(boxW * 0.68, emojiPx * 1.1);
      g.lineStyle(3.2 * dpr, 0x8b5a2b, 1);
      g.lineBetween(cx - bw / 2, branchY + 3 * dpr, cx + bw / 2, branchY - 3 * dpr);

      g.fillStyle(0x22c55e, 1);
      g.fillEllipse(cx + bw * 0.36, branchY - 6 * dpr, 9 * dpr, 5 * dpr);
      g.fillEllipse(cx + bw * 0.22, branchY + 3 * dpr, 8 * dpr, 4.5 * dpr);
    } else if (variant === 'krill') {
      card.emojiText.setScale(0.76, 0.76);
      card.emojiText.setPosition(cx - emojiPx * 0.1, cy + emojiPx * 0.06);
      g.fillStyle(0xfb7185, 0.55);
      g.fillCircle(cx + emojiPx * 0.32, cy - emojiPx * 0.24, 4 * dpr);
      g.fillCircle(cx + emojiPx * 0.2, cy - emojiPx * 0.38, 3 * dpr);
      g.lineStyle(1.6 * dpr, 0x7dd3fc, 0.85);
      g.strokeCircle(cx + emojiPx * 0.34, cy + emojiPx * 0.18, 3.5 * dpr);
    } else if (variant === 'small_fish') {
      card.emojiText.setFlipX(true);
      card.emojiText.setScale(0.82, 0.82);
      card.emojiText.setPosition(cx - 2 * dpr, cy + 2 * dpr);
      g.lineStyle(1.6 * dpr, 0x38bdf8, 0.85);
      g.strokeCircle(cx + emojiPx * 0.38, cy - emojiPx * 0.22, 3.5 * dpr);
      g.strokeCircle(cx + emojiPx * 0.28, cy - emojiPx * 0.38, 2.5 * dpr);
    } else if (variant === 'pond_fish') {
      card.emojiText.setScale(1.04, 1.04);
      card.emojiText.setPosition(cx, cy - 2 * dpr);
      g.lineStyle(1.8 * dpr, 0x38bdf8, 0.65);
      g.strokeEllipse(cx, cy + emojiPx * 0.42, emojiPx * 0.95, 6 * dpr);
    } else {
      card.emojiText.setPosition(cx, cy);
    }
  };

  GameScene.prototype._drawArrow = function (x1, y1, x2, y2, thickness, headSize, isBroken) {
    var g = this.arrowsGfx;
    var angle = Math.atan2(y2 - y1, x2 - x1);
    var dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);
    if (dist < 6) return;

    var cos = Math.cos(angle);
    var sin = Math.sin(angle);
    var perpX = -sin;
    var perpY = cos;
    var hw = thickness / 2;
    var shaftEnd = Math.max(2, dist - headSize);
    var sx = x1 + cos * shaftEnd;
    var sy = y1 + sin * shaftEnd;
    var headHalf = headSize * 0.72;

    // Soft shadow pass
    var offY = 3 * this.dpr;
    g.fillStyle(cfg.COLORS.shadow, isBroken ? 0.08 : 0.16);
    g.beginPath();
    g.moveTo(x1 + perpX * hw, y1 + perpY * hw + offY);
    g.lineTo(sx + perpX * hw, sy + perpY * hw + offY);
    g.lineTo(sx + perpX * headHalf, sy + perpY * headHalf + offY);
    g.lineTo(x2, y2 + offY);
    g.lineTo(sx - perpX * headHalf, sy - perpY * headHalf + offY);
    g.lineTo(sx - perpX * hw, sy - perpY * hw + offY);
    g.lineTo(x1 - perpX * hw, y1 - perpY * hw + offY);
    g.closePath();
    g.fillPath();

    // Main golden arrow (muted slate when a What-If energy link is broken)
    g.fillStyle(isBroken ? 0xb8ccc0 : cfg.COLORS.arrowFill, isBroken ? 0.55 : 1);
    g.lineStyle(2.5 * this.dpr, isBroken ? 0x7c9685 : cfg.COLORS.arrowStroke, isBroken ? 0.65 : 1);
    g.beginPath();
    g.moveTo(x1 + perpX * hw, y1 + perpY * hw);
    g.lineTo(sx + perpX * hw, sy + perpY * hw);
    g.lineTo(sx + perpX * headHalf, sy + perpY * headHalf);
    g.lineTo(x2, y2);
    g.lineTo(sx - perpX * headHalf, sy - perpY * headHalf);
    g.lineTo(sx - perpX * hw, sy - perpY * hw);
    g.lineTo(x1 - perpX * hw, y1 - perpY * hw);
    g.closePath();
    g.fillPath();
    g.strokePath();
  };

  GameScene.prototype._drawChainArrows = function () {
    var dpr = this.dpr;
    this.arrowsGfx.clear();
    var broken = this.whatIf.active ? this.whatIf.brokenLinks : [];
    for (var a = 0; a < 3; a++) {
      var isBroken = broken.indexOf(a) !== -1;
      if (this.isPortrait) {
        var lowerSlot = this.slots[a];
        var upperSlot = this.slots[a + 1];
        this._drawArrow(
          this.scale.width / 2,
          lowerSlot.y - lowerSlot.slotH / 2 - 3 * dpr,
          this.scale.width / 2,
          upperSlot.y + upperSlot.slotH / 2 + 3 * dpr,
          8 * dpr,
          10 * dpr,
          isBroken
        );
      } else {
        var leftSlot = this.slots[a];
        var rightSlot = this.slots[a + 1];
        this._drawArrow(
          leftSlot.x + leftSlot.slotW / 2 + 5 * dpr,
          leftSlot.y,
          rightSlot.x - rightSlot.slotW / 2 - 5 * dpr,
          rightSlot.y,
          9 * dpr,
          13 * dpr,
          isBroken
        );
      }
    }
    this._drawSunGuide(this.backdrop.getSunCenter(), this.slots[0]);
  };

  GameScene.prototype._drawSunGuide = function (sunPos, slot0) {
    var g = this.arrowsGfx;
    var startX;
    var startY;
    var endX;
    var endY;
    var ctrlX;
    var ctrlY;

    if (this.isPortrait) {
      startX = sunPos.x - 4 * this.dpr;
      startY = sunPos.y + 26 * this.dpr;
      endX = slot0.x - slot0.slotW / 2 - 6 * this.dpr;
      endY = slot0.y;
      if (endY <= startY + 20 * this.dpr) return;
      ctrlX = Math.max(10 * this.dpr, slot0.x - slot0.slotW * 0.62);
      ctrlY = (startY + endY) * 0.56;
    } else {
      startX = sunPos.x + 30 * this.dpr;
      startY = sunPos.y + 28 * this.dpr;
      endX = slot0.x - slot0.slotW * 0.34;
      endY = slot0.y - slot0.slotH * 0.56;
      if (endY <= startY + 12 * this.dpr) return;
      ctrlX = (startX + endX) * 0.45;
      ctrlY = (startY + endY) * 0.42;
    }

    var curve = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(startX, startY),
      new Phaser.Math.Vector2(ctrlX, ctrlY),
      new Phaser.Math.Vector2(endX, endY)
    );
    var pts = curve.getPoints(this.isPortrait ? 24 : 16);
    g.fillStyle(0xffe066, 0.75);
    for (var i = 1; i < pts.length - 1; i++) {
      g.fillCircle(pts[i].x, pts[i].y, 2.5 * this.dpr);
    }
  };

  GameScene.prototype._drawSoundButton = function (sBtnSize) {
    var dpr = this.dpr;
    var muted = window.SoundFX.isMuted();
    this.soundBtnGfx.clear();
    this.soundBtnGfx.fillStyle(cfg.COLORS.shadow, 0.16);
    this.soundBtnGfx.fillCircle(0, 3 * dpr, sBtnSize / 2);
    this.soundBtnGfx.fillStyle(muted ? 0xfff0f0 : 0xffffff, 0.96);
    this.soundBtnGfx.fillCircle(0, 0, sBtnSize / 2);
    this.soundBtnGfx.lineStyle(2.5 * dpr, muted ? 0xe5989b : 0xc9e4d2, 1);
    this.soundBtnGfx.strokeCircle(0, 0, sBtnSize / 2);
  };

  GameScene.prototype._onResize = function (gameSize) {
    this.dpr = this.game.registry.get('dpr') || 1;
    this._layout(gameSize.width, gameSize.height);
  };

  GameScene.prototype._layout = function (width, height) {
    var dpr = this.dpr;
    var cssW = width / dpr;
    var cssH = height / dpr;
    this.isPortrait = cssW < 680 && cssH > cssW;

    // Position sun cleanly in top-left where energy starts
    var sunRadius = Math.round(
      (this.isPortrait ? Math.max(22, Math.min(30, cssW * 0.068)) : Math.max(30, Math.min(44, Math.min(cssW, cssH) * 0.062))) * dpr
    );
    var sunX = this.isPortrait ? Math.max(sunRadius * 1.35, width * 0.1) : Math.max(sunRadius * 1.5, width * 0.09);
    var sunY = this.isPortrait ? Math.max(sunRadius * 1.3, 40 * dpr) : Math.max(sunRadius * 1.35, height * 0.11);
    this.backdrop.layout(width, height, dpr, { x: sunX, y: sunY, radius: sunRadius });

    // Top-right Biomes & Sound buttons
    var sBtnSize = Math.round((this.isPortrait ? 38 : 42) * dpr);
    var sMargin = Math.round(12 * dpr);
    var btnGap = Math.round(8 * dpr);
    this.soundBtn.setPosition(width - sMargin - sBtnSize / 2, sMargin + sBtnSize / 2);
    this._drawSoundButton(sBtnSize);
    this.soundBtnText.setText(window.SoundFX.isMuted() ? '🔇' : '🔊');
    this.soundBtnText.setFontSize(Math.round(18 * dpr) + 'px');
    setContainerHitBox(this.soundBtn, sBtnSize, sBtnSize);

    this.biomesBtn.setPosition(this.soundBtn.x - sBtnSize - btnGap, sMargin + sBtnSize / 2);
    this.biomesBtnGfx.clear();
    this.biomesBtnGfx.fillStyle(cfg.COLORS.shadow, 0.16);
    this.biomesBtnGfx.fillCircle(0, 3 * dpr, sBtnSize / 2);
    this.biomesBtnGfx.fillStyle(0xffffff, 0.96);
    this.biomesBtnGfx.fillCircle(0, 0, sBtnSize / 2);
    this.biomesBtnGfx.lineStyle(2.5 * dpr, 0xc9e4d2, 1);
    this.biomesBtnGfx.strokeCircle(0, 0, sBtnSize / 2);
    this.biomesBtnText.setFontSize(Math.round(18 * dpr) + 'px');
    setContainerHitBox(this.biomesBtn, sBtnSize, sBtnSize);

    // Header & rule pill (safely bounded between sun and top-right buttons on narrow phones)
    var shortLandscape = !this.isPortrait && cssH < 500;
    var titlePx = this.isPortrait ? (cssW < 380 ? 20 : 24) : shortLandscape ? 22 : cssH < 560 ? 24 : 30;
    this.headerTitle.setScale(1);
    this.headerTitle.setFontSize(Math.round(titlePx * dpr) + 'px');
    this.headerTitle.setStroke('#FFFFFF', 5 * dpr);
    var sunSafeRight = sunX + sunRadius * 1.45;
    var btnsSafeLeft = this.biomesBtn.x - sBtnSize / 2 - 8 * dpr;
    var maxTitleW = Math.max(120 * dpr, btnsSafeLeft - sunSafeRight);
    if (this.headerTitle.width > maxTitleW) {
      this.headerTitle.setScale(maxTitleW / this.headerTitle.width);
    }
    var titleCenterX = cssW < 450 ? (sunSafeRight + btnsSafeLeft) / 2 : width / 2;
    this.headerTitle.setPosition(titleCenterX, (this.isPortrait ? 26 : shortLandscape ? 22 : 34) * dpr);

    var pillY = this.headerTitle.y + (this.isPortrait ? 26 : shortLandscape ? 24 : 32) * dpr;
    this.rulePillText.setText(
      this.isPortrait ? 'Arrows (⬆) point from food to eater' : 'Arrows (➔) point from food to eater'
    );
    this.rulePillText.setFontSize(Math.round((this.isPortrait ? 12.5 : 14.5) * dpr) + 'px');
    this.rulePillText.setPosition(width / 2, pillY);
    var pillBounds = this.rulePillText.getBounds();
    var rPillW = Math.min(width - 108 * dpr, pillBounds.width + 26 * dpr);
    var rPillH = 26 * dpr;
    this.rulePillGfx.clear();
    this.rulePillGfx.fillStyle(0xffffff, 0.88);
    this.rulePillGfx.fillRoundedRect(width / 2 - rPillW / 2, pillY - rPillH / 2, rPillW, rPillH, rPillH / 2);

    this.arrowsGfx.clear();

    if (this.isPortrait) {
      this._layoutPortrait(width, height, dpr, cssW, cssH, pillY);
    } else {
      this._layoutDesktop(width, height, dpr, cssW, cssH, pillY);
    }

    // Update feedback banner
    this._drawFeedbackBanner();

    // Position cards cleanly (either locked in their slot or resting in tray)
    for (var sIdx = 0; sIdx < this.slots.length; sIdx++) {
      this.slots[sIdx].setAlpha(1);
    }
    for (var i = 0; i < this.cards.length; i++) {
      var card = this.cards[i];
      if (!card.isDragging) {
        this.tweens.killTweensOf(card);
        card.isAnimating = false;
      }
      if (this.whatIf.active && card.isLocked) {
        var wiSlot = this.slots[card.cardData.order];
        var wiEff = this.whatIf.cardEffects[card.cardData.id];
        var wiVisual = this._getWhatIfVisualForCard(card);
        card.setPosition(wiSlot.x, wiSlot.y);
        card.setAlpha(wiEff && wiEff.kind === 'removed' ? 0.42 : wiEff && (wiEff.kind === 'starve' || wiEff.kind === 'shrink') ? 0.65 : 1);
        card.setScale(wiEff ? (wiEff.kind === 'removed' ? 0.92 : wiEff.kind === 'grow' || wiEff.kind === 'multiply' ? 1.06 : 0.9) : 1);
        this._drawCardVisual(card, wiSlot.slotW, wiSlot.slotH, wiVisual);
        this._repositionMultiplyExtras(card);
      } else if (card.isLocked) {
        card.setAlpha(1);
        card.setScale(1);
        var targetSlot = this.slots[card.cardData.order];
        card.setPosition(targetSlot.x, targetSlot.y);
        this._drawCardVisual(card, targetSlot.slotW, targetSlot.slotH, 'locked');
      } else {
        card.setAlpha(1);
        if (!card.isDragging) {
          card.setScale(card.isSelected ? 1.07 : 1);
          card.setPosition(card.homeX, card.homeY);
        }
        this._drawCardVisual(
          card,
          card.cardW,
          card.cardH,
          card.isDragging ? 'lifted' : card.isSelected ? 'selected' : 'default'
        );
      }
    }

    this._drawChainArrows();

    if (this.whatIf.active) {
      this._layoutWhatIfPanel();
    }

    if (this.winShown) {
      this._layoutWinModal(width, height);
    }
  };

  GameScene.prototype._layoutPortrait = function (width, height, dpr, cssW, cssH, pillY) {
    var topY = pillY / dpr + 16;
    var bottomPad = Math.max(16, cssH * 0.03);
    var usableH = cssH - topY - bottomPad;

    // 4 vertical slots stacked bottom-to-top (1: grass at bottom -> 4: snake at top) + upward arrows + feedback + 2x2 tray
    var slotW = Math.min(cssW - 48, 316) * dpr;
    var slotH = Math.max(50, Math.min(70, usableH * 0.112)) * dpr;
    var arrowGap = Math.max(18, Math.min(25, usableH * 0.037)) * dpr;
    var chainH = 4 * slotH + 3 * arrowGap;

    var topSlotY = topY * dpr + slotH / 2;
    for (var i = 0; i < 4; i++) {
      var s = this.slots[i];
      var visualRowFromTop = 3 - i;
      s.slotW = slotW;
      s.slotH = slotH;
      s.setPosition(width / 2, topSlotY + visualRowFromTop * (slotH + arrowGap));
      this._drawSlotVisual(s);
    }

    var chainBottom = topSlotY - slotH / 2 + chainH;
    var feedbackY = chainBottom + Math.max(30 * dpr, (height - bottomPad * dpr - chainBottom) * 0.15);
    this.feedbackContainer.setPosition(width / 2, feedbackY);

    // 2x2 Card Tray at the bottom (fits viewport without scrolling)
    var trayTop = feedbackY + 35 * dpr;
    var trayAvailH = height - bottomPad * dpr - trayTop;
    this.trayZone = {
      x: width / 2,
      top: trayTop,
      w: width - 28 * dpr,
      h: Math.max(120 * dpr, trayAvailH),
    };
    var gapX = 14 * dpr;
    var gapY = 12 * dpr;
    var cardW = Math.min(176 * dpr, (width - 36 * dpr - gapX) / 2);
    var cardH = Math.max(64 * dpr, Math.min(92 * dpr, (trayAvailH - gapY) / 2));

    var leftX = width / 2 - cardW / 2 - gapX / 2;
    var rightX = width / 2 + cardW / 2 + gapX / 2;
    var row0Y = trayTop + (trayAvailH - (cardH * 2 + gapY)) / 2 + cardH / 2;
    var row1Y = row0Y + cardH + gapY;

    for (var c = 0; c < this.cards.length; c++) {
      var card = this.cards[c];
      var col = c % 2;
      var row = Math.floor(c / 2);
      card.cardW = cardW;
      card.cardH = cardH;
      card.homeX = col === 0 ? leftX : rightX;
      card.homeY = row === 0 ? row0Y : row1Y;
    }
  };

  GameScene.prototype._layoutDesktop = function (width, height, dpr, cssW, cssH, pillY) {
    var shortLandscape = cssH < 500;
    var topY = pillY / dpr + (shortLandscape ? 12 : 22);
    var bottomPad = Math.max(shortLandscape ? 14 : 24, cssH * 0.05);
    var usableH = cssH - topY - bottomPad;

    var slotW = Math.max(106, Math.min(168, (cssW - 180) / 4.8)) * dpr;
    var slotH = Math.max(shortLandscape ? 84 : 112, Math.min(196, usableH * 0.35)) * dpr;
    var arrowGap = Math.max(30, Math.min(58, (cssW - 4 * (slotW / dpr) - 64) / 3)) * dpr;

    var totalChainW = 4 * slotW + 3 * arrowGap;
    var startX = (width - totalChainW) / 2 + slotW / 2;
    var slotY = topY * dpr + slotH / 2 + Math.max(6 * dpr, (usableH * dpr - slotH * 2 - 70 * dpr) * 0.16);

    for (var i = 0; i < 4; i++) {
      var s = this.slots[i];
      s.slotW = slotW;
      s.slotH = slotH;
      s.setPosition(startX + i * (slotW + arrowGap), slotY);
      this._drawSlotVisual(s);
    }

    var feedbackGap = Math.max(shortLandscape ? 28 : 34, Math.min(54, usableH * 0.08)) * dpr;
    var feedbackY = slotY + slotH / 2 + feedbackGap;
    this.feedbackContainer.setPosition(width / 2, feedbackY);

    var trayTop = feedbackY + (shortLandscape ? 30 : 40) * dpr;
    var trayAvailH = height - bottomPad * dpr - trayTop;
    var trayCardW = slotW;
    var trayCardH = Math.max(76 * dpr, Math.min(slotH * 0.94, trayAvailH));
    var trayGap = Math.max(18 * dpr, Math.min(34 * dpr, arrowGap * 0.8));
    var totalTrayW = 4 * trayCardW + 3 * trayGap;
    this.trayZone = {
      x: width / 2,
      top: trayTop,
      w: Math.min(width - 36 * dpr, Math.max(totalTrayW + 60 * dpr, 560 * dpr)),
      h: Math.max(84 * dpr, trayAvailH),
    };
    var trayStartX = (width - totalTrayW) / 2 + trayCardW / 2;
    var trayY = trayTop + Math.max(0, (trayAvailH - trayCardH) / 2) + trayCardH / 2;

    for (var c = 0; c < this.cards.length; c++) {
      var card = this.cards[c];
      card.cardW = trayCardW;
      card.cardH = trayCardH;
      card.homeX = trayStartX + c * (trayCardW + trayGap);
      card.homeY = trayY;
    }
  };

  GameScene.prototype._createWhatIfUI = function () {
    var self = this;

    // 1. Choose-organism panel
    this.wiChooseBg = this.add.graphics();
    this.wiChooseTitle = this.add
      .text(0, 0, '🔬  What If? Mode', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '20px',
        fontStyle: '700',
        color: '#1E4631',
      })
      .setOrigin(0.5);
    this.wiChooseSub = this.add
      .text(0, 0, 'Tap any living thing in the chain to remove it!', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '15px',
        fontStyle: '500',
        color: '#466D57',
        align: 'center',
      })
      .setOrigin(0.5);

    this.wiChoosePlayAgainGfx = this.add.graphics();
    this.wiChoosePlayAgainLabel = this.add
      .text(0, 0, '🔄  Play Again', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '17px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    this.wiChoosePlayAgainBtn = this.add.container(0, 0, [
      this.wiChoosePlayAgainGfx,
      this.wiChoosePlayAgainLabel,
    ]);
    this.wiChoosePlayAgainBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      self.scene.restart({ biomeId: self.biomeId });
    });

    this.wiChooseGroup = this.add.container(0, 0, [
      this.wiChooseBg,
      this.wiChooseTitle,
      this.wiChooseSub,
      this.wiChoosePlayAgainBtn,
    ]);

    // 2. Prediction choice buttons (3 options)
    this.wiPredictGroup = this.add.container(0, 0);
    this.wiChoiceBtns = [];
    for (var i = 0; i < 3; i++) {
      var btnBg = this.add.graphics();
      var btnLabel = this.add
        .text(0, 0, '', {
          fontFamily: cfg.FONT_FAMILY,
          fontSize: '15px',
          fontStyle: '600',
          color: '#1E4631',
          align: 'center',
        })
        .setOrigin(0.5);
      var btn = this.add.container(0, 0, [btnBg, btnLabel]);
      btn.bgGfx = btnBg;
      btn.labelText = btnLabel;
      btn.choiceIndex = i;
      this._bindWhatIfChoiceBtn(btn);
      this.wiChoiceBtns.push(btn);
      this.wiPredictGroup.add(btn);
    }

    // 3. Result summary panel (explanation + Try Another + Play Again)
    this.wiResultBg = this.add.graphics();
    this.wiResultTitle = this.add
      .text(0, 0, '', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '19px',
        fontStyle: '700',
        color: '#1E4631',
        align: 'center',
      })
      .setOrigin(0.5);
    this.wiResultBody = this.add
      .text(0, 0, '', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '15px',
        fontStyle: '500',
        color: '#355B45',
        align: 'center',
      })
      .setOrigin(0.5);

    this.wiTryAnotherGfx = this.add.graphics();
    this.wiTryAnotherLabel = this.add
      .text(0, 0, '🔬  Try Another', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '17px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    this.wiTryAnotherBtn = this.add.container(0, 0, [this.wiTryAnotherGfx, this.wiTryAnotherLabel]);
    this.wiTryAnotherBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      self._resetWhatIfRound();
    });

    this.wiResultPlayAgainGfx = this.add.graphics();
    this.wiResultPlayAgainLabel = this.add
      .text(0, 0, '🔄  Play Again', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '17px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    this.wiResultPlayAgainBtn = this.add.container(0, 0, [
      this.wiResultPlayAgainGfx,
      this.wiResultPlayAgainLabel,
    ]);
    this.wiResultPlayAgainBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      self.scene.restart({ biomeId: self.biomeId });
    });

    this.wiResultGroup = this.add.container(0, 0, [
      this.wiResultBg,
      this.wiResultTitle,
      this.wiResultBody,
      this.wiTryAnotherBtn,
      this.wiResultPlayAgainBtn,
    ]);

    this.whatIfLayer.add([this.wiChooseGroup, this.wiPredictGroup, this.wiResultGroup]);
  };

  GameScene.prototype._bindWhatIfChoiceBtn = function (btn) {
    var self = this;
    btn.on('pointerover', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      if (self.whatIf.active && self.whatIf.phase === 'predict') {
        self.tweens.add({ targets: btn, scaleX: 1.03, scaleY: 1.03, duration: 100 });
      }
    });
    btn.on('pointerout', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      if (self.whatIf.active && self.whatIf.phase === 'predict') {
        self.tweens.add({ targets: btn, scaleX: 1, scaleY: 1, duration: 100 });
      }
    });
    btn.on('pointerdown', function () {
      if (!self.whatIf.active || self.whatIf.phase !== 'predict') return;
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      self._pickWhatIfPrediction(btn.choiceIndex);
    });
  };

  GameScene.prototype._getCardStatusPillInfo = function (card) {
    if (!this.whatIf.active) return null;
    var eff = this.whatIf.cardEffects[card.cardData.id];
    if (eff) {
      var colorMap = {
        removed: 0xd9534f,
        grow: 0x22994a,
        multiply: 0xe08e00,
        shrink: 0xd96b43,
        starve: 0xc8553d,
      };
      return { label: eff.badge, color: colorMap[eff.kind] || 0x466d57 };
    }
    if (this.whatIf.phase === 'choose') {
      if (this.whatIf.testedIds[card.cardData.id]) {
        return { label: '✓ Tried', color: 0x3b9c62 };
      }
      return { label: 'Remove?', color: 0xff9f1c };
    }
    return null;
  };

  GameScene.prototype._getWhatIfVisualForCard = function (card) {
    var eff = this.whatIf.cardEffects[card.cardData.id];
    if (eff) {
      if (eff.kind === 'removed') return 'whatif-removed';
      if (eff.kind === 'grow' || eff.kind === 'multiply') return 'whatif-grow';
      return 'whatif-shrink';
    }
    return this.whatIf.phase === 'choose' ? 'whatif-choose' : 'locked';
  };

  GameScene.prototype._clearWhatIfExtras = function () {
    for (var i = 0; i < this.cards.length; i++) {
      var c = this.cards[i];
      if (c.extraSprites && c.extraSprites.length) {
        for (var j = 0; j < c.extraSprites.length; j++) {
          if (c.extraSprites[j] && c.extraSprites[j].destroy) {
            c.extraSprites[j].destroy();
          }
        }
        c.extraSprites = [];
      }
    }
  };

  GameScene.prototype._repositionMultiplyExtras = function (card) {
    if (!card.extraSprites || !card.extraSprites.length) return;
    var dpr = this.dpr;
    var offsets = this.isPortrait
      ? [
          { x: -card.cardW * 0.42, y: -card.cardH * 0.34 },
          { x: card.cardW * 0.42, y: -card.cardH * 0.34 },
        ]
      : [
          { x: -card.cardW * 0.36, y: -card.cardH * 0.28 },
          { x: card.cardW * 0.36, y: -card.cardH * 0.28 },
        ];
    for (var i = 0; i < card.extraSprites.length; i++) {
      var sp = card.extraSprites[i];
      var off = offsets[i % offsets.length];
      sp.setPosition(card.x + off.x, card.y + off.y);
      sp.setFontSize(Math.round(24 * dpr) + 'px');
    }
  };

  GameScene.prototype._enterWhatIfMode = function () {
    this.winShown = false;
    this.modalLayer.setVisible(false);
    this.whatIf.active = true;
    this.whatIfLayer.setVisible(true);
    this._resetWhatIfRound();
  };

  GameScene.prototype._resetWhatIfRound = function () {
    this._clearWhatIfExtras();
    this.whatIf.phase = 'choose';
    this.whatIf.removedCardId = null;
    this.whatIf.scenario = null;
    this.whatIf.shuffledChoices = [];
    this.whatIf.chosenIndex = -1;
    this.whatIf.predictionCorrect = false;
    this.whatIf.cardEffects = {};
    this.whatIf.brokenLinks = [];

    this._setFeedback('🤔 Tap one living thing to remove it!', 'info');
    this._layout(this.scale.width, this.scale.height);

    // Subtle playful wave on the 4 chain cards to show they're tappable
    for (var i = 0; i < this.cards.length; i++) {
      var c = this.cards[i];
      this.tweens.add({
        targets: c,
        scaleX: 1.05,
        scaleY: 1.05,
        duration: 150,
        delay: i * 55,
        yoyo: true,
        ease: 'Sine.easeInOut',
      });
    }
  };

  GameScene.prototype._selectWhatIfRemoval = function (card) {
    if (!this.whatIf.active || this.whatIf.phase !== 'choose') return;
    var cardId = card.cardData.id;
    var scenario = this.level.whatIfMap[cardId];
    if (!scenario) return;

    window.SoundFX.playRemove();
    this.whatIf.phase = 'predict';
    this.whatIf.removedCardId = cardId;
    this.whatIf.scenario = scenario;
    this.whatIf.chosenIndex = -1;
    this.whatIf.predictionCorrect = false;
    this.whatIf.cardEffects = {};
    this.whatIf.cardEffects[cardId] = { cardId: cardId, kind: 'removed', badge: 'Removed' };
    this.whatIf.brokenLinks = [];

    // Shuffle a copy of the 3 prediction choices
    var copy = scenario.choices.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    this.whatIf.shuffledChoices = copy;

    // Immediately show removed card fade + poof
    this.sparkleEmitter.explode(14, card.x, card.y);
    this._setFeedback('🤔 ' + scenario.question, 'energy');
    this._layout(this.scale.width, this.scale.height);

    // Entrance pop for choice buttons
    for (var b = 0; b < this.wiChoiceBtns.length; b++) {
      var btn = this.wiChoiceBtns[b];
      btn.setScale(0.9);
      btn.setAlpha(0);
      this.tweens.add({
        targets: btn,
        scaleX: 1,
        scaleY: 1,
        alpha: 1,
        duration: 240,
        delay: b * 65,
        ease: 'Back.easeOut',
      });
    }
  };

  GameScene.prototype._pickWhatIfPrediction = function (choiceIndex) {
    if (!this.whatIf.active || this.whatIf.phase !== 'predict') return;
    var choice = this.whatIf.shuffledChoices[choiceIndex];
    if (!choice) return;

    this.whatIf.phase = 'animating';
    this.whatIf.chosenIndex = choiceIndex;
    this.whatIf.predictionCorrect = Boolean(choice.isCorrect);
    this.whatIf.testedIds[this.whatIf.removedCardId] = true;

    if (this.whatIf.predictionCorrect) {
      window.SoundFX.playCorrect();
      this._setFeedback('🌟 Great prediction! Watch what happens!', 'success');
    } else {
      window.SoundFX.playWrong();
      this._setFeedback('💡 Good guess! Watch what really happens...', 'wrong');
    }

    // Re-render choice buttons to reveal right vs chosen highlight
    this._layoutWhatIfPanel();

    var self = this;
    this.time.delayedCall(620, function () {
      self._playWhatIfAnimation();
    });
  };

  GameScene.prototype._playWhatIfAnimation = function () {
    var self = this;
    var scenario = this.whatIf.scenario;
    if (!scenario) return;

    this.whatIf.brokenLinks = scenario.brokenLinks.slice();
    this._drawChainArrows();

    var findCard = function (id) {
      for (var i = 0; i < self.cards.length; i++) {
        if (self.cards[i].cardData.id === id) return self.cards[i];
      }
      return null;
    };

    var effects = scenario.effects;
    var runStep = function (stepIdx) {
      if (!self.whatIf.active || self.whatIf.phase !== 'animating') return;
      if (stepIdx >= effects.length) {
        self.time.delayedCall(380, function () {
          if (!self.whatIf.active) return;
          self.whatIf.phase = 'result';
          if (self.whatIf.predictionCorrect) {
            window.SoundFX.playCorrect();
          }
          self._layoutWhatIfPanel();
        });
        return;
      }

      var eff = effects[stepIdx];
      self.whatIf.cardEffects[eff.cardId] = eff;
      var card = findCard(eff.cardId);
      if (card) {
        var slot = self.slots[card.cardData.order];
        self._drawCardVisual(card, slot.slotW, slot.slotH, self._getWhatIfVisualForCard(card));
        self.tweens.killTweensOf(card);

        if (eff.kind === 'removed') {
          window.SoundFX.playRemove();
          self.sparkleEmitter.explode(14, card.x, card.y);
          self.tweens.add({
            targets: card,
            scaleX: 0.92,
            scaleY: 0.92,
            alpha: 0.42,
            duration: 280,
            ease: 'Sine.easeOut',
          });
        } else if (eff.kind === 'grow' || eff.kind === 'multiply') {
          window.SoundFX.playGrow();
          self.sparkleEmitter.explode(18, card.x, card.y);
          slot.glowGfx.setAlpha(0.95);
          self.tweens.add({ targets: slot.glowGfx, alpha: 0, duration: 480, ease: 'Sine.easeOut' });
          self.tweens.add({
            targets: card,
            scaleX: 1.13,
            scaleY: 1.13,
            duration: 180,
            yoyo: true,
            ease: 'Back.easeOut',
            onComplete: function () {
              card.setScale(1.06);
            },
          });

          if (eff.kind === 'multiply') {
            var offsets = self.isPortrait
              ? [
                  { x: -card.cardW * 0.42, y: -card.cardH * 0.34 },
                  { x: card.cardW * 0.42, y: -card.cardH * 0.34 },
                ]
              : [
                  { x: -card.cardW * 0.36, y: -card.cardH * 0.28 },
                  { x: card.cardW * 0.36, y: -card.cardH * 0.28 },
                ];
            for (var m = 0; m < offsets.length; m++) {
              var extra = self.add
                .text(card.x + offsets[m].x, card.y + offsets[m].y, card.cardData.emoji, {
                  fontFamily: cfg.EMOJI_FONT_FAMILY,
                  fontSize: Math.round(24 * self.dpr) + 'px',
                  padding: { x: 6 * self.dpr, y: 6 * self.dpr },
                })
                .setOrigin(0.5)
                .setDepth(27)
                .setScale(0.1);
              card.extraSprites.push(extra);
              self.tweens.add({
                targets: extra,
                scaleX: 1,
                scaleY: 1,
                duration: 260,
                delay: m * 70,
                ease: 'Back.easeOut',
              });
            }
          }
        } else {
          window.SoundFX.playShrink();
          var baseX = slot.x;
          self.tweens.add({
            targets: card,
            x: baseX - 6 * self.dpr,
            duration: 55,
            yoyo: true,
            repeat: 1,
            onComplete: function () {
              card.x = baseX;
            },
          });
          self.tweens.add({
            targets: card,
            scaleX: 0.9,
            scaleY: 0.9,
            alpha: 0.65,
            duration: 300,
            ease: 'Sine.easeOut',
          });
        }
      }

      self.time.delayedCall(460, function () {
        runStep(stepIdx + 1);
      });
    };

    runStep(0);
  };

  GameScene.prototype._layoutWhatIfPanel = function () {
    var dpr = this.dpr;
    var zone = this.trayZone;
    var phase = this.whatIf.phase;
    var shortLandscape = !this.isPortrait && this.scale.height / dpr < 500;

    this.wiChooseGroup.setVisible(phase === 'choose');
    this.wiPredictGroup.setVisible(phase === 'predict' || phase === 'animating');
    this.wiResultGroup.setVisible(phase === 'result');

    var centerY = zone.top + zone.h / 2;

    if (phase === 'choose') {
      var cw = Math.min(zone.w, this.isPortrait ? 360 * dpr : 540 * dpr);
      var ch = Math.min(zone.h, shortLandscape ? 86 * dpr : 152 * dpr);
      var cr = 24 * dpr;
      this.wiChooseGroup.setPosition(zone.x, centerY);
      this.wiChooseBg.clear();
      this.wiChooseBg.fillStyle(cfg.COLORS.shadow, 0.16);
      this.wiChooseBg.fillRoundedRect(-cw / 2, -ch / 2 + 6 * dpr, cw, ch, cr);
      this.wiChooseBg.fillStyle(0xfffdf7, 0.98);
      this.wiChooseBg.fillRoundedRect(-cw / 2, -ch / 2, cw, ch, cr);
      this.wiChooseBg.lineStyle(3.5 * dpr, 0xffa62b, 1);
      this.wiChooseBg.strokeRoundedRect(-cw / 2, -ch / 2, cw, ch, cr);

      var btnW = Math.min(180 * dpr, cw * 0.48);
      var btnH = Math.min(44 * dpr, ch * 0.36);

      if (shortLandscape) {
        this.wiChooseTitle.setFontSize(Math.round(17 * dpr) + 'px');
        this.wiChooseTitle.setPosition(-cw * 0.16, -12 * dpr);
        this.wiChooseSub.setFontSize(Math.round(13 * dpr) + 'px');
        this.wiChooseSub.setWordWrapWidth(cw * 0.56);
        this.wiChooseSub.setPosition(-cw * 0.16, 14 * dpr);
        this.wiChoosePlayAgainBtn.setPosition(cw * 0.27, 0);
      } else {
        this.wiChooseTitle.setFontSize(Math.round(Math.min(20 * dpr, ch * 0.16)) + 'px');
        this.wiChooseTitle.setPosition(0, -ch * 0.27);
        this.wiChooseSub.setFontSize(Math.round(Math.min(15 * dpr, ch * 0.115)) + 'px');
        this.wiChooseSub.setWordWrapWidth(cw - 28 * dpr);
        this.wiChooseSub.setPosition(0, -ch * 0.03);
        this.wiChoosePlayAgainBtn.setPosition(0, ch * 0.27);
      }

      this._drawPillButton(this.wiChoosePlayAgainGfx, btnW, btnH, cfg.COLORS.btnGreen, cfg.COLORS.btnGreenDark);
      this.wiChoosePlayAgainLabel.setFontSize(Math.round(Math.min(16 * dpr, btnH * 0.42)) + 'px');
      this.wiChoosePlayAgainLabel.setPosition(0, -1 * dpr);
      setContainerHitBox(this.wiChoosePlayAgainBtn, btnW, btnH);
      return;
    }

    if (phase === 'predict' || phase === 'animating') {
      this.wiPredictGroup.setPosition(zone.x, centerY);
      var choices = this.whatIf.shuffledChoices;
      var gap = (this.isPortrait ? 8 : 14) * dpr;

      for (var i = 0; i < 3; i++) {
        var btn = this.wiChoiceBtns[i];
        var chData = choices[i];
        var bw;
        var bh;
        var bx;
        var by;

        if (this.isPortrait) {
          bw = Math.min(zone.w, 370 * dpr);
          bh = Math.max(40 * dpr, Math.min(58 * dpr, (zone.h - gap * 2) / 3));
          bx = 0;
          by = (i - 1) * (bh + gap);
        } else {
          bw = Math.min(256 * dpr, (zone.w - gap * 2) / 3);
          bh = Math.max(66 * dpr, Math.min(118 * dpr, zone.h - 6 * dpr));
          bx = (i - 1) * (bw + gap);
          by = 0;
        }

        btn.setPosition(bx, by);
        btn.setScale(1);

        var bgCol = 0xfffdf7;
        var borderCol = 0x8dc99e;
        var borderW = 3 * dpr;
        var txtCol = '#1E4631';

        if (phase === 'animating' && chData) {
          if (chData.isCorrect) {
            bgCol = 0xe8fcef;
            borderCol = 0x2ec45c;
            borderW = 4 * dpr;
            txtCol = '#166534';
          } else if (i === this.whatIf.chosenIndex) {
            bgCol = 0xfff1f0;
            borderCol = 0xff7575;
            borderW = 4 * dpr;
            txtCol = '#9E2A2B';
          } else {
            bgCol = 0xf5f7f6;
            borderCol = 0xcfdad3;
            txtCol = '#6A8273';
          }
        }

        var br = Math.min(18 * dpr, bh / 2);
        btn.bgGfx.clear();
        btn.bgGfx.fillStyle(cfg.COLORS.shadow, 0.14);
        btn.bgGfx.fillRoundedRect(-bw / 2, -bh / 2 + 4 * dpr, bw, bh, br);
        btn.bgGfx.fillStyle(bgCol, 0.98);
        btn.bgGfx.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, br);
        btn.bgGfx.lineStyle(borderW, borderCol, 1);
        btn.bgGfx.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, br);

        var fontPx = Math.round(Math.min(15.5 * dpr, this.isPortrait ? bh * 0.31 : bh * 0.18));
        btn.labelText.setColor(txtCol);
        btn.labelText.setFontSize(Math.max(11.5 * dpr, fontPx) + 'px');
        btn.labelText.setWordWrapWidth(bw - 24 * dpr);
        btn.labelText.setText(chData ? chData.text : '');
        btn.labelText.setPosition(0, 0);

        if (phase === 'predict') {
          setContainerHitBox(btn, bw, bh);
          btn.input.enabled = true;
        } else if (btn.input) {
          btn.disableInteractive();
        }
      }
      return;
    }

    if (phase === 'result') {
      var rw = Math.min(zone.w, this.isPortrait ? 370 * dpr : 640 * dpr);
      var rh = Math.min(zone.h, shortLandscape ? 94 * dpr : 176 * dpr);
      var rr = 24 * dpr;
      this.wiResultGroup.setPosition(zone.x, centerY);

      var ok = this.whatIf.predictionCorrect;
      this.wiResultBg.clear();
      this.wiResultBg.fillStyle(cfg.COLORS.shadow, 0.18);
      this.wiResultBg.fillRoundedRect(-rw / 2, -rh / 2 + 6 * dpr, rw, rh, rr);
      this.wiResultBg.fillStyle(0xfffdf7, 0.99);
      this.wiResultBg.fillRoundedRect(-rw / 2, -rh / 2, rw, rh, rr);
      this.wiResultBg.lineStyle(4 * dpr, ok ? 0x30b55b : 0xffa62b, 1);
      this.wiResultBg.strokeRoundedRect(-rw / 2, -rh / 2, rw, rh, rr);

      var expText = this.whatIf.scenario ? this.whatIf.scenario.explanation : '';
      this.wiResultTitle.setText(ok ? '🌟 You predicted right!' : '🔍 Here is what happened:');

      if (shortLandscape) {
        var rBtnW = Math.min(148 * dpr, rw * 0.28);
        var rBtnH = Math.min(34 * dpr, rh * 0.38);
        this.wiResultTitle.setFontSize(Math.round(14.5 * dpr) + 'px');
        this.wiResultTitle.setPosition(-rw * 0.16, -rh * 0.24);
        this.wiResultBody.setFontSize(Math.round(12.5 * dpr) + 'px');
        this.wiResultBody.setWordWrapWidth(rw * 0.6);
        this.wiResultBody.setText(expText);
        this.wiResultBody.setPosition(-rw * 0.16, rh * 0.14);

        this.wiTryAnotherBtn.setPosition(rw * 0.32, -rBtnH * 0.6);
        this.wiResultPlayAgainBtn.setPosition(rw * 0.32, rBtnH * 0.6);
        this._drawPillButton(this.wiTryAnotherGfx, rBtnW, rBtnH, 0xff9f1c, 0xd97706);
        this._drawPillButton(this.wiResultPlayAgainGfx, rBtnW, rBtnH, cfg.COLORS.btnGreen, cfg.COLORS.btnGreenDark);
        this.wiTryAnotherLabel.setFontSize(Math.round(13 * dpr) + 'px');
        this.wiResultPlayAgainLabel.setFontSize(Math.round(13 * dpr) + 'px');
        this.wiTryAnotherLabel.setPosition(0, -1 * dpr);
        this.wiResultPlayAgainLabel.setPosition(0, -1 * dpr);
        setContainerHitBox(this.wiTryAnotherBtn, rBtnW, rBtnH);
        setContainerHitBox(this.wiResultPlayAgainBtn, rBtnW, rBtnH);
      } else {
        var bW = Math.min(182 * dpr, (rw - 36 * dpr) / 2);
        var bH = Math.max(38 * dpr, Math.min(46 * dpr, rh * 0.28));
        var bGap = 12 * dpr;

        this.wiResultTitle.setFontSize(Math.round(Math.min(18.5 * dpr, rh * 0.135)) + 'px');
        this.wiResultTitle.setPosition(0, -rh * 0.32);

        this.wiResultBody.setFontSize(Math.round(Math.min(14.5 * dpr, rh * 0.105)) + 'px');
        this.wiResultBody.setWordWrapWidth(rw - 28 * dpr);
        this.wiResultBody.setText(expText);
        this.wiResultBody.setPosition(0, -rh * 0.03);

        var btnY = rh / 2 - bH / 2 - 12 * dpr;
        this.wiTryAnotherBtn.setPosition(-bW / 2 - bGap / 2, btnY);
        this.wiResultPlayAgainBtn.setPosition(bW / 2 + bGap / 2, btnY);
        this._drawPillButton(this.wiTryAnotherGfx, bW, bH, 0xff9f1c, 0xd97706);
        this._drawPillButton(this.wiResultPlayAgainGfx, bW, bH, cfg.COLORS.btnGreen, cfg.COLORS.btnGreenDark);
        var lblPx = Math.round(Math.min(15.5 * dpr, bW * 0.1));
        this.wiTryAnotherLabel.setFontSize(lblPx + 'px');
        this.wiResultPlayAgainLabel.setFontSize(lblPx + 'px');
        this.wiTryAnotherLabel.setPosition(0, -1 * dpr);
        this.wiResultPlayAgainLabel.setPosition(0, -1 * dpr);
        setContainerHitBox(this.wiTryAnotherBtn, bW, bH);
        setContainerHitBox(this.wiResultPlayAgainBtn, bW, bH);
      }
    }
  };

  GameScene.prototype._animateIntro = function () {
    for (var i = 0; i < this.slots.length; i++) {
      var s = this.slots[i];
      s.setScale(0.85);
      s.setAlpha(0);
      this.tweens.add({
        targets: s,
        scaleX: 1,
        scaleY: 1,
        alpha: 1,
        duration: 280,
        delay: i * 65,
        ease: 'Back.easeOut',
      });
    }

    for (var c = 0; c < this.cards.length; c++) {
      var card = this.cards[c];
      var destY = card.homeY;
      card.y = destY + 34 * this.dpr;
      card.setScale(0.85);
      card.setAlpha(0);
      this.tweens.add({
        targets: card,
        y: destY,
        scaleX: 1,
        scaleY: 1,
        alpha: 1,
        duration: 320,
        delay: 160 + c * 70,
        ease: 'Back.easeOut',
      });
    }
  };

  GameScene.prototype._cleanup = function () {
    this._clearWhatIfExtras();
    this.scale.off('resize', this._onResize, this);
    this.input.off('pointerup');
  };

  GameScene.prototype.update = function (time, delta) {
    this.backdrop.update(time, delta);
  };

  return GameScene;
})();
