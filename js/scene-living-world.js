/**
 * Living World mode (unlocked after completing Grassland).
 * Animated creatures move around the meadow, seek food, eat, multiply, or starve.
 * Grass regrows with sunlight unless a Drought is active.
 * Includes a 30-second Rescue Mission: balance too many grasshoppers with the right number of frogs.
 */
window.LivingWorldScene = (function () {
  var cfg = window.FoodChainConfig;

  var LIMITS = {
    grass: 18,
    grasshopper: 16,
    frog: 10,
    snake: 5,
  };

  var SPECIES_META = [
    { key: 'grass', label: 'Grass', emoji: '🌱', color: 0x39b54a, tint: 0xeafbe7 },
    { key: 'grasshopper', label: 'Hopper', emoji: '🦗', color: 0x7cb518, tint: 0xf4fae0 },
    { key: 'frog', label: 'Frog', emoji: '🐸', color: 0x1fb584, tint: 0xe6fbf4 },
    { key: 'snake', label: 'Snake', emoji: '🐍', color: 0xf59e0b, tint: 0xfff5e4 },
  ];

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

  function LivingWorldScene() {
    Phaser.Scene.call(this, { key: 'LivingWorldScene' });
  }

  LivingWorldScene.prototype = Object.create(Phaser.Scene.prototype);
  LivingWorldScene.prototype.constructor = LivingWorldScene;

  LivingWorldScene.prototype.init = function (data) {
    this.biomeId = (data && data.biomeId) || 'grassland';
  };

  LivingWorldScene.prototype.create = function () {
    this.dpr = this.game.registry.get('dpr') || Math.min(window.devicePixelRatio || 1, 2);
    this.backdrop = new window.GrasslandBackdrop(this, this.dpr, 'grassland');

    this.droughtOverlay = this.add.graphics().setDepth(5).setAlpha(0);
    this.rainLayer = this.add.container(0, 0).setDepth(6);
    this.meadowBg = this.add.graphics().setDepth(8);
    this.worldLayer = this.add.container(0, 0).setDepth(12);
    this.hudLayer = this.add.container(0, 0).setDepth(20);
    this.controlsLayer = this.add.container(0, 0).setDepth(22);
    this.modalLayer = this.add.container(0, 0).setDepth(60).setVisible(false);

    this.fxEmitter = this.add.particles(0, 0, 'sparkle_star', {
      speed: { min: 45 * this.dpr, max: 140 * this.dpr },
      angle: { min: 0, max: 360 },
      scale: { start: 0.72, end: 0 },
      alpha: { start: 0.95, end: 0 },
      lifespan: 420,
      tint: [0x6ce05b, 0xffd93d, 0xffffff],
      emitting: false,
    });
    this.fxEmitter.setDepth(35);

    this.entities = { grass: [], grasshopper: [], frog: [], snake: [] };
    this.meadowRect = { x: 20, y: 120, w: 300, h: 300 };
    this.sim = {
      mode: 'free', // 'free' | 'rescue'
      drought: false,
      rainTimer: 0,
      regrowAccum: 0,
      droughtDecayAccum: 0,
      elapsed: 0,
      rescueTimeLeft: 30,
      rescueEnded: false,
    };
    this.rainDrops = [];
    this.statusState = { text: 'Tap + buttons to add creatures or start a drought!', type: 'info' };

    this._createHeaderAndCounts();
    this._createControls();
    this._createMissionModal();

    this._layout(this.scale.width, this.scale.height);
    this._startFreeMode();

    this.scale.on('resize', this._onResize, this);
    this.events.once('shutdown', this._cleanup, this);
  };

  LivingWorldScene.prototype._createHeaderAndCounts = function () {
    var self = this;

    this.headerTitle = this.add
      .text(0, 0, 'Living World', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '26px',
        fontStyle: '700',
        color: '#1E4631',
        stroke: '#FFFFFF',
        strokeThickness: 5 * this.dpr,
      })
      .setOrigin(0.5);

    this.biomesBtnGfx = this.add.graphics();
    this.biomesBtnText = this.add
      .text(0, 0, '🗺️', {
        fontFamily: cfg.EMOJI_FONT_FAMILY,
        fontSize: '18px',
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
        fontSize: '18px',
        padding: { x: 6 * this.dpr, y: 6 * this.dpr },
      })
      .setOrigin(0.5);
    this.soundBtn = this.add.container(0, 0, [this.soundBtnGfx, this.soundBtnText]);
    this.soundBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      var muted = window.SoundFX.toggleMute();
      self.soundBtnText.setText(muted ? '🔇' : '🔊');
      self._drawTopCircleBtns();
      if (!muted) window.SoundFX.playTap();
    });

    // Live count pills (Grass, Grasshopper, Frog, Snake)
    this.countPills = [];
    for (var i = 0; i < SPECIES_META.length; i++) {
      var sp = SPECIES_META[i];
      var bg = this.add.graphics();
      var txt = this.add
        .text(0, 0, sp.emoji + ' 0', {
          fontFamily: cfg.FONT_FAMILY,
          fontSize: '15px',
          fontStyle: '700',
          color: '#1E4631',
          padding: { x: 4 * this.dpr, y: 4 * this.dpr },
        })
        .setOrigin(0.5);
      var pill = this.add.container(0, 0, [bg, txt]);
      pill.bgGfx = bg;
      pill.label = txt;
      pill.meta = sp;
      this.countPills.push(pill);
      this.hudLayer.add(pill);
    }

    // Status / Rescue Mission banner
    this.statusBg = this.add.graphics();
    this.statusText = this.add
      .text(0, 0, '', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '14px',
        fontStyle: '600',
        color: '#1E4631',
        align: 'center',
      })
      .setOrigin(0.5);
    this.statusContainer = this.add.container(0, 0, [this.statusBg, this.statusText]);

    this.hudLayer.add([this.headerTitle, this.biomesBtn, this.soundBtn, this.statusContainer]);
  };

  LivingWorldScene.prototype._createControls = function () {
    var self = this;

    // 4 Add-creature buttons
    this.addBtns = [];
    for (var i = 0; i < SPECIES_META.length; i++) {
      var sp = SPECIES_META[i];
      var bg = this.add.graphics();
      var lbl = this.add
        .text(0, 0, '+ ' + sp.emoji, {
          fontFamily: cfg.FONT_FAMILY,
          fontSize: '17px',
          fontStyle: '700',
          color: '#1E4631',
          padding: { x: 4 * this.dpr, y: 4 * this.dpr },
        })
        .setOrigin(0.5);
      var btn = this.add.container(0, 0, [bg, lbl]);
      btn.bgGfx = bg;
      btn.label = lbl;
      btn.meta = sp;
      this._bindAddBtn(btn);
      this.addBtns.push(btn);
      this.controlsLayer.add(btn);
    }

    // Drought toggle button
    this.droughtBtnGfx = this.add.graphics();
    this.droughtBtnLabel = this.add
      .text(0, 0, '☀️  Drought', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '15px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    this.droughtBtn = this.add.container(0, 0, [this.droughtBtnGfx, this.droughtBtnLabel]);
    this.droughtBtn.on('pointerdown', function () {
      if (self.sim.mode === 'rescue') return;
      window.SoundFX.unlock();
      self._toggleDrought();
    });

    // Rescue Mission / Free Play toggle button
    this.missionBtnGfx = this.add.graphics();
    this.missionBtnLabel = this.add
      .text(0, 0, '🚨  30s Rescue', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '15px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    this.missionBtn = this.add.container(0, 0, [this.missionBtnGfx, this.missionBtnLabel]);
    this.missionBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      if (self.sim.mode === 'rescue') {
        self._startFreeMode();
      } else {
        self._startRescueMission();
      }
    });

    this.controlsLayer.add([this.droughtBtn, this.missionBtn]);
  };

  LivingWorldScene.prototype._bindAddBtn = function (btn) {
    var self = this;
    btn.on('pointerdown', function () {
      if (self.sim.mode === 'rescue' && self.sim.rescueEnded) return;
      if (self.sim.mode === 'rescue' && btn.meta.key !== 'frog') {
        window.SoundFX.unlock();
        window.SoundFX.playTap();
        self._setStatus('Rescue tip: Add frogs (+ 🐸) to balance the grasshoppers!', 'warn');
        return;
      }
      window.SoundFX.unlock();
      self._playerAddCreature(btn.meta.key);
      self.tweens.add({
        targets: btn,
        scaleX: 0.92,
        scaleY: 0.92,
        duration: 70,
        yoyo: true,
      });
    });
  };

  LivingWorldScene.prototype._createMissionModal = function () {
    var self = this;
    this.modalBackdrop = this.add.graphics();
    this.modalCardGfx = this.add.graphics();

    this.modalEmoji = this.add
      .text(0, 0, '🌟', {
        fontFamily: cfg.EMOJI_FONT_FAMILY,
        fontSize: '46px',
        padding: { x: 8 * this.dpr, y: 8 * this.dpr },
      })
      .setOrigin(0.5);
    this.modalTitle = this.add
      .text(0, 0, '', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '30px',
        fontStyle: '700',
        color: '#1E4631',
        align: 'center',
      })
      .setOrigin(0.5);
    this.modalBody = this.add
      .text(0, 0, '', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '16px',
        fontStyle: '500',
        color: '#3D644E',
        align: 'center',
      })
      .setOrigin(0.5);

    this.mReplayGfx = this.add.graphics();
    this.mReplayLbl = this.add
      .text(0, 0, '🚨  Retry Rescue', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '16px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    this.mReplayBtn = this.add.container(0, 0, [this.mReplayGfx, this.mReplayLbl]);
    this.mReplayBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      self._startRescueMission();
    });

    this.mFreeGfx = this.add.graphics();
    this.mFreeLbl = this.add
      .text(0, 0, '🌿  Free World', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '16px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    this.mFreeBtn = this.add.container(0, 0, [this.mFreeGfx, this.mFreeLbl]);
    this.mFreeBtn.on('pointerdown', function () {
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      self._startFreeMode();
    });

    this.modalCard = this.add.container(0, 0, [
      this.modalCardGfx,
      this.modalEmoji,
      this.modalTitle,
      this.modalBody,
      this.mReplayBtn,
      this.mFreeBtn,
    ]);
    this.modalLayer.add([this.modalBackdrop, this.modalCard]);
  };

  LivingWorldScene.prototype._clearAllEntities = function () {
    for (var k in this.entities) {
      if (Object.prototype.hasOwnProperty.call(this.entities, k)) {
        var list = this.entities[k];
        for (var i = 0; i < list.length; i++) {
          list[i].destroy();
        }
        this.entities[k] = [];
      }
    }
  };

  LivingWorldScene.prototype._spawnEntity = function (kind, energyOverride, nxOpt, nyOpt, withPop) {
    var list = this.entities[kind];
    if (!list || list.length >= LIMITS[kind]) return null;

    var emojiMap = { grass: '🌱', grasshopper: '🦗', frog: '🐸', snake: '🐍' };
    var dpr = this.dpr;

    var shadow = this.add.graphics();
    shadow.fillStyle(cfg.COLORS.shadow, 0.16);
    shadow.fillEllipse(0, 12 * dpr, 24 * dpr, 9 * dpr);

    var emoji = this.add
      .text(0, 0, emojiMap[kind], {
        fontFamily: cfg.EMOJI_FONT_FAMILY,
        fontSize: Math.round((kind === 'grass' ? 24 : kind === 'snake' ? 30 : 27) * dpr) + 'px',
        padding: { x: 6 * dpr, y: 6 * dpr },
      })
      .setOrigin(0.5);

    var ent = this.add.container(0, 0, [shadow, emoji]);
    ent.kind = kind;
    ent.shadowGfx = shadow;
    ent.emojiText = emoji;
    ent.nx = nxOpt !== undefined ? nxOpt : 0.08 + Math.random() * 0.84;
    ent.ny = nyOpt !== undefined ? nyOpt : 0.1 + Math.random() * 0.8;
    var angle = Math.random() * Math.PI * 2;
    ent.dirX = Math.cos(angle);
    ent.dirY = Math.sin(angle);
    ent.energy = energyOverride !== undefined ? energyOverride : 0.85;
    ent.meals = 0;
    ent.eatCooldown = 0;
    ent.phase = Math.random() * Math.PI * 2;
    ent.wanderTimer = 0.8 + Math.random() * 1.4;

    this._positionEntityInMeadow(ent);
    list.push(ent);
    this.worldLayer.add(ent);

    if (withPop) {
      ent.setScale(0.2);
      this.tweens.add({
        targets: ent,
        scaleX: 1,
        scaleY: 1,
        duration: 240,
        ease: 'Back.easeOut',
      });
    }

    return ent;
  };

  LivingWorldScene.prototype._removeEntityAt = function (kind, index, withPuff) {
    var list = this.entities[kind];
    if (!list || index < 0 || index >= list.length) return;
    var ent = list.splice(index, 1)[0];
    if (withPuff && this.fxEmitter) {
      this.fxEmitter.explode(6, ent.x, ent.y);
    }
    ent.destroy();
  };

  LivingWorldScene.prototype._positionEntityInMeadow = function (ent) {
    var r = this.meadowRect;
    ent.x = r.x + ent.nx * r.w;
    ent.y = r.y + ent.ny * r.h;
  };

  LivingWorldScene.prototype._startFreeMode = function () {
    this.modalLayer.setVisible(false);
    this._clearAllEntities();
    this.sim.mode = 'free';
    this.sim.drought = false;
    this.sim.rainTimer = 0;
    this.sim.regrowAccum = 0;
    this.sim.droughtDecayAccum = 0;
    this.sim.elapsed = 0;
    this.sim.rescueEnded = false;

    this.droughtOverlay.setAlpha(0);
    this._clearRain();

    // Balanced starter counts so nothing dies out in the first 30 seconds
    for (var g = 0; g < 14; g++) this._spawnEntity('grass', 1.0);
    for (var h = 0; h < 6; h++) this._spawnEntity('grasshopper', 0.8 + Math.random() * 0.15);
    for (var f = 0; f < 3; f++) this._spawnEntity('frog', 0.8 + Math.random() * 0.15);
    for (var s = 0; s < 2; s++) this._spawnEntity('snake', 0.88 + Math.random() * 0.1);

    this._setStatus('Grass grows from sunlight! Add creatures or try a drought.', 'info');
    this._updateCountsUI();
    this._drawControls();
  };

  LivingWorldScene.prototype._startRescueMission = function () {
    this.modalLayer.setVisible(false);
    this._clearAllEntities();
    this.sim.mode = 'rescue';
    this.sim.drought = false;
    this.sim.rainTimer = 0;
    this.sim.regrowAccum = 0;
    this.sim.droughtDecayAccum = 0;
    this.sim.elapsed = 0;
    this.sim.rescueTimeLeft = 30.0;
    this.sim.rescueEnded = false;

    this.droughtOverlay.setAlpha(0);
    this._clearRain();

    // Too many grasshoppers (12), only 1 frog!
    for (var g = 0; g < 13; g++) this._spawnEntity('grass', 1.0);
    for (var h = 0; h < 12; h++) this._spawnEntity('grasshopper', 0.82 + Math.random() * 0.13);
    this._spawnEntity('frog', 0.56);
    this._spawnEntity('snake', 0.94);

    this._setStatus('⏱️ 30s • Add frogs (+ 🐸) so 🦗 lands at 2–7 without wiping them out!', 'warn');
    this._updateCountsUI();
    this._drawControls();
  };

  LivingWorldScene.prototype._playerAddCreature = function (kind) {
    var list = this.entities[kind];
    if (list.length >= LIMITS[kind]) {
      window.SoundFX.playWrong();
      this._setStatus('Meadow has the maximum (' + LIMITS[kind] + ') ' + kind + 's to stay smooth!', 'warn');
      return;
    }

    var startEnergy = this.sim.mode === 'rescue' && kind === 'frog' ? 0.52 : 0.85;
    var spawned = this._spawnEntity(kind, startEnergy, undefined, undefined, true);
    if (spawned) {
      window.SoundFX.playCorrect();
      this.fxEmitter.explode(8, spawned.x, spawned.y);
      if (this.sim.mode === 'free') {
        this._setStatus('Added a ' + kind + '! Watch how the food chain adjusts.', 'success');
      }
      this._updateCountsUI();
    }
  };

  LivingWorldScene.prototype._toggleDrought = function () {
    this.sim.drought = !this.sim.drought;
    if (this.sim.drought) {
      window.SoundFX.playRemove();
      this._clearRain();
      this.tweens.add({ targets: this.droughtOverlay, alpha: 0.25, duration: 350 });
      this._setStatus('☀️ Drought! Grass stopped regrowing and is drying up!', 'warn');
    } else {
      window.SoundFX.playGrow();
      this.tweens.add({ targets: this.droughtOverlay, alpha: 0, duration: 350 });
      this._triggerRain();
      this._setStatus('🌧️ Rain returned! Sunlight helps fresh grass sprout again!', 'success');
    }
    this._drawControls();
  };

  LivingWorldScene.prototype._triggerRain = function () {
    this._clearRain();
    this.sim.rainTimer = 1.8;
    var dpr = this.dpr;
    for (var i = 0; i < 22; i++) {
      var drop = this.add.graphics();
      drop.lineStyle(2 * dpr, 0x7dd3fc, 0.85);
      drop.lineBetween(0, 0, -4 * dpr, 14 * dpr);
      drop.setPosition(Math.random() * this.scale.width, Math.random() * this.scale.height * 0.7);
      this.rainLayer.add(drop);
      this.rainDrops.push(drop);
    }
  };

  LivingWorldScene.prototype._clearRain = function () {
    this.rainLayer.removeAll(true);
    this.rainDrops = [];
  };

  LivingWorldScene.prototype._findNearestIndex = function (ent, targetList) {
    var bestIdx = -1;
    var bestDist = Infinity;
    for (var i = 0; i < targetList.length; i++) {
      var dx = targetList[i].nx - ent.nx;
      var dy = targetList[i].ny - ent.ny;
      var d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return { index: bestIdx, distSq: bestDist };
  };

  LivingWorldScene.prototype._moveCreature = function (ent, target, speedNorm, dt, allowBounce) {
    if (target) {
      var dx = target.nx - ent.nx;
      var dy = target.ny - ent.ny;
      var len = Math.hypot(dx, dy);
      if (len > 0.001) {
        ent.dirX = dx / len;
        ent.dirY = dy / len;
      }
    } else {
      ent.wanderTimer -= dt;
      if (ent.wanderTimer <= 0) {
        ent.wanderTimer = 1.0 + Math.random() * 1.6;
        var turn = (Math.random() - 0.5) * 2.1;
        var ang = Math.atan2(ent.dirY, ent.dirX) + turn;
        ent.dirX = Math.cos(ang);
        ent.dirY = Math.sin(ang);
      }
    }

    ent.nx += ent.dirX * speedNorm * dt;
    ent.ny += ent.dirY * speedNorm * dt;

    if (ent.nx < 0.05) { ent.nx = 0.05; ent.dirX = Math.abs(ent.dirX); }
    if (ent.nx > 0.95) { ent.nx = 0.95; ent.dirX = -Math.abs(ent.dirX); }
    if (ent.ny < 0.08) { ent.ny = 0.08; ent.dirY = Math.abs(ent.dirY); }
    if (ent.ny > 0.92) { ent.ny = 0.92; ent.dirY = -Math.abs(ent.dirY); }

    this._positionEntityInMeadow(ent);

    // Face movement direction cleanly
    if (ent.kind !== 'grass') {
      ent.emojiText.setFlipX(ent.dirX > 0.06);
    }

    // Playful species-specific motion
    ent.phase += dt * (ent.kind === 'grasshopper' ? 8.5 : ent.kind === 'frog' ? 5.5 : 4.2);
    if (allowBounce) {
      if (ent.kind === 'grasshopper') {
        ent.emojiText.y = -Math.abs(Math.sin(ent.phase)) * 7 * this.dpr;
      } else if (ent.kind === 'frog') {
        var hop = Math.max(0, Math.sin(ent.phase));
        ent.emojiText.y = -hop * 10 * this.dpr;
      } else if (ent.kind === 'snake') {
        ent.emojiText.rotation = Math.sin(ent.phase) * 0.14;
      }
    }
  };

  LivingWorldScene.prototype.stepSimulation = function (dt) {
    if (this.sim.mode === 'rescue' && this.sim.rescueEnded) return;

    this.sim.elapsed += dt;
    var isRescue = this.sim.mode === 'rescue';

    // 1. Rain animation countdown
    if (this.sim.rainTimer > 0) {
      this.sim.rainTimer -= dt;
      for (var rd = 0; rd < this.rainDrops.length; rd++) {
        var dr = this.rainDrops[rd];
        dr.y += 380 * this.dpr * dt;
        dr.x -= 95 * this.dpr * dt;
        if (dr.y > this.scale.height * 0.78) {
          dr.y = -15 * this.dpr;
          dr.x = Math.random() * this.scale.width;
        }
      }
      if (this.sim.rainTimer <= 0) {
        this._clearRain();
      }
    }

    // 2. Sunlight grass regrowth or drought drying
    if (this.sim.drought) {
      this.sim.droughtDecayAccum += dt;
      if (this.sim.droughtDecayAccum >= 2.2 && this.entities.grass.length > 0) {
        this.sim.droughtDecayAccum = 0;
        var dryIdx = Math.floor(Math.random() * this.entities.grass.length);
        this._removeEntityAt('grass', dryIdx, true);
      }
    } else {
      var grassCount = this.entities.grass.length;
      if (grassCount < LIMITS.grass) {
        var regrowDelay = isRescue ? (grassCount < 5 ? 0.5 : 0.75) : grassCount < 6 ? 0.42 : 0.85;
        this.sim.regrowAccum += dt;
        if (this.sim.regrowAccum >= regrowDelay) {
          this.sim.regrowAccum = 0;
          this._spawnEntity('grass', 1.0, undefined, undefined, true);
        }
      }
      for (var gi = 0; gi < this.entities.grass.length; gi++) {
        var gr = this.entities.grass[gi];
        gr.phase += dt * 2.2;
        gr.emojiText.rotation = Math.sin(gr.phase) * 0.08;
      }
    }

    // 3. Grasshoppers seek & eat grass
    var hoppers = this.entities.grasshopper;
    var hopperEatThresh = isRescue ? 0.88 : 0.66;
    for (var hi = hoppers.length - 1; hi >= 0; hi--) {
      var hp = hoppers[hi];
      hp.eatCooldown = Math.max(0, hp.eatCooldown - dt);
      hp.energy -= 0.02 * dt;
      if (hp.energy <= 0) {
        this._removeEntityAt('grasshopper', hi, true);
        continue;
      }

      var minGrassReserve = isRescue || hoppers.length > 10 ? 0 : 1;
      var seekGrass = hp.energy < hopperEatThresh && hp.eatCooldown <= 0 && this.entities.grass.length > minGrassReserve;
      var gFound = seekGrass ? this._findNearestIndex(hp, this.entities.grass) : { index: -1, distSq: 1 };
      var gTarget = gFound.index >= 0 ? this.entities.grass[gFound.index] : null;
      this._moveCreature(hp, gTarget, 0.15, dt, true);

      if (gTarget && gFound.distSq < 0.0022) {
        this._removeEntityAt('grass', gFound.index, true);
        hp.energy = Math.min(1.0, hp.energy + 0.45);
        hp.eatCooldown = isRescue ? 2.5 : 5.2;
        hp.meals += 1;
        var hopperMealsToMultiply = isRescue && hoppers.length < 7 ? 2 : 3;
        if (hp.meals >= hopperMealsToMultiply && hoppers.length < LIMITS.grasshopper) {
          hp.meals = 0;
          hp.energy = 0.68;
          this._spawnEntity('grasshopper', 0.72, hp.nx + 0.02, hp.ny + 0.02, true);
        }
      }
    }

    // 4. Frogs seek & eat grasshoppers
    var frogs = this.entities.frog;
    var frogHuntThreshold = isRescue ? 0.8 : 0.68;
    var frogDrain = isRescue ? 0.025 : 0.018;
    for (var fi = frogs.length - 1; fi >= 0; fi--) {
      var fr = frogs[fi];
      fr.eatCooldown = Math.max(0, fr.eatCooldown - dt);
      fr.energy -= frogDrain * dt;
      if (fr.energy <= 0) {
        this._removeEntityAt('frog', fi, true);
        continue;
      }

      var canHuntHopper =
        fr.energy < frogHuntThreshold &&
        fr.eatCooldown <= 0 &&
        this.entities.grasshopper.length > (isRescue ? 0 : fr.energy < 0.25 ? 0 : 2);
      var hFound = canHuntHopper ? this._findNearestIndex(fr, this.entities.grasshopper) : { index: -1, distSq: 1 };
      var hTarget = hFound.index >= 0 ? this.entities.grasshopper[hFound.index] : null;
      this._moveCreature(fr, hTarget, isRescue ? 0.2 : 0.16, dt, true);

      if (hTarget && hFound.distSq < 0.0025) {
        this._removeEntityAt('grasshopper', hFound.index, true);
        fr.energy = Math.min(1.0, fr.energy + (isRescue ? 0.36 : 0.45));
        fr.eatCooldown = isRescue ? 6.2 : 6.0;
        fr.meals += 1;
        var frogMealTarget = isRescue ? 5 : 2;
        if (fr.meals >= frogMealTarget && frogs.length < LIMITS.frog) {
          fr.meals = 0;
          fr.energy = 0.68;
          this._spawnEntity('frog', 0.72, fr.nx + 0.02, fr.ny + 0.02, true);
        }
      }
    }

    // 5. Snakes seek & eat frogs (with healthy 30s balance safeguards)
    var snakes = this.entities.snake;
    for (var si = snakes.length - 1; si >= 0; si--) {
      var sn = snakes[si];
      sn.eatCooldown = Math.max(0, sn.eatCooldown - dt);
      sn.energy -= (isRescue ? 0.01 : 0.016) * dt;
      if (sn.energy <= 0) {
        this._removeEntityAt('snake', si, true);
        continue;
      }

      var minFrogReserve = isRescue ? 3 : sn.energy < 0.22 ? 0 : 2;
      var canHuntFrog =
        sn.energy < 0.48 &&
        sn.eatCooldown <= 0 &&
        this.entities.frog.length > minFrogReserve;
      var fFound = canHuntFrog ? this._findNearestIndex(sn, this.entities.frog) : { index: -1, distSq: 1 };
      var fTarget = fFound.index >= 0 ? this.entities.frog[fFound.index] : null;
      this._moveCreature(sn, fTarget, 0.14, dt, true);

      if (fTarget && fFound.distSq < 0.0028) {
        this._removeEntityAt('frog', fFound.index, true);
        sn.energy = Math.min(1.0, sn.energy + 0.52);
        sn.eatCooldown = 7.5;
        sn.meals += 1;
        if (sn.meals >= 2 && snakes.length < LIMITS.snake) {
          sn.meals = 0;
          sn.energy = 0.7;
          this._spawnEntity('snake', 0.75, sn.nx + 0.02, sn.ny + 0.02, true);
        }
      }
    }

    // 6. Rescue Mission timer & win/loss checks
    if (isRescue) {
      this.sim.rescueTimeLeft = Math.max(0, this.sim.rescueTimeLeft - dt);
      var ghCount = this.entities.grasshopper.length;
      var grCount = this.entities.grass.length;
      var frCount = this.entities.frog.length;

      if (ghCount === 0) {
        this._finishRescueMission(
          false,
          'Grasshoppers Wiped Out!',
          'Too many frogs ate every single grasshopper! Try adding fewer frogs next time.'
        );
        return;
      }

      if (this.sim.rescueTimeLeft <= 0) {
        if (ghCount >= 2 && ghCount <= 7 && grCount >= 3 && frCount >= 1) {
          this._finishRescueMission(
            true,
            'Meadow Rescued!',
            'You added just the right number of frogs (' +
              frCount +
              ' frogs, ' +
              ghCount +
              ' grasshoppers left) without wiping them out!'
          );
        } else if (ghCount > 7 || grCount < 3) {
          this._finishRescueMission(
            false,
            'Too Many Grasshoppers!',
            'There were still ' + ghCount + ' grasshoppers eating the grass! Try adding a couple more frogs.'
          );
        } else {
          this._finishRescueMission(
            false,
            'So Close!',
            'Only ' + ghCount + ' grasshopper left! Aim to keep 2–7 grasshoppers alive.'
          );
        }
        return;
      }

      var secs = Math.ceil(this.sim.rescueTimeLeft);
      this._setStatus(
        '⏱️ ' + secs + 's • Keep 🦗 at 2–7 (now ' + ghCount + ') & save 🌱 (' + grCount + ')!',
        ghCount >= 2 && ghCount <= 7 ? 'success' : 'warn'
      );
    }

    this._updateCountsUI();
  };

  LivingWorldScene.prototype._finishRescueMission = function (won, title, message) {
    this.sim.rescueEnded = true;
    this._updateCountsUI();
    if (won) {
      window.SoundFX.playWin();
      this.fxEmitter.explode(24, this.scale.width / 2, this.scale.height * 0.42);
    } else {
      window.SoundFX.playWrong();
    }
    this.modalEmoji.setText(won ? '🌟' : '😮');
    this.modalTitle.setText(title);
    this.modalBody.setText(message);
    this.modalLayer.setVisible(true);
    this._layoutModal(this.scale.width, this.scale.height);
  };

  LivingWorldScene.prototype._updateCountsUI = function () {
    for (var i = 0; i < this.countPills.length; i++) {
      var pill = this.countPills[i];
      var count = this.entities[pill.meta.key].length;
      pill.label.setText(pill.meta.emoji + ' ' + count);
    }
  };

  LivingWorldScene.prototype._setStatus = function (msg, type) {
    if (this.statusState.text === msg && this.statusState.type === type) return;
    this.statusState = { text: msg, type: type || 'info' };
    this._drawStatusPill();
  };

  LivingWorldScene.prototype._drawStatusPill = function () {
    var dpr = this.dpr;
    var maxW = Math.min(this.scale.width - 24 * dpr, 620 * dpr);
    var palette = {
      info: { bg: 0xfffdf7, border: 0xb7dfbe, txt: '#1E4631' },
      success: { bg: 0xeafcf0, border: 0x30b55b, txt: '#176634' },
      warn: { bg: 0xfff6e5, border: 0xff9f1c, txt: '#8C4A00' },
    }[this.statusState.type] || { bg: 0xfffdf7, border: 0xb7dfbe, txt: '#1E4631' };

    var cssW = this.scale.width / dpr;
    var fontPx = Math.round((cssW < 400 ? 12.5 : 14.5) * dpr);
    this.statusText.setColor(palette.txt);
    this.statusText.setFontSize(fontPx + 'px');
    this.statusText.setWordWrapWidth(maxW - 26 * dpr);
    this.statusText.setText(this.statusState.text);

    var tb = this.statusText.getBounds();
    var pw = Math.min(maxW, Math.max(240 * dpr, tb.width + 28 * dpr));
    var ph = Math.max(32 * dpr, tb.height + 12 * dpr);
    var r = Math.min(18 * dpr, ph / 2);

    this.statusBg.clear();
    this.statusBg.fillStyle(cfg.COLORS.shadow, 0.14);
    this.statusBg.fillRoundedRect(-pw / 2, -ph / 2 + 3 * dpr, pw, ph, r);
    this.statusBg.fillStyle(palette.bg, 0.96);
    this.statusBg.fillRoundedRect(-pw / 2, -ph / 2, pw, ph, r);
    this.statusBg.lineStyle(2.5 * dpr, palette.border, 1);
    this.statusBg.strokeRoundedRect(-pw / 2, -ph / 2, pw, ph, r);
  };

  LivingWorldScene.prototype._drawTopCircleBtns = function () {
    var dpr = this.dpr;
    var size = Math.round((this.isPortrait ? 36 : 40) * dpr);
    var muted = window.SoundFX.isMuted();

    this.biomesBtnGfx.clear();
    this.biomesBtnGfx.fillStyle(cfg.COLORS.shadow, 0.16);
    this.biomesBtnGfx.fillCircle(0, 3 * dpr, size / 2);
    this.biomesBtnGfx.fillStyle(0xffffff, 0.96);
    this.biomesBtnGfx.fillCircle(0, 0, size / 2);
    this.biomesBtnGfx.lineStyle(2.5 * dpr, 0xc9e4d2, 1);
    this.biomesBtnGfx.strokeCircle(0, 0, size / 2);

    this.soundBtnGfx.clear();
    this.soundBtnGfx.fillStyle(cfg.COLORS.shadow, 0.16);
    this.soundBtnGfx.fillCircle(0, 3 * dpr, size / 2);
    this.soundBtnGfx.fillStyle(muted ? 0xfff0f0 : 0xffffff, 0.96);
    this.soundBtnGfx.fillCircle(0, 0, size / 2);
    this.soundBtnGfx.lineStyle(2.5 * dpr, muted ? 0xe5989b : 0xc9e4d2, 1);
    this.soundBtnGfx.strokeCircle(0, 0, size / 2);
  };

  LivingWorldScene.prototype._drawPillBtn = function (gfx, w, h, topCol, lipCol) {
    var dpr = this.dpr;
    var r = Math.min(20 * dpr, h / 2);
    gfx.clear();
    gfx.fillStyle(cfg.COLORS.shadow, 0.16);
    gfx.fillRoundedRect(-w / 2, -h / 2 + 5 * dpr, w, h, r);
    gfx.fillStyle(lipCol, 1);
    gfx.fillRoundedRect(-w / 2, -h / 2 + 2.5 * dpr, w, h, r);
    gfx.fillStyle(topCol, 1);
    gfx.fillRoundedRect(-w / 2, -h / 2, w, h, r);
  };

  LivingWorldScene.prototype._drawControls = function () {
    var dpr = this.dpr;
    var width = this.scale.width;
    var height = this.scale.height;
    var cssW = width / dpr;
    var cssH = height / dpr;
    var isPortrait = cssW < 680 && cssH > cssW;
    var isRescue = this.sim.mode === 'rescue';

    var row1H = Math.round((isPortrait ? 42 : cssH < 500 ? 36 : 46) * dpr);
    var row2H = Math.round((isPortrait ? 38 : cssH < 500 ? 34 : 42) * dpr);
    var rowGap = Math.round((isPortrait ? 8 : 10) * dpr);
    var bottomPad = Math.round((isPortrait ? 14 : 16) * dpr);

    var row2Y = height - bottomPad - row2H / 2;
    var row1Y = row2Y - row2H / 2 - rowGap - row1H / 2;

    var maxDockW = Math.min(width - 24 * dpr, 560 * dpr);
    var gapX = 8 * dpr;
    var addW = (maxDockW - gapX * 3) / 4;
    var startX = (width - maxDockW) / 2 + addW / 2;

    for (var i = 0; i < this.addBtns.length; i++) {
      var btn = this.addBtns[i];
      var dimmed = isRescue && btn.meta.key !== 'frog';
      var highlight = isRescue && btn.meta.key === 'frog';
      btn.setPosition(startX + i * (addW + gapX), row1Y);
      btn.setAlpha(dimmed ? 0.5 : 1);
      var r = Math.min(18 * dpr, row1H / 2);
      btn.bgGfx.clear();
      btn.bgGfx.fillStyle(cfg.COLORS.shadow, 0.16);
      btn.bgGfx.fillRoundedRect(-addW / 2, -row1H / 2 + 4 * dpr, addW, row1H, r);
      btn.bgGfx.fillStyle(highlight ? 0xfff8dc : 0xfffdf7, 1);
      btn.bgGfx.fillRoundedRect(-addW / 2, -row1H / 2, addW, row1H, r);
      btn.bgGfx.lineStyle((highlight ? 3.5 : 2.5) * dpr, highlight ? 0xff9f1c : btn.meta.color, 1);
      btn.bgGfx.strokeRoundedRect(-addW / 2, -row1H / 2, addW, row1H, r);

      btn.label.setFontSize(Math.round(Math.min(17 * dpr, row1H * 0.44)) + 'px');
      setHitBox(btn, addW, row1H);
    }

    var actW = (maxDockW - gapX) / 2;
    this.droughtBtn.setPosition(width / 2 - actW / 2 - gapX / 2, row2Y);
    this.droughtBtn.setAlpha(isRescue ? 0.48 : 1);
    this._drawPillBtn(
      this.droughtBtnGfx,
      actW,
      row2H,
      this.sim.drought ? 0x0ea5e9 : 0xf59e0b,
      this.sim.drought ? 0x0284c7 : 0xd97706
    );
    this.droughtBtnLabel.setText(this.sim.drought ? '🌧️  Bring Rain' : '☀️  Drought');
    this.droughtBtnLabel.setFontSize(Math.round(Math.min(15.5 * dpr, row2H * 0.42)) + 'px');
    setHitBox(this.droughtBtn, actW, row2H);

    this.missionBtn.setPosition(width / 2 + actW / 2 + gapX / 2, row2Y);
    this._drawPillBtn(
      this.missionBtnGfx,
      actW,
      row2H,
      isRescue ? 0x2ec45c : 0xe11d48,
      isRescue ? 0x1e9643 : 0xbe123c
    );
    this.missionBtnLabel.setText(isRescue ? '🌿  Free World' : '🚨  30s Rescue');
    this.missionBtnLabel.setFontSize(Math.round(Math.min(15.5 * dpr, row2H * 0.42)) + 'px');
    setHitBox(this.missionBtn, actW, row2H);

    return row1Y - row1H / 2;
  };

  LivingWorldScene.prototype._layoutModal = function (width, height) {
    var dpr = this.dpr;
    var cssW = width / dpr;
    var cssH = height / dpr;

    this.modalBackdrop.clear();
    this.modalBackdrop.fillStyle(0x0b2a19, 0.48);
    this.modalBackdrop.fillRect(0, 0, width, height);
    if (!this.modalBackdrop.input) {
      this.modalBackdrop.setInteractive(new Phaser.Geom.Rectangle(0, 0, width, height), Phaser.Geom.Rectangle.Contains);
    } else {
      this.modalBackdrop.input.hitArea.setSize(width, height);
    }

    var mw = Math.min(cssW - 32, 400) * dpr;
    var mh = Math.min(cssH - 48, 300) * dpr;
    this.modalCard.setPosition(width / 2, height / 2);

    var r = 26 * dpr;
    this.modalCardGfx.clear();
    this.modalCardGfx.fillStyle(cfg.COLORS.shadow, 0.24);
    this.modalCardGfx.fillRoundedRect(-mw / 2, -mh / 2 + 8 * dpr, mw, mh, r);
    this.modalCardGfx.fillStyle(0xfffdf7, 1);
    this.modalCardGfx.fillRoundedRect(-mw / 2, -mh / 2, mw, mh, r);
    this.modalCardGfx.lineStyle(4.5 * dpr, 0x30b55b, 1);
    this.modalCardGfx.strokeRoundedRect(-mw / 2, -mh / 2, mw, mh, r);

    this.modalEmoji.setFontSize(Math.round(44 * dpr) + 'px');
    this.modalEmoji.setPosition(0, -mh / 2 + 40 * dpr);

    this.modalTitle.setFontSize(Math.round(Math.min(28 * dpr, mw * 0.08)) + 'px');
    this.modalTitle.setPosition(0, -mh / 2 + 90 * dpr);

    this.modalBody.setFontSize(Math.round(15 * dpr) + 'px');
    this.modalBody.setWordWrapWidth(mw - 32 * dpr);
    this.modalBody.setPosition(0, 4 * dpr);

    var bw = (mw - 42 * dpr) / 2;
    var bh = 46 * dpr;
    var by = mh / 2 - bh / 2 - 18 * dpr;
    this.mReplayBtn.setPosition(-bw / 2 - 6 * dpr, by);
    this.mFreeBtn.setPosition(bw / 2 + 6 * dpr, by);
    this._drawPillBtn(this.mReplayGfx, bw, bh, 0xff9f1c, 0xd97706);
    this._drawPillBtn(this.mFreeGfx, bw, bh, cfg.COLORS.btnGreen, cfg.COLORS.btnGreenDark);
    this.mReplayLbl.setFontSize(Math.round(Math.min(15.5 * dpr, bw * 0.11)) + 'px');
    this.mFreeLbl.setFontSize(Math.round(Math.min(15.5 * dpr, bw * 0.11)) + 'px');
    setHitBox(this.mReplayBtn, bw, bh);
    setHitBox(this.mFreeBtn, bw, bh);
  };

  LivingWorldScene.prototype._onResize = function (gameSize) {
    this.dpr = this.game.registry.get('dpr') || 1;
    this._layout(gameSize.width, gameSize.height);
  };

  LivingWorldScene.prototype._layout = function (width, height) {
    var dpr = this.dpr;
    var cssW = width / dpr;
    var cssH = height / dpr;
    this.isPortrait = cssW < 680 && cssH > cssW;

    var sunRadius = Math.round(
      (this.isPortrait ? Math.max(20, Math.min(28, cssW * 0.064)) : Math.max(26, Math.min(38, Math.min(cssW, cssH) * 0.055))) * dpr
    );
    var sunX = Math.max(sunRadius * 1.35, width * 0.09);
    var sunY = Math.max(sunRadius * 1.3, 38 * dpr);
    this.backdrop.layout(width, height, dpr, { x: sunX, y: sunY, radius: sunRadius });

    this.droughtOverlay.clear();
    this.droughtOverlay.fillStyle(0xffb703, 1);
    this.droughtOverlay.fillRect(0, 0, width, height);

    // Top-right buttons
    var btnSize = Math.round((this.isPortrait ? 36 : 40) * dpr);
    var margin = Math.round(12 * dpr);
    this.soundBtn.setPosition(width - margin - btnSize / 2, margin + btnSize / 2);
    this.biomesBtn.setPosition(this.soundBtn.x - btnSize - 8 * dpr, margin + btnSize / 2);
    this._drawTopCircleBtns();
    this.biomesBtnText.setFontSize(Math.round(17 * dpr) + 'px');
    this.soundBtnText.setText(window.SoundFX.isMuted() ? '🔇' : '🔊');
    this.soundBtnText.setFontSize(Math.round(17 * dpr) + 'px');
    setHitBox(this.soundBtn, btnSize, btnSize);
    setHitBox(this.biomesBtn, btnSize, btnSize);

    // Header title safely bounded
    var titlePx = this.isPortrait ? (cssW < 380 ? 20 : 24) : 28;
    this.headerTitle.setScale(1);
    this.headerTitle.setFontSize(Math.round(titlePx * dpr) + 'px');
    this.headerTitle.setStroke('#FFFFFF', 5 * dpr);
    var sunRight = sunX + sunRadius * 1.4;
    var btnsLeft = this.biomesBtn.x - btnSize / 2 - 8 * dpr;
    var maxTW = Math.max(100 * dpr, btnsLeft - sunRight);
    if (this.headerTitle.width > maxTW) this.headerTitle.setScale(maxTW / this.headerTitle.width);
    this.headerTitle.setPosition(cssW < 440 ? (sunRight + btnsLeft) / 2 : width / 2, 26 * dpr);

    // Live Count Pills strip
    var countY = 58 * dpr;
    var maxStripW = Math.min(width - 24 * dpr, 520 * dpr);
    var pillGap = 6 * dpr;
    var pillW = (maxStripW - pillGap * 3) / 4;
    var pillH = 28 * dpr;
    var pStartX = (width - maxStripW) / 2 + pillW / 2;

    for (var i = 0; i < this.countPills.length; i++) {
      var pill = this.countPills[i];
      pill.setPosition(pStartX + i * (pillW + pillGap), countY);
      pill.bgGfx.clear();
      pill.bgGfx.fillStyle(0xfffdf7, 0.94);
      pill.bgGfx.fillRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, pillH / 2);
      pill.bgGfx.lineStyle(2.5 * dpr, pill.meta.color, 1);
      pill.bgGfx.strokeRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, pillH / 2);
      pill.label.setFontSize(Math.round(Math.min(15 * dpr, pillW * 0.22)) + 'px');
    }

    // Status pill
    var statusY = countY + 34 * dpr;
    this.statusContainer.setPosition(width / 2, statusY);
    this._drawStatusPill();

    // Bottom controls dock
    var dockTop = this._drawControls();

    // Playable meadow zone between status pill and controls dock
    var meadowTop = statusY + 24 * dpr;
    var meadowBot = dockTop - 10 * dpr;
    var mw = Math.min(width - 24 * dpr, 760 * dpr);
    var mh = Math.max(120 * dpr, meadowBot - meadowTop);
    var mx = (width - mw) / 2;

    this.meadowRect = { x: mx, y: meadowTop, w: mw, h: mh };
    this.meadowBg.clear();
    this.meadowBg.fillStyle(0x7be062, 0.24);
    this.meadowBg.fillRoundedRect(mx, meadowTop, mw, mh, 24 * dpr);
    this.meadowBg.lineStyle(2.5 * dpr, 0xffffff, 0.55);
    this.meadowBg.strokeRoundedRect(mx, meadowTop, mw, mh, 24 * dpr);

    // Reposition all living entities smoothly inside resized meadow
    for (var k in this.entities) {
      if (Object.prototype.hasOwnProperty.call(this.entities, k)) {
        var list = this.entities[k];
        for (var j = 0; j < list.length; j++) {
          this._positionEntityInMeadow(list[j]);
        }
      }
    }

    if (this.modalLayer.visible) {
      this._layoutModal(width, height);
    }
  };

  LivingWorldScene.prototype._cleanup = function () {
    this._clearRain();
    this._clearAllEntities();
    this.scale.off('resize', this._onResize, this);
  };

  LivingWorldScene.prototype.update = function (time, delta) {
    this.backdrop.update(time, delta);
    var dt = Math.min(delta, 50) / 1000;
    this.stepSimulation(dt);
  };

  return LivingWorldScene;
})();
