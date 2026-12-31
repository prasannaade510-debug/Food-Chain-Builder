/**
 * Matte low-poly 3D creature models across all 4 biomes (Grassland, Pond, Forest, Ocean).
 * Every organism uses matte MeshStandardMaterial (roughness 0.9, metalness 0),
 * casts & receives shadows, and supports 'idle', 'hop', 'eat', and 'sad' animations.
 */
window.FoodChainModels = (function () {
  var externalAssets = {};
  var BASE_ASSET_ROOT = '';
  try {
    if (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) {
      BASE_ASSET_ROOT = new URL('../', document.currentScript.src).href;
    }
  } catch (e) {}

  function resolveAssetUrl(relPath) {
    return BASE_ASSET_ROOT ? (BASE_ASSET_ROOT + relPath) : relPath;
  }

  function mat(hex, roughness) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: roughness !== undefined ? roughness : 0.9,
      metalness: 0,
      flatShading: true,
      transparent: true,
      opacity: 1
    });
  }

  function eyeMat(hex) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.72,
      metalness: 0,
      transparent: true,
      opacity: 1
    });
  }

  function prepShadows(group) {
    group.traverse(function (obj) {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  }

  function toyMat(hex, roughness) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: roughness !== undefined ? roughness : 0.74,
      metalness: 0,
      flatShading: false,
      transparent: true,
      opacity: 1
    });
  }

  function glossToyEyeMat(hex) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.1,
      metalness: 0.04,
      flatShading: false,
      transparent: true,
      opacity: 1
    });
  }

  function addBigCartoonEyes(parent, xOffset, yPos, zPos, eyeR) {
    var whiteM = glossToyEyeMat(0xffffff);
    var pupilM = glossToyEyeMat(0x111827);
    var shineM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
    var eyeGeo = new THREE.SphereGeometry(eyeR, 14, 12);
    var pupilGeo = new THREE.SphereGeometry(eyeR * 0.62, 12, 10);
    var shineGeo = new THREE.SphereGeometry(eyeR * 0.24, 8, 8);

    var eyesList = [];
    var sides = [-1, 1];
    for (var i = 0; i < sides.length; i++) {
      var eye = new THREE.Mesh(eyeGeo, whiteM);
      eye.position.set(sides[i] * xOffset, yPos, zPos);

      var pupil = new THREE.Mesh(pupilGeo, pupilM);
      pupil.position.set(0, 0, eyeR * 0.46);

      var shine = new THREE.Mesh(shineGeo, shineM);
      shine.position.set(eyeR * 0.24, eyeR * 0.26, eyeR * 0.56);
      pupil.add(shine);

      eye.add(pupil);
      parent.add(eye);
      eyesList.push(eye);
    }
    return eyesList;
  }

  function addEyes(parent, xOffset, yPos, zPos, eyeRadius) {
    var whiteM = eyeMat(0xf8fafc);
    var pupilM = eyeMat(0x0f172a);
    var eyeGeo = new THREE.SphereGeometry(eyeRadius, 8, 8);
    var pupilGeo = new THREE.SphereGeometry(eyeRadius * 0.56, 7, 7);

    var sides = [-1, 1];
    for (var i = 0; i < sides.length; i++) {
      var eye = new THREE.Mesh(eyeGeo, whiteM);
      eye.position.set(sides[i] * xOffset, yPos, zPos);
      var pupil = new THREE.Mesh(pupilGeo, pupilM);
      pupil.position.set(0, 0, eyeRadius * 0.58);
      eye.add(pupil);
      parent.add(eye);
    }
  }

  /* ================= GRASSLAND (DETAILED CARTOON TOY DIORAMA) ================= */

  function createThinBladeGeometry(length, baseWidth, curveBend) {
    var segs = 6;
    var verts = [];
    var indices = [];
    for (var s = 0; s <= segs; s++) {
      var t = s / segs;
      var w = baseWidth * (1 - t * t * 0.88);
      if (s === segs) w = 0.004;
      var y = length * t;
      var z = curveBend * t * t;
      var ridge = -Math.sin(t * Math.PI) * 0.012;
      verts.push(-w, y, z + ridge);
      verts.push(0, y, z);
      verts.push(w, y, z + ridge);
    }
    for (var r = 0; r < segs; r++) {
      var i0 = r * 3;
      var i1 = (r + 1) * 3;
      indices.push(i0, i1, i0 + 1, i0 + 1, i1, i1 + 1);
      indices.push(i0 + 1, i1 + 1, i0 + 2, i0 + 2, i1 + 1, i1 + 2);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function createGrassModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.56);
    var body = new THREE.Group();
    root.add(body);

    var mound = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), toyMat(0x236624, 0.85));
    mound.scale.set(1.18, 0.32, 1.18);
    mound.position.y = 0.04;
    body.add(mound);

    var bladeGreens = [0x1c822c, 0x2ca83b, 0x45c448, 0x166b24];
    var bladeMats = [];
    for (var m = 0; m < bladeGreens.length; m++) {
      var bm = toyMat(bladeGreens[m], 0.72);
      bm.side = THREE.DoubleSide;
      bladeMats.push(bm);
    }

    var blades = [];
    for (var i = 0; i < 18; i++) {
      var ringLayer = i < 5 ? 0 : (i < 12 ? 1 : 2);
      var countInRing = ringLayer === 0 ? 5 : (ringLayer === 1 ? 7 : 6);
      var idxInRing = ringLayer === 0 ? i : (ringLayer === 1 ? i - 5 : i - 12);
      var angle = (idxInRing / countInRing) * Math.PI * 2 + ringLayer * 0.48;
      var rad = ringLayer === 0 ? 0.045 : (ringLayer === 1 ? 0.135 : 0.22);
      var len = ringLayer === 0 ? 0.72 : (ringLayer === 1 ? 0.62 : 0.48);
      var bend = ringLayer === 0 ? 0.16 : (ringLayer === 1 ? 0.26 : 0.34);

      var pivot = new THREE.Group();
      pivot.position.set(Math.cos(angle) * rad, 0.06, Math.sin(angle) * rad);
      pivot.rotation.y = Math.atan2(Math.cos(angle), Math.sin(angle));

      var bladeGeo = createThinBladeGeometry(len, 0.065 - ringLayer * 0.008, bend);
      var bladeMesh = new THREE.Mesh(bladeGeo, bladeMats[i % bladeMats.length]);
      pivot.add(bladeMesh);

      pivot.userData = { baseRx: 0.04 + ringLayer * 0.08, phase: i * 0.52 };
      pivot.rotation.x = pivot.userData.baseRx;
      body.add(pivot);
      blades.push(pivot);
    }

    var flowers = [];
    var flowerSpecs = [
      { x: 0.16, y: 0.46, z: 0.14, petalCol: 0xfff8e7, centerCol: 0xf59e0b },
      { x: -0.16, y: 0.39, z: 0.16, petalCol: 0xfde047, centerCol: 0xf97316 }
    ];
    for (var f = 0; f < flowerSpecs.length; f++) {
      var fs = flowerSpecs[f];
      var stem = new THREE.Mesh(createThinBladeGeometry(fs.y, 0.022, 0.08), bladeMats[1]);
      stem.position.set(fs.x * 0.85, 0.05, fs.z * 0.85);
      stem.rotation.z = -fs.x * 0.35;
      body.add(stem);

      var head = new THREE.Group();
      head.position.set(fs.x, fs.y + 0.04, fs.z + 0.07);
      head.rotation.x = 0.25;
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), toyMat(fs.centerCol, 0.65)));
      var petalMat = toyMat(fs.petalCol, 0.68);
      for (var p = 0; p < 5; p++) {
        var pa = (p / 5) * Math.PI * 2;
        var pet = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), petalMat);
        pet.scale.set(1, 0.5, 1.25);
        pet.position.set(Math.cos(pa) * 0.068, 0, Math.sin(pa) * 0.068);
        head.add(pet);
      }
      body.add(head);
      flowers.push(head);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);

        for (var b = 0; b < blades.length; b++) {
          var bl = blades[b];
          var sway = calm ? 0 : Math.sin(time * 2.5 + bl.userData.phase) * 0.09;
          bl.rotation.x = bl.userData.baseRx + (anim === 'sad' ? 0.52 : sway);
          bl.rotation.z = sway * 0.55;
        }
        for (var f = 0; f < flowers.length; f++) {
          flowers[f].rotation.y = calm ? 0 : (anim === 'happy' ? time * 4.5 : Math.sin(time * 2 + f) * 0.25);
        }

        if (anim === 'hop') {
          var jump = calm ? 0.35 : Math.max(0, Math.sin(animT * Math.PI));
          body.position.y = 0;
          body.scale.set(1 - jump * 0.08, 1 + jump * 0.24, 1 - jump * 0.08);
          for (var bh = 0; bh < blades.length; bh++) {
            blades[bh].rotation.x = blades[bh].userData.baseRx + (calm ? 0.08 : Math.sin(animT * Math.PI * 2 + blades[bh].userData.phase) * 0.16);
          }
        } else if (anim === 'eat') {
          var pulse = calm ? 1.12 : 1.1 + Math.sin(animT * 7) * 0.07;
          body.scale.set(pulse, pulse + 0.08, pulse);
        } else if (anim === 'happy') {
          var bounce = calm ? 0.25 : Math.abs(Math.sin(time * 6.2));
          body.position.y = bounce * 0.18;
          body.rotation.y = calm ? 0 : Math.sin(time * 3.1) * 0.22;
          body.scale.set(1 + bounce * 0.08, 1 + (1 - bounce) * 0.08, 1 + bounce * 0.08);
        } else if (anim === 'sad') {
          body.scale.set(1.12, 0.62, 1.12);
        }
      }
    };
  }

  function createWingVeinTexture() {
    if (typeof document === 'undefined') return null;
    var cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 256;
    var c = cv.getContext('2d');
    if (!c) return null;
    c.clearRect(0, 0, 128, 256);

    c.fillStyle = 'rgba(220, 252, 162, 0.52)';
    c.beginPath();
    c.ellipse(64, 128, 52, 118, 0, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = 'rgba(101, 163, 13, 0.72)';
    c.lineWidth = 3.2;
    c.beginPath();
    c.ellipse(64, 128, 51, 117, 0, 0, Math.PI * 2);
    c.stroke();

    // Central vein & delicate branching ribs
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(52, 240);
    c.quadraticCurveTo(58, 128, 64, 14);
    c.stroke();

    c.lineWidth = 1.6;
    for (var i = 1; i <= 5; i++) {
      var yy = 38 + i * 34;
      c.beginPath();
      c.moveTo(58, yy);
      c.lineTo(18, yy - 18);
      c.moveTo(58, yy);
      c.lineTo(106, yy - 20);
      c.stroke();
    }

    var tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createSnakeDiamondTexture() {
    if (typeof document === 'undefined') return null;
    var cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 256;
    var c = cv.getContext('2d');
    if (!c) return null;

    // Warm burnt-umber diamond saddle pattern rotated cleanly across dorsal back & flanks
    c.fillStyle = '#f97316';
    c.fillRect(0, 0, 512, 256);

    // Subtle ventral cream stripe on bottom band
    c.fillStyle = '#ffedd5';
    c.fillRect(0, 0, 512, 34);
    c.fillRect(0, 222, 512, 34);

    var count = 8;
    var step = 512 / count;
    for (var i = 0; i < count; i++) {
      var cx = (i + 0.5) * step;
      // Draw bold bordered diamond saddles across both dorsal & side bands so pattern is clear from all angles
      var bandYs = [84, 158];
      for (var by = 0; by < bandYs.length; by++) {
        var cy = bandYs[by];
        c.fillStyle = '#7c2d12';
        c.beginPath();
        c.moveTo(cx, cy - 38);
        c.lineTo(cx + 25, cy);
        c.lineTo(cx, cy + 38);
        c.lineTo(cx - 25, cy);
        c.closePath();
        c.fill();

        c.fillStyle = '#facc15';
        c.beginPath();
        c.moveTo(cx, cy - 26);
        c.lineTo(cx + 16, cy);
        c.lineTo(cx, cy + 26);
        c.lineTo(cx - 16, cy);
        c.closePath();
        c.fill();
      }

      // Warm dark orange diamond dots along mid flanks
      c.fillStyle = '#c2410c';
      c.beginPath();
      c.arc(cx - step * 0.5, 121, 7, 0, Math.PI * 2);
      c.fill();
    }

    var tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createTaperedTubeGeometry(curve, tubularSegs, radialSegs, radiusFn) {
    var frames = curve.computeFrenetFrames(tubularSegs, false);
    var positions = [];
    var normals = [];
    var uvs = [];
    var indices = [];

    var pt = new THREE.Vector3();
    var normal = new THREE.Vector3();
    var vert = new THREE.Vector3();

    for (var i = 0; i <= tubularSegs; i++) {
      var u = i / tubularSegs;
      curve.getPointAt(u, pt);
      var N = frames.normals[i];
      var B = frames.binormals[i];
      var r = radiusFn(u);

      for (var j = 0; j <= radialSegs; j++) {
        var v = (j / radialSegs) * Math.PI * 2;
        var sin = Math.sin(v);
        var cos = -Math.cos(v);

        normal.x = cos * N.x + sin * B.x;
        normal.y = cos * N.y + sin * B.y;
        normal.z = cos * N.z + sin * B.z;
        normal.normalize();

        vert.x = pt.x + r * normal.x;
        vert.y = pt.y + r * normal.y;
        vert.z = pt.z + r * normal.z;

        positions.push(vert.x, vert.y, vert.z);
        normals.push(normal.x, normal.y, normal.z);
        uvs.push(u * 2.4, j / radialSegs);
      }
    }

    for (var j2 = 1; j2 <= tubularSegs; j2++) {
      for (var i2 = 1; i2 <= radialSegs; i2++) {
        var a = (radialSegs + 1) * (j2 - 1) + (i2 - 1);
        var b = (radialSegs + 1) * j2 + (i2 - 1);
        var c = (radialSegs + 1) * j2 + i2;
        var d = (radialSegs + 1) * (j2 - 1) + i2;
        indices.push(a, b, d, b, c, d);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  function createGrasshopperModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.56);
    var body = new THREE.Group();
    body.position.y = 0.27; // exact leg drop -0.27 places feet flush on platform y = 0
    root.add(body);

    var limeMain = toyMat(0x9ee024, 0.62);
    var limeMid = toyMat(0x7dc216, 0.66);
    var limeCollar = toyMat(0x5b9908, 0.64);
    var bellyLemon = toyMat(0xf7fa89, 0.72);
    var jointOlive = toyMat(0x4c7c0a, 0.7);
    var smileMat = toyMat(0x284704, 0.6);

    // 1. Thicker chunky segmented abdomen extending cleanly backward
    var abSpecs = [
      { z: -0.06, y: 0.02, rx: 0.165, ry: 0.155, len: 0.16, tilt: 1.54 },
      { z: -0.21, y: 0.035, rx: 0.152, ry: 0.145, len: 0.15, tilt: 1.55 },
      { z: -0.35, y: 0.06, rx: 0.132, ry: 0.125, len: 0.14, tilt: 1.46 },
      { z: -0.48, y: 0.095, rx: 0.108, ry: 0.102, len: 0.12, tilt: 1.36 },
      { z: -0.59, y: 0.135, rx: 0.078, ry: 0.075, len: 0.10, tilt: 1.24 }
    ];
    for (var ab = 0; ab < abSpecs.length; ab++) {
      var as = abSpecs[ab];
      var seg = new THREE.Mesh(
        new THREE.CapsuleGeometry(as.rx, as.len, 8, 12),
        ab % 2 === 0 ? limeMain : limeMid
      );
      seg.rotation.x = as.tilt;
      seg.position.set(0, as.y, as.z);
      body.add(seg);

      var band = new THREE.Mesh(new THREE.SphereGeometry(as.ry * 0.92, 10, 8), bellyLemon);
      band.position.set(0, as.y - 0.048, as.z);
      band.scale.set(0.88, 0.66, 1.08);
      body.add(band);
    }

    // 2. Plump muscular thorax & sculpted pronotum saddle collar
    var thorax = new THREE.Mesh(new THREE.CapsuleGeometry(0.172, 0.18, 10, 14), limeMid);
    thorax.rotation.x = Math.PI * 0.48;
    thorax.scale.set(1.02, 1.04, 1.06);
    thorax.position.set(0, 0.07, 0.12);
    body.add(thorax);

    var collar = new THREE.Mesh(new THREE.SphereGeometry(0.182, 14, 12), limeCollar);
    collar.scale.set(1.02, 0.92, 1.06);
    collar.position.set(0, 0.115, 0.16);
    body.add(collar);

    // 3. Clear expressive Head cleanly joined forward
    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.145, 0.35);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.172, 18, 14), limeMain);
    head.scale.set(0.98, 1.12, 0.92);
    headPivot.add(head);

    addBigCartoonEyes(headPivot, 0.095, 0.056, 0.105, 0.078);

    var mouthCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.052, -0.052, 0.135),
      new THREE.Vector3(0, -0.072, 0.155),
      new THREE.Vector3(0.052, -0.052, 0.135)
    ]);
    var smile = new THREE.Mesh(new THREE.TubeGeometry(mouthCurve, 12, 0.013, 8, false), smileMat);
    headPivot.add(smile);

    function makeAntenna(side) {
      var piv = new THREE.Group();
      piv.position.set(side * 0.068, 0.14, 0.065);
      var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.048, 0.14, 0.09),
        new THREE.Vector3(side * 0.105, 0.23, 0.19)
      ]);
      var stalk = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.018, 7, false), jointOlive);
      var bob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), toyMat(0xfacc15, 0.5));
      bob.position.set(side * 0.105, 0.23, 0.19);
      piv.add(stalk, bob);
      return piv;
    }
    var antL = makeAntenna(-1);
    var antR = makeAntenna(1);
    headPivot.add(antL, antR);
    body.add(headPivot);

    // 4. Two see-through veined wings angled smoothly back along plump abdomen
    var wingsGroup = new THREE.Group();
    wingsGroup.position.set(0, 0.225, 0.10);
    var wingTex = createWingVeinTexture();
    var wingMat = new THREE.MeshStandardMaterial({
      color: 0xeaffb5,
      map: wingTex,
      roughness: 0.16,
      metalness: 0.04,
      transparent: true,
      opacity: wingTex ? 0.88 : 0.44,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    var wingGeo = new THREE.PlaneGeometry(0.24, 0.72, 6, 12);
    var wPos = wingGeo.attributes.position;
    for (var wp = 0; wp < wPos.count; wp++) {
      var wy = wPos.getY(wp);
      var wx = wPos.getX(wp);
      var wn = (0.36 - wy) / 0.72;
      wPos.setZ(wp, Math.sin(wn * Math.PI) * 0.036 - (wx * wx) * 0.4);
    }
    wingGeo.computeVertexNormals();
    for (var ws = -1; ws <= 1; ws += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(ws * 0.045, 0, 0);
      wPiv.rotation.set(0.14, ws * 0.16, ws * -0.2);
      var wingMesh = new THREE.Mesh(wingGeo, wingMat);
      wingMesh.rotation.x = -Math.PI * 0.5;
      wingMesh.position.set(ws * 0.035, 0, -0.35);
      wingMesh.castShadow = false;
      wPiv.add(wingMesh);
      wingsGroup.add(wPiv);
    }
    body.add(wingsGroup);

    // 5. Thicker articulated Front & Middle legs planted cleanly on platform y = 0 (-0.262 local)
    var groundLocalY = -0.262;
    var walkLegsSpec = [
      { z: 0.20, dirZ: 0.08, spreadX: 0.23 },
      { z: 0.03, dirZ: -0.02, spreadX: 0.26 }
    ];
    for (var fl = 0; fl < walkLegsSpec.length; fl++) {
      var flSpec = walkLegsSpec[fl];
      for (var fs = -1; fs <= 1; fs += 2) {
        var sX = fs * 0.125;
        var sY = -0.03;
        var sZ = flSpec.z;
        var kneePt = new THREE.Vector3(fs * flSpec.spreadX, -0.12, sZ + flSpec.dirZ);
        var footPt = new THREE.Vector3(fs * (flSpec.spreadX + 0.02), groundLocalY, sZ + flSpec.dirZ * 1.5);

        var hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), jointOlive);
        hipJoint.position.set(sX, sY, sZ);
        var seg1 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(sX, sY, sZ), kneePt), 2, 0.032, 8, false), limeMid);
        var kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), jointOlive);
        kneeJoint.position.copy(kneePt);
        var seg2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(kneePt, footPt), 2, 0.027, 8, false), jointOlive);
        var pad = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), bellyLemon);
        pad.scale.set(1.15, 0.45, 1.35);
        pad.position.copy(footPt);
        body.add(hipJoint, seg1, kneeJoint, seg2, pad);
      }
    }

    // 6. Big muscular chunky bent back jumping legs with feet touching platform y = 0
    var hindLegs = [];
    for (var s = -1; s <= 1; s += 2) {
      var hp = new THREE.Group();
      hp.position.set(s * 0.145, 0.02, -0.08);

      var kneeLocal = new THREE.Vector3(s * 0.135, 0.39, -0.34);
      var ankleLocal = new THREE.Vector3(s * 0.125, -0.26, -0.12);
      var toeLocal = new THREE.Vector3(s * 0.13, -0.282, 0.03);

      var hipBall = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), jointOlive);
      var femurCurve = new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), kneeLocal);
      var femur = new THREE.Mesh(
        createTaperedTubeGeometry(femurCurve, 10, 12, function (u) {
          // Bold muscular bulging thigh shape instead of a thin stick
          return 0.068 + Math.sin(u * Math.PI) * 0.044 - u * 0.014;
        }),
        limeMain
      );
      var kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 8), jointOlive);
      kneeBall.position.copy(kneeLocal);

      var tibiaCurve = new THREE.LineCurve3(kneeLocal, ankleLocal);
      var tibia = new THREE.Mesh(
        createTaperedTubeGeometry(tibiaCurve, 8, 10, function (u) {
          return 0.046 - u * 0.014;
        }),
        jointOlive
      );
      var tarsus = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(ankleLocal, toeLocal), 2, 0.032, 8, false), limeMid);
      var hindPad = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), bellyLemon);
      hindPad.scale.set(1.0, 0.48, 1.48);
      hindPad.position.copy(toeLocal);

      hp.add(hipBall, femur, kneeBall, tibia, tarsus, hindPad);
      body.add(hp);
      hindLegs.push(hp);
    }

    prepShadows(root);
    wingsGroup.traverse(function (o) {
      if (o.isMesh) {
        o.castShadow = false;
        o.receiveShadow = false;
      }
    });

    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0.27, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        headPivot.rotation.set(0, 0, 0);
        wingsGroup.rotation.set(0, 0, 0);
        var antWave = calm ? 0 : Math.sin(time * 5.2) * 0.14;
        antL.rotation.x = antWave;
        antR.rotation.x = -antWave;
        for (var h = 0; h < hindLegs.length; h++) hindLegs[h].rotation.x = 0;

        if (anim === 'idle') {
          var breath = calm ? 0 : Math.sin(time * 3.1) * 0.025;
          body.scale.set(1, 1 + breath, 1);
          headPivot.rotation.x = calm ? 0 : Math.sin(time * 2.2) * 0.08;
          wingsGroup.rotation.x = calm ? 0 : Math.max(0, Math.sin(time * 7.5)) * 0.05;
        } else if (anim === 'hop') {
          var jump = calm ? 0.35 : Math.abs(Math.sin(animT * Math.PI));
          var leapScale = (opts && opts.homeMode && !calm) ? 0.38 : 0.24;
          body.position.y = 0.27 + jump * leapScale;
          body.rotation.x = -jump * 0.18;
          if (opts && opts.homeMode && !calm) {
            body.rotation.y = Math.sin(animT * Math.PI * 2) * 0.16;
          }
          wingsGroup.rotation.x = jump * 0.36;
          for (var h2 = 0; h2 < hindLegs.length; h2++) hindLegs[h2].rotation.x = jump * 0.48;
        } else if (anim === 'eat') {
          var nibble = calm ? 0.5 : Math.sin(animT * 14);
          body.rotation.x = 0.16 + nibble * 0.06;
          headPivot.rotation.x = 0.22 + nibble * 0.2;
          body.position.y = 0.26;
        } else if (anim === 'happy') {
          var jig = calm ? 0.25 : Math.abs(Math.sin(time * 7.0));
          body.position.y = 0.27 + jig * 0.22;
          body.rotation.y = calm ? 0 : Math.sin(time * 3.8) * 0.22;
          wingsGroup.rotation.x = jig * 0.32;
          for (var h3 = 0; h3 < hindLegs.length; h3++) hindLegs[h3].rotation.x = jig * 0.36;
        } else if (anim === 'sad') {
          body.position.y = 0.19;
          body.scale.set(1.06, 0.78, 1.06);
          headPivot.rotation.x = 0.45;
          antL.rotation.x = 0.72;
          antR.rotation.x = 0.72;
        }
      }
    };
  }

  function createFrogModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.68);
    var body = new THREE.Group();
    body.position.y = 0.245;
    root.add(body);

    var frogGreen = toyMat(0x1fd15a, 0.62);
    var frogDark = toyMat(0x159642, 0.68);
    var creamBelly = toyMat(0xfff5d6, 0.72);
    var spotMat = toyMat(0x4be67d, 0.68);
    var pinkMouthMat = toyMat(0xf43f6c, 0.52);
    var cheekMat = toyMat(0xfb7185, 0.70);
    var darkNostril = toyMat(0x0d6b2f, 0.72);
    var tongueMat = toyMat(0xf43f6c, 0.5);

    // Main rounded ellipsoid torso (a=0.347, b=0.229, c=0.322)
    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.31, 22, 16), frogGreen);
    torso.scale.set(1.12, 0.74, 1.04);
    body.add(torso);

    var spotPositions = [
      [-0.12, 0.19, -0.09, 0.058],
      [0.13, 0.18, -0.05, 0.05],
      [0.0, 0.15, -0.22, 0.055]
    ];
    for (var sp = 0; sp < spotPositions.length; sp++) {
      var spd = spotPositions[sp];
      var spot = new THREE.Mesh(new THREE.SphereGeometry(spd[3], 10, 8), spotMat);
      spot.position.set(spd[0], spd[1], spd[2]);
      spot.scale.set(1, 0.38, 1);
      body.add(spot);
    }

    // Belly & Throat strictly recessed beneath mouth curve (zero intersection with upper snout/smile)
    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), creamBelly);
    belly.position.set(0, -0.085, 0.095);
    belly.scale.set(0.96, 0.68, 0.9);
    body.add(belly);

    var throat = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12), creamBelly);
    throat.position.set(0, -0.055, 0.145);
    throat.scale.set(0.9, 0.64, 0.76);
    body.add(throat);

    // Curved 3D tube smile hugging cleanly ~0.022 units OUTSIDE the head ellipsoid surface
    var smileCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.172, 0.072, 0.282),
      new THREE.Vector3(-0.095, 0.032, 0.328),
      new THREE.Vector3(0.0, 0.015, 0.344),
      new THREE.Vector3(0.095, 0.032, 0.328),
      new THREE.Vector3(0.172, 0.072, 0.282)
    ]);
    var smileTube = new THREE.Mesh(
      new THREE.TubeGeometry(smileCurve, 24, 0.016, 10, false),
      pinkMouthMat
    );
    body.add(smileTube);

    for (var mc = -1; mc <= 1; mc += 2) {
      var dimple = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), pinkMouthMat);
      dimple.position.set(mc * 0.172, 0.072, 0.282);
      body.add(dimple);
    }

    // Rosy cheeks proud on upper outer snout (clear of eyes & smile corners)
    for (var ck = -1; ck <= 1; ck += 2) {
      var cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), cheekMat);
      cheek.position.set(ck * 0.215, 0.052, 0.258);
      cheek.scale.set(1.05, 0.72, 0.52);
      cheek.rotation.y = ck * 0.58;
      body.add(cheek);
    }

    // Tiny green nostrils above smile
    for (var nr = -1; nr <= 1; nr += 2) {
      var nos = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), darkNostril);
      nos.position.set(nr * 0.044, 0.105, 0.298);
      body.add(nos);
    }

    // Prominent raised eye sockets & big glossy eyes clear of surface clipping
    for (var s = -1; s <= 1; s += 2) {
      var dome = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), frogGreen);
      dome.position.set(s * 0.155, 0.215, 0.135);
      body.add(dome);
    }
    var frogEyes = addBigCartoonEyes(body, 0.155, 0.225, 0.195, 0.092);

    var tonguePivot = new THREE.Group();
    tonguePivot.position.set(0, 0.025, 0.34);
    var tongueShaft = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.34, 6, 10), tongueMat);
    tongueShaft.rotation.x = Math.PI * 0.5;
    tongueShaft.position.z = 0.18;
    var tongueTip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), tongueMat);
    tongueTip.position.z = 0.38;
    tonguePivot.add(tongueShaft, tongueTip);
    tonguePivot.visible = false;
    body.add(tonguePivot);

    // Distinct arms & 3-fingered hands touching ground cleanly
    var arms = [];
    for (var a = -1; a <= 1; a += 2) {
      var armPiv = new THREE.Group();
      armPiv.position.set(a * 0.22, -0.02, 0.14);

      var elbowPt = new THREE.Vector3(a * 0.06, -0.11, 0.06);
      var wristPt = new THREE.Vector3(0, -0.215, 0.125);

      var upperArm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), elbowPt), 2, 0.046, 10, false), frogDark);
      var forearm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(elbowPt, wristPt), 2, 0.042, 10, false), frogGreen);
      var palm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), frogGreen);
      palm.scale.set(1.05, 0.52, 1.0);
      palm.position.copy(wristPt);
      armPiv.add(upperArm, forearm, palm);

      var fingerOffsets = [-0.046, 0, 0.046];
      for (var fg = 0; fg < fingerOffsets.length; fg++) {
        var fX = wristPt.x + fingerOffsets[fg];
        var fStart = new THREE.Vector3(fX * 0.9, wristPt.y, wristPt.z + 0.02);
        var fEnd = new THREE.Vector3(fX, wristPt.y - 0.012, wristPt.z + 0.085);
        var finger = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(fStart, fEnd), 2, 0.016, 8, false), frogGreen);
        var tip = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 8), creamBelly);
        tip.position.copy(fEnd);
        armPiv.add(finger, tip);
      }

      body.add(armPiv);
      arms.push({ piv: armPiv, side: a });
    }

    var hindLegs = [];
    for (var h = -1; h <= 1; h += 2) {
      var hp = new THREE.Group();
      hp.position.set(h * 0.27, -0.06, -0.07);
      var thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.2, 8, 10), frogDark);
      thigh.rotation.x = Math.PI * 0.5 - 0.35;
      thigh.position.set(h * 0.04, 0.02, -0.03);
      var footBase = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), frogGreen);
      footBase.scale.set(0.95, 0.35, 1.2);
      footBase.position.set(h * 0.07, -0.17, 0.04);
      hp.add(thigh, footBase);
      for (var ht = -1; ht <= 1; ht++) {
        var toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.07, 6, 8), frogGreen);
        toe.rotation.set(Math.PI * 0.5, ht * 0.35, 0);
        toe.position.set(h * 0.07 + ht * 0.04, -0.175, 0.13);
        hp.add(toe);
      }
      body.add(hp);
      hindLegs.push(hp);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0.245, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        throat.scale.set(0.9, 0.64, 0.76);
        tonguePivot.visible = false;
        tonguePivot.rotation.x = 0;
        for (var l = 0; l < hindLegs.length; l++) hindLegs[l].rotation.x = 0;
        for (var ar = 0; ar < arms.length; ar++) arms[ar].piv.rotation.set(0, 0, 0);

        var cycle = time % 2.6;
        var blinkY = (!calm && cycle < 0.18 && anim !== 'eat') ? Math.max(0.08, Math.abs(Math.cos((cycle / 0.18) * Math.PI))) : 1.0;
        for (var e = 0; e < frogEyes.length; e++) {
          frogEyes[e].scale.y = blinkY;
        }

        if (anim === 'idle') {
          var puff = calm ? 1.0 : 1 + Math.max(0, Math.sin(time * 2.8)) * 0.22;
          throat.scale.set(0.9 * puff, 0.64 * puff, 0.76 * puff);
          body.position.y = 0.245 + (calm ? 0 : Math.sin(time * 2.8) * 0.015);
          // Periodic playful pink tongue flicks while idling in the meadow
          var flickWindow = time % 2.45;
          if (!calm && flickWindow < 0.42) {
            var zap = Math.sin((flickWindow / 0.42) * Math.PI);
            body.rotation.x = -zap * 0.14;
            tonguePivot.visible = zap > 0.12;
            tonguePivot.scale.z = 0.45 + zap * 1.45;
            tonguePivot.rotation.x = -0.10 * zap;
          }
        } else if (anim === 'hop') {
          var jump = calm ? 0.3 : Math.abs(Math.sin(animT * 6.5));
          body.position.y = 0.245 + jump * 0.65;
          body.rotation.x = -jump * 0.22;
          body.scale.set(1 - jump * 0.08, 1 + jump * 0.14, 1 - jump * 0.08);
          for (var l2 = 0; l2 < hindLegs.length; l2++) hindLegs[l2].rotation.x = jump * 0.78;
        } else if (anim === 'eat') {
          var snap = calm ? 0.65 : Math.max(0, Math.sin(animT * 8));
          body.rotation.x = -snap * 0.2;
          if (snap > 0.2) {
            tonguePivot.visible = true;
            tonguePivot.scale.z = 0.4 + snap * 1.45;
          }
        } else if (anim === 'happy') {
          var ribbit = calm ? 0.25 : Math.abs(Math.sin(time * 6.0));
          body.position.y = 0.245 + ribbit * 0.34;
          throat.scale.set(1.08, 0.84, 0.92);
          for (var ar2 = 0; ar2 < arms.length; ar2++) {
            arms[ar2].piv.rotation.z = arms[ar2].side * (0.45 + ribbit * 0.6);
            arms[ar2].piv.rotation.x = -0.35;
          }
        } else if (anim === 'sad') {
          body.position.y = 0.18;
          body.scale.set(1.1, 0.72, 1.1);
          body.rotation.x = 0.22;
        }
      }
    };
  }

  function createSnakeModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.56);
    var body = new THREE.Group();
    root.add(body);

    var snakeOrange = toyMat(0xf97316, 0.58);
    var diamondTex = createSnakeDiamondTexture();
    var bodyPatternMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: diamondTex,
      roughness: 0.58,
      metalness: 0,
      transparent: true,
      opacity: 1
    });
    if (!diamondTex) bodyPatternMat.color.setHex(0xf97316);

    var stripeYellow = toyMat(0xfacc15, 0.6);
    var browDark = toyMat(0x7c2d12, 0.65);
    var bellyCream = toyMat(0xffedd5, 0.72);
    var mouthInner = toyMat(0x991b1b, 0.62);
    var fangWhite = toyMat(0xffffff, 0.3);
    var tongueMat = toyMat(0xdc2626, 0.38);

    // Smooth coiled base rising into an S-shaped neck that blends seamlessly into the head
    var pts = [
      new THREE.Vector3(-0.34, 0.032, 0.22),
      new THREE.Vector3(-0.36, 0.05, -0.14),
      new THREE.Vector3(-0.08, 0.078, -0.38),
      new THREE.Vector3(0.32, 0.095, -0.22),
      new THREE.Vector3(0.36, 0.115, 0.16),
      new THREE.Vector3(0.06, 0.135, 0.32),
      new THREE.Vector3(-0.22, 0.16, 0.12),
      new THREE.Vector3(-0.18, 0.23, -0.16),
      new THREE.Vector3(0.02, 0.38, -0.21),
      new THREE.Vector3(0.10, 0.56, -0.05),
      new THREE.Vector3(-0.02, 0.71, 0.08),
      new THREE.Vector3(0.0, 0.78, 0.22)
    ];
    var snakeCurve = new THREE.CatmullRomCurve3(pts);
    var snakeGeo = createTaperedTubeGeometry(snakeCurve, 64, 14, function (u) {
      if (u < 0.12) return 0.022 + (u / 0.12) * 0.065;
      if (u < 0.62) return 0.087 + Math.sin(((u - 0.12) / 0.5) * Math.PI) * 0.044;
      return 0.104 - ((u - 0.62) / 0.38) * 0.022;
    });
    var snakeBodyMesh = new THREE.Mesh(snakeGeo, bodyPatternMat);
    body.add(snakeBodyMesh);

    for (var d = 1; d <= 5; d++) {
      var uDia = 0.22 + d * 0.11;
      var dp = snakeCurve.getPointAt(uDia);
      var diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), stripeYellow);
      diamond.scale.set(1.2, 0.35, 1.5);
      diamond.position.set(dp.x, dp.y + 0.092, dp.z);
      body.add(diamond);
    }

    // Wide fierce-cartoon viper head smoothly bridged onto the neck end and facing camera
    var neckEnd = pts[pts.length - 1];
    var headPivot = new THREE.Group();
    headPivot.position.set(neckEnd.x, neckEnd.y - 0.005, neckEnd.z - 0.01);

    // Smooth collar bridge joining tapered S-neck directly into cranium with zero gap or shelf
    var neckBridge = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 12), snakeOrange);
    neckBridge.scale.set(1.22, 0.92, 1.48);
    neckBridge.position.set(0, -0.022, -0.055);
    headPivot.add(neckBridge);

    var skull = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), snakeOrange);
    skull.scale.set(1.24, 0.60, 1.24);
    skull.position.set(0, 0.035, 0.04);
    headPivot.add(skull);

    for (var jr = -1; jr <= 1; jr += 2) {
      var jawFlare = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 10), snakeOrange);
      jawFlare.scale.set(1.08, 0.64, 1.15);
      jawFlare.position.set(jr * 0.15, 0.01, -0.015);
      headPivot.add(jawFlare);
    }

    // Wide open dark-crimson mouth cavity & lowered jaw so fangs + red tongue stand out cleanly
    var mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 10), mouthInner);
    mouthCavity.scale.set(1.04, 0.42, 1.15);
    mouthCavity.position.set(0, -0.032, 0.095);
    headPivot.add(mouthCavity);

    var lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 10), bellyCream);
    lowerJaw.position.set(0, -0.105, 0.072);
    lowerJaw.rotation.x = 0.34;
    lowerJaw.scale.set(1.02, 0.36, 1.24);
    headPivot.add(lowerJaw);

    // Two clearly visible curved white fangs inside the open mouth
    for (var fg = -1; fg <= 1; fg += 2) {
      var fang = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.108, 8), fangWhite);
      fang.rotation.x = Math.PI + 0.08;
      fang.rotation.z = fg * 0.08;
      fang.position.set(fg * 0.074, -0.042, 0.224);
      headPivot.add(fang);
    }

    // Large bright yellow eyes with vertical slit pupils & angry brows facing forward
    var scleraMat = glossToyEyeMat(0xfde047);
    var slitMat = glossToyEyeMat(0x0f172a);
    var shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
    for (var es = -1; es <= 1; es += 2) {
      var eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 10), snakeOrange);
      eyeSocket.position.set(es * 0.115, 0.102, 0.125);
      eyeSocket.scale.set(1.05, 0.96, 0.92);
      headPivot.add(eyeSocket);

      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.090, 16, 12), scleraMat);
      eye.position.set(es * 0.115, 0.112, 0.158);
      eye.scale.set(1.0, 1.06, 0.95);

      var slit = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), slitMat);
      slit.scale.set(0.25, 1.28, 0.5);
      slit.position.set(0, 0, 0.068);
      eye.add(slit);

      var gleam = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 8), shineMat);
      gleam.position.set(0.024, 0.030, 0.080);
      eye.add(gleam);
      headPivot.add(eye);

      var brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.125, 6, 8), browDark);
      brow.position.set(es * 0.102, 0.188, 0.168);
      brow.rotation.z = Math.PI * 0.5 + es * -0.45;
      brow.rotation.y = es * 0.16;
      headPivot.add(brow);
    }

    // Prominent vivid red forked tongue darting out cleanly in front of lower jaw
    var tonguePivot = new THREE.Group();
    tonguePivot.position.set(0, -0.082, 0.25);
    var tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.21, 8), tongueMat);
    tStem.rotation.x = Math.PI * 0.5;
    tStem.position.z = 0.095;
    var forkL = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.085, 4, 6), tongueMat);
    forkL.rotation.set(Math.PI * 0.5, 0, -0.48);
    forkL.position.set(-0.034, 0, 0.215);
    var forkR = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.085, 4, 6), tongueMat);
    forkR.rotation.set(Math.PI * 0.5, 0, 0.48);
    forkR.position.set(0.034, 0, 0.215);
    tonguePivot.add(tStem, forkL, forkR);
    headPivot.add(tonguePivot);
    body.add(headPivot);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        var hasLook = opts && typeof opts.lookX === 'number' && !calm;
        var lookX = hasLook ? Math.max(-1, Math.min(1, opts.lookX)) : 0;
        var lookY = hasLook ? Math.max(-1, Math.min(1, opts.lookY || 0)) : 0;

        body.position.set(0, 0, 0);
        body.rotation.set(0, -0.10, 0);
        body.scale.set(1, 1, 1);
        headPivot.position.set(neckEnd.x, neckEnd.y - 0.005, neckEnd.z - 0.01);
        headPivot.rotation.set(0.05, 0, 0);

        var dart = calm ? 0.4 : 0.5 + 0.5 * Math.sin(time * 5.8);
        tonguePivot.visible = anim !== 'sad';
        tonguePivot.scale.z = anim === 'eat' ? 1.55 : (0.55 + dart * 0.7);
        tonguePivot.rotation.x = calm ? 0 : Math.sin(time * 18) * 0.16;

        if (anim === 'idle') {
          var sway = calm ? 0 : Math.sin(time * 2.2);
          body.rotation.z = sway * 0.065;
          body.rotation.y = -0.10 + (calm ? 0 : Math.cos(time * 1.4) * 0.05) + lookX * 0.18;
          headPivot.position.x = neckEnd.x + sway * 0.045 + lookX * 0.04;
          headPivot.rotation.y = (calm ? 0 : Math.sin(time * 2.1) * 0.12) + lookX * 0.52;
          headPivot.rotation.x = 0.04 + Math.max(-0.24, Math.min(0.28, -lookY * 0.28));
          headPivot.rotation.z = sway * 0.09;
        } else if (anim === 'hop') {
          var bounce = calm ? 0.3 : Math.abs(Math.sin(animT * 6.8));
          body.position.y = bounce * 0.46;
          body.scale.set(1 - bounce * 0.06, 1 + bounce * 0.16, 1 - bounce * 0.06);
        } else if (anim === 'eat') {
          var lunge = calm ? 0.5 : Math.max(0, Math.sin(animT * 9.5));
          headPivot.position.z = neckEnd.z + 0.02 + lunge * 0.26;
          headPivot.rotation.x = lunge * 0.24;
          headPivot.rotation.y = lookX * 0.45;
        } else if (anim === 'happy') {
          var dance = calm ? 0 : Math.sin(time * 6.2);
          body.position.y = calm ? 0.08 : Math.abs(dance) * 0.18;
          headPivot.rotation.z = dance * 0.26;
          headPivot.rotation.y = (calm ? 0 : Math.cos(time * 3.1) * 0.32) + lookX * 0.38;
        } else if (anim === 'sad') {
          body.scale.set(1.08, 0.66, 1.08);
          headPivot.position.set(neckEnd.x, neckEnd.y - 0.24, neckEnd.z + 0.16);
          headPivot.rotation.x = 0.48;
        }
      }
    };
  }

  /* ================= POND BIOME (DETAILED CARTOON TOY DIORAMA) ================= */

  function createAlgaeModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    root.add(body);

    // Cushioned damp stone/moss anchor base resting flush at y = 0 on pad/rock
    var baseDisk = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), toyMat(0x165c36, 0.72));
    baseDisk.scale.set(1.18, 0.26, 1.15);
    baseDisk.position.y = 0.04;
    body.add(baseDisk);

    var clumpMats = [
      toyMat(0x15803d, 0.54),
      toyMat(0x22c55e, 0.50),
      toyMat(0x4ade80, 0.48),
      toyMat(0x0f766e, 0.56)
    ];

    // Layered organic bumpy algal clumps
    var clumpSpecs = [
      [0.0, 0.16, 0.0, 0.21, 1.15, 0.85, 1.10, 0],
      [-0.17, 0.12, 0.10, 0.16, 1.05, 0.82, 1.05, 1],
      [0.18, 0.11, 0.08, 0.15, 1.10, 0.80, 1.00, 2],
      [-0.11, 0.13, -0.15, 0.15, 1.0, 0.86, 1.05, 3],
      [0.14, 0.13, -0.13, 0.15, 1.05, 0.84, 1.02, 1],
      [-0.06, 0.24, 0.05, 0.14, 0.98, 0.92, 0.98, 2],
      [0.08, 0.22, -0.02, 0.13, 1.0, 0.90, 1.0, 1],
      [0.0, 0.30, 0.0, 0.11, 0.95, 0.96, 0.95, 2]
    ];
    var clumps = [];
    for (var c = 0; c < clumpSpecs.length; c++) {
      var cs = clumpSpecs[c];
      var blob = new THREE.Mesh(new THREE.SphereGeometry(cs[3], 14, 12), clumpMats[cs[7] % clumpMats.length]);
      blob.position.set(cs[0], cs[1], cs[2]);
      blob.scale.set(cs[4], cs[5], cs[6]);
      blob.userData = { baseY: cs[1], phase: c * 0.7 };
      body.add(blob);
      clumps.push(blob);
    }

    // Curly wavy algae fronds rising through the green clumps
    var frondMatA = toyMat(0x16a34a, 0.48);
    frondMatA.side = THREE.DoubleSide;
    var frondMatB = toyMat(0x4ade80, 0.46);
    frondMatB.side = THREE.DoubleSide;
    var fronds = [];
    for (var i = 0; i < 10; i++) {
      var ang = (i / 10) * Math.PI * 2 + (i % 2) * 0.22;
      var rad = i < 4 ? 0.06 : 0.17;
      var len = i < 4 ? 0.60 : 0.46;
      var piv = new THREE.Group();
      piv.position.set(Math.cos(ang) * rad, 0.10, Math.sin(ang) * rad);
      piv.rotation.y = Math.atan2(Math.cos(ang), Math.sin(ang));
      var frondMesh = new THREE.Mesh(
        createThinBladeGeometry(len, 0.068, 0.24),
        i % 2 === 0 ? frondMatA : frondMatB
      );
      piv.add(frondMesh);
      piv.userData = { baseRx: 0.08 + (i % 3) * 0.08, phase: i * 0.68 };
      piv.rotation.x = piv.userData.baseRx;
      body.add(piv);
      fronds.push(piv);
    }

    // Tiny glossy rising oxygen bubbles above the algae clump
    var bubbleMat = new THREE.MeshStandardMaterial({
      color: 0xdcfce7,
      emissive: 0x86efac,
      emissiveIntensity: 0.24,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.72
    });
    var bubbles = [];
    var bubbleSpots = [[-0.10, 0.40, 0.08, 0.040], [0.12, 0.45, 0.04, 0.032], [0.02, 0.50, -0.08, 0.036], [-0.04, 0.36, 0.14, 0.026]];
    for (var b = 0; b < bubbleSpots.length; b++) {
      var bs = bubbleSpots[b];
      var bub = new THREE.Mesh(new THREE.SphereGeometry(bs[3], 10, 8), bubbleMat.clone());
      bub.userData = { baseOpacity: 0.72, bx: bs[0], by: bs[1], bz: bs[2], phase: b * 1.45 };
      bub.position.set(bs[0], bs[1], bs[2]);
      body.add(bub);
      bubbles.push(bub);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);

        for (var i = 0; i < fronds.length; i++) {
          var fr = fronds[i];
          var sway = Math.sin(time * 2.4 + fr.userData.phase) * 0.13;
          fr.rotation.x = fr.userData.baseRx + (anim === 'sad' ? 0.52 : sway);
          fr.rotation.z = sway * 0.6;
        }
        for (var c = 0; c < clumps.length; c++) {
          var cl = clumps[c];
          cl.position.y = cl.userData.baseY + Math.sin(time * 2.6 + cl.userData.phase) * 0.008;
        }
        for (var bb = 0; bb < bubbles.length; bb++) {
          var bm = bubbles[bb];
          var cyc = (time * 0.55 + bm.userData.phase) % 1;
          bm.position.set(
            bm.userData.bx + Math.sin(time * 3.2 + bb) * 0.025,
            bm.userData.by + cyc * 0.22,
            bm.userData.bz
          );
          bm.visible = anim !== 'sad';
        }

        if (anim === 'hop') {
          var spring = Math.max(0, Math.sin(animT * Math.PI));
          body.position.y = 0;
          body.scale.set(1 - spring * 0.08, 1 + spring * 0.22, 1 - spring * 0.08);
        } else if (anim === 'eat') {
          var p = 1.08 + Math.sin(animT * 6) * 0.07;
          body.scale.set(p, p + 0.06, p);
        } else if (anim === 'happy') {
          var bounce = Math.abs(Math.sin(time * 6.0));
          body.position.y = 0;
          body.scale.set(1 + bounce * 0.08, 1 + (1 - bounce) * 0.10, 1 + bounce * 0.08);
          body.rotation.y = Math.sin(time * 3.0) * 0.18;
        } else if (anim === 'sad') {
          body.scale.set(1.08, 0.64, 1.08);
        }
      }
    };
  }

  function createPondShrimpModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.56);
    var body = new THREE.Group();
    body.position.y = 0.22;
    root.add(body);

    // Translucent pastel-pink glossy outer shell over delicate inner core so shrimp reads clearly see-through
    var shellMat = new THREE.MeshStandardMaterial({
      color: 0xff6b9d,
      emissive: 0xff3d7f,
      emissiveIntensity: 0.06,
      roughness: 0.14,
      metalness: 0.04,
      transparent: true,
      opacity: 0.48,
      depthWrite: false
    });
    var innerCoreMat = toyMat(0xf43f74, 0.45);
    var accentPinkMat = toyMat(0xe11d48, 0.50);
    var veinMat = toyMat(0x9f1239, 0.55);

    var segmentsPivot = new THREE.Group();
    segmentsPivot.rotation.y = 0.72; // Sleek 3/4 side view showing arched see-through carapace, core, legs & face clearly
    body.add(segmentsPivot);

    // Visible delicate glowing pink inner body filament & spine vein inside translucent segments
    var innerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.08, 0.20),
      new THREE.Vector3(0, 0.09, 0.03),
      new THREE.Vector3(0, 0.03, -0.14),
      new THREE.Vector3(0, -0.05, -0.30)
    ]);
    var innerCore = new THREE.Mesh(new THREE.TubeGeometry(innerCurve, 14, 0.046, 8, false), innerCoreMat);
    segmentsPivot.add(innerCore);

    var veinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.11, 0.15),
      new THREE.Vector3(0, 0.115, 0.0),
      new THREE.Vector3(0, 0.055, -0.15),
      new THREE.Vector3(0, -0.03, -0.28)
    ]);
    var dorsalVein = new THREE.Mesh(new THREE.TubeGeometry(veinCurve, 12, 0.015, 6, false), veinMat);
    segmentsPivot.add(dorsalVein);

    // Head-thorax carapace + 4 arched see-through tail segments
    var segSpecs = [
      [0, 0.09, 0.18, 0.145, 0.92, 0.96, 1.25],
      [0, 0.095, 0.04, 0.135, 0.90, 0.94, 1.10],
      [0, 0.055, -0.10, 0.118, 0.86, 0.90, 1.05],
      [0, -0.005, -0.22, 0.098, 0.82, 0.86, 1.02],
      [0, -0.068, -0.32, 0.076, 0.78, 0.80, 1.0]
    ];
    for (var s = 0; s < segSpecs.length; s++) {
      var sp = segSpecs[s];
      var seg = new THREE.Mesh(new THREE.SphereGeometry(sp[3], 14, 12), shellMat);
      seg.position.set(sp[0], sp[1], sp[2]);
      seg.scale.set(sp[4], sp[5], sp[6]);
      seg.userData = { baseOpacity: 0.54 };
      segmentsPivot.add(seg);

      // Thin pink translucent segment joint ring for crisp readable carapace lines
      var ringM = new THREE.Mesh(
        new THREE.TorusGeometry(sp[3] * 0.92, 0.010, 6, 16),
        shellMat
      );
      ringM.position.set(sp[0], sp[1], sp[2] - sp[3] * 0.45);
      ringM.rotation.x = s * 0.16;
      ringM.userData = { baseOpacity: 0.54 };
      segmentsPivot.add(ringM);
    }

    // Fanned translucent pink tail paddles
    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.08, -0.37);
    var fanAngles = [-0.42, 0, 0.42];
    for (var f = 0; f < fanAngles.length; f++) {
      var paddle = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), shellMat);
      paddle.scale.set(0.62, 0.18, 1.45);
      paddle.rotation.y = fanAngles[f];
      paddle.position.set(Math.sin(fanAngles[f]) * 0.065, -0.01, -0.085);
      paddle.userData = { baseOpacity: 0.54 };
      tailPivot.add(paddle);
    }
    segmentsPivot.add(tailPivot);

    // Rostrum horn nose & big glossy cartoon eyes
    var rostrum = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.14, 8), accentPinkMat);
    rostrum.rotation.x = Math.PI * 0.36;
    rostrum.position.set(0, 0.125, 0.36);
    segmentsPivot.add(rostrum);

    addBigCartoonEyes(segmentsPivot, 0.074, 0.155, 0.285, 0.058);

    // Slender curved coral feeler whiskers
    var feelerL = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.04, 0.11, 0.30),
        new THREE.Vector3(-0.16, 0.18, 0.45),
        new THREE.Vector3(-0.28, 0.26, 0.42)
      ]), 10, 0.011, 6, false),
      accentPinkMat
    );
    var feelerR = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.04, 0.11, 0.30),
        new THREE.Vector3(0.16, 0.18, 0.45),
        new THREE.Vector3(0.28, 0.26, 0.42)
      ]), 10, 0.011, 6, false),
      accentPinkMat
    );
    segmentsPivot.add(feelerL, feelerR);

    // Grounded delicate pink walking legs touching platform y = 0 (-0.22 local)
    var legs = [];
    for (var l = 0; l < 3; l++) {
      var lz = 0.16 - l * 0.11;
      for (var side = -1; side <= 1; side += 2) {
        var legPivot = new THREE.Group();
        legPivot.position.set(side * 0.075, -0.02, lz);
        var legMesh = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(side * 0.07, -0.10, 0.02),
            new THREE.Vector3(side * 0.04, -0.20, 0.03)
          ]), 8, 0.013, 6, false),
          accentPinkMat
        );
        legPivot.add(legMesh);
        segmentsPivot.add(legPivot);
        legs.push({ piv: legPivot, phase: l * 1.1 + (side > 0 ? 0.5 : 0) });
      }
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0.22, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        segmentsPivot.rotation.set(0, 0.72, 0);
        tailPivot.rotation.x = Math.sin(time * 4.8) * 0.14;
        feelerL.rotation.x = Math.sin(time * 5.2) * 0.12;
        feelerR.rotation.x = -Math.sin(time * 5.2) * 0.12;
        for (var l = 0; l < legs.length; l++) {
          legs[l].piv.rotation.x = Math.sin(time * 6.5 + legs[l].phase) * 0.14;
        }

        if (anim === 'idle') {
          body.position.y = 0.22 + Math.sin(time * 3.0) * 0.012;
          segmentsPivot.rotation.z = Math.sin(time * 2.4) * 0.04;
        } else if (anim === 'hop') {
          var jump = Math.abs(Math.sin(animT * Math.PI));
          body.position.y = 0.22 + jump * 0.28;
          body.rotation.x = -jump * 0.24;
          tailPivot.rotation.x = jump * 0.55;
        } else if (anim === 'eat') {
          body.rotation.x = 0.18 + Math.sin(animT * 12) * 0.12;
        } else if (anim === 'happy') {
          var jig = Math.abs(Math.sin(time * 6.8));
          body.position.y = 0.22 + jig * 0.18;
          body.rotation.y = Math.sin(time * 4.2) * 0.22;
          tailPivot.rotation.x = Math.sin(time * 14) * 0.34;
        } else if (anim === 'sad') {
          body.position.y = 0.14;
          body.rotation.z = 0.38;
          body.scale.set(0.94, 0.80, 0.94);
        }
      }
    };
  }

  function createKrillModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.56);
    var body = new THREE.Group();
    body.position.y = 0.22;
    root.add(body);

    // Distinct curled crimson-red krill (noticeably more C-curved & vivid ruby-red than Pond pink see-through shrimp!)
    var redShellMat = toyMat(0xef4444, 0.30);
    var deepRedMat = toyMat(0xb91c1c, 0.40);
    var coralBellyMat = toyMat(0xfca5a5, 0.42);
    var orangeTailMat = toyMat(0xf97316, 0.36);

    var segmentsPivot = new THREE.Group();
    segmentsPivot.rotation.y = 0.72; // Sleek 3/4 side view revealing curled crescent arch, eyes & fanned tail
    body.add(segmentsPivot);

    // Tightly curled C-arched body segments wrapping into tail fan
    var segSpecs = [
      [0.0, 0.14, 0.20, 0.135, 0.94, 0.96, 1.24, 0],
      [0.0, 0.15, 0.05, 0.130, 0.92, 0.94, 1.12, 1],
      [0.0, 0.09, -0.09, 0.116, 0.88, 0.90, 1.06, 0],
      [0.0, 0.00, -0.20, 0.098, 0.84, 0.86, 1.02, 1],
      [0.0, -0.10, -0.26, 0.080, 0.80, 0.82, 1.0, 0],
      [0.0, -0.18, -0.24, 0.064, 0.76, 0.78, 1.0, 1]
    ];
    for (var s = 0; s < segSpecs.length; s++) {
      var sp = segSpecs[s];
      var seg = new THREE.Mesh(
        new THREE.SphereGeometry(sp[3], 14, 12),
        sp[7] === 0 ? redShellMat : deepRedMat
      );
      seg.position.set(sp[0], sp[1], sp[2]);
      seg.scale.set(sp[4], sp[5], sp[6]);
      segmentsPivot.add(seg);

      if (s < 5) {
        var band = new THREE.Mesh(
          new THREE.TorusGeometry(sp[3] * 0.85, 0.009, 6, 16),
          coralBellyMat
        );
        band.position.set(sp[0], sp[1], sp[2] - sp[3] * 0.42);
        band.rotation.x = s * 0.28;
        segmentsPivot.add(band);
      }
    }

    // Curled-under fanned bright orange-red tail paddles
    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.20, -0.20);
    tailPivot.rotation.x = 0.85;
    var tailFans = [-0.45, 0, 0.45];
    for (var tf = 0; tf < tailFans.length; tf++) {
      var paddle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), orangeTailMat);
      paddle.scale.set(0.58, 0.16, 1.48);
      paddle.rotation.y = tailFans[tf];
      paddle.position.set(Math.sin(tailFans[tf]) * 0.055, 0, -0.075);
      tailPivot.add(paddle);
    }
    segmentsPivot.add(tailPivot);

    var rostrum = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.12, 8), deepRedMat);
    rostrum.rotation.x = Math.PI * 0.34;
    rostrum.position.set(0, 0.17, 0.36);
    segmentsPivot.add(rostrum);

    addBigCartoonEyes(segmentsPivot, 0.070, 0.19, 0.29, 0.056);

    // Sweeping red feelers
    for (var as = -1; as <= 1; as += 2) {
      var feeler = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(as * 0.04, 0.15, 0.30),
          new THREE.Vector3(as * 0.16, 0.24, 0.44),
          new THREE.Vector3(as * 0.28, 0.32, 0.38)
        ]), 10, 0.011, 6, false),
        orangeTailMat
      );
      segmentsPivot.add(feeler);
    }

    // Feathery swimming legs resting cleanly down to y = 0 (-0.22 local)
    var pleopods = [];
    for (var p = 0; p < 3; p++) {
      var pz = 0.14 - p * 0.11;
      for (var side = -1; side <= 1; side += 2) {
        var legPiv = new THREE.Group();
        legPiv.position.set(side * 0.075, 0.0, pz);
        var leg = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(side * 0.065, -0.11, 0.02),
            new THREE.Vector3(side * 0.035, -0.22, 0.04)
          ]), 8, 0.014, 6, false),
          deepRedMat
        );
        legPiv.add(leg);
        segmentsPivot.add(legPiv);
        pleopods.push({ piv: legPiv, phase: p * 1.1 + side });
      }
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0.22, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        segmentsPivot.rotation.set(0, 0.72, 0);
        tailPivot.rotation.x = 0.85 + Math.sin(time * 5.2) * 0.14;
        for (var l = 0; l < pleopods.length; l++) {
          pleopods[l].piv.rotation.x = Math.sin(time * 7.2 + pleopods[l].phase) * 0.16;
        }

        if (anim === 'idle') {
          body.position.y = 0.22 + Math.sin(time * 3.2) * 0.015;
          segmentsPivot.rotation.z = Math.sin(time * 2.4) * 0.04;
        } else if (anim === 'hop') {
          var jump = Math.abs(Math.sin(animT * Math.PI));
          body.position.y = 0.22 + jump * 0.28;
          body.rotation.x = -jump * 0.26;
          tailPivot.rotation.x = 0.85 + jump * 0.55;
        } else if (anim === 'eat') {
          body.rotation.x = 0.18 + Math.sin(animT * 12) * 0.14;
        } else if (anim === 'happy') {
          var jig = Math.abs(Math.sin(time * 7.0));
          body.position.y = 0.22 + jig * 0.18;
          body.rotation.y = Math.sin(time * 4.4) * 0.22;
        } else if (anim === 'sad') {
          body.position.y = 0.14;
          body.rotation.z = 0.42;
          body.scale.set(0.92, 0.82, 0.92);
        }
      }
    };
  }

  function createShrimpOrKrillModel(isKrill) {
    if (!isKrill) {
      return createPondShrimpModel();
    }
    return createKrillModel();
  }

  function createPondFishModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.60);
    var body = new THREE.Group();
    body.position.y = 0.24;
    root.add(body);

    var swimGroup = new THREE.Group();
    swimGroup.rotation.y = -0.84; // Clear 3/4 side view showing bright orange profile, glossy eye & big sweeping tail
    body.add(swimGroup);

    var orangeBodyMat = toyMat(0xff5500, 0.32);
    var bellyGoldMat = toyMat(0xfff1d6, 0.44);
    var finTransMat = new THREE.MeshStandardMaterial({
      color: 0xff8c1a,
      emissive: 0xea580c,
      emissiveIntensity: 0.10,
      roughness: 0.26,
      metalness: 0,
      transparent: true,
      opacity: 0.88
    });
    var lipMat = toyMat(0xf43f5e, 0.45);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), orangeBodyMat);
    torso.scale.set(0.74, 0.94, 1.40);
    swimGroup.add(torso);

    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), bellyGoldMat);
    belly.position.set(0, -0.075, 0.02);
    belly.scale.set(0.70, 0.62, 1.32);
    swimGroup.add(belly);

    // Swept dorsal top crest fin
    var dorsal = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), finTransMat);
    dorsal.scale.set(0.15, 1.0, 1.40);
    dorsal.position.set(0, 0.23, -0.04);
    dorsal.rotation.x = -0.45;
    dorsal.userData = { baseOpacity: 0.88 };
    swimGroup.add(dorsal);

    // Bifurcated flowing tail fin pivoted to wag strongly
    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.30);
    var tailUpper = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), finTransMat);
    tailUpper.scale.set(0.14, 0.66, 1.62);
    tailUpper.position.set(0, 0.10, -0.15);
    tailUpper.rotation.x = 0.44;
    tailUpper.userData = { baseOpacity: 0.88 };

    var tailLower = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), finTransMat);
    tailLower.scale.set(0.14, 0.60, 1.54);
    tailLower.position.set(0, -0.09, -0.14);
    tailLower.rotation.x = -0.42;
    tailLower.userData = { baseOpacity: 0.88 };
    tailPivot.add(tailUpper, tailLower);
    swimGroup.add(tailPivot);

    // Fluttering side pectoral fins
    var sideFinL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), finTransMat);
    sideFinL.scale.set(1.30, 0.20, 0.74);
    sideFinL.position.set(-0.20, -0.04, 0.06);
    sideFinL.rotation.set(0.15, 0.42, 0.28);
    sideFinL.userData = { baseOpacity: 0.88 };

    var sideFinR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), finTransMat);
    sideFinR.scale.set(1.30, 0.20, 0.74);
    sideFinR.position.set(0.20, -0.04, 0.06);
    sideFinR.rotation.set(0.15, -0.42, -0.28);
    sideFinR.userData = { baseOpacity: 0.88 };
    swimGroup.add(sideFinL, sideFinR);

    // Big glossy cartoon eyes on both cheeks + cute cheerful lips
    addBigCartoonEyes(swimGroup, 0.125, 0.055, 0.19, 0.064);

    var mouth = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.014, 8, 14), lipMat);
    mouth.position.set(0, -0.03, 0.33);
    swimGroup.add(mouth);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0.24, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        swimGroup.rotation.y = -0.84 + Math.sin(time * 2.8) * 0.08;

        var wagSpeed = anim === 'eat' ? 18.0 : (anim === 'happy' ? 14.0 : 8.5);
        var wagAmp = anim === 'sad' ? 0.10 : (anim === 'eat' ? 0.65 : 0.52);
        tailPivot.rotation.y = Math.sin(time * wagSpeed) * wagAmp;
        sideFinL.rotation.z = 0.28 + Math.sin(time * 9.0) * 0.24;
        sideFinR.rotation.z = -0.28 - Math.sin(time * 9.0) * 0.24;

        if (anim === 'idle') {
          body.position.y = 0.24 + Math.sin(time * 2.8) * 0.035;
        } else if (anim === 'hop') {
          var arc = Math.abs(Math.sin(animT * Math.PI));
          body.position.y = 0.24 + arc * 0.28;
          body.rotation.x = -Math.cos(animT * Math.PI) * 0.24;
        } else if (anim === 'eat') {
          body.position.z = Math.max(0, Math.sin(animT * 10)) * 0.16;
        } else if (anim === 'happy') {
          var jig = Math.abs(Math.sin(time * 6.4));
          body.position.y = 0.24 + jig * 0.20;
          swimGroup.rotation.y = -0.84 + Math.sin(time * 4.5) * 0.24;
        } else if (anim === 'sad') {
          body.position.y = 0.16;
          body.rotation.z = 0.68;
          tailPivot.rotation.y = 0.08;
        }
      }
    };
  }

  function createOceanSmallFishModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.56);
    var body = new THREE.Group();
    body.position.y = 0.24;
    root.add(body);

    var swimGroup = new THREE.Group();
    swimGroup.rotation.y = -0.82; // 3/4 view showing shiny blue scale sheen, sunny stripes & sweeping forked tail
    body.add(swimGroup);

    var azureShinyMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.16,
      metalness: 0.14,
      flatShading: false,
      transparent: true,
      opacity: 1
    });
    var stripeGoldMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      roughness: 0.22,
      metalness: 0.08,
      transparent: true,
      opacity: 1
    });
    var stripeWhiteMat = toyMat(0xf8fafc, 0.24);
    var finGoldMat = toyMat(0xfacc15, 0.28);
    var cheekSmileMat = toyMat(0xf43f5e, 0.42);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), azureShinyMat);
    torso.scale.set(0.68, 0.88, 1.48);
    swimGroup.add(torso);

    // Flush shiny yellow & crisp white vertical tropical stripes hugging smoothly along torso
    var stripeDefs = [
      { z: 0.06, rScale: 0.96, mat: stripeGoldMat },
      { z: -0.05, rScale: 0.94, mat: stripeWhiteMat },
      { z: -0.16, rScale: 0.82, mat: stripeGoldMat }
    ];
    for (var sd = 0; sd < stripeDefs.length; sd++) {
      var st = stripeDefs[sd];
      var sRing = new THREE.Mesh(new THREE.TorusGeometry(0.174 * st.rScale, 0.014, 8, 20), st.mat);
      sRing.scale.set(0.84, 1.08, 1.0);
      sRing.position.z = st.z;
      swimGroup.add(sRing);
    }

    var dorsal = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), finGoldMat);
    dorsal.scale.set(0.15, 0.95, 1.35);
    dorsal.position.set(0, 0.21, -0.04);
    dorsal.rotation.x = -0.42;
    swimGroup.add(dorsal);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.31);
    var tailUp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), finGoldMat);
    tailUp.scale.set(0.14, 0.56, 1.45);
    tailUp.position.set(0, 0.08, -0.13);
    tailUp.rotation.x = 0.42;
    var tailDn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), finGoldMat);
    tailDn.scale.set(0.14, 0.52, 1.40);
    tailDn.position.set(0, -0.075, -0.12);
    tailDn.rotation.x = -0.40;
    tailPivot.add(tailUp, tailDn);
    swimGroup.add(tailPivot);

    var pecL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), finGoldMat);
    pecL.scale.set(1.22, 0.18, 0.72);
    pecL.position.set(-0.17, -0.03, 0.06);
    pecL.rotation.set(0.14, 0.42, 0.28);
    var pecR = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), finGoldMat);
    pecR.scale.set(1.22, 0.18, 0.72);
    pecR.position.set(0.17, -0.03, 0.06);
    pecR.rotation.set(0.14, -0.42, -0.28);
    swimGroup.add(pecL, pecR);

    addBigCartoonEyes(swimGroup, 0.11, 0.055, 0.20, 0.058);

    var mouth = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.012, 8, 12), cheekSmileMat);
    mouth.position.set(0, -0.025, 0.32);
    swimGroup.add(mouth);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0.24, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        swimGroup.rotation.y = -0.82 + Math.sin(time * 3.0) * 0.08;

        var wagSpeed = anim === 'eat' ? 18.0 : (anim === 'happy' ? 14.0 : 8.5);
        var wagAmp = anim === 'sad' ? 0.10 : (anim === 'eat' ? 0.62 : 0.48);
        tailPivot.rotation.y = Math.sin(time * wagSpeed) * wagAmp;
        pecL.rotation.z = 0.28 + Math.sin(time * 9.0) * 0.22;
        pecR.rotation.z = -0.28 - Math.sin(time * 9.0) * 0.22;

        if (anim === 'idle') {
          body.position.y = 0.24 + Math.sin(time * 3.0) * 0.035;
        } else if (anim === 'hop') {
          var arc = Math.abs(Math.sin(animT * Math.PI));
          body.position.y = 0.24 + arc * 0.28;
          body.rotation.x = -Math.cos(animT * Math.PI) * 0.26;
        } else if (anim === 'eat') {
          body.position.z = Math.max(0, Math.sin(animT * 10)) * 0.16;
        } else if (anim === 'happy') {
          var jig = Math.abs(Math.sin(time * 6.4));
          body.position.y = 0.24 + jig * 0.20;
          swimGroup.rotation.y = -0.82 + Math.sin(time * 4.5) * 0.24;
        } else if (anim === 'sad') {
          body.position.y = 0.16;
          body.rotation.z = 0.68;
          tailPivot.rotation.y = 0.08;
        }
      }
    };
  }

  function createFishModel(isOceanSmall) {
    if (!isOceanSmall) {
      return createPondFishModel();
    }
    return createOceanSmallFishModel();
  }

  function createHeronModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    root.add(body);

    var posePivot = new THREE.Group();
    posePivot.rotation.y = -0.78; // Graceful 3/4 side stance showing S-neck, long yellow beak & crest plume cleanly!
    body.add(posePivot);

    var whiteMat = toyMat(0xf8fafc, 0.60);
    var slateMat = toyMat(0x64748b, 0.66);
    var darkPlumeMat = toyMat(0x1e293b, 0.62);
    var beakYellowMat = toyMat(0xf59e0b, 0.42);
    var legGoldMat = toyMat(0xeab308, 0.52);

    // Tall stilt legs with knee joints & spread wading toes touching y = 0 cleanly
    var legsGroup = new THREE.Group();
    posePivot.add(legsGroup);
    for (var s = -1; s <= 1; s += 2) {
      var lx = s * 0.085;
      var thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.020, 0.28, 8), legGoldMat);
      thigh.position.set(lx, 0.41, -0.02);
      thigh.rotation.x = 0.12;
      legsGroup.add(thigh);

      var knee = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), legGoldMat);
      knee.position.set(lx, 0.27, -0.035);
      legsGroup.add(knee);

      var shin = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.016, 0.27, 8), legGoldMat);
      shin.position.set(lx, 0.14, 0.0);
      shin.rotation.x = -0.14;
      legsGroup.add(shin);

      var footAngles = [-0.45, 0, 0.45];
      for (var t = 0; t < footAngles.length; t++) {
        var toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.08, 4, 6), legGoldMat);
        toe.rotation.set(Math.PI * 0.5, 0, footAngles[t]);
        toe.position.set(lx + Math.sin(footAngles[t]) * 0.03, 0.012, 0.065);
        legsGroup.add(toe);
      }
    }

    // Rounded snowy-white body with layered blue-grey wings & crisp tail feathers
    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.57, 0);
    posePivot.add(torsoPivot);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), whiteMat);
    torso.scale.set(0.84, 0.90, 1.38);
    torso.rotation.x = -0.22;
    torsoPivot.add(torso);

    var wingL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), slateMat);
    wingL.position.set(-0.145, 0.04, -0.04);
    wingL.scale.set(0.38, 0.72, 1.38);
    wingL.rotation.set(-0.20, 0, 0.08);

    var wingR = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), slateMat);
    wingR.position.set(0.145, 0.04, -0.04);
    wingR.scale.set(0.38, 0.72, 1.38);
    wingR.rotation.set(-0.20, 0, -0.08);
    torsoPivot.add(wingL, wingR);

    // Graceful smooth TubeGeometry S-neck curving effortlessly into the head
    var neckPivot = new THREE.Group();
    neckPivot.position.set(0, 0.10, 0.16);
    torsoPivot.add(neckPivot);

    var sNeckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, -0.02),
      new THREE.Vector3(0, 0.12, -0.06),
      new THREE.Vector3(0, 0.28, -0.01),
      new THREE.Vector3(0, 0.43, 0.06)
    ]);
    var sNeckGeo = new THREE.TubeGeometry(sNeckCurve, 16, 0.048, 10, false);
    var neckMesh = new THREE.Mesh(sNeckGeo, whiteMat);
    neckPivot.add(neckMesh);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.45, 0.075);
    neckPivot.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), whiteMat);
    head.scale.set(0.92, 0.88, 1.24);
    headPivot.add(head);

    // Sleek sweeping dark slate crest plumes
    for (var cp = -1; cp <= 1; cp += 2) {
      var crest = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.24, 7), darkPlumeMat);
      crest.position.set(cp * 0.025, 0.065, -0.13);
      crest.rotation.x = -1.34;
      crest.rotation.z = cp * -0.10;
      headPivot.add(crest);
    }

    // Long pointed bright golden-yellow wading beak
    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.36, 10), beakYellowMat);
    beak.rotation.x = Math.PI * 0.54;
    beak.position.set(0, -0.015, 0.26);
    headPivot.add(beak);

    addBigCartoonEyes(headPivot, 0.074, 0.022, 0.055, 0.042);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        neckPivot.rotation.set(0, 0, 0);
        torsoPivot.position.y = 0.57;
        torsoPivot.rotation.set(0, 0, 0);
        wingL.rotation.set(-0.20, 0, 0.08);
        wingR.rotation.set(-0.20, 0, -0.08);

        if (anim === 'idle') {
          neckPivot.rotation.x = Math.sin(time * 2.1) * 0.07;
          torsoPivot.position.y = 0.57 + Math.sin(time * 2.1) * 0.015;
        } else if (anim === 'hop') {
          var hop = Math.abs(Math.sin(animT * Math.PI));
          body.position.y = hop * 0.26;
          wingL.rotation.z = 0.12 + hop * 0.72;
          wingR.rotation.z = -0.12 - hop * 0.72;
        } else if (anim === 'eat') {
          var stab = Math.max(0, Math.sin(animT * 9.0));
          neckPivot.rotation.x = stab * 0.74;
          torsoPivot.rotation.x = stab * 0.20;
        } else if (anim === 'happy') {
          var bounce = Math.abs(Math.sin(time * 6.0));
          body.position.y = bounce * 0.18;
          wingL.rotation.z = 0.16 + Math.sin(time * 12) * 0.45;
          wingR.rotation.z = -0.16 - Math.sin(time * 12) * 0.45;
          neckPivot.rotation.x = Math.sin(time * 5.0) * 0.10;
        } else if (anim === 'sad') {
          neckPivot.rotation.x = 0.62;
          body.scale.set(1.04, 0.80, 1.04);
        }
      }
    };
  }

  /* ================= FOREST BIOME (DETAILED CARTOON TOY DIORAMA) ================= */

  function createLeavesModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    root.add(body);

    // Rich moss cushion + branching gnarled woodland twig anchored firmly at y = 0
    var barkMat = toyMat(0x6e4323, 0.78);
    var mossMat = toyMat(0x2d7a36, 0.74);

    var mossBase = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), mossMat);
    mossBase.scale.set(1.22, 0.30, 1.12);
    mossBase.position.y = 0.04;
    body.add(mossBase);

    var mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.02, 0.0),
      new THREE.Vector3(-0.04, 0.24, 0.02),
      new THREE.Vector3(0.05, 0.48, -0.02),
      new THREE.Vector3(0.02, 0.64, 0.0)
    ]);
    var mainStem = new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 12, 0.044, 8, false), barkMat);
    body.add(mainStem);

    var twigL = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.02, 0.26, 0.01),
        new THREE.Vector3(-0.16, 0.36, 0.08),
        new THREE.Vector3(-0.24, 0.44, 0.12)
      ]), 8, 0.025, 6, false),
      barkMat
    );
    var twigR = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.03, 0.36, -0.01),
        new THREE.Vector3(0.18, 0.46, -0.06),
        new THREE.Vector3(0.25, 0.52, -0.09)
      ]), 8, 0.024, 6, false),
      barkMat
    );
    body.add(twigL, twigR);

    // Sculpted glossy woodland leaves + central veins sprouting from twigs
    var leafMats = [
      toyMat(0x16a34a, 0.46),
      toyMat(0x22c55e, 0.44),
      toyMat(0x4ade80, 0.46),
      toyMat(0x84cc16, 0.48)
    ];
    for (var lm = 0; lm < leafMats.length; lm++) leafMats[lm].side = THREE.DoubleSide;
    var veinMat = toyMat(0xa3e635, 0.52);

    var leafSpecs = [
      { x: 0.02, y: 0.62, z: 0.02, rx: 0.28, ry: 0.2, rz: 0.08, s: 1.06 },
      { x: -0.22, y: 0.44, z: 0.12, rx: 0.65, ry: -0.65, rz: 0.72, s: 0.98 },
      { x: 0.24, y: 0.50, z: -0.08, rx: -0.52, ry: 0.72, rz: -0.68, s: 0.98 },
      { x: -0.14, y: 0.54, z: -0.12, rx: -0.58, ry: 0.45, rz: 0.48, s: 0.94 },
      { x: 0.16, y: 0.38, z: 0.15, rx: 0.70, ry: -0.35, rz: -0.58, s: 0.96 },
      { x: -0.12, y: 0.26, z: -0.14, rx: -0.72, ry: 0.90, rz: 0.54, s: 0.90 },
      { x: 0.11, y: 0.25, z: -0.11, rx: -0.68, ry: -0.85, rz: -0.52, s: 0.88 },
      { x: -0.06, y: 0.40, z: 0.17, rx: 0.78, ry: 0.15, rz: 0.20, s: 0.92 },
      { x: 0.08, y: 0.56, z: 0.13, rx: 0.52, ry: -0.45, rz: -0.34, s: 0.94 }
    ];
    var leafPivots = [];
    for (var i = 0; i < leafSpecs.length; i++) {
      var sp = leafSpecs[i];
      var piv = new THREE.Group();
      piv.position.set(sp.x, sp.y, sp.z);
      var leafBlade = new THREE.Mesh(
        new THREE.ConeGeometry(0.105 * sp.s, 0.26 * sp.s, 10),
        leafMats[i % leafMats.length]
      );
      leafBlade.scale.set(1.0, 1.0, 0.16);
      leafBlade.position.y = 0.12 * sp.s;

      var leafBase = new THREE.Mesh(
        new THREE.SphereGeometry(0.105 * sp.s, 10, 8),
        leafMats[i % leafMats.length]
      );
      leafBase.scale.set(1.0, 0.65, 0.16);
      leafBase.position.y = 0.04 * sp.s;

      var midVein = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.17 * sp.s, 4, 6), veinMat);
      midVein.position.set(0, 0.10 * sp.s, 0.014);
      piv.add(leafBase, leafBlade, midVein);

      piv.userData = { rx: sp.rx, ry: sp.ry, rz: sp.rz, phase: i * 0.85 };
      piv.rotation.set(sp.rx, sp.ry, sp.rz);
      body.add(piv);
      leafPivots.push(piv);
    }

    // Two glossy red woodland berries tucked neatly on stem forks
    var berryMat = toyMat(0xef4444, 0.30);
    var b1 = new THREE.Mesh(new THREE.SphereGeometry(0.040, 10, 8), berryMat);
    b1.position.set(0.06, 0.38, 0.055);
    var b2 = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), berryMat);
    b2.position.set(-0.06, 0.28, 0.055);
    body.add(b1, b2);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);

        for (var i = 0; i < leafPivots.length; i++) {
          var lp = leafPivots[i];
          var flutter = Math.sin(time * 2.6 + lp.userData.phase) * 0.11;
          lp.rotation.x = lp.userData.rx + (anim === 'sad' ? 0.48 : flutter);
          lp.rotation.z = lp.userData.rz + flutter * 0.55;
        }

        if (anim === 'hop') {
          var spring = Math.max(0, Math.sin(animT * Math.PI));
          body.position.y = 0;
          body.scale.set(1 - spring * 0.08, 1 + spring * 0.22, 1 - spring * 0.08);
        } else if (anim === 'eat') {
          var p = 1.08 + Math.sin(animT * 6) * 0.06;
          body.scale.set(p, p + 0.04, p);
        } else if (anim === 'happy') {
          var bounce = Math.abs(Math.sin(time * 6.0));
          body.position.y = 0;
          body.scale.set(1 + bounce * 0.08, 1 + (1 - bounce) * 0.09, 1 + bounce * 0.08);
          body.rotation.y = Math.sin(time * 3.0) * 0.22;
        } else if (anim === 'sad') {
          body.scale.set(1.06, 0.68, 1.06);
        }
      }
    };
  }

  function createCaterpillarModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    root.add(body);

    // 3/4 side stance so player sees cute chubby striped segments AND happy face clearly
    var posePivot = new THREE.Group();
    posePivot.rotation.y = 0.52;
    body.add(posePivot);

    var limeBright = toyMat(0x84cc16, 0.54);
    var emeraldRich = toyMat(0x16a34a, 0.56);
    var stripeGold = toyMat(0xfde047, 0.50);
    var stripeDark = toyMat(0x14532d, 0.58);
    var headWarm = toyMat(0x65d42a, 0.50);
    var cheekPink = toyMat(0xfb7185, 0.58);
    var feetMat = toyMat(0x15803d, 0.62);
    var antMat = toyMat(0xf59e0b, 0.48);

    // 6 chubby plump spherical segments with crisp sunny-yellow & deep-forest stripe bands
    var segSpecs = [
      { bx: 0.00, by: 0.175, bz: 0.29, r: 0.165, isHead: true },
      { bx: -0.025, by: 0.145, bz: 0.14, r: 0.155, mat: limeBright, band: stripeGold },
      { bx: -0.035, by: 0.142, bz: 0.00, r: 0.152, mat: emeraldRich, band: stripeGold },
      { bx: -0.02, by: 0.138, bz: -0.14, r: 0.145, mat: limeBright, band: stripeDark },
      { bx: 0.015, by: 0.132, bz: -0.27, r: 0.132, mat: emeraldRich, band: stripeGold },
      { bx: 0.045, by: 0.118, bz: -0.38, r: 0.110, mat: limeBright, band: null }
    ];
    var segs = [];
    for (var i = 0; i < segSpecs.length; i++) {
      var sp = segSpecs[i];
      var segGroup = new THREE.Group();
      segGroup.position.set(sp.bx, sp.by, sp.bz);

      var ball = new THREE.Mesh(
        new THREE.SphereGeometry(sp.r, 16, 12),
        sp.isHead ? headWarm : sp.mat
      );
      ball.scale.set(1.06, 0.96, 1.0);
      segGroup.add(ball);

      if (sp.band) {
        var stripeRing = new THREE.Mesh(
          new THREE.TorusGeometry(sp.r * 0.96, sp.r * 0.18, 10, 20),
          sp.band
        );
        stripeRing.scale.set(1.06, 0.96, 1.0);
        segGroup.add(stripeRing);
      }

      if (!sp.isHead) {
        // Stubby pair of caterpillar prolegs touching y = 0 cleanly
        for (var ps = -1; ps <= 1; ps += 2) {
          var foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.06, 4, 6), feetMat);
          foot.position.set(ps * (sp.r * 0.56), -sp.by + 0.034, 0.0);
          segGroup.add(foot);
        }
      }

      segGroup.userData = { bx: sp.bx, by: sp.by, bz: sp.bz, idx: i };
      posePivot.add(segGroup);
      segs.push(segGroup);
    }

    // Head details: big glossy cartoon eyes, rosy cheeks, cheerful smile, and dual antennae
    var headGrp = segs[0];
    addBigCartoonEyes(headGrp, 0.072, 0.042, 0.125, 0.056);

    for (var cs = -1; cs <= 1; cs += 2) {
      var cheek = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), cheekPink);
      cheek.scale.set(1.1, 0.85, 0.55);
      cheek.position.set(cs * 0.105, -0.025, 0.125);
      headGrp.add(cheek);
    }

    var catSmile = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.048, -0.032, 0.155),
        new THREE.Vector3(0.0, -0.052, 0.165),
        new THREE.Vector3(0.048, -0.032, 0.155)
      ]), 10, 0.013, 6, false),
      cheekPink
    );
    headGrp.add(catSmile);

    var antL = new THREE.Group();
    antL.position.set(-0.055, 0.125, 0.06);
    var antStickL = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.12, 6), antMat);
    antStickL.position.y = 0.055;
    antStickL.rotation.z = 0.35;
    var antTipL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), stripeGold);
    antTipL.position.set(-0.04, 0.11, 0);
    antL.add(antStickL, antTipL);

    var antR = new THREE.Group();
    antR.position.set(0.055, 0.125, 0.06);
    var antStickR = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.12, 6), antMat);
    antStickR.position.y = 0.055;
    antStickR.rotation.z = -0.35;
    var antTipR = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), stripeGold);
    antTipR.position.set(0.04, 0.11, 0);
    antR.add(antStickR, antTipR);
    headGrp.add(antL, antR);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        posePivot.rotation.set(0, 0.52, 0);
        headGrp.rotation.set(0, 0, 0);
        antL.rotation.x = Math.sin(time * 5.0) * 0.16;
        antR.rotation.x = -Math.sin(time * 5.0) * 0.16;

        for (var i = 0; i < segs.length; i++) {
          var sg = segs[i];
          var ripple = Math.sin(time * 4.2 - sg.userData.idx * 0.85);
          var lift = anim === 'sad' ? 0 : Math.max(0, ripple) * 0.038;
          sg.position.set(sg.userData.bx, sg.userData.by + lift, sg.userData.bz);
        }

        if (anim === 'hop') {
          var jump = Math.abs(Math.sin(animT * Math.PI));
          body.position.y = jump * 0.25;
          body.scale.set(1 - jump * 0.08, 1 + jump * 0.14, 1 - jump * 0.08);
        } else if (anim === 'eat') {
          headGrp.rotation.x = Math.sin(animT * 14) * 0.24;
        } else if (anim === 'happy') {
          var jig = Math.abs(Math.sin(time * 6.5));
          body.position.y = jig * 0.18;
          posePivot.rotation.y = 0.52 + Math.sin(time * 4.2) * 0.24;
        } else if (anim === 'sad') {
          body.scale.set(1.06, 0.72, 1.06);
        }
      }
    };
  }

  function createSmallBirdModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.50);
    var body = new THREE.Group();
    root.add(body);

    // Chubby round red-breasted songbird facing 3/4 view so crimson chest, wings, tail & glossy eyes pop!
    var posePivot = new THREE.Group();
    posePivot.rotation.y = -0.34;
    body.add(posePivot);

    var brownWarm = toyMat(0x854d27, 0.62);
    var wingDark = toyMat(0x5c3317, 0.66);
    var chestRed = toyMat(0xdc2626, 0.54);
    var creamUnder = toyMat(0xfff1d6, 0.68);
    var beakGold = toyMat(0xf59e0b, 0.44);
    var whiteRing = toyMat(0xf8fafc, 0.60);

    // Thin grounded bird legs & 3-toed feet resting cleanly at y = 0
    for (var s = -1; s <= 1; s += 2) {
      var lx = s * 0.072;
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.014, 0.16, 7), beakGold);
      leg.position.set(lx, 0.08, 0.01);
      posePivot.add(leg);
      var toeAngles = [-0.42, 0, 0.42];
      for (var t = 0; t < toeAngles.length; t++) {
        var toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.010, 0.055, 4, 6), beakGold);
        toe.rotation.set(Math.PI * 0.5, 0, toeAngles[t]);
        toe.position.set(lx + Math.sin(toeAngles[t]) * 0.022, 0.01, 0.045);
        posePivot.add(toe);
      }
    }

    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.30, 0);
    posePivot.add(torsoPivot);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), brownWarm);
    torso.scale.set(0.96, 0.94, 1.08);
    torsoPivot.add(torso);

    // Plump robin-red puffed chest patch + soft cream belly below
    var redChest = new THREE.Mesh(new THREE.SphereGeometry(0.172, 16, 12), chestRed);
    redChest.scale.set(0.92, 0.96, 0.72);
    redChest.position.set(0, 0.015, 0.125);
    torsoPivot.add(redChest);

    var bellyCream = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), creamUnder);
    bellyCream.scale.set(0.88, 0.65, 0.72);
    bellyCream.position.set(0, -0.105, 0.07);
    torsoPivot.add(bellyCream);

    // Cute rounded side wings that flap on hop & happy
    var wingL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), wingDark);
    wingL.scale.set(0.32, 0.74, 1.15);
    wingL.position.set(-0.195, 0.01, -0.02);
    wingL.rotation.set(-0.18, -0.10, 0.14);

    var wingR = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), wingDark);
    wingR.scale.set(0.32, 0.74, 1.15);
    wingR.position.set(0.195, 0.01, -0.02);
    wingR.rotation.set(-0.18, 0.10, -0.14);
    torsoPivot.add(wingL, wingR);

    // Upward perky songbird tail feather
    var tailFeather = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), wingDark);
    tailFeather.scale.set(0.62, 0.18, 1.45);
    tailFeather.position.set(0, 0.08, -0.25);
    tailFeather.rotation.x = 0.52;
    torsoPivot.add(tailFeather);

    // Plump round head nestled cleanly onto upper torso + big glossy eyes + cheerful beak
    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.23, 0.07);
    torsoPivot.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.156, 16, 12), brownWarm);
    head.scale.set(0.98, 0.94, 1.02);
    headPivot.add(head);

    for (var er = -1; er <= 1; er += 2) {
      var ringOrb = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), whiteRing);
      ringOrb.scale.set(0.95, 0.95, 0.6);
      ringOrb.position.set(er * 0.088, 0.018, 0.102);
      headPivot.add(ringOrb);
    }
    addBigCartoonEyes(headPivot, 0.088, 0.020, 0.116, 0.048);

    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.135, 8), beakGold);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, -0.018, 0.195);
    headPivot.add(beak);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        posePivot.rotation.set(0, -0.34, 0);
        torsoPivot.position.y = 0.30;
        torsoPivot.rotation.set(0, 0, 0);
        headPivot.rotation.set(0, 0, 0);
        wingL.rotation.set(-0.18, -0.10, 0.14);
        wingR.rotation.set(-0.18, 0.10, -0.14);

        if (anim === 'idle') {
          posePivot.rotation.y = -0.34 + Math.sin(time * 2.5) * 0.20;
          torsoPivot.position.y = 0.30 + Math.abs(Math.sin(time * 4.2)) * 0.022;
          headPivot.rotation.z = Math.sin(time * 3.1) * 0.08;
        } else if (anim === 'hop') {
          var jump = Math.abs(Math.sin(animT * Math.PI));
          body.position.y = jump * 0.28;
          wingL.rotation.z = 0.24 + jump * 0.65;
          wingR.rotation.z = -0.24 - jump * 0.65;
        } else if (anim === 'eat') {
          torsoPivot.rotation.x = Math.abs(Math.sin(animT * 12)) * 0.48;
        } else if (anim === 'happy') {
          var bounce = Math.abs(Math.sin(time * 6.8));
          body.position.y = bounce * 0.20;
          wingL.rotation.z = 0.24 + Math.sin(time * 14) * 0.50;
          wingR.rotation.z = -0.24 - Math.sin(time * 14) * 0.50;
        } else if (anim === 'sad') {
          torsoPivot.position.y = 0.24;
          body.scale.set(1.08, 0.78, 1.08);
          headPivot.rotation.x = 0.35;
        }
      }
    };
  }

  function createHawkModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    root.add(body);

    // Wide commanding brown raptor facing ~3/4 front with broad spread wings & hooked golden beak
    var posePivot = new THREE.Group();
    posePivot.rotation.y = -0.18;
    body.add(posePivot);

    var hawkBrown = toyMat(0x6b3e1e, 0.58);
    var wingDeepBrown = toyMat(0x4f2c14, 0.64);
    var wingTrim = toyMat(0x8c5630, 0.60);
    var chestCream = toyMat(0xf5e6cc, 0.66);
    var barBrown = toyMat(0x7c4a26, 0.64);
    var talonGold = toyMat(0xeab308, 0.46);
    var beakGold = toyMat(0xf59e0b, 0.38);
    var browDark = toyMat(0x3a1f0d, 0.65);

    // Grounded raptor legs & talons gripping firmly at y = 0
    for (var ls = -1; ls <= 1; ls += 2) {
      var lx = ls * 0.095;
      var thighFeather = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), hawkBrown);
      thighFeather.scale.set(0.85, 1.35, 0.90);
      thighFeather.position.set(lx, 0.21, 0.01);
      posePivot.add(thighFeather);

      var tarsus = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.019, 0.16, 8), talonGold);
      tarsus.position.set(lx, 0.09, 0.02);
      posePivot.add(tarsus);

      var talonAngles = [-0.46, 0, 0.46];
      for (var t = 0; t < talonAngles.length; t++) {
        var toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.065, 4, 6), talonGold);
        toe.rotation.set(Math.PI * 0.5, 0, talonAngles[t]);
        toe.position.set(lx + Math.sin(talonAngles[t]) * 0.03, 0.014, 0.062);
        posePivot.add(toe);
      }
    }

    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.44, 0);
    posePivot.add(torsoPivot);

    // Bold broad raptor torso & creamy feather shield chest (smooth, flush fit)
    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 14), hawkBrown);
    torso.scale.set(0.90, 1.24, 0.96);
    torso.rotation.x = 0.18;
    torsoPivot.add(torso);

    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), chestCream);
    chest.position.set(0, -0.01, 0.105);
    chest.scale.set(0.84, 1.18, 0.66);
    torsoPivot.add(chest);

    // Subtle thin speckled chevron feather arcs tucked smoothly across chest cream
    for (var ch = 0; ch < 3; ch++) {
      var bar = new THREE.Mesh(new THREE.TorusGeometry(0.092 - ch * 0.012, 0.008, 6, 14, Math.PI * 0.58), barBrown);
      bar.rotation.set(Math.PI * 0.54, 0, Math.PI * 0.21);
      bar.position.set(0, 0.045 - ch * 0.055, 0.172 - ch * 0.012);
      torsoPivot.add(bar);
    }

    // Fanned tail feathers flared crisply behind
    var tailGroup = new THREE.Group();
    tailGroup.position.set(0, -0.18, -0.15);
    tailGroup.rotation.x = -0.68;
    for (var tf = -2; tf <= 2; tf++) {
      var tfMesh = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), wingDeepBrown);
      tfMesh.scale.set(0.65, 0.16, 2.2);
      tfMesh.rotation.y = tf * -0.15;
      tfMesh.position.set(tf * 0.042, 0, -0.12);
      tailGroup.add(tfMesh);
    }
    torsoPivot.add(tailGroup);

    // Broad multi-tiered SPREAD WINGS (sculpted smooth feathers, clearly visible wide wingspan)
    var wings = [];
    for (var ws = -1; ws <= 1; ws += 2) {
      var wingPivot = new THREE.Group();
      wingPivot.position.set(ws * 0.17, 0.13, -0.02);

      var wingBase = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), wingDeepBrown);
      wingBase.scale.set(1.45, 0.22, 0.68);
      wingBase.position.set(ws * 0.22, 0.0, -0.04);
      wingBase.rotation.y = -ws * 0.26;
      wingPivot.add(wingBase);

      var wingMid = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), wingTrim);
      wingMid.scale.set(1.38, 0.18, 0.56);
      wingMid.position.set(ws * 0.36, -0.02, -0.08);
      wingMid.rotation.y = -ws * 0.34;
      wingPivot.add(wingMid);

      // Fanned primary flight feather tips at outer edge
      for (var pf = 0; pf < 3; pf++) {
        var feather = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), wingDeepBrown);
        feather.scale.set(1.65, 0.14, 0.36);
        feather.position.set(ws * (0.48 + pf * 0.04), -0.02, -0.11 - pf * 0.04);
        feather.rotation.y = -ws * (0.25 + pf * 0.14);
        wingPivot.add(feather);
      }

      wingPivot.userData = { baseRz: ws * 0.42 };
      wingPivot.rotation.z = wingPivot.userData.baseRz;
      torsoPivot.add(wingPivot);
      wings.push({ piv: wingPivot, side: ws, baseRz: wingPivot.userData.baseRz });
    }

    // Proud raptor head + intense golden eyes + fierce raptor brows + iconic curved HOOKED raptor beak
    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.29, 0.08);
    torsoPivot.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.148, 16, 12), hawkBrown);
    head.scale.set(0.96, 0.94, 1.08);
    headPivot.add(head);

    var goldenSclera = glossToyEyeMat(0xfde047);
    var hawkPupil = glossToyEyeMat(0x0f172a);
    var hawkGleam = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
    for (var es = -1; es <= 1; es += 2) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), goldenSclera);
      eye.position.set(es * 0.088, 0.028, 0.105);
      var pup = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), hawkPupil);
      pup.position.set(0, 0, 0.026);
      var glm = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), hawkGleam);
      glm.position.set(0.011, 0.012, 0.026);
      pup.add(glm);
      eye.add(pup);
      headPivot.add(eye);

      // Slant inner ends DOWN toward beak for fierce determined raptor brows
      var brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.075, 4, 6), browDark);
      brow.position.set(es * 0.082, 0.076, 0.115);
      brow.rotation.z = Math.PI * 0.5 + es * 0.36;
      headPivot.add(brow);
    }

    // Two-part smooth curved hooked raptor beak (cere + sharp downward-hooked tip)
    var beakCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.022, 0.125),
      new THREE.Vector3(0, 0.012, 0.215),
      new THREE.Vector3(0, -0.024, 0.258),
      new THREE.Vector3(0, -0.068, 0.244)
    ]);
    var beakHook = new THREE.Mesh(new THREE.TubeGeometry(beakCurve, 12, 0.032, 8, false), beakGold);
    headPivot.add(beakHook);
    var beakTip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.072, 8), beakGold);
    beakTip.position.set(0, -0.085, 0.238);
    beakTip.rotation.x = Math.PI + 0.35;
    headPivot.add(beakTip);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        posePivot.rotation.set(0, -0.18, 0);
        torsoPivot.position.y = 0.44;
        torsoPivot.rotation.set(0, 0, 0);
        headPivot.rotation.set(0, 0, 0);

        for (var i = 0; i < wings.length; i++) {
          var w = wings[i];
          if (anim === 'hop' || anim === 'eat') {
            w.piv.rotation.z = w.baseRz + w.side * (Math.sin((animT || time) * 15) * 0.42);
          } else if (anim === 'happy') {
            w.piv.rotation.z = w.baseRz + w.side * (Math.sin(time * 12) * 0.36);
          } else if (anim === 'sad') {
            w.piv.rotation.z = w.side * -0.42;
          } else {
            w.piv.rotation.z = w.baseRz + w.side * (Math.sin(time * 2.2) * 0.07);
          }
        }

        if (anim === 'hop') {
          var hop = Math.abs(Math.sin(animT * Math.PI));
          body.position.y = hop * 0.28;
        } else if (anim === 'eat') {
          torsoPivot.rotation.x = Math.sin(animT * 9.5) * 0.34;
        } else if (anim === 'happy') {
          var bounce = Math.abs(Math.sin(time * 5.8));
          body.position.y = bounce * 0.18;
          headPivot.rotation.y = Math.sin(time * 4.0) * 0.18;
        } else if (anim === 'sad') {
          torsoPivot.position.y = 0.34;
          body.scale.set(1.04, 0.80, 1.04);
          headPivot.rotation.x = 0.42;
        }
      }
    };
  }

  /* ================= OCEAN BIOME (DETAILED CARTOON TOY DIORAMA) ================= */

  function createPlanktonModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    root.add(body);

    // Rich deep-teal halo base disk so glowing bioluminescent plankton orbs contrast crisply on any shell
    var glowPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.36, 0.035, 18),
      new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        emissive: 0x0d9488,
        emissiveIntensity: 0.55,
        roughness: 0.32,
        transparent: true,
        opacity: 0.72
      })
    );
    glowPad.position.y = 0.025;
    glowPad.userData = { baseOpacity: 0.72 };
    body.add(glowPad);

    var outerJellyMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x10b981,
      emissiveIntensity: 0.40,
      roughness: 0.16,
      metalness: 0.04,
      transparent: true,
      opacity: 0.38,
      depthWrite: false
    });
    var coreCols = [0x16a34a, 0x10b981, 0x06b6d4, 0x65a30d];

    var orbSpecs = [
      { x: 0.0, y: 0.26, z: 0.0, r: 0.16, col: 0, lead: true },
      { x: -0.19, y: 0.19, z: 0.10, r: 0.105, col: 1 },
      { x: 0.20, y: 0.22, z: 0.08, r: 0.115, col: 2 },
      { x: -0.12, y: 0.38, z: -0.09, r: 0.095, col: 3 },
      { x: 0.14, y: 0.39, z: -0.10, r: 0.100, col: 0 },
      { x: 0.02, y: 0.15, z: -0.16, r: 0.095, col: 2 },
      { x: -0.03, y: 0.44, z: 0.08, r: 0.085, col: 1 }
    ];
    var motes = [];
    for (var i = 0; i < orbSpecs.length; i++) {
      var sp = orbSpecs[i];
      var og = new THREE.Group();
      og.position.set(sp.x, sp.y, sp.z);

      var inner = new THREE.Mesh(
        new THREE.SphereGeometry(sp.r * 0.72, 12, 10),
        new THREE.MeshStandardMaterial({
          color: coreCols[sp.col],
          emissive: coreCols[sp.col],
          emissiveIntensity: 0.85,
          roughness: 0.25,
          transparent: true,
          opacity: 1
        })
      );
      var shell = new THREE.Mesh(new THREE.SphereGeometry(sp.r, 14, 12), outerJellyMat);
      shell.userData = { baseOpacity: 0.38 };
      og.add(inner, shell);

      // Cute diatom antenna spines + big friendly cartoon eyes on lead plankton orb
      for (var fl = 0; fl < 3; fl++) {
        var fa = (fl / 3) * Math.PI * 2;
        var spine = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.009, sp.r * 0.72, 4, 6),
          inner.material
        );
        spine.rotation.set(Math.cos(fa) * 0.9, 0, Math.sin(fa) * 0.9);
        spine.position.set(Math.sin(fa) * sp.r * 0.65, -sp.r * 0.55, Math.cos(fa) * sp.r * 0.65);
        og.add(spine);
      }

      if (sp.lead) {
        addBigCartoonEyes(og, 0.055, 0.025, sp.r * 0.78, 0.042);
      }

      og.userData = { bx: sp.x, by: sp.y, bz: sp.z, phase: i * 1.1 };
      body.add(og);
      motes.push(og);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);

        for (var i = 0; i < motes.length; i++) {
          var mt = motes[i];
          mt.position.set(
            mt.userData.bx + Math.sin(time * 2.2 + mt.userData.phase) * 0.02,
            mt.userData.by + Math.sin(time * 2.8 + mt.userData.phase) * 0.032,
            mt.userData.bz
          );
          mt.rotation.y = Math.sin(time * 1.6 + mt.userData.phase) * 0.25;
        }

        if (anim === 'hop') {
          var spring = Math.max(0, Math.sin(animT * Math.PI));
          body.position.y = 0;
          body.scale.set(1 - spring * 0.08, 1 + spring * 0.22, 1 - spring * 0.08);
        } else if (anim === 'eat') {
          var p = 1.10 + Math.sin(animT * 7) * 0.08;
          body.scale.set(p, p, p);
        } else if (anim === 'happy') {
          var bounce = Math.abs(Math.sin(time * 6.0));
          body.position.y = 0;
          body.scale.set(1 + bounce * 0.08, 1 + (1 - bounce) * 0.10, 1 + bounce * 0.08);
          body.rotation.y = Math.sin(time * 3.5) * 0.28;
        } else if (anim === 'sad') {
          body.scale.set(0.84, 0.58, 0.84);
        }
      }
    };
  }

  function createSharkModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.80);
    var body = new THREE.Group();
    body.position.y = 0.23;
    root.add(body);

    var posePivot = new THREE.Group();
    posePivot.rotation.y = -1.04; // Bold 3/4 side view showcasing long shark body, tall dorsal fin, tail & toothed grin!
    body.add(posePivot);

    var slateShark = toyMat(0x526b84, 0.36);
    var darkFin = toyMat(0x3b5269, 0.40);
    var whiteBelly = toyMat(0xf1f5f9, 0.52);
    var mouthCrimson = toyMat(0x991b1b, 0.58);
    var toothWhite = toyMat(0xffffff, 0.28);
    var darkGill = toyMat(0x1e293b, 0.65);
    var browSlate = toyMat(0x2d4154, 0.60);

    // Smooth streamlined rounded shark body
    var hull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), slateShark);
    hull.scale.set(0.76, 0.86, 2.04);
    posePivot.add(hull);

    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), whiteBelly);
    belly.position.set(0, -0.055, 0.02);
    belly.scale.set(0.72, 0.66, 1.90);
    posePivot.add(belly);

    // Iconic fierce projecting shark snout, wide open crimson mouth & gleaming white teeth!
    var snout = new THREE.Mesh(new THREE.SphereGeometry(0.162, 16, 12), slateShark);
    snout.position.set(0, 0.046, 0.39);
    snout.scale.set(0.78, 0.56, 1.28);
    posePivot.add(snout);

    var mouthGap = new THREE.Mesh(new THREE.SphereGeometry(0.136, 12, 10), mouthCrimson);
    mouthGap.position.set(0, -0.022, 0.365);
    mouthGap.scale.set(0.88, 0.48, 1.02);
    posePivot.add(mouthGap);

    var lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.132, 12, 10), whiteBelly);
    lowerJaw.position.set(0, -0.084, 0.33);
    lowerJaw.rotation.x = 0.30;
    lowerJaw.scale.set(0.74, 0.30, 1.08);
    posePivot.add(lowerJaw);

    // Crisp visible triangular shark teeth curving cleanly across upper & lower jaws
    var toothGeo = new THREE.ConeGeometry(0.020, 0.058, 6);
    for (var tk = -3; tk <= 3; tk++) {
      var angleT = tk * 0.34;
      var tx = Math.sin(angleT) * 0.112;
      var tz = 0.362 + Math.cos(angleT) * 0.106;

      var upTooth = new THREE.Mesh(toothGeo, toothWhite);
      upTooth.position.set(tx, -0.008, tz);
      upTooth.rotation.x = Math.PI + 0.12;
      posePivot.add(upTooth);

      if (Math.abs(tk) <= 2) {
        var dnTooth = new THREE.Mesh(toothGeo, toothWhite);
        dnTooth.position.set(tx * 0.90, -0.056, tz - 0.014);
        dnTooth.scale.setScalar(0.88);
        posePivot.add(dnTooth);
      }
    }

    // Tall iconic swept main dorsal fin + smaller posterior dorsal fin
    var dorsal = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), darkFin);
    dorsal.scale.set(0.14, 1.24, 0.78);
    dorsal.position.set(0, 0.27, -0.04);
    dorsal.rotation.x = -0.38;
    posePivot.add(dorsal);

    var rearDorsal = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), darkFin);
    rearDorsal.scale.set(0.16, 0.90, 0.68);
    rearDorsal.position.set(0, 0.15, -0.31);
    rearDorsal.rotation.x = -0.45;
    posePivot.add(rearDorsal);

    // Sweeping wide pectoral fins + fierce angled cartoon eyes + triple gill slits
    var pecs = [];
    for (var s = -1; s <= 1; s += 2) {
      var pec = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), darkFin);
      pec.scale.set(1.28, 0.14, 0.64);
      pec.position.set(s * 0.22, -0.06, 0.06);
      pec.rotation.set(0.14, s * -0.42, s * -0.24);
      posePivot.add(pec);
      pecs.push({ mesh: pec, side: s });

      // Eye + brow tucked cleanly onto tapered head curvature (zero overhang on 3/4 side view)
      var sEyeWhite = glossToyEyeMat(0xffffff);
      var sEyePupil = glossToyEyeMat(0x0f172a);
      var sEye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), sEyeWhite);
      sEye.position.set(s * 0.104, 0.062, 0.282);
      var sPup = new THREE.Mesh(new THREE.SphereGeometry(0.029, 10, 8), sEyePupil);
      sPup.position.set(s * 0.014, 0, 0.027);
      sEye.add(sPup);
      posePivot.add(sEye);

      var sBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.056, 4, 6), browSlate);
      sBrow.position.set(s * 0.098, 0.100, 0.278);
      sBrow.rotation.set(0, s * 0.58, Math.PI * 0.5 + s * 0.28);
      posePivot.add(sBrow);

      // 3 crisp carved gill slits on flank behind eye
      for (var gl = 0; gl < 3; gl++) {
        var gill = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.072, 4, 6), darkGill);
        gill.position.set(s * 0.168, 0.015, 0.18 - gl * 0.038);
        posePivot.add(gill);
      }
    }

    // Asymmetric crescent shark caudal tail fin swinging powerfully
    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.02, -0.45);
    var tailTop = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), darkFin);
    tailTop.scale.set(0.12, 1.38, 0.58);
    tailTop.position.set(0, 0.12, -0.12);
    tailTop.rotation.x = -0.58;
    var tailBot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), darkFin);
    tailBot.scale.set(0.12, 1.00, 0.50);
    tailBot.position.set(0, -0.08, -0.10);
    tailBot.rotation.x = 0.62;
    tailPivot.add(tailTop, tailBot);
    posePivot.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0.23, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        posePivot.rotation.set(0, -1.04, 0);

        var wagSpeed = anim === 'eat' ? 14.0 : (anim === 'happy' ? 10.5 : 5.5);
        var wagAmp = anim === 'sad' ? 0.12 : (anim === 'eat' ? 0.54 : 0.36);
        tailPivot.rotation.y = Math.sin(time * wagSpeed) * wagAmp;

        for (var p = 0; p < pecs.length; p++) {
          pecs[p].mesh.rotation.z = pecs[p].side * (-0.24 + Math.sin(time * 3.5) * 0.08);
        }

        if (anim === 'idle') {
          posePivot.rotation.y = -1.04 + Math.sin(time * 1.9) * 0.12;
          body.position.y = 0.23 + Math.sin(time * 2.5) * 0.032;
        } else if (anim === 'hop') {
          var breach = Math.abs(Math.sin(animT * Math.PI));
          body.position.y = 0.23 + breach * 0.30;
          body.rotation.x = -Math.cos(animT * Math.PI) * 0.24;
        } else if (anim === 'eat') {
          var lunge = Math.max(0, Math.sin(animT * 10));
          body.position.z = lunge * 0.20;
          lowerJaw.rotation.x = 0.26 + lunge * 0.28;
        } else if (anim === 'happy') {
          var jig = Math.abs(Math.sin(time * 5.8));
          body.position.y = 0.23 + jig * 0.20;
          posePivot.rotation.y = -1.04 + Math.sin(time * 3.8) * 0.24;
        } else if (anim === 'sad') {
          body.position.y = 0.15;
          body.rotation.z = 0.52;
        }
      }
    };
  }

  /* ================= NEW OCEAN SPECIES (LEVELS 2–7) ================= */

  function marineSwimUpdate(root, body, posePivot, tailPivot, baseY, yawBase, opts) {
    var cfg = opts || {};
    var pFinL = cfg.pFinL || null;
    var pFinR = cfg.pFinR || null;
    var jaw = cfg.jaw || null;
    var jawRestX = cfg.jawRestX || 0;
    var wagAxis = cfg.wagAxis || 'y'; // 'y' for fish/sharks, 'x' for whales/orca flukes
    return function (time, anim, animT) {
      body.position.set(0, baseY, 0);
      body.rotation.set(0, 0, 0);
      body.scale.set(1, 1, 1);
      if (posePivot) posePivot.rotation.set(0, yawBase, 0);
      if (jaw) jaw.rotation.x = jawRestX;

      var spd = anim === 'eat' ? 13.0 : (anim === 'happy' ? 10.0 : 5.2);
      var amp = anim === 'sad' ? 0.12 : (anim === 'eat' ? 0.50 : 0.34);
      if (tailPivot) tailPivot.rotation[wagAxis] = Math.sin(time * spd) * amp;

      if (pFinL && pFinR) {
        var flap = Math.sin(time * (anim === 'happy' ? 9.0 : 3.6)) * (cfg.finAmp || 0.14);
        pFinL.rotation.z = (cfg.finBaseZ || -0.22) + flap;
        pFinR.rotation.z = -(cfg.finBaseZ || -0.22) - flap;
      }

      if (anim === 'idle') {
        if (posePivot) posePivot.rotation.y = yawBase + Math.sin(time * 1.8) * 0.12;
        body.position.y = baseY + Math.sin(time * 2.4) * 0.032;
      } else if (anim === 'hop') {
        var leap = Math.abs(Math.sin(animT * Math.PI));
        body.position.y = baseY + leap * 0.30;
        body.rotation.x = -Math.cos(animT * Math.PI) * 0.24;
      } else if (anim === 'eat') {
        var lunge = Math.max(0, Math.sin(animT * 10));
        body.position.z = lunge * 0.18;
        if (jaw) jaw.rotation.x = jawRestX + lunge * 0.32;
        else body.scale.set(1, 1 + lunge * 0.08, 1);
      } else if (anim === 'happy') {
        body.position.y = baseY + Math.abs(Math.sin(time * 6.0)) * 0.20;
        if (posePivot) posePivot.rotation.y = yawBase + Math.sin(time * 3.8) * 0.26;
      } else if (anim === 'sad') {
        body.position.y = baseY * 0.65;
        body.rotation.z = 0.50;
      }
    };
  }

  function createPhytoplanktonModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);

    var discMat = toyMat(0x10b981, 0.34);
    var limeMat = toyMat(0x84cc16, 0.32);
    var glowRimMat = new THREE.MeshStandardMaterial({
      color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.45, roughness: 0.24, transparent: true, opacity: 0.92
    });
    var cells = [
      { x: 0, y: 0.28, z: 0, r: 0.15, lead: true, hex: true },
      { x: -0.20, y: 0.21, z: 0.09, r: 0.10, star: true },
      { x: 0.21, y: 0.24, z: 0.07, r: 0.105, hex: true },
      { x: -0.11, y: 0.43, z: -0.07, r: 0.09, hex: true },
      { x: 0.14, y: 0.42, z: -0.08, r: 0.095, star: true }
    ];
    var hubs = [];
    for (var i = 0; i < cells.length; i++) {
      var sp = cells[i];
      var cg = new THREE.Group();
      cg.position.set(sp.x, sp.y, sp.z);
      var shell = new THREE.Mesh(new THREE.CylinderGeometry(sp.r, sp.r, sp.r * 0.56, 6), i % 2 === 0 ? glowRimMat : discMat);
      shell.rotation.x = Math.PI * 0.38;
      cg.add(shell);

      var bead = new THREE.Mesh(new THREE.SphereGeometry(sp.r * 0.54, 10, 8), limeMat);
      cg.add(bead);
      for (var arm = 0; arm < 6; arm++) {
        var ang = (arm / 6) * Math.PI * 2;
        var ray = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, sp.r * 0.9, 4, 5), glowRimMat);
        ray.rotation.z = ang + Math.PI * 0.5;
        ray.position.set(Math.cos(ang) * sp.r * 1.15, Math.sin(ang) * sp.r * 0.55, 0);
        cg.add(ray);
      }
      if (sp.lead) {
        addBigCartoonEyes(cg, 0.050, 0.020, sp.r * 0.65, 0.036);
      }
      cg.userData = { bx: sp.x, by: sp.y, bz: sp.z, phase: i * 1.2 };
      body.add(cg);
      hubs.push(cg);
    }
    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < hubs.length; i++) {
          var h = hubs[i];
          h.position.set(
            h.userData.bx + Math.sin(time * 2.0 + h.userData.phase) * 0.02,
            h.userData.by + Math.cos(time * 2.6 + h.userData.phase) * 0.03,
            h.userData.bz
          );
          h.rotation.y = Math.sin(time * 1.4 + h.userData.phase) * 0.30;
        }
        if (anim === 'hop') {
          var s = Math.abs(Math.sin(animT * Math.PI));
          body.position.y = s * 0.16;
        } else if (anim === 'eat') {
          body.scale.setScalar(1.08 + Math.sin(animT * 8) * 0.07);
        } else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 6)) * 0.14;
          body.rotation.y = Math.sin(time * 3.5) * 0.3;
        } else if (anim === 'sad') {
          body.scale.set(0.84, 0.56, 0.84);
        }
      }
    };
  }

  function createZooplanktonModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.42);
    var body = new THREE.Group();
    root.add(body);

    var crystalMat = new THREE.MeshStandardMaterial({
      color: 0xa5b4fc, emissive: 0x6366f1, emissiveIntensity: 0.25, roughness: 0.18, transparent: true, opacity: 0.82
    });
    var yolkMat = toyMat(0xf472b6, 0.42);
    var antMat = toyMat(0x60a5fa, 0.48);

    // Lead water-flea / larval zoea carapace
    var headSeg = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), crystalMat);
    headSeg.userData = { baseOpacity: 0.82 };
    headSeg.scale.set(0.95, 1.15, 1.12);
    headSeg.position.set(0, 0.32, 0.04);
    body.add(headSeg);

    var coreOrgan = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), yolkMat);
    coreOrgan.position.set(0, 0.31, -0.01);
    body.add(coreOrgan);

    var tailSeg = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 8), crystalMat);
    tailSeg.userData = { baseOpacity: 0.82 };
    tailSeg.rotation.x = Math.PI * 0.72;
    tailSeg.position.set(0, 0.19, -0.14);
    body.add(tailSeg);

    // Sweeping translucent swimming arms
    var paddles = [];
    for (var sd = -1; sd <= 1; sd += 2) {
      var pad = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.22, 4, 6), antMat);
      pad.position.set(sd * 0.17, 0.42, 0.08);
      pad.rotation.set(-0.35, 0, sd * -0.78);
      body.add(pad);
      paddles.push({ mesh: pad, side: sd });
    }
    addBigCartoonEyes(body, 0.068, 0.36, 0.17, 0.048);

    // Two mini companion copepod swimmers flanking base
    var minis = [[-0.22, 0.18, 0.08], [0.23, 0.20, -0.05]];
    for (var m = 0; m < minis.length; m++) {
      var mg = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), crystalMat);
      mg.userData = { baseOpacity: 0.82 };
      mg.scale.set(0.85, 0.9, 1.35);
      mg.position.set(minis[m][0], minis[m][1], minis[m][2]);
      body.add(mg);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, Math.sin(time * 2.5) * 0.035, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < paddles.length; i++) {
          paddles[i].mesh.rotation.z = paddles[i].side * (-0.78 + Math.sin(time * 8.5) * 0.35);
        }
        if (anim === 'hop') {
          body.position.y += Math.abs(Math.sin(animT * Math.PI * 2)) * 0.24;
        } else if (anim === 'eat') {
          body.scale.setScalar(1.09 + Math.sin(animT * 9) * 0.08);
        } else if (anim === 'happy') {
          body.position.y += Math.abs(Math.sin(time * 6.5)) * 0.18;
          body.rotation.y = Math.sin(time * 4) * 0.35;
        } else if (anim === 'sad') {
          body.scale.set(0.85, 0.62, 0.85);
        }
      }
    };
  }

  function createSardineModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    body.position.y = 0.24;
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -0.95;
    body.add(pose);

    var silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.26, metalness: 0.35, transparent: true, opacity: 1 });
    var blueTopMat = toyMat(0x2563eb, 0.34);
    var finMat = toyMat(0x93c5fd, 0.44);
    var dotMat = toyMat(0x1e293b, 0.50);

    var hull = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), silverMat);
    hull.scale.set(0.62, 0.88, 2.25);
    var back = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 10), blueTopMat);
    back.scale.set(0.58, 0.55, 2.05);
    back.position.set(0, 0.055, -0.02);
    pose.add(hull, back);

    for (var s = -1; s <= 1; s += 2) {
      for (var d = 0; d < 3; d++) {
        var sp = new THREE.Mesh(new THREE.SphereGeometry(0.020, 6, 6), dotMat);
        sp.scale.set(0.45, 1, 1);
        sp.position.set(s * 0.085, 0.025, 0.12 - d * 0.10);
        pose.add(sp);
      }
      var eW = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), glossToyEyeMat(0xffffff));
      eW.position.set(s * 0.064, 0.026, 0.22);
      var eP = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 7), glossToyEyeMat(0x0f172a));
      eP.position.set(s * 0.012, 0, 0.022);
      eW.add(eP);
      pose.add(eW);
    }

    var pFinL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 5), finMat);
    pFinL.scale.set(0.25, 1, 0.8);
    pFinL.position.set(-0.09, -0.03, 0.06);
    pFinL.rotation.set(0.4, 0, -0.65);
    var pFinR = pFinL.clone();
    pFinR.position.x = 0.09;
    pFinR.rotation.z = 0.65;
    var dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.12, 5), blueTopMat);
    dorsal.scale.set(0.25, 1, 1.3);
    dorsal.position.set(0, 0.145, -0.02);
    dorsal.rotation.x = -0.35;
    pose.add(pFinL, pFinR, dorsal);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.31);
    for (var f = -1; f <= 1; f += 2) {
      var fork = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 5), finMat);
      fork.scale.set(0.22, 1, 0.9);
      fork.position.set(0, f * 0.055, -0.06);
      fork.rotation.x = f > 0 ? -2.25 : -0.9;
      tailPivot.add(fork);
    }
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0.24, -0.95, { pFinL: pFinL, pFinR: pFinR, finBaseZ: -0.65 })
    };
  }

  function createTunaModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.66);
    var body = new THREE.Group();
    body.position.y = 0.25;
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -1.02;
    body.add(pose);

    var navyMat = toyMat(0x1e3a8a, 0.34);
    var silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.28, transparent: true, opacity: 1 });
    var goldMat = toyMat(0xfacc15, 0.38);

    var hull = new THREE.Mesh(new THREE.SphereGeometry(0.20, 18, 14), navyMat);
    hull.scale.set(0.76, 0.98, 1.88);
    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), silverMat);
    belly.position.set(0, -0.055, 0.01);
    belly.scale.set(0.74, 0.72, 1.82);
    var band = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), goldMat);
    band.position.set(0, 0.01, -0.04);
    band.scale.set(0.79, 0.22, 1.55);
    pose.add(hull, belly, band);

    var sickleDorsal = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.20, 6), navyMat);
    sickleDorsal.scale.set(0.24, 1, 1.25);
    sickleDorsal.position.set(0, 0.21, 0.02);
    sickleDorsal.rotation.x = -0.52;
    pose.add(sickleDorsal);

    // Signature golden tuna finlets along top & bottom tail stalk!
    for (var fl = 0; fl < 4; fl++) {
      var topF = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.045, 5), goldMat);
      topF.position.set(0, 0.12 - fl * 0.018, -0.18 - fl * 0.062);
      var botF = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.042, 5), goldMat);
      botF.rotation.x = Math.PI;
      botF.position.set(0, -0.10 + fl * 0.016, -0.18 - fl * 0.062);
      pose.add(topF, botF);
    }

    var pFinL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), navyMat);
    pFinL.scale.set(1.25, 0.12, 0.45);
    pFinL.position.set(-0.16, -0.02, 0.08);
    pFinL.rotation.set(0.15, 0.42, 0.35);
    var pFinR = pFinL.clone();
    pFinR.position.x = 0.16;
    pFinR.rotation.set(0.15, -0.42, -0.35);
    pose.add(pFinL, pFinR);

    for (var s = -1; s <= 1; s += 2) {
      var ey = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), glossToyEyeMat(0xffffff));
      ey.position.set(s * 0.108, 0.044, 0.245);
      var ep = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 7), glossToyEyeMat(0x0f172a));
      ep.position.set(s * 0.014, 0, 0.024);
      ey.add(ep);
      pose.add(ey);
    }

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.38);
    for (var l = -1; l <= 1; l += 2) {
      var blade = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.20, 6), goldMat);
      blade.scale.set(0.24, 1, 0.85);
      blade.position.set(0, l * 0.09, -0.07);
      blade.rotation.x = l > 0 ? -2.3 : -0.84;
      tailPivot.add(blade);
    }
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0.25, -1.02, { pFinL: pFinL, pFinR: pFinR, finBaseZ: 0.35 })
    };
  }

  function createPenguinModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -0.32;
    body.add(pose);

    var coatBlack = toyMat(0x1e293b, 0.42);
    var snowWhite = toyMat(0xf8fafc, 0.52);
    var beakOrange = toyMat(0xf97316, 0.38);
    var goldPatch = toyMat(0xfbbf24, 0.45);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), coatBlack);
    torso.scale.set(0.92, 1.32, 0.88);
    torso.position.y = 0.29;
    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), snowWhite);
    belly.scale.set(0.84, 1.20, 0.72);
    belly.position.set(0, 0.27, 0.072);
    pose.add(torso, belly);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), coatBlack);
    head.position.set(0, 0.54, 0.02);
    pose.add(head);

    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.145, 8), beakOrange);
    beak.rotation.x = Math.PI * 0.52;
    beak.position.set(0, 0.52, 0.19);
    pose.add(beak);

    var wingL = new THREE.Group();
    wingL.position.set(-0.20, 0.38, 0.02);
    var wMeshL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), coatBlack);
    wMeshL.scale.set(0.28, 1.35, 0.62);
    wMeshL.position.set(-0.02, -0.10, 0);
    wingL.add(wMeshL);
    var wingR = new THREE.Group();
    wingR.position.set(0.20, 0.38, 0.02);
    var wMeshR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), coatBlack);
    wMeshR.scale.set(0.28, 1.35, 0.62);
    wMeshR.position.set(0.02, -0.10, 0);
    wingR.add(wMeshR);
    pose.add(wingL, wingR);

    for (var s = -1; s <= 1; s += 2) {
      var cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), goldPatch);
      cheek.scale.set(0.7, 1.15, 0.75);
      cheek.position.set(s * 0.11, 0.48, 0.075);
      pose.add(cheek);

      var foot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), beakOrange);
      foot.scale.set(0.95, 0.34, 1.48);
      foot.position.set(s * 0.10, 0.024, 0.07);
      pose.add(foot);
    }
    addBigCartoonEyes(pose, 0.068, 0.56, 0.145, 0.042);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        pose.rotation.y = -0.32;
        wingL.rotation.z = 0.18 + Math.sin(time * 4.5) * 0.12;
        wingR.rotation.z = -0.18 - Math.sin(time * 4.5) * 0.12;
        if (anim === 'idle') {
          pose.rotation.z = Math.sin(time * 2.5) * 0.05;
        } else if (anim === 'hop') {
          body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.32;
          wingL.rotation.z = 0.75;
          wingR.rotation.z = -0.75;
        } else if (anim === 'eat') {
          body.rotation.x = Math.max(0, Math.sin(animT * 10)) * 0.25;
        } else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 7)) * 0.20;
          wingL.rotation.z = 0.55 + Math.sin(time * 12) * 0.35;
          wingR.rotation.z = -0.55 - Math.sin(time * 12) * 0.35;
        } else if (anim === 'sad') {
          body.rotation.x = 0.38;
          body.scale.set(0.92, 0.85, 0.92);
        }
      }
    };
  }

  function createLeopardSealModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -0.92;
    body.add(pose);

    var silverMat = toyMat(0x94a3b8, 0.48);
    var creamMat = toyMat(0xe2e8f0, 0.54);
    var spotMat = toyMat(0x334155, 0.58);

    // Sweeping sinuous curved seal body propped up happily toward front (+Z)
    var midTorso = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), silverMat);
    midTorso.scale.set(0.86, 0.78, 1.85);
    midTorso.position.set(0, 0.14, -0.02);
    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 10), creamMat);
    chest.scale.set(0.82, 0.65, 1.35);
    chest.position.set(0, 0.12, 0.08);
    pose.add(midTorso, chest);

    var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.155, 0.28, 12), silverMat);
    neck.rotation.x = 0.35;
    neck.position.set(0, 0.26, 0.20);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12), silverMat);
    head.scale.set(0.92, 0.78, 1.36);
    head.position.set(0, 0.37, 0.30);
    var snout = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), creamMat);
    snout.scale.set(0.95, 0.68, 1.15);
    snout.position.set(0, 0.34, 0.40);
    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), toyMat(0x0f172a, 0.25));
    nose.position.set(0, 0.36, 0.48);
    pose.add(neck, head, snout, nose);

    // Leopard dark spots across flanks & neck
    var spotCoords = [[-0.14, 0.17, 0.06], [0.14, 0.18, -0.04], [-0.12, 0.19, -0.14], [0.13, 0.22, 0.14], [0.08, 0.29, 0.24], [-0.09, 0.30, 0.22]];
    for (var sp = 0; sp < spotCoords.length; sp++) {
      var spot = new THREE.Mesh(new THREE.SphereGeometry(0.030, 7, 6), spotMat);
      spot.scale.set(0.65, 1.0, 1.15);
      spot.position.set(spotCoords[sp][0], spotCoords[sp][1], spotCoords[sp][2]);
      pose.add(spot);
    }

    var pFinL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), spotMat);
    pFinL.scale.set(1.42, 0.16, 0.62);
    pFinL.position.set(-0.20, 0.08, 0.12);
    pFinL.rotation.set(0.1, 0.45, 0.22);
    var pFinR = pFinL.clone();
    pFinR.position.x = 0.20;
    pFinR.rotation.set(0.1, -0.45, -0.22);
    pose.add(pFinL, pFinR);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.09, -0.34);
    for (var tf = -1; tf <= 1; tf += 2) {
      var hind = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), spotMat);
      hind.scale.set(0.55, 0.16, 1.42);
      hind.position.set(tf * 0.06, 0, -0.10);
      hind.rotation.y = tf * -0.35;
      tailPivot.add(hind);
    }
    pose.add(tailPivot);
    addBigCartoonEyes(pose, 0.072, 0.41, 0.39, 0.034);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0, -0.92, { pFinL: pFinL, pFinR: pFinR, finBaseZ: 0.22 })
    };
  }

  function createOrcaModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.78);
    var body = new THREE.Group();
    body.position.y = 0.24;
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -1.04;
    body.add(pose);

    var jetBlack = toyMat(0x111827, 0.26);
    var snowWhite = toyMat(0xffffff, 0.36);

    var hull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), jetBlack);
    hull.scale.set(0.84, 0.90, 2.02);
    var chinBelly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), snowWhite);
    chinBelly.position.set(0, -0.068, 0.08);
    chinBelly.scale.set(0.74, 0.60, 1.75);
    var saddle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), snowWhite);
    saddle.scale.set(0.95, 0.26, 0.85);
    saddle.position.set(0, 0.14, -0.18);
    pose.add(hull, chinBelly, saddle);

    // Tall iconic Orca dorsal fin
    var dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 8), jetBlack);
    dorsal.scale.set(0.28, 1.0, 0.85);
    dorsal.position.set(0, 0.33, -0.04);
    dorsal.rotation.x = -0.25;
    pose.add(dorsal);

    // Signature white oval Orca eye patches & shiny eyes
    for (var s = -1; s <= 1; s += 2) {
      var patch = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), snowWhite);
      patch.scale.set(0.32, 0.62, 1.55);
      patch.position.set(s * 0.168, 0.065, 0.22);
      patch.rotation.y = s * 0.28;
      pose.add(patch);

      var ey = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), glossToyEyeMat(0xffffff));
      ey.position.set(s * 0.155, 0.055, 0.305);
      var ep = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 7), glossToyEyeMat(0x0f172a));
      ep.position.set(s * 0.010, 0, 0.018);
      ey.add(ep);
      pose.add(ey);
    }

    var pFinL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), jetBlack);
    pFinL.scale.set(1.22, 0.15, 0.72);
    pFinL.position.set(-0.22, -0.07, 0.09);
    pFinL.rotation.set(0.12, -0.35, -0.25);
    var pFinR = pFinL.clone();
    pFinR.position.x = 0.22;
    pFinR.rotation.set(0.12, 0.35, 0.25);
    pose.add(pFinL, pFinR);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.01, -0.45);
    var fluke = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), jetBlack);
    fluke.scale.set(1.45, 0.12, 0.58);
    fluke.position.set(0, 0, -0.08);
    var flukeUnder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), snowWhite);
    flukeUnder.scale.set(1.38, 0.08, 0.52);
    flukeUnder.position.set(0, -0.018, -0.08);
    tailPivot.add(fluke, flukeUnder);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0.24, -1.04, { pFinL: pFinL, pFinR: pFinR, wagAxis: 'x' })
    };
  }

  function createKelpModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.44);
    var body = new THREE.Group();
    root.add(body);

    var rockBase = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), toyMat(0x52657a, 0.85));
    rockBase.scale.set(1.25, 0.52, 1.15);
    rockBase.position.y = 0.04;
    body.add(rockBase);

    var kelpMatA = toyMat(0x15803d, 0.54);
    kelpMatA.side = THREE.DoubleSide;
    var kelpMatB = toyMat(0x10b981, 0.50);
    kelpMatB.side = THREE.DoubleSide;
    var bulbMat = toyMat(0xa3e635, 0.42);
    var bladeGeo = createThinBladeGeometry(0.76, 0.085, 0.18);

    var stalks = [];
    for (var i = 0; i < 6; i++) {
      var ang = (i / 6) * Math.PI * 2 + 0.2;
      var piv = new THREE.Group();
      piv.position.set(Math.cos(ang) * 0.06, 0.04, Math.sin(ang) * 0.06);
      piv.rotation.set(Math.sin(ang) * 0.22, ang, -Math.cos(ang) * 0.18);

      var b = new THREE.Mesh(bladeGeo, i % 2 === 0 ? kelpMatA : kelpMatB);
      b.scale.set(1.0, 0.78 + (i % 3) * 0.14, 1.0);
      var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), bulbMat);
      bulb.position.set(0, 0.16 + (i % 2) * 0.08, 0.03);
      piv.add(b, bulb);
      body.add(piv);
      stalks.push({ piv: piv, baseZ: -Math.cos(ang) * 0.18, phase: i * 0.9 });
    }
    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < stalks.length; i++) {
          var st = stalks[i];
          st.piv.rotation.z = st.baseZ + Math.sin(time * 2.2 + st.phase) * (anim === 'sad' ? 0.03 : 0.14);
        }
        if (anim === 'hop') {
          body.scale.set(1, 1 + Math.sin(animT * Math.PI) * 0.24, 1);
        } else if (anim === 'eat') {
          body.scale.setScalar(1.10 + Math.sin(animT * 8) * 0.06);
        } else if (anim === 'happy') {
          body.scale.set(1, 1 + Math.abs(Math.sin(time * 5.5)) * 0.18, 1);
        } else if (anim === 'sad') {
          body.scale.set(0.84, 0.54, 0.84);
        }
      }
    };
  }

  function createSeaUrchinModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);

    var coreMat = toyMat(0x6b21a8, 0.48);
    var spineMat = toyMat(0xa855f7, 0.42);
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), coreMat);
    dome.scale.set(1.08, 0.82, 1.08);
    dome.position.y = 0.14;
    body.add(dome);

    var spineGeo = new THREE.ConeGeometry(0.028, 0.22, 6);
    for (var ring = 0; ring < 3; ring++) {
      var lat = 0.22 + ring * 0.42;
      var count = ring === 0 ? 12 : (ring === 1 ? 9 : 5);
      for (var i = 0; i < count; i++) {
        var phi = (i / count) * Math.PI * 2 + ring * 0.35;
        var sp = new THREE.Mesh(spineGeo, spineMat);
        var nx = Math.cos(lat) * Math.cos(phi);
        var ny = Math.sin(lat);
        var nz = Math.cos(lat) * Math.sin(phi);
        // Leave clean front window for eyes on lower front!
        if (nz > 0.72 && Math.abs(nx) < 0.48 && ny < 0.55) continue;
        sp.position.set(nx * 0.22, 0.14 + ny * 0.19, nz * 0.22);
        sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx, ny, nz).normalize());
        body.add(sp);
      }
    }
    addBigCartoonEyes(body, 0.068, 0.18, 0.185, 0.046);
    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        if (anim === 'idle') {
          body.scale.setScalar(1 + Math.sin(time * 2.4) * 0.035);
          body.rotation.y = Math.sin(time * 1.4) * 0.12;
        } else if (anim === 'hop') {
          body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.32;
        } else if (anim === 'eat') {
          body.scale.set(1.10, 0.92 + Math.sin(animT * 10) * 0.12, 1.10);
        } else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 6.5)) * 0.20;
          body.rotation.y = Math.sin(time * 4) * 0.30;
        } else if (anim === 'sad') {
          body.scale.set(0.84, 0.58, 0.84);
        }
      }
    };
  }

  function createSeaOtterModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -0.32;
    body.add(pose);

    var furCocoa = toyMat(0x854d0e, 0.68);
    var creamFace = toyMat(0xfef3c7, 0.68);
    var nosePink = toyMat(0xf472b6, 0.42);
    var shellClam = toyMat(0xfca5a5, 0.48);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 12), furCocoa);
    torso.scale.set(0.96, 1.24, 0.92);
    torso.position.set(0, 0.24, 0);
    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), creamFace);
    chest.scale.set(0.88, 1.05, 0.66);
    chest.position.set(0, 0.24, 0.08);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), creamFace);
    head.scale.set(1.08, 0.92, 0.98);
    head.position.set(0, 0.46, 0.04);
    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), nosePink);
    nose.scale.set(1.25, 0.85, 0.9);
    nose.position.set(0, 0.45, 0.175);

    var tail = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), furCocoa);
    tail.scale.set(0.56, 0.35, 1.75);
    tail.position.set(0, 0.09, -0.22);
    tail.rotation.x = 0.18;

    // Cute seashell held in rounded paws!
    var shell = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), shellClam);
    shell.scale.set(1.18, 0.85, 0.55);
    shell.position.set(0, 0.24, 0.19);
    pose.add(torso, chest, head, nose, tail, shell);

    for (var s = -1; s <= 1; s += 2) {
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), furCocoa);
      ear.position.set(s * 0.125, 0.54, 0.01);
      var arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.10, 4, 6), furCocoa);
      arm.rotation.set(0.75, 0, s * -0.52);
      arm.position.set(s * 0.11, 0.28, 0.14);
      var foot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), toyMat(0x523117, 0.68));
      foot.scale.set(0.92, 0.38, 1.38);
      foot.position.set(s * 0.11, 0.025, 0.10);
      pose.add(ear, arm, foot);
    }
    addBigCartoonEyes(pose, 0.056, 0.48, 0.15, 0.036);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        pose.rotation.y = -0.32;
        if (anim === 'idle') {
          pose.rotation.z = Math.sin(time * 2.2) * 0.06;
        } else if (anim === 'hop') {
          body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.32;
        } else if (anim === 'eat') {
          body.rotation.x = Math.sin(animT * 12) * 0.22;
        } else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 6.5)) * 0.18;
          pose.rotation.z = Math.sin(time * 7) * 0.14;
        } else if (anim === 'sad') {
          body.rotation.z = 0.42;
          body.scale.set(0.90, 0.80, 0.90);
        }
      }
    };
  }

  function createSeaweedModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.44);
    var body = new THREE.Group();
    root.add(body);

    var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 1), toyMat(0x52657a, 0.84));
    rock.scale.set(1.2, 0.48, 1.1);
    rock.position.y = 0.03;
    body.add(rock);

    var swMatA = toyMat(0x0d9488, 0.54);
    swMatA.side = THREE.DoubleSide;
    var swMatB = toyMat(0xf43f5e, 0.54);
    swMatB.side = THREE.DoubleSide;
    var swMatC = toyMat(0x22c55e, 0.52);
    swMatC.side = THREE.DoubleSide;
    var bladeG = createThinBladeGeometry(0.58, 0.095, 0.22);

    var fronds = [];
    var mats = [swMatA, swMatB, swMatC];
    for (var f = 0; f < 9; f++) {
      var ang = (f / 9) * Math.PI * 2;
      var piv = new THREE.Group();
      piv.position.set(Math.cos(ang) * 0.05, 0.04, Math.sin(ang) * 0.05);
      piv.rotation.set(0.32, ang, 0);
      var m = new THREE.Mesh(bladeG, mats[f % 3]);
      m.scale.setScalar(0.82 + (f % 3) * 0.14);
      piv.add(m);
      body.add(piv);
      fronds.push({ piv: piv, phase: f * 0.7 });
    }
    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < fronds.length; i++) {
          fronds[i].piv.rotation.z = Math.sin(time * 2.4 + fronds[i].phase) * (anim === 'sad' ? 0.03 : 0.16);
        }
        if (anim === 'hop') {
          body.scale.set(1, 1 + Math.sin(animT * Math.PI) * 0.22, 1);
        } else if (anim === 'eat') {
          body.scale.setScalar(1.09 + Math.sin(animT * 8) * 0.06);
        } else if (anim === 'happy') {
          body.scale.set(1, 1 + Math.abs(Math.sin(time * 6)) * 0.16, 1);
        } else if (anim === 'sad') {
          body.scale.set(0.82, 0.52, 0.82);
        }
      }
    };
  }

  function createParrotfishModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.58);
    var body = new THREE.Group();
    body.position.y = 0.24;
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -0.98;
    body.add(pose);

    var cyanBody = toyMat(0x06b6d4, 0.36);
    var roseStripe = toyMat(0xf472b6, 0.40);
    var beakGreen = toyMat(0xa3e635, 0.34);
    var tailGold = toyMat(0xfacc15, 0.38);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), cyanBody);
    torso.scale.set(0.76, 1.05, 1.48);
    var cheekArc = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), roseStripe);
    cheekArc.scale.set(0.78, 0.64, 0.72);
    cheekArc.position.set(0, -0.02, 0.10);
    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.10, 7), beakGreen);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, -0.02, 0.29);
    var crest = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.10, 0.34), roseStripe);
    crest.position.set(0, 0.18, -0.02);
    pose.add(torso, cheekArc, beak, crest);

    var pFinL = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 6), tailGold);
    pFinL.scale.set(1.1, 0.18, 0.6);
    pFinL.position.set(-0.14, -0.02, 0.05);
    pFinL.rotation.z = -0.4;
    var pFinR = pFinL.clone();
    pFinR.position.x = 0.14;
    pFinR.rotation.z = 0.4;
    pose.add(pFinL, pFinR);

    for (var s = -1; s <= 1; s += 2) {
      var ey = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), glossToyEyeMat(0xffffff));
      ey.position.set(s * 0.105, 0.06, 0.15);
      var ep = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 7), glossToyEyeMat(0x0f172a));
      ep.position.set(s * 0.012, 0, 0.024);
      ey.add(ep);
      pose.add(ey);
    }

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.26);
    var tailFan = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 6), tailGold);
    tailFan.scale.set(0.28, 1, 1);
    tailFan.rotation.x = -Math.PI * 0.5;
    tailFan.position.z = -0.06;
    tailPivot.add(tailFan);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0.24, -0.98, { pFinL: pFinL, pFinR: pFinR, finBaseZ: -0.4 })
    };
  }

  function createMorayEelModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.44);
    var body = new THREE.Group();
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -0.35;
    body.add(pose);

    var eelGreen = toyMat(0x65a30d, 0.42);
    var crestLime = toyMat(0xbef264, 0.44);
    var mouthRed = toyMat(0x991b1b, 0.52);

    // Rock cave base holding curled tail end
    var cave = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), toyMat(0x475569, 0.85));
    cave.scale.set(1.25, 0.56, 1.15);
    cave.position.set(-0.04, 0.07, -0.08);
    pose.add(cave);

    // Long curved S-looping moray body rising out of reef rock
    var curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.08, -0.16),
      new THREE.Vector3(0.16, 0.18, -0.06),
      new THREE.Vector3(-0.14, 0.34, 0.08),
      new THREE.Vector3(0.04, 0.50, 0.16),
      new THREE.Vector3(0.02, 0.54, 0.28)
    ]);
    var tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.082, 10, false), eelGreen);
    var crest = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.042, 6, false), crestLime);
    crest.position.y = 0.065;
    pose.add(tube, crest);

    var headGrp = new THREE.Group();
    headGrp.position.set(0.02, 0.53, 0.28);
    var snout = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), eelGreen);
    snout.scale.set(0.9, 0.85, 1.38);
    var jaw = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), eelGreen);
    jaw.scale.set(0.82, 0.52, 1.24);
    jaw.position.set(0, -0.055, 0.02);
    jaw.rotation.x = 0.26;
    var inside = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), mouthRed);
    inside.scale.set(0.8, 0.45, 0.9);
    inside.position.set(0, -0.02, 0.05);
    addBigCartoonEyes(headGrp, 0.052, 0.042, 0.06, 0.032);
    headGrp.add(snout, jaw, inside);
    pose.add(headGrp);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        pose.rotation.y = -0.35 + Math.sin(time * 2.1) * 0.16;
        jaw.rotation.x = 0.26 + Math.abs(Math.sin(time * 2.6)) * 0.12;
        if (anim === 'hop') {
          body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.26;
        } else if (anim === 'eat') {
          headGrp.position.z = 0.28 + Math.max(0, Math.sin(animT * 10)) * 0.14;
          jaw.rotation.x = 0.58;
        } else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 5.8)) * 0.15;
          pose.rotation.y = -0.35 + Math.sin(time * 6) * 0.30;
        } else if (anim === 'sad') {
          body.scale.set(0.86, 0.62, 0.86);
        }
      }
    };
  }

  function createReefSharkModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.66);
    var body = new THREE.Group();
    body.position.y = 0.24;
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -1.04;
    body.add(pose);

    var sandTan = toyMat(0xa89274, 0.38);
    var creamMat = toyMat(0xfefce8, 0.50);
    var tipBlack = toyMat(0x0f172a, 0.38);

    var hull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14), sandTan);
    hull.scale.set(0.72, 0.82, 2.08);
    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), creamMat);
    belly.position.set(0, -0.05, 0.02);
    belly.scale.set(0.68, 0.64, 1.92);
    pose.add(hull, belly);

    // Signature Blacktip Reef Shark dorsal fin with stark black cap!
    var dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.28, 7), sandTan);
    dorsal.scale.set(0.26, 1.0, 0.82);
    dorsal.position.set(0, 0.24, -0.04);
    dorsal.rotation.x = -0.35;
    var dorsalTip = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.11, 7), tipBlack);
    dorsalTip.scale.set(0.32, 1.0, 0.82);
    dorsalTip.position.set(0, 0.34, -0.08);
    dorsalTip.rotation.x = -0.35;
    pose.add(dorsal, dorsalTip);

    var pFinL = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), sandTan);
    pFinL.scale.set(1.25, 0.12, 0.56);
    pFinL.position.set(-0.18, -0.05, 0.06);
    pFinL.rotation.set(0.12, -0.40, -0.22);
    var pTipL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), tipBlack);
    pTipL.scale.set(1.0, 0.24, 0.62);
    pTipL.position.set(-0.14, 0, 0);
    pFinL.add(pTipL);
    var pFinR = pFinL.clone();
    pFinR.position.x = 0.18;
    pFinR.rotation.set(0.12, 0.40, 0.22);
    pFinR.children[0].position.x = 0.14;
    pose.add(pFinL, pFinR);

    for (var s = -1; s <= 1; s += 2) {
      var ey = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), glossToyEyeMat(0xffffff));
      ey.position.set(s * 0.105, 0.048, 0.28);
      var ep = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 7), glossToyEyeMat(0x0f172a));
      ep.position.set(s * 0.012, 0, 0.024);
      ey.add(ep);
      pose.add(ey);
    }

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.01, -0.42);
    var tTop = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 6), tipBlack);
    tTop.scale.set(0.24, 1, 0.72);
    tTop.position.set(0, 0.09, -0.08);
    tTop.rotation.x = -2.28;
    var tBot = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 6), tipBlack);
    tBot.scale.set(0.24, 1, 0.72);
    tBot.position.set(0, -0.06, -0.06);
    tBot.rotation.x = -0.86;
    tailPivot.add(tTop, tBot);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0.24, -1.04, { pFinL: pFinL, pFinR: pFinR })
    };
  }

  function createMarineSnowModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);

    var mudPebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), toyMat(0x1e293b, 0.88));
    mudPebble.scale.set(1.38, 0.34, 1.18);
    mudPebble.position.y = 0.025;
    body.add(mudPebble);

    var flakeMatA = new THREE.MeshStandardMaterial({
      color: 0xf8fafc, emissive: 0xe2e8f0, emissiveIntensity: 0.42, roughness: 0.46, transparent: true, opacity: 0.94
    });
    flakeMatA.userData = { baseOpacity: 0.94 };
    var flakeMatB = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe, emissive: 0x7dd3fc, emissiveIntensity: 0.38, roughness: 0.46, transparent: true, opacity: 0.92
    });
    flakeMatB.userData = { baseOpacity: 0.92 };
    var flakeGeo = new THREE.OctahedronGeometry(0.076, 0);
    var flakePts = [
      [0.0, 0.32, 0.0, 1.35], [-0.18, 0.22, 0.10, 0.95], [0.18, 0.26, 0.08, 1.05],
      [-0.12, 0.44, -0.08, 0.85], [0.13, 0.45, -0.06, 0.92], [0.02, 0.16, -0.14, 0.88],
      [-0.22, 0.38, 0.02, 0.72], [0.21, 0.14, -0.10, 0.80]
    ];
    var flakes = [];
    for (var i = 0; i < flakePts.length; i++) {
      var fp = flakePts[i];
      var fMesh = new THREE.Mesh(flakeGeo, i % 2 === 0 ? flakeMatA : flakeMatB);
      fMesh.scale.set(fp[3], fp[3] * 0.48, fp[3] * 1.1);
      fMesh.position.set(fp[0], fp[1], fp[2]);
      fMesh.rotation.set(i * 0.5, i * 1.1, i * 0.3);
      fMesh.userData = { by: fp[1], phase: i * 0.85 };
      body.add(fMesh);
      flakes.push(fMesh);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < flakes.length; i++) {
          var fl = flakes[i];
          fl.position.y = fl.userData.by + Math.sin(time * 1.8 + fl.userData.phase) * 0.045;
          fl.rotation.y += 0.015;
        }
        if (anim === 'hop') {
          body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.18;
        } else if (anim === 'eat' || anim === 'happy') {
          body.scale.setScalar(1.10 + Math.sin(time * 6) * 0.07);
        } else if (anim === 'sad') {
          body.scale.set(0.84, 0.55, 0.84);
        }
      }
    };
  }

  function createLanternfishModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.56);
    var body = new THREE.Group();
    body.position.y = 0.24;
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -0.96;
    body.add(pose);

    var deepIndigo = toyMat(0x1e1b4b, 0.36);
    var silverGill = new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.28, metalness: 0.35, transparent: true, opacity: 1 });
    var glowMat = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 0.95, roughness: 0.15, transparent: true, opacity: 1 });

    var hull = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12), deepIndigo);
    hull.scale.set(0.70, 0.94, 1.56);
    var sheen = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), silverGill);
    sheen.scale.set(0.72, 0.70, 1.15);
    sheen.position.set(0, -0.02, 0.04);
    pose.add(hull, sheen);

    // Oversized luminous night eyes + glowing photophore lantern belly rows!
    for (var s = -1; s <= 1; s += 2) {
      var ey = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), glowMat);
      ey.position.set(s * 0.095, 0.042, 0.16);
      var ep = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 7), glossToyEyeMat(0x0f172a));
      ep.position.set(s * 0.015, 0, 0.034);
      ey.add(ep);
      pose.add(ey);

      for (var lt = 0; lt < 5; lt++) {
        var dot = new THREE.Mesh(new THREE.SphereGeometry(0.019, 6, 6), glowMat);
        dot.position.set(s * 0.088, -0.092 + Math.abs(lt - 2) * 0.014, 0.12 - lt * 0.075);
        pose.add(dot);
      }
    }

    var pFinL = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.11, 5), silverGill);
    pFinL.scale.set(0.25, 1, 0.9);
    pFinL.position.set(-0.11, -0.03, 0.05);
    pFinL.rotation.z = -0.6;
    var pFinR = pFinL.clone();
    pFinR.position.x = 0.11;
    pFinR.rotation.z = 0.6;
    pose.add(pFinL, pFinR);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.26);
    for (var f = -1; f <= 1; f += 2) {
      var fork = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.14, 5), silverGill);
      fork.scale.set(0.24, 1, 0.9);
      fork.position.set(0, f * 0.055, -0.05);
      fork.rotation.x = f > 0 ? -2.25 : -0.9;
      tailPivot.add(fork);
    }
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0.24, -0.96, { pFinL: pFinL, pFinR: pFinR, finBaseZ: -0.6 })
    };
  }

  function createSquidModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.18;
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -0.22;
    body.add(pose);

    var coralSkin = toyMat(0xf43f5e, 0.44);
    var blushMat = toyMat(0xfda4af, 0.46);

    var mantle = new THREE.Mesh(new THREE.ConeGeometry(0.155, 0.44, 14), coralSkin);
    mantle.position.y = 0.38;
    var hood = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), blushMat);
    hood.scale.set(1.65, 0.72, 0.42);
    hood.position.set(0, 0.48, -0.02);
    var collar = new THREE.Mesh(new THREE.SphereGeometry(0.138, 12, 10), coralSkin);
    collar.position.set(0, 0.16, 0.01);
    pose.add(mantle, hood, collar);

    addBigCartoonEyes(pose, 0.088, 0.19, 0.115, 0.048);

    var tentacles = [];
    for (var i = 0; i < 8; i++) {
      var ang = (i / 8) * Math.PI * 2;
      var len = (i % 4 === 0) ? 0.30 : 0.21;
      var piv = new THREE.Group();
      piv.position.set(Math.cos(ang) * 0.085, 0.12, Math.sin(ang) * 0.085);
      var arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, len, 4, 6), i % 2 === 0 ? coralSkin : blushMat);
      arm.position.y = -len * 0.45;
      piv.add(arm);
      pose.add(piv);
      tentacles.push({ piv: piv, phase: i * 0.8 });
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT) {
        body.position.set(0, 0.18 + Math.sin(time * 2.5) * 0.04, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < tentacles.length; i++) {
          tentacles[i].piv.rotation.x = Math.sin(time * 4.5 + tentacles[i].phase) * 0.28;
          tentacles[i].piv.rotation.z = Math.cos(time * 4.2 + tentacles[i].phase) * 0.22;
        }
        if (anim === 'hop') {
          body.position.y += Math.abs(Math.sin(animT * Math.PI)) * 0.34;
        } else if (anim === 'eat') {
          body.scale.set(1.12, 0.90 + Math.sin(animT * 10) * 0.16, 1.12);
        } else if (anim === 'happy') {
          body.position.y += Math.abs(Math.sin(time * 6.5)) * 0.22;
          pose.rotation.y = -0.22 + Math.sin(time * 4) * 0.35;
        } else if (anim === 'sad') {
          body.position.y = 0.08;
          body.rotation.z = 0.46;
        }
      }
    };
  }

  function createSpermWhaleModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.68);
    var body = new THREE.Group();
    body.position.y = 0.24;
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -1.04;
    body.add(pose);

    var slateWhale = toyMat(0x475569, 0.56);
    var paleBelly = toyMat(0xcbd5e1, 0.62);
    var toothMat = toyMat(0xffffff, 0.32);

    // Smooth toy-like rounded signature blunt Sperm Whale spermaceti forehead!
    var headMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.172, 0.24, 12, 16), slateWhale);
    headMain.rotation.x = Math.PI / 2;
    headMain.scale.set(0.90, 1.0, 1.04);
    headMain.position.set(0, 0.045, 0.16);

    var browRidge = new THREE.Mesh(new THREE.CapsuleGeometry(0.128, 0.20, 10, 14), slateWhale);
    browRidge.rotation.x = Math.PI / 2;
    browRidge.scale.set(0.96, 1.0, 0.88);
    browRidge.position.set(0, 0.092, 0.22);

    var snoutRound = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), slateWhale);
    snoutRound.scale.set(0.92, 1.04, 0.78);
    snoutRound.position.set(0, 0.045, 0.32);

    var rearTorso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), slateWhale);
    rearTorso.scale.set(0.84, 0.90, 1.56);
    rearTorso.position.set(0, 0.01, -0.14);

    var jaw = new THREE.Group();
    jaw.position.set(0, -0.125, 0.22);
    jaw.rotation.x = 0.16;
    var jawCore = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.22, 8, 12), paleBelly);
    jawCore.rotation.x = Math.PI / 2;
    jawCore.scale.set(1.22, 0.74, 1.0);
    jaw.add(jawCore);
    for (var tk = 0; tk < 4; tk++) {
      var peg = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.036, 5), toothMat);
      peg.position.set(-0.042, 0.038, 0.11 - tk * 0.055);
      jaw.add(peg);
      var pegR = peg.clone();
      pegR.position.x = 0.042;
      jaw.add(pegR);
    }

    // Ridged sperm whale back knuckles
    for (var kn = 0; kn < 3; kn++) {
      var bump = new THREE.Mesh(new THREE.SphereGeometry(0.048 - kn * 0.008, 8, 6), slateWhale);
      bump.scale.set(0.6, 0.85, 1.4);
      bump.position.set(0, 0.19 - kn * 0.025, -0.12 - kn * 0.10);
      pose.add(bump);
    }
    pose.add(headMain, browRidge, snoutRound, rearTorso, jaw);

    var pFinL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), slateWhale);
    pFinL.scale.set(1.1, 0.18, 0.72);
    pFinL.position.set(-0.19, -0.08, 0.04);
    pFinL.rotation.set(0.12, -0.35, -0.25);
    var pFinR = pFinL.clone();
    pFinR.position.x = 0.19;
    pFinR.rotation.set(0.12, 0.35, 0.25);
    pose.add(pFinL, pFinR);

    for (var s = -1; s <= 1; s += 2) {
      var ey = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), glossToyEyeMat(0xffffff));
      ey.position.set(s * 0.156, 0.022, 0.16);
      var ep = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 7), glossToyEyeMat(0x0f172a));
      ep.position.set(s * 0.013, 0, 0.018);
      ey.add(ep);
      pose.add(ey);
    }

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.0, -0.45);
    var fluke = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), slateWhale);
    fluke.scale.set(1.48, 0.12, 0.56);
    fluke.position.set(0, 0, -0.07);
    tailPivot.add(fluke);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0.24, -1.04, { pFinL: pFinL, pFinR: pFinR, jaw: jaw, jawRestX: 0.16, wagAxis: 'x' })
    };
  }

  function createCopepodModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.22;
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -0.35;
    body.add(pose);

    var amberShell = toyMat(0xfb923c, 0.36);
    var paleAnt = toyMat(0xfed7aa, 0.44);
    var cyclopsRed = toyMat(0xef4444, 0.25);

    var mainBody = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), amberShell);
    mainBody.scale.set(0.84, 0.80, 1.85);
    var tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 8), amberShell);
    tailTip.rotation.x = -Math.PI * 0.5;
    tailTip.position.set(0, 0, -0.28);
    var eyeGem = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), cyclopsRed);
    eyeGem.position.set(0, 0.042, 0.21);
    pose.add(mainBody, tailTip, eyeGem);
    addBigCartoonEyes(pose, 0.055, 0.045, 0.175, 0.028);

    // Sweeping handlebar copepod antennae
    var antL = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.36, 4, 6), paleAnt);
    antL.rotation.set(0.25, 0.45, Math.PI * 0.44);
    antL.position.set(-0.22, 0.05, 0.18);
    var antR = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.36, 4, 6), paleAnt);
    antR.rotation.set(0.25, -0.45, -Math.PI * 0.44);
    antR.position.set(0.22, 0.05, 0.18);
    pose.add(antL, antR);

    for (var s = -1; s <= 1; s += 2) {
      for (var leg = 0; leg < 3; leg++) {
        var lg = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.09, 4, 5), paleAnt);
        lg.rotation.z = s * 0.65;
        lg.position.set(s * 0.09, -0.09, 0.04 - leg * 0.07);
        pose.add(lg);
      }
    }

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, null, 0.22, -0.35, { pFinL: antL, pFinR: antR, finBaseZ: Math.PI * 0.44, finAmp: 0.18 })
    };
  }

  function createFlyingFishModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.56);
    var body = new THREE.Group();
    body.position.y = 0.25;
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -0.92;
    body.add(pose);

    var cobaltTop = toyMat(0x1d4ed8, 0.34);
    var silverBelly = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.26, metalness: 0.30, transparent: true, opacity: 1 });
    var wingCyan = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.22, roughness: 0.25, transparent: true, opacity: 0.88
    });

    var hull = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), cobaltTop);
    hull.scale.set(0.68, 0.82, 2.05);
    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), silverBelly);
    belly.position.set(0, -0.04, 0.02);
    belly.scale.set(0.65, 0.62, 1.92);
    pose.add(hull, belly);

    // Wide spreading glide wings (enlarged pectoral fins!)
    var wingL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), wingCyan);
    wingL.userData = { baseOpacity: 0.88 };
    wingL.scale.set(1.68, 0.08, 0.68);
    wingL.position.set(-0.30, 0.02, 0.06);
    wingL.rotation.set(0.08, 0.24, 0.14);
    var wingR = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), wingCyan);
    wingR.userData = { baseOpacity: 0.88 };
    wingR.scale.set(1.68, 0.08, 0.68);
    wingR.position.set(0.30, 0.02, 0.06);
    wingR.rotation.set(0.08, -0.24, -0.14);
    pose.add(wingL, wingR);

    for (var s = -1; s <= 1; s += 2) {
      var ey = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), glossToyEyeMat(0xffffff));
      ey.position.set(s * 0.082, 0.032, 0.22);
      var ep = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 7), glossToyEyeMat(0x0f172a));
      ep.position.set(s * 0.012, 0, 0.024);
      ey.add(ep);
      pose.add(ey);
    }

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.30);
    var botLobe = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 5), wingCyan);
    botLobe.userData = { baseOpacity: 0.88 };
    botLobe.scale.set(0.24, 1, 0.85);
    botLobe.position.set(0, -0.06, -0.06);
    botLobe.rotation.x = -0.82;
    var topLobe = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.12, 5), cobaltTop);
    topLobe.scale.set(0.24, 1, 0.85);
    topLobe.position.set(0, 0.045, -0.04);
    topLobe.rotation.x = -2.28;
    tailPivot.add(topLobe, botLobe);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0.25, -0.92, { pFinL: wingL, pFinR: wingR, finBaseZ: 0.14, finAmp: 0.22 })
    };
  }

  function createMahiMahiModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.62);
    var body = new THREE.Group();
    body.position.y = 0.24;
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -1.00;
    body.add(pose);

    var neonGreen = toyMat(0x22c55e, 0.34);
    var goldFlank = toyMat(0xfacc15, 0.36);
    var crestBlue = toyMat(0x0ea5e9, 0.36);

    // Sleek tapering body + iconic high blunt vertical bull forehead of a Mahi-Mahi!
    var hull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), neonGreen);
    hull.scale.set(0.58, 1.04, 1.98);
    var forehead = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), neonGreen);
    forehead.scale.set(0.56, 1.18, 0.82);
    forehead.position.set(0, 0.05, 0.24);
    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 10), goldFlank);
    belly.scale.set(0.60, 0.72, 1.65);
    belly.position.set(0, -0.05, 0.02);
    var crestFin = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.10, 0.56), crestBlue);
    crestFin.position.set(0, 0.195, -0.04);
    pose.add(hull, forehead, belly, crestFin);

    for (var s = -1; s <= 1; s += 2) {
      var ey = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), glossToyEyeMat(0xffffff));
      ey.position.set(s * 0.088, 0.055, 0.26);
      var ep = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 7), glossToyEyeMat(0x0f172a));
      ep.position.set(s * 0.012, 0, 0.024);
      ey.add(ep);
      pose.add(ey);
    }

    var pFinL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), goldFlank);
    pFinL.scale.set(1.05, 0.14, 0.55);
    pFinL.position.set(-0.11, -0.02, 0.12);
    pFinL.rotation.z = -0.35;
    var pFinR = pFinL.clone();
    pFinR.position.x = 0.11;
    pFinR.rotation.z = 0.35;
    pose.add(pFinL, pFinR);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.35);
    for (var f = -1; f <= 1; f += 2) {
      var fork = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.18, 5), goldFlank);
      fork.scale.set(0.24, 1, 0.85);
      fork.position.set(0, f * 0.075, -0.06);
      fork.rotation.x = f > 0 ? -2.28 : -0.86;
      tailPivot.add(fork);
    }
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0.24, -1.00, { pFinL: pFinL, pFinR: pFinR, finBaseZ: -0.35 })
    };
  }

  function createMarlinModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.66);
    var body = new THREE.Group();
    body.position.y = 0.25;
    root.add(body);
    var pose = new THREE.Group();
    pose.rotation.y = -1.04;
    body.add(pose);

    var cobalt = toyMat(0x1d4ed8, 0.34);
    var silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.32, transparent: true, opacity: 1 });
    var sailBlue = toyMat(0x2563eb, 0.38);

    var hull = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), cobalt);
    hull.scale.set(0.68, 0.86, 2.02);
    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 10), silverMat);
    belly.position.set(0, -0.05, 0.01);
    belly.scale.set(0.66, 0.62, 1.85);

    // Long sharp iconic Marlin sword-spear bill nose!
    var spearBill = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.42, 8), toyMat(0xf8fafc, 0.36));
    spearBill.rotation.x = Math.PI * 0.48;
    spearBill.position.set(0, 0.015, 0.50);

    // Tall swept Marlin sail dorsal crest
    var sailFin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), sailBlue);
    sailFin.scale.set(0.20, 1.0, 1.15);
    sailFin.position.set(0, 0.26, 0.04);
    sailFin.rotation.x = -0.32;
    pose.add(hull, belly, spearBill, sailFin);

    for (var st = 0; st < 4; st++) {
      var stripe = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.012, 6, 14), silverMat);
      stripe.scale.set(0.84, 1.02, 1);
      stripe.position.set(0, 0.01, 0.14 - st * 0.10);
      pose.add(stripe);
    }

    var pFinL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), cobalt);
    pFinL.scale.set(1.25, 0.12, 0.45);
    pFinL.position.set(-0.15, -0.04, 0.09);
    pFinL.rotation.z = -0.28;
    var pFinR = pFinL.clone();
    pFinR.position.x = 0.15;
    pFinR.rotation.z = 0.28;
    pose.add(pFinL, pFinR);

    for (var s = -1; s <= 1; s += 2) {
      var ey = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), glossToyEyeMat(0xffffff));
      ey.position.set(s * 0.098, 0.042, 0.26);
      var ep = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 7), glossToyEyeMat(0x0f172a));
      ep.position.set(s * 0.012, 0, 0.024);
      ey.add(ep);
      pose.add(ey);
    }

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.37);
    for (var f = -1; f <= 1; f += 2) {
      var fork = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.22, 6), sailBlue);
      fork.scale.set(0.24, 1, 0.85);
      fork.position.set(0, f * 0.09, -0.06);
      fork.rotation.x = f > 0 ? -2.28 : -0.86;
      tailPivot.add(fork);
    }
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0.25, -1.04, { pFinL: pFinL, pFinR: pFinR, finBaseZ: -0.28 })
    };
  }

  /* ================= MISSING MODEL FALLBACK & GRASSLAND SPECIES (LEVELS 2–7) ================= */

  function createMissingQuestionMarkModel(id, displayName) {
    var readable = displayName || String(id || 'unknown').replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    if (typeof console !== 'undefined' && typeof console.warn === 'function') {
      console.warn('[FoodChainModels] Missing 3D model for: ' + readable + ' (' + String(id) + ')');
    }
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    root.userData = { isMissingModelFallback: true, missingId: String(id), missingName: readable };

    var body = new THREE.Group();
    root.add(body);

    var slateMid = toyMat(0x94a3b8, 0.72);
    var slateDark = toyMat(0x475569, 0.78);
    var slateBase = toyMat(0x64748b, 0.82);

    var plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.05, 16), slateBase);
    plinth.position.y = 0.025;
    body.add(plinth);

    var markPivot = new THREE.Group();
    markPivot.position.y = 0.08;
    body.add(markPivot);

    var hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.11, 0.44, 0),
      new THREE.Vector3(-0.08, 0.56, 0),
      new THREE.Vector3(0.05, 0.58, 0),
      new THREE.Vector3(0.14, 0.48, 0),
      new THREE.Vector3(0.10, 0.36, 0),
      new THREE.Vector3(0.0, 0.28, 0),
      new THREE.Vector3(0.0, 0.19, 0)
    ]);
    var hookMesh = new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 22, 0.052, 10, false), slateMid);
    markPivot.add(hookMesh);

    var dot = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), slateDark);
    dot.position.set(0, 0.085, 0);
    markPivot.add(dot);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        markPivot.position.y = 0.08 + (calm ? 0 : Math.sin(time * 2.2) * 0.025);
        markPivot.rotation.y = calm ? 0 : Math.sin(time * 1.4) * 0.24;
        if (anim === 'hop') {
          body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.25;
        } else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 5.2)) * 0.16;
          markPivot.rotation.y = time * 2.6;
        } else if (anim === 'sad') {
          body.scale.set(1.06, 0.78, 1.06);
        }
      }
    };
  }

  /* ================= ACCURATE GLTF MODELS, RELATIVE SIZES & MAGNIFYING BUBBLE ================= */

  var GLB_SPECIES_SPECS = {
    grass: { url: 'assets/models/organisms/grass.glb', yaw: 0, showcaseYaw: 0, animStyle: 'plant', clusterGrass: true },
    tall_grass: { url: 'assets/models/organisms/tall_grass.glb', yaw: 0, showcaseYaw: 0, animStyle: 'plant', clusterTallGrass: true },
    acacia_tree: { url: 'assets/models/organisms/acacia_tree.glb', yaw: 0, showcaseYaw: 0, animStyle: 'plant', postScale: [1, 1.85, 1] },
    grasshopper: { url: 'assets/models/organisms/grasshopper.glb', yaw: Math.PI, showcaseYaw: -0.92, showcasePitch: -0.04, animStyle: 'insect' },
    beetle: { url: 'assets/models/organisms/beetle.glb', yaw: 0, showcaseYaw: -0.90, showcasePitch: 0.36, animStyle: 'insect' },
    frog: { url: 'assets/models/organisms/frog.glb', yaw: 0, showcaseYaw: -0.78, animStyle: 'rigged', idleClip: 'Frog_Idle', frogRecolor: true },
    shrew: { url: 'assets/models/organisms/shrew.glb', yaw: 0, showcaseYaw: -0.88, animStyle: 'mammal' },
    prairie_dog: { url: 'assets/models/organisms/prairie_dog.glb', yaw: Math.PI * 0.5, showcaseYaw: -0.74, animStyle: 'mammal', postScale: [1.14, 0.90, 1.12], prairieDogTail: true },
    snake: { url: 'assets/models/organisms/snake.glb', yaw: 0, showcaseYaw: -0.68, animStyle: 'snake' },
    red_tailed_hawk: { url: 'assets/models/organisms/red_tailed_hawk.glb', yaw: Math.PI * 0.5, showcaseYaw: -0.62, animStyle: 'bird' },
    black_footed_ferret: { url: 'assets/models/organisms/black_footed_ferret.glb', yaw: 0, showcaseYaw: -0.88, animStyle: 'mammal' },
    jackrabbit: { url: 'assets/models/organisms/jackrabbit.glb', yaw: 0, showcaseYaw: -0.84, animStyle: 'hoppy' },
    bobcat: { url: 'assets/models/organisms/bobcat.glb', yaw: 0, showcaseYaw: -0.84, animStyle: 'mammal' },
    coyote: { url: 'assets/models/organisms/coyote.glb', yaw: 0, showcaseYaw: -0.86, animStyle: 'mammal' },
    lion: { url: 'assets/models/organisms/lion.glb', yaw: 0, showcaseYaw: -0.86, animStyle: 'mammal' },
    hyena: { url: 'assets/models/organisms/hyena.glb', yaw: 0, showcaseYaw: -0.86, animStyle: 'mammal' },
    gray_wolf: { url: 'assets/models/organisms/gray_wolf.glb', yaw: 0, showcaseYaw: -0.86, animStyle: 'rigged', idleClip: 'Wolf_Idle' },
    golden_eagle: { url: 'assets/models/organisms/golden_eagle.glb', yaw: 0, showcaseYaw: -0.68, animStyle: 'bird' },
    giraffe: { url: 'assets/models/organisms/giraffe.glb', yaw: 0, showcaseYaw: -0.82, animStyle: 'tall_mammal' },
    bison: { url: 'assets/models/organisms/bison.glb', yaw: 0, showcaseYaw: -0.92, animStyle: 'mammal' }
  };

  var CUSTOM_ACCURATE_SPECIES = [
    'garter_snake',
    'wildflower_seeds',
    'clover',
    'meadowlark',
    'prairie_falcon'
  ];

  // World sizes calibrated against platform width (1.50 units):
  // tiny 65% (0.975), small 75% (1.125), plant/medium 90% (1.350), large 105% (1.575), giant 120% (1.800)
  var DEFAULT_RELATIVE_SIZES = {
    grass: 1.35, grasshopper: 0.975, frog: 1.125, snake: 1.35,
    shrew: 1.125, garter_snake: 1.35, red_tailed_hawk: 1.35,
    acacia_tree: 1.80, giraffe: 1.80, lion: 1.575, hyena: 1.575,
    wildflower_seeds: 1.35, prairie_dog: 1.125, black_footed_ferret: 1.35, coyote: 1.575,
    tall_grass: 1.35, bison: 1.80, gray_wolf: 1.575,
    clover: 1.35, beetle: 0.975, meadowlark: 1.125, prairie_falcon: 1.35,
    jackrabbit: 1.35, bobcat: 1.35, golden_eagle: 1.575
  };

  var parsedGltfCache = {};
  var inflightGltfLoads = {};
  var pendingGltfHydrations = {};
  var sharedGltfLoader = null;

  function getSpeciesSizeSpec(id) {
    if (typeof window !== 'undefined' && window.FoodChainConfig && window.FoodChainConfig.getSpeciesSizeInfo) {
      return window.FoodChainConfig.getSpeciesSizeInfo(id);
    }
    var sz = DEFAULT_RELATIVE_SIZES[id] || 1.35;
    return {
      tier: sz <= 1.0 ? 'tiny' : (sz <= 1.2 ? 'small' : (sz <= 1.4 ? 'medium' : (sz <= 1.65 ? 'large' : 'giant'))),
      size: sz,
      tinyAnimalBubble: false
    };
  }

  function srgbMat(hex, roughness) {
    var col = new THREE.Color(hex);
    if (typeof col.convertSRGBToLinear === 'function') col.convertSRGBToLinear();
    var m = new THREE.MeshStandardMaterial({
      color: col,
      roughness: roughness !== undefined ? roughness : 0.84,
      metalness: 0,
      flatShading: true,
      transparent: false,
      opacity: 1
    });
    m.userData = { baseOpacity: 1 };
    return m;
  }

  function addNaturalBeadEye(parent, x, y, z, radius, irisHex) {
    var r = radius || 0.016;
    var eyeCol = new THREE.Color(irisHex !== undefined ? irisHex : 0x111827);
    if (typeof eyeCol.convertSRGBToLinear === 'function') eyeCol.convertSRGBToLinear();
    var eyeM = new THREE.MeshStandardMaterial({
      color: eyeCol,
      roughness: 0.16,
      metalness: 0.04,
      transparent: false,
      opacity: 1
    });
    eyeM.userData = { baseOpacity: 1 };
    var shineM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 });
    shineM.userData = { baseOpacity: 0.88 };
    var geo = new THREE.SphereGeometry(r, 10, 8);
    var dotGeo = new THREE.SphereGeometry(r * 0.28, 6, 6);
    for (var s = -1; s <= 1; s += 2) {
      var eye = new THREE.Mesh(geo, eyeM);
      eye.position.set(s * x, y, z);
      var glint = new THREE.Mesh(dotGeo, shineM);
      glint.position.set(s * r * 0.18, r * 0.34, r * 0.68);
      eye.add(glint);
      parent.add(eye);
    }
  }

  function normalizeGroupToSize(group, targetSize) {
    group.updateMatrixWorld(true);
    var box = new THREE.Box3().setFromObject(group);
    var sz = new THREE.Vector3();
    var ctr = new THREE.Vector3();
    box.getSize(sz);
    box.getCenter(ctr);
    var maxDim = Math.max(sz.x, sz.y, sz.z, 0.001);
    var scale = (targetSize || 0.85) / maxDim;
    group.scale.multiplyScalar(scale);
    group.updateMatrixWorld(true);
    box.setFromObject(group);
    box.getCenter(ctr);
    group.position.x -= ctr.x;
    group.position.z -= ctr.z;
    group.position.y -= box.min.y;
    group.updateMatrixWorld(true);
    return group;
  }

  function wrapWithMagnifyingBubble(innerContent, displayName) {
    var bubbleWrap = new THREE.Group();
    bubbleWrap.name = 'magnifying_bubble_' + (displayName || 'tiny');
    bubbleWrap.userData.hasMagnifyingBubble = true;

    var padGeo = new THREE.CircleGeometry(0.24, 20);
    padGeo.rotateX(-Math.PI * 0.5);
    var padMat = new THREE.MeshBasicMaterial({ color: 0x0f291e, transparent: true, opacity: 0.18, depthWrite: false });
    padMat.userData = { baseOpacity: 0.18, isMagnifyingBubble: true };
    var pad = new THREE.Mesh(padGeo, padMat);
    pad.position.y = 0.004;
    pad.userData.isMagnifyingBubble = true;
    bubbleWrap.add(pad);

    var creatureHolder = new THREE.Group();
    creatureHolder.position.y = 0.105;
    creatureHolder.add(innerContent);
    creatureHolder.userData.isOrganismInner = true;
    bubbleWrap.add(creatureHolder);

    var lensCenterY = 0.275;
    var lensRadius = 0.260;
    var glassGeo = new THREE.SphereGeometry(lensRadius, 22, 18);
    var glassMat = new THREE.MeshStandardMaterial({
      color: 0xdff4ff,
      roughness: 0.12,
      metalness: 0.06,
      transparent: true,
      opacity: 0.19,
      depthWrite: false
    });
    glassMat.userData = { baseOpacity: 0.19, isMagnifyingBubble: true };
    var glassOrb = new THREE.Mesh(glassGeo, glassMat);
    glassOrb.position.y = lensCenterY;
    glassOrb.castShadow = false;
    glassOrb.receiveShadow = false;
    glassOrb.userData.isMagnifyingBubble = true;
    bubbleWrap.add(glassOrb);

    var framePivot = new THREE.Group();
    framePivot.position.set(0, lensCenterY, 0);
    framePivot.rotation.set(0.14, -0.22, 0);
    bubbleWrap.add(framePivot);

    var bezelMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.34,
      metalness: 0.55,
      transparent: true,
      opacity: 0.94
    });
    bezelMat.userData = { baseOpacity: 0.94, isMagnifyingBubble: true };
    var rim = new THREE.Mesh(new THREE.TorusGeometry(lensRadius + 0.014, 0.020, 10, 32), bezelMat);
    rim.castShadow = false;
    rim.userData.isMagnifyingBubble = true;
    framePivot.add(rim);

    var collarMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.65, transparent: false, opacity: 1 });
    collarMat.userData = { baseOpacity: 1, isMagnifyingBubble: true };
    var gripMat = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.66, metalness: 0.08, transparent: false, opacity: 1 });
    gripMat.userData = { baseOpacity: 1, isMagnifyingBubble: true };

    var handlePivot = new THREE.Group();
    handlePivot.rotation.z = -0.92;
    framePivot.add(handlePivot);

    var collar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.06, 10), collarMat);
    collar.position.y = -(lensRadius + 0.04);
    collar.userData.isMagnifyingBubble = true;
    handlePivot.add(collar);

    var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.16, 10), gripMat);
    handle.position.y = -(lensRadius + 0.13);
    handle.userData.isMagnifyingBubble = true;
    handlePivot.add(handle);

    var endCap = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), collarMat);
    endCap.position.y = -(lensRadius + 0.21);
    endCap.userData.isMagnifyingBubble = true;
    handlePivot.add(endCap);

    var glMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false });
    glMat.userData = { baseOpacity: 0.42, isMagnifyingBubble: true };
    var glintArc = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), glMat);
    glintArc.scale.set(1.3, 0.65, 0.55);
    glintArc.position.set(-0.11, 0.13, 0.20);
    glintArc.castShadow = false;
    glintArc.userData.isMagnifyingBubble = true;
    framePivot.add(glintArc);

    return bubbleWrap;
  }

  function cloneGltfScene(gltf) {
    var source = gltf.scene;
    var clone = source.clone(true);
    var sourceBones = [];
    var cloneBones = [];
    source.traverse(function (node) {
      if (node.isBone) sourceBones.push(node);
    });
    clone.traverse(function (node) {
      if (node.isBone) cloneBones.push(node);
    });
    var boneMap = {};
    for (var b = 0; b < sourceBones.length && b < cloneBones.length; b++) {
      boneMap[sourceBones[b].uuid] = cloneBones[b];
    }
    var sourceList = [];
    var cloneList = [];
    source.traverse(function (n) { sourceList.push(n); });
    clone.traverse(function (n) { cloneList.push(n); });
    for (var i = 0; i < cloneList.length; i++) {
      var cNode = cloneList[i];
      var sNode = sourceList[i];
      if (cNode.material) {
        if (Array.isArray(cNode.material)) {
          cNode.material = cNode.material.map(function (m) {
            var cm = m.clone();
            cm.userData = Object.assign({}, m.userData, { baseOpacity: cm.opacity !== undefined ? cm.opacity : 1 });
            return cm;
          });
        } else {
          var cm = cNode.material.clone();
          cm.userData = Object.assign({}, cNode.material.userData, { baseOpacity: cm.opacity !== undefined ? cm.opacity : 1 });
          cNode.material = cm;
        }
      }
      if (cNode.isSkinnedMesh && sNode && sNode.skeleton) {
        var mappedBones = [];
        for (var j = 0; j < sNode.skeleton.bones.length; j++) {
          var origBone = sNode.skeleton.bones[j];
          mappedBones.push(boneMap[origBone.uuid] || origBone);
        }
        cNode.bind(new THREE.Skeleton(mappedBones, sNode.skeleton.boneInverses.slice()), cNode.bindMatrix);
      }
    }
    return clone;
  }

  function applySpeciesPostProcess(id, spec, gltf) {
    var base = cloneGltfScene(gltf);

    if (spec.frogRecolor) {
      base.traverse(function (node) {
        if (node.isMesh && node.material) {
          var mats = Array.isArray(node.material) ? node.material : [node.material];
          for (var i = 0; i < mats.length; i++) {
            var m = mats[i];
            if (m.name === 'Green') {
              m.color.setHex(0x529b38).convertSRGBToLinear();
            } else if (m.name === 'Yellow') {
              m.color.setHex(0xeef1d2).convertSRGBToLinear();
            } else if (m.name === 'Red') {
              m.color.setHex(0xd49618).convertSRGBToLinear();
            }
          }
        }
      });
    }

    var holder = new THREE.Group();
    if (spec.clusterGrass) {
      var padMat = srgbMat(0x2f5a1e, 0.92);
      var pad = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 6), padMat);
      pad.scale.set(1.25, 0.16, 1.25);
      pad.position.y = 0.012;
      holder.add(pad);

      var gOffsets = [
        [0.0, 0.0, 0.0, 0.15, 1.08],
        [0.24, 0.0, 0.14, 2.25, 0.96],
        [-0.22, 0.0, 0.15, 4.35, 0.98],
        [0.18, 0.0, -0.20, 1.15, 0.94],
        [-0.20, 0.0, -0.18, 3.25, 0.92],
        [0.02, 0.0, 0.25, 5.20, 0.90]
      ];
      for (var gi = 0; gi < gOffsets.length; gi++) {
        var c = gi === 0 ? base : cloneGltfScene(gltf);
        c.position.set(gOffsets[gi][0], gOffsets[gi][1], gOffsets[gi][2]);
        c.rotation.y = gOffsets[gi][3];
        c.scale.setScalar(gOffsets[gi][4]);
        holder.add(c);
      }
      return { modelGroup: holder, mixer: null, animTarget: holder };
    }

    if (spec.clusterTallGrass) {
      var tgPad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.045, 9), srgbMat(0x3f6420, 0.90));
      tgPad.position.y = 0.022;
      holder.add(tgPad);
      var tgOffsets = [
        [0.0, 0.0, 0.0, 0.2, 1.05],
        [0.16, 0.0, 0.12, 1.7, 0.96],
        [-0.16, 0.0, 0.11, 3.3, 0.98],
        [0.03, 0.0, -0.16, 4.8, 0.94],
        [-0.18, 0.0, -0.12, 2.4, 0.90],
        [0.18, 0.0, -0.11, 5.6, 0.92],
        [0.0, 0.0, 0.18, 0.9, 0.91]
      ];
      for (var ti = 0; ti < tgOffsets.length; ti++) {
        var tc = ti === 0 ? base : cloneGltfScene(gltf);
        tc.position.set(tgOffsets[ti][0], tgOffsets[ti][1], tgOffsets[ti][2]);
        tc.rotation.y = tgOffsets[ti][3];
        tc.scale.setScalar(tgOffsets[ti][4]);
        holder.add(tc);
      }
      var outerBladeMat = srgbMat(0x528228, 0.80);
      for (var ob = 0; ob < 8; ob++) {
        var oAng = (ob / 8) * Math.PI * 2 + 0.2;
        var oBlade = new THREE.Mesh(createThinBladeGeometry(0.28, 0.042, 0.14), outerBladeMat);
        oBlade.position.set(Math.cos(oAng) * 0.20, 0.028, Math.sin(oAng) * 0.20);
        oBlade.rotation.y = oAng;
        oBlade.rotation.x = 0.42;
        holder.add(oBlade);
      }
      return { modelGroup: holder, mixer: null, animTarget: holder };
    }

    var oriented = new THREE.Group();
    if (spec.yaw) base.rotation.y = spec.yaw;
    if (spec.postScale) base.scale.multiply(new THREE.Vector3(spec.postScale[0], spec.postScale[1], spec.postScale[2]));
    oriented.add(base);

    if (spec.prairieDogTail) {
      oriented.updateMatrixWorld(true);
      var pb = new THREE.Box3().setFromObject(oriented);
      var pSz = new THREE.Vector3();
      var pCtr = new THREE.Vector3();
      pb.getSize(pSz);
      pb.getCenter(pCtr);
      var tailBaseMat = srgbMat(0x9e7d52, 0.84);
      var tailTipMat = srgbMat(0x1f1916, 0.82);
      var tailStalk = new THREE.Mesh(new THREE.CylinderGeometry(pSz.y * 0.028, pSz.y * 0.036, pSz.y * 0.09, 6), tailBaseMat);
      tailStalk.rotation.x = -Math.PI * 0.42;
      tailStalk.position.set(pCtr.x, pb.min.y + pSz.y * 0.14, pb.min.z + pSz.z * 0.04);
      oriented.add(tailStalk);
      var blackTip = new THREE.Mesh(new THREE.SphereGeometry(pSz.y * 0.032, 6, 5), tailTipMat);
      blackTip.scale.set(0.95, 1.25, 0.95);
      blackTip.rotation.x = -Math.PI * 0.42;
      blackTip.position.set(pCtr.x, pb.min.y + pSz.y * 0.155, pb.min.z - pSz.z * 0.01);
      oriented.add(blackTip);
    }

    holder.add(oriented);

    var mixer = null;
    if (spec.animStyle === 'rigged' && gltf.animations && gltf.animations.length > 0 && typeof THREE.AnimationMixer === 'function') {
      mixer = new THREE.AnimationMixer(base);
      var chosenClip = null;
      if (spec.idleClip) {
        for (var a = 0; a < gltf.animations.length; a++) {
          if (gltf.animations[a].name === spec.idleClip) {
            chosenClip = gltf.animations[a];
            break;
          }
        }
      }
      if (!chosenClip) {
        for (var a2 = 0; a2 < gltf.animations.length; a2++) {
          if (/idle/i.test(gltf.animations[a2].name)) {
            chosenClip = gltf.animations[a2];
            break;
          }
        }
      }
      if (!chosenClip) chosenClip = gltf.animations[0];
      if (chosenClip) {
        var action = mixer.clipAction(chosenClip);
        action.play();
        mixer.update(0.05);
      }
    }

    return { modelGroup: holder, mixer: mixer, animTarget: oriented };
  }

  function buildHydratedGlbInstance(id, gltf, displayName) {
    var spec = GLB_SPECIES_SPECS[id];
    var sizeInfo = getSpeciesSizeSpec(id);
    var built = applySpeciesPostProcess(id, spec, gltf);
    normalizeGroupToSize(built.modelGroup, sizeInfo.size);

    var faceGroup = new THREE.Group();
    var sy = spec.showcaseYaw !== undefined ? spec.showcaseYaw : (spec.animStyle === 'plant' ? 0 : -0.68);
    var sp = spec.showcasePitch || 0;
    faceGroup.rotation.set(sp, sy, 0);
    faceGroup.userData.baseShowcaseYaw = sy;
    faceGroup.userData.baseShowcasePitch = sp;
    faceGroup.add(built.modelGroup);
    built.modelGroup.userData.isOrganismInner = true;

    var finalNode = faceGroup;
    if (sp !== 0) {
      faceGroup.updateMatrixWorld(true);
      var tiltedBox = new THREE.Box3().setFromObject(faceGroup);
      if (tiltedBox.min.y < -0.004) {
        var groundWrap = new THREE.Group();
        groundWrap.position.y = -tiltedBox.min.y;
        groundWrap.add(faceGroup);
        finalNode = groundWrap;
      }
    }

    return {
      node: finalNode,
      faceGroup: faceGroup,
      mixer: built.mixer,
      animStyle: spec.animStyle,
      isTinyBubble: false
    };
  }

  function updateRealisticOrganismAnim(state, time, anim, animT, opts) {
    if (!state || !state.animRoot) return;
    var root = state.animRoot;
    var calm = opts && opts.reducedMotion;
    var dt = 0.016;
    if (state.prevTime !== undefined && time >= state.prevTime) {
      dt = Math.min(0.08, time - state.prevTime);
    }
    state.prevTime = time;

    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);

    if (state.mixer && !calm && anim !== 'sad') {
      state.mixer.update(dt * (anim === 'happy' ? 1.55 : 0.92));
    }

    var target = state.faceGroup || root;
    var baseYaw = (target.userData && typeof target.userData.baseShowcaseYaw === 'number')
      ? target.userData.baseShowcaseYaw
      : (state.animStyle === 'plant' ? 0 : -0.68);
    var basePitch = (target.userData && typeof target.userData.baseShowcasePitch === 'number')
      ? target.userData.baseShowcasePitch
      : 0;
    target.rotation.set(basePitch, baseYaw, 0);
    target.position.set(0, 0, 0);
    target.scale.set(1, 1, 1);

    if (state.animStyle === 'plant') {
      if (anim === 'idle') {
        target.rotation.z = calm ? 0 : Math.sin(time * 1.9) * 0.045;
        target.rotation.x = calm ? 0 : Math.cos(time * 1.4) * 0.025;
      } else if (anim === 'hop') {
        root.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.22;
      } else if (anim === 'happy') {
        root.position.y = Math.abs(Math.sin(time * 5.2)) * 0.14;
        target.scale.setScalar(1 + Math.sin(time * 7.0) * 0.04);
      } else if (anim === 'sad') {
        target.scale.set(1.06, 0.72, 1.06);
        target.rotation.z = 0.08;
      }
      return;
    }

    if (anim === 'idle') {
      if (!calm) {
        if (state.animStyle === 'snake') {
          target.rotation.y = baseYaw + (opts && opts.homeMode && typeof opts.lookX === 'number'
            ? opts.lookX * 0.28
            : Math.sin(time * 1.6) * 0.14);
          target.scale.y = 1 + Math.sin(time * 2.4) * 0.022;
        } else if (state.animStyle === 'bird') {
          target.rotation.y = baseYaw + Math.sin(time * 1.4) * 0.16;
          target.rotation.x = basePitch + Math.sin(time * 2.2) * 0.025;
          target.scale.y = 1 + Math.sin(time * 2.8) * 0.02;
        } else if (state.animStyle === 'insect') {
          target.rotation.y = baseYaw + Math.sin(time * 3.1) * 0.09;
          target.rotation.x = basePitch + Math.sin(time * 4.4) * 0.025;
        } else {
          target.scale.set(1 + Math.sin(time * 2.2) * 0.016, 1 + Math.sin(time * 2.2 + 0.6) * 0.022, 1);
          target.rotation.y = baseYaw + Math.sin(time * 1.15) * 0.10;
        }
      }
    } else if (anim === 'hop') {
      var jumpArc = Math.abs(Math.sin(animT * Math.PI * (state.animStyle === 'hoppy' || state.animStyle === 'rigged' ? 2 : 1)));
      root.position.y = jumpArc * (state.animStyle === 'bird' ? 0.28 : 0.26);
      target.rotation.x = basePitch - jumpArc * 0.10;
    } else if (anim === 'eat') {
      var bite = Math.max(0, Math.sin(animT * Math.PI * 3));
      target.rotation.x = basePitch + bite * 0.22;
      target.position.z = bite * 0.06;
    } else if (anim === 'happy') {
      root.position.y = Math.abs(Math.sin(time * 5.6)) * 0.18;
      target.rotation.y = baseYaw + Math.sin(time * 4.2) * 0.20;
    } else if (anim === 'sad') {
      target.scale.set(1.06, 0.72, 1.06);
      target.rotation.x = basePitch + 0.16;
    }
  }

  function requestSpeciesGlb(id) {
    var spec = GLB_SPECIES_SPECS[id];
    if (!spec) return Promise.resolve(null);
    if (parsedGltfCache[id]) return Promise.resolve(parsedGltfCache[id]);
    if (inflightGltfLoads[id]) return inflightGltfLoads[id];

    if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader !== 'function') {
      return Promise.resolve(null);
    }
    if (!sharedGltfLoader) sharedGltfLoader = new THREE.GLTFLoader();

    inflightGltfLoads[id] = new Promise(function (resolve) {
      sharedGltfLoader.load(
        resolveAssetUrl(spec.url),
        function (gltf) {
          parsedGltfCache[id] = gltf;
          delete inflightGltfLoads[id];
          var queue = pendingGltfHydrations[id];
          if (queue && queue.length) {
            delete pendingGltfHydrations[id];
            for (var q = 0; q < queue.length; q++) {
              try {
                queue[q](gltf);
              } catch (e) {}
            }
          }
          resolve(gltf);
        },
        undefined,
        function (err) {
          delete inflightGltfLoads[id];
          if (typeof console !== 'undefined' && console.warn) {
            console.warn('[FoodChainModels] Failed to load GLB for ' + id + ': ' + spec.url, err);
          }
          resolve(null);
        }
      );
    });
    return inflightGltfLoads[id];
  }

  function createGlbOrganismModel(id, displayName) {
    var root = new THREE.Group();
    root.name = 'org_' + id;
    var animRoot = new THREE.Group();
    root.add(animRoot);

    var state = {
      id: id,
      animRoot: animRoot,
      faceGroup: null,
      mixer: null,
      animStyle: GLB_SPECIES_SPECS[id].animStyle,
      currentOpacity: 1,
      prevTime: undefined
    };

    function mountGltf(gltf) {
      if (!gltf || !gltf.scene) return;
      while (animRoot.children.length > 0) animRoot.remove(animRoot.children[0]);
      var inst = buildHydratedGlbInstance(id, gltf, displayName);
      animRoot.add(inst.node);
      state.faceGroup = inst.faceGroup;
      state.mixer = inst.mixer;
      state.animStyle = inst.animStyle;
      prepShadows(root);
      if (state.currentOpacity !== 1) {
        setModelOpacity(root, state.currentOpacity);
      }
      root.userData.glbReady = true;
    }

    if (parsedGltfCache[id]) {
      mountGltf(parsedGltfCache[id]);
    } else {
      root.userData.glbReady = false;
      if (!pendingGltfHydrations[id]) pendingGltfHydrations[id] = [];
      pendingGltfHydrations[id].push(mountGltf);
      requestSpeciesGlb(id);
    }

    root.userData.modelState = state;
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        updateRealisticOrganismAnim(state, time, anim, animT, opts);
      }
    };
  }

  function preloadSpeciesAssets(speciesIds) {
    var list = speciesIds && speciesIds.length ? speciesIds : Object.keys(GLB_SPECIES_SPECS);
    var promises = [];
    for (var i = 0; i < list.length; i++) {
      if (GLB_SPECIES_SPECS[list[i]]) {
        promises.push(requestSpeciesGlb(list[i]));
      }
    }
    return Promise.all(promises);
  }

  function createGarterStripeTexture() {
    if (typeof document === 'undefined') return null;
    var cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 256;
    var c = cv.getContext('2d');
    if (!c) return null;

    c.fillStyle = '#1f2937';
    c.fillRect(0, 0, 512, 256);

    // Subtle olive-slate belly band + three bright yellow longitudinal stripes
    c.fillStyle = '#d9f99d';
    c.fillRect(0, 0, 512, 24);
    c.fillRect(0, 232, 512, 24);

    c.fillStyle = '#facc15';
    c.fillRect(0, 58, 512, 22);
    c.fillRect(0, 118, 512, 26);
    c.fillRect(0, 178, 512, 22);

    var tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, baseY, yawBase, opts) {
    var cfg = opts || {};
    var hopH = cfg.hopH || 0.36;
    return function (time, anim, animT, runOpts) {
      var calm = runOpts && runOpts.reducedMotion;
      body.position.set(0, baseY, 0);
      body.rotation.set(0, yawBase, 0);
      body.scale.set(1, 1, 1);
      if (headPivot) headPivot.rotation.set(0, 0, 0);
      if (tailPivot) tailPivot.rotation.set(cfg.tailRestX || 0, 0, 0);
      for (var li = 0; li < legs.length; li++) legs[li].rotation.x = 0;

      if (anim === 'idle') {
        body.position.y = baseY + (calm ? 0 : Math.sin(time * 2.4) * 0.012);
        if (headPivot) headPivot.rotation.y = calm ? 0 : Math.sin(time * 1.9) * 0.14;
        if (tailPivot) tailPivot.rotation.y = calm ? 0 : Math.sin(time * 4.4) * 0.24;
      } else if (anim === 'hop') {
        var b = calm ? 0.3 : Math.abs(Math.sin(animT * 6.5));
        body.position.y = baseY + b * hopH;
        body.rotation.x = -b * 0.14;
        for (var l2 = 0; l2 < legs.length; l2++) {
          legs[l2].rotation.x = Math.sin(animT * 10 + (l2 % 2) * Math.PI) * 0.42;
        }
      } else if (anim === 'eat') {
        var nod = calm ? 0.45 : Math.max(0, Math.sin(animT * 9.0));
        if (headPivot) headPivot.rotation.x = nod * 0.44;
        body.rotation.x = nod * 0.12;
      } else if (anim === 'happy') {
        var hb = calm ? 0.2 : Math.abs(Math.sin(time * 6.0));
        body.position.y = baseY + hb * 0.22;
        if (headPivot) headPivot.rotation.z = calm ? 0 : Math.sin(time * 5.2) * 0.14;
        if (tailPivot) tailPivot.rotation.y = calm ? 0 : Math.sin(time * 11) * 0.48;
      } else if (anim === 'sad') {
        body.position.y = baseY * 0.72;
        body.scale.set(1.06, 0.74, 1.06);
        if (headPivot) headPivot.rotation.x = 0.42;
      }
    };
  }

  function addQuadrupedLimbs(parent, matBody, matPaw, specs) {
    var legs = [];
    for (var i = 0; i < specs.length; i++) {
      var sp = specs[i];
      var piv = new THREE.Group();
      piv.position.set(sp.x, sp.y, sp.z);
      var col = new THREE.Mesh(new THREE.CapsuleGeometry(sp.r, sp.len, 6, 8), sp.legMat || matBody);
      col.position.y = -sp.len * 0.5;
      piv.add(col);
      var paw = new THREE.Mesh(new THREE.SphereGeometry(sp.r * 1.28, 10, 8), matPaw || matBody);
      paw.scale.set(1.05, 0.65, 1.32);
      paw.position.set(0, -sp.len - sp.r * 0.35, sp.r * 0.35);
      piv.add(paw);
      parent.add(piv);
      legs.push(piv);
    }
    return legs;
  }

  function addRaptorLegsAndFeet(parent, xOff, shinH, featherMat, talonMat) {
    for (var s = -1; s <= 1; s += 2) {
      var lx = s * xOff;
      var thigh = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), featherMat);
      thigh.scale.set(0.85, 1.32, 0.90);
      thigh.position.set(lx, shinH + 0.06, 0.01);
      parent.add(thigh);
      var shin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, shinH, 8), talonMat);
      shin.position.set(lx, shinH * 0.5 + 0.01, 0.02);
      parent.add(shin);
      var angles = [-0.45, 0, 0.45];
      for (var t = 0; t < angles.length; t++) {
        var toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.065, 4, 6), talonMat);
        toe.rotation.set(Math.PI * 0.5, 0, angles[t]);
        toe.position.set(lx + Math.sin(angles[t]) * 0.03, 0.014, 0.062);
        parent.add(toe);
      }
    }
  }

  function raptorBirdUpdate(root, body, posePivot, torsoPivot, headPivot, wings, baseY, baseYaw) {
    return function (time, anim, animT, opts) {
      var calm = opts && opts.reducedMotion;
      body.position.set(0, 0, 0);
      body.rotation.set(0, 0, 0);
      body.scale.set(1, 1, 1);
      posePivot.rotation.set(0, baseYaw, 0);
      torsoPivot.position.y = baseY;
      torsoPivot.rotation.set(0, 0, 0);
      headPivot.rotation.set(0, 0, 0);

      for (var i = 0; i < wings.length; i++) {
        var w = wings[i];
        if (anim === 'hop' || anim === 'eat') {
          w.piv.rotation.z = w.baseRz + w.side * (calm ? 0.15 : Math.sin((animT || time) * 14) * 0.40);
        } else if (anim === 'happy') {
          w.piv.rotation.z = w.baseRz + w.side * (calm ? 0.15 : Math.sin(time * 11) * 0.34);
        } else if (anim === 'sad') {
          w.piv.rotation.z = w.side * -0.40;
        } else {
          w.piv.rotation.z = w.baseRz + w.side * (calm ? 0 : Math.sin(time * 2.2) * 0.065);
        }
      }

      if (anim === 'hop') {
        body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.28;
      } else if (anim === 'eat') {
        torsoPivot.rotation.x = Math.sin(animT * 9.5) * 0.32;
      } else if (anim === 'happy') {
        body.position.y = Math.abs(Math.sin(time * 5.8)) * 0.18;
        headPivot.rotation.y = calm ? 0 : Math.sin(time * 4.0) * 0.18;
      } else if (anim === 'sad') {
        torsoPivot.position.y = baseY * 0.78;
        body.scale.set(1.04, 0.80, 1.04);
        headPivot.rotation.x = 0.42;
      }
    };
  }

  function createShrewModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.42);
    var body = new THREE.Group();
    body.position.y = 0.11;
    root.add(body);

    var brownCoat = toyMat(0x6b442a, 0.68);
    var tanBelly = toyMat(0xd6bfaa, 0.74);
    var nosePink = toyMat(0xf472b6, 0.48);

    var pose = new THREE.Group();
    pose.rotation.y = -0.38;
    body.add(pose);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), brownCoat);
    torso.scale.set(0.92, 0.76, 1.34);
    pose.add(torso);

    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), tanBelly);
    belly.scale.set(0.86, 0.56, 1.18);
    belly.position.set(0, -0.055, 0.02);
    pose.add(belly);

    // Distinct pointed head + signature long tapering proboscis nose
    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.03, 0.17);
    pose.add(headPivot);

    var cranium = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), brownCoat);
    cranium.scale.set(0.94, 0.84, 1.15);
    headPivot.add(cranium);

    var longNose = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.24, 12), brownCoat);
    longNose.rotation.x = Math.PI * 0.52;
    longNose.position.set(0, -0.015, 0.165);
    headPivot.add(longNose);

    var noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), nosePink);
    noseTip.position.set(0, -0.022, 0.282);
    headPivot.add(noseTip);

    for (var s = -1; s <= 1; s += 2) {
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), brownCoat);
      ear.scale.set(0.85, 0.95, 0.42);
      ear.position.set(s * 0.092, 0.065, -0.03);
      ear.rotation.y = s * 0.45;
      headPivot.add(ear);
    }
    addBigCartoonEyes(headPivot, 0.066, 0.032, 0.088, 0.034);

    // Long thin slender tail trailing crisply
    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.02, -0.22);
    var tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.04, 0.01, -0.14),
      new THREE.Vector3(0.09, 0.04, -0.28),
      new THREE.Vector3(0.06, 0.07, -0.38)
    ]);
    var tailMesh = new THREE.Mesh(createTaperedTubeGeometry(tailCurve, 16, 7, function (u) { return 0.018 * (1 - u * 0.58); }), nosePink);
    tailPivot.add(tailMesh);
    pose.add(tailPivot);

    var legs = addQuadrupedLimbs(pose, brownCoat, nosePink, [
      { x: -0.09, y: -0.04, z: 0.11, r: 0.024, len: 0.045 },
      { x: 0.09, y: -0.04, z: 0.11, r: 0.024, len: 0.045 },
      { x: -0.10, y: -0.04, z: -0.12, r: 0.028, len: 0.045 },
      { x: 0.10, y: -0.04, z: -0.12, r: 0.028, len: 0.045 }
    ]);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.11, -0.38, { hopH: 0.34 })
    };
  }

  function createGarterSnakeModel() {
    var root = new THREE.Group();
    var fitGroup = new THREE.Group();
    root.add(fitGroup);
    var body = new THREE.Group();
    fitGroup.add(body);

    var oliveCharcoal = srgbMat(0x2d3822, 0.72);
    var creamYellow = srgbMat(0xf7d024, 0.48);
    var paleBelly = srgbMat(0xd5dfc2, 0.74);

    var pts = [
      new THREE.Vector3(-0.34, 0.022, 0.20),
      new THREE.Vector3(-0.30, 0.032, -0.18),
      new THREE.Vector3(0.02, 0.044, -0.32),
      new THREE.Vector3(0.31, 0.055, -0.12),
      new THREE.Vector3(0.24, 0.068, 0.20),
      new THREE.Vector3(-0.08, 0.082, 0.24),
      new THREE.Vector3(-0.18, 0.125, -0.04),
      new THREE.Vector3(0.02, 0.195, -0.10),
      new THREE.Vector3(0.10, 0.265, 0.06),
      new THREE.Vector3(0.0, 0.305, 0.20)
    ];
    var curve = new THREE.CatmullRomCurve3(pts);
    var snakeRadius = function (u) {
      if (u < 0.16) return 0.014 + (u / 0.16) * 0.028;
      if (u < 0.74) return 0.042 + Math.sin(((u - 0.16) / 0.58) * Math.PI) * 0.009;
      return 0.044 - ((u - 0.74) / 0.26) * 0.012;
    };
    var tubeGeo = createTaperedTubeGeometry(curve, 60, 10, snakeRadius);
    body.add(new THREE.Mesh(tubeGeo, oliveCharcoal));

    // Three unbroken yellow longitudinal stripes extruded cleanly outside the coils (dorsal + left + right)
    var dorsalPts = [];
    var leftPts = [];
    var rightPts = [];
    var stripeSteps = 44;
    var upVec = new THREE.Vector3(0, 1, 0);
    for (var st = 0; st <= stripeSteps; st++) {
      var uPt = 0.06 + (st / stripeSteps) * 0.92;
      var p = curve.getPointAt(uPt);
      var tan = curve.getTangentAt(uPt).normalize();
      var side = new THREE.Vector3().crossVectors(upVec, tan);
      if (side.lengthSq() < 0.0001) side.set(1, 0, 0);
      side.normalize();
      var rad = snakeRadius(uPt);
      dorsalPts.push(new THREE.Vector3(p.x, p.y + rad * 0.92, p.z));
      leftPts.push(new THREE.Vector3(p.x + side.x * rad * 0.93, p.y + rad * 0.16, p.z + side.z * rad * 0.93));
      rightPts.push(new THREE.Vector3(p.x - side.x * rad * 0.93, p.y + rad * 0.16, p.z - side.z * rad * 0.93));
    }
    var stripeRadius = function (u) {
      return 0.005 + Math.sin(u * Math.PI) * 0.0055;
    };
    body.add(new THREE.Mesh(createTaperedTubeGeometry(new THREE.CatmullRomCurve3(dorsalPts), 52, 6, stripeRadius), creamYellow));
    body.add(new THREE.Mesh(createTaperedTubeGeometry(new THREE.CatmullRomCurve3(leftPts), 52, 5, function (u) { return stripeRadius(u) * 0.85; }), creamYellow));
    body.add(new THREE.Mesh(createTaperedTubeGeometry(new THREE.CatmullRomCurve3(rightPts), 52, 5, function (u) { return stripeRadius(u) * 0.85; }), creamYellow));

    var neckEnd = pts[pts.length - 1];
    var headPivot = new THREE.Group();
    headPivot.position.set(neckEnd.x, neckEnd.y, neckEnd.z - 0.008);

    var skull = new THREE.Mesh(new THREE.ConeGeometry(0.060, 0.170, 6), oliveCharcoal);
    skull.rotation.x = Math.PI * 0.5;
    skull.scale.set(1.06, 1.0, 0.64);
    skull.position.set(0, 0.006, 0.056);
    headPivot.add(skull);

    var jaw = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.155, 6), paleBelly);
    jaw.rotation.x = Math.PI * 0.5;
    jaw.scale.set(0.96, 1.0, 0.38);
    jaw.position.set(0, -0.014, 0.052);
    headPivot.add(jaw);

    var headStripe = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.007, 0.076), creamYellow);
    headStripe.position.set(0, 0.025, 0.024);
    headPivot.add(headStripe);

    addNaturalBeadEye(headPivot, 0.034, 0.011, 0.056, 0.011, 0xf5c42e);
    body.add(headPivot);

    fitGroup.userData.isOrganismInner = true;
    normalizeGroupToSize(fitGroup, getSpeciesSizeSpec('garter_snake').size);
    fitGroup.rotation.y = -0.62;
    prepShadows(root);

    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        headPivot.rotation.set(0.04, 0, 0);

        if (anim === 'idle') {
          headPivot.rotation.y = calm ? 0 : Math.sin(time * 1.9) * 0.18;
          headPivot.rotation.x = 0.04 + (calm ? 0 : Math.sin(time * 2.5) * 0.04);
        } else if (anim === 'hop') {
          body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.24;
        } else if (anim === 'eat') {
          headPivot.rotation.x = Math.max(0, Math.sin(animT * Math.PI * 3)) * 0.26;
        } else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 5.2)) * 0.16;
          headPivot.rotation.y = Math.sin(time * 4.5) * 0.22;
        } else if (anim === 'sad') {
          body.scale.set(1.05, 0.72, 1.05);
          headPivot.rotation.x = 0.34;
        }
      }
    };
  }

  function createRedTailedHawkModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);

    // Three-quarter angle so the broad brick-red tail fan, brown wings & hooked beak all read clearly
    var pose = new THREE.Group();
    pose.rotation.y = -0.58;
    body.add(pose);

    var hawkBrown = toyMat(0x5c361a, 0.58);
    var wingDark = toyMat(0x3f220f, 0.62);
    var wingMid = toyMat(0x7c4a26, 0.58);
    var chestCream = toyMat(0xfef3c7, 0.66);
    var chestStreak = toyMat(0x92400e, 0.64);
    var redTailMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, emissive: 0x7c2d12, emissiveIntensity: 0.22, roughness: 0.46, transparent: true, opacity: 1 });
    redTailMat.userData = { baseOpacity: 1 };
    var redTailBright = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.20, roughness: 0.46, transparent: true, opacity: 1 });
    redTailBright.userData = { baseOpacity: 1 };
    var browDark = toyMat(0x2e1709, 0.66);
    var goldBeak = toyMat(0xf59e0b, 0.36);

    addRaptorLegsAndFeet(pose, 0.09, 0.15, hawkBrown, goldBeak);

    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.42, 0);
    pose.add(torsoPivot);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.20, 16, 12), hawkBrown);
    torso.scale.set(0.88, 1.20, 0.94);
    torso.rotation.x = 0.22;
    torsoPivot.add(torso);

    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.168, 14, 12), chestCream);
    chest.scale.set(0.82, 1.12, 0.64);
    chest.position.set(0, -0.01, 0.096);
    torsoPivot.add(chest);

    for (var cb = 0; cb < 2; cb++) {
      var bar = new THREE.Mesh(new THREE.TorusGeometry(0.085 - cb * 0.01, 0.008, 6, 12, Math.PI * 0.56), chestStreak);
      bar.rotation.set(Math.PI * 0.54, 0, Math.PI * 0.22);
      bar.position.set(0, 0.035 - cb * 0.055, 0.166 - cb * 0.008);
      torsoPivot.add(bar);
    }

    // Large unmistakable brick-reddish fanned tail swept sideways & flared clearly beside the hawk
    var tailGroup = new THREE.Group();
    tailGroup.position.set(0.12, -0.11, -0.10);
    tailGroup.rotation.set(-0.24, -0.68, -0.18);
    for (var tf = -2; tf <= 2; tf++) {
      var fan = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), tf % 2 === 0 ? redTailBright : redTailMat);
      fan.scale.set(0.76, 0.17, 2.95);
      fan.rotation.y = tf * -0.22;
      fan.position.set(tf * 0.068, 0, -0.22);
      tailGroup.add(fan);
    }
    torsoPivot.add(tailGroup);

    var wings = [];
    for (var ws = -1; ws <= 1; ws += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(ws * 0.16, 0.12, -0.02);
      var w1 = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 10), wingDark);
      w1.scale.set(1.42, 0.22, 0.66);
      w1.position.set(ws * 0.20, 0, -0.04);
      w1.rotation.y = -ws * 0.24;
      wPiv.add(w1);
      var w2 = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), wingMid);
      w2.scale.set(1.36, 0.18, 0.54);
      w2.position.set(ws * 0.34, -0.02, -0.08);
      w2.rotation.y = -ws * 0.32;
      wPiv.add(w2);
      for (var pf = 0; pf < 3; pf++) {
        var fTip = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 6), wingDark);
        fTip.scale.set(1.55, 0.14, 0.34);
        fTip.position.set(ws * (0.44 + pf * 0.035), -0.02, -0.10 - pf * 0.035);
        fTip.rotation.y = -ws * (0.24 + pf * 0.12);
        wPiv.add(fTip);
      }
      wPiv.userData = { baseRz: ws * 0.42 };
      wPiv.rotation.z = wPiv.userData.baseRz;
      torsoPivot.add(wPiv);
      wings.push({ piv: wPiv, side: ws, baseRz: wPiv.userData.baseRz });
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.27, 0.075);
    torsoPivot.add(headPivot);

    headPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.142, 16, 12), hawkBrown));
    addBigCartoonEyes(headPivot, 0.082, 0.028, 0.102, 0.045);
    for (var eb = -1; eb <= 1; eb += 2) {
      var br = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.070, 4, 6), browDark);
      br.position.set(eb * 0.078, 0.072, 0.112);
      br.rotation.z = Math.PI * 0.5 + eb * 0.34;
      headPivot.add(br);
    }

    var beakCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0.12),
      new THREE.Vector3(0, 0.01, 0.21),
      new THREE.Vector3(0, -0.03, 0.248),
      new THREE.Vector3(0, -0.072, 0.232)
    ]);
    headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(beakCurve, 12, 0.030, 8, false), goldBeak));

    prepShadows(root);
    return {
      group: root,
      update: raptorBirdUpdate(root, body, pose, torsoPivot, headPivot, wings, 0.42, -0.58)
    };
  }

  function createAcaciaTreeModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);

    var trunkBark = toyMat(0x784523, 0.82);
    var goldGrass = toyMat(0xca8a04, 0.80);
    var oliveLeaf = toyMat(0x4d7c0f, 0.72);
    var brightLeaf = toyMat(0x65a30d, 0.68);
    var blossomGold = toyMat(0xfacc15, 0.56);

    var baseMound = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), goldGrass);
    baseMound.scale.set(1.22, 0.26, 1.22);
    baseMound.position.y = 0.03;
    body.add(baseMound);

    var trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(-0.04, 0.24, 0.02),
      new THREE.Vector3(0.03, 0.48, -0.01)
    ]);
    body.add(new THREE.Mesh(createTaperedTubeGeometry(trunkCurve, 14, 8, function (u) { return 0.068 - u * 0.024; }), trunkBark));

    var forkPts = [
      [new THREE.Vector3(0.02, 0.44, 0), new THREE.Vector3(-0.22, 0.66, 0.06)],
      [new THREE.Vector3(0.02, 0.45, 0), new THREE.Vector3(0.24, 0.65, -0.05)],
      [new THREE.Vector3(0.02, 0.46, 0), new THREE.Vector3(0.0, 0.70, 0.14)]
    ];
    for (var fp = 0; fp < forkPts.length; fp++) {
      var br = new THREE.CatmullRomCurve3(forkPts[fp]);
      body.add(new THREE.Mesh(new THREE.TubeGeometry(br, 8, 0.028, 7, false), trunkBark));
    }

    // Wide flat-topped signature savanna umbrella tiers
    var canopy = new THREE.Group();
    body.add(canopy);
    var crowns = [
      [0, 0.72, 0, 0.44, 0.14, 0.36, oliveLeaf],
      [-0.20, 0.68, 0.05, 0.28, 0.11, 0.24, brightLeaf],
      [0.22, 0.67, -0.04, 0.27, 0.11, 0.23, brightLeaf],
      [0.02, 0.78, 0.02, 0.24, 0.09, 0.20, brightLeaf]
    ];
    for (var ci = 0; ci < crowns.length; ci++) {
      var cd = crowns[ci];
      var dome = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), cd[6]);
      dome.scale.set(cd[3], cd[4], cd[5]);
      dome.position.set(cd[0], cd[1], cd[2]);
      canopy.add(dome);
    }
    for (var bl = 0; bl < 5; bl++) {
      var ang = (bl / 5) * Math.PI * 2;
      var puff = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), blossomGold);
      puff.position.set(Math.cos(ang) * 0.24, 0.78, Math.sin(ang) * 0.18);
      canopy.add(puff);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        canopy.rotation.z = calm ? 0 : Math.sin(time * 1.9) * 0.04;
        if (anim === 'hop') {
          body.scale.set(0.95, 1.08 + Math.sin(animT * Math.PI) * 0.10, 0.95);
        } else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 5.2)) * 0.14;
        } else if (anim === 'sad') {
          body.scale.set(1.08, 0.68, 1.08);
        }
      }
    };
  }

  function createGiraffeModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.42);
    var body = new THREE.Group();
    body.position.y = 0.28;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.74;
    body.add(pose);

    var goldCoat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x92400e, emissiveIntensity: 0.18, roughness: 0.56, transparent: true, opacity: 1 });
    goldCoat.userData = { baseOpacity: 1 };
    var spotBrown = toyMat(0x78350f, 0.64);
    var creamMuzzle = toyMat(0xfef3c7, 0.70);
    var hoofDark = toyMat(0x451a03, 0.70);

    var legs = addQuadrupedLimbs(pose, goldCoat, hoofDark, [
      { x: -0.095, y: -0.04, z: 0.13, r: 0.032, len: 0.22 },
      { x: 0.095, y: -0.04, z: 0.13, r: 0.032, len: 0.22 },
      { x: -0.095, y: -0.04, z: -0.14, r: 0.032, len: 0.22 },
      { x: 0.095, y: -0.04, z: -0.14, r: 0.032, len: 0.22 }
    ]);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), goldCoat);
    torso.scale.set(0.84, 0.88, 1.34);
    pose.add(torso);

    var bodySpots = [
      [-0.12, 0.05, 0.06, 0.056], [0.12, 0.04, -0.05, 0.054],
      [-0.11, -0.01, -0.10, 0.052], [0.11, 0.08, 0.10, 0.048], [0, 0.14, -0.04, 0.046]
    ];
    for (var s = 0; s < bodySpots.length; s++) {
      var bs = bodySpots[s];
      var pat = new THREE.Mesh(new THREE.SphereGeometry(bs[3], 8, 6), spotBrown);
      pat.scale.set(0.68, 1, 1);
      pat.position.set(bs[0], bs[1], bs[2]);
      pose.add(pat);
    }

    var neckPivot = new THREE.Group();
    neckPivot.position.set(0, 0.08, 0.14);
    neckPivot.rotation.x = 0.22;
    pose.add(neckPivot);

    var neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.36, 8, 12), goldCoat);
    neck.position.set(0, 0.21, 0.02);
    neckPivot.add(neck);

    for (var ns = 0; ns < 3; ns++) {
      var nSpot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), spotBrown);
      nSpot.position.set((ns % 2 === 0 ? -1 : 1) * 0.052, 0.11 + ns * 0.11, 0.03);
      neckPivot.add(nSpot);
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.44, 0.05);
    neckPivot.add(headPivot);

    var skull = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), goldCoat);
    skull.scale.set(0.86, 0.84, 1.18);
    headPivot.add(skull);

    var muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), creamMuzzle);
    muzzle.scale.set(0.88, 0.72, 1.12);
    muzzle.position.set(0, -0.025, 0.105);
    headPivot.add(muzzle);

    for (var h = -1; h <= 1; h += 2) {
      var ossi = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.020, 0.085, 6), spotBrown);
      ossi.position.set(h * 0.038, 0.095, -0.02);
      var knob = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), spotBrown);
      knob.position.y = 0.048;
      ossi.add(knob);
      headPivot.add(ossi);

      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.040, 8, 6), goldCoat);
      ear.scale.set(1.25, 0.45, 0.65);
      ear.position.set(h * 0.095, 0.045, -0.03);
      ear.rotation.z = h * 0.35;
      headPivot.add(ear);
    }
    addBigCartoonEyes(headPivot, 0.062, 0.028, 0.072, 0.036);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.04, -0.22);
    var tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.18, 6), goldCoat);
    tStem.position.y = -0.09;
    var tTuft = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), spotBrown);
    tTuft.position.y = -0.18;
    tailPivot.add(tStem, tTuft);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.28, -0.62, { hopH: 0.32 })
    };
  }

  function createLionModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.21;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.32;
    body.add(pose);

    var lionGold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.18, roughness: 0.56, transparent: true, opacity: 1 });
    lionGold.userData = { baseOpacity: 1 };
    var maneBrown = toyMat(0x7c2d12, 0.68);
    var creamMuze = toyMat(0xfef3c7, 0.70);
    var pinkNose = toyMat(0xf43f5e, 0.48);

    var legs = addQuadrupedLimbs(pose, lionGold, creamMuze, [
      { x: -0.12, y: -0.05, z: 0.14, r: 0.046, len: 0.13 },
      { x: 0.12, y: -0.05, z: 0.14, r: 0.046, len: 0.13 },
      { x: -0.12, y: -0.05, z: -0.14, r: 0.048, len: 0.13 },
      { x: 0.12, y: -0.05, z: -0.14, r: 0.048, len: 0.13 }
    ]);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), lionGold);
    torso.scale.set(0.92, 0.88, 1.32);
    pose.add(torso);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.14, 0.22);
    pose.add(headPivot);

    // Rich scalloped radial mane ring
    for (var m = 0; m < 10; m++) {
      var a = (m / 10) * Math.PI * 2;
      var puff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), maneBrown);
      puff.position.set(Math.cos(a) * 0.155, Math.sin(a) * 0.155, -0.02);
      headPivot.add(puff);
    }
    var maneBack = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), maneBrown);
    maneBack.scale.set(1.05, 1.05, 0.82);
    maneBack.position.set(0, 0, -0.055);
    headPivot.add(maneBack);

    var face = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), lionGold);
    face.scale.set(0.98, 0.94, 0.96);
    face.position.z = 0.04;
    headPivot.add(face);

    var muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), creamMuze);
    muzzle.scale.set(1.12, 0.72, 0.86);
    muzzle.position.set(0, -0.048, 0.145);
    headPivot.add(muzzle);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), pinkNose);
    nose.position.set(0, -0.015, 0.205);
    headPivot.add(nose);

    for (var e = -1; e <= 1; e += 2) {
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), lionGold);
      ear.position.set(e * 0.125, 0.145, 0.02);
      headPivot.add(ear);
    }
    addBigCartoonEyes(headPivot, 0.068, 0.042, 0.138, 0.044);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.04, -0.26);
    var tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, -0.04, -0.10),
      new THREE.Vector3(0.12, 0.08, -0.18)
    ]);
    tailPivot.add(new THREE.Mesh(new THREE.TubeGeometry(tCurve, 10, 0.022, 6, false), lionGold));
    var tBrush = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), maneBrown);
    tBrush.position.set(0.12, 0.09, -0.19);
    tailPivot.add(tBrush);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.21, -0.32)
    };
  }

  function createHyenaModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.21;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.58;
    body.add(pose);

    var tanCoat = new THREE.MeshStandardMaterial({ color: 0xc89a66, emissive: 0x5c361a, emissiveIntensity: 0.12, roughness: 0.64, transparent: true, opacity: 1 });
    tanCoat.userData = { baseOpacity: 1 };
    var spotDark = toyMat(0x1f2937, 0.66);
    var darkMuzzle = toyMat(0x3f2e22, 0.64);

    // Tall front shoulders & lower hindquarters give the classic sloped hyena silhouette
    var legs = addQuadrupedLimbs(pose, tanCoat, spotDark, [
      { x: -0.11, y: 0.01, z: 0.14, r: 0.036, len: 0.18 },
      { x: 0.11, y: 0.01, z: 0.14, r: 0.036, len: 0.18 },
      { x: -0.10, y: -0.05, z: -0.15, r: 0.034, len: 0.12 },
      { x: 0.10, y: -0.05, z: -0.15, r: 0.034, len: 0.12 }
    ]);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.20, 16, 12), tanCoat);
    torso.scale.set(0.86, 0.90, 1.28);
    torso.rotation.x = 0.18;
    pose.add(torso);

    var spotOffsets = [
      [-0.14, 0.06, 0.06, 0.038], [-0.13, -0.02, -0.08, 0.034],
      [0.14, 0.05, 0.04, 0.036], [0.13, 0.0, -0.10, 0.034], [0, 0.14, -0.06, 0.032]
    ];
    for (var s = 0; s < spotOffsets.length; s++) {
      var sp = spotOffsets[s];
      var dot = new THREE.Mesh(new THREE.SphereGeometry(sp[3], 8, 6), spotDark);
      dot.position.set(sp[0], sp[1], sp[2]);
      pose.add(dot);
    }

    // Scruffy dark dorsal neck crest
    for (var cr = 0; cr < 4; cr++) {
      var tuft = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.095, 6), spotDark);
      tuft.position.set(0, 0.18 - cr * 0.015, 0.14 - cr * 0.09);
      tuft.rotation.x = -0.35;
      pose.add(tuft);
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.16, 0.22);
    pose.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.142, 14, 12), tanCoat);
    head.scale.set(0.95, 0.90, 1.05);
    headPivot.add(head);

    var muz = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), darkMuzzle);
    muz.scale.set(0.86, 0.72, 1.15);
    muz.position.set(0, -0.032, 0.13);
    headPivot.add(muz);

    for (var e = -1; e <= 1; e += 2) {
      var bigEar = new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 8), tanCoat);
      bigEar.scale.set(0.85, 1.25, 0.35);
      bigEar.position.set(e * 0.105, 0.135, -0.01);
      bigEar.rotation.z = -e * 0.22;
      headPivot.add(bigEar);
    }
    addBigCartoonEyes(headPivot, 0.064, 0.035, 0.115, 0.042);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.02, -0.24);
    var tBush = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.13, 6, 8), spotDark);
    tBush.rotation.x = 0.75;
    tBush.position.set(0, -0.05, -0.06);
    tailPivot.add(tBush);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.21, -0.58)
    };
  }

  function createWildflowerSeedsModel() {
    var root = new THREE.Group();
    var fitGroup = new THREE.Group();
    root.add(fitGroup);
    var body = new THREE.Group();
    fitGroup.add(body);

    var loamMat = srgbMat(0x4a311c, 0.90);
    var basalGreen = srgbMat(0x286928, 0.80);
    var stemGreen = srgbMat(0x558214, 0.78);
    var seedHull = srgbMat(0x452a14, 0.76);
    var pappusCore = srgbMat(0xa89f91, 0.82);
    var puffColor = new THREE.Color(0xf4f7fa).convertSRGBToLinear();
    var puffCoreMat = new THREE.MeshStandardMaterial({ color: puffColor, roughness: 0.72, metalness: 0, flatShading: false, transparent: true, opacity: 0.38, depthWrite: false });
    puffCoreMat.userData = { baseOpacity: 0.38 };
    var puffWhite = new THREE.MeshStandardMaterial({ color: puffColor, roughness: 0.65, metalness: 0, flatShading: true, transparent: true, opacity: 0.90 });
    puffWhite.userData = { baseOpacity: 0.90 };
    var bloomYellow = srgbMat(0xe6b410, 0.64);
    var stalkMat = srgbMat(0xd6d3d1, 0.72);

    var mound = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.27, 0.052, 8), loamMat);
    mound.position.y = 0.025;
    body.add(mound);

    for (var b = 0; b < 12; b++) {
      var ring2 = b >= 6 ? 1 : 0;
      var ang = ((b % 6) / 6) * Math.PI * 2 + ring2 * 0.52;
      var rad = ring2 ? 0.13 : 0.075;
      var blade = new THREE.Mesh(createThinBladeGeometry(0.29 - ring2 * 0.03, 0.056, 0.16), basalGreen);
      blade.position.set(Math.cos(ang) * rad, 0.040, Math.sin(ang) * rad);
      blade.rotation.y = ang;
      blade.rotation.x = ring2 ? 0.68 : 0.50;
      body.add(blade);
    }

    var swayGroup = new THREE.Group();
    body.add(swayGroup);

    var puffGlobes = [
      { x: -0.05, z: 0.03, h: 0.44, r: 0.135, tilt: 0.05 },
      { x: 0.09, z: -0.08, h: 0.34, r: 0.105, tilt: -0.10 }
    ];
    for (var pg = 0; pg < puffGlobes.length; pg++) {
      var pCfg = puffGlobes[pg];
      var mainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.016, pCfg.h, 6), stemGreen);
      mainStem.position.set(pCfg.x, pCfg.h * 0.5 + 0.02, pCfg.z);
      mainStem.rotation.z = pCfg.tilt;
      swayGroup.add(mainStem);

      var seedGlobeGroup = new THREE.Group();
      seedGlobeGroup.position.set(pCfg.x - Math.sin(pCfg.tilt) * pCfg.h * 0.5, pCfg.h + 0.02, pCfg.z);
      swayGroup.add(seedGlobeGroup);

      var receptacle = new THREE.Mesh(new THREE.SphereGeometry(pCfg.r * 0.30, 7, 6), pappusCore);
      seedGlobeGroup.add(receptacle);

      var auraDome = new THREE.Mesh(new THREE.SphereGeometry(pCfg.r, 14, 12), puffCoreMat);
      auraDome.castShadow = false;
      seedGlobeGroup.add(auraDome);

      var spokes = pg === 0 ? 28 : 20;
      for (var di = 0; di < spokes; di++) {
        var phi = Math.acos(1 - (2 * (di + 0.5)) / spokes);
        var theta = Math.PI * (1 + Math.sqrt(5)) * di;
        var dv = new THREE.Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)).normalize();
        var spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0032, pCfg.r * 0.78, 4), stalkMat);
        spoke.position.copy(dv).multiplyScalar(pCfg.r * 0.55);
        spoke.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv);
        seedGlobeGroup.add(spoke);

        var achene = new THREE.Mesh(new THREE.ConeGeometry(0.0065, 0.022, 4), seedHull);
        achene.position.copy(dv).multiplyScalar(pCfg.r * 0.36);
        achene.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv);
        seedGlobeGroup.add(achene);

        var tufty = new THREE.Mesh(new THREE.IcosahedronGeometry(pCfg.r * 0.16, 0), puffWhite);
        tufty.position.copy(dv).multiplyScalar(pCfg.r * 0.94);
        seedGlobeGroup.add(tufty);
      }
    }

    var flSpecs = [
      { x: 0.13, z: 0.06, h: 0.27, rz: -0.16, r: 0.064 },
      { x: -0.15, z: -0.05, h: 0.23, rz: 0.20, r: 0.056 }
    ];
    for (var fi = 0; fi < flSpecs.length; fi++) {
      var fl = flSpecs[fi];
      var flStem = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.014, fl.h, 6), stemGreen);
      flStem.position.set(fl.x, fl.h * 0.5 + 0.02, fl.z);
      flStem.rotation.z = fl.rz;
      swayGroup.add(flStem);

      var flHead = new THREE.Mesh(new THREE.CylinderGeometry(fl.r, fl.r * 0.45, 0.038, 9), bloomYellow);
      flHead.position.set(fl.x - Math.sin(fl.rz) * fl.h * 0.5, fl.h + 0.025, fl.z);
      flHead.rotation.z = fl.rz * 1.4;
      swayGroup.add(flHead);
    }

    for (var sd = 0; sd < 7; sd++) {
      var sa = sd * 0.90 + 0.3;
      var seedMesh = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.048, 5), seedHull);
      seedMesh.rotation.set(Math.PI * 0.44, 0, sa);
      seedMesh.position.set(Math.cos(sa) * 0.145, 0.052, Math.sin(sa) * 0.145);
      body.add(seedMesh);
    }

    fitGroup.userData.isOrganismInner = true;
    normalizeGroupToSize(fitGroup, getSpeciesSizeSpec('wildflower_seeds').size);
    prepShadows(root);

    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        swayGroup.rotation.z = calm ? 0 : Math.sin(time * 2.0) * 0.055;
        if (anim === 'hop') body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.20;
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 5.2)) * 0.14;
        else if (anim === 'sad') body.scale.set(1.06, 0.68, 1.06);
      }
    };
  }

  function createPrairieDogModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    body.position.y = 0.04;
    root.add(body);

    var sandTan = toyMat(0xd6ad74, 0.68);
    var creamFront = toyMat(0xfef3c7, 0.72);
    var pawDark = toyMat(0x57534e, 0.68);

    // Upright standing "sentinel" ground squirrel posture
    var hips = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), sandTan);
    hips.scale.set(0.92, 1.24, 0.88);
    hips.position.y = 0.18;
    body.add(hips);

    var tummy = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), creamFront);
    tummy.scale.set(0.86, 1.16, 0.62);
    tummy.position.set(0, 0.18, 0.095);
    body.add(tummy);

    for (var s = -1; s <= 1; s += 2) {
      var foot = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 6), sandTan);
      foot.scale.set(0.85, 0.55, 1.45);
      foot.position.set(s * 0.088, 0.015, 0.09);
      body.add(foot);

      var arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.075, 4, 6), sandTan);
      arm.position.set(s * 0.092, 0.21, 0.13);
      arm.rotation.set(0.65, 0, -s * 0.35);
      body.add(arm);
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.40, 0.02);
    body.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.138, 14, 12), sandTan);
    head.scale.set(0.98, 0.92, 1.02);
    headPivot.add(head);

    var cheeks = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), creamFront);
    cheeks.scale.set(1.12, 0.72, 0.85);
    cheeks.position.set(0, -0.04, 0.085);
    headPivot.add(cheeks);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), pawDark);
    nose.position.set(0, -0.012, 0.145);
    headPivot.add(nose);

    for (var er = -1; er <= 1; er += 2) {
      var stubEar = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), sandTan);
      stubEar.scale.set(0.75, 0.88, 0.5);
      stubEar.position.set(er * 0.118, 0.068, -0.01);
      headPivot.add(stubEar);
    }
    addBigCartoonEyes(headPivot, 0.065, 0.028, 0.112, 0.040);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.06, -0.14);
    var tailTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.085, 4, 6), pawDark);
    tailTip.rotation.x = 1.05;
    tailTip.position.set(0, 0.03, -0.05);
    tailPivot.add(tailTip);
    body.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0.04, 0);
        body.scale.set(1, 1, 1);
        headPivot.rotation.set(0, 0, 0);
        if (anim === 'idle') {
          headPivot.rotation.y = calm ? 0 : Math.sin(time * 2.2) * 0.35;
          tailPivot.rotation.y = calm ? 0 : Math.sin(time * 5.0) * 0.25;
        } else if (anim === 'hop') {
          body.position.y = 0.04 + Math.abs(Math.sin(animT * 6.5)) * 0.35;
        } else if (anim === 'eat') {
          headPivot.rotation.x = Math.sin(animT * 10) * 0.35;
        } else if (anim === 'happy') {
          body.position.y = 0.04 + Math.abs(Math.sin(time * 6.0)) * 0.22;
        } else if (anim === 'sad') {
          body.scale.set(1.08, 0.72, 1.08);
          headPivot.rotation.x = 0.45;
        }
      }
    };
  }

  function createBlackFootedFerretModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.14;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.36;
    body.add(pose);

    var creamFur = toyMat(0xf5e6c8, 0.66);
    var jetBlack = toyMat(0x1e293b, 0.64);
    var pinkNose = toyMat(0xf472b6, 0.48);

    // Jet-black socks ("Black-Footed") grounded at y = 0
    var legs = addQuadrupedLimbs(pose, jetBlack, jetBlack, [
      { x: -0.09, y: -0.03, z: 0.16, r: 0.032, len: 0.085 },
      { x: 0.09, y: -0.03, z: 0.16, r: 0.032, len: 0.085 },
      { x: -0.09, y: -0.03, z: -0.16, r: 0.032, len: 0.085 },
      { x: 0.09, y: -0.03, z: -0.16, r: 0.032, len: 0.085 }
    ]);

    var spineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.01, -0.22),
      new THREE.Vector3(0, 0.04, -0.06),
      new THREE.Vector3(0, 0.05, 0.10),
      new THREE.Vector3(0, 0.11, 0.24)
    ]);
    pose.add(new THREE.Mesh(createTaperedTubeGeometry(spineCurve, 22, 12, function (u) {
      return 0.085 + Math.sin(u * Math.PI) * 0.038;
    }), creamFur));

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.13, 0.26);
    pose.add(headPivot);

    var skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), creamFur);
    skull.scale.set(0.95, 0.85, 1.15);
    headPivot.add(skull);

    // Unmistakable black bandit eye mask!
    var mask = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.115, 6, 8), jetBlack);
    mask.rotation.z = Math.PI * 0.5;
    mask.scale.set(1, 1, 0.72);
    mask.position.set(0, 0.024, 0.095);
    headPivot.add(mask);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), pinkNose);
    nose.position.set(0, -0.018, 0.132);
    headPivot.add(nose);

    for (var er = -1; er <= 1; er += 2) {
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), creamFur);
      ear.scale.set(0.9, 1.0, 0.45);
      ear.position.set(er * 0.085, 0.082, -0.02);
      headPivot.add(ear);
    }
    addBigCartoonEyes(headPivot, 0.052, 0.026, 0.115, 0.034);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.0, -0.24);
    var tailBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.14, 6, 8), creamFur);
    tailBase.rotation.x = 1.28;
    tailBase.position.set(0, 0.02, -0.07);
    var tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.040, 8, 6), jetBlack);
    tailTip.scale.set(0.85, 0.85, 1.4);
    tailTip.position.set(0, 0.05, -0.17);
    tailPivot.add(tailBase, tailTip);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.14, -0.36)
    };
  }

  function createCoyoteModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.21;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.56;
    body.add(pose);

    var grizzleCoat = toyMat(0x9c8f84, 0.64);
    var rufousTan = new THREE.MeshStandardMaterial({ color: 0xc2763c, emissive: 0x6b2f0e, emissiveIntensity: 0.12, roughness: 0.64, transparent: true, opacity: 1 });
    rufousTan.userData = { baseOpacity: 1 };
    var whiteChest = toyMat(0xf5f5f4, 0.72);
    var darkTip = toyMat(0x1f2937, 0.70);

    var legs = addQuadrupedLimbs(pose, rufousTan, darkTip, [
      { x: -0.095, y: -0.04, z: 0.14, r: 0.032, len: 0.14 },
      { x: 0.095, y: -0.04, z: 0.14, r: 0.032, len: 0.14 },
      { x: -0.095, y: -0.04, z: -0.14, r: 0.032, len: 0.14 },
      { x: 0.095, y: -0.04, z: -0.14, r: 0.032, len: 0.14 }
    ]);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), grizzleCoat);
    torso.scale.set(0.84, 0.88, 1.32);
    pose.add(torso);

    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), whiteChest);
    chest.scale.set(0.86, 0.92, 0.78);
    chest.position.set(0, -0.02, 0.14);
    pose.add(chest);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.14, 0.21);
    pose.add(headPivot);

    headPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.128, 14, 12), grizzleCoat));
    var snout = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.165, 10), rufousTan);
    snout.rotation.x = Math.PI * 0.5;
    snout.position.set(0, -0.025, 0.145);
    headPivot.add(snout);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), darkTip);
    nose.position.set(0, -0.022, 0.228);
    headPivot.add(nose);

    for (var e = -1; e <= 1; e += 2) {
      var ear = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.13, 8), rufousTan);
      ear.position.set(e * 0.072, 0.14, -0.01);
      ear.rotation.z = -e * 0.18;
      headPivot.add(ear);
    }
    addBigCartoonEyes(headPivot, 0.060, 0.032, 0.098, 0.038);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.01, -0.23);
    var tBrush = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 6, 8), grizzleCoat);
    tBushRot(tBrush, 0.78);
    tBrush.position.set(0, -0.06, -0.08);
    var tEnd = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 6), darkTip);
    tEnd.position.set(0, -0.12, -0.17);
    tailPivot.add(tBrush, tEnd);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.21, -0.56)
    };
  }

  function tBushRot(m, rx) { m.rotation.x = rx; }

  function createTallGrassModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    root.add(body);

    var mound = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), toyMat(0x2d6a2e, 0.84));
    mound.scale.set(1.18, 0.30, 1.18);
    mound.position.y = 0.04;
    body.add(mound);

    var tallGreenA = toyMat(0x2f853c, 0.70);
    tallGreenA.side = THREE.DoubleSide;
    var tallGreenB = toyMat(0x52a341, 0.70);
    tallGreenB.side = THREE.DoubleSide;
    var seedGold = toyMat(0xfacc15, 0.62);
    var seedWheat = toyMat(0xfef08a, 0.64);

    var blades = [];
    for (var i = 0; i < 16; i++) {
      var angle = (i / 16) * Math.PI * 2 + (i % 2) * 0.22;
      var rad = 0.06 + (i % 3) * 0.065;
      var len = 0.76 + (i % 3) * 0.14;
      var piv = new THREE.Group();
      piv.position.set(Math.cos(angle) * rad, 0.05, Math.sin(angle) * rad);
      piv.rotation.y = angle;
      piv.add(new THREE.Mesh(createThinBladeGeometry(len, 0.055, 0.20), i % 2 === 0 ? tallGreenA : tallGreenB));
      piv.userData = { baseRx: 0.06 + (i % 3) * 0.05, phase: i * 0.62 };
      piv.rotation.x = piv.userData.baseRx;
      body.add(piv);
      blades.push(piv);
    }

    // Golden feathery prairie seed plumes atop 5 tall stalks
    for (var sp = 0; sp < 5; sp++) {
      var sa = (sp / 5) * Math.PI * 2 + 0.3;
      var stalk = new THREE.Group();
      stalk.position.set(Math.cos(sa) * 0.10, 0.06, Math.sin(sa) * 0.10);
      stalk.rotation.y = sa;
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.78, 6), tallGreenA);
      stem.position.y = 0.39;
      stalk.add(stem);
      var plume = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.18, 6, 8), sp % 2 === 0 ? seedGold : seedWheat);
      plume.position.set(0, 0.78, 0.03);
      plume.rotation.x = 0.24;
      stalk.add(plume);
      stalk.userData = { baseRx: 0.08, phase: sp * 1.1 };
      body.add(stalk);
      blades.push(stalk);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var k = 0; k < blades.length; k++) {
          var bl = blades[k];
          bl.rotation.x = bl.userData.baseRx + (calm ? 0 : Math.sin(time * 2.2 + bl.userData.phase) * 0.08);
        }
        if (anim === 'hop') body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.18;
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 5.6)) * 0.15;
        else if (anim === 'sad') body.scale.set(1.10, 0.62, 1.10);
      }
    };
  }

  function createBisonModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.20;
    root.add(body);

    // Classic 3/4 side silhouette so the big shaggy shoulder hump, leaner waist, beard & horns read clearly
    var pose = new THREE.Group();
    pose.rotation.y = -0.86;
    body.add(pose);

    var shaggyDark = toyMat(0x3b1706, 0.74);
    var hideBrown = toyMat(0x854218, 0.66);
    var hornCream = toyMat(0xfef3c7, 0.38);
    var hoofBlack = toyMat(0x1c1917, 0.74);

    var legs = addQuadrupedLimbs(pose, hideBrown, hoofBlack, [
      { x: -0.12, y: -0.04, z: 0.14, r: 0.048, len: 0.13, legMat: shaggyDark },
      { x: 0.12, y: -0.04, z: 0.14, r: 0.048, len: 0.13, legMat: shaggyDark },
      { x: -0.10, y: -0.04, z: -0.20, r: 0.036, len: 0.13 },
      { x: 0.10, y: -0.04, z: -0.20, r: 0.036, len: 0.13 }
    ]);

    var rump = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), hideBrown);
    rump.scale.set(0.86, 0.86, 1.32);
    rump.position.set(0, -0.02, -0.15);
    pose.add(rump);

    // Tall distinct front shoulder hump above forequarters
    var hump = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), shaggyDark);
    hump.scale.set(0.96, 1.10, 0.92);
    hump.position.set(0, 0.11, 0.06);
    pose.add(hump);

    // Distinct lower forward bearded head out in front of the hump
    var headPivot = new THREE.Group();
    headPivot.position.set(0, -0.01, 0.28);
    pose.add(headPivot);

    var brow = new THREE.Mesh(new THREE.SphereGeometry(0.152, 16, 12), shaggyDark);
    brow.scale.set(1.02, 0.96, 1.04);
    headPivot.add(brow);

    var muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), hideBrown);
    muzzle.scale.set(0.92, 0.78, 1.05);
    muzzle.position.set(0, -0.05, 0.11);
    headPivot.add(muzzle);

    var beard = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.145, 8), shaggyDark);
    beard.rotation.x = Math.PI;
    beard.position.set(0, -0.14, 0.06);
    headPivot.add(beard);

    for (var s = -1; s <= 1; s += 2) {
      var horn = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.024, 6, 12, Math.PI * 0.72), hornCream);
      horn.position.set(s * 0.125, 0.098, 0.02);
      horn.rotation.set(0.18, s * 0.42, s > 0 ? -0.35 : 2.55);
      headPivot.add(horn);
    }
    addBigCartoonEyes(headPivot, 0.086, 0.032, 0.116, 0.036);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.0, -0.34);
    var tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.13, 6), hideBrown);
    tStem.position.y = -0.065;
    var tTuft = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), shaggyDark);
    tTuft.position.y = -0.13;
    tailPivot.add(tStem, tTuft);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.20, -0.86, { hopH: 0.28 })
    };
  }

  function createGrayWolfModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.22;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.32;
    body.add(pose);

    var slateBack = toyMat(0x64748b, 0.66);
    var silverCoat = toyMat(0x94a3b8, 0.66);
    var iceWhite = toyMat(0xe2e8f0, 0.72);
    var noseBlack = toyMat(0x0f172a, 0.56);

    var legs = addQuadrupedLimbs(pose, silverCoat, iceWhite, [
      { x: -0.105, y: -0.04, z: 0.15, r: 0.038, len: 0.15 },
      { x: 0.105, y: -0.04, z: 0.15, r: 0.038, len: 0.15 },
      { x: -0.105, y: -0.04, z: -0.15, r: 0.038, len: 0.15 },
      { x: 0.105, y: -0.04, z: -0.15, r: 0.038, len: 0.15 }
    ]);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.20, 16, 12), silverCoat);
    torso.scale.set(0.88, 0.90, 1.34);
    pose.add(torso);

    var saddle = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), slateBack);
    saddle.scale.set(0.88, 0.56, 1.12);
    saddle.position.set(0, 0.095, -0.02);
    pose.add(saddle);

    var neckRuff = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), iceWhite);
    neckRuff.scale.set(0.95, 0.92, 0.76);
    neckRuff.position.set(0, 0.03, 0.15);
    pose.add(neckRuff);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.16, 0.22);
    pose.add(headPivot);

    headPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), slateBack));
    var snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.085, 6, 8), iceWhite);
    snout.rotation.x = Math.PI * 0.5;
    snout.position.set(0, -0.028, 0.14);
    headPivot.add(snout);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), noseBlack);
    nose.position.set(0, -0.015, 0.205);
    headPivot.add(nose);

    for (var e = -1; e <= 1; e += 2) {
      var ear = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.125, 8), slateBack);
      ear.position.set(e * 0.078, 0.14, -0.01);
      ear.rotation.z = -e * 0.16;
      headPivot.add(ear);
    }
    addBigCartoonEyes(headPivot, 0.064, 0.035, 0.108, 0.040);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.01, -0.25);
    var wolfTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.19, 6, 8), slateBack);
    wolfTail.rotation.x = 0.85;
    wolfTail.position.set(0, -0.05, -0.09);
    tailPivot.add(wolfTail);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.22, -0.32)
    };
  }

  function createCloverModel() {
    var root = new THREE.Group();
    var fitGroup = new THREE.Group();
    root.add(fitGroup);
    var body = new THREE.Group();
    fitGroup.add(body);

    var turfMat = srgbMat(0x284e22, 0.90);
    var leafDark = srgbMat(0x22692b, 0.78);
    var leafBright = srgbMat(0x368c3d, 0.76);
    var chevronPale = srgbMat(0xa7db9a, 0.72);
    var flowerDeep = srgbMat(0xa6215c, 0.68);
    var flowerMid = srgbMat(0xc7387a, 0.64);
    var flowerTop = srgbMat(0xeb73ab, 0.62);
    var sepalPale = srgbMat(0xe7d6de, 0.72);

    var turf = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.036, 7), turfMat);
    turf.position.y = 0.018;
    body.add(turf);

    var stalks = [];
    var trifoliateSpecs = [
      { x: -0.09, y: 0.17, z: 0.08, rx: 0.30, rz: 0.24 },
      { x: 0.11, y: 0.20, z: 0.07, rx: 0.24, rz: -0.26 },
      { x: -0.05, y: 0.23, z: -0.09, rx: -0.14, rz: 0.12 },
      { x: 0.05, y: 0.13, z: 0.12, rx: 0.42, rz: -0.08 }
    ];
    for (var i = 0; i < trifoliateSpecs.length; i++) {
      var sp = trifoliateSpecs[i];
      var piv = new THREE.Group();
      piv.position.set(sp.x * 0.4, 0.028, sp.z * 0.4);
      piv.rotation.set(sp.rx, 0, sp.rz);
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, sp.y, 5), leafDark);
      stem.position.y = sp.y * 0.5;
      piv.add(stem);

      var head = new THREE.Group();
      head.position.y = sp.y;
      for (var lf = 0; lf < 3; lf++) {
        var ang = (lf / 3) * Math.PI * 2 + 0.35;
        var blade = new THREE.Mesh(new THREE.SphereGeometry(0.040, 7, 5), lf % 2 === 0 ? leafBright : leafDark);
        blade.scale.set(0.76, 0.16, 1.32);
        blade.position.set(Math.cos(ang) * 0.052, 0, Math.sin(ang) * 0.052);
        blade.rotation.y = Math.PI * 0.5 - ang;
        head.add(blade);

        var mark = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.006, 0.012), chevronPale);
        mark.position.set(Math.cos(ang) * 0.046, 0.007, Math.sin(ang) * 0.046);
        mark.rotation.y = Math.PI * 0.5 - ang;
        head.add(mark);
      }
      piv.add(head);
      piv.userData = { baseRx: sp.rx, phase: i * 1.15 };
      body.add(piv);
      stalks.push(piv);
    }

    // Authentic compound red-clover floret clusters (dense spiky magenta petals over pale bracts!)
    var blooms = [
      { x: -0.04, h: 0.42, z: 0.03, r: 0.078 },
      { x: 0.12, h: 0.34, z: -0.03, r: 0.064 },
      { x: -0.14, h: 0.31, z: -0.08, r: 0.058 },
      { x: 0.05, h: 0.27, z: 0.12, r: 0.054 }
    ];
    for (var b = 0; b < blooms.length; b++) {
      var bm = blooms[b];
      var bPiv = new THREE.Group();
      bPiv.position.set(bm.x, 0.025, bm.z);
      var bStem = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, bm.h, 6), leafDark);
      bStem.position.y = bm.h * 0.5;
      bPiv.add(bStem);

      for (var br = -1; br <= 1; br += 2) {
        var bract = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 4), leafBright);
        bract.scale.set(0.70, 0.15, 1.35);
        bract.position.set(br * 0.036, bm.h - 0.040, 0.01);
        bract.rotation.y = br * 0.45;
        bract.rotation.z = br * -0.35;
        bPiv.add(bract);
      }

      var dome = new THREE.Group();
      dome.position.y = bm.h;
      var innerCore = new THREE.Mesh(new THREE.DodecahedronGeometry(bm.r * 0.72, 0), sepalPale);
      dome.add(innerCore);
      for (var fl = 0; fl < 22; fl++) {
        var phi = Math.acos(1 - (2 * (fl + 0.4)) / 24);
        var th = Math.PI * (1 + Math.sqrt(5)) * fl;
        var dir = new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.cos(phi) * 0.9 + 0.25, Math.sin(phi) * Math.sin(th)).normalize();
        var flMat = fl < 7 ? flowerTop : (fl < 15 ? flowerMid : flowerDeep);
        var floret = new THREE.Mesh(new THREE.ConeGeometry(bm.r * 0.24, bm.r * 0.85, 5), flMat);
        floret.position.copy(dir).multiplyScalar(bm.r * 0.64);
        floret.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        dome.add(floret);
      }
      bPiv.add(dome);
      bPiv.userData = { baseRx: 0.04, phase: b * 1.8 };
      body.add(bPiv);
      stalks.push(bPiv);
    }

    fitGroup.userData.isOrganismInner = true;
    normalizeGroupToSize(fitGroup, getSpeciesSizeSpec('clover').size);
    prepShadows(root);

    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < stalks.length; i++) {
          var st = stalks[i];
          st.rotation.x = st.userData.baseRx + (calm ? 0 : Math.sin(time * 2.1 + st.userData.phase) * 0.055);
        }
        if (anim === 'hop') body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.18;
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 5.2)) * 0.14;
        else if (anim === 'sad') body.scale.set(1.06, 0.68, 1.06);
      }
    };
  }

  function createBeetleModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    body.position.y = 0.095;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.35;
    body.add(pose);

    var shellEmerald = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.24, metalness: 0.18, transparent: true, opacity: 1 });
    shellEmerald.userData = { baseOpacity: 1 };
    var shellTeal = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.26, metalness: 0.14, transparent: true, opacity: 1 });
    shellTeal.userData = { baseOpacity: 1 };
    var darkLeg = toyMat(0x064e3b, 0.64);
    var seamDark = toyMat(0x022c22, 0.72);

    // 6 bent dark legs touching y = 0
    for (var ls = -1; ls <= 1; ls += 2) {
      for (var lz = -1; lz <= 1; lz++) {
        var leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.11, 4, 6), darkLeg);
        leg.position.set(ls * 0.18, -0.02, lz * 0.095);
        leg.rotation.set(lz * 0.25, 0, ls * 0.85);
        pose.add(leg);
      }
    }

    // Glossy domed oval beetle shell with visible wing split line
    var elytra = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), shellEmerald);
    elytra.scale.set(0.95, 0.68, 1.18);
    elytra.position.set(0, 0.04, -0.03);
    pose.add(elytra);

    var seam = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.035, 0.36), seamDark);
    seam.position.set(0, 0.175, -0.05);
    pose.add(seam);

    var pronotum = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 10), shellTeal);
    pronotum.scale.set(1.02, 0.62, 0.78);
    pronotum.position.set(0, 0.035, 0.14);
    pose.add(pronotum);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), darkLeg);
    head.scale.set(0.98, 0.76, 0.92);
    head.position.set(0, 0.01, 0.24);
    pose.add(head);

    addBigCartoonEyes(pose, 0.064, 0.035, 0.285, 0.036);
    for (var an = -1; an <= 1; an += 2) {
      var horn = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.065, 4, 6), seamDark);
      horn.position.set(an * 0.048, -0.01, 0.32);
      horn.rotation.set(0.95, an * 0.45, 0);
      pose.add(horn);
    }

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, head, null, [], 0.095, -0.35, { hopH: 0.36 })
    };
  }

  function createMeadowlarkModel() {
    var root = new THREE.Group();
    var fitGroup = new THREE.Group();
    root.add(fitGroup);
    var body = new THREE.Group();
    fitGroup.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.82;
    body.add(pose);

    var backBrown = srgbMat(0x745438, 0.80);
    var wingStreak = srgbMat(0x402c1b, 0.82);
    var chestYellow = srgbMat(0xf0bd12, 0.66);
    var bibBlack = srgbMat(0x141418, 0.76);
    var buffWhite = srgbMat(0xebe3d3, 0.78);
    var beakGray = srgbMat(0x788291, 0.56);
    var legFlesh = srgbMat(0xc48f78, 0.74);

    addRaptorLegsAndFeet(pose, 0.052, 0.13, backBrown, legFlesh);

    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.25, 0);
    pose.add(torsoPivot);

    // Slim ovoid songbird body angled naturally backward-upward like Western Meadowlark
    var torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.155, 1), backBrown);
    torso.scale.set(0.76, 0.90, 1.32);
    torso.rotation.x = -0.22;
    torsoPivot.add(torso);

    var bellyFlank = new THREE.Mesh(new THREE.DodecahedronGeometry(0.115, 0), buffWhite);
    bellyFlank.scale.set(0.84, 0.62, 1.10);
    bellyFlank.position.set(0, -0.055, -0.01);
    torsoPivot.add(bellyFlank);

    var yellowFront = new THREE.Mesh(new THREE.DodecahedronGeometry(0.122, 1), chestYellow);
    yellowFront.scale.set(0.84, 1.02, 0.70);
    yellowFront.position.set(0, 0.012, 0.125);
    torsoPivot.add(yellowFront);

    // Crisp flush V-necklace feathers wrapping smoothly across upper yellow breast
    for (var vs = -1; vs <= 1; vs += 2) {
      var bar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.086, 0.016), bibBlack);
      bar.position.set(vs * 0.038, 0.044, 0.194);
      bar.rotation.set(-0.24, vs * 0.34, vs * 0.56);
      torsoPivot.add(bar);
    }
    var vApex = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.028, 0.018), bibBlack);
    vApex.position.set(0, 0.012, 0.205);
    vApex.rotation.z = Math.PI * 0.25;
    torsoPivot.add(vApex);

    var wings = [];
    for (var s = -1; s <= 1; s += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(s * 0.115, 0.030, -0.03);
      var wm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.108, 0), wingStreak);
      wm.scale.set(0.28, 0.60, 1.48);
      wPiv.add(wm);
      wPiv.userData = { baseRz: -s * 0.08 };
      wPiv.rotation.z = wPiv.userData.baseRz;
      torsoPivot.add(wPiv);
      wings.push({ piv: wPiv, side: s, baseRz: wPiv.userData.baseRz });
    }

    var tail = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.018, 0.22), wingStreak);
    tail.position.set(0, 0.005, -0.24);
    tail.rotation.x = 0.24;
    torsoPivot.add(tail);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.155, 0.105);
    torsoPivot.add(headPivot);

    var head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.088, 1), backBrown);
    head.scale.set(0.88, 0.86, 1.12);
    headPivot.add(head);

    var crownStripe = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.135), buffWhite);
    crownStripe.position.set(0, 0.072, 0.004);
    headPivot.add(crownStripe);

    var yellowThroat = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.044, 0.082), chestYellow);
    yellowThroat.position.set(0, -0.025, 0.054);
    headPivot.add(yellowThroat);

    addNaturalBeadEye(headPivot, 0.056, 0.018, 0.056, 0.013, 0x111827);

    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.150, 6), beakGray);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, -0.004, 0.152);
    headPivot.add(beak);

    fitGroup.userData.isOrganismInner = true;
    normalizeGroupToSize(fitGroup, getSpeciesSizeSpec('meadowlark').size);
    prepShadows(root);
    return {
      group: root,
      update: raptorBirdUpdate(root, body, pose, torsoPivot, headPivot, wings, 0.25, -0.82)
    };
  }

  function createPrairieFalconModel() {
    var root = new THREE.Group();
    var fitGroup = new THREE.Group();
    root.add(fitGroup);
    var body = new THREE.Group();
    fitGroup.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.74;
    body.add(pose);

    var mantleTaupe = srgbMat(0x705843, 0.80);
    var wingUmber = srgbMat(0x523e2e, 0.82);
    var wingTipDark = srgbMat(0x36281d, 0.84);
    var creamChest = srgbMat(0xf0e4ce, 0.78);
    var streakDark = srgbMat(0x3b2617, 0.78);
    var perchRock = srgbMat(0x69645e, 0.90);
    var beakSlate = srgbMat(0x3b4454, 0.52);
    var talonYellow = srgbMat(0xd99b18, 0.58);

    var rockBase = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), perchRock);
    rockBase.scale.set(1.25, 0.36, 1.15);
    rockBase.position.y = 0.045;
    pose.add(rockBase);

    addRaptorLegsAndFeet(pose, 0.072, 0.14, creamChest, talonYellow);

    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.36, 0);
    pose.add(torsoPivot);

    var torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.172, 1), mantleTaupe);
    torso.scale.set(0.86, 1.24, 0.90);
    torso.rotation.x = 0.14;
    torsoPivot.add(torso);

    var breast = new THREE.Mesh(new THREE.DodecahedronGeometry(0.146, 1), creamChest);
    breast.scale.set(0.84, 1.12, 0.68);
    breast.position.set(0, -0.015, 0.092);
    torsoPivot.add(breast);

    // Distinct dark brown falcon chest barring clearly outside breast mesh
    for (var st = -2; st <= 2; st++) {
      var dot = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.038, 0.014), streakDark);
      dot.position.set(st * 0.030, -0.02 - Math.abs(st) * 0.022, 0.190 - Math.abs(st) * 0.010);
      torsoPivot.add(dot);
    }

    var tail = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.024, 0.28), wingUmber);
    tail.position.set(0, -0.18, -0.18);
    tail.rotation.x = -0.68;
    torsoPivot.add(tail);

    var wings = [];
    for (var s = -1; s <= 1; s += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(s * 0.135, 0.06, -0.03);
      var shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), wingUmber);
      shoulder.scale.set(0.38, 1.05, 0.72);
      wPiv.add(shoulder);
      var primaryTip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.28, 5), wingTipDark);
      primaryTip.rotation.x = -Math.PI * 0.76;
      primaryTip.scale.set(0.55, 1.0, 0.90);
      primaryTip.position.set(0, -0.16, -0.12);
      wPiv.add(primaryTip);
      wPiv.userData = { baseRz: -s * 0.08 };
      wPiv.rotation.z = wPiv.userData.baseRz;
      torsoPivot.add(wPiv);
      wings.push({ piv: wPiv, side: s, baseRz: wPiv.userData.baseRz });
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.23, 0.055);
    torsoPivot.add(headPivot);

    var skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.106, 1), mantleTaupe);
    skull.scale.set(0.95, 0.92, 1.06);
    headPivot.add(skull);

    var whiteCheek = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.044, 0.072), creamChest);
    whiteCheek.position.set(0, -0.030, 0.056);
    headPivot.add(whiteCheek);

    for (var mk = -1; mk <= 1; mk += 2) {
      var malar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.062, 0.022), streakDark);
      malar.position.set(mk * 0.062, -0.032, 0.080);
      malar.rotation.z = mk * 0.16;
      headPivot.add(malar);

      var brow = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.016, 0.086), creamChest);
      brow.position.set(mk * 0.056, 0.038, 0.052);
      headPivot.add(brow);
    }

    addNaturalBeadEye(headPivot, 0.062, 0.016, 0.072, 0.017, 0x0f172a);

    var cere = new THREE.Mesh(new THREE.SphereGeometry(0.021, 6, 6), talonYellow);
    cere.position.set(0, 0.008, 0.106);
    headPivot.add(cere);

    var beakCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.006, 0.112),
      new THREE.Vector3(0, 0.0, 0.155),
      new THREE.Vector3(0, -0.032, 0.165)
    ]);
    headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(beakCurve, 8, 0.018, 6, false), beakSlate));

    fitGroup.userData.isOrganismInner = true;
    normalizeGroupToSize(fitGroup, getSpeciesSizeSpec('prairie_falcon').size);
    prepShadows(root);
    return {
      group: root,
      update: raptorBirdUpdate(root, body, pose, torsoPivot, headPivot, wings, 0.36, -0.74)
    };
  }

  function createJackrabbitModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.16;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.58;
    body.add(pose);

    var tawnyTan = toyMat(0xc29b6e, 0.66);
    var creamBelly = toyMat(0xfef3c7, 0.72);
    var earBlack = toyMat(0x111827, 0.68);
    var pinkNose = toyMat(0xf472b6, 0.48);
    var cottonWhite = toyMat(0xf8fafc, 0.72);

    var legs = addQuadrupedLimbs(pose, tawnyTan, creamBelly, [
      { x: -0.08, y: -0.02, z: 0.13, r: 0.026, len: 0.12 },
      { x: 0.08, y: -0.02, z: 0.13, r: 0.026, len: 0.12 },
      { x: -0.11, y: -0.03, z: -0.10, r: 0.044, len: 0.10 },
      { x: 0.11, y: -0.03, z: -0.10, r: 0.044, len: 0.10 }
    ]);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), tawnyTan);
    torso.scale.set(0.86, 0.96, 1.25);
    pose.add(torso);

    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), creamBelly);
    chest.scale.set(0.84, 0.92, 0.75);
    chest.position.set(0, -0.02, 0.11);
    pose.add(chest);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.15, 0.16);
    pose.add(headPivot);

    headPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), tawnyTan));
    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), pinkNose);
    nose.position.set(0, -0.015, 0.128);
    headPivot.add(nose);

    // Extra-tall upright black-tipped Jackrabbit ears
    for (var er = -1; er <= 1; er += 2) {
      var earPiv = new THREE.Group();
      earPiv.position.set(er * 0.058, 0.095, -0.02);
      earPiv.rotation.set(-0.14, 0, -er * 0.18);
      var earStem = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.24, 6, 8), tawnyTan);
      earStem.scale.set(1.0, 1.0, 0.45);
      earStem.position.y = 0.12;
      earPiv.add(earStem);
      var tip = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), earBlack);
      tip.scale.set(0.95, 1.25, 0.48);
      tip.position.y = 0.255;
      earPiv.add(tip);
      headPivot.add(earPiv);
    }
    addBigCartoonEyes(headPivot, 0.064, 0.025, 0.095, 0.042);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.02, -0.22);
    tailPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), cottonWhite));
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.16, -0.58, { hopH: 0.48 })
    };
  }

  function createBobcatModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.20;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.34;
    body.add(pose);

    var catTawny = toyMat(0xd97706, 0.62);
    var creamChin = toyMat(0xfef3c7, 0.70);
    var spotDark = toyMat(0x451a03, 0.68);
    var blackTuft = toyMat(0x111827, 0.68);
    var nosePink = toyMat(0xf472b6, 0.48);

    var legs = addQuadrupedLimbs(pose, catTawny, creamChin, [
      { x: -0.105, y: -0.04, z: 0.14, r: 0.038, len: 0.13 },
      { x: 0.105, y: -0.04, z: 0.14, r: 0.038, len: 0.13 },
      { x: -0.105, y: -0.04, z: -0.14, r: 0.040, len: 0.13 },
      { x: 0.105, y: -0.04, z: -0.14, r: 0.040, len: 0.13 }
    ]);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), catTawny);
    torso.scale.set(0.88, 0.90, 1.30);
    pose.add(torso);

    var spotPts = [[-0.14, 0.05, 0.04], [-0.14, -0.01, -0.08], [0.14, 0.04, 0.02], [0.14, 0.0, -0.09]];
    for (var sp = 0; sp < spotPts.length; sp++) {
      var dot = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 6), spotDark);
      dot.position.set(spotPts[sp][0], spotPts[sp][1], spotPts[sp][2]);
      pose.add(dot);
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.14, 0.20);
    pose.add(headPivot);

    headPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), catTawny));
    var chin = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), creamChin);
    chin.scale.set(1.12, 0.68, 0.86);
    chin.position.set(0, -0.045, 0.11);
    headPivot.add(chin);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), nosePink);
    nose.position.set(0, -0.018, 0.155);
    headPivot.add(nose);

    for (var e = -1; e <= 1; e += 2) {
      // Fluffy cheek ruffs + signature black-tufted pointed ears
      var ruff = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), creamChin);
      ruff.scale.set(1.15, 0.72, 0.65);
      ruff.position.set(e * 0.135, -0.028, 0.04);
      headPivot.add(ruff);

      var ear = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.115, 8), catTawny);
      ear.position.set(e * 0.085, 0.135, -0.01);
      ear.rotation.z = -e * 0.22;
      headPivot.add(ear);

      var tuft = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.055, 6), blackTuft);
      tuft.position.set(e * 0.10, 0.195, -0.01);
      tuft.rotation.z = -e * 0.22;
      headPivot.add(tuft);
    }
    addBigCartoonEyes(headPivot, 0.064, 0.028, 0.118, 0.042);

    // Signature short stubby "bobbed" black-tipped tail
    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.04, -0.24);
    var bobStem = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.075, 4, 6), catTawny);
    bobStem.rotation.x = 0.45;
    var bobTip = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), blackTuft);
    bobTip.position.set(0, 0.032, -0.038);
    tailPivot.add(bobStem, bobTip);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.20, -0.34)
    };
  }

  function createGoldenEagleModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.46;
    body.add(pose);

    var eagleUmber = toyMat(0x3b2112, 0.60);
    var eagleWing = toyMat(0x28150b, 0.64);
    var eagleFeather = toyMat(0x52301b, 0.60);
    var goldenCrown = new THREE.MeshStandardMaterial({ color: 0xeab308, emissive: 0x92400e, emissiveIntensity: 0.16, roughness: 0.50, transparent: true, opacity: 1 });
    goldenCrown.userData = { baseOpacity: 1 };
    var browDark = toyMat(0x28150b, 0.66);
    var beakGold = toyMat(0xfacc15, 0.34);

    addRaptorLegsAndFeet(pose, 0.095, 0.15, eagleUmber, beakGold);

    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.44, 0);
    pose.add(torsoPivot);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), eagleUmber);
    torso.scale.set(0.92, 1.24, 0.96);
    torso.rotation.x = 0.18;
    torsoPivot.add(torso);

    var tailGroup = new THREE.Group();
    tailGroup.position.set(0.03, -0.17, -0.15);
    tailGroup.rotation.set(-0.42, 0.32, 0);
    for (var tf = -2; tf <= 2; tf++) {
      var tFan = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), eagleWing);
      tFan.scale.set(0.68, 0.16, 2.3);
      tFan.rotation.y = tf * -0.16;
      tFan.position.set(tf * 0.048, 0, -0.15);
      tailGroup.add(tFan);
    }
    torsoPivot.add(tailGroup);

    // Multi-layered broad eagle wings with sculpted primary feather tips
    var wings = [];
    for (var s = -1; s <= 1; s += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(s * 0.18, 0.13, -0.02);
      var wBase = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), eagleWing);
      wBase.scale.set(1.42, 0.22, 0.68);
      wBase.position.set(s * 0.22, 0, -0.04);
      wBase.rotation.y = -s * 0.24;
      wPiv.add(wBase);
      var wMid = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 10), eagleFeather);
      wMid.scale.set(1.36, 0.18, 0.54);
      wMid.position.set(s * 0.36, -0.02, -0.08);
      wMid.rotation.y = -s * 0.32;
      wPiv.add(wMid);
      for (var pf = 0; pf < 3; pf++) {
        var fTip = new THREE.Mesh(new THREE.SphereGeometry(0.084, 8, 6), eagleWing);
        fTip.scale.set(1.62, 0.14, 0.36);
        fTip.position.set(s * (0.48 + pf * 0.04), -0.02, -0.11 - pf * 0.04);
        fTip.rotation.y = -s * (0.24 + pf * 0.14);
        wPiv.add(fTip);
      }
      wPiv.userData = { baseRz: s * 0.42 };
      wPiv.rotation.z = wPiv.userData.baseRz;
      torsoPivot.add(wPiv);
      wings.push({ piv: wPiv, side: s, baseRz: wPiv.userData.baseRz });
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.28, 0.075);
    torsoPivot.add(headPivot);

    // Rich shimmering golden-amber head crown & neck plumage collar
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), goldenCrown);
    headPivot.add(head);
    var neckCollar = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 10), goldenCrown);
    neckCollar.scale.set(1.06, 0.72, 1.02);
    neckCollar.position.set(0, -0.085, -0.01);
    headPivot.add(neckCollar);

    addBigCartoonEyes(headPivot, 0.082, 0.026, 0.105, 0.045);
    for (var eb = -1; eb <= 1; eb += 2) {
      var br = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.074, 4, 6), browDark);
      br.position.set(eb * 0.078, 0.072, 0.115);
      br.rotation.z = Math.PI * 0.5 + eb * 0.34;
      headPivot.add(br);
    }

    var beakCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.022, 0.125),
      new THREE.Vector3(0, 0.012, 0.215),
      new THREE.Vector3(0, -0.028, 0.256),
      new THREE.Vector3(0, -0.072, 0.238)
    ]);
    headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(beakCurve, 12, 0.032, 8, false), beakGold));

    prepShadows(root);
    return {
      group: root,
      update: raptorBirdUpdate(root, body, pose, torsoPivot, headPivot, wings, 0.44, -0.46)
    };
  }

  /* ================= POND / WETLANDS SPECIES (LEVELS 2–7) ================= */

  function createWaterSnakeBandTexture() {
    if (typeof document === 'undefined') return null;
    var cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 256;
    var c = cv.getContext('2d');
    if (!c) return null;

    c.fillStyle = '#4d6b2a';
    c.fillRect(0, 0, 512, 256);

    c.fillStyle = '#ecfccb';
    c.fillRect(0, 0, 512, 26);
    c.fillRect(0, 230, 512, 26);

    var bands = 10;
    var step = 512 / bands;
    for (var i = 0; i < bands; i++) {
      c.fillStyle = i % 2 === 0 ? '#78350f' : '#a16207';
      c.fillRect(i * step + 6, 36, step * 0.56, 184);
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createMosquitoModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.42);
    var body = new THREE.Group();
    body.position.y = 0.24;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.38;
    body.add(pose);

    var thoraxGrey = toyMat(0x3f3f46, 0.58);
    var darkLegMat = toyMat(0x18181b, 0.64);
    var stripeSilver = toyMat(0xe4e4e7, 0.52);
    var proboscisMat = toyMat(0x78350f, 0.44);
    var wingGlass = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.20,
      metalness: 0.06,
      transparent: true,
      opacity: 0.66,
      side: THREE.DoubleSide
    });
    wingGlass.userData = { baseOpacity: 0.66 };

    // 6 slender stilt mosquito legs touching y = 0 cleanly under hovering thorax
    for (var s = -1; s <= 1; s += 2) {
      for (var li = -1; li <= 1; li++) {
        var legCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.05, -0.02, li * 0.05),
          new THREE.Vector3(s * 0.14, 0.04, li * 0.11),
          new THREE.Vector3(s * 0.18, -0.23, li * 0.15)
        ]);
        pose.add(new THREE.Mesh(new THREE.TubeGeometry(legCurve, 8, 0.011, 5, false), darkLegMat));
      }
    }

    var thorax = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), thoraxGrey);
    thorax.scale.set(0.92, 1.04, 1.12);
    pose.add(thorax);

    // Striped curved slender abdomen
    var abdPivot = new THREE.Group();
    abdPivot.position.set(0, -0.01, -0.10);
    pose.add(abdPivot);
    for (var ab = 0; ab < 5; ab++) {
      var seg = new THREE.Mesh(new THREE.SphereGeometry(0.068 - ab * 0.008, 10, 8), ab % 2 === 0 ? darkLegMat : stripeSilver);
      seg.scale.set(0.86, 0.86, 1.25);
      seg.position.set(0, -ab * 0.018, -0.06 - ab * 0.068);
      abdPivot.add(seg);
    }

    // Twin shimmering translucent buzz wings angled up and outward
    var wings = [];
    for (var ws = -1; ws <= 1; ws += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(ws * 0.065, 0.085, 0.02);
      var wm = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), wingGlass);
      wm.scale.set(1.58, 0.08, 0.44);
      wm.position.set(ws * 0.18, 0.04, -0.06);
      wm.rotation.y = -ws * 0.45;
      wPiv.add(wm);
      wPiv.userData = { baseRz: ws * 0.34 };
      wPiv.rotation.z = wPiv.userData.baseRz;
      pose.add(wPiv);
      wings.push({ piv: wPiv, side: ws, baseRz: wPiv.userData.baseRz });
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.03, 0.125);
    pose.add(headPivot);

    headPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), thoraxGrey));
    addBigCartoonEyes(headPivot, 0.056, 0.022, 0.060, 0.038);

    // Long unmistakable needle proboscis + twin feathery antennae
    var prob = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.24, 7), proboscisMat);
    prob.rotation.x = Math.PI * 0.62;
    prob.position.set(0, -0.048, 0.165);
    headPivot.add(prob);

    for (var an = -1; an <= 1; an += 2) {
      var ant = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.095, 4, 6), darkLegMat);
      ant.position.set(an * 0.036, 0.065, 0.085);
      ant.rotation.set(0.65, an * 0.32, -an * 0.28);
      headPivot.add(ant);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0.24, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < wings.length; i++) {
          var w = wings[i];
          w.piv.rotation.z = w.baseRz + w.side * (calm ? 0 : Math.sin(time * 28) * 0.32);
        }
        if (anim === 'idle') {
          body.position.y = 0.24 + (calm ? 0 : Math.sin(time * 4.2) * 0.022);
        } else if (anim === 'hop') {
          body.position.y = 0.24 + Math.abs(Math.sin(animT * Math.PI)) * 0.32;
        } else if (anim === 'eat') {
          headPivot.rotation.x = Math.sin(animT * 12) * 0.32;
        } else if (anim === 'happy') {
          body.position.y = 0.24 + Math.abs(Math.sin(time * 7)) * 0.18;
        } else if (anim === 'sad') {
          body.position.y = 0.16;
          body.scale.set(1.06, 0.72, 1.06);
        }
      }
    };
  }

  function createWaterSnakeModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.42);
    var body = new THREE.Group();
    root.add(body);

    var bandTex = createWaterSnakeBandTexture();
    var patternMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bandTex,
      roughness: 0.42,
      metalness: 0,
      transparent: true,
      opacity: 1
    });
    if (!bandTex) patternMat.color.setHex(0x4d6b2a);
    var oliveHead = toyMat(0x4d6b2a, 0.46);
    var amberBand = toyMat(0xb45309, 0.48);
    var tonguePink = toyMat(0xe11d48, 0.42);

    // Smooth undulating swimming S-curve staying low & sleek across lily pad
    var pts = [
      new THREE.Vector3(-0.34, 0.028, 0.20),
      new THREE.Vector3(-0.30, 0.036, -0.14),
      new THREE.Vector3(0.02, 0.044, -0.32),
      new THREE.Vector3(0.28, 0.052, -0.10),
      new THREE.Vector3(0.24, 0.064, 0.16),
      new THREE.Vector3(-0.08, 0.082, 0.20),
      new THREE.Vector3(-0.14, 0.15, -0.02),
      new THREE.Vector3(0.04, 0.30, -0.06),
      new THREE.Vector3(-0.02, 0.42, 0.08),
      new THREE.Vector3(0.0, 0.48, 0.19)
    ];
    var curve = new THREE.CatmullRomCurve3(pts);
    var tubeGeo = createTaperedTubeGeometry(curve, 60, 12, function (u) {
      if (u < 0.12) return 0.018 + (u / 0.12) * 0.045;
      if (u < 0.65) return 0.065 + Math.sin(((u - 0.12) / 0.53) * Math.PI) * 0.018;
      return 0.068 - ((u - 0.65) / 0.35) * 0.015;
    });
    body.add(new THREE.Mesh(tubeGeo, patternMat));

    for (var bd = 0; bd < 7; bd++) {
      var uB = 0.22 + bd * 0.10;
      var bp = curve.getPointAt(uB);
      var saddle = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), amberBand);
      saddle.scale.set(1.3, 0.42, 0.85);
      saddle.position.set(bp.x, bp.y + 0.056, bp.z);
      body.add(saddle);
    }

    var neckEnd = pts[pts.length - 1];
    var headPivot = new THREE.Group();
    headPivot.position.set(neckEnd.x, neckEnd.y - 0.004, neckEnd.z - 0.01);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 12), oliveHead);
    head.scale.set(0.95, 0.68, 1.32);
    head.position.set(0, 0.012, 0.045);
    headPivot.add(head);
    addBigCartoonEyes(headPivot, 0.072, 0.045, 0.090, 0.040);

    var tonguePivot = new THREE.Group();
    tonguePivot.position.set(0, -0.020, 0.175);
    var tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.14, 6), tonguePink);
    tStem.rotation.x = Math.PI * 0.5;
    tStem.position.z = 0.065;
    for (var fk = -1; fk <= 1; fk += 2) {
      var tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.010, 0.055, 4, 6), tonguePink);
      tip.rotation.set(Math.PI * 0.5, 0, fk * 0.45);
      tip.position.set(fk * 0.024, 0, 0.145);
      tonguePivot.add(tip);
    }
    tonguePivot.add(tStem);
    headPivot.add(tonguePivot);
    body.add(headPivot);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.rotation.set(0, -0.10, 0);
        body.scale.set(1, 1, 1);
        headPivot.position.set(neckEnd.x, neckEnd.y - 0.004, neckEnd.z - 0.01);
        headPivot.rotation.set(0.04, 0, 0);
        tonguePivot.visible = anim !== 'sad';
        tonguePivot.scale.z = 0.65 + (calm ? 0.35 : Math.sin(time * 5.6) * 0.45 + 0.35);
        if (anim === 'idle') {
          body.rotation.z = calm ? 0 : Math.sin(time * 2.4) * 0.06;
          headPivot.rotation.y = calm ? 0 : Math.sin(time * 2.1) * 0.16;
        } else if (anim === 'hop') {
          body.position.y = Math.abs(Math.sin(animT * 6.8)) * 0.38;
        } else if (anim === 'eat') {
          headPivot.position.z = neckEnd.z + 0.04 + Math.max(0, Math.sin(animT * 9)) * 0.22;
        } else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 6.0)) * 0.16;
          headPivot.rotation.z = Math.sin(time * 6.0) * 0.22;
        } else if (anim === 'sad') {
          body.scale.set(1.06, 0.68, 1.06);
          headPivot.rotation.x = 0.44;
        }
      }
    };
  }

  function createAlligatorModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.38);
    var body = new THREE.Group();
    body.position.y = 0.14;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.58;
    body.add(pose);

    var gatorGreen = toyMat(0x15803d, 0.64);
    var scuteDark = toyMat(0x14532d, 0.70);
    var bellyGold = toyMat(0xfef08a, 0.70);
    var toothWhite = toyMat(0xf8fafc, 0.32);

    var legs = addQuadrupedLimbs(pose, gatorGreen, scuteDark, [
      { x: -0.14, y: -0.02, z: 0.14, r: 0.036, len: 0.09 },
      { x: 0.14, y: -0.02, z: 0.14, r: 0.036, len: 0.09 },
      { x: -0.14, y: -0.02, z: -0.14, r: 0.036, len: 0.09 },
      { x: 0.14, y: -0.02, z: -0.14, r: 0.036, len: 0.09 }
    ]);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), gatorGreen);
    torso.scale.set(1.04, 0.66, 1.48);
    pose.add(torso);

    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), bellyGold);
    belly.scale.set(0.95, 0.45, 1.38);
    belly.position.y = -0.068;
    pose.add(belly);

    // Dual rows of raised alligator back scutes
    for (var sr = 0; sr < 4; sr++) {
      for (var ss = -1; ss <= 1; ss += 2) {
        var scute = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.052, 6), scuteDark);
        scute.position.set(ss * 0.055, 0.125 - sr * 0.008, 0.10 - sr * 0.10);
        pose.add(scute);
      }
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.03, 0.24);
    pose.add(headPivot);

    // Signature wide U-shaped Alligator snout + cheerful zig-zag teeth pegs
    var upperSnout = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.16, 8, 12), gatorGreen);
    upperSnout.rotation.x = Math.PI * 0.5;
    upperSnout.scale.set(1.16, 1.0, 0.56);
    upperSnout.position.set(0, 0.025, 0.12);
    headPivot.add(upperSnout);

    var lowerJaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.14, 8, 12), bellyGold);
    lowerJaw.rotation.x = Math.PI * 0.5;
    lowerJaw.scale.set(1.12, 1.0, 0.42);
    lowerJaw.position.set(0, -0.038, 0.11);
    headPivot.add(lowerJaw);

    for (var tz = 0; tz < 3; tz++) {
      for (var ts = -1; ts <= 1; ts += 2) {
        var peg = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.034, 5), toothWhite);
        peg.position.set(ts * 0.105, -0.008, 0.10 + tz * 0.058);
        headPivot.add(peg);
      }
    }

    // Raised periscopic alligator eye domes clear above snout
    for (var ed = -1; ed <= 1; ed += 2) {
      var dome = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), scuteDark);
      dome.position.set(ed * 0.072, 0.088, 0.01);
      headPivot.add(dome);
    }
    addBigCartoonEyes(headPivot, 0.072, 0.092, 0.042, 0.038);

    // Armored curved tail wrapped neatly beside platform edge (never clipping neighbor)
    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.02, -0.25);
    var tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.08, -0.01, -0.14),
      new THREE.Vector3(0.22, -0.02, -0.22)
    ]);
    tailPivot.add(new THREE.Mesh(createTaperedTubeGeometry(tCurve, 14, 8, function (u) {
      return 0.095 * (1 - u * 0.72);
    }), gatorGreen));
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.14, -0.58, { hopH: 0.28 })
    };
  }

  function createCattailsModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);

    var mudMound = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), toyMat(0x3f2e22, 0.86));
    mudMound.scale.set(1.20, 0.28, 1.20);
    mudMound.position.y = 0.035;
    body.add(mudMound);

    var reedGreen = toyMat(0x15803d, 0.68);
    reedGreen.side = THREE.DoubleSide;
    var brightReed = toyMat(0x22c55e, 0.68);
    brightReed.side = THREE.DoubleSide;
    var brownCattail = toyMat(0x78350f, 0.74);
    var tipTan = toyMat(0xd97706, 0.66);

    var stalks = [];
    for (var b = 0; b < 10; b++) {
      var a = (b / 10) * Math.PI * 2 + 0.2;
      var piv = new THREE.Group();
      piv.position.set(Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12);
      piv.rotation.y = a;
      piv.add(new THREE.Mesh(createThinBladeGeometry(0.58 + (b % 3) * 0.12, 0.048, 0.12), b % 2 === 0 ? reedGreen : brightReed));
      piv.userData = { baseRx: 0.08 + (b % 2) * 0.06, phase: b * 0.6 };
      body.add(piv);
      stalks.push(piv);
    }

    var ctPts = [{ x: -0.07, y: 0.68, z: 0.04 }, { x: 0.08, y: 0.78, z: -0.02 }, { x: 0.01, y: 0.60, z: -0.09 }];
    for (var c = 0; c < ctPts.length; c++) {
      var cp = ctPts[c];
      var sPiv = new THREE.Group();
      sPiv.position.set(cp.x, 0.05, cp.z);
      var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, cp.y, 7), reedGreen);
      rod.position.y = cp.y * 0.5;
      var hotdog = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.16, 6, 10), brownCattail);
      hotdog.position.y = cp.y - 0.12;
      var spikeTop = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.09, 6), tipTan);
      spikeTop.position.y = cp.y + 0.03;
      sPiv.add(rod, hotdog, spikeTop);
      sPiv.userData = { baseRx: 0.04, phase: c * 1.4 };
      body.add(sPiv);
      stalks.push(sPiv);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < stalks.length; i++) {
          stalks[i].rotation.x = stalks[i].userData.baseRx + (calm ? 0 : Math.sin(time * 2.1 + stalks[i].userData.phase) * 0.07);
        }
        if (anim === 'hop') body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.18;
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 5.8)) * 0.16;
        else if (anim === 'sad') body.scale.set(1.08, 0.65, 1.08);
      }
    };
  }

  function createSnailModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.05;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.45;
    body.add(pose);

    var creamSlug = toyMat(0xfde68a, 0.56);
    var slugFoot = toyMat(0xfbbf24, 0.62);
    var shellCinnamon = toyMat(0xb45309, 0.44);
    var shellStripe = toyMat(0xfef3c7, 0.52);

    var slugFootMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 8, 12), slugFoot);
    slugFootMesh.rotation.x = Math.PI * 0.5;
    slugFootMesh.scale.set(1.08, 1.0, 0.62);
    slugFootMesh.position.set(0, 0.02, 0.02);
    pose.add(slugFootMesh);

    var neckBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.15, 8, 10), creamSlug);
    neckBody.rotation.x = 0.45;
    neckBody.position.set(0, 0.12, 0.15);
    pose.add(neckBody);

    // Tall signature snail spiral shell perched cleanly on back
    var shellPivot = new THREE.Group();
    shellPivot.position.set(0, 0.21, -0.06);
    pose.add(shellPivot);
    var shellOuter = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), shellCinnamon);
    shellOuter.scale.set(0.84, 1.02, 1.06);
    shellPivot.add(shellOuter);
    for (var sw = -1; sw <= 1; sw += 2) {
      var swirl = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.028, 8, 16), shellStripe);
      swirl.rotation.y = Math.PI * 0.5;
      swirl.position.set(sw * 0.128, 0, 0);
      shellPivot.add(swirl);
    }

    // Two expressive eye-stalks topped with cartoon eyeballs!
    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.18, 0.21);
    pose.add(headPivot);
    headPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), creamSlug));

    for (var es = -1; es <= 1; es += 2) {
      var stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.13, 6), creamSlug);
      stalk.position.set(es * 0.052, 0.10, 0.025);
      stalk.rotation.z = -es * 0.22;
      headPivot.add(stalk);
    }
    addBigCartoonEyes(headPivot, 0.068, 0.175, 0.035, 0.044);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0.05, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        headPivot.rotation.set(0, 0, 0);
        if (anim === 'idle') {
          headPivot.rotation.y = calm ? 0 : Math.sin(time * 2.0) * 0.18;
          shellPivot.rotation.z = calm ? 0 : Math.sin(time * 2.4) * 0.05;
        } else if (anim === 'hop') {
          body.position.y = 0.05 + Math.abs(Math.sin(animT * Math.PI)) * 0.28;
        } else if (anim === 'eat') {
          headPivot.rotation.x = Math.sin(animT * 9.0) * 0.32;
        } else if (anim === 'happy') {
          body.position.y = 0.05 + Math.abs(Math.sin(time * 6.0)) * 0.18;
        } else if (anim === 'sad') {
          body.scale.set(1.06, 0.72, 1.06);
          headPivot.position.y = 0.12;
        }
      }
    };
  }

  function createCrawfishModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.42);
    var body = new THREE.Group();
    body.position.y = 0.10;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.34;
    body.add(pose);

    var shellRed = toyMat(0xb91c1c, 0.44);
    var clawBright = toyMat(0xef4444, 0.40);
    var darkLeg = toyMat(0x7f1d1d, 0.54);

    // 6 walking legs + fanned armored crimson tail resting flat at y = 0
    for (var s = -1; s <= 1; s += 2) {
      for (var lz = -1; lz <= 1; lz++) {
        var leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.12, 4, 6), darkLeg);
        leg.position.set(s * 0.16, -0.02, lz * 0.075);
        leg.rotation.set(lz * 0.22, 0, s * 0.72);
        pose.add(leg);
      }
    }

    var carapace = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), shellRed);
    carapace.scale.set(0.90, 0.68, 1.32);
    carapace.position.set(0, 0.05, 0.04);
    pose.add(carapace);

    for (var tb = 0; tb < 3; tb++) {
      var ring = new THREE.Mesh(new THREE.SphereGeometry(0.115 - tb * 0.018, 12, 8), tb % 2 === 0 ? clawBright : shellRed);
      ring.scale.set(0.92, 0.52, 0.72);
      ring.position.set(0, 0.02, -0.14 - tb * 0.075);
      pose.add(ring);
    }

    // Two unmistakable big bold crimson hinged pincer claws held raised proudly in front!
    var claws = [];
    for (var cs = -1; cs <= 1; cs += 2) {
      var cPiv = new THREE.Group();
      cPiv.position.set(cs * 0.13, 0.05, 0.17);
      var arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.10, 4, 6), darkLeg);
      arm.rotation.set(1.15, cs * -0.45, 0);
      arm.position.set(cs * 0.05, 0.02, 0.06);
      cPiv.add(arm);

      var palm = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 8), clawBright);
      palm.scale.set(0.88, 0.54, 1.48);
      palm.position.set(cs * 0.11, 0.06, 0.16);
      cPiv.add(palm);

      var pincherTop = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.095, 7), clawBright);
      pincherTop.rotation.x = Math.PI * 0.5;
      pincherTop.position.set(cs * 0.11, 0.072, 0.25);
      cPiv.add(pincherTop);
      pose.add(cPiv);
      claws.push({ piv: cPiv, side: cs });
    }

    addBigCartoonEyes(pose, 0.072, 0.125, 0.185, 0.040);
    for (var an = -1; an <= 1; an += 2) {
      var feeler = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.22, 4, 6), clawBright);
      feeler.position.set(an * 0.06, 0.11, 0.26);
      feeler.rotation.set(1.15, an * 0.55, 0);
      pose.add(feeler);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0.10, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < claws.length; i++) {
          var c = claws[i];
          c.piv.rotation.x = anim === 'eat' ? Math.sin(animT * 11) * 0.35 : (calm ? 0 : Math.sin(time * 3.0 + i) * 0.14);
        }
        if (anim === 'hop') body.position.y = 0.10 + Math.abs(Math.sin(animT * Math.PI)) * 0.32;
        else if (anim === 'happy') body.position.y = 0.10 + Math.abs(Math.sin(time * 6.4)) * 0.20;
        else if (anim === 'sad') body.scale.set(1.06, 0.72, 1.06);
      }
    };
  }

  function createDuckweedModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);

    var waterMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.16,
      roughness: 0.18,
      transparent: true,
      opacity: 0.78
    });
    waterMat.userData = { baseOpacity: 0.78 };
    var waterPool = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.32, 0.044, 18), waterMat);
    waterPool.position.y = 0.025;
    body.add(waterPool);

    var rippleRing = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.015, 6, 22), toyMat(0xbae6fd, 0.44));
    rippleRing.rotation.x = Math.PI * 0.5;
    rippleRing.position.y = 0.046;
    body.add(rippleRing);

    var padGreens = [toyMat(0xa3e635, 0.50), toyMat(0xbef264, 0.52), toyMat(0x4ade80, 0.52)];
    var pads = [];
    for (var i = 0; i < 15; i++) {
      var ring = i < 5 ? 0.07 : (i < 11 ? 0.155 : 0.225);
      var ang = (i * 2.39996);
      var px = Math.cos(ang) * ring;
      var pz = Math.sin(ang) * ring;
      var disc = new THREE.Mesh(new THREE.CylinderGeometry(0.056 + (i % 3) * 0.012, 0.050, 0.026, 10), padGreens[i % 3]);
      disc.scale.set(1.12, 1, 0.92);
      disc.position.set(px, 0.056 + (i % 2) * 0.008, pz);
      disc.rotation.y = ang;
      disc.userData = { by: disc.position.y, phase: i * 0.7 };
      body.add(disc);
      pads.push(disc);
    }

    // Tiny pale-cream duckweed blossoms peeking atop the floating green clusters
    var blossomWhite = toyMat(0xfefce8, 0.52);
    for (var bf = 0; bf < 3; bf++) {
      var bAng = bf * 2.1 + 0.5;
      var bOrb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), blossomWhite);
      bOrb.position.set(Math.cos(bAng) * 0.12, 0.082, Math.sin(bAng) * 0.12);
      body.add(bOrb);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < pads.length; i++) {
          pads[i].position.y = pads[i].userData.by + (calm ? 0 : Math.sin(time * 2.6 + pads[i].userData.phase) * 0.010);
        }
        if (anim === 'hop') body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.18;
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 6.0)) * 0.14;
        else if (anim === 'sad') body.scale.set(1.08, 0.65, 1.08);
      }
    };
  }

  function createTadpoleModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    body.position.y = 0.16;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.82;
    body.add(pose);

    var tadOlive = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.24, metalness: 0.04, transparent: true, opacity: 1 });
    tadOlive.userData = { baseOpacity: 1 };
    var creamUnder = toyMat(0xd9f99d, 0.56);
    var tailFinMat = new THREE.MeshStandardMaterial({
      color: 0xbef264,
      roughness: 0.30,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide
    });
    tailFinMat.userData = { baseOpacity: 0.84 };

    // Big glossy bulbous tadpole head with ZERO legs + long undulating translucent swim tail!
    var headOrb = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), tadOlive);
    headOrb.scale.set(0.96, 0.86, 1.16);
    pose.add(headOrb);

    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), creamUnder);
    belly.scale.set(0.92, 0.55, 1.08);
    belly.position.y = -0.068;
    pose.add(belly);

    addBigCartoonEyes(pose, 0.095, 0.055, 0.125, 0.048);

    var smile = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 6, 12, Math.PI * 0.85), creamUnder);
    smile.rotation.set(Math.PI * 0.65, 0, Math.PI * 0.08);
    smile.position.set(0, -0.025, 0.205);
    pose.add(smile);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.17);
    var tCore = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.42, 10), tadOlive);
    tCore.rotation.x = -Math.PI * 0.5;
    tCore.position.z = -0.19;
    tailPivot.add(tCore);
    var finRibbon = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), tailFinMat);
    finRibbon.scale.set(0.12, 0.72, 1.62);
    finRibbon.position.z = -0.22;
    tailPivot.add(finRibbon);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0.16, -0.82)
    };
  }

  function createBluegillFishModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.25;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.78;
    body.add(pose);

    var cobaltBlue = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.32, metalness: 0.05, transparent: true, opacity: 1 });
    cobaltBlue.userData = { baseOpacity: 1 };
    var copperBelly = toyMat(0xf97316, 0.44);
    var gillFlapBlack = toyMat(0x0f172a, 0.48);
    var tealFin = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.30, transparent: true, opacity: 0.86 });
    tealFin.userData = { baseOpacity: 0.86 };

    // Tall rounded disk panfish body (much taller vertically than orange Pond Fish!)
    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), cobaltBlue);
    torso.scale.set(0.56, 1.14, 1.18);
    pose.add(torso);

    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 10), copperBelly);
    belly.scale.set(0.58, 0.72, 0.96);
    belly.position.set(0, -0.105, 0.06);
    pose.add(belly);

    // Signature jet-black "Bluegill" ear flap dots on both sides behind cheek!
    for (var s = -1; s <= 1; s += 2) {
      var dot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), gillFlapBlack);
      dot.scale.set(0.45, 0.85, 1.1);
      dot.position.set(s * 0.125, 0.015, 0.085);
      pose.add(dot);
    }

    var dorsal = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), tealFin);
    dorsal.scale.set(0.14, 0.65, 1.55);
    dorsal.position.set(0, 0.25, -0.05);
    pose.add(dorsal);

    var pFinL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), tealFin);
    pFinL.scale.set(1.2, 0.2, 0.7);
    pFinL.position.set(-0.15, -0.04, 0.06);
    var pFinR = pFinL.clone();
    pFinR.position.x = 0.15;
    pose.add(pFinL, pFinR);

    addBigCartoonEyes(pose, 0.092, 0.065, 0.175, 0.052);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.26);
    for (var f = -1; f <= 1; f += 2) {
      var fork = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), tealFin);
      fork.scale.set(0.14, 0.56, 1.35);
      fork.position.set(0, f * 0.075, -0.10);
      fork.rotation.x = f * 0.42;
      tailPivot.add(fork);
    }
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0.25, -0.78, { pFinL: pFinL, pFinR: pFinR })
    };
  }

  function createTurtleModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.11;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.46;
    body.add(pose);

    var skinGreen = toyMat(0x22c55e, 0.60);
    var shellBrown = toyMat(0x365314, 0.54);
    var shellRim = toyMat(0xd97706, 0.52);
    var creamUnder = toyMat(0xfef08a, 0.68);
    var stripeYellow = toyMat(0xfacc15, 0.50);

    var legs = addQuadrupedLimbs(pose, skinGreen, skinGreen, [
      { x: -0.16, y: -0.02, z: 0.12, r: 0.042, len: 0.06 },
      { x: 0.16, y: -0.02, z: 0.12, r: 0.042, len: 0.06 },
      { x: -0.16, y: -0.02, z: -0.12, r: 0.042, len: 0.06 },
      { x: 0.16, y: -0.02, z: -0.12, r: 0.042, len: 0.06 }
    ]);

    var plastron = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.05, 16), creamUnder);
    plastron.scale.set(0.95, 1, 1.18);
    pose.add(plastron);

    var shell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), shellBrown);
    shell.scale.set(0.96, 0.78, 1.16);
    shell.position.y = 0.02;
    pose.add(shell);

    var rimCollar = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.026, 8, 20), shellRim);
    rimCollar.rotation.x = Math.PI * 0.5;
    rimCollar.scale.set(0.96, 1.16, 1);
    rimCollar.position.y = 0.03;
    pose.add(rimCollar);

    var scutePts = [[0, 0.20, 0], [-0.10, 0.16, 0.09], [0.10, 0.16, 0.09], [-0.10, 0.16, -0.09], [0.10, 0.16, -0.09]];
    for (var sp = 0; sp < scutePts.length; sp++) {
      var sc = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.022, 6), shellRim);
      sc.position.set(scutePts[sp][0], scutePts[sp][1], scutePts[sp][2]);
      pose.add(sc);
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.08, 0.27);
    pose.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.098, 14, 12), skinGreen);
    head.scale.set(0.94, 0.88, 1.12);
    headPivot.add(head);
    for (var st = -1; st <= 1; st += 2) {
      var cheek = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.055, 4, 6), stripeYellow);
      cheek.rotation.x = Math.PI * 0.5;
      cheek.position.set(st * 0.082, 0.01, -0.02);
      headPivot.add(cheek);
    }
    addBigCartoonEyes(headPivot, 0.058, 0.034, 0.072, 0.036);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.02, -0.26);
    var tPoint = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.09, 6), skinGreen);
    tPoint.rotation.x = -Math.PI * 0.5;
    tPoint.position.z = -0.04;
    tailPivot.add(tPoint);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.11, -0.46, { hopH: 0.24 })
    };
  }

  function createSwampGrassModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);

    var tussock = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), toyMat(0x451a03, 0.86));
    tussock.scale.set(1.18, 0.42, 1.18);
    tussock.position.y = 0.05;
    body.add(tussock);

    var darkSedge = toyMat(0x14532d, 0.72);
    darkSedge.side = THREE.DoubleSide;
    var tealSedge = toyMat(0x15803d, 0.68);
    tealSedge.side = THREE.DoubleSide;

    // Graceful outward-arching weeping swamp sedge blades
    var blades = [];
    for (var i = 0; i < 16; i++) {
      var angle = (i / 16) * Math.PI * 2 + (i % 2) * 0.15;
      var piv = new THREE.Group();
      piv.position.set(Math.cos(angle) * 0.09, 0.09, Math.sin(angle) * 0.09);
      piv.rotation.y = angle;
      piv.add(new THREE.Mesh(createThinBladeGeometry(0.56 + (i % 3) * 0.08, 0.048, 0.42), i % 2 === 0 ? darkSedge : tealSedge));
      piv.userData = { baseRx: 0.28 + (i % 2) * 0.14, phase: i * 0.5 };
      piv.rotation.x = piv.userData.baseRx;
      body.add(piv);
      blades.push(piv);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < blades.length; i++) {
          blades[i].rotation.x = blades[i].userData.baseRx + (calm ? 0 : Math.sin(time * 2.2 + blades[i].userData.phase) * 0.08);
        }
        if (anim === 'hop') body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.18;
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 5.8)) * 0.16;
        else if (anim === 'sad') body.scale.set(1.08, 0.64, 1.08);
      }
    };
  }

  function createDragonflyNymphModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.44);
    var body = new THREE.Group();
    body.position.y = 0.10;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.36;
    body.add(pose);

    var nymphOlive = toyMat(0x4d7c0f, 0.58);
    var shellDark = toyMat(0x365314, 0.64);
    var copperTrim = toyMat(0xa16207, 0.56);

    for (var s = -1; s <= 1; s += 2) {
      for (var lz = -1; lz <= 1; lz++) {
        var leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.14, 4, 6), copperTrim);
        leg.position.set(s * 0.16, -0.02, lz * 0.08 + 0.02);
        leg.rotation.set(lz * 0.28, 0, s * 0.85);
        pose.add(leg);
      }
    }

    var thorax = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), nymphOlive);
    thorax.scale.set(0.95, 0.78, 1.15);
    thorax.position.set(0, 0.04, 0.06);
    pose.add(thorax);

    // Distinct short nymph wing-pads folded flat over abdomen (no flying wings yet)
    for (var wp = -1; wp <= 1; wp += 2) {
      var pad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), copperTrim);
      pad.scale.set(0.55, 0.22, 1.45);
      pad.position.set(wp * 0.062, 0.105, -0.06);
      pad.rotation.y = wp * 0.14;
      pose.add(pad);
    }

    for (var ab = 0; ab < 4; ab++) {
      var seg = new THREE.Mesh(new THREE.SphereGeometry(0.115 - ab * 0.018, 12, 8), ab % 2 === 0 ? shellDark : nymphOlive);
      seg.scale.set(0.96, 0.62, 0.85);
      seg.position.set(0, 0.02, -0.08 - ab * 0.065);
      pose.add(seg);
    }
    for (var sp = -1; sp <= 1; sp++) {
      var tailSpike = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.085, 6), copperTrim);
      tailSpike.rotation.x = -Math.PI * 0.5;
      tailSpike.position.set(sp * 0.028, 0.01, -0.34);
      pose.add(tailSpike);
    }

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), shellDark);
    head.scale.set(1.12, 0.72, 0.88);
    head.position.set(0, 0.04, 0.20);
    pose.add(head);
    addBigCartoonEyes(pose, 0.088, 0.068, 0.245, 0.048);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, head, null, [], 0.10, -0.36, { hopH: 0.34 })
    };
  }

  function createRiverOtterModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.44);
    var body = new THREE.Group();
    body.position.y = 0.13;
    root.add(body);

    // Low sleek chestnut-chocolate bank-sliding pose (clearly distinct from upright Ocean sea_otter holding a shell!)
    var pose = new THREE.Group();
    pose.rotation.y = -0.56;
    body.add(pose);

    var sableBrown = toyMat(0x5c361a, 0.64);
    var tanBib = toyMat(0xe7cba9, 0.70);
    var noseBlack = toyMat(0x1c1917, 0.48);

    var legs = addQuadrupedLimbs(pose, sableBrown, sableBrown, [
      { x: -0.10, y: -0.02, z: 0.16, r: 0.036, len: 0.08 },
      { x: 0.10, y: -0.02, z: 0.16, r: 0.036, len: 0.08 },
      { x: -0.11, y: -0.02, z: -0.14, r: 0.038, len: 0.08 },
      { x: 0.11, y: -0.02, z: -0.14, r: 0.038, len: 0.08 }
    ]);

    var torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.28, 10, 14), sableBrown);
    torso.rotation.x = Math.PI * 0.5;
    torso.scale.set(0.95, 1.0, 0.85);
    pose.add(torso);

    var bib = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), tanBib);
    bib.scale.set(0.88, 0.76, 1.15);
    bib.position.set(0, -0.032, 0.15);
    pose.add(bib);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.11, 0.24);
    pose.add(headPivot);

    headPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.118, 14, 12), sableBrown));
    var cheeks = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), tanBib);
    cheeks.scale.set(1.12, 0.68, 0.82);
    cheeks.position.set(0, -0.032, 0.072);
    headPivot.add(cheeks);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), noseBlack);
    nose.position.set(0, -0.012, 0.125);
    headPivot.add(nose);

    for (var er = -1; er <= 1; er += 2) {
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), sableBrown);
      ear.position.set(er * 0.095, 0.072, -0.01);
      headPivot.add(ear);
    }
    addBigCartoonEyes(headPivot, 0.056, 0.025, 0.095, 0.036);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.01, -0.22);
    var tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.09, -0.02, -0.14),
      new THREE.Vector3(0.20, -0.03, -0.22)
    ]);
    tailPivot.add(new THREE.Mesh(createTaperedTubeGeometry(tCurve, 14, 8, function (u) {
      return 0.078 * (1 - u * 0.72);
    }), sableBrown));
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.13, -0.56, { hopH: 0.34 })
    };
  }

  function createDeadLeavesModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);

    var mudMat = toyMat(0x3e2723, 0.88);
    var mound = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 10), mudMat);
    mound.scale.set(1.22, 0.24, 1.22);
    mound.position.y = 0.032;
    body.add(mound);

    var leafCols = [toyMat(0x92400e, 0.76), toyMat(0xb45309, 0.74), toyMat(0xd97706, 0.72), toyMat(0x78350f, 0.78), toyMat(0x65a30d, 0.74)];
    var leafGeo = new THREE.SphereGeometry(0.115, 10, 8);
    var leafSpecs = [
      { x: -0.14, y: 0.088, z: 0.10, ry: 0.4, rz: 0.22 },
      { x: 0.15, y: 0.092, z: 0.08, ry: -0.6, rz: -0.20 },
      { x: 0.0, y: 0.125, z: 0.02, ry: 1.1, rz: 0.12 },
      { x: -0.10, y: 0.102, z: -0.13, ry: 2.0, rz: -0.16 },
      { x: 0.13, y: 0.098, z: -0.12, ry: -1.4, rz: 0.18 }
    ];
    var leaves = [];
    for (var i = 0; i < leafSpecs.length; i++) {
      var ls = leafSpecs[i];
      var lf = new THREE.Mesh(leafGeo, leafCols[i]);
      lf.scale.set(0.76, 0.16, 1.48);
      lf.position.set(ls.x, ls.y, ls.z);
      lf.rotation.set(0.24, ls.ry, ls.rz);
      lf.userData = { by: ls.y, phase: i * 0.9 };
      body.add(lf);
      leaves.push(lf);
    }

    // Two tiny decomposer mushrooms sprouting on the decaying leaves
    var mushCream = toyMat(0xfef3c7, 0.68);
    for (var ms = -1; ms <= 1; ms += 2) {
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.020, 0.075, 6), mushCream);
      stem.position.set(ms * 0.20, 0.085, 0.16);
      var cap = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), mushCream);
      cap.position.set(ms * 0.20, 0.122, 0.16);
      body.add(stem, cap);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < leaves.length; i++) {
          leaves[i].position.y = leaves[i].userData.by + (calm ? 0 : Math.sin(time * 2.4 + leaves[i].userData.phase) * 0.008);
        }
        if (anim === 'hop') body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.18;
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 5.6)) * 0.15;
        else if (anim === 'sad') body.scale.set(1.08, 0.64, 1.08);
      }
    };
  }

  function createFreshwaterShrimpModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.14;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.82;
    body.add(pose);

    // Distinct translucent glassy aqua-jade coloration (vs coral-pink Pond Shrimp & deep crimson Ocean Krill)
    var glassAqua = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x0d9488,
      emissiveIntensity: 0.16,
      roughness: 0.22,
      transparent: true,
      opacity: 0.84
    });
    glassAqua.userData = { baseOpacity: 0.84 };
    var amberTint = toyMat(0xf59e0b, 0.44);
    var legTeal = toyMat(0x0f766e, 0.54);

    for (var s = -1; s <= 1; s += 2) {
      for (var l = 0; l < 4; l++) {
        var leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.13, 4, 5), legTeal);
        leg.position.set(s * 0.085, -0.04, 0.12 - l * 0.075);
        leg.rotation.set(0.28, 0, s * 0.42);
        pose.add(leg);
      }
    }

    var arcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.02, -0.22),
      new THREE.Vector3(0, 0.12, -0.08),
      new THREE.Vector3(0, 0.17, 0.08),
      new THREE.Vector3(0, 0.11, 0.22)
    ]);
    pose.add(new THREE.Mesh(createTaperedTubeGeometry(arcCurve, 22, 10, function (u) {
      return 0.040 + Math.sin(u * Math.PI) * 0.056;
    }), glassAqua));

    var coreTint = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), amberTint);
    coreTint.scale.set(0.75, 0.75, 1.45);
    coreTint.position.set(0, 0.15, 0.06);
    pose.add(coreTint);

    var tailFan = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), glassAqua);
    tailFan.scale.set(1.38, 0.18, 0.92);
    tailFan.position.set(0, -0.02, -0.27);
    pose.add(tailFan);

    addBigCartoonEyes(pose, 0.055, 0.145, 0.23, 0.034);
    for (var an = -1; an <= 1; an += 2) {
      var feeler = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.26, 4, 6), legTeal);
      feeler.position.set(an * 0.045, 0.12, 0.30);
      feeler.rotation.set(1.18, an * 0.42, 0);
      pose.add(feeler);
    }

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailFan, 0.14, -0.68)
    };
  }

  function createCatfishModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.18;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.74;
    body.add(pose);

    var slateCat = toyMat(0x475569, 0.46);
    var paleBelly = toyMat(0xe2e8f0, 0.56);
    var barbelWhite = toyMat(0xf8fafc, 0.42);
    var finSlate = toyMat(0x334155, 0.50);

    // Flat wide bottom-dweller silhouette
    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), slateCat);
    torso.scale.set(0.95, 0.72, 1.48);
    pose.add(torso);

    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), paleBelly);
    belly.scale.set(0.92, 0.48, 1.38);
    belly.position.y = -0.065;
    pose.add(belly);

    // Wide rounded shovel snout
    var snout = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 10), slateCat);
    snout.scale.set(1.18, 0.58, 0.92);
    snout.position.set(0, -0.01, 0.24);
    pose.add(snout);

    // Unmistakable long sweeping whisker barbels (4 upper/lower on both sides!)
    for (var s = -1; s <= 1; s += 2) {
      var upperWhisk = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.11, -0.01, 0.30),
        new THREE.Vector3(s * 0.22, 0.01, 0.26),
        new THREE.Vector3(s * 0.30, -0.05, 0.16)
      ]);
      pose.add(new THREE.Mesh(new THREE.TubeGeometry(upperWhisk, 10, 0.012, 6, false), barbelWhite));

      var lowerWhisk = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.08, -0.05, 0.32),
        new THREE.Vector3(s * 0.16, -0.09, 0.26)
      ]);
      pose.add(new THREE.Mesh(new THREE.TubeGeometry(lowerWhisk, 8, 0.010, 5, false), barbelWhite));
    }

    var dorsal = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), finSlate);
    dorsal.scale.set(0.16, 0.85, 1.05);
    dorsal.position.set(0, 0.18, 0.02);
    pose.add(dorsal);

    var pFinL = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 6), finSlate);
    pFinL.scale.set(1.25, 0.18, 0.65);
    pFinL.position.set(-0.20, -0.05, 0.08);
    var pFinR = pFinL.clone();
    pFinR.position.x = 0.20;
    pose.add(pFinL, pFinR);

    addBigCartoonEyes(pose, 0.105, 0.052, 0.215, 0.044);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.30);
    for (var f = -1; f <= 1; f += 2) {
      var fork = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), finSlate);
      fork.scale.set(0.16, 0.56, 1.38);
      fork.position.set(0, f * 0.075, -0.10);
      fork.rotation.x = f * 0.38;
      tailPivot.add(fork);
    }
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: marineSwimUpdate(root, body, pose, tailPivot, 0.18, -0.74, { pFinL: pFinL, pFinR: pFinR })
    };
  }

  function createPelicanModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);

    // Three-quarter profile so the long straight hooked bill & big orange pouch profile read immediately
    var pose = new THREE.Group();
    pose.rotation.y = -0.80;
    body.add(pose);

    var snowWhite = toyMat(0xf8fafc, 0.58);
    var wingCharcoal = toyMat(0x475569, 0.64);
    var footOrange = toyMat(0xf97316, 0.46);
    var billGold = toyMat(0xfacc15, 0.40);
    var pouchOrange = toyMat(0xfb923c, 0.44);

    // Short orange webbed paddling feet touching y = 0 cleanly
    for (var s = -1; s <= 1; s += 2) {
      var lx = s * 0.095;
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.020, 0.14, 7), footOrange);
      leg.position.set(lx, 0.08, 0.0);
      pose.add(leg);
      var web = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), footOrange);
      web.scale.set(1.05, 0.25, 1.35);
      web.position.set(lx, 0.014, 0.045);
      pose.add(web);
    }

    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.28, 0);
    pose.add(torsoPivot);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), snowWhite);
    torso.scale.set(0.92, 0.94, 1.24);
    torsoPivot.add(torso);

    var wings = [];
    for (var ws = -1; ws <= 1; ws += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(ws * 0.17, 0.04, -0.02);
      var wm = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), wingCharcoal);
      wm.scale.set(0.36, 0.72, 1.26);
      wPiv.add(wm);
      wPiv.userData = { baseRz: -ws * 0.10 };
      wPiv.rotation.z = wPiv.userData.baseRz;
      torsoPivot.add(wPiv);
      wings.push({ piv: wPiv, side: ws, baseRz: wPiv.userData.baseRz });
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.25, 0.11);
    torsoPivot.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.128, 14, 12), snowWhite);
    head.scale.set(0.96, 0.96, 1.08);
    headPivot.add(head);

    var crest = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 6), snowWhite);
    crest.position.set(0, 0.10, -0.09);
    crest.rotation.x = -0.95;
    headPivot.add(crest);

    addBigCartoonEyes(headPivot, 0.072, 0.035, 0.088, 0.040);

    // Unmistakable long straight golden bill + sleek orange pouch tucked cleanly underneath
    var topBill = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.28, 6, 10), billGold);
    topBill.rotation.x = Math.PI * 0.5;
    topBill.scale.set(0.95, 1.0, 0.50);
    topBill.position.set(0, 0.015, 0.24);
    headPivot.add(topBill);

    var billHook = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.055, 6), footOrange);
    billHook.rotation.x = Math.PI;
    billHook.position.set(0, -0.012, 0.39);
    headPivot.add(billHook);

    var gularPouch = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 10), pouchOrange);
    gularPouch.scale.set(0.62, 0.85, 1.55);
    gularPouch.position.set(0, -0.058, 0.22);
    headPivot.add(gularPouch);

    prepShadows(root);
    return {
      group: root,
      update: raptorBirdUpdate(root, body, pose, torsoPivot, headPivot, wings, 0.28, -0.80)
    };
  }

  function createWaterLiliesModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    root.add(body);

    var padGreen = toyMat(0x15803d, 0.58);
    var padBright = toyMat(0x22c55e, 0.56);
    var lotusPink = toyMat(0xec4899, 0.46);
    var lotusLight = toyMat(0xfbcfe8, 0.50);
    var goldStamen = toyMat(0xfacc15, 0.44);

    // Raised thick emerald lily pads & prominent tall blooming lotus flower so it pops off the platform!
    var padMain = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.052, 18, 1, false, 0.32, Math.PI * 1.82), padGreen);
    padMain.position.set(-0.04, 0.055, 0.02);
    body.add(padMain);

    var padSide = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.046, 14, 1, false, 1.2, Math.PI * 1.80), padBright);
    padSide.position.set(0.18, 0.088, -0.08);
    padSide.rotation.z = -0.10;
    body.add(padSide);

    // Multi-tiered upright pink cup lotus bloom clearly rising above pads
    var bloom = new THREE.Group();
    bloom.position.set(-0.03, 0.135, 0.02);
    body.add(bloom);

    var stamenCore = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), goldStamen);
    stamenCore.position.y = 0.06;
    bloom.add(stamenCore);
    for (var tier = 0; tier < 2; tier++) {
      var pCount = tier === 0 ? 7 : 6;
      var rad = tier === 0 ? 0.125 : 0.085;
      var tilt = tier === 0 ? -0.58 : -0.95;
      for (var p = 0; p < pCount; p++) {
        var a = (p / pCount) * Math.PI * 2 + tier * 0.45;
        var petal = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), (p + tier) % 2 === 0 ? lotusPink : lotusLight);
        petal.scale.set(0.68, 0.36, 1.52);
        petal.position.set(Math.cos(a) * rad, 0.05 + tier * 0.06, Math.sin(a) * rad);
        petal.rotation.set(tilt, -a + Math.PI * 0.5, 0);
        bloom.add(petal);
      }
    }

    // Companion closed pink lotus bud leaning gracefully beside
    var budStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.20, 6), padBright);
    budStem.position.set(0.19, 0.16, 0.06);
    budStem.rotation.z = -0.24;
    var budHead = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 8), lotusPink);
    budHead.position.set(0.22, 0.26, 0.06);
    budHead.rotation.z = -0.24;
    body.add(budStem, budHead);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        bloom.rotation.y = calm ? 0 : Math.sin(time * 1.8) * 0.16;
        if (anim === 'hop') body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.20;
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 5.8)) * 0.16;
        else if (anim === 'sad') body.scale.set(1.08, 0.65, 1.08);
      }
    };
  }

  function createMarshRabbitModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.15;
    root.add(body);

    // Chubby darker chestnut-peat bunny facing 3/4 forward with SHORT rounded brown ears (distinct from pale tall-eared Jackrabbit!)
    var pose = new THREE.Group();
    pose.rotation.y = -0.32;
    body.add(pose);

    var peatBrown = toyMat(0x784421, 0.68);
    var bellyCream = toyMat(0xf5e6c8, 0.72);
    var nosePink = toyMat(0xf472b6, 0.48);

    var legs = addQuadrupedLimbs(pose, peatBrown, bellyCream, [
      { x: -0.09, y: -0.03, z: 0.12, r: 0.030, len: 0.09 },
      { x: 0.09, y: -0.03, z: 0.12, r: 0.030, len: 0.09 },
      { x: -0.11, y: -0.03, z: -0.10, r: 0.044, len: 0.09 },
      { x: 0.11, y: -0.03, z: -0.10, r: 0.044, len: 0.09 }
    ]);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), peatBrown);
    torso.scale.set(0.96, 0.94, 1.18);
    pose.add(torso);

    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), bellyCream);
    chest.scale.set(0.88, 0.86, 0.76);
    chest.position.set(0, -0.025, 0.12);
    pose.add(chest);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.14, 0.16);
    pose.add(headPivot);

    headPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), peatBrown));
    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), nosePink);
    nose.position.set(0, -0.015, 0.135);
    headPivot.add(nose);

    for (var er = -1; er <= 1; er += 2) {
      var ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.095, 6, 8), peatBrown);
      ear.scale.set(1.05, 1.0, 0.55);
      ear.position.set(er * 0.068, 0.155, -0.02);
      ear.rotation.set(-0.22, 0, -er * 0.25);
      headPivot.add(ear);
    }
    addBigCartoonEyes(headPivot, 0.066, 0.028, 0.105, 0.042);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.02, -0.21);
    tailPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), bellyCream));
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.15, -0.32, { hopH: 0.42 })
    };
  }

  function createCottonmouthSnakeModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);

    // Chunky dark espresso-charcoal heavy-bodied swamp viper + unmistakable glowing WHITE open "Cottonmouth" jaws!
    var charcoalBody = toyMat(0x292524, 0.66);
    var saddleGrey = toyMat(0x57534e, 0.68);
    var cottonWhite = toyMat(0xf8fafc, 0.44);
    var fangWhite = toyMat(0xffffff, 0.30);
    var scleraYellow = glossToyEyeMat(0xfde047);
    var slitMat = glossToyEyeMat(0x0f172a);

    var pts = [
      new THREE.Vector3(-0.34, 0.034, 0.20),
      new THREE.Vector3(-0.34, 0.050, -0.14),
      new THREE.Vector3(-0.04, 0.072, -0.34),
      new THREE.Vector3(0.30, 0.088, -0.16),
      new THREE.Vector3(0.28, 0.105, 0.16),
      new THREE.Vector3(-0.04, 0.125, 0.22),
      new THREE.Vector3(-0.14, 0.195, -0.02),
      new THREE.Vector3(0.04, 0.36, -0.06),
      new THREE.Vector3(-0.02, 0.50, 0.06),
      new THREE.Vector3(0.0, 0.56, 0.18)
    ];
    var curve = new THREE.CatmullRomCurve3(pts);
    body.add(new THREE.Mesh(createTaperedTubeGeometry(curve, 56, 14, function (u) {
      if (u < 0.12) return 0.022 + (u / 0.12) * 0.062;
      if (u < 0.65) return 0.095 + Math.sin(((u - 0.12) / 0.53) * Math.PI) * 0.028;
      return 0.095 - ((u - 0.65) / 0.35) * 0.020;
    }), charcoalBody));

    for (var bd = 0; bd < 5; bd++) {
      var bp = curve.getPointAt(0.24 + bd * 0.12);
      var blotch = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), saddleGrey);
      blotch.scale.set(1.3, 0.45, 0.9);
      blotch.position.set(bp.x, bp.y + 0.078, bp.z);
      body.add(blotch);
    }

    var neckEnd = pts[pts.length - 1];
    var headPivot = new THREE.Group();
    headPivot.position.set(neckEnd.x, neckEnd.y - 0.005, neckEnd.z - 0.01);

    var skull = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), charcoalBody);
    skull.scale.set(1.18, 0.58, 1.24);
    skull.position.set(0, 0.038, 0.04);
    headPivot.add(skull);

    // Bright cotton-white open mouth cavity + lowered lower jaw!
    var cottonCavity = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), cottonWhite);
    cottonCavity.scale.set(1.02, 0.45, 1.16);
    cottonCavity.position.set(0, -0.028, 0.095);
    headPivot.add(cottonCavity);

    var lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), cottonWhite);
    lowerJaw.position.set(0, -0.098, 0.072);
    lowerJaw.rotation.x = 0.38;
    lowerJaw.scale.set(0.98, 0.34, 1.18);
    headPivot.add(lowerJaw);

    for (var fg = -1; fg <= 1; fg += 2) {
      var fang = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.092, 7), fangWhite);
      fang.rotation.x = Math.PI + 0.08;
      fang.position.set(fg * 0.068, -0.035, 0.21);
      headPivot.add(fang);
    }

    for (var es = -1; es <= 1; es += 2) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 12), scleraYellow);
      eye.position.set(es * 0.105, 0.105, 0.145);
      var slit = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), slitMat);
      slit.scale.set(0.25, 1.25, 0.5);
      slit.position.z = 0.056;
      eye.add(slit);
      headPivot.add(eye);
    }
    body.add(headPivot);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.rotation.set(0, -0.10, 0);
        body.scale.set(1, 1, 1);
        headPivot.position.set(neckEnd.x, neckEnd.y - 0.005, neckEnd.z - 0.01);
        headPivot.rotation.set(0.05, 0, 0);
        if (anim === 'idle') {
          body.rotation.z = calm ? 0 : Math.sin(time * 2.1) * 0.055;
          headPivot.rotation.y = calm ? 0 : Math.sin(time * 1.9) * 0.16;
        } else if (anim === 'hop') {
          body.position.y = Math.abs(Math.sin(animT * 6.8)) * 0.40;
        } else if (anim === 'eat') {
          headPivot.position.z = neckEnd.z + 0.04 + Math.max(0, Math.sin(animT * 9)) * 0.24;
        } else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 6.0)) * 0.18;
          headPivot.rotation.z = Math.sin(time * 6.0) * 0.22;
        } else if (anim === 'sad') {
          body.scale.set(1.06, 0.68, 1.06);
          headPivot.rotation.x = 0.44;
        }
      }
    };
  }

  /* ================= FOREST ADDITIONAL LEVELS (22 SPECIES) ================= */

  function createOakLeavesModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.36);
    var body = new THREE.Group();
    root.add(body);

    var barkMat = toyMat(0x6b4423, 0.78);
    var mossMat = toyMat(0x2d6a2e, 0.78);
    var oakGreenA = toyMat(0x15803d, 0.50);
    var oakGreenB = toyMat(0x4d7c0f, 0.48);
    var oakGold = toyMat(0x65a30d, 0.48);
    var veinMat = toyMat(0xbef264, 0.54);
    var nutMat = toyMat(0x9a5b25, 0.42);
    var capMat = toyMat(0x5c3718, 0.80);

    var mossPad = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10), mossMat);
    mossPad.scale.set(1.25, 0.26, 1.15);
    mossPad.position.y = 0.04;
    body.add(mossPad);

    var stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(-0.04, 0.24, 0.03),
      new THREE.Vector3(0.03, 0.48, -0.02),
      new THREE.Vector3(0.0, 0.62, 0.02)
    ]);
    body.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 12, 0.046, 8, false), barkMat));

    var twigL = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.26, 0.02),
      new THREE.Vector3(-0.18, 0.38, 0.08),
      new THREE.Vector3(-0.26, 0.44, 0.11)
    ]), 8, 0.026, 6, false), barkMat);
    var twigR = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.34, -0.01),
      new THREE.Vector3(0.18, 0.44, 0.06),
      new THREE.Vector3(0.26, 0.50, 0.09)
    ]), 8, 0.026, 6, false), barkMat);
    body.add(twigL, twigR);

    function buildLobedOakLeaf(bladeMat) {
      var lg = new THREE.Group();
      var spine = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.25, 4, 6), veinMat);
      spine.position.y = 0.14;
      lg.add(spine);
      // Center wavy spine pad + 5 sculpted rounded oak-lobe pairs (distinct silhouette from pointed leaves!)
      var core = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), bladeMat);
      core.scale.set(0.85, 2.35, 0.22);
      core.position.y = 0.14;
      lg.add(core);
      var lobeY = [0.075, 0.135, 0.195, 0.250];
      var lobeW = [0.062, 0.086, 0.076, 0.048];
      for (var lb = 0; lb < lobeY.length; lb++) {
        for (var ls = -1; ls <= 1; ls += 2) {
          var lobe = new THREE.Mesh(new THREE.SphereGeometry(lobeW[lb], 10, 8), bladeMat);
          lobe.scale.set(1.18, 0.72, 0.24);
          lobe.position.set(ls * (lobeW[lb] * 0.68), lobeY[lb], 0);
          lobe.rotation.z = ls * -0.45;
          lg.add(lobe);
        }
      }
      var tipLobe = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), bladeMat);
      tipLobe.scale.set(0.95, 1.15, 0.24);
      tipLobe.position.y = 0.285;
      lg.add(tipLobe);
      return lg;
    }

    var specs = [
      { x: -0.25, y: 0.43, z: 0.10, rx: 0.62, ry: -0.35, rz: 0.65, s: 1.02, mat: oakGreenA },
      { x: 0.25, y: 0.49, z: 0.08, rx: 0.56, ry: 0.35, rz: -0.62, s: 1.02, mat: oakGold },
      { x: 0.0, y: 0.60, z: 0.01, rx: 0.26, ry: 0.06, rz: 0.08, s: 1.08, mat: oakGreenB },
      { x: -0.14, y: 0.52, z: -0.12, rx: -0.52, ry: 0.45, rz: 0.42, s: 0.94, mat: oakGold },
      { x: 0.15, y: 0.44, z: -0.11, rx: -0.48, ry: -0.45, rz: -0.44, s: 0.94, mat: oakGreenA },
      { x: -0.04, y: 0.30, z: 0.13, rx: 0.85, ry: -0.18, rz: 0.28, s: 0.90, mat: oakGreenB }
    ];
    var leafPivots = [];
    for (var i = 0; i < specs.length; i++) {
      var sp = specs[i];
      var piv = new THREE.Group();
      piv.position.set(sp.x, sp.y, sp.z);
      var leaf = buildLobedOakLeaf(sp.mat);
      leaf.scale.setScalar(sp.s);
      piv.add(leaf);
      piv.userData = { rx: sp.rx, rz: sp.rz, phase: i * 0.9 };
      piv.rotation.set(sp.rx, sp.ry, sp.rz);
      body.add(piv);
      leafPivots.push(piv);
    }

    // Small baby oak acorn hanging at twig fork to reinforce Oak identity
    var acPiv = new THREE.Group();
    acPiv.position.set(0.08, 0.34, 0.08);
    acPiv.rotation.set(0.28, 0, -0.35);
    var acCup = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), capMat);
    acCup.scale.set(1.05, 0.65, 1.05);
    var acBody = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), nutMat);
    acBody.scale.set(0.95, 1.25, 0.95);
    acBody.position.y = -0.032;
    acPiv.add(acBody, acCup);
    body.add(acPiv);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < leafPivots.length; i++) {
          var lp = leafPivots[i];
          var fl = calm ? 0 : Math.sin(time * 2.5 + lp.userData.phase) * 0.09;
          lp.rotation.x = lp.userData.rx + (anim === 'sad' ? 0.45 : fl);
          lp.rotation.z = lp.userData.rz + fl * 0.5;
        }
        if (anim === 'hop') body.scale.set(0.95, 1.18, 0.95);
        else if (anim === 'eat') body.scale.set(1.08, 1.08, 1.08);
        else if (anim === 'happy') body.rotation.y = calm ? 0 : Math.sin(time * 3.8) * 0.22;
        else if (anim === 'sad') body.scale.set(1.06, 0.68, 1.06);
      }
    };
  }

  function createSparrowModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.44);
    var body = new THREE.Group();
    root.add(body);

    // Earthy streaked House Sparrow (chestnut cap, snowy cheek, bold BLACK chin bib, buff belly — NO red breast!)
    var pose = new THREE.Group();
    pose.rotation.y = -0.38;
    body.add(pose);

    var sparrowTan = toyMat(0xa67c52, 0.64);
    var wingStreak = toyMat(0x5c4028, 0.68);
    var chestnutCap = toyMat(0x7c2d12, 0.60);
    var creamBelly = toyMat(0xf5eedc, 0.68);
    var whiteCheek = toyMat(0xf8fafc, 0.66);
    var bibBlack = toyMat(0x111827, 0.62);
    var beakSlate = toyMat(0x334155, 0.48);
    var footTan = toyMat(0xc29b6e, 0.62);

    addRaptorLegsAndFeet(pose, 0.068, 0.14, sparrowTan, footTan);

    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.27, 0);
    pose.add(torsoPivot);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 12), sparrowTan);
    torso.scale.set(0.92, 0.90, 1.10);
    torsoPivot.add(torso);

    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 10), creamBelly);
    belly.scale.set(0.88, 0.86, 0.76);
    belly.position.set(0, -0.025, 0.098);
    torsoPivot.add(belly);

    // Signature black throat bib & pale wingbars
    var bib = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), bibBlack);
    bib.scale.set(0.82, 1.05, 0.45);
    bib.position.set(0, 0.088, 0.162);
    torsoPivot.add(bib);

    var wings = [];
    for (var s = -1; s <= 1; s += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(s * 0.165, 0.03, -0.02);
      var wm = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), wingStreak);
      wm.scale.set(0.32, 0.68, 1.15);
      var bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.10, 4, 6), creamBelly);
      bar.rotation.x = Math.PI * 0.5;
      bar.position.set(s * 0.035, 0.02, 0.02);
      wPiv.add(wm, bar);
      wPiv.userData = { baseRz: -s * 0.10 };
      wPiv.rotation.z = wPiv.userData.baseRz;
      torsoPivot.add(wPiv);
      wings.push({ piv: wPiv, side: s, baseRz: wPiv.userData.baseRz });
    }

    var tail = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), wingStreak);
    tail.scale.set(0.58, 0.16, 1.48);
    tail.position.set(0, 0.07, -0.23);
    tail.rotation.x = 0.48;
    torsoPivot.add(tail);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.20, 0.068);
    torsoPivot.add(headPivot);

    headPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.142, 16, 12), sparrowTan));
    var cap = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 10), chestnutCap);
    cap.scale.set(0.95, 0.62, 0.96);
    cap.position.set(0, 0.065, -0.01);
    headPivot.add(cap);

    for (var ch = -1; ch <= 1; ch += 2) {
      var cheek = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), whiteCheek);
      cheek.scale.set(0.55, 0.85, 0.90);
      cheek.position.set(ch * 0.108, -0.015, 0.045);
      headPivot.add(cheek);
    }
    addBigCartoonEyes(headPivot, 0.076, 0.022, 0.102, 0.042);

    // Short stout conical seed-cracking charcoal beak
    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.105, 8), beakSlate);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, -0.015, 0.165);
    headPivot.add(beak);

    prepShadows(root);
    return {
      group: root,
      update: raptorBirdUpdate(root, body, pose, torsoPivot, headPivot, wings, 0.27, -0.38)
    };
  }

  function createAcornsModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    root.add(body);

    var nutWarm = toyMat(0xb4692e, 0.36);
    var nutLight = toyMat(0xc87d3b, 0.38);
    var capDeep = toyMat(0x5c3618, 0.84);
    var capRim = toyMat(0x71421d, 0.82);
    var oakLeafMat = toyMat(0x16a34a, 0.54);
    var mossMat = toyMat(0x2e7d32, 0.78);

    var baseMound = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mossMat);
    baseMound.scale.set(1.18, 0.22, 1.05);
    baseMound.position.y = 0.028;
    body.add(baseMound);

    for (var lf = -1; lf <= 1; lf += 2) {
      var lMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), oakLeafMat);
      lMesh.scale.set(1.25, 0.18, 0.75);
      lMesh.position.set(lf * 0.20, 0.045, 0.02);
      lMesh.rotation.set(0.10, lf * -0.45, lf * -0.22);
      body.add(lMesh);
    }

    function addChunkyAcorn(x, y, z, rx, rz, scale, nutMat) {
      var ac = new THREE.Group();
      ac.position.set(x, y, z);
      ac.rotation.set(rx, 0, rz);
      ac.scale.setScalar(scale);

      var nut = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), nutMat);
      nut.scale.set(0.96, 1.18, 0.96);
      ac.add(nut);

      var tip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.055, 8), capDeep);
      tip.rotation.x = Math.PI;
      tip.position.y = -0.14;
      ac.add(tip);

      // Chunky textured acorn cap dome + rim collar + top stem nub
      var cap = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54), capDeep);
      cap.position.y = 0.042;
      ac.add(cap);

      var rim = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.022, 8, 18), capRim);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = 0.042;
      ac.add(rim);

      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.085, 8), capRim);
      stem.position.y = 0.19;
      stem.rotation.z = 0.22;
      ac.add(stem);

      body.add(ac);
      return ac;
    }

    addChunkyAcorn(-0.10, 0.18, -0.02, 0.08, 0.18, 1.06, nutWarm);
    addChunkyAcorn(0.12, 0.15, 0.04, 0.16, -0.24, 0.94, nutLight);
    addChunkyAcorn(-0.01, 0.11, 0.16, 0.95, 0.35, 0.78, nutWarm);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        if (anim === 'idle' && !calm) {
          body.rotation.y = Math.sin(time * 1.8) * 0.06;
        } else if (anim === 'hop') {
          body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.24;
        } else if (anim === 'eat') {
          var p = 1.08 + Math.sin(animT * 8) * 0.06;
          body.scale.set(p, p, p);
        } else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 6.0)) * 0.18;
          body.rotation.y = calm ? 0 : Math.sin(time * 4.5) * 0.24;
        } else if (anim === 'sad') {
          body.scale.set(1.06, 0.72, 1.06);
        }
      }
    };
  }

  function createSquirrelModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.0;
    root.add(body);

    // 3/4 view highlights HUGE fluffy S-curved tail + acorn held in paws + happy face!
    var pose = new THREE.Group();
    pose.rotation.y = -0.44;
    body.add(pose);

    var chestnutFur = toyMat(0xd95f18, 0.56);
    var russetBack = toyMat(0xb45309, 0.62);
    var creamBelly = toyMat(0xfef3c7, 0.70);
    var earTuftMat = toyMat(0x7c2d12, 0.66);
    var pinkCheek = toyMat(0xfb7185, 0.56);
    var acornNut = toyMat(0x854d0e, 0.44);
    var acornCap = toyMat(0x451a03, 0.80);

    // Large resting back haunches & paws anchored firmly on y = 0
    for (var s = -1; s <= 1; s += 2) {
      var hip = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), russetBack);
      hip.scale.set(0.88, 1.05, 1.25);
      hip.position.set(s * 0.115, 0.095, -0.02);
      pose.add(hip);
      var foot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), chestnutFur);
      foot.scale.set(0.85, 0.50, 1.65);
      foot.position.set(s * 0.115, 0.024, 0.105);
      pose.add(foot);
    }

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), chestnutFur);
    torso.scale.set(0.90, 1.22, 0.96);
    torso.position.set(0, 0.21, 0.01);
    pose.add(torso);

    var tummy = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 10), creamBelly);
    tummy.scale.set(0.84, 1.12, 0.66);
    tummy.position.set(0, 0.195, 0.098);
    pose.add(tummy);

    // Cute front paws clasping a prized acorn cleanly at chest level
    for (var ps = -1; ps <= 1; ps += 2) {
      var arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.10, 6, 8), chestnutFur);
      arm.position.set(ps * 0.088, 0.22, 0.14);
      arm.rotation.set(0.95, 0, -ps * 0.35);
      pose.add(arm);
    }
    var heldAcorn = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), acornNut);
    heldAcorn.scale.set(0.92, 1.18, 0.92);
    heldAcorn.position.set(0, 0.21, 0.21);
    var heldCap = new THREE.Mesh(new THREE.SphereGeometry(0.060, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), acornCap);
    heldCap.position.set(0, 0.23, 0.21);
    pose.add(heldAcorn, heldCap);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.40, 0.055);
    pose.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 12), chestnutFur);
    head.scale.set(1.02, 0.94, 1.02);
    headPivot.add(head);

    var muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), creamBelly);
    muzzle.scale.set(1.05, 0.78, 0.85);
    muzzle.position.set(0, -0.038, 0.085);
    headPivot.add(muzzle);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), acornCap);
    nose.position.set(0, -0.012, 0.142);
    headPivot.add(nose);

    for (var er = -1; er <= 1; er += 2) {
      var ear = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.11, 8), chestnutFur);
      ear.position.set(er * 0.076, 0.125, -0.01);
      ear.rotation.z = -er * 0.18;
      var tuft = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.055, 6), earTuftMat);
      tuft.position.set(er * 0.088, 0.18, -0.01);
      tuft.rotation.z = -er * 0.18;
      headPivot.add(ear, tuft);

      var ck = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), pinkCheek);
      ck.scale.set(1.0, 0.8, 0.5);
      ck.position.set(er * 0.088, -0.026, 0.098);
      headPivot.add(ck);
    }
    addBigCartoonEyes(headPivot, 0.062, 0.028, 0.106, 0.040);

    // Big signature bushy S-plumed squirrel tail curling proudly overhead
    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.10, -0.11);
    var tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.0, 0.0),
      new THREE.Vector3(0, 0.12, -0.19),
      new THREE.Vector3(0, 0.36, -0.25),
      new THREE.Vector3(0, 0.52, -0.11),
      new THREE.Vector3(0, 0.48, -0.02)
    ]);
    tailPivot.add(new THREE.Mesh(createTaperedTubeGeometry(tCurve, 22, 12, function (u) {
      return 0.055 + Math.sin(Math.min(1, u * 0.88) * Math.PI) * 0.095;
    }), chestnutFur));
    var tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.110, 12, 10), creamBelly);
    tailTip.scale.set(0.95, 1.08, 0.95);
    tailTip.position.set(0, 0.48, -0.02);
    tailPivot.add(tailTip);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        pose.rotation.y = -0.44;
        headPivot.rotation.set(0, 0, 0);
        tailPivot.rotation.set(0, 0, 0);
        if (anim === 'idle' && !calm) {
          tailPivot.rotation.x = Math.sin(time * 4.4) * 0.12;
          headPivot.rotation.y = Math.sin(time * 2.2) * 0.16;
        } else if (anim === 'hop') {
          body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.32;
          tailPivot.rotation.x = -0.22;
        } else if (anim === 'eat') {
          headPivot.rotation.x = 0.28 + Math.sin(animT * 14) * 0.18;
        } else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 6.5)) * 0.22;
          tailPivot.rotation.z = calm ? 0 : Math.sin(time * 9) * 0.18;
        } else if (anim === 'sad') {
          body.scale.set(1.06, 0.76, 1.06);
          headPivot.rotation.x = 0.42;
          tailPivot.rotation.x = 0.38;
        }
      }
    };
  }

  function createWeaselModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.12;
    root.add(body);

    // Rich cinnamon-russet upper coat + crisp snowy-white throat/belly (cleanly distinct from cream masked ferret!)
    var pose = new THREE.Group();
    pose.rotation.y = -0.46;
    body.add(pose);

    var russetBrown = toyMat(0x9a3412, 0.58);
    var snowWhite = toyMat(0xf8fafc, 0.68);
    var darkTip = toyMat(0x271c19, 0.66);
    var pinkNose = toyMat(0xfb7185, 0.48);

    var legs = addQuadrupedLimbs(pose, russetBrown, snowWhite, [
      { x: -0.075, y: -0.025, z: 0.15, r: 0.028, len: 0.075 },
      { x: 0.075, y: -0.025, z: 0.15, r: 0.028, len: 0.075 },
      { x: -0.082, y: -0.025, z: -0.15, r: 0.032, len: 0.075 },
      { x: 0.082, y: -0.025, z: -0.15, r: 0.032, len: 0.075 }
    ]);

    var spineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.01, -0.22),
      new THREE.Vector3(0, 0.03, -0.06),
      new THREE.Vector3(0, 0.07, 0.10),
      new THREE.Vector3(0, 0.16, 0.21)
    ]);
    pose.add(new THREE.Mesh(createTaperedTubeGeometry(spineCurve, 22, 12, function (u) {
      return 0.074 + Math.sin(u * Math.PI) * 0.026;
    }), russetBrown));

    var whiteCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, -0.16),
      new THREE.Vector3(0, 0.00, 0.04),
      new THREE.Vector3(0, 0.10, 0.215)
    ]);
    pose.add(new THREE.Mesh(createTaperedTubeGeometry(whiteCurve, 16, 10, function (u) {
      return 0.056 + Math.sin(u * Math.PI) * 0.014;
    }), snowWhite));

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.19, 0.23);
    pose.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.102, 14, 12), russetBrown);
    head.scale.set(0.92, 0.84, 1.18);
    headPivot.add(head);

    var chin = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), snowWhite);
    chin.scale.set(0.90, 0.56, 1.05);
    chin.position.set(0, -0.042, 0.042);
    headPivot.add(chin);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 6), pinkNose);
    nose.position.set(0, -0.010, 0.120);
    headPivot.add(nose);

    for (var er = -1; er <= 1; er += 2) {
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), russetBrown);
      ear.scale.set(0.9, 1.0, 0.45);
      ear.position.set(er * 0.072, 0.072, -0.01);
      headPivot.add(ear);
    }
    addBigCartoonEyes(headPivot, 0.048, 0.024, 0.092, 0.032);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.0, -0.23);
    var wTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.16, 6, 8), russetBrown);
    wTail.rotation.x = 1.24;
    wTail.position.set(0, 0.02, -0.08);
    var wTip = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 6), darkTip);
    wTip.position.set(0, 0.045, -0.17);
    tailPivot.add(wTail, wTip);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.12, -0.46)
    };
  }

  function createRedFoxModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.21;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.50;
    body.add(pose);

    var foxOrange = toyMat(0xea580c, 0.56);
    var jetBlack = toyMat(0x111827, 0.68);
    var snowWhite = toyMat(0xf8fafc, 0.70);

    // Tall sleek JET-BLACK fox stockings grounded at y = 0
    var legs = addQuadrupedLimbs(pose, jetBlack, jetBlack, [
      { x: -0.088, y: -0.04, z: 0.14, r: 0.030, len: 0.14 },
      { x: 0.088, y: -0.04, z: 0.14, r: 0.030, len: 0.14 },
      { x: -0.092, y: -0.04, z: -0.14, r: 0.032, len: 0.14 },
      { x: 0.092, y: -0.04, z: -0.14, r: 0.032, len: 0.14 }
    ]);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), foxOrange);
    torso.scale.set(0.84, 0.88, 1.28);
    pose.add(torso);

    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), snowWhite);
    chest.scale.set(0.85, 0.92, 0.72);
    chest.position.set(0, -0.015, 0.135);
    pose.add(chest);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.14, 0.20);
    pose.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), foxOrange);
    head.scale.set(1.06, 0.90, 0.98);
    headPivot.add(head);

    var cheek = new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 10), snowWhite);
    cheek.scale.set(1.24, 0.56, 0.76);
    cheek.position.set(0, -0.045, 0.04);
    headPivot.add(cheek);

    var snout = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.155, 10), foxOrange);
    snout.rotation.x = Math.PI * 0.5;
    snout.position.set(0, -0.025, 0.145);
    headPivot.add(snout);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), jetBlack);
    nose.position.set(0, -0.022, 0.222);
    headPivot.add(nose);

    for (var er = -1; er <= 1; er += 2) {
      var ear = new THREE.Mesh(new THREE.ConeGeometry(0.050, 0.135, 8), foxOrange);
      ear.position.set(er * 0.080, 0.135, -0.01);
      ear.rotation.z = -er * 0.22;
      var earTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.068, 8), jetBlack);
      earTip.position.set(er * 0.089, 0.175, -0.01);
      earTip.rotation.z = -er * 0.22;
      headPivot.add(ear, earTip);
    }
    addBigCartoonEyes(headPivot, 0.060, 0.028, 0.098, 0.036);

    // Big iconic fluffy orange fox brush tail ending in a crisp snowy-white tip
    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.0, -0.22);
    var foxTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.22, 6, 8), foxOrange);
    foxTail.rotation.x = 0.92;
    foxTail.position.set(0, -0.03, -0.11);
    var foxTip = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), snowWhite);
    foxTip.scale.set(0.95, 0.95, 1.35);
    foxTip.position.set(0, -0.08, -0.24);
    tailPivot.add(foxTail, foxTip);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.21, -0.50)
    };
  }

  function createWolfModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.50);
    var body = new THREE.Group();
    body.position.y = 0.23;
    root.add(body);

    // Dark charcoal & timber-ash Woodland Wolf turned 3/4 view to show proud muzzle, ears & back saddle
    var pose = new THREE.Group();
    pose.rotation.y = -0.54;
    body.add(pose);

    var timberCharcoal = toyMat(0x334155, 0.64);
    var ashGray = toyMat(0x64748b, 0.66);
    var paleCream = toyMat(0xcbd5e1, 0.72);
    var noseBlack = toyMat(0x0f172a, 0.54);
    var amberEye = glossToyEyeMat(0xf59e0b);
    var shineM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });

    var legs = addQuadrupedLimbs(pose, ashGray, timberCharcoal, [
      { x: -0.11, y: -0.04, z: 0.16, r: 0.040, len: 0.16 },
      { x: 0.11, y: -0.04, z: 0.16, r: 0.040, len: 0.16 },
      { x: -0.11, y: -0.04, z: -0.16, r: 0.040, len: 0.16 },
      { x: 0.11, y: -0.04, z: -0.16, r: 0.040, len: 0.16 }
    ]);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 12), ashGray);
    torso.scale.set(0.88, 0.92, 1.38);
    pose.add(torso);

    var backMantle = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), timberCharcoal);
    backMantle.scale.set(0.88, 0.58, 1.15);
    backMantle.position.set(0, 0.098, -0.02);
    pose.add(backMantle);

    var mane = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), timberCharcoal);
    mane.scale.set(0.84, 0.88, 0.74);
    mane.position.set(0, 0.035, 0.16);
    pose.add(mane);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.17, 0.24);
    pose.add(headPivot);

    var wSkull = new THREE.Mesh(new THREE.SphereGeometry(0.128, 14, 12), timberCharcoal);
    wSkull.scale.set(0.90, 0.92, 1.12);
    headPivot.add(wSkull);
    var snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.122, 6, 8), paleCream);
    snout.rotation.x = Math.PI * 0.5;
    snout.position.set(0, -0.026, 0.162);
    headPivot.add(snout);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), noseBlack);
    nose.position.set(0, -0.015, 0.242);
    headPivot.add(nose);

    for (var er = -1; er <= 1; er += 2) {
      var ear = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.132, 8), timberCharcoal);
      ear.position.set(er * 0.082, 0.145, -0.01);
      ear.rotation.z = -er * 0.14;
      headPivot.add(ear);

      // Fiery amber timber-wolf eyes
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), amberEye);
      eye.position.set(er * 0.066, 0.036, 0.115);
      var pup = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 8), noseBlack);
      pup.position.set(0, 0, 0.018);
      var gleam = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), shineM);
      gleam.position.set(0.008, 0.009, 0.018);
      pup.add(gleam);
      eye.add(pup);
      headPivot.add(eye);
    }

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.02, -0.26);
    var wolfTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.20, 6, 8), timberCharcoal);
    wolfTail.rotation.x = 0.85;
    wolfTail.position.set(0, -0.05, -0.09);
    tailPivot.add(wolfTail);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.23, -0.54)
    };
  }

  function createWildBerriesModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.50);
    var body = new THREE.Group();
    root.add(body);

    var shrubDark = toyMat(0x14532d, 0.68);
    var shrubMid = toyMat(0x15803d, 0.62);
    var shrubLight = toyMat(0x22c55e, 0.58);
    var rubyMat = toyMat(0xe11d48, 0.28);
    var blackBerry = toyMat(0x311042, 0.24);
    var petalWhite = toyMat(0xfef2f2, 0.45);
    var stemBrown = toyMat(0x6b4226, 0.78);

    // Rich layered bramble bush domes rooted at y = 0
    var mounds = [
      { x: 0, y: 0.14, z: 0, r: 0.26, mat: shrubDark },
      { x: -0.15, y: 0.18, z: 0.08, r: 0.18, mat: shrubMid },
      { x: 0.16, y: 0.20, z: 0.06, r: 0.18, mat: shrubMid },
      { x: 0.0, y: 0.28, z: -0.04, r: 0.20, mat: shrubLight },
      { x: 0.02, y: 0.16, z: 0.18, r: 0.15, mat: shrubLight }
    ];
    for (var m = 0; m < mounds.length; m++) {
      var mb = new THREE.Mesh(new THREE.DodecahedronGeometry(mounds[m].r, 1), mounds[m].mat);
      mb.position.set(mounds[m].x, mounds[m].y, mounds[m].z);
      body.add(mb);
    }

    var woodyFork = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.16, 8), stemBrown);
    woodyFork.position.y = 0.07;
    body.add(woodyFork);

    // Jutting glossy bramble leaf sprays around base so bush silhouette pops cleanly
    var lfGeo = new THREE.SphereGeometry(0.105, 10, 8);
    var leafPts = [
      [-0.25, 0.14, 0.14, -0.45, 0.35], [0.25, 0.15, 0.14, 0.45, -0.35],
      [-0.18, 0.30, -0.10, -0.55, 0.25], [0.18, 0.32, -0.08, 0.55, -0.25]
    ];
    for (var lf = 0; lf < leafPts.length; lf++) {
      var lfm = new THREE.Mesh(lfGeo, shrubLight);
      lfm.scale.set(1.25, 0.22, 0.72);
      lfm.position.set(leafPts[lf][0], leafPts[lf][1], leafPts[lf][2]);
      lfm.rotation.set(0.28, leafPts[lf][3], leafPts[lf][4]);
      body.add(lfm);
    }

    // Glossy clustered berries & tiny white bramble flowers
    var berrySpots = [
      [-0.14, 0.28, 0.20, rubyMat], [-0.19, 0.23, 0.23, rubyMat], [-0.11, 0.22, 0.25, rubyMat],
      [0.14, 0.30, 0.19, blackBerry], [0.19, 0.25, 0.22, blackBerry], [0.11, 0.23, 0.24, blackBerry],
      [0.02, 0.42, 0.10, rubyMat], [0.06, 0.39, 0.14, rubyMat], [-0.03, 0.39, 0.13, rubyMat],
      [-0.08, 0.15, 0.28, blackBerry], [0.06, 0.16, 0.29, rubyMat]
    ];
    var berryGeo = new THREE.SphereGeometry(0.044, 10, 8);
    for (var b = 0; b < berrySpots.length; b++) {
      var bs = berrySpots[b];
      var berry = new THREE.Mesh(berryGeo, bs[3]);
      berry.position.set(bs[0], bs[1], bs[2]);
      body.add(berry);
    }

    var flowerSpots = [[-0.20, 0.33, 0.08], [0.21, 0.34, 0.06]];
    for (var f = 0; f < flowerSpots.length; f++) {
      var fl = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), petalWhite);
      fl.scale.set(1.1, 0.6, 1.1);
      fl.position.set(flowerSpots[f][0], flowerSpots[f][1], flowerSpots[f][2]);
      body.add(fl);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        if (anim === 'idle' && !calm) body.rotation.z = Math.sin(time * 2.1) * 0.04;
        else if (anim === 'hop') body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.20;
        else if (anim === 'eat') body.scale.set(1.08, 1.08, 1.08);
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 6.0)) * 0.16;
        else if (anim === 'sad') body.scale.set(1.08, 0.68, 1.08);
      }
    };
  }

  function createFieldMouseModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.0;
    root.add(body);

    // Chubby round harvest-gold mouse with HUGE round pink-lined ears & cute curving pink tail!
    var pose = new THREE.Group();
    pose.rotation.y = -0.36;
    body.add(pose);

    var harvestTan = toyMat(0xb88b58, 0.64);
    var bellyCream = toyMat(0xfef3c7, 0.70);
    var earPink = toyMat(0xf9a8d4, 0.54);
    var pinkTail = toyMat(0xf472b6, 0.50);
    var darkWhisker = toyMat(0x1f2937, 0.70);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), harvestTan);
    torso.scale.set(0.96, 0.88, 1.18);
    torso.position.set(0, 0.155, -0.02);
    pose.add(torso);

    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), bellyCream);
    belly.scale.set(0.92, 0.76, 0.90);
    belly.position.set(0, 0.115, 0.045);
    pose.add(belly);

    // Tiny pink feet planted at y = 0
    for (var s = -1; s <= 1; s += 2) {
      var backFoot = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 6), pinkTail);
      backFoot.scale.set(0.8, 0.45, 1.55);
      backFoot.position.set(s * 0.115, 0.020, 0.03);
      var hand = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), pinkTail);
      hand.position.set(s * 0.075, 0.045, 0.14);
      pose.add(backFoot, hand);
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.22, 0.15);
    pose.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), harvestTan);
    head.scale.set(0.98, 0.88, 1.12);
    headPivot.add(head);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), pinkTail);
    nose.position.set(0, -0.015, 0.142);
    headPivot.add(nose);

    // Iconic HUGE round mouse ears
    for (var er = -1; er <= 1; er += 2) {
      var earDisc = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 10), harvestTan);
      earDisc.scale.set(1.0, 1.0, 0.28);
      earDisc.position.set(er * 0.105, 0.105, -0.015);
      earDisc.rotation.y = er * -0.25;
      headPivot.add(earDisc);

      var earInner = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 8), earPink);
      earInner.scale.set(1.0, 1.0, 0.28);
      earInner.position.set(er * 0.105, 0.105, 0.002);
      earInner.rotation.y = er * -0.25;
      headPivot.add(earInner);

      for (var w = -1; w <= 1; w += 2) {
        var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.10, 4), darkWhisker);
        wh.rotation.z = Math.PI * 0.5 + w * 0.18;
        wh.position.set(er * 0.075, -0.018 + w * 0.012, 0.115);
        headPivot.add(wh);
      }
    }
    addBigCartoonEyes(headPivot, 0.056, 0.024, 0.105, 0.038);

    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.07, -0.18);
    var mTailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, -0.03, -0.14),
      new THREE.Vector3(0.14, 0.04, -0.24)
    ]);
    tailPivot.add(new THREE.Mesh(new THREE.TubeGeometry(mTailCurve, 12, 0.015, 6, false), pinkTail));
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        pose.rotation.y = -0.36;
        headPivot.rotation.set(0, 0, 0);
        tailPivot.rotation.set(0, 0, 0);
        if (anim === 'idle' && !calm) {
          headPivot.rotation.y = Math.sin(time * 3.0) * 0.18;
          tailPivot.rotation.y = Math.sin(time * 5.0) * 0.24;
        } else if (anim === 'hop') {
          body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.30;
        } else if (anim === 'eat') {
          headPivot.rotation.x = Math.sin(animT * 14) * 0.24;
        } else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 7.0)) * 0.20;
        } else if (anim === 'sad') {
          body.scale.set(1.08, 0.72, 1.08);
          headPivot.rotation.x = 0.38;
        }
      }
    };
  }

  function createBarnOwlModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.0;
    root.add(body);

    // Tall snowy-chest golden-apricot Owl with unmistakable WHITE HEART-SHAPED facial disc & NO ear tufts!
    var pose = new THREE.Group();
    pose.rotation.y = -0.18;
    body.add(pose);

    var snowWhite = toyMat(0xfafaf9, 0.68);
    var goldBuff = toyMat(0xd99b4e, 0.58);
    var backBrown = toyMat(0x9a6b3b, 0.62);
    var rimCaramel = toyMat(0xb45309, 0.62);
    var beakPale = toyMat(0xfde68a, 0.44);
    var talonMat = toyMat(0xeab308, 0.50);
    var darkEye = glossToyEyeMat(0x0f172a);
    var shineM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });

    addRaptorLegsAndFeet(pose, 0.075, 0.14, snowWhite, talonMat);

    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.38, 0);
    pose.add(torsoPivot);

    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 12), snowWhite);
    chest.scale.set(0.92, 1.24, 0.88);
    torsoPivot.add(chest);

    var mantle = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 12), goldBuff);
    mantle.scale.set(0.96, 1.18, 0.72);
    mantle.position.set(0, 0.02, -0.055);
    torsoPivot.add(mantle);

    var wings = [];
    for (var ws = -1; ws <= 1; ws += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(ws * 0.18, 0.08, -0.02);
      var wOuter = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), goldBuff);
      wOuter.scale.set(0.32, 1.18, 0.78);
      wOuter.position.set(ws * 0.01, -0.10, -0.02);
      var wSpot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), backBrown);
      wSpot.scale.set(0.45, 1.1, 0.75);
      wSpot.position.set(ws * 0.03, -0.12, 0.02);
      wPiv.add(wOuter, wSpot);
      wPiv.userData = { baseRz: ws * 0.08 };
      wPiv.rotation.z = wPiv.userData.baseRz;
      torsoPivot.add(wPiv);
      wings.push({ piv: wPiv, side: ws, baseRz: wPiv.userData.baseRz });
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.25, 0.05);
    torsoPivot.add(headPivot);

    var crown = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), goldBuff);
    crown.scale.set(1.04, 0.94, 0.98);
    headPivot.add(crown);

    // Signature Barn Owl HEART-SHAPED snowy-white facial disc framed in caramel!
    var heartFrame = new THREE.Group();
    heartFrame.position.set(0, 0.0, 0.075);
    for (var hs = -1; hs <= 1; hs += 2) {
      var lRim = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), rimCaramel);
      lRim.scale.set(1.02, 1.05, 0.44);
      lRim.position.set(hs * 0.048, 0.02, 0.008);
      var lDisc = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 10), snowWhite);
      lDisc.scale.set(1.0, 1.04, 0.46);
      lDisc.position.set(hs * 0.046, 0.02, 0.020);
      heartFrame.add(lRim, lDisc);
    }
    var heartChin = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.11, 8), snowWhite);
    heartChin.rotation.x = Math.PI;
    heartChin.scale.set(1.1, 1.0, 0.35);
    heartChin.position.set(0, -0.055, 0.022);
    heartFrame.add(heartChin);
    headPivot.add(heartFrame);

    for (var e = -1; e <= 1; e += 2) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), darkEye);
      eye.position.set(e * 0.055, 0.025, 0.132);
      var gl = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), shineM);
      gl.position.set(0.01, 0.01, 0.022);
      eye.add(gl);
      headPivot.add(eye);
    }

    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.068, 8), beakPale);
    beak.rotation.x = Math.PI * 0.68;
    beak.position.set(0, -0.018, 0.155);
    headPivot.add(beak);

    prepShadows(root);
    return {
      group: root,
      update: raptorBirdUpdate(root, body, pose, torsoPivot, headPivot, wings, 0.38, -0.18)
    };
  }

  function createGreatHornedOwlModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.54);
    var body = new THREE.Group();
    body.position.y = 0.0;
    root.add(body);

    // Big chunky dark espresso owl with tall angled FEATHER EAR HORNS & fierce blazing yellow eyes!
    var pose = new THREE.Group();
    pose.rotation.y = -0.16;
    body.add(pose);

    var umberDark = toyMat(0x4a2c18, 0.62);
    var featherMid = toyMat(0x6e4326, 0.62);
    var buffBreast = toyMat(0xd6b58d, 0.68);
    var snowBib = toyMat(0xfef3c7, 0.68);
    var hornTip = toyMat(0x27150a, 0.68);
    var beakBlack = toyMat(0x1f2937, 0.42);
    var talonGold = toyMat(0xd97706, 0.52);
    var yellowEye = glossToyEyeMat(0xfacc15);
    var pupilBlack = glossToyEyeMat(0x0f172a);
    var shineM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });

    addRaptorLegsAndFeet(pose, 0.092, 0.14, featherMid, talonGold);

    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.42, 0);
    pose.add(torsoPivot);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), umberDark);
    torso.scale.set(0.96, 1.18, 0.94);
    torsoPivot.add(torso);

    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.195, 14, 12), buffBreast);
    chest.scale.set(0.86, 1.08, 0.66);
    chest.position.set(0, -0.015, 0.115);
    torsoPivot.add(chest);

    var whiteBib = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), snowBib);
    whiteBib.scale.set(1.12, 0.62, 0.55);
    whiteBib.position.set(0, 0.145, 0.165);
    torsoPivot.add(whiteBib);

    for (var hb = 0; hb < 4; hb++) {
      var bar = new THREE.Mesh(new THREE.TorusGeometry(0.105 - hb * 0.012, 0.010, 6, 14, Math.PI * 0.58), umberDark);
      bar.rotation.set(Math.PI * 0.52, 0, Math.PI * 0.21);
      bar.position.set(0, 0.065 - hb * 0.055, 0.172 - hb * 0.010);
      torsoPivot.add(bar);
    }

    var wings = [];
    for (var ws = -1; ws <= 1; ws += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(ws * 0.22, 0.08, -0.02);
      var wMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), umberDark);
      wMesh.scale.set(0.32, 1.18, 0.85);
      wMesh.position.set(ws * 0.01, -0.11, -0.02);
      wPiv.add(wMesh);
      wPiv.userData = { baseRz: ws * 0.10 };
      wPiv.rotation.z = wPiv.userData.baseRz;
      torsoPivot.add(wPiv);
      wings.push({ piv: wPiv, side: ws, baseRz: wPiv.userData.baseRz });
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.27, 0.04);
    torsoPivot.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.172, 16, 12), featherMid);
    head.scale.set(1.06, 0.94, 0.98);
    headPivot.add(head);

    // Tall iconic feathered EAR HORNS tilted sharply outward
    for (var hr = -1; hr <= 1; hr += 2) {
      var hPiv = new THREE.Group();
      hPiv.position.set(hr * 0.105, 0.12, 0.02);
      hPiv.rotation.z = -hr * 0.48;
      var horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.155, 8), umberDark);
      horn.position.y = 0.068;
      var tip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.068, 8), hornTip);
      tip.position.y = 0.125;
      hPiv.add(horn, tip);
      headPivot.add(hPiv);

      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), yellowEye);
      eye.position.set(hr * 0.072, 0.024, 0.135);
      var pup = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), pupilBlack);
      pup.position.set(0, 0, 0.028);
      var gleam = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), shineM);
      gleam.position.set(0.01, 0.012, 0.026);
      pup.add(gleam);
      eye.add(pup);
      headPivot.add(eye);

      var brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.088, 4, 6), umberDark);
      brow.position.set(hr * 0.075, 0.076, 0.145);
      brow.rotation.z = Math.PI * 0.5 + hr * 0.34;
      headPivot.add(brow);
    }

    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.085, 8), beakBlack);
    beak.rotation.x = Math.PI * 0.72;
    beak.position.set(0, -0.025, 0.175);
    headPivot.add(beak);

    prepShadows(root);
    return {
      group: root,
      update: raptorBirdUpdate(root, body, pose, torsoPivot, headPivot, wings, 0.42, -0.16)
    };
  }

  function createFallenLeavesModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.52);
    var body = new THREE.Group();
    root.add(body);

    // Compact dark forest compost bed piled HIGH with tilted colorful AUTUMN leaves (crimson, orange, amber gold)!
    var soilMat = toyMat(0x4a2f24, 0.88);
    var stemMat = toyMat(0x3e2723, 0.84);
    var leafColors = [
      toyMat(0xdc2626, 0.48),
      toyMat(0xf97316, 0.46),
      toyMat(0xfacc15, 0.46),
      toyMat(0xea580c, 0.48),
      toyMat(0xb91c1c, 0.50)
    ];

    var soilMound = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), soilMat);
    soilMound.scale.set(1.18, 0.24, 1.12);
    soilMound.position.y = 0.028;
    body.add(soilMound);

    var autumnSpecs = [
      { x: -0.17, y: 0.11, z: 0.12, rx: 0.72, ry: 0.35, rz: 0.32, s: 1.16, c: 0 },
      { x: 0.17, y: 0.12, z: 0.10, rx: 0.68, ry: -0.35, rz: -0.30, s: 1.15, c: 1 },
      { x: 0.00, y: 0.17, z: 0.00, rx: 0.55, ry: 0.08, rz: 0.08, s: 1.24, c: 2 },
      { x: -0.12, y: 0.16, z: -0.11, rx: 0.82, ry: -0.45, rz: 0.24, s: 1.08, c: 3 },
      { x: 0.14, y: 0.16, z: -0.10, rx: 0.78, ry: 0.42, rz: -0.24, s: 1.08, c: 4 },
      { x: 0.01, y: 0.10, z: 0.20, rx: 0.92, ry: -0.12, rz: 0.12, s: 1.06, c: 1 },
      { x: -0.04, y: 0.23, z: 0.03, rx: 0.42, ry: 0.52, rz: -0.28, s: 1.00, c: 0 }
    ];
    var fallenMeshes = [];
    for (var i = 0; i < autumnSpecs.length; i++) {
      var sp = autumnSpecs[i];
      var lGrp = new THREE.Group();
      lGrp.position.set(sp.x, sp.y, sp.z);
      lGrp.rotation.set(sp.rx, sp.ry, sp.rz);
      lGrp.scale.setScalar(sp.s);

      // Bold angled 3-lobe autumn leaf star facing player cleanly
      var center = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), leafColors[sp.c]);
      center.scale.set(1.05, 0.20, 1.05);
      lGrp.add(center);
      for (var p = -1; p <= 1; p++) {
        var lobe = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.145, 6), leafColors[sp.c]);
        lobe.scale.set(1.0, 1.0, 0.24);
        lobe.rotation.set(Math.PI * 0.46, 0, p * 0.65);
        lobe.position.set(Math.sin(p * 0.65) * 0.078, 0.014, Math.cos(p * 0.65) * 0.078);
        lGrp.add(lobe);
      }
      var twigStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.010, 0.08, 6), stemMat);
      twigStem.rotation.x = Math.PI * 0.45;
      twigStem.position.set(0, 0.01, -0.09);
      lGrp.add(twigStem);

      lGrp.userData = { baseRx: sp.rx, baseRy: sp.ry, phase: i * 0.8 };
      body.add(lGrp);
      fallenMeshes.push(lGrp);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < fallenMeshes.length; i++) {
          var fl = fallenMeshes[i];
          fl.rotation.x = fl.userData.baseRx + (calm ? 0 : Math.sin(time * 2.2 + fl.userData.phase) * 0.05);
        }
        if (anim === 'hop') body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.20;
        else if (anim === 'eat') body.scale.set(1.08, 1.08, 1.08);
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 5.8)) * 0.16;
        else if (anim === 'sad') body.scale.set(1.08, 0.68, 1.08);
      }
    };
  }

  function createEarthwormModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.50);
    var body = new THREE.Group();
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = 0.28;
    body.add(pose);

    var soilMat = toyMat(0x4a2f24, 0.88);
    var wormCoral = toyMat(0xf45d75, 0.42);
    var bandCream = toyMat(0xfecdd3, 0.46);
    var ringDark = toyMat(0xbe123c, 0.54);
    var mouthMat = toyMat(0x9f1239, 0.56);

    // Rich dark soil mound at base so earthworm clearly emerges out of forest humus!
    var dirtPile = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 1), soilMat);
    dirtPile.scale.set(1.22, 0.30, 1.12);
    dirtPile.position.set(-0.04, 0.04, -0.04);
    pose.add(dirtPile);

    var wormPts = [
      { x: -0.18, y: 0.08, z: -0.18, r: 0.054 },
      { x: -0.12, y: 0.14, z: -0.08, r: 0.064 },
      { x: -0.04, y: 0.22, z: 0.00, r: 0.072, band: true },
      { x: 0.04, y: 0.17, z: 0.08, r: 0.072, band: true },
      { x: 0.08, y: 0.15, z: 0.18, r: 0.070 },
      { x: 0.04, y: 0.25, z: 0.26, r: 0.074 },
      { x: 0.00, y: 0.35, z: 0.30, r: 0.078, head: true }
    ];
    var segs = [];
    for (var i = 0; i < wormPts.length; i++) {
      var wp = wormPts[i];
      var sg = new THREE.Group();
      sg.position.set(wp.x, wp.y, wp.z);
      var orb = new THREE.Mesh(new THREE.SphereGeometry(wp.r, 14, 10), wp.band ? bandCream : wormCoral);
      if (wp.band) orb.scale.set(1.12, 1.08, 1.12);
      sg.add(orb);
      if (!wp.head) {
        var rCol = new THREE.Mesh(new THREE.TorusGeometry(wp.r * 0.94, 0.009, 6, 14), ringDark);
        sg.add(rCol);
      }
      sg.userData = { bx: wp.x, by: wp.y, bz: wp.z, idx: i };
      pose.add(sg);
      segs.push(sg);
    }

    var headGrp = segs[segs.length - 1];
    addBigCartoonEyes(headGrp, 0.036, 0.024, 0.060, 0.026);
    var smile = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.026, -0.015, 0.068),
        new THREE.Vector3(0, -0.028, 0.075),
        new THREE.Vector3(0.026, -0.015, 0.068)
      ]), 8, 0.007, 6, false),
      mouthMat
    );
    headGrp.add(smile);

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        pose.rotation.y = 0.28;
        for (var i = 0; i < segs.length; i++) {
          var sg = segs[i];
          var wave = calm ? 0 : Math.sin(time * 4.5 - sg.userData.idx * 0.75) * 0.022;
          sg.position.set(sg.userData.bx + wave * 0.5, sg.userData.by + wave, sg.userData.bz);
        }
        if (anim === 'hop') body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.24;
        else if (anim === 'eat') headGrp.rotation.x = Math.sin(animT * 12) * 0.28;
        else if (anim === 'happy') {
          body.position.y = Math.abs(Math.sin(time * 6.5)) * 0.16;
          pose.rotation.y = 0.28 + (calm ? 0 : Math.sin(time * 5.5) * 0.20);
        } else if (anim === 'sad') {
          body.scale.set(1.06, 0.68, 1.06);
        }
      }
    };
  }

  function createRobinModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);

    // Authentic American Robin: dark charcoal-slate gray head & back + vibrant tangerine-orange breast + slender golden bill!
    var pose = new THREE.Group();
    pose.rotation.y = -0.34;
    body.add(pose);

    var slateGray = toyMat(0x334155, 0.62);
    var wingDarkSlate = toyMat(0x1e293b, 0.66);
    var orangeBreast = toyMat(0xea580c, 0.52);
    var snowUndertail = toyMat(0xf8fafc, 0.68);
    var yellowBeak = toyMat(0xfbbf24, 0.40);
    var legCharcoal = toyMat(0x475569, 0.62);

    addRaptorLegsAndFeet(pose, 0.072, 0.16, slateGray, legCharcoal);

    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.32, 0);
    pose.add(torsoPivot);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), slateGray);
    torso.scale.set(0.88, 1.04, 1.06);
    torso.rotation.x = 0.16;
    torsoPivot.add(torso);

    var orangeFront = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), orangeBreast);
    orangeFront.scale.set(0.88, 0.96, 0.72);
    orangeFront.position.set(0, 0.015, 0.112);
    torsoPivot.add(orangeFront);

    var undertail = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), snowUndertail);
    undertail.scale.set(0.85, 0.58, 0.75);
    undertail.position.set(0, -0.115, 0.045);
    torsoPivot.add(undertail);

    var wings = [];
    for (var ws = -1; ws <= 1; ws += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(ws * 0.17, 0.03, -0.02);
      var wm = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), wingDarkSlate);
      wm.scale.set(0.32, 0.80, 1.15);
      wPiv.add(wm);
      wPiv.userData = { baseRz: -ws * 0.10 };
      wPiv.rotation.z = wPiv.userData.baseRz;
      torsoPivot.add(wPiv);
      wings.push({ piv: wPiv, side: ws, baseRz: wPiv.userData.baseRz });
    }

    var tail = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), wingDarkSlate);
    tail.scale.set(0.56, 0.15, 1.55);
    tail.position.set(0, 0.03, -0.24);
    tail.rotation.x = 0.25;
    torsoPivot.add(tail);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.24, 0.072);
    torsoPivot.add(headPivot);

    headPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.136, 16, 12), wingDarkSlate));
    for (var er = -1; er <= 1; er += 2) {
      var ring = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), snowUndertail);
      ring.scale.set(1.0, 1.0, 0.55);
      ring.position.set(er * 0.076, 0.020, 0.088);
      headPivot.add(ring);
    }
    addBigCartoonEyes(headPivot, 0.076, 0.022, 0.098, 0.040);

    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 8), yellowBeak);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, -0.015, 0.182);
    headPivot.add(beak);

    prepShadows(root);
    return {
      group: root,
      update: raptorBirdUpdate(root, body, pose, torsoPivot, headPivot, wings, 0.32, -0.34)
    };
  }

  function createCoopersHawkModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.50);
    var body = new THREE.Group();
    root.add(body);

    // Distinct woodland Cooper's Hawk: steel blue-slate back & cap + crisp white chest barred in bright RUFOUS orange + ruby eyes + banded long tail!
    var pose = new THREE.Group();
    pose.rotation.y = -0.32;
    body.add(pose);

    var blueSlate = toyMat(0x475569, 0.60);
    var capDark = toyMat(0x1e293b, 0.64);
    var chestWhite = toyMat(0xf8fafc, 0.68);
    var barRufous = toyMat(0xea580c, 0.56);
    var talonYellow = toyMat(0xfacc15, 0.44);
    var rubyEye = glossToyEyeMat(0xdc2626);
    var pupDark = glossToyEyeMat(0x0f172a);
    var shineM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });

    addRaptorLegsAndFeet(pose, 0.085, 0.16, blueSlate, talonYellow);

    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.40, 0);
    pose.add(torsoPivot);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 12), blueSlate);
    torso.scale.set(0.84, 1.26, 0.90);
    torso.rotation.x = 0.16;
    torsoPivot.add(torso);

    var breast = new THREE.Mesh(new THREE.SphereGeometry(0.162, 14, 12), chestWhite);
    breast.scale.set(0.82, 1.15, 0.64);
    breast.position.set(0, -0.01, 0.095);
    torsoPivot.add(breast);

    for (var rb = 0; rb < 4; rb++) {
      var rufBar = new THREE.Mesh(new THREE.TorusGeometry(0.088 - rb * 0.010, 0.014, 6, 14, Math.PI * 0.62), barRufous);
      rufBar.rotation.set(Math.PI * 0.52, 0, Math.PI * 0.19);
      rufBar.position.set(0, 0.072 - rb * 0.050, 0.148 - rb * 0.010);
      torsoPivot.add(rufBar);
    }

    // Long slender square barred blue-gray accipiter tail
    var tailGroup = new THREE.Group();
    tailGroup.position.set(0, -0.17, -0.13);
    tailGroup.rotation.x = -0.35;
    var tailPlank = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.34), blueSlate);
    tailPlank.position.z = -0.16;
    tailGroup.add(tailPlank);
    for (var tb = 0; tb < 3; tb++) {
      var tStripe = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.028, 0.035), capDark);
      tStripe.position.z = -0.08 - tb * 0.095;
      tailGroup.add(tStripe);
    }
    torsoPivot.add(tailGroup);

    // Agile tucked swept woodland-pursuit wings
    var wings = [];
    for (var ws = -1; ws <= 1; ws += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(ws * 0.16, 0.10, -0.02);
      var wBase = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), blueSlate);
      wBase.scale.set(1.22, 0.20, 0.58);
      wBase.position.set(ws * 0.16, 0, -0.04);
      wBase.rotation.y = -ws * 0.36;
      wPiv.add(wBase);
      var wTip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), capDark);
      wTip.scale.set(1.38, 0.16, 0.42);
      wTip.position.set(ws * 0.30, -0.02, -0.10);
      wTip.rotation.y = -ws * 0.44;
      wPiv.add(wTip);
      wPiv.userData = { baseRz: sOr(ws) * 0.38 };
      wPiv.rotation.z = wPiv.userData.baseRz;
      torsoPivot.add(wPiv);
      wings.push({ piv: wPiv, side: ws, baseRz: wPiv.userData.baseRz });
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.27, 0.068);
    torsoPivot.add(headPivot);

    headPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12), blueSlate));
    var darkCap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), capDark);
    darkCap.scale.set(0.96, 0.55, 0.96);
    darkCap.position.set(0, 0.062, -0.01);
    headPivot.add(darkCap);

    for (var er = -1; er <= 1; er += 2) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), rubyEye);
      eye.position.set(er * 0.072, 0.020, 0.098);
      var pup = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), pupDark);
      pup.position.set(0, 0, 0.018);
      var gl = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), shineM);
      gl.position.set(0.007, 0.008, 0.017);
      pup.add(gl);
      eye.add(pup);
      headPivot.add(eye);

      // Slanted fierce raptor brow ridge above ruby eyes
      var brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.068, 4, 6), capDark);
      brow.position.set(er * 0.068, 0.054, 0.105);
      brow.rotation.z = Math.PI * 0.5 + er * 0.36;
      headPivot.add(brow);
    }

    var beakCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.014, 0.115),
      new THREE.Vector3(0, 0.006, 0.185),
      new THREE.Vector3(0, -0.038, 0.200)
    ]);
    headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(beakCurve, 10, 0.026, 8, false), capDark));

    prepShadows(root);
    return {
      group: root,
      update: raptorBirdUpdate(root, body, pose, torsoPivot, headPivot, wings, 0.40, -0.32)
    };
  }

  function sOr(v) { return v; }

  function createTreeBarkTwigsModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.50);
    var body = new THREE.Group();
    root.add(body);

    var barkDark = toyMat(0x5c361a, 0.84);
    var barkRidge = toyMat(0x784a28, 0.82);
    var innerWood = toyMat(0xe7c697, 0.72);
    var mossGreen = toyMat(0x228b3b, 0.74);
    var twigMat = toyMat(0x6b4226, 0.76);
    var budGreen = toyMat(0x84cc16, 0.48);

    var mossBase = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mossGreen);
    mossBase.scale.set(1.32, 0.24, 1.05);
    mossBase.position.y = 0.032;
    body.add(mossBase);

    // Horizontal grooved bark log section + visible cut growth-ring face + sprouting young twigs with green buds!
    var log = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.165, 0.56, 14), barkDark);
    log.rotation.z = Math.PI * 0.5 - 0.14;
    log.position.set(0, 0.15, 0.02);
    body.add(log);

    var ringFace = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.02, 14), innerWood);
    ringFace.rotation.z = Math.PI * 0.5 - 0.14;
    ringFace.position.set(-0.275, 0.19, 0.02);
    body.add(ringFace);

    // Raised rough bark strips along the curved trunk
    for (var rk = 0; rk < 4; rk++) {
      var ang = -0.6 + rk * 0.45;
      var strip = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.36, 4, 6), barkRidge);
      strip.rotation.z = Math.PI * 0.5 - 0.14;
      strip.position.set(0.02, 0.15 + Math.cos(ang) * 0.14, 0.02 + Math.sin(ang) * 0.14);
      body.add(strip);
    }

    var twigSpecs = [
      { bx: -0.06, by: 0.26, bz: 0.02, mx: -0.14, my: 0.42, mz: 0.06, tx: -0.20, ty: 0.54, tz: 0.08 },
      { bx: 0.08, by: 0.24, bz: 0.01, mx: 0.16, my: 0.44, mz: -0.04, tx: 0.22, ty: 0.58, tz: -0.06 },
      { bx: 0.16, by: 0.21, bz: 0.08, mx: 0.26, my: 0.34, mz: 0.14, tx: 0.32, ty: 0.42, tz: 0.16 }
    ];
    var twigPivots = [];
    for (var tw = 0; tw < twigSpecs.length; tw++) {
      var ts = twigSpecs[tw];
      var piv = new THREE.Group();
      var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ts.bx, ts.by, ts.bz),
        new THREE.Vector3(ts.mx, ts.my, ts.mz),
        new THREE.Vector3(ts.tx, ts.ty, ts.tz)
      ]);
      piv.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.020, 6, false), twigMat));
      var bud = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), budGreen);
      bud.scale.set(0.85, 1.35, 0.85);
      bud.position.set(ts.tx, ts.ty, ts.tz);
      piv.add(bud);
      var sideBud = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), budGreen);
      sideBud.position.set(ts.mx, ts.my, ts.mz);
      piv.add(sideBud);
      piv.userData = { phase: tw * 1.1 };
      body.add(piv);
      twigPivots.push(piv);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < twigPivots.length; i++) {
          twigPivots[i].rotation.z = calm ? 0 : Math.sin(time * 2.2 + twigPivots[i].userData.phase) * 0.05;
        }
        if (anim === 'hop') body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.18;
        else if (anim === 'eat') body.scale.set(1.06, 1.06, 1.06);
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 5.8)) * 0.14;
        else if (anim === 'sad') body.scale.set(1.06, 0.72, 1.06);
      }
    };
  }

  function createDeerModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.25;
    root.add(body);

    var pose = new THREE.Group();
    pose.rotation.y = -0.48;
    body.add(pose);

    var buckTan = toyMat(0xc46d32, 0.56);
    var chestCream = toyMat(0xfef3c7, 0.70);
    var snowWhite = toyMat(0xf8fafc, 0.72);
    var hoofDark = toyMat(0x1f2937, 0.68);
    var antlerIvory = toyMat(0xfef3c7, 0.54);

    var legs = addQuadrupedLimbs(pose, buckTan, hoofDark, [
      { x: -0.095, y: -0.04, z: 0.16, r: 0.026, len: 0.19 },
      { x: 0.095, y: -0.04, z: 0.16, r: 0.026, len: 0.19 },
      { x: -0.095, y: -0.04, z: -0.15, r: 0.028, len: 0.19 },
      { x: 0.095, y: -0.04, z: -0.15, r: 0.028, len: 0.19 }
    ]);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 12), buckTan);
    torso.scale.set(0.84, 0.90, 1.32);
    pose.add(torso);

    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), chestCream);
    belly.scale.set(0.82, 0.68, 1.05);
    belly.position.set(0, -0.055, 0.02);
    pose.add(belly);

    var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.24, 10), buckTan);
    neck.position.set(0, 0.16, 0.18);
    neck.rotation.x = 0.24;
    pose.add(neck);

    var throatPatch = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), snowWhite);
    throatPatch.scale.set(0.9, 1.5, 0.6);
    throatPatch.position.set(0, 0.14, 0.23);
    pose.add(throatPatch);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.29, 0.23);
    pose.add(headPivot);

    var skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), buckTan);
    skull.scale.set(0.88, 0.90, 1.15);
    headPivot.add(skull);

    var muzzle = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.085, 6, 8), chestCream);
    muzzle.rotation.x = Math.PI * 0.5;
    muzzle.position.set(0, -0.022, 0.125);
    headPivot.add(muzzle);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), hoofDark);
    nose.position.set(0, -0.012, 0.188);
    headPivot.add(nose);

    for (var er = -1; er <= 1; er += 2) {
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), buckTan);
      ear.scale.set(0.85, 0.45, 1.45);
      ear.position.set(er * 0.11, 0.075, -0.03);
      ear.rotation.set(0.28, -er * 0.55, er * 0.35);
      headPivot.add(ear);

      // Proud branching woodland buck antlers!
      var beamCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(er * 0.048, 0.085, 0.0),
        new THREE.Vector3(er * 0.135, 0.20, -0.04),
        new THREE.Vector3(er * 0.105, 0.30, 0.04)
      ]);
      headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(beamCurve, 10, 0.015, 6, false), antlerIvory));

      var tineA = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.105, 6), antlerIvory);
      tineA.position.set(er * 0.118, 0.24, -0.01);
      tineA.rotation.z = -er * 0.24;
      var tineB = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.088, 6), antlerIvory);
      tineB.position.set(er * 0.142, 0.20, -0.05);
      tineB.rotation.set(-0.4, 0, -er * 0.38);
      headPivot.add(tineA, tineB);
    }
    addBigCartoonEyes(headPivot, 0.058, 0.025, 0.095, 0.036);

    // Upright snowy-white White-Tailed Deer flag tail
    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.04, -0.23);
    var deerFlag = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 8), snowWhite);
    deerFlag.rotation.x = -0.35;
    deerFlag.position.set(0, 0.05, -0.02);
    tailPivot.add(deerFlag);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.25, -0.48, { hopH: 0.44 })
    };
  }

  function createMountainLionModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.50);
    var body = new THREE.Group();
    body.position.y = 0.21;
    root.add(body);

    // Sleek golden-buff Cougar/Puma: smooth unspotted coat, NO cheek ruffs, LONG sweeping dark-tipped tail!
    var pose = new THREE.Group();
    pose.rotation.y = -0.44;
    body.add(pose);

    var pumaTawny = toyMat(0xd28538, 0.54);
    var pumaUnder = toyMat(0xfef3c7, 0.68);
    var darkUmber = toyMat(0x271810, 0.66);
    var catEyeMat = glossToyEyeMat(0xf59e0b);
    var pinkNose = toyMat(0xf472b6, 0.48);
    var shineM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });

    var legs = addQuadrupedLimbs(pose, pumaTawny, pumaTawny, [
      { x: -0.105, y: -0.04, z: 0.16, r: 0.040, len: 0.14 },
      { x: 0.105, y: -0.04, z: 0.16, r: 0.040, len: 0.14 },
      { x: -0.105, y: -0.04, z: -0.16, r: 0.042, len: 0.14 },
      { x: 0.105, y: -0.04, z: -0.16, r: 0.042, len: 0.14 }
    ]);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.188, 16, 12), pumaTawny);
    torso.scale.set(0.86, 0.88, 1.40);
    pose.add(torso);

    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), pumaUnder);
    chest.scale.set(0.84, 0.82, 0.85);
    chest.position.set(0, -0.045, 0.12);
    pose.add(chest);

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.15, 0.22);
    pose.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12), pumaTawny);
    head.scale.set(1.04, 0.94, 0.96);
    headPivot.add(head);

    var chin = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), pumaUnder);
    chin.scale.set(1.05, 0.65, 0.86);
    chin.position.set(0, -0.045, 0.105);
    headPivot.add(chin);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), pinkNose);
    nose.position.set(0, -0.018, 0.148);
    headPivot.add(nose);

    for (var er = -1; er <= 1; er += 2) {
      // Smooth rounded cougar ears with dark backs (not long tufted lynx ears!)
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), pumaTawny);
      ear.scale.set(0.95, 1.15, 0.50);
      ear.position.set(er * 0.092, 0.112, -0.01);
      var earBack = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), darkUmber);
      earBack.scale.set(0.85, 1.0, 0.35);
      earBack.position.set(er * 0.094, 0.114, -0.024);
      headPivot.add(ear, earBack);

      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), catEyeMat);
      eye.position.set(er * 0.060, 0.024, 0.114);
      var pup = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), darkUmber);
      pup.scale.set(0.55, 1.0, 1.0);
      pup.position.set(0, 0, 0.016);
      var gl = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), shineM);
      gl.position.set(0.007, 0.007, 0.016);
      pup.add(gl);
      eye.add(pup);
      headPivot.add(eye);

      var pBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.056, 4, 6), darkUmber);
      pBrow.position.set(er * 0.060, 0.056, 0.118);
      pBrow.rotation.z = Math.PI * 0.5 + er * 0.24;
      headPivot.add(pBrow);
    }

    // Long curved signature Cougar tail with dark brown tip
    var tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.02, -0.25);
    var tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.04, -0.07, -0.14),
      new THREE.Vector3(0.09, -0.02, -0.28),
      new THREE.Vector3(0.11, 0.11, -0.34)
    ]);
    tailPivot.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.030, 8, false), pumaTawny));
    var tTip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), darkUmber);
    tTip.position.set(0.11, 0.11, -0.34);
    tailPivot.add(tTip);
    pose.add(tailPivot);

    prepShadows(root);
    return {
      group: root,
      update: terrestrialWalkUpdate(root, body, headPivot, tailPivot, legs, 0.21, -0.44)
    };
  }

  function createFloweringPlantsModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.50);
    var body = new THREE.Group();
    root.add(body);

    var lushBase = toyMat(0x166534, 0.78);
    var stemMat = toyMat(0x16a34a, 0.64);
    var petalMagenta = toyMat(0xec4899, 0.46);
    var petalViolet = toyMat(0xa855f7, 0.46);
    var petalCoral = toyMat(0xf43f5e, 0.46);
    var goldCore = toyMat(0xfacc15, 0.40);

    var mound = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), lushBase);
    mound.scale.set(1.25, 0.26, 1.15);
    mound.position.y = 0.034;
    body.add(mound);

    for (var lf = 0; lf < 5; lf++) {
      var a = (lf / 5) * Math.PI * 2;
      var leaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), stemMat);
      leaf.scale.set(0.75, 0.20, 1.55);
      leaf.position.set(Math.cos(a) * 0.18, 0.075, Math.sin(a) * 0.18);
      leaf.rotation.set(0.25, -a + Math.PI * 0.5, 0);
      body.add(leaf);
    }

    var bloomSpecs = [
      { bx: -0.14, bz: 0.06, tx: -0.20, ty: 0.44, tz: 0.10, petalMat: petalMagenta, sc: 1.0 },
      { bx: 0.02, bz: -0.02, tx: 0.02, ty: 0.56, tz: 0.04, petalMat: petalViolet, sc: 1.12 },
      { bx: 0.16, bz: 0.08, tx: 0.22, ty: 0.40, tz: 0.12, petalMat: petalCoral, sc: 0.94 }
    ];
    var stalks = [];
    for (var i = 0; i < bloomSpecs.length; i++) {
      var sp = bloomSpecs[i];
      var piv = new THREE.Group();
      piv.position.set(sp.bx, 0.04, sp.bz);
      var dx = sp.tx - sp.bx;
      var dz = sp.tz - sp.bz;
      var stalk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(dx * 0.5, sp.ty * 0.52, dz * 0.5),
        new THREE.Vector3(dx, sp.ty, dz)
      ]), 10, 0.016, 6, false), stemMat);
      piv.add(stalk);

      var flower = new THREE.Group();
      flower.position.set(dx, sp.ty, dz);
      flower.rotation.x = 0.52;
      flower.scale.setScalar(sp.sc);
      for (var p = 0; p < 5; p++) {
        var pa = (p / 5) * Math.PI * 2;
        var pt = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), sp.petalMat);
        pt.scale.set(0.85, 0.30, 1.35);
        pt.position.set(Math.cos(pa) * 0.072, 0, Math.sin(pa) * 0.072);
        pt.rotation.y = -pa + Math.PI * 0.5;
        flower.add(pt);
      }
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), goldCore);
      eye.scale.set(1.0, 0.65, 1.0);
      flower.add(eye);

      piv.add(flower);
      piv.userData = { phase: i * 1.1 };
      body.add(piv);
      stalks.push(piv);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        for (var i = 0; i < stalks.length; i++) {
          stalks[i].rotation.x = calm ? 0 : Math.sin(time * 2.4 + stalks[i].userData.phase) * 0.08;
        }
        if (anim === 'hop') body.position.y = Math.abs(Math.sin(animT * Math.PI)) * 0.20;
        else if (anim === 'eat') body.scale.set(1.08, 1.08, 1.08);
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 6.0)) * 0.16;
        else if (anim === 'sad') body.scale.set(1.06, 0.68, 1.06);
      }
    };
  }

  function createMothModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.38);
    var body = new THREE.Group();
    root.add(body);

    // Fuzzy golden-cream Night Moth perched cleanly on a mossy forest twig tilted FORWARD (+X) so dorsal bullseye eyespots shine!
    var mossMat = toyMat(0x2d6a2e, 0.80);
    var twigMat = toyMat(0x6b4423, 0.78);
    var perch = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mossMat);
    perch.scale.set(1.22, 0.32, 1.12);
    perch.position.y = 0.03;
    body.add(perch);

    var perchTwig = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.04, -0.10),
      new THREE.Vector3(-0.02, 0.16, -0.04),
      new THREE.Vector3(0.0, 0.25, 0.0)
    ]), 8, 0.028, 6, false), twigMat);
    body.add(perchTwig);

    var pose = new THREE.Group();
    pose.position.set(0, 0.28, 0.02);
    pose.rotation.x = 0.68;
    body.add(pose);

    var fuzzCream = toyMat(0xfef3c7, 0.72);
    var thoraxBrown = toyMat(0x92400e, 0.66);
    var wingCream = toyMat(0xfde68a, 0.56);
    var wingAmber = toyMat(0xd97706, 0.58);
    var spotBlue = toyMat(0x1d4ed8, 0.44);
    var spotDark = toyMat(0x111827, 0.54);

    var thorax = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), fuzzCream);
    thorax.scale.set(0.95, 0.90, 1.12);
    thorax.position.set(0, 0.02, 0.06);
    pose.add(thorax);

    var abdomen = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.20, 6, 8), thoraxBrown);
    abdomen.rotation.x = Math.PI * 0.5;
    abdomen.position.set(0, -0.01, -0.11);
    pose.add(abdomen);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), thoraxBrown);
    head.position.set(0, 0.04, 0.16);
    pose.add(head);
    addBigCartoonEyes(pose, 0.048, 0.055, 0.215, 0.032);

    // Feathery combed moth antennae!
    for (var an = -1; an <= 1; an += 2) {
      var antCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(an * 0.03, 0.09, 0.18),
        new THREE.Vector3(an * 0.11, 0.16, 0.24),
        new THREE.Vector3(an * 0.15, 0.21, 0.27)
      ]);
      pose.add(new THREE.Mesh(new THREE.TubeGeometry(antCurve, 8, 0.012, 6, false), wingAmber));
      var plume = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), fuzzCream);
      plume.scale.set(1.3, 0.35, 1.1);
      plume.position.set(an * 0.125, 0.185, 0.255);
      plume.rotation.z = -an * 0.55;
      pose.add(plume);
    }

    var wings = [];
    for (var ws = -1; ws <= 1; ws += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(ws * 0.075, 0.02, 0.03);

      var fore = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), wingCream);
      fore.scale.set(1.25, 0.10, 0.85);
      fore.position.set(ws * 0.22, 0.0, 0.05);
      fore.rotation.y = -ws * 0.22;
      wPiv.add(fore);

      var rim = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), wingAmber);
      rim.scale.set(1.15, 0.11, 0.65);
      rim.position.set(ws * 0.20, -0.008, -0.11);
      rim.rotation.y = -ws * 0.35;
      wPiv.add(rim);

      // Bold Moth Bullseye Eyespots on BOTH forewings
      var ringOut = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.032, 14), spotDark);
      ringOut.position.set(ws * 0.25, 0.018, 0.04);
      var ringMid = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.038, 12), spotBlue);
      ringMid.position.set(ws * 0.25, 0.020, 0.04);
      var ringDot = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.042, 10), fuzzCream);
      ringDot.position.set(ws * 0.25, 0.022, 0.04);
      wPiv.add(ringOut, ringMid, ringDot);

      wPiv.userData = { side: ws };
      pose.add(wPiv);
      wings.push(wPiv);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
      pose.position.set(0, 0.28, 0.02);
        pose.rotation.set(0.68, 0, 0);
        for (var i = 0; i < wings.length; i++) {
          var s = wings[i].userData.side;
          var flap = anim === 'sad' ? -0.45 * s : (calm ? 0.10 * s : Math.sin(time * (anim === 'happy' || anim === 'hop' ? 18 : 6.0)) * 0.28 * s);
          wings[i].rotation.z = flap;
        }
        if (anim === 'hop') pose.position.y = 0.28 + Math.abs(Math.sin(animT * Math.PI)) * 0.24;
        else if (anim === 'eat') pose.rotation.x = 0.42 + Math.sin(animT * 12) * 0.22;
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 6.5)) * 0.18;
        else if (anim === 'sad') body.scale.set(1.06, 0.70, 1.06);
      }
    };
  }

  function createBatModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    root.add(body);

    // Fuzzy dark plum-indigo Night Bat with wide scalloped webbed BAT WINGS, big pointed ears, & cute tiny white fangs!
    var rockBase = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 1), toyMat(0x475569, 0.84));
    rockBase.scale.set(1.25, 0.34, 1.15);
    rockBase.position.y = 0.032;
    body.add(rockBase);

    var pose = new THREE.Group();
    pose.position.set(0, 0.28, 0.02);
    body.add(pose);

    var batPlum = toyMat(0x312e81, 0.64);
    var batFur = toyMat(0x4338ca, 0.66);
    var wingMembrane = toyMat(0x1e1b4b, 0.56);
    var wingBone = toyMat(0x6366f1, 0.60);
    var earPink = toyMat(0xf472b6, 0.54);
    var goldEye = glossToyEyeMat(0xfde047);
    var pupDark = glossToyEyeMat(0x0f172a);
    var fangWhite = toyMat(0xffffff, 0.36);
    var shineM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), batPlum);
    torso.scale.set(0.92, 1.16, 0.88);
    pose.add(torso);

    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), batFur);
    chest.scale.set(0.90, 1.02, 0.65);
    chest.position.set(0, -0.01, 0.055);
    pose.add(chest);

    // Little gripping toes on base
    for (var ls = -1; ls <= 1; ls += 2) {
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.14, 6), batPlum);
      leg.position.set(ls * 0.055, -0.18, 0.0);
      pose.add(leg);
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.16, 0.02);
    pose.add(headPivot);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), batPlum);
    head.scale.set(1.02, 0.94, 0.96);
    headPivot.add(head);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), earPink);
    nose.scale.set(1.2, 0.8, 0.8);
    nose.position.set(0, -0.015, 0.118);
    headPivot.add(nose);

    for (var fn = -1; fn <= 1; fn += 2) {
      var fang = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.036, 6), fangWhite);
      fang.rotation.x = Math.PI;
      fang.position.set(fn * 0.026, -0.048, 0.112);
      headPivot.add(fang);

      // Tall pointed bat ears
      var ear = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.145, 8), batPlum);
      ear.position.set(fn * 0.088, 0.125, 0.0);
      ear.rotation.z = -fn * 0.24;
      var innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.030, 0.105, 8), earPink);
      innerEar.position.set(fn * 0.088, 0.120, 0.016);
      innerEar.rotation.z = -fn * 0.24;
      headPivot.add(ear, innerEar);

      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), goldEye);
      eye.position.set(fn * 0.052, 0.024, 0.098);
      var pup = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 8), pupDark);
      pup.position.set(0, 0, 0.018);
      var gl = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), shineM);
      gl.position.set(0.008, 0.008, 0.018);
      pup.add(gl);
      eye.add(pup);
      headPivot.add(eye);
    }

    // Wide ribbed bat wings with unmistakable scalloped membrane ribs!
    var wings = [];
    for (var ws = -1; ws <= 1; ws += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(ws * 0.10, 0.06, -0.01);

      var wingWeb = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 10), wingMembrane);
      wingWeb.scale.set(1.22, 0.70, 0.10);
      wingWeb.position.set(ws * 0.175, -0.02, -0.02);
      wingWeb.rotation.y = -ws * 0.18;
      wPiv.add(wingWeb);

      var sparTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.28, 4, 6), wingBone);
      sparTop.rotation.z = ws * 1.25;
      sparTop.position.set(ws * 0.175, 0.06, 0.0);
      var sparMid = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.22, 4, 6), wingBone);
      sparMid.rotation.z = ws * 1.72;
      sparMid.position.set(ws * 0.16, -0.04, 0.0);
      wPiv.add(sparTop, sparMid);

      wPiv.userData = { side: ws };
      pose.add(wPiv);
      wings.push(wPiv);
    }

    prepShadows(root);
    return {
      group: root,
      update: function (time, anim, animT, opts) {
        var calm = opts && opts.reducedMotion;
        body.position.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        pose.position.set(0, 0.28, 0.02);
        pose.rotation.set(0, 0, 0);
        headPivot.rotation.set(0, 0, 0);
        for (var i = 0; i < wings.length; i++) {
          var s = wings[i].userData.side;
          var flap = anim === 'sad' ? -0.45 * s : (calm ? 0.12 * s : Math.sin(time * (anim === 'happy' || anim === 'hop' ? 14 : 4.2)) * 0.30 * s);
          wings[i].rotation.y = -flap;
        }
        if (anim === 'hop') pose.position.y = 0.28 + Math.abs(Math.sin(animT * Math.PI)) * 0.24;
        else if (anim === 'eat') headPivot.rotation.x = Math.sin(animT * 12) * 0.25;
        else if (anim === 'happy') body.position.y = Math.abs(Math.sin(time * 6.5)) * 0.18;
        else if (anim === 'sad') {
          pose.position.y = 0.20;
          body.scale.set(1.06, 0.76, 1.06);
          headPivot.rotation.x = 0.40;
        }
      }
    };
  }

  function createOwlModel() {
    var root = new THREE.Group();
    root.scale.setScalar(1.48);
    var body = new THREE.Group();
    body.position.y = 0.0;
    root.add(body);

    // Warm Cinnamon/Tawny Woodland Owl: ROUNDED head (no horns!), twin CREAM eye circles, AMBER eyes, tear-spotted breast!
    var pose = new THREE.Group();
    pose.rotation.y = -0.22;
    body.add(pose);

    var tawnyRufous = toyMat(0xa16207, 0.58);
    var rufousWing = toyMat(0x78350f, 0.64);
    var creamBelly = toyMat(0xfef3c7, 0.68);
    var facialCream = toyMat(0xfffbeb, 0.66);
    var speckBrown = toyMat(0x713f12, 0.64);
    var beakGold = toyMat(0xeab308, 0.44);
    var amberEye = glossToyEyeMat(0xf97316);
    var pupDark = glossToyEyeMat(0x0f172a);
    var shineM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });

    addRaptorLegsAndFeet(pose, 0.078, 0.14, creamBelly, beakGold);

    var torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.36, 0);
    pose.add(torsoPivot);

    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 12), tawnyRufous);
    torso.scale.set(0.95, 1.12, 0.94);
    torsoPivot.add(torso);

    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), creamBelly);
    belly.scale.set(0.88, 1.02, 0.66);
    belly.position.set(0, -0.02, 0.105);
    torsoPivot.add(belly);

    var dropPts = [[-0.055, 0.06, 0.21], [0.055, 0.06, 0.21], [0, -0.02, 0.22], [-0.05, -0.09, 0.20], [0.05, -0.09, 0.20]];
    for (var d = 0; d < dropPts.length; d++) {
      var dot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), speckBrown);
      dot.scale.set(0.8, 1.45, 0.5);
      dot.position.set(dropPts[d][0], dropPts[d][1], dropPts[d][2]);
      torsoPivot.add(dot);
    }

    var wings = [];
    for (var ws = -1; ws <= 1; ws += 2) {
      var wPiv = new THREE.Group();
      wPiv.position.set(ws * 0.195, 0.05, -0.02);
      var wm = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), rufousWing);
      wm.scale.set(0.32, 1.08, 0.85);
      wm.position.set(ws * 0.01, -0.09, -0.02);
      wPiv.add(wm);
      wPiv.userData = { baseRz: ws * 0.08 };
      wPiv.rotation.z = wPiv.userData.baseRz;
      torsoPivot.add(wPiv);
      wings.push({ piv: wPiv, side: ws, baseRz: wPiv.userData.baseRz });
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.24, 0.04);
    torsoPivot.add(headPivot);

    // Smooth round tawny owl head (clearly distinct from horned Great Horned Owl!)
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.168, 16, 12), tawnyRufous);
    head.scale.set(1.06, 0.94, 0.98);
    headPivot.add(head);

    // Distinct twin separate round facial discs + cinnamon V-brow + warm amber eyes
    for (var es = -1; es <= 1; es += 2) {
      var disc = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), facialCream);
      disc.scale.set(1.0, 1.02, 0.42);
      disc.position.set(es * 0.066, 0.018, 0.120);
      headPivot.add(disc);

      var oBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.062, 4, 6), rufousWing);
      oBrow.position.set(es * 0.062, 0.068, 0.138);
      oBrow.rotation.z = Math.PI * 0.5 + es * 0.28;
      headPivot.add(oBrow);

      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.040, 12, 10), amberEye);
      eye.position.set(es * 0.068, 0.020, 0.145);
      var pup = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pupDark);
      pup.position.set(0, 0, 0.022);
      var gl = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), shineM);
      gl.position.set(0.009, 0.010, 0.020);
      pup.add(gl);
      eye.add(pup);
      headPivot.add(eye);
    }

    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.075, 8), beakGold);
    beak.rotation.x = Math.PI * 0.72;
    beak.position.set(0, -0.020, 0.172);
    headPivot.add(beak);

    prepShadows(root);
    return {
      group: root,
      update: raptorBirdUpdate(root, body, pose, torsoPivot, headPivot, wings, 0.36, -0.22)
    };
  }

  function createOrganismModel(id, displayName) {
    if (externalAssets[id] && typeof externalAssets[id].clone === 'function') {
      var cloned = externalAssets[id].clone();
      prepShadows(cloned);
      return {
        group: cloned,
        update: function (time, anim, animT) {
          cloned.position.y = anim === 'hop' ? Math.abs(Math.sin(animT * 7)) * 0.6 : 0;
          cloned.rotation.x = anim === 'sad' ? 0.3 : anim === 'eat' ? Math.sin(animT * 10) * 0.2 : 0;
          cloned.scale.setScalar(anim === 'sad' ? 0.85 : 1);
        }
      };
    }

    if (GLB_SPECIES_SPECS[id]) {
      return createGlbOrganismModel(id, displayName);
    }

    switch (id) {
      case 'garter_snake': return createGarterSnakeModel();
      case 'wildflower_seeds': return createWildflowerSeedsModel();
      case 'clover': return createCloverModel();
      case 'meadowlark': return createMeadowlarkModel();
      case 'prairie_falcon': return createPrairieFalconModel();

      case 'algae': return createAlgaeModel();
      case 'shrimp': return createShrimpOrKrillModel(false);
      case 'fish': return createFishModel(false);
      case 'heron': return createHeronModel();

      case 'mosquito': return createMosquitoModel();
      case 'water_snake': return createWaterSnakeModel();
      case 'alligator': return createAlligatorModel();
      case 'cattails': return createCattailsModel();
      case 'snail': return createSnailModel();
      case 'crawfish': return createCrawfishModel();
      case 'duckweed': return createDuckweedModel();
      case 'tadpole': return createTadpoleModel();
      case 'bluegill_fish': return createBluegillFishModel();
      case 'turtle': return createTurtleModel();
      case 'swamp_grass': return createSwampGrassModel();
      case 'dragonfly_nymph': return createDragonflyNymphModel();
      case 'river_otter': return createRiverOtterModel();
      case 'dead_leaves': return createDeadLeavesModel();
      case 'freshwater_shrimp': return createFreshwaterShrimpModel();
      case 'catfish': return createCatfishModel();
      case 'pelican': return createPelicanModel();
      case 'water_lilies': return createWaterLiliesModel();
      case 'marsh_rabbit': return createMarshRabbitModel();
      case 'cottonmouth_snake': return createCottonmouthSnakeModel();

      case 'leaves': return createLeavesModel();
      case 'caterpillar': return createCaterpillarModel();
      case 'small_bird': return createSmallBirdModel();
      case 'hawk': return createHawkModel();

      case 'oak_leaves': return createOakLeavesModel();
      case 'sparrow': return createSparrowModel();
      case 'acorns': return createAcornsModel();
      case 'squirrel': return createSquirrelModel();
      case 'weasel': return createWeaselModel();
      case 'red_fox': return createRedFoxModel();
      case 'wolf': return createWolfModel();
      case 'wild_berries': return createWildBerriesModel();
      case 'field_mouse': return createFieldMouseModel();
      case 'barn_owl': return createBarnOwlModel();
      case 'great_horned_owl': return createGreatHornedOwlModel();
      case 'fallen_leaves': return createFallenLeavesModel();
      case 'earthworm': return createEarthwormModel();
      case 'robin': return createRobinModel();
      case 'coopers_hawk': return createCoopersHawkModel();
      case 'tree_bark_twigs': return createTreeBarkTwigsModel();
      case 'deer': return createDeerModel();
      case 'mountain_lion': return createMountainLionModel();
      case 'flowering_plants': return createFloweringPlantsModel();
      case 'moth': return createMothModel();
      case 'bat': return createBatModel();
      case 'owl': return createOwlModel();

      case 'plankton': return createPlanktonModel();
      case 'krill': return createShrimpOrKrillModel(true);
      case 'small_fish': return createFishModel(true);
      case 'shark': return createSharkModel();

      case 'phytoplankton': return createPhytoplanktonModel();
      case 'zooplankton': return createZooplanktonModel();
      case 'sardine': return createSardineModel();
      case 'tuna': return createTunaModel();
      case 'penguin': return createPenguinModel();
      case 'leopard_seal': return createLeopardSealModel();
      case 'orca': return createOrcaModel();
      case 'kelp': return createKelpModel();
      case 'sea_urchin': return createSeaUrchinModel();
      case 'sea_otter': return createSeaOtterModel();
      case 'seaweed': return createSeaweedModel();
      case 'parrotfish': return createParrotfishModel();
      case 'moray_eel': return createMorayEelModel();
      case 'reef_shark': return createReefSharkModel();
      case 'marine_snow': return createMarineSnowModel();
      case 'lanternfish': return createLanternfishModel();
      case 'squid': return createSquidModel();
      case 'sperm_whale': return createSpermWhaleModel();
      case 'copepod': return createCopepodModel();
      case 'flying_fish': return createFlyingFishModel();
      case 'mahi_mahi': return createMahiMahiModel();
      case 'marlin': return createMarlinModel();

      default: return createMissingQuestionMarkModel(id, displayName);
    }
  }

  function setModelOpacity(group, opacity) {
    if (!group) return;
    if (group.userData && group.userData.modelState) {
      group.userData.modelState.currentOpacity = opacity;
    }
    group.traverse(function (obj) {
      if (obj.isMesh && obj.material) {
        var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (var mIdx = 0; mIdx < mats.length; mIdx++) {
          var mat = mats[mIdx];
          var baseOp = (mat.userData && mat.userData.baseOpacity !== undefined)
            ? mat.userData.baseOpacity
            : (obj.userData && obj.userData.baseOpacity !== undefined ? obj.userData.baseOpacity : 1);
          var finalOp = baseOp * opacity;
          mat.transparent = finalOp < 0.999;
          mat.opacity = finalOp;
        }
      }
    });
  }

  return {
    registerExternalAsset: function (id, object3d) {
      externalAssets[id] = object3d;
    },
    preloadSpeciesAssets: preloadSpeciesAssets,
    isSpeciesLoaded: function (id) {
      return !GLB_SPECIES_SPECS[id] || !!parsedGltfCache[id];
    },
    getCustomSpeciesList: function () {
      return CUSTOM_ACCURATE_SPECIES.slice();
    },
    getSpeciesSizeSpec: getSpeciesSizeSpec,
    createOrganismModel: createOrganismModel,
    setModelOpacity: setModelOpacity
  };
})();
