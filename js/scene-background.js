/**
 * Animated cartoon biome backdrop shared across scenes.
 * Supports: 'grassland', 'pond', 'forest', and 'ocean'.
 */
window.GrasslandBackdrop = (function () {
  function sampleQuad(p0x, p0y, cpx, cpy, p1x, p1y, t) {
    var inv = 1 - t;
    return {
      x: inv * inv * p0x + 2 * inv * t * cpx + t * t * p1x,
      y: inv * inv * p0y + 2 * inv * t * cpy + t * t * p1y,
    };
  }

  function drawSkyGradient(g, width, topHex, botHex, bottomY) {
    var bands = 22;
    var cTop = Phaser.Display.Color.ValueToColor(topHex);
    var cBot = Phaser.Display.Color.ValueToColor(botHex);
    var bandH = Math.ceil(bottomY / bands) + 2;
    for (var i = 0; i < bands; i++) {
      var t = i / (bands - 1);
      var col = Phaser.Display.Color.Interpolate.ColorWithColor(cTop, cBot, 100, t * 100);
      var hex = Phaser.Display.Color.GetColor(col.r, col.g, col.b);
      g.fillStyle(hex, 1);
      g.fillRect(0, Math.floor((i * bottomY) / bands), width, bandH);
    }
  }

  function ensureTextures(scene, dpr) {
    var scale = Math.max(1, dpr || 1);

    if (!scene.textures.exists('sparkle_star')) {
      var sSize = Math.round(36 * scale);
      var cx = sSize / 2;
      var cy = sSize / 2;
      var outerR = 14 * scale;
      var innerR = 5.5 * scale;
      var gStar = scene.make.graphics({ x: 0, y: 0, add: false });
      gStar.fillStyle(0xffffff, 1);
      gStar.beginPath();
      for (var i = 0; i < 8; i++) {
        var r = i % 2 === 0 ? outerR : innerR;
        var a = (i * Math.PI) / 4 - Math.PI / 2;
        var px = cx + Math.cos(a) * r;
        var py = cy + Math.sin(a) * r;
        if (i === 0) gStar.moveTo(px, py);
        else gStar.lineTo(px, py);
      }
      gStar.closePath();
      gStar.fillPath();
      gStar.generateTexture('sparkle_star', sSize, sSize);
      gStar.destroy();
    }

    if (!scene.textures.exists('sparkle_dot')) {
      var dSize = Math.round(40 * scale);
      var dc = dSize / 2;
      var gDot = scene.make.graphics({ x: 0, y: 0, add: false });
      gDot.fillStyle(0xffffff, 0.16);
      gDot.fillCircle(dc, dc, 18 * scale);
      gDot.fillStyle(0xffffff, 0.35);
      gDot.fillCircle(dc, dc, 12 * scale);
      gDot.fillStyle(0xffffff, 0.95);
      gDot.fillCircle(dc, dc, 6.5 * scale);
      gDot.generateTexture('sparkle_dot', dSize, dSize);
      gDot.destroy();
    }

    var tuftPalette = [
      [0x2ea02d, 0x45c43f, 0x6ce05b],
      [0x36ad34, 0x52cf49, 0x7be668],
      [0x2a9729, 0x44bf3e, 0x74e063],
    ];

    for (var v = 0; v < 3; v++) {
      var texKey = 'grass_tuft_' + v;
      if (!scene.textures.exists(texKey)) {
        var tw = Math.round(54 * scale);
        var th = Math.round(46 * scale);
        var gTuft = scene.make.graphics({ x: 0, y: 0, add: false });
        var baseX = tw / 2;
        var baseY = th - 2 * scale;
        var blades = [
          { tipX: -16, tipY: -26, bendX: -14, w: 5.5, col: tuftPalette[v][0] },
          { tipX: -6, tipY: -36, bendX: -8, w: 6, col: tuftPalette[v][1] },
          { tipX: 5, tipY: -38, bendX: 8, w: 6, col: tuftPalette[v][2] },
          { tipX: 16, tipY: -25, bendX: 14, w: 5.2, col: tuftPalette[v][0] },
        ];

        for (var b = 0; b < blades.length; b++) {
          var bl = blades[b];
          var x0 = baseX + (b - 1.5) * 4 * scale;
          var hw = (bl.w * scale) / 2;
          var tipX = baseX + bl.tipX * scale;
          var tipY = baseY + bl.tipY * scale;
          var cpX = baseX + bl.bendX * scale;
          var cpY = baseY + bl.tipY * 0.55 * scale;

          gTuft.fillStyle(bl.col, 1);
          gTuft.beginPath();
          gTuft.moveTo(x0 - hw, baseY);
          var steps = 8;
          for (var s = 1; s <= steps; s++) {
            var ptL = sampleQuad(x0 - hw, baseY, cpX - hw * 0.45, cpY, tipX, tipY, s / steps);
            gTuft.lineTo(ptL.x, ptL.y);
          }
          for (var s2 = steps - 1; s2 >= 0; s2--) {
            var ptR = sampleQuad(x0 + hw, baseY, cpX + hw * 0.45, cpY, tipX, tipY, s2 / steps);
            gTuft.lineTo(ptR.x, ptR.y);
          }
          gTuft.closePath();
          gTuft.fillPath();
        }

        if (v === 2) {
          var fx = baseX + 8 * scale;
          var fy = baseY - 26 * scale;
          gTuft.fillStyle(0xffffff, 0.95);
          for (var p = 0; p < 5; p++) {
            var pa = (p * Math.PI * 2) / 5;
            gTuft.fillCircle(fx + Math.cos(pa) * 3.5 * scale, fy + Math.sin(pa) * 3.5 * scale, 2.3 * scale);
          }
          gTuft.fillStyle(0xffd43b, 1);
          gTuft.fillCircle(fx, fy, 2.2 * scale);
        }

        gTuft.generateTexture(texKey, tw, th);
        gTuft.destroy();
      }
    }

    if (!scene.textures.exists('pond_reed')) {
      var rw = Math.round(44 * scale);
      var rh = Math.round(86 * scale);
      var gReed = scene.make.graphics({ x: 0, y: 0, add: false });
      var rx = rw / 2;
      var ry = rh - 2 * scale;
      gReed.lineStyle(3.5 * scale, 0x3b9b42, 1);
      gReed.lineBetween(rx, ry, rx - 3 * scale, ry - 68 * scale);
      gReed.lineStyle(3 * scale, 0x4db853, 1);
      gReed.lineBetween(rx + 6 * scale, ry, rx + 13 * scale, ry - 52 * scale);
      gReed.lineBetween(rx - 6 * scale, ry, rx - 14 * scale, ry - 48 * scale);
      gReed.fillStyle(0x7d4e2d, 1);
      gReed.fillRoundedRect(rx - 7 * scale, ry - 62 * scale, 8 * scale, 20 * scale, 4 * scale);
      gReed.generateTexture('pond_reed', rw, rh);
      gReed.destroy();
    }

    if (!scene.textures.exists('forest_leaf')) {
      var lw = Math.round(24 * scale);
      var lh = Math.round(18 * scale);
      var gLeaf = scene.make.graphics({ x: 0, y: 0, add: false });
      gLeaf.fillStyle(0xffffff, 1);
      gLeaf.fillEllipse(lw / 2, lh / 2, 18 * scale, 10 * scale);
      gLeaf.generateTexture('forest_leaf', lw, lh);
      gLeaf.destroy();
    }

    if (!scene.textures.exists('ocean_seaweed')) {
      var sw = Math.round(38 * scale);
      var sh = Math.round(92 * scale);
      var gKelp = scene.make.graphics({ x: 0, y: 0, add: false });
      var sx = sw / 2;
      var sy = sh - 2 * scale;
      gKelp.fillStyle(0x28b873, 1);
      gKelp.beginPath();
      gKelp.moveTo(sx - 6 * scale, sy);
      for (var k = 1; k <= 12; k++) {
        var t = k / 12;
        var wave = Math.sin(t * Math.PI * 3) * 5.5 * scale;
        var halfW = (1 - t * 0.78) * 6 * scale;
        gKelp.lineTo(sx + wave - halfW, sy - t * 84 * scale);
      }
      for (var k2 = 12; k2 >= 0; k2--) {
        var t2 = k2 / 12;
        var wave2 = Math.sin(t2 * Math.PI * 3) * 5.5 * scale;
        var halfW2 = (1 - t2 * 0.78) * 6 * scale;
        gKelp.lineTo(sx + wave2 + halfW2, sy - t2 * 84 * scale);
      }
      gKelp.closePath();
      gKelp.fillPath();
      gKelp.generateTexture('ocean_seaweed', sw, sh);
      gKelp.destroy();
    }

    if (!scene.textures.exists('ocean_bubble')) {
      var bw = Math.round(28 * scale);
      var bc = bw / 2;
      var gBub = scene.make.graphics({ x: 0, y: 0, add: false });
      gBub.fillStyle(0xd9f7ff, 0.25);
      gBub.fillCircle(bc, bc, 11 * scale);
      gBub.lineStyle(2 * scale, 0xffffff, 0.85);
      gBub.strokeCircle(bc, bc, 11 * scale);
      gBub.fillStyle(0xffffff, 0.9);
      gBub.fillCircle(bc - 3.5 * scale, bc - 3.5 * scale, 2.5 * scale);
      gBub.generateTexture('ocean_bubble', bw, bw);
      gBub.destroy();
    }
  }

  function Backdrop(scene, dpr, biomeId) {
    this.scene = scene;
    this.dpr = dpr || 1;
    this.biomeId = biomeId || 'grassland';
    ensureTextures(scene, this.dpr);

    this.root = scene.add.container(0, 0).setDepth(0);
    this.skyGfx = scene.add.graphics();
    this.beamsGfx = scene.add.graphics();
    this.sunHalo = scene.add.image(0, 0, 'sparkle_dot').setTint(0xfff08a).setAlpha(0.55);
    this.sunRaysGfx = scene.add.graphics();
    this.sunBodyGfx = scene.add.graphics();
    this.sunContainer = scene.add.container(0, 0, [this.sunHalo, this.sunRaysGfx, this.sunBodyGfx]);

    this.cloudsContainer = scene.add.container(0, 0);
    this.hillsGfx = scene.add.graphics();
    this.canopyContainer = scene.add.container(0, 0);
    this.ripplesContainer = scene.add.container(0, 0);
    this.lilyContainer = scene.add.container(0, 0);
    this.grassContainer = scene.add.container(0, 0);
    this.motesContainer = scene.add.container(0, 0);

    this.root.add([
      this.skyGfx,
      this.beamsGfx,
      this.cloudsContainer,
      this.sunContainer,
      this.hillsGfx,
      this.canopyContainer,
      this.ripplesContainer,
      this.lilyContainer,
      this.grassContainer,
      this.motesContainer,
    ]);

    this.clouds = [];
    this.tufts = [];
    this.motes = [];
    this.lilies = [];
    this.ripples = [];
    this.canopies = [];
    this.sunRadius = 40;
    this.sunPos = { x: 80, y: 80 };

    this._createClouds();
    this._createMotes();
  }

  Backdrop.prototype.setBiome = function (biomeId) {
    if (this.biomeId !== biomeId) {
      this.biomeId = biomeId || 'grassland';
      if (this.width && this.height) {
        this.layout(this.width, this.height, this.dpr, this.customSunPos);
      }
    }
  };

  Backdrop.prototype._createClouds = function () {
    var specs = [
      { nx: 0.22, ny: 0.13, scale: 1.0, speed: 12 },
      { nx: 0.6, ny: 0.09, scale: 0.8, speed: 9 },
      { nx: 0.88, ny: 0.17, scale: 1.1, speed: 14 },
    ];
    for (var i = 0; i < specs.length; i++) {
      var gfx = this.scene.add.graphics();
      this.cloudsContainer.add(gfx);
      this.clouds.push({
        gfx: gfx,
        nx: specs[i].nx,
        ny: specs[i].ny,
        baseScale: specs[i].scale,
        speed: specs[i].speed,
        widthPx: 140,
      });
    }
  };

  Backdrop.prototype._drawCloud = function (cloud, unit) {
    var g = cloud.gfx;
    var s = unit * cloud.baseScale;
    g.clear();
    g.fillStyle(0xdcf3ff, 0.9);
    g.fillRoundedRect(-52 * s, -6 * s, 104 * s, 32 * s, 16 * s);
    g.fillStyle(0xffffff, 0.96);
    g.fillRoundedRect(-54 * s, -10 * s, 108 * s, 32 * s, 16 * s);
    g.fillCircle(-24 * s, -12 * s, 20 * s);
    g.fillCircle(2 * s, -20 * s, 25 * s);
    g.fillCircle(28 * s, -11 * s, 18 * s);
    cloud.widthPx = 120 * s;
  };

  Backdrop.prototype._createMotes = function () {
    for (var i = 0; i < 12; i++) {
      var dot = this.scene.add.image(0, 0, 'sparkle_dot');
      this.motesContainer.add(dot);
      this.motes.push({
        sprite: dot,
        nx: (i * 0.09 + 0.04) % 1,
        ny: (i * 0.14 + 0.16) % 0.82,
        speedY: 11 + (i % 4) * 4.5,
        phase: i * 1.1,
        index: i,
      });
    }
  };

  Backdrop.prototype._configureMotesForBiome = function () {
    var dpr = this.dpr;
    for (var m = 0; m < this.motes.length; m++) {
      var mt = this.motes[m];
      if (this.biomeId === 'ocean') {
        mt.sprite.setTexture('ocean_bubble');
        mt.sprite.clearTint();
        var bSize = (10 + (m % 3) * 5) * dpr;
        mt.sprite.setDisplaySize(bSize, bSize);
        mt.sprite.setAlpha(0.7);
      } else if (this.biomeId === 'forest') {
        mt.sprite.setTexture('forest_leaf');
        mt.sprite.setTint(m % 3 === 0 ? 0xa3e635 : m % 3 === 1 ? 0x65a30d : 0xfbbf24);
        mt.sprite.setDisplaySize(14 * dpr, 10 * dpr);
        mt.sprite.setAlpha(0.72);
      } else {
        mt.sprite.setTexture('sparkle_dot');
        mt.sprite.setTint(m % 2 === 0 ? 0xfff8b5 : 0xffffff);
        mt.sprite.setDisplaySize(10 * dpr, 10 * dpr);
        mt.sprite.setAlpha(0.35 + (m % 3) * 0.12);
      }
      mt.sprite.setPosition(mt.nx * this.width, mt.ny * this.height);
    }
  };

  Backdrop.prototype._drawSun = function (radius) {
    this.sunRadius = radius;
    this.sunHaloBaseScale = (radius * 4.4) / Math.max(1, this.sunHalo.width);
    this.sunHalo.setScale(this.sunHaloBaseScale);

    var rGfx = this.sunRaysGfx;
    rGfx.clear();
    var rayCount = 12;
    rGfx.fillStyle(0xffcb2f, 0.95);
    for (var i = 0; i < rayCount; i++) {
      var ang = (i * Math.PI * 2) / rayCount;
      var rInner = radius * 1.08;
      var rOuter = radius * (i % 2 === 0 ? 1.52 : 1.36);
      var spread = 0.16;
      var x1 = Math.cos(ang - spread) * rInner;
      var y1 = Math.sin(ang - spread) * rInner;
      var x2 = Math.cos(ang) * rOuter;
      var y2 = Math.sin(ang) * rOuter;
      var x3 = Math.cos(ang + spread) * rInner;
      var y3 = Math.sin(ang + spread) * rInner;
      rGfx.fillTriangle(x1, y1, x2, y2, x3, y3);
    }

    var bGfx = this.sunBodyGfx;
    bGfx.clear();
    bGfx.fillStyle(0xffb703, 1);
    bGfx.fillCircle(0, 0, radius);
    bGfx.fillStyle(0xffe047, 1);
    bGfx.fillCircle(0, 0, radius * 0.9);
    bGfx.fillStyle(0xfff18c, 0.65);
    bGfx.fillCircle(-radius * 0.24, -radius * 0.24, radius * 0.38);

    var eyeX = radius * 0.28;
    var eyeY = -radius * 0.08;
    var eyeR = Math.max(2, radius * 0.085);
    bGfx.fillStyle(0x5c3a00, 1);
    bGfx.fillCircle(-eyeX, eyeY, eyeR);
    bGfx.fillCircle(eyeX, eyeY, eyeR);

    bGfx.fillStyle(0xff8e53, 0.45);
    bGfx.fillCircle(-radius * 0.44, radius * 0.12, radius * 0.13);
    bGfx.fillCircle(radius * 0.44, radius * 0.12, radius * 0.13);

    bGfx.lineStyle(Math.max(2, radius * 0.08), 0x5c3a00, 1);
    bGfx.beginPath();
    bGfx.arc(0, radius * 0.08, radius * 0.28, 0.25, Math.PI - 0.25, false);
    bGfx.strokePath();
  };

  Backdrop.prototype._hillY = function (x, width, baseH, amp, freq, phase) {
    return baseH - Math.sin((x / Math.max(1, width)) * Math.PI * freq + phase) * amp;
  };

  Backdrop.prototype._drawEnvironment = function (width, height) {
    var dpr = this.dpr;
    var gSky = this.skyGfx;
    var gBeams = this.beamsGfx;
    var gHills = this.hillsGfx;

    gSky.clear();
    gBeams.clear();
    gHills.clear();
    this.canopyContainer.removeAll(true);
    this.ripplesContainer.removeAll(true);
    this.lilyContainer.removeAll(true);
    this.grassContainer.removeAll(true);
    this.tufts = [];
    this.lilies = [];
    this.ripples = [];
    this.canopies = [];

    if (this.biomeId === 'pond') {
      this._buildPondEnvironment(width, height, dpr);
    } else if (this.biomeId === 'forest') {
      this._buildForestEnvironment(width, height, dpr);
    } else if (this.biomeId === 'ocean') {
      this._buildOceanEnvironment(width, height, dpr);
    } else {
      this._buildGrasslandEnvironment(width, height, dpr);
    }
  };

  Backdrop.prototype._buildGrasslandEnvironment = function (width, height, dpr) {
    drawSkyGradient(this.skyGfx, width, 0x58c2ff, 0xc8f3ff, height * 0.78);
    this.cloudsContainer.setVisible(true);

    var g = this.hillsGfx;
    var step = Math.max(10, Math.round(width / 48));

    g.fillStyle(0x7edd5b, 1);
    g.beginPath();
    g.moveTo(0, height);
    for (var x = 0; x <= width + step; x += step) {
      var sx = Math.min(x, width);
      g.lineTo(sx, this._hillY(sx, width, height * 0.71, height * 0.055, 1.35, 0.3));
    }
    g.lineTo(width, height);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x59c745, 1);
    g.beginPath();
    g.moveTo(0, height);
    for (var x2 = 0; x2 <= width + step; x2 += step) {
      var sx2 = Math.min(x2, width);
      g.lineTo(sx2, this._hillY(sx2, width, height * 0.79, height * 0.048, 1.15, 2.2));
    }
    g.lineTo(width, height);
    g.closePath();
    g.fillPath();

    var fgBase = height * 0.875;
    var fgAmp = height * 0.022;
    g.fillStyle(0x6de059, 1);
    g.beginPath();
    g.moveTo(0, height);
    for (var x3 = 0; x3 <= width + step; x3 += step) {
      var sx3 = Math.min(x3, width);
      g.lineTo(sx3, this._hillY(sx3, width, fgBase - 4 * dpr, fgAmp, 1.6, 0.7));
    }
    g.lineTo(width, height);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x41b137, 1);
    g.beginPath();
    g.moveTo(0, height);
    for (var x4 = 0; x4 <= width + step; x4 += step) {
      var sx4 = Math.min(x4, width);
      g.lineTo(sx4, this._hillY(sx4, width, fgBase + 3 * dpr, fgAmp, 1.6, 0.7));
    }
    g.lineTo(width, height);
    g.closePath();
    g.fillPath();

    var count = Math.max(10, Math.min(24, Math.round(width / (72 * dpr))));
    for (var i = 0; i < count; i++) {
      var nx = (i + 0.35 + ((i % 3) - 1) * 0.14) / count;
      var tx = nx * width;
      var hillY = this._hillY(tx, width, fgBase + 4 * dpr, fgAmp, 1.6, 0.7);
      var ty = Math.min(height - 2 * dpr, hillY + (i % 3) * (height * 0.032) + 12 * dpr);
      var tuft = this.scene.add.image(tx, ty, 'grass_tuft_' + (i % 3)).setOrigin(0.5, 1.0);
      var s = (0.72 + (i % 3) * 0.14) * Math.max(0.75, Math.min(1.15, Math.min(width, height) / (680 * dpr)));
      tuft.setScale(s);
      this.grassContainer.add(tuft);
      this.tufts.push({
        sprite: tuft,
        phase: nx * 5.2,
        speed: 0.0022 + (i % 4) * 0.0003,
        amp: 0.08 + (i % 3) * 0.025,
      });
    }
  };

  Backdrop.prototype._buildPondEnvironment = function (width, height, dpr) {
    drawSkyGradient(this.skyGfx, width, 0x67ccff, 0xd4f6ff, height * 0.65);
    this.cloudsContainer.setVisible(true);

    var g = this.hillsGfx;
    var step = Math.max(10, Math.round(width / 44));
    var waterTop = height * 0.64;

    // Distant lush bank
    g.fillStyle(0x7ad664, 1);
    g.beginPath();
    g.moveTo(0, waterTop + 20 * dpr);
    for (var x = 0; x <= width + step; x += step) {
      var sx = Math.min(x, width);
      g.lineTo(sx, this._hillY(sx, width, waterTop - 16 * dpr, height * 0.035, 1.2, 0.5));
    }
    g.lineTo(width, waterTop + 20 * dpr);
    g.closePath();
    g.fillPath();

    // Pond water gradient
    var waterTopCol = Phaser.Display.Color.ValueToColor(0x45c4e6);
    var waterBotCol = Phaser.Display.Color.ValueToColor(0x1b83ad);
    var bands = 14;
    var waterH = height - waterTop;
    var bandH = Math.ceil(waterH / bands) + 2;
    for (var i = 0; i < bands; i++) {
      var col = Phaser.Display.Color.Interpolate.ColorWithColor(waterTopCol, waterBotCol, 100, (i / (bands - 1)) * 100);
      g.fillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 1);
      g.fillRect(0, waterTop + Math.floor((i * waterH) / bands), width, bandH);
    }

    // Soft shoreline rim
    g.fillStyle(0x9be9ff, 0.55);
    g.fillRect(0, waterTop, width, 5 * dpr);

    // Animated water ripples
    var rippleSpecs = [
      { nx: 0.25, ny: 0.74, w: 66, phase: 0.2 },
      { nx: 0.58, ny: 0.82, w: 82, phase: 1.8 },
      { nx: 0.8, ny: 0.72, w: 56, phase: 3.1 },
    ];
    for (var r = 0; r < rippleSpecs.length; r++) {
      var rp = rippleSpecs[r];
      var rg = this.scene.add.graphics();
      rg.lineStyle(2 * dpr, 0xc7f5ff, 0.55);
      rg.strokeEllipse(0, 0, rp.w * dpr, 14 * dpr);
      rg.setPosition(rp.nx * width, rp.ny * height);
      this.ripplesContainer.add(rg);
      this.ripples.push({ gfx: rg, phase: rp.phase });
    }

    // Bobbing lily pads
    var lilySpecs = [
      { nx: 0.2, ny: 0.83, r: 28, flower: true, phase: 0.4 },
      { nx: 0.78, ny: 0.87, r: 24, flower: false, phase: 2.1 },
      { nx: 0.5, ny: 0.91, r: 22, flower: false, phase: 1.2 },
    ];
    for (var l = 0; l < lilySpecs.length; l++) {
      var ls = lilySpecs[l];
      var lg = this.scene.add.graphics();
      var lr = ls.r * dpr;
      lg.fillStyle(0x217a36, 0.25);
      lg.fillEllipse(0, 4 * dpr, lr * 2.1, lr * 0.95);
      lg.fillStyle(0x47c75b, 1);
      lg.slice(0, 0, lr, 0.25, Math.PI * 2 - 0.25, false);
      lg.fillPath();
      lg.setScale(1, 0.48);
      if (ls.flower) {
        lg.fillStyle(0xff8fab, 1);
        for (var p = 0; p < 5; p++) {
          var pa = (p * Math.PI * 2) / 5;
          lg.fillCircle(Math.cos(pa) * 7 * dpr, Math.sin(pa) * 7 * dpr, 5.5 * dpr);
        }
        lg.fillStyle(0xffe066, 1);
        lg.fillCircle(0, 0, 4 * dpr);
      }
      var ly = ls.ny * height;
      lg.setPosition(ls.nx * width, ly);
      this.lilyContainer.add(lg);
      this.lilies.push({ gfx: lg, baseY: ly, phase: ls.phase });
    }

    // Swaying pond reeds along banks & edges
    var reedSpecs = [0.06, 0.13, 0.87, 0.94];
    for (var k = 0; k < reedSpecs.length; k++) {
      var rx = reedSpecs[k] * width;
      var ry = height * (k % 2 === 0 ? 0.72 : 0.94);
      var reed = this.scene.add.image(rx, ry, 'pond_reed').setOrigin(0.5, 1.0);
      reed.setScale(Math.max(0.7, Math.min(1.1, Math.min(width, height) / (640 * dpr))));
      this.grassContainer.add(reed);
      this.tufts.push({
        sprite: reed,
        phase: k * 1.4,
        speed: 0.002,
        amp: 0.065,
      });
    }
  };

  Backdrop.prototype._buildForestEnvironment = function (width, height, dpr) {
    drawSkyGradient(this.skyGfx, width, 0x67c5eb, 0xd9f6c6, height * 0.82);
    this.cloudsContainer.setVisible(true);

    // Warm woodland sunbeams
    this.beamsGfx.fillStyle(0xfff6b3, 0.14);
    this.beamsGfx.fillTriangle(width * 0.08, 0, width * 0.34, height * 0.85, width * 0.16, height * 0.85);
    this.beamsGfx.fillTriangle(width * 0.12, 0, width * 0.56, height * 0.85, width * 0.39, height * 0.85);

    var g = this.hillsGfx;
    var step = Math.max(10, Math.round(width / 44));

    // Distant woodland ridge
    g.fillStyle(0x63be56, 1);
    g.beginPath();
    g.moveTo(0, height);
    for (var x = 0; x <= width + step; x += step) {
      var sx = Math.min(x, width);
      g.lineTo(sx, this._hillY(sx, width, height * 0.74, height * 0.045, 1.5, 1.1));
    }
    g.lineTo(width, height);
    g.closePath();
    g.fillPath();

    // Mossy forest floor
    var fgBase = height * 0.86;
    var fgAmp = height * 0.025;
    g.fillStyle(0x3ea43b, 1);
    g.beginPath();
    g.moveTo(0, height);
    for (var x2 = 0; x2 <= width + step; x2 += step) {
      var sx2 = Math.min(x2, width);
      g.lineTo(sx2, this._hillY(sx2, width, fgBase, fgAmp, 1.4, 0.4));
    }
    g.lineTo(width, height);
    g.closePath();
    g.fillPath();

    // Tree trunks and swaying foliage canopies framing left/right sides
    var trees = [
      { nx: 0.05, scale: 1.05, topY: 0.25, phase: 0.2 },
      { nx: 0.94, scale: 1.1, topY: 0.22, phase: 1.5 },
      { nx: 0.17, scale: 0.72, topY: 0.46, phase: 2.3 },
      { nx: 0.83, scale: 0.75, topY: 0.44, phase: 0.9 },
    ];
    var unit = Math.max(0.65, Math.min(1.15, Math.min(width, height) / (680 * dpr))) * dpr;

    for (var t = 0; t < trees.length; t++) {
      var tr = trees[t];
      var tx = tr.nx * width;
      var trunkTopY = tr.topY * height;
      var trunkBotY = height * 0.88;
      var tw = 22 * tr.scale * unit;
      g.fillStyle(t < 2 ? 0x7a5136 : 0x8f6243, 1);
      g.fillRoundedRect(tx - tw / 2, trunkTopY, tw, trunkBotY - trunkTopY, 6 * unit);

      var cg = this.scene.add.graphics();
      var cr = 46 * tr.scale * unit;
      cg.fillStyle(0x2f8f3f, 1);
      cg.fillCircle(-cr * 0.45, cr * 0.1, cr * 0.78);
      cg.fillCircle(cr * 0.45, cr * 0.1, cr * 0.78);
      cg.fillStyle(0x45b549, 1);
      cg.fillCircle(0, -cr * 0.22, cr * 0.92);
      cg.fillStyle(0x6dd661, 0.9);
      cg.fillCircle(-cr * 0.18, -cr * 0.42, cr * 0.5);
      cg.setPosition(tx, trunkTopY);
      this.canopyContainer.add(cg);
      this.canopies.push({ gfx: cg, baseX: tx, phase: tr.phase });
    }

    // Swaying ferns along mossy floor
    var count = Math.max(8, Math.min(18, Math.round(width / (84 * dpr))));
    for (var i = 0; i < count; i++) {
      var nx = (i + 0.4) / count;
      var fx = nx * width;
      var fy = Math.min(height - 2 * dpr, this._hillY(fx, width, fgBase + 8 * dpr, fgAmp, 1.4, 0.4) + (i % 2) * 14 * dpr);
      var fern = this.scene.add.image(fx, fy, 'grass_tuft_' + (i % 2)).setOrigin(0.5, 1.0);
      fern.setScale(0.85 * (unit / dpr));
      this.grassContainer.add(fern);
      this.tufts.push({
        sprite: fern,
        phase: nx * 4.5,
        speed: 0.0021,
        amp: 0.075,
      });
    }
  };

  Backdrop.prototype._buildOceanEnvironment = function (width, height, dpr) {
    var surfaceY = height * 0.15;
    drawSkyGradient(this.skyGfx, width, 0x6cd8ff, 0xcdf4ff, surfaceY + 8 * dpr);
    this.cloudsContainer.setVisible(false);

    var g = this.hillsGfx;
    var seaTopCol = Phaser.Display.Color.ValueToColor(0x28b8e8);
    var seaBotCol = Phaser.Display.Color.ValueToColor(0x0b508c);
    var bands = 20;
    var seaH = height - surfaceY;
    var bandH = Math.ceil(seaH / bands) + 2;

    for (var i = 0; i < bands; i++) {
      var col = Phaser.Display.Color.Interpolate.ColorWithColor(seaTopCol, seaBotCol, 100, (i / (bands - 1)) * 100);
      g.fillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 1);
      g.fillRect(0, surfaceY + Math.floor((i * seaH) / bands), width, bandH);
    }

    // Wavy ocean surface crest
    var step = Math.max(10, Math.round(width / 44));
    g.fillStyle(0x52d6ff, 0.75);
    g.beginPath();
    g.moveTo(0, surfaceY + 10 * dpr);
    for (var x = 0; x <= width + step; x += step) {
      var sx = Math.min(x, width);
      g.lineTo(sx, surfaceY + Math.sin((sx / Math.max(1, width)) * Math.PI * 5) * 4.5 * dpr);
    }
    g.lineTo(width, surfaceY + 14 * dpr);
    g.closePath();
    g.fillPath();

    // Underwater sun shafts
    this.beamsGfx.fillStyle(0x9beeff, 0.11);
    this.beamsGfx.fillTriangle(width * 0.08, surfaceY, width * 0.36, height * 0.9, width * 0.18, height * 0.9);
    this.beamsGfx.fillTriangle(width * 0.14, surfaceY, width * 0.56, height * 0.9, width * 0.4, height * 0.9);

    // Sandy ocean floor
    var sandBase = height * 0.9;
    var sandAmp = height * 0.02;
    g.fillStyle(0xf2d08a, 1);
    g.beginPath();
    g.moveTo(0, height);
    for (var x2 = 0; x2 <= width + step; x2 += step) {
      var sx2 = Math.min(x2, width);
      g.lineTo(sx2, this._hillY(sx2, width, sandBase, sandAmp, 1.3, 0.6));
    }
    g.lineTo(width, height);
    g.closePath();
    g.fillPath();

    // Decorative coral mounds on seabed
    var corals = [
      { nx: 0.12, r: 16, col: 0xff758f },
      { nx: 0.86, r: 18, col: 0xff9f68 },
      { nx: 0.32, r: 12, col: 0xc77dff },
    ];
    for (var c = 0; c < corals.length; c++) {
      var cr = corals[c];
      var cx = cr.nx * width;
      var cy = this._hillY(cx, width, sandBase + 4 * dpr, sandAmp, 1.3, 0.6);
      g.fillStyle(cr.col, 0.95);
      g.fillCircle(cx, cy, cr.r * dpr);
      g.fillCircle(cx - cr.r * 0.6 * dpr, cy + 4 * dpr, cr.r * 0.65 * dpr);
      g.fillCircle(cx + cr.r * 0.6 * dpr, cy + 4 * dpr, cr.r * 0.65 * dpr);
    }

    // Swaying seaweed ribbons
    var kelpXs = [0.07, 0.22, 0.48, 0.74, 0.92];
    var unitScale = Math.max(0.7, Math.min(1.15, Math.min(width, height) / (660 * dpr)));
    for (var k = 0; k < kelpXs.length; k++) {
      var kx = kelpXs[k] * width;
      var ky = this._hillY(kx, width, sandBase + 10 * dpr, sandAmp, 1.3, 0.6);
      var kelp = this.scene.add.image(kx, ky, 'ocean_seaweed').setOrigin(0.5, 1.0);
      kelp.setScale((0.78 + (k % 2) * 0.2) * unitScale);
      kelp.setTint(k % 2 === 0 ? 0x2dd4bf : 0x34d399);
      this.grassContainer.add(kelp);
      this.tufts.push({
        sprite: kelp,
        phase: k * 1.1,
        speed: 0.0024,
        amp: 0.09,
      });
    }
  };

  Backdrop.prototype.layout = function (width, height, dpr, customSunPos) {
    this.width = width;
    this.height = height;
    this.dpr = dpr || 1;
    this.customSunPos = customSunPos;
    var cssW = width / this.dpr;
    var cssH = height / this.dpr;
    var unit = Math.max(0.62, Math.min(1.2, Math.min(cssW, cssH) / 620)) * this.dpr;

    this._drawEnvironment(width, height);

    var defaultR = Math.round(Math.max(26, Math.min(44, Math.min(cssW, cssH) * 0.068)) * this.dpr);
    var sunR = customSunPos && customSunPos.radius ? customSunPos.radius : defaultR;
    var sx = customSunPos ? customSunPos.x : Math.max(sunR * 1.55, width * 0.11);
    var sy = customSunPos ? customSunPos.y : Math.max(sunR * 1.45, height * 0.12);
    this.sunPos = { x: sx, y: sy };
    this.sunContainer.setPosition(sx, sy);
    this._drawSun(sunR);

    for (var i = 0; i < this.clouds.length; i++) {
      var c = this.clouds[i];
      this._drawCloud(c, unit);
      c.gfx.setPosition(c.nx * width, c.ny * height);
    }

    this._configureMotesForBiome();
  };

  Backdrop.prototype.getSunCenter = function () {
    return { x: this.sunPos.x, y: this.sunPos.y };
  };

  Backdrop.prototype.pulseSun = function () {
    this.scene.tweens.add({
      targets: this.sunContainer,
      scaleX: 1.18,
      scaleY: 1.18,
      duration: 280,
      yoyo: true,
      ease: 'Sine.easeInOut',
    });
  };

  Backdrop.prototype.update = function (time, delta) {
    var dt = Math.min(delta, 50) / 1000;
    this.sunRaysGfx.rotation += 0.22 * dt;
    var haloScale = 1 + Math.sin(time * 0.0028) * 0.06;
    this.sunHalo.setScale((this.sunHaloBaseScale || 1) * haloScale);

    if (this.cloudsContainer.visible) {
      for (var i = 0; i < this.clouds.length; i++) {
        var c = this.clouds[i];
        c.gfx.x += c.speed * this.dpr * dt;
        if (c.gfx.x > this.width + c.widthPx) {
          c.gfx.x = -c.widthPx;
        }
        c.nx = c.gfx.x / Math.max(1, this.width);
      }
    }

    for (var t = 0; t < this.tufts.length; t++) {
      var tf = this.tufts[t];
      tf.sprite.rotation = Math.sin(time * tf.speed + tf.phase) * tf.amp;
    }

    for (var l = 0; l < this.lilies.length; l++) {
      var ly = this.lilies[l];
      ly.gfx.y = ly.baseY + Math.sin(time * 0.0022 + ly.phase) * 3.5 * this.dpr;
    }

    for (var r = 0; r < this.ripples.length; r++) {
      var rp = this.ripples[r];
      var wave = (Math.sin(time * 0.002 + rp.phase) + 1) * 0.5;
      rp.gfx.setScale(0.85 + wave * 0.35);
      rp.gfx.setAlpha(0.7 - wave * 0.45);
    }

    for (var cp = 0; cp < this.canopies.length; cp++) {
      var can = this.canopies[cp];
      can.gfx.x = can.baseX + Math.sin(time * 0.0018 + can.phase) * 3 * this.dpr;
    }

    for (var m = 0; m < this.motes.length; m++) {
      var mt = this.motes[m];
      if (this.biomeId === 'forest') {
        mt.sprite.y += mt.speedY * 0.85 * this.dpr * dt;
        mt.sprite.x += Math.sin(time * 0.002 + mt.phase) * 18 * this.dpr * dt;
        mt.sprite.rotation = Math.sin(time * 0.003 + mt.phase) * 0.5;
        if (mt.sprite.y > this.height * 0.86) {
          mt.sprite.y = this.height * 0.06;
          mt.sprite.x = ((mt.nx + 0.17) % 1) * this.width;
        }
      } else {
        mt.sprite.y -= mt.speedY * this.dpr * dt;
        mt.sprite.x += Math.sin(time * 0.0018 + mt.phase) * 9 * this.dpr * dt;
        var minY = this.biomeId === 'ocean' ? this.height * 0.16 : -12 * this.dpr;
        if (mt.sprite.y < minY) {
          mt.sprite.y = this.height * (this.biomeId === 'ocean' ? 0.88 : 0.78);
          mt.sprite.x = ((mt.nx + 0.13) % 1) * this.width;
        }
      }
    }
  };

  return Backdrop;
})();
