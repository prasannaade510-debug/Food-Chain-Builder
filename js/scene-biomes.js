/**
 * Biome selection screen with 4 food-chain levels and completion stars.
 * Fits cleanly on phone portrait (2x2) and desktop/landscape (4-across) with no scrolling.
 */
window.BiomeSelectScene = (function () {
  var cfg = window.FoodChainConfig;

  function setHitBox(container, w, h) {
    container.setSize(w, h);
    if (!container.input) {
      container.setInteractive({
        hitArea: new Phaser.Geom.Rectangle(0, 0, w, h),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      });
    } else {
      container.input.hitArea.setSize(w, h);
    }
  }

  function BiomeSelectScene() {
    Phaser.Scene.call(this, { key: 'BiomeSelectScene' });
  }

  BiomeSelectScene.prototype = Object.create(Phaser.Scene.prototype);
  BiomeSelectScene.prototype.constructor = BiomeSelectScene;

  BiomeSelectScene.prototype.create = function () {
    this.dpr = this.game.registry.get('dpr') || Math.min(window.devicePixelRatio || 1, 2);
    this.transitioning = false;
    this.backdrop = new window.GrasslandBackdrop(this, this.dpr, 'grassland');

    this.uiLayer = this.add.container(0, 0).setDepth(10);
    this.cardsGroup = this.add.container(0, 0);

    this.titleText = this.add
      .text(0, 0, 'Choose a Biome!', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '32px',
        fontStyle: '700',
        color: '#1E4631',
        stroke: '#FFFFFF',
        strokeThickness: 5 * this.dpr,
      })
      .setOrigin(0.5);

    this.progressBg = this.add.graphics();
    var doneCount = window.FoodChainProgress.getCompletedCount();
    this.progressText = this.add
      .text(0, 0, '⭐ ' + doneCount + ' / ' + window.FOOD_CHAIN_BIOMES.length + ' Completed', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '14px',
        fontStyle: '700',
        color: '#20633C',
      })
      .setOrigin(0.5);

    // Back button top-left
    this.backBtnGfx = this.add.graphics();
    this.backBtnLabel = this.add
      .text(0, 0, '◀', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '18px',
        fontStyle: '700',
        color: '#1E4631',
      })
      .setOrigin(0.5);
    this.backBtn = this.add.container(0, 0, [this.backBtnGfx, this.backBtnLabel]);

    // Sound mute button top-right
    this.soundBtnGfx = this.add.graphics();
    this.soundBtnText = this.add
      .text(0, 0, window.SoundFX.isMuted() ? '🔇' : '🔊', {
        fontFamily: cfg.EMOJI_FONT_FAMILY,
        fontSize: '20px',
        padding: { x: 6 * this.dpr, y: 6 * this.dpr },
      })
      .setOrigin(0.5);
    this.soundBtn = this.add.container(0, 0, [this.soundBtnGfx, this.soundBtnText]);

    this.biomeCards = [];
    for (var i = 0; i < window.FOOD_CHAIN_BIOMES.length; i++) {
      this.biomeCards.push(this._createBiomeCard(window.FOOD_CHAIN_BIOMES[i], i));
    }

    // Living World unlock button (unlocks once Grassland is completed)
    this.livingBtnGfx = this.add.graphics();
    this.livingBtnLabel = this.add
      .text(0, 0, '', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '17px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    this.livingBtn = this.add.container(0, 0, [this.livingBtnGfx, this.livingBtnLabel]);

    this.uiLayer.add([
      this.progressBg,
      this.titleText,
      this.progressText,
      this.backBtn,
      this.soundBtn,
      this.cardsGroup,
      this.livingBtn,
    ]);

    this._bindHeaderInteractions();
    this._layout(this.scale.width, this.scale.height);

    // Staggered card pop-in
    for (var c = 0; c < this.biomeCards.length; c++) {
      var card = this.biomeCards[c];
      card.setScale(0.88);
      card.setAlpha(0);
      this.tweens.add({
        targets: card,
        scaleX: 1,
        scaleY: 1,
        alpha: 1,
        duration: 300,
        delay: c * 60,
        ease: 'Back.easeOut',
      });
    }

    this.scale.on('resize', this._onResize, this);
    this.events.once('shutdown', function () {
      this.scale.off('resize', this._onResize, this);
    }, this);
  };

  BiomeSelectScene.prototype._createBiomeCard = function (biome, index) {
    var self = this;
    var shadowGfx = this.add.graphics();
    var bgGfx = this.add.graphics();

    var iconText = this.add
      .text(0, 0, biome.icon, {
        fontFamily: cfg.EMOJI_FONT_FAMILY,
        fontSize: '42px',
        padding: { x: 10 * this.dpr, y: 10 * this.dpr },
      })
      .setOrigin(0.5);

    var nameText = this.add
      .text(0, 0, biome.name, {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '22px',
        fontStyle: '700',
        color: '#1E4631',
      })
      .setOrigin(0.5);

    var chainStr = biome.chain
      .map(function (c) {
        return c.emoji;
      })
      .join(' ➔ ');
    var chainPreview = this.add
      .text(0, 0, chainStr, {
        fontFamily: cfg.EMOJI_FONT_FAMILY,
        fontSize: '18px',
        color: '#D97706',
        padding: { x: 6 * this.dpr, y: 6 * this.dpr },
      })
      .setOrigin(0.5);

    var starBg = this.add.graphics();
    var starIcon = this.add
      .text(0, 0, '⭐', {
        fontFamily: cfg.EMOJI_FONT_FAMILY,
        fontSize: '18px',
        padding: { x: 4 * this.dpr, y: 4 * this.dpr },
      })
      .setOrigin(0.5);
    var starBadge = this.add.container(0, 0, [starBg, starIcon]);

    var playPillGfx = this.add.graphics();
    var playPillText = this.add
      .text(0, 0, 'Play', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '16px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    var playPill = this.add.container(0, 0, [playPillGfx, playPillText]);

    var card = this.add.container(0, 0, [
      shadowGfx,
      bgGfx,
      iconText,
      nameText,
      chainPreview,
      starBadge,
      playPill,
    ]);

    card.biome = biome;
    card.index = index;
    card.shadowGfx = shadowGfx;
    card.bgGfx = bgGfx;
    card.iconText = iconText;
    card.nameText = nameText;
    card.chainPreview = chainPreview;
    card.starBg = starBg;
    card.starIcon = starIcon;
    card.starBadge = starBadge;
    card.playPillGfx = playPillGfx;
    card.playPillText = playPillText;
    card.playPill = playPill;

    card.on('pointerover', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      if (self.transitioning) return;
      self.tweens.add({ targets: card, scaleX: 1.04, scaleY: 1.04, duration: 120, ease: 'Sine.easeOut' });
    });
    card.on('pointerout', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      if (self.transitioning) return;
      self.tweens.add({ targets: card, scaleX: 1, scaleY: 1, duration: 120, ease: 'Sine.easeOut' });
    });
    card.on('pointerdown', function () {
      if (self.transitioning) return;
      self.transitioning = true;
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      self.tweens.add({
        targets: card,
        scaleX: 0.94,
        scaleY: 0.94,
        duration: 85,
        yoyo: true,
        onComplete: function () {
          self.scene.start('GameScene', { biomeId: biome.id });
        },
      });
    });

    this.cardsGroup.add(card);
    return card;
  };

  BiomeSelectScene.prototype._bindHeaderInteractions = function () {
    var self = this;
    this.backBtn.on('pointerdown', function () {
      if (self.transitioning) return;
      self.transitioning = true;
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      self.scene.start('StartScene');
    });

    this.soundBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      var muted = window.SoundFX.toggleMute();
      self.soundBtnText.setText(muted ? '🔇' : '🔊');
      self._drawCircleBtn(self.soundBtnGfx, Math.round(42 * self.dpr), muted ? 0xfff0f0 : 0xffffff, muted ? 0xe5989b : 0xc9e4d2);
      if (!muted) window.SoundFX.playTap();
    });

    this.livingBtn.on('pointerover', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      if (!self.transitioning && window.FoodChainProgress.isCompleted('grassland')) {
        self.tweens.add({ targets: self.livingBtn, scaleX: 1.04, scaleY: 1.04, duration: 110 });
      }
    });
    this.livingBtn.on('pointerout', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      self.tweens.add({ targets: self.livingBtn, scaleX: 1, scaleY: 1, duration: 110 });
    });
    this.livingBtn.on('pointerdown', function () {
      if (self.transitioning) return;
      window.SoundFX.unlock();
      if (window.FoodChainProgress.isCompleted('grassland')) {
        self.transitioning = true;
        window.SoundFX.playTap();
        self.tweens.add({
          targets: self.livingBtn,
          scaleX: 0.95,
          scaleY: 0.95,
          duration: 80,
          yoyo: true,
          onComplete: function () {
            self.scene.start('LivingWorldScene', { biomeId: 'grassland' });
          },
        });
      } else {
        window.SoundFX.playWrong();
        self.tweens.add({
          targets: self.livingBtn,
          x: self.livingBtn.x - 6 * self.dpr,
          duration: 50,
          yoyo: true,
          repeat: 2,
          onComplete: function () {
            self.livingBtn.x = self.scale.width / 2;
          },
        });
      }
    });
  };

  BiomeSelectScene.prototype._drawCircleBtn = function (gfx, size, fill, border) {
    var dpr = this.dpr;
    gfx.clear();
    gfx.fillStyle(cfg.COLORS.shadow, 0.16);
    gfx.fillCircle(0, 3 * dpr, size / 2);
    gfx.fillStyle(fill, 0.96);
    gfx.fillCircle(0, 0, size / 2);
    gfx.lineStyle(2.5 * dpr, border, 1);
    gfx.strokeCircle(0, 0, size / 2);
  };

  BiomeSelectScene.prototype._onResize = function (gameSize) {
    this.dpr = this.game.registry.get('dpr') || 1;
    this._layout(gameSize.width, gameSize.height);
  };

  BiomeSelectScene.prototype._layout = function (width, height) {
    var dpr = this.dpr;
    var cssW = width / dpr;
    var cssH = height / dpr;
    var isPortrait = cssW < 680 && cssH > cssW;
    var shortLandscape = !isPortrait && cssH < 500;

    var sunRadius = Math.round(
      (isPortrait ? Math.max(20, Math.min(28, cssW * 0.065)) : Math.max(26, Math.min(38, Math.min(cssW, cssH) * 0.055))) * dpr
    );
    this.backdrop.layout(width, height, dpr, {
      x: width * 0.84,
      y: Math.max(sunRadius * 1.4, 46 * dpr),
      radius: sunRadius,
    });

    // Header buttons
    var btnSize = Math.round((isPortrait ? 38 : 42) * dpr);
    var margin = Math.round(14 * dpr);
    this.backBtn.setPosition(margin + btnSize / 2, margin + btnSize / 2);
    this._drawCircleBtn(this.backBtnGfx, btnSize, 0xffffff, 0xc9e4d2);
    this.backBtnLabel.setFontSize(Math.round(17 * dpr) + 'px');
    setHitBox(this.backBtn, btnSize, btnSize);

    this.soundBtn.setPosition(width - margin - btnSize / 2, margin + btnSize / 2);
    var muted = window.SoundFX.isMuted();
    this._drawCircleBtn(this.soundBtnGfx, btnSize, muted ? 0xfff0f0 : 0xffffff, muted ? 0xe5989b : 0xc9e4d2);
    this.soundBtnText.setText(muted ? '🔇' : '🔊');
    this.soundBtnText.setFontSize(Math.round(18 * dpr) + 'px');
    setHitBox(this.soundBtn, btnSize, btnSize);

    // Header title + completed stars pill
    var titlePx = isPortrait ? (cssW < 360 ? 22 : 26) : shortLandscape ? 23 : 32;
    this.titleText.setFontSize(Math.round(titlePx * dpr) + 'px');
    this.titleText.setStroke('#FFFFFF', 5 * dpr);
    this.titleText.setPosition(width / 2, (isPortrait ? 28 : shortLandscape ? 24 : 36) * dpr);

    var pillY = this.titleText.y + (isPortrait ? 28 : shortLandscape ? 26 : 34) * dpr;
    var doneCount = window.FoodChainProgress.getCompletedCount();
    this.progressText.setText('⭐ ' + doneCount + ' / ' + window.FOOD_CHAIN_BIOMES.length + ' Stars Earned');
    this.progressText.setFontSize(Math.round((isPortrait ? 13 : 14.5) * dpr) + 'px');
    this.progressText.setPosition(width / 2, pillY);
    var pb = this.progressText.getBounds();
    var pW = Math.min(width - 100 * dpr, pb.width + 28 * dpr);
    var pH = 26 * dpr;
    this.progressBg.clear();
    this.progressBg.fillStyle(0xffffff, 0.9);
    this.progressBg.fillRoundedRect(width / 2 - pW / 2, pillY - pH / 2, pW, pH, pH / 2);

    // Card Grid sizing (2x2 on phone portrait, 4-across on desktop/landscape) + Living World bar
    var livingBtnH = Math.round((isPortrait ? 44 : shortLandscape ? 38 : 48) * dpr);
    var livingGap = Math.round((isPortrait ? 12 : shortLandscape ? 10 : 16) * dpr);
    var topY = pillY + (isPortrait ? 18 : shortLandscape ? 16 : 26) * dpr;
    var bottomPad = Math.max((isPortrait ? 12 : 18) * dpr, height * 0.03) + livingBtnH + livingGap;
    var availH = height - topY - bottomPad;

    var cols = isPortrait ? 2 : 4;
    var rows = isPortrait ? 2 : 1;
    var gapX = (isPortrait ? 12 : Math.max(12, Math.min(22, cssW * 0.02))) * dpr;
    var gapY = (isPortrait ? 12 : 0) * dpr;

    var maxGridW = isPortrait ? Math.min(cssW - 26, 420) * dpr : Math.min(cssW - 44, 1020) * dpr;
    var cardW = Math.min(isPortrait ? 195 * dpr : 236 * dpr, (maxGridW - gapX * (cols - 1)) / cols);
    var cardH = Math.min((isPortrait ? 222 : 300) * dpr, (availH - gapY * (rows - 1)) / rows);

    var totalW = cols * cardW + (cols - 1) * gapX;
    var totalH = rows * cardH + (rows - 1) * gapY;
    var startX = (width - totalW) / 2 + cardW / 2;
    var startY = topY + Math.max(0, (availH - totalH) / 2) + cardH / 2;

    for (var i = 0; i < this.biomeCards.length; i++) {
      var card = this.biomeCards[i];
      var col = i % cols;
      var row = Math.floor(i / cols);
      card.setAlpha(1);
      card.setScale(1);
      card.setPosition(startX + col * (cardW + gapX), startY + row * (cardH + gapY));
      this._drawBiomeCardVisual(card, cardW, cardH);
    }

    // Living World bottom button (unlocked after Grassland is completed)
    var unlocked = window.FoodChainProgress.isCompleted('grassland');
    var lBtnW = Math.min(totalW, isPortrait ? 360 * dpr : 380 * dpr);
    var lBtnY = startY + totalH - cardH / 2 + livingGap + livingBtnH / 2;
    this.livingBtn.setPosition(width / 2, lBtnY);
    this.livingBtn.setScale(1);
    this.livingBtnGfx.clear();
    this.livingBtnGfx.fillStyle(cfg.COLORS.shadow, 0.16);
    this.livingBtnGfx.fillRoundedRect(-lBtnW / 2, -livingBtnH / 2 + 5 * dpr, lBtnW, livingBtnH, livingBtnH / 2);
    this.livingBtnGfx.fillStyle(unlocked ? 0x0d9488 : 0x9eb8a8, 1);
    this.livingBtnGfx.fillRoundedRect(-lBtnW / 2, -livingBtnH / 2 + 2.5 * dpr, lBtnW, livingBtnH, livingBtnH / 2);
    this.livingBtnGfx.fillStyle(unlocked ? 0x14b8a6 : 0xb5cbbd, 1);
    this.livingBtnGfx.fillRoundedRect(-lBtnW / 2, -livingBtnH / 2, lBtnW, livingBtnH, livingBtnH / 2);
    this.livingBtnLabel.setText(
      unlocked ? '🌍  Living World (Grassland)' : '🔒  Living World — Beat Grassland first!'
    );
    this.livingBtnLabel.setScale(1);
    this.livingBtnLabel.setFontSize(Math.round(Math.min(16.5 * dpr, livingBtnH * 0.42)) + 'px');
    if (this.livingBtnLabel.width > lBtnW - 24 * dpr) {
      this.livingBtnLabel.setScale((lBtnW - 24 * dpr) / this.livingBtnLabel.width);
    }
    this.livingBtnLabel.setColor(unlocked ? '#FFFFFF' : '#2C4A38');
    setHitBox(this.livingBtn, lBtnW, livingBtnH);
  };

  BiomeSelectScene.prototype._drawBiomeCardVisual = function (card, w, h) {
    var dpr = this.dpr;
    var biome = card.biome;
    var completed = window.FoodChainProgress.isCompleted(biome.id);
    var r = Math.min(24 * dpr, Math.min(w, h) * 0.16);

    card.shadowGfx.clear();
    card.shadowGfx.fillStyle(cfg.COLORS.shadow, 0.18);
    card.shadowGfx.fillRoundedRect(-w / 2, -h / 2 + 7 * dpr, w, h, r);

    card.bgGfx.clear();
    card.bgGfx.fillStyle(0xfffdf7, 0.98);
    card.bgGfx.fillRoundedRect(-w / 2, -h / 2, w, h, r);

    var pad = 8 * dpr;
    var artH = h * 0.43;
    card.bgGfx.fillStyle(biome.tintHex, 0.95);
    card.bgGfx.fillRoundedRect(-w / 2 + pad, -h / 2 + pad, w - pad * 2, artH, Math.max(12 * dpr, r - 6 * dpr));

    card.bgGfx.lineStyle((completed ? 4 : 3) * dpr, completed ? 0xf59e0b : biome.accentColor, 1);
    card.bgGfx.strokeRoundedRect(-w / 2, -h / 2, w, h, r);

    // Biome icon & name
    var iconPx = Math.round(Math.min(h * 0.2, w * 0.28, 46 * dpr));
    card.iconText.setFontSize(iconPx + 'px');
    card.iconText.setPosition(0, -h / 2 + pad + artH * 0.42);

    var namePx = Math.round(Math.min(h * 0.105, w * 0.145, 22 * dpr));
    card.nameText.setScale(1);
    card.nameText.setFontSize(namePx + 'px');
    if (card.nameText.width > w - pad * 2) {
      card.nameText.setScale((w - pad * 2) / card.nameText.width);
    }
    card.nameText.setPosition(0, -h / 2 + pad + artH * 0.84);

    // Mini 4-emoji chain preview strip
    var previewPx = Math.round(Math.min(w * 0.088, h * 0.085, 17 * dpr));
    card.chainPreview.setScale(1);
    card.chainPreview.setFontSize(Math.max(10 * dpr, previewPx) + 'px');
    var maxPrevW = w - 16 * dpr;
    if (card.chainPreview.width > maxPrevW) {
      card.chainPreview.setScale(maxPrevW / card.chainPreview.width);
    }
    card.chainPreview.setPosition(0, h * 0.13);

    // Star badge top-right
    var starR = Math.round(Math.min(16 * dpr, Math.min(w, h) * 0.11));
    card.starBadge.setPosition(w / 2 - starR - 10 * dpr, -h / 2 + starR + 10 * dpr);
    card.starBg.clear();
    card.starBg.fillStyle(completed ? 0xfef08a : 0xe5efe9, 1);
    card.starBg.fillCircle(0, 0, starR);
    card.starBg.lineStyle(2 * dpr, completed ? 0xf59e0b : 0xbad1c3, 1);
    card.starBg.strokeCircle(0, 0, starR);
    card.starIcon.setText(completed ? '⭐' : '☆');
    card.starIcon.setColor(completed ? '#D97706' : '#7D9988');
    card.starIcon.setFontSize(Math.round(starR * (completed ? 1.15 : 1.25)) + 'px');

    // Bottom Play pill
    var pW = Math.min(w * 0.72, 130 * dpr);
    var pH = Math.max(28 * dpr, Math.min(38 * dpr, h * 0.16));
    var pY = h / 2 - pH / 2 - 12 * dpr;
    card.playPill.setPosition(0, pY);
    card.playPillGfx.clear();
    card.playPillGfx.fillStyle(biome.accentColor, 1);
    card.playPillGfx.fillRoundedRect(-pW / 2, -pH / 2, pW, pH, pH / 2);
    card.playPillText.setText(completed ? 'Play Again' : 'Play');
    card.playPillText.setFontSize(Math.round(Math.min(15 * dpr, pH * 0.48)) + 'px');

    setHitBox(card, w, h);
  };

  BiomeSelectScene.prototype.update = function (time, delta) {
    this.backdrop.update(time, delta);
  };

  return BiomeSelectScene;
})();
