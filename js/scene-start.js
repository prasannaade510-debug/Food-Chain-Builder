/**
 * Start screen with animated grassland backdrop, game preview, and Play button.
 */
window.StartScene = (function () {
  var cfg = window.FoodChainConfig;

  function StartScene() {
    Phaser.Scene.call(this, { key: 'StartScene' });
  }

  StartScene.prototype = Object.create(Phaser.Scene.prototype);
  StartScene.prototype.constructor = StartScene;

  StartScene.prototype.create = function () {
    this.dpr = this.game.registry.get('dpr') || Math.min(window.devicePixelRatio || 1, 2);
    this.transitioning = false;
    this.backdrop = new window.GrasslandBackdrop(this, this.dpr);

    this.uiLayer = this.add.container(0, 0).setDepth(10);
    this.panelGroup = this.add.container(0, 0);
    this.panelBgGfx = this.add.graphics();
    this.playBtnContainer = this.add.container(0, 0);
    this.playBtnGfx = this.add.graphics();
    this.soundBtnContainer = this.add.container(0, 0);
    this.soundBtnGfx = this.add.graphics();

    this.badgeText = this.add
      .text(0, 0, 'GRASSLAND ADVENTURE', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '15px',
        fontStyle: '700',
        color: '#20733F',
        align: 'center',
      })
      .setOrigin(0.5);

    this.titleText = this.add
      .text(0, 0, 'Food Chain\nBuilder', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '52px',
        fontStyle: '700',
        color: '#1E4631',
        align: 'center',
        lineSpacing: 2,
      })
      .setOrigin(0.5);

    this.subtitleText = this.add
      .text(0, 0, 'Put the living things in order\nfrom food to eater!', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '20px',
        fontStyle: '500',
        color: '#466D57',
        align: 'center',
        lineSpacing: 4,
      })
      .setOrigin(0.5);

    this.previewItems = [];
    var previewIcons = ['☀️', '➔', '🌱', '➔', '🦗', '➔', '🐸', '➔', '🐍'];
    for (var i = 0; i < previewIcons.length; i++) {
      var isArrow = previewIcons[i] === '➔';
      var t = this.add
        .text(0, 0, previewIcons[i], {
          fontFamily: isArrow ? cfg.FONT_FAMILY : cfg.EMOJI_FONT_FAMILY,
          fontSize: isArrow ? '22px' : '32px',
          fontStyle: '700',
          color: '#E08E00',
          padding: { x: 6 * this.dpr, y: 6 * this.dpr },
        })
        .setOrigin(0.5);
      this.previewItems.push({ obj: t, isArrow: isArrow, index: i });
    }

    this.playBtnLabel = this.add
      .text(0, 0, '▶  Play', {
        fontFamily: cfg.FONT_FAMILY,
        fontSize: '28px',
        fontStyle: '700',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);

    this.playBtnContainer.add([this.playBtnGfx, this.playBtnLabel]);

    this.soundBtnText = this.add
      .text(0, 0, window.SoundFX.isMuted() ? '🔇' : '🔊', {
        fontFamily: cfg.EMOJI_FONT_FAMILY,
        fontSize: '22px',
        padding: { x: 6 * this.dpr, y: 6 * this.dpr },
      })
      .setOrigin(0.5);
    this.soundBtnContainer.add([this.soundBtnGfx, this.soundBtnText]);

    this.panelGroup.add([this.panelBgGfx, this.badgeText, this.titleText, this.subtitleText]);
    for (var j = 0; j < this.previewItems.length; j++) {
      this.panelGroup.add(this.previewItems[j].obj);
    }
    this.panelGroup.add(this.playBtnContainer);
    this.uiLayer.add([this.panelGroup, this.soundBtnContainer]);

    this._bindInteractions();
    this._layout(this.scale.width, this.scale.height);

    // Entrance pop
    this.panelGroup.setScale(0.9);
    this.panelGroup.setAlpha(0);
    this.tweens.add({
      targets: this.panelGroup,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 420,
      ease: 'Back.easeOut',
    });

    this.playPulseTween = this.tweens.add({
      targets: this.playBtnContainer,
      scaleX: 1.04,
      scaleY: 1.04,
      duration: 850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.scale.on('resize', this._onResize, this);
    this.events.once('shutdown', function () {
      this.scale.off('resize', this._onResize, this);
    }, this);
  };

  StartScene.prototype._bindInteractions = function () {
    var self = this;

    this.playBtnContainer.on('pointerover', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      if (self.playPulseTween) self.playPulseTween.pause();
      self.tweens.add({ targets: self.playBtnContainer, scaleX: 1.07, scaleY: 1.07, duration: 130, ease: 'Sine.easeOut' });
    });
    this.playBtnContainer.on('pointerout', function (pointer) {
      if (pointer && pointer.wasTouch) return;
      self.tweens.add({
        targets: self.playBtnContainer,
        scaleX: 1,
        scaleY: 1,
        duration: 130,
        ease: 'Sine.easeOut',
        onComplete: function () {
          if (self.playPulseTween && !self.transitioning) self.playPulseTween.resume();
        },
      });
    });
    this.playBtnContainer.on('pointerdown', function () {
      window.SoundFX.unlock();
      window.SoundFX.playTap();
      if (self.playPulseTween) self.playPulseTween.stop();
      self.tweens.add({
        targets: self.playBtnContainer,
        scaleX: 0.94,
        scaleY: 0.94,
        duration: 80,
        yoyo: true,
        onComplete: function () {
          self._startGame();
        },
      });
    });

    this.soundBtnContainer.on('pointerdown', function () {
      window.SoundFX.unlock();
      var isMuted = window.SoundFX.toggleMute();
      self.soundBtnText.setText(isMuted ? '🔇' : '🔊');
      self._drawSoundButton(Math.round(44 * self.dpr));
      if (!isMuted) window.SoundFX.playTap();
    });
  };

  StartScene.prototype._startGame = function () {
    if (this.transitioning) return;
    this.transitioning = true;
    this.tweens.add({
      targets: this.panelGroup,
      scaleX: 0.92,
      scaleY: 0.92,
      alpha: 0,
      duration: 200,
      ease: 'Sine.easeIn',
      onComplete: function () {
        this.scene.start('BiomeSelectScene');
      }.bind(this),
    });
  };

  StartScene.prototype._onResize = function (gameSize) {
    this.dpr = this.game.registry.get('dpr') || 1;
    this._layout(gameSize.width, gameSize.height);
  };

  StartScene.prototype._layout = function (width, height) {
    var dpr = this.dpr;
    var cssW = width / dpr;
    var cssH = height / dpr;
    var isPortrait = cssW < cssH || cssW < 640;

    this.backdrop.layout(width, height, dpr);

    // Sound toggle button
    var sBtnSize = Math.round(44 * dpr);
    var sMargin = Math.round(16 * dpr);
    this.soundBtnContainer.setPosition(width - sMargin - sBtnSize / 2, sMargin + sBtnSize / 2);
    this._drawSoundButton(sBtnSize);
    this.soundBtnText.setFontSize(Math.round(20 * dpr) + 'px');
    this.soundBtnContainer.setSize(sBtnSize, sBtnSize);
    if (!this.soundBtnContainer.input) {
      this.soundBtnContainer.setInteractive({
        hitArea: new Phaser.Geom.Rectangle(0, 0, sBtnSize, sBtnSize),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      });
    } else {
      this.soundBtnContainer.input.hitArea.setSize(sBtnSize, sBtnSize);
    }

    // Panel sizing
    var maxPanelW = isPortrait ? Math.min(cssW - 28, 400) : Math.min(cssW - 80, 520);
    var panelW = Math.max(280, maxPanelW) * dpr;
    var maxPanelH = Math.min(cssH - 64, isPortrait ? 450 : 420) * dpr;
    var compact = cssH < 600;
    var panelH = Math.max(320 * dpr, maxPanelH);

    var cx = width / 2;
    var cy = height * (isPortrait ? 0.49 : 0.48);
    this.panelGroup.setPosition(cx, cy);

    var radius = 30 * dpr;
    var g = this.panelBgGfx;
    g.clear();
    // Soft shadow
    g.fillStyle(cfg.COLORS.shadow, 0.18);
    g.fillRoundedRect(-panelW / 2, -panelH / 2 + 10 * dpr, panelW, panelH, radius);
    // Card background
    g.fillStyle(0xfffdf7, 0.98);
    g.fillRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, radius);
    g.lineStyle(4 * dpr, 0xffffff, 1);
    g.strokeRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, radius);

    // Badge pill
    var badgeW = Math.min(panelW * 0.68, 224 * dpr);
    var badgeH = 30 * dpr;
    var badgeY = -panelH / 2 + (compact ? 30 : 36) * dpr;
    g.fillStyle(0xdcfce7, 1);
    g.fillRoundedRect(-badgeW / 2, badgeY - badgeH / 2, badgeW, badgeH, badgeH / 2);
    this.badgeText.setFontSize(Math.round((compact ? 12 : 13.5) * dpr) + 'px');
    this.badgeText.setPosition(0, badgeY);

    // Title
    var titleSize = isPortrait ? (cssW < 380 ? 36 : 42) : 48;
    if (compact) titleSize = Math.min(titleSize, 36);
    this.titleText.setFontSize(Math.round(titleSize * dpr) + 'px');
    this.titleText.setText(isPortrait ? 'Food Chain\nBuilder' : 'Food Chain Builder');
    this.titleText.setPosition(0, badgeY + (isPortrait ? (compact ? 64 : 74) : 56) * dpr);

    // Emoji preview strip
    var stripY = this.titleText.y + (isPortrait ? (compact ? 66 : 74) : 58) * dpr;
    var stripPad = 24 * dpr;
    var stripW = panelW - stripPad * 2;
    var stripH = (compact ? 52 : 60) * dpr;
    g.fillStyle(0xf2fbef, 1);
    g.fillRoundedRect(-stripW / 2, stripY - stripH / 2, stripW, stripH, 18 * dpr);
    g.lineStyle(2 * dpr, 0xd4eed9, 1);
    g.strokeRoundedRect(-stripW / 2, stripY - stripH / 2, stripW, stripH, 18 * dpr);

    var emojiPx = Math.max(20, Math.min(30, (stripW / dpr) * 0.085));
    var arrowPx = Math.max(14, emojiPx * 0.62);
    var totalSpan = stripW * 0.86;
    var count = this.previewItems.length;
    for (var i = 0; i < count; i++) {
      var item = this.previewItems[i];
      var px = -totalSpan / 2 + (i / (count - 1)) * totalSpan;
      item.baseY = stripY;
      item.obj.setPosition(px, stripY);
      item.obj.setFontSize(Math.round((item.isArrow ? arrowPx : emojiPx) * dpr) + 'px');
    }

    // Subtitle
    var subY = stripY + (compact ? 52 : 60) * dpr;
    this.subtitleText.setFontSize(Math.round((compact ? 16 : 18.5) * dpr) + 'px');
    this.subtitleText.setPosition(0, subY);

    // Play Button
    var btnW = Math.min(panelW * 0.72, 236 * dpr);
    var btnH = (compact ? 56 : 64) * dpr;
    var btnY = panelH / 2 - btnH / 2 - (compact ? 22 : 28) * dpr;
    this.playBtnContainer.setPosition(0, btnY);
    this.playBtnGfx.clear();
    // Bottom 3D shadow lip
    this.playBtnGfx.fillStyle(cfg.COLORS.shadow, 0.2);
    this.playBtnGfx.fillRoundedRect(-btnW / 2, -btnH / 2 + 7 * dpr, btnW, btnH, btnH / 2);
    this.playBtnGfx.fillStyle(cfg.COLORS.btnGreenDark, 1);
    this.playBtnGfx.fillRoundedRect(-btnW / 2, -btnH / 2 + 4 * dpr, btnW, btnH, btnH / 2);
    // Main button fill
    this.playBtnGfx.fillStyle(cfg.COLORS.btnGreen, 1);
    this.playBtnGfx.fillRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, btnH / 2);
    // Subtle top sheen
    this.playBtnGfx.fillStyle(0xffffff, 0.22);
    this.playBtnGfx.fillRoundedRect(-btnW / 2 + 10 * dpr, -btnH / 2 + 4 * dpr, btnW - 20 * dpr, btnH * 0.38, btnH / 4);

    this.playBtnLabel.setFontSize(Math.round((compact ? 24 : 27) * dpr) + 'px');
    this.playBtnLabel.setPosition(0, -1 * dpr);
    this.playBtnContainer.setSize(btnW, btnH);
    if (!this.playBtnContainer.input) {
      this.playBtnContainer.setInteractive({
        hitArea: new Phaser.Geom.Rectangle(0, 0, btnW, btnH),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      });
    } else {
      this.playBtnContainer.input.hitArea.setSize(btnW, btnH);
    }
  };

  StartScene.prototype._drawSoundButton = function (sBtnSize) {
    var dpr = this.dpr;
    var muted = window.SoundFX.isMuted();
    this.soundBtnGfx.clear();
    this.soundBtnGfx.fillStyle(cfg.COLORS.shadow, 0.16);
    this.soundBtnGfx.fillCircle(0, 3 * dpr, sBtnSize / 2);
    this.soundBtnGfx.fillStyle(muted ? 0xfff0f0 : 0xffffff, 0.95);
    this.soundBtnGfx.fillCircle(0, 0, sBtnSize / 2);
    this.soundBtnGfx.lineStyle(2.5 * dpr, muted ? 0xe5989b : 0xc9e4d2, 1);
    this.soundBtnGfx.strokeCircle(0, 0, sBtnSize / 2);
  };

  StartScene.prototype.update = function (time, delta) {
    this.backdrop.update(time, delta);
    for (var i = 0; i < this.previewItems.length; i++) {
      var item = this.previewItems[i];
      if (!item.isArrow && item.baseY !== undefined) {
        item.obj.y = item.baseY + Math.sin(time * 0.004 - item.index * 0.65) * 3.5 * this.dpr;
      }
    }
  };

  return StartScene;
})();
