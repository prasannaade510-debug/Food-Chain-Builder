(function (global) {
  'use strict';

  var SKY_VERT = [
    'varying vec3 vWorldPos;',
    'void main() {',
    '  vec4 worldPosition = modelMatrix * vec4(position, 1.0);',
    '  vWorldPos = worldPosition.xyz;',
    '  gl_Position = projectionMatrix * viewMatrix * worldPosition;',
    '}'
  ].join('\n');

  var SKY_FRAG = [
    'uniform vec3 uTopColor;',
    'uniform vec3 uMidColor;',
    'uniform vec3 uHorizonColor;',
    'uniform vec3 uBottomColor;',
    'uniform vec3 uSunDir;',
    'varying vec3 vWorldPos;',
    'void main() {',
    '  vec3 dir = normalize(vWorldPos);',
    '  float h = dir.y;',
    '  vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.30, max(h, 0.0)));',
    '  col = mix(col, uTopColor, smoothstep(0.24, 0.78, max(h, 0.0)));',
    '  if (h < 0.0) {',
    '    col = mix(uHorizonColor, uBottomColor, smoothstep(0.0, -0.45, h));',
    '  }',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  var BIOME_THEMES = {
    grassland: {
      skyTop: 0x0848ad,
      skyMid: 0x1674d4,
      skyHorizon: 0x46acef,
      skyBottom: 0x1e6b23,
      fog: null,
      rimTop: 0x1f6921,
      meadow: 0x267d25,
      dirt: 0x7d4c26,
      rock: 0x5c371f,
      padBase: 0x358026,
      padDone: 0x1f6923
    },
    pond: {
      skyTop: 0x0b52ba,
      skyMid: 0x1d84e3,
      skyHorizon: 0x62c2f5,
      skyBottom: 0x227a3c,
      fog: null,
      rimTop: 0x247d3d,
      meadow: 0x278742,
      water: 0x18b4d8,
      dirt: 0x694a33,
      rock: 0x524234,
      padBase: 0x228c68,
      padDone: 0x19754d
    },
    forest: {
      skyTop: 0x0d4f9c,
      skyMid: 0x1d7ed4,
      skyHorizon: 0x62bcf0,
      skyBottom: 0x1c5924,
      fog: null,
      rimTop: 0x1d6127,
      meadow: 0x226e2c,
      dirt: 0x5c3e26,
      rock: 0x422d1b,
      padBase: 0x2a7838,
      padDone: 0x1b6636
    },
    ocean: {
      skyTop: 0x0ea5e9,
      skyMid: 0x0284c7,
      skyHorizon: 0x045d8c,
      skyBottom: 0x033f63,
      fog: null,
      rimTop: 0x2c8a91,
      meadow: 0xc2aa70,
      dirt: 0x9c8652,
      rock: 0x4b6378,
      padBase: 0x157f9e,
      padDone: 0x12786e
    }
  };

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    var u = 1 - clamp(t, 0, 1);
    return 1 - u * u * u;
  }

  function easeInOutCubic(t) {
    var x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function smoothMat(hex, roughness) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: roughness !== undefined ? roughness : 0.72,
      metalness: 0,
      flatShading: false
    });
  }

  function matteMat(hex) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.9,
      metalness: 0,
      flatShading: true
    });
  }

  function FoodChainScene3D(canvas, options) {
    if (!global.THREE) {
      throw new Error('Three.js failed to load from local vendor script.');
    }

    var opts = options || {};
    var sceneMode = opts.mode === 'test' ? 'test' : 'game';
    var currentBiomeId = opts.biomeId || 'grassland';
    var onPlatformTap = typeof opts.onPlatformTap === 'function' ? opts.onPlatformTap : null;
    var onHomeCreatureTap = typeof opts.onHomeCreatureTap === 'function' ? opts.onHomeCreatureTap : null;
    var onHomeCreatureHover = typeof opts.onHomeCreatureHover === 'function' ? opts.onHomeCreatureHover : null;
    var onHomeBiomeChanged = typeof opts.onHomeBiomeChanged === 'function' ? opts.onHomeBiomeChanged : null;
    var onLevelStoneTap = typeof opts.onLevelStoneTap === 'function' ? opts.onLevelStoneTap : null;
    var onLevelStonesUpdate = typeof opts.onLevelStonesUpdate === 'function' ? opts.onLevelStonesUpdate : null;
    var onLabelsUpdate = typeof opts.onLabelsUpdate === 'function' ? opts.onLabelsUpdate : null;
    var onOrbitStart = typeof opts.onOrbitStart === 'function' ? opts.onOrbitStart : null;

    var reducedMotionQuery = (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)')) || null;
    var reducedMotion = !!(reducedMotionQuery && reducedMotionQuery.matches);
    if (reducedMotionQuery) {
      var onMotionChange = function (ev) { reducedMotion = !!(ev && ev.matches); };
      if (reducedMotionQuery.addEventListener) reducedMotionQuery.addEventListener('change', onMotionChange);
      else if (reducedMotionQuery.addListener) reducedMotionQuery.addListener(onMotionChange);
    }

    var THREE = global.THREE;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
    } catch (err) {
      throw new Error('WebGL could not start (' + (err && err.message ? err.message : 'unsupported') + ').');
    }

    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.75;

    var scene = new THREE.Scene();
    scene.fog = null;

    var camera = new THREE.PerspectiveCamera(44, 1, 0.1, 360);

    var viewportW = 1;
    var viewportH = 1;
    var isPortraitMode = false;
    var hasSelectionHighlight = false;
    var clockTime = 0;
    var lastFrameMs = 0;
    var rafId = 0;
    var disposed = false;

    // Camera orbit parameters
    var baseYaw = 0.12;
    var basePitch = 0.50;
    var baseDist = 12.2;
    var baseTarget = new THREE.Vector3(0, -0.05, 0);

    var targetYaw = baseYaw;
    var targetPitch = basePitch;
    var targetDist = baseDist;

    var currentYaw = baseYaw;
    var currentPitch = basePitch;
    var currentDist = baseDist;
    var currentTarget = baseTarget.clone();
    var zoomFocus = null;
    var inspectFocus = null;

    var dragState = null;

    // Shared scene objects
    var skyMesh = null;
    var skyUniforms = null;
    var sunGroup = null;
    var sunRaysGroup = null;
    var sunGlowMesh = null;
    var sunCoreMesh = null;
    var sunLight = null;
    var hemiLight = null;
    var fillLight = null;
    var creatureLight = null;
    var islandRoot = null;
    var groundMesh = null;
    var topDiskMat = null;
    var grassGroundTex = null;
    var pondGroundTex = null;
    var forestGroundTex = null;
    var oceanGroundTex = null;
    var sunCoreMat = null;
    var sunGlowMatRef = null;
    var meadowMesh = null;
    var meadowMat = null;
    var dirtMat = null;
    var rockTipMat = null;
    var biomePropsGroup = null;
    var homeShowcaseMode = false;
    var homeIntro = null;
    var pointerLookNdc = { x: 0, y: 0, active: false };
    var smoothedSnakeLook = { x: 0, y: 0 };
    var downRaycaster = new THREE.Raycaster();
    var DOWN_DIR = new THREE.Vector3(0, -1, 0);

    var clouds = [];
    var swayBlades = [];
    var butterflies = [];
    var dragonflies = [];
    var waterRipples = [];
    var flyingBirds = [];
    var driftingPetals = [];
    var forestSunBeams = [];
    var waterfallStreams = [];
    var ambientMotes = [];
    var burstMotes = [];

    // Rebuilt Grassland diorama state (Terrain, Instanced Grass, Shaders, Splash, Mist, Sway Trees, GLB Cache)
    var grasslandTerrainMesh = null;
    var grasslandShaderUniforms = [];
    var grasslandSplashInstanced = null;
    var grasslandSplashPool = [];
    var grasslandMistPuffs = [];
    var swayTrees = [];
    var sunBloomUniforms = [];
    var kenneyModelCache = {};
    var kenneyInflight = {};

    // Rebuilt Pond diorama state (Terrain, Water Shader, Boat/Lily Bobbers, Wildlife, Mist, Willow Sway)
    var pondTerrainMesh = null;
    var pondShaderUniforms = [];
    var pondBobbers = [];
    var pondJumpingFish = [];
    var pondDuckFamily = [];
    var pondMistPuffs = [];
    var pondWillowCurtains = [];
    var pondSplashInstanced = null;
    var pondSplashEvents = [];

    // Rebuilt Forest diorama state (Terrain, Creek Shader, Ground Grass, Fireflies, Squirrels, Canopy Trees)
    var forestTerrainMesh = null;
    var forestShaderUniforms = [];
    var forestFireflies = [];
    var forestSquirrels = [];

    // Rebuilt Ocean diorama state (Caustics Seabed, Coral Reef, Shipwreck & Chest Bubbles, Fish Schools, Turtle, Jellyfish, Crabs)
    var oceanTerrainMesh = null;
    var oceanShaderUniforms = [];
    var oceanFishSchools = [];
    var oceanTurtle = null;
    var oceanJellyfish = [];
    var oceanCrabs = [];
    var oceanChestBubbles = [];
    var oceanSwayRibbons = [];

    // Test-mode animation state across all 4 Grassland showcase characters
    var testAnim = 'idle';
    var testAnimStarted = 0;
    var testAnimDuration = 0;

    // Game-mode objects
    var MAX_CHAIN_STEPS = 5;
    var activeStepCount = 4;
    var gameGroup = null;
    var platforms = [];
    var hitTargets = [];
    var arrows = [];
    var energyOrb = null;
    var energyTrail = [];
    var energyFlight = null;

    var raycaster = new THREE.Raycaster();
    var pointerNdc = new THREE.Vector2();
    var projTemp = new THREE.Vector3();
    var projCenterTemp = new THREE.Vector3();

    function buildSkyAndLighting() {
      var theme = BIOME_THEMES[currentBiomeId] || BIOME_THEMES.grassland;
      skyUniforms = {
        uTopColor: { value: new THREE.Color(theme.skyTop) },
        uMidColor: { value: new THREE.Color(theme.skyMid) },
        uHorizonColor: { value: new THREE.Color(theme.skyHorizon) },
        uBottomColor: { value: new THREE.Color(theme.skyBottom) },
        uSunDir: { value: new THREE.Vector3(-0.35, 0.25, -0.88) }
      };
      var skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: skyUniforms,
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG
      });
      skyMesh = new THREE.Mesh(new THREE.SphereGeometry(175, 28, 20), skyMat);
      scene.add(skyMesh);

      hemiLight = new THREE.HemisphereLight(0x82cafc, 0x1f5e23, 0.38);
      scene.add(hemiLight);

      sunLight = new THREE.DirectionalLight(0xfff0be, 1.18);
      sunLight.position.set(-10.5, 12.6, 6.2);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 1024;
      sunLight.shadow.mapSize.height = 1024;
      sunLight.shadow.camera.near = 1.0;
      sunLight.shadow.camera.far = 40.0;
      sunLight.shadow.camera.left = -11.5;
      sunLight.shadow.camera.right = 11.5;
      sunLight.shadow.camera.top = 11.5;
      sunLight.shadow.camera.bottom = -11.5;
      sunLight.shadow.bias = -0.00045;
      if (typeof sunLight.shadow.normalBias === 'number') {
        sunLight.shadow.normalBias = 0.025;
      }
      scene.add(sunLight);

      var rimLight = new THREE.DirectionalLight(0x7cc9ff, 0.22);
      rimLight.position.set(8.5, 5.0, -7.5);
      scene.add(rimLight);

      fillLight = new THREE.DirectionalLight(0xfff8eb, 0.26);
      fillLight.position.set(4.5, 6.2, 12.0);
      scene.add(fillLight);

      // Local front-stage key light keeps organisms crisp against the richer green meadow without washing terrain/mountains
      creatureLight = new THREE.SpotLight(0xfff9ea, 0.86, 16.5, 0.64, 0.72, 1.25);
      creatureLight.position.set(2.4, 3.8, 7.6);
      creatureLight.target.position.set(0, 0.6, -0.2);
      scene.add(creatureLight);
      scene.add(creatureLight.target);

      // Single warm sun positioned cleanly in the upper sky with balanced halving of additive bloom
      sunGroup = new THREE.Group();
      sunGroup.position.set(-14.6, 7.6, -34.0);

      var sunOuterBloomMat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(0xffba42) },
          uTime: { value: 0 }
        },
        vertexShader: [
          'varying vec2 vUv;',
          'void main() {',
          '  vUv = uv;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform vec3 uColor;',
          'uniform float uTime;',
          'varying vec2 vUv;',
          'void main() {',
          '  vec2 p = vUv - vec2(0.5);',
          '  float d = length(p) * 2.0;',
          '  float ang = atan(p.y, p.x);',
          '  float rays = 0.90 + 0.10 * sin(ang * 10.0 + uTime * 0.55) * cos(ang * 6.0 - uTime * 0.35);',
          '  float glow = exp(-d * d * 3.8) * 0.15 * rays * (1.0 - smoothstep(0.38, 1.0, d));',
          '  gl_FragColor = vec4(uColor, glow);',
          '}'
        ].join('\n'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      sunBloomUniforms.push(sunOuterBloomMat.uniforms.uTime);
      var sunOuterBloom = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 11.0), sunOuterBloomMat);
      sunOuterBloom.position.z = -0.55;
      sunGroup.add(sunOuterBloom);

      var sunGlowMat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(0xffaa14) },
          uTime: { value: 0 }
        },
        vertexShader: [
          'varying vec2 vUv;',
          'void main() {',
          '  vUv = uv;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform vec3 uColor;',
          'uniform float uTime;',
          'varying vec2 vUv;',
          'void main() {',
          '  vec2 p = vUv - vec2(0.5);',
          '  float d = length(p) * 2.0;',
          '  float ang = atan(p.y, p.x);',
          '  float streak = 0.88 + 0.12 * sin(ang * 12.0 - uTime * 0.7);',
          '  float alpha = exp(-d * d * 4.8) * 0.38 * streak * (1.0 - smoothstep(0.28, 1.0, d));',
          '  gl_FragColor = vec4(uColor, alpha);',
          '}'
        ].join('\n'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      sunBloomUniforms.push(sunGlowMat.uniforms.uTime);
      sunGlowMatRef = sunGlowMat;
      sunGlowMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 8.4), sunGlowMat);
      sunGlowMesh.position.z = -0.3;
      sunGroup.add(sunGlowMesh);

      sunCoreMat = new THREE.MeshBasicMaterial({ color: 0xffc629 });
      sunCoreMesh = new THREE.Mesh(
        new THREE.SphereGeometry(1.16, 22, 16),
        sunCoreMat
      );
      sunGroup.add(sunCoreMesh);

      sunRaysGroup = new THREE.Group();
      var rayGeo = new THREE.ConeGeometry(0.16, 0.36, 6);
      var rayMat = new THREE.MeshBasicMaterial({ color: 0xfbb01b, transparent: true, opacity: 0.78 });
      for (var i = 0; i < 12; i++) {
        var ang = (i / 12) * Math.PI * 2;
        var ray = new THREE.Mesh(rayGeo, rayMat);
        ray.position.set(Math.cos(ang) * 1.46, Math.sin(ang) * 1.46, -0.05);
        ray.rotation.z = ang - Math.PI * 0.5;
        sunRaysGroup.add(ray);
      }
      sunGroup.add(sunRaysGroup);

      scene.add(sunGroup);
    }

    // =========================================================================
    // PROMO FLOATING ISLAND DIORAMA HOME SCREEN (Single Renderer, Paused In-Game)
    // =========================================================================
    var PROMO_RING_ORDER = [2, 4, 0, 3, 1]; // Deterministic scrambled non-chain order around ring
    var PROMO_BIOMES = {
      grassland: {
        name: 'Grassland',
        accent: '#bd8c2a',
        glow: 'rgba(205, 165, 73, 0.36)',
        nebula: ['#734c26', '#bfa04e', '#202940'],
        sky: [0x111829, 0x25314a, 0x4d3f33],
        fog: 0x1a2133,
        topColor: 0x4e8c33,
        waterColor: 0x3882a0,
        waterOp: 0,
        earthColor: 0xb08b5a,
        rockColor: 0x876b4b,
        crystalColor: 0xe3b959,
        arcColor: 0xe0be67,
        hemiColor: 0xf6e6c2,
        dirColor: 0xf7cf88,
        padHex: 0xb58628,
        chainIds: ['grass', 'grasshopper', 'shrew', 'garter_snake', 'red_tailed_hawk']
      },
      pond: {
        name: 'Pond',
        accent: '#66943c',
        glow: 'rgba(131, 176, 93, 0.36)',
        nebula: ['#29522c', '#6c9c4d', '#162b1c'],
        sky: [0x08160f, 0x14301f, 0x254a2f],
        fog: 0x112417,
        topColor: 0x48783c,
        waterColor: 0x2f8e94,
        waterOp: 0.78,
        earthColor: 0x947e5c,
        rockColor: 0x736149,
        crystalColor: 0x99cc6f,
        arcColor: 0xa4cf82,
        hemiColor: 0xd1edc0,
        dirColor: 0xf7e1a6,
        padHex: 0x5f8c3d,
        chainIds: ['algae', 'mosquito', 'frog', 'water_snake', 'alligator']
      },
      forest: {
        name: 'Forest',
        accent: '#b8732e',
        glow: 'rgba(201, 156, 73, 0.36)',
        nebula: ['#325c39', '#b88c46', '#1a2920'],
        sky: [0x09140e, 0x173022, 0x34402e],
        fog: 0x122219,
        topColor: 0x356e3a,
        waterColor: 0x32758a,
        waterOp: 0,
        earthColor: 0x9c7450,
        rockColor: 0x7a5b3e,
        crystalColor: 0xdbad53,
        arcColor: 0xdcb463,
        hemiColor: 0xf4dfb4,
        dirColor: 0xf7c886,
        padHex: 0xa87032,
        chainIds: ['oak_leaves', 'caterpillar', 'sparrow', 'snake', 'hawk']
      },
      ocean: {
        name: 'Ocean',
        accent: '#2a8f8c',
        glow: 'rgba(85, 184, 180, 0.36)',
        nebula: ['#125066', '#288ca1', '#0b2940'],
        sky: [0x051626, 0x0c3048, 0x175773],
        fog: 0x0b2638,
        topColor: 0xcbb686,
        waterColor: 0x2b8da8,
        waterOp: 0,
        earthColor: 0x7392a8,
        rockColor: 0x57738a,
        crystalColor: 0x5cc4be,
        arcColor: 0x73c9c4,
        hemiColor: 0xc2e6f0,
        dirColor: 0xf9ebd0,
        padHex: 0x2b8c8a,
        chainIds: ['phytoplankton', 'zooplankton', 'sardine', 'tuna', 'shark']
      }
    };

    var promoScene = null;
    var promoCamera = null;
    var promoSkyUniforms = null;
    var promoFog = null;
    var promoHemiLight = null;
    var promoDirLight = null;
    var promoRimLight = null;
    var promoUnderGlow = null;
    var promoDiorama = null;
    var promoIsland = null;
    var promoWaterMesh = null;
    var promoSpaceGroup = null;
    var promoStarsFar = null;
    var promoStarsNear = null;
    var promoOrbitDust = null;
    var promoOrbitDustMat = null;
    var promoArmillaryCage = null;
    var promoNebulaSprites = [];
    var promoShootingStars = [];
    var promoGimbalOuter = null;
    var promoGimbalInner = null;
    var promoRipple1 = null;
    var promoRipple2 = null;
    var promoRippleMat1 = null;
    var promoRippleMat2 = null;
    var promoRockMat = null;
    var promoEarthMat = null;
    var promoTopMat = null;
    var promoCrystalMat = null;
    var promoWaterMat = null;
    var promoArcMat = null;
    var promoFiligreeMat = null;
    var promoRingGroup = null;
    var promoLevelPathGroup = null;
    var promoRingRadius = 5.45;
    var promoDotTex = null;
    var promoPulses = [];
    var promoTotems = [];
    var promoTotemHits = [];
    var promoLevelStones = [];
    var promoLevelStoneHits = [];
    var promoPathTubeMat = null;
    var promoLevelConfigs = [];
    var promoSelectedLevelIdx = -1;
    var promoViewMode = 'home'; // 'home' | 'to_levels' | 'levels' | 'to_home'
    var promoTrans = null;
    var promoTotemScale = 1;
    var promoStoneScale = 0;
    var promoBiomeProps = {};
    var promoAnimState = {
      kelp: [],
      fish: [],
      bubblesGeo: null,
      mistDisc: null,
      wfMat: null,
      wfTimeUniform: null,
      pondRipples: [],
      pondDragonflies: [],
      pondHeron: null,
      firefliesGeo: null,
      leavesGeo: null,
      grassTufts: [],
      grassGrazers: [],
      windmillHub: null,
      windStreaks: []
    };
    var promoBiomeId = PROMO_BIOMES[currentBiomeId] ? currentBiomeId : 'grassland';
    var promoClockTime = 0;
    var promoTargetRotY = 0.24;
    var promoCurrentRotY = 0.24;
    var promoTargetRotX = 0.14;
    var promoCurrentRotX = 0.14;
    var promoHomeCamZ = 16.6;
    var promoHomeCamY = 5.35;
    var promoHomeLookY = -0.35;
    var promoLevelsCamZ = 16.4;
    var promoLevelsCamY = 7.45;
    var promoLevelsLookY = -0.35;
    var promoBaseCamZ = 16.6;
    var promoBaseCamY = 5.35;
    var promoLookY = -0.35;
    var promoZoomActive = false;
    var promoWaveActive = false;
    var promoWaveTime = 0;
    var promoHoveredTotem = null;
    var promoRaycaster = new THREE.Raycaster();
    var promoPointerNdc = new THREE.Vector2(-10, -10);

    function pColor(hex) {
      var col = new THREE.Color(hex);
      if (typeof col.convertSRGBToLinear === 'function') col.convertSRGBToLinear();
      return col;
    }

    function pMat(hex, opts) {
      var cfg = opts || {};
      var m = new THREE.MeshStandardMaterial({
        color: pColor(hex),
        roughness: cfg.roughness !== undefined ? cfg.roughness : 0.82,
        metalness: cfg.metalness !== undefined ? cfg.metalness : 0,
        flatShading: cfg.flatShading !== undefined ? cfg.flatShading : true,
        transparent: !!cfg.transparent,
        opacity: cfg.opacity !== undefined ? cfg.opacity : 1
      });
      if (cfg.emissive !== undefined) {
        m.emissive = pColor(cfg.emissive);
        m.emissiveIntensity = cfg.emissiveIntensity !== undefined ? cfg.emissiveIntensity : 0.4;
      }
      return m;
    }

    function createPromoNebulaTex(hexColor) {
      if (!global.document || !global.document.createElement) return null;
      var c = global.document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      var cx = c.getContext && c.getContext('2d');
      if (!cx || !cx.createRadialGradient) return null;
      var g = cx.createRadialGradient(64, 64, 4, 64, 64, 62);
      g.addColorStop(0, hexColor);
      g.addColorStop(0.45, hexColor + '77');
      g.addColorStop(1, hexColor + '00');
      cx.fillStyle = g;
      cx.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    }

    function createPromoPointDotTex() {
      if (promoDotTex) return promoDotTex;
      if (!global.document || !global.document.createElement) return null;
      var c = global.document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      var cx = c.getContext && c.getContext('2d');
      if (!cx || !cx.createRadialGradient) return null;
      var g = cx.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.45, 'rgba(255,255,255,0.85)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = g;
      cx.fillRect(0, 0, 64, 64);
      promoDotTex = new THREE.CanvasTexture(c);
      return promoDotTex;
    }

    function createPromoStarLayer(count, minR, maxR, size, opacity) {
      var geo = new THREE.BufferGeometry();
      var pos = new Float32Array(count * 3);
      for (var i = 0; i < count; i++) {
        var r = minR + Math.random() * (maxR - minR);
        var th = Math.random() * Math.PI * 2;
        var ph = Math.acos(2 * Math.random() - 1);
        pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
        pos[i * 3 + 1] = r * Math.cos(ph);
        pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      return new THREE.Points(geo, new THREE.PointsMaterial({
        color: pColor(0xfaf0d2),
        map: createPromoPointDotTex(),
        size: size,
        transparent: true,
        opacity: opacity,
        alphaTest: 0.02,
        depthWrite: false
      }));
    }

    function addPromoTree(group, x, z, scale, leafHex, isPine, woodMat) {
      var t = new THREE.Group();
      var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 1.08, 7), woodMat);
      trunk.position.y = 0.54;
      trunk.castShadow = true;
      t.add(trunk);
      var lMat = pMat(leafHex, { roughness: 0.84 });
      if (isPine) {
        for (var k = 0; k < 3; k++) {
          var cone = new THREE.Mesh(new THREE.ConeGeometry(0.72 - k * 0.17, 0.82, 7), lMat);
          cone.position.y = 1.04 + k * 0.50;
          cone.castShadow = true;
          t.add(cone);
        }
      } else {
        var crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), lMat);
        crown1.position.y = 1.28;
        crown1.castShadow = true;
        var crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), pMat(leafHex, { roughness: 0.80 }));
        crown2.position.set(0.32, 1.18, 0.18);
        var crown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), lMat);
        crown3.position.set(-0.28, 1.22, -0.15);
        t.add(crown1, crown2, crown3);
      }
      t.position.set(x, 0.16, z);
      t.scale.setScalar(scale);
      group.add(t);
      return t;
    }

    function rebuildPromoTotems(biomeKey) {
      if (!promoRingGroup) return;
      for (var i = 0; i < promoTotems.length; i++) {
        promoRingGroup.remove(promoTotems[i].root);
      }
      promoTotems = [];
      promoTotemHits = [];
      promoHoveredTotem = null;

      var spec = PROMO_BIOMES[biomeKey] || PROMO_BIOMES.ocean;
      var chain = spec.chainIds;
      var padCreamMat = pMat(0xf0e6cf, { roughness: 0.72, flatShading: false });
      var brassTrimMat = pMat(0xc8983b, { roughness: 0.34, metalness: 0.78, flatShading: false });
      var accentRimMat = pMat(spec.padHex, { roughness: 0.45, emissive: spec.padHex, emissiveIntensity: 0.18 });
      var hitMat = new THREE.MeshBasicMaterial({ visible: false });
      var hitGeo = new THREE.SphereGeometry(0.86, 8, 8);
      var padGeo = new THREE.CylinderGeometry(0.58, 0.62, 0.10, 20);
      var rimGeo = new THREE.TorusGeometry(0.60, 0.045, 8, 28);
      var innerRimGeo = new THREE.TorusGeometry(0.48, 0.022, 8, 24);

      for (var slot = 0; slot < PROMO_RING_ORDER.length; slot++) {
        var cIdx = PROMO_RING_ORDER[slot];
        var sid = chain[cIdx] || chain[slot];
        var ang = (slot / 5) * Math.PI * 2 + Math.PI * 0.5;
        var rx = Math.cos(ang) * promoRingRadius;
        var rz = Math.sin(ang) * promoRingRadius;

        var root = new THREE.Group();
        root.position.set(rx, 0.24, rz);

        var disc = new THREE.Mesh(padGeo, padCreamMat);
        disc.position.y = 0.02;
        disc.receiveShadow = true;
        root.add(disc);

        var brassRim = new THREE.Mesh(rimGeo, brassTrimMat);
        brassRim.rotation.x = Math.PI * 0.5;
        brassRim.position.y = 0.06;
        root.add(brassRim);

        var accentRim = new THREE.Mesh(innerRimGeo, accentRimMat);
        accentRim.rotation.x = Math.PI * 0.5;
        accentRim.position.y = 0.075;
        root.add(accentRim);

        var modelCtrl = null;
        if (global.FoodChainModels && typeof global.FoodChainModels.createOrganismModel === 'function') {
          modelCtrl = global.FoodChainModels.createOrganismModel(sid);
          if (modelCtrl && modelCtrl.group) {
            var holder = new THREE.Group();
            holder.position.y = 0.075;
            holder.scale.setScalar(0.84);
            holder.rotation.y = Math.atan2(rx, rz) * 0.35;
            holder.add(modelCtrl.group);
            root.add(holder);
          }
        }

        var hitSphere = new THREE.Mesh(hitGeo, hitMat);
        hitSphere.position.y = 0.55;
        hitSphere.userData = { speciesId: sid, slotIndex: slot, biomeId: biomeKey };
        root.add(hitSphere);

        promoRingGroup.add(root);
        promoTotemHits.push(hitSphere);
        promoTotems.push({
          root: root,
          hit: hitSphere,
          speciesId: sid,
          slotIndex: slot,
          modelCtrl: modelCtrl,
          reactUntil: -1,
          baseAng: ang
        });
      }
      if (promoDiorama) promoDiorama.updateMatrixWorld(true);
    }

    function createPromoAcaciaTree(x, z, scale, woodMat, leafHexA, leafHexB) {
      var g = new THREE.Group();
      var trunkMain = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.85, 7), woodMat);
      trunkMain.position.set(0, 0.42, 0);
      trunkMain.rotation.z = 0.08;
      trunkMain.castShadow = true;
      g.add(trunkMain);

      var branchSpecs = [
        [-0.28, 0.92, 0.08, 0.42, -0.35],
        [0.24, 0.98, -0.06, 0.45, 0.30],
        [0.02, 1.05, 0.18, 0.12, 0.28]
      ];
      var mA = pMat(leafHexA || 0x4f8c30, { roughness: 0.82 });
      var mB = pMat(leafHexB || 0x67a63c, { roughness: 0.80 });
      for (var bi = 0; bi < branchSpecs.length; bi++) {
        var b = branchSpecs[bi];
        var limb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 0.65, 6), woodMat);
        limb.position.set(b[0] * 0.55, b[1] - 0.16, b[2] * 0.55);
        limb.rotation.z = b[3];
        limb.rotation.x = b[4];
        g.add(limb);

        var pad = new THREE.Mesh(new THREE.CylinderGeometry(0.76 - bi * 0.08, 0.54 - bi * 0.06, 0.15, 9), bi % 2 === 0 ? mA : mB);
        pad.position.set(b[0], b[1] + 0.18, b[2]);
        pad.scale.set(1.22, 1.0, 0.92);
        pad.castShadow = true;
        g.add(pad);
      }
      var crownTop = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.68, 0.16, 10), mB);
      crownTop.position.set(0.02, 1.24, 0);
      crownTop.scale.set(1.28, 1.0, 0.95);
      crownTop.castShadow = true;
      g.add(crownTop);

      g.position.set(x, 0.18, z);
      g.scale.setScalar(scale || 1);
      return g;
    }

    function createPromoGrazingAnimal(kind, x, y, z, yaw) {
      var g = new THREE.Group();
      var isCalf = kind === 'calf';
      var bodyMat = pMat(isCalf ? 0x8f562e : 0xf2ead7, { roughness: 0.80 });
      var accentMat = pMat(isCalf ? 0xf2e4cc : 0x453425, { roughness: 0.84 });
      var legMat = pMat(isCalf ? 0x5c361d : 0x3b2d21, { roughness: 0.86 });

      var body = new THREE.Mesh(new THREE.SphereGeometry(isCalf ? 0.17 : 0.14, 10, 8), bodyMat);
      body.scale.set(1.0, 0.86, 1.45);
      body.position.y = 0.18;
      g.add(body);

      if (isCalf) {
        var hump = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), accentMat);
        hump.position.set(0, 0.24, 0.08);
        g.add(hump);
      }

      var legOffsets = [[-0.07, 0.11], [0.07, 0.11], [-0.07, -0.11], [0.07, -0.11]];
      for (var li = 0; li < legOffsets.length; li++) {
        var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.15, 5), legMat);
        leg.position.set(legOffsets[li][0], 0.075, legOffsets[li][1]);
        g.add(leg);
      }

      var headPivot = new THREE.Group();
      headPivot.position.set(0, 0.21, 0.17);
      var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.12, 6), bodyMat);
      neck.rotation.x = 0.65;
      neck.position.set(0, 0.02, 0.05);
      var head = new THREE.Mesh(new THREE.SphereGeometry(isCalf ? 0.08 : 0.065, 8, 6), accentMat);
      head.scale.set(0.88, 0.82, 1.25);
      head.position.set(0, 0.02, 0.12);
      headPivot.add(neck, head);
      for (var es = -1; es <= 1; es += 2) {
        var ear = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.055, 4), legMat);
        ear.rotation.z = es * 0.9;
        ear.position.set(es * 0.055, 0.06, 0.08);
        headPivot.add(ear);
      }
      g.add(headPivot);
      g.position.set(x, y, z);
      g.rotation.y = yaw || 0;
      return { root: g, headPivot: headPivot, baseY: y };
    }

    function createPromoSunkenShip() {
      var ship = new THREE.Group();
      var woodDark = pMat(0x6b4528, { roughness: 0.88 });
      var woodPlank = pMat(0x8c5d37, { roughness: 0.84 });
      var sailMat = pMat(0xede2c8, { roughness: 0.78, side: THREE.DoubleSide });
      var goldMat = pMat(0xebbd44, { roughness: 0.30, metalness: 0.72, emissive: 0x8a6414, emissiveIntensity: 0.35 });

      var hull = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 1.28, 8), woodDark);
      hull.rotation.x = Math.PI * 0.5;
      hull.scale.set(1.0, 1.0, 0.72);
      hull.position.y = 0.16;
      ship.add(hull);

      var deck = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 1.12), woodPlank);
      deck.position.y = 0.28;
      ship.add(deck);

      var cabin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.36), woodPlank);
      cabin.position.set(0, 0.42, -0.34);
      ship.add(cabin);

      var bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.038, 0.62, 5), woodDark);
      bowsprit.rotation.x = Math.PI * 0.36;
      bowsprit.position.set(0, 0.38, 0.66);
      ship.add(bowsprit);

      var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 1.02, 6), woodDark);
      mast.position.set(0, 0.78, 0.06);
      mast.rotation.z = 0.12;
      ship.add(mast);

      var sail = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.44), sailMat);
      sail.position.set(0.04, 0.86, 0.14);
      sail.rotation.y = 0.18;
      sail.rotation.z = 0.12;
      ship.add(sail);

      // Gleaming treasure chest perched right beside the sunken hull
      var chest = new THREE.Group();
      var chBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.20), woodDark);
      var chGold = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), goldMat);
      chGold.scale.set(1.15, 0.65, 0.85);
      chGold.position.y = 0.09;
      chest.add(chBase, chGold);
      chest.position.set(0.48, 0.10, 0.28);
      chest.rotation.y = -0.45;
      ship.add(chest);

      return ship;
    }

    function createPromoStoneNumTex(numStr, stateKind) {
      if (!global.document || !global.document.createElement) return null;
      var c = global.document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      var cx = c.getContext && c.getContext('2d');
      if (!cx) return null;
      cx.clearRect(0, 0, 128, 128);
      cx.beginPath();
      cx.arc(64, 64, 58, 0, Math.PI * 2);
      if (stateKind === 'completed') {
        cx.fillStyle = '#f5d26b';
      } else if (stateKind === 'locked') {
        cx.fillStyle = '#606d7a';
      } else {
        cx.fillStyle = '#efe2c0';
      }
      cx.fill();
      cx.lineWidth = 6;
      cx.strokeStyle = stateKind === 'locked' ? '#9aa7b4' : '#8a5d1c';
      cx.stroke();
      cx.beginPath();
      cx.arc(64, 64, 42, 0, Math.PI * 2);
      cx.lineWidth = 3;
      cx.strokeStyle = stateKind === 'completed' ? '#b87d14' : (stateKind === 'locked' ? '#7b8794' : '#c9b182');
      cx.stroke();
      return new THREE.CanvasTexture(c);
    }

    function createPromoStarGem() {
      var g = new THREE.Group();
      var sMat = pMat(0xf5c847, {
        roughness: 0.22,
        metalness: 0.48,
        emissive: 0xd99e1e,
        emissiveIntensity: 0.62,
        flatShading: false
      });
      var core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), sMat);
      core.scale.set(1.0, 1.0, 0.45);
      g.add(core);
      for (var sp = 0; sp < 5; sp++) {
        var ang = (sp / 5) * Math.PI * 2;
        var tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 4), sMat);
        tip.position.set(Math.sin(ang) * 0.16, Math.cos(ang) * 0.16, 0);
        tip.rotation.z = -ang;
        g.add(tip);
      }
      return g;
    }

    function createPromoLockGem() {
      var g = new THREE.Group();
      var lockBodyMat = pMat(0x94a3b8, { roughness: 0.45, metalness: 0.52 });
      var shackleMat = pMat(0xcbd5e1, { roughness: 0.35, metalness: 0.62 });
      var box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.12), lockBodyMat);
      var arch = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 6, 14, Math.PI), shackleMat);
      arch.position.y = 0.10;
      g.add(box, arch);
      return g;
    }

    function smoothstepVal(edge0, edge1, x) {
      var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
      return t * t * (3 - 2 * t);
    }

    function rebuildLevelSteppingStones(configs) {
      if (!promoLevelPathGroup) return;
      while (promoLevelPathGroup.children.length > 0) {
        promoLevelPathGroup.remove(promoLevelPathGroup.children[0]);
      }
      promoLevelStones = [];
      promoLevelStoneHits = [];
      promoLevelConfigs = configs && configs.length ? configs.slice() : [];
      var spec = PROMO_BIOMES[promoBiomeId] || PROMO_BIOMES.grassland;

      // 7 evenly spaced spiral stepping stones circling the island cleanly
      var stoneAngles = [2.46, 1.84, 1.18, 0.44, -0.44, -1.32, -2.36];
      var count = Math.min(7, promoLevelConfigs.length || 7);
      var pts = [];
      var rX = 5.38;
      var rZ = 4.72;
      for (var i = 0; i < count; i++) {
        var a = stoneAngles[i];
        var y = 0.08 + i * 0.095;
        pts.push(new THREE.Vector3(Math.cos(a) * rX, y, Math.sin(a) * rZ));
      }

      if (pts.length >= 2) {
        var curve = new THREE.CatmullRomCurve3(pts);
        var pathGeo = new THREE.TubeGeometry(curve, 64, 0.075, 8, false);
        promoPathTubeMat = new THREE.MeshStandardMaterial({
          color: pColor(spec.arcColor),
          emissive: pColor(spec.arcColor),
          emissiveIntensity: 0.55,
          roughness: 0.35,
          transparent: true,
          opacity: 0.84
        });
        promoLevelPathGroup.add(new THREE.Mesh(pathGeo, promoPathTubeMat));

        // Little warm glowing stepping pebbles along the path between stones
        var pebbleMat = pMat(0xf4e4bd, { emissive: 0xd9a845, emissiveIntensity: 0.45 });
        for (var pb = 1; pb <= 24; pb++) {
          var u = pb / 25;
          var pPos = curve.getPointAt(u);
          var peb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 7), pebbleMat);
          peb.position.set(pPos.x, pPos.y - 0.03, pPos.z);
          promoLevelPathGroup.add(peb);
        }
      }

      var hitGeo = new THREE.SphereGeometry(0.88, 8, 8);
      var hitMat = new THREE.MeshBasicMaterial({ visible: false });

      for (var sIdx = 0; sIdx < count; sIdx++) {
        var cfg = promoLevelConfigs[sIdx] || { number: sIdx + 1, title: 'Level ' + (sIdx + 1), completed: false, unlocked: sIdx === 0 };
        var stateKind = cfg.completed ? 'completed' : (cfg.unlocked ? 'unlocked' : 'locked');
        var anchor = pts[sIdx];

        var stoneRoot = new THREE.Group();
        stoneRoot.position.copy(anchor);

        var plinthHex = stateKind === 'completed' ? 0xd9b355 : (stateKind === 'unlocked' ? 0xbaa882 : 0x5d6975);
        var plinth = new THREE.Mesh(
          new THREE.CylinderGeometry(0.56, 0.65, 0.18, 16),
          pMat(plinthHex, { roughness: 0.68, flatShading: false })
        );
        plinth.position.y = 0.09;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        stoneRoot.add(plinth);

        var haloHex = stateKind === 'completed' ? 0xf5cc58 : (stateKind === 'unlocked' ? spec.arcColor : 0x64748b);
        var haloMat = new THREE.MeshBasicMaterial({
          color: pColor(haloHex),
          transparent: true,
          opacity: stateKind === 'locked' ? 0.35 : 0.88
        });
        var halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 8, 28), haloMat);
        halo.rotation.x = Math.PI * 0.5;
        halo.position.y = 0.12;
        stoneRoot.add(halo);

        var capTex = createPromoStoneNumTex(cfg.number || (sIdx + 1), stateKind);
        var capMat = new THREE.MeshBasicMaterial({ map: capTex, transparent: true });
        var capDisc = new THREE.Mesh(new THREE.CircleGeometry(0.49, 24), capMat);
        capDisc.rotation.x = -Math.PI * 0.5;
        capDisc.position.y = 0.185;
        stoneRoot.add(capDisc);

        var emblem = null;
        if (stateKind === 'completed') {
          emblem = createPromoStarGem();
          emblem.position.set(0, 0.72, 0);
          stoneRoot.add(emblem);
        } else if (stateKind === 'locked') {
          emblem = createPromoLockGem();
          emblem.position.set(0, 0.44, 0);
          stoneRoot.add(emblem);
        }

        var hitSphere = new THREE.Mesh(hitGeo, hitMat);
        hitSphere.position.y = 0.35;
        hitSphere.userData = { stoneIndex: sIdx };
        stoneRoot.add(hitSphere);

        promoLevelPathGroup.add(stoneRoot);
        promoLevelStoneHits.push(hitSphere);
        promoLevelStones.push({
          index: sIdx,
          root: stoneRoot,
          halo: halo,
          haloMat: haloMat,
          plinth: plinth,
          emblem: emblem,
          hit: hitSphere,
          baseY: anchor.y,
          stateKind: stateKind,
          config: cfg
        });
      }
      if (promoDiorama) promoDiorama.updateMatrixWorld(true);
    }

    function updateLevelStones(configs, selectedIdx) {
      if (selectedIdx !== undefined) {
        promoSelectedLevelIdx = selectedIdx;
      }
      if (configs && configs.length) {
        var needsRebuild = promoLevelStones.length !== configs.length;
        if (!needsRebuild) {
          for (var i = 0; i < configs.length; i++) {
            var cur = promoLevelStones[i];
            var nxt = configs[i];
            var nextKind = nxt.completed ? 'completed' : (nxt.unlocked ? 'unlocked' : 'locked');
            if (cur.stateKind !== nextKind) {
              needsRebuild = true;
              break;
            }
          }
        }
        if (needsRebuild) {
          rebuildLevelSteppingStones(configs);
        } else {
          promoLevelConfigs = configs.slice();
        }
      }
    }

    function getProjectedLevelStones() {
      var out = [];
      if (!promoCamera || promoLevelStones.length === 0) return out;
      if (promoDiorama) promoDiorama.updateMatrixWorld(true);
      promoCamera.updateMatrixWorld();
      var w = viewportW || 1;
      var h = viewportH || 1;
      for (var i = 0; i < promoLevelStones.length; i++) {
        var st = promoLevelStones[i];
        var wp = new THREE.Vector3();
        st.root.getWorldPosition(wp);
        wp.y += 0.08;
        var p = wp.clone().project(promoCamera);
        out.push({
          index: i,
          config: st.config,
          stateKind: st.stateKind,
          selected: i === promoSelectedLevelIdx,
          x: (p.x * 0.5 + 0.5) * w,
          y: (-p.y * 0.5 + 0.5) * h,
          visible: promoStoneScale > 0.25 && p.z < 1.0
        });
      }
      return out;
    }

    function pickPromoStoneAt(clientX, clientY) {
      if (!promoCamera || promoLevelStoneHits.length === 0) return -1;
      if (promoDiorama) promoDiorama.updateMatrixWorld(true);
      promoCamera.updateMatrixWorld();
      var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      var w = rect && rect.width ? rect.width : (viewportW || 1);
      var h = rect && rect.height ? rect.height : (viewportH || 1);
      var left = rect ? rect.left : 0;
      var top = rect ? rect.top : 0;
      promoPointerNdc.x = ((clientX - left) / w) * 2 - 1;
      promoPointerNdc.y = -((clientY - top) / h) * 2 + 1;
      promoRaycaster.setFromCamera(promoPointerNdc, promoCamera);
      var hits = promoRaycaster.intersectObjects(promoLevelStoneHits, false);
      return (hits && hits.length > 0 && hits[0].object.userData) ? hits[0].object.userData.stoneIndex : -1;
    }

    function buildPromoBiomeProps() {
      var bKeys = ['grassland', 'pond', 'forest', 'ocean'];
      for (var bi = 0; bi < bKeys.length; bi++) {
        var grp = new THREE.Group();
        grp.visible = bKeys[bi] === promoBiomeId;
        promoBiomeProps[bKeys[bi]] = grp;
        promoIsland.add(grp);
      }

      var woodMat = pMat(0x6b4b2e, { roughness: 0.88 });

      // 1. GRASSLAND: Rolling meadow, tall grass, flowers, acacia trees, windmill & grazing animals
      var grassGrp = promoBiomeProps.grassland;
      var hillMatA = pMat(0x559634, { roughness: 0.86, flatShading: false });
      var hillMatB = pMat(0x69ad3f, { roughness: 0.84, flatShading: false });
      var hillSpecs = [
        [-1.35, -0.78, 1.55, 0.34, hillMatA],
        [0.95, -0.82, 1.48, 0.36, hillMatB],
        [-0.45, 0.92, 1.68, 0.24, hillMatB],
        [1.15, 0.85, 1.32, 0.22, hillMatA]
      ];
      for (var hi = 0; hi < hillSpecs.length; hi++) {
        var hs = hillSpecs[hi];
        var hill = new THREE.Mesh(new THREE.SphereGeometry(hs[2], 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), hs[4]);
        hill.scale.set(1.0, hs[3] / hs[2] + 0.14, 0.88);
        hill.position.set(hs[0], 0.14, hs[1]);
        hill.receiveShadow = true;
        grassGrp.add(hill);
      }

      // Winding sunlit ochre trail across the rolling meadow
      var pathPts = [
        new THREE.Vector3(-2.35, 0.20, 0.85),
        new THREE.Vector3(-0.65, 0.26, 0.28),
        new THREE.Vector3(0.45, 0.28, -0.15),
        new THREE.Vector3(1.12, 0.30, -0.45)
      ];
      var gTrail = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pathPts), 24, 0.26, 6, false),
        pMat(0xb89660, { roughness: 0.92 })
      );
      gTrail.scale.set(1, 0.18, 1);
      gTrail.position.y = 0.18;
      grassGrp.add(gTrail);

      // Authentic flat-canopy savanna Acacia trees on left & back meadow hills
      grassGrp.add(createPromoAcaciaTree(-1.32, -0.82, 1.15, woodMat, 0x4f8c30, 0x67a63c));
      grassGrp.add(createPromoAcaciaTree(-0.35, -1.55, 0.82, woodMat, 0x47822c, 0x5c9c38));

      var grassRockMat = pMat(0x877b67, { roughness: 0.90 });
      for (var gri = 0; gri < 4; gri++) {
        var outc = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + (gri % 2) * 0.08, 0), grassRockMat);
        outc.position.set(-2.15 + gri * 1.35, 0.28, 1.52 - (gri % 2) * 0.72);
        grassGrp.add(outc);
      }

      // Tall animated meadow grass tufts
      var tuftMatA = pMat(0x3b852b, { roughness: 0.84 });
      var tuftMatB = pMat(0x5da638, { roughness: 0.82 });
      for (var gi = 0; gi < 44; gi++) {
        var ga = gi * 2.39996;
        var gr = 0.45 + (gi / 44) * 2.65;
        var gx = Math.cos(ga) * gr;
        var gz = Math.sin(ga) * gr;
        if (Math.hypot(gx - 0.95, gz + 0.78) < 0.82) continue;
        var clump = new THREE.Group();
        var hillLift = (Math.hypot(gx + 1.35, gz + 0.78) < 1.35 || Math.hypot(gx - 0.95, gz + 0.82) < 1.25) ? 0.30 : 0.22;
        clump.position.set(gx, hillLift, gz);
        for (var gb = 0; gb < 3; gb++) {
          var bl = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.36 + (gi % 3) * 0.11, 4), (gi + gb) % 2 === 0 ? tuftMatA : tuftMatB);
          bl.position.set(Math.cos(gb * 2.1) * 0.055, 0.18, Math.sin(gb * 2.1) * 0.055);
          bl.rotation.z = (gb - 1) * 0.24;
          clump.add(bl);
        }
        grassGrp.add(clump);
        promoAnimState.grassTufts.push({ m: clump, p: gi * 0.55 });
      }

      // Colorful 5-petal wildflower patches across meadow
      var flowerCols = [0xe8c448, 0xe36b7c, 0xf2ece1, 0x9c78d4];
      var fStemMat = pMat(0x417d2c, { roughness: 0.85 });
      for (var fli = 0; fli < 24; fli++) {
        var fa = fli * 1.9 + 0.4;
        var fr = 0.65 + (fli % 5) * 0.52;
        var fx = Math.cos(fa) * fr;
        var fz = Math.sin(fa) * fr;
        if (Math.hypot(fx - 0.95, fz + 0.78) < 0.85) continue;
        var flGrp = new THREE.Group();
        flGrp.position.set(fx, 0.24, fz);
        var fStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.22, 4), fStemMat);
        fStem.position.y = 0.11;
        var blossom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), pMat(flowerCols[fli % 4], { roughness: 0.60 }));
        blossom.scale.set(1.25, 0.55, 1.25);
        blossom.position.y = 0.23;
        flGrp.add(fStem, blossom);
        grassGrp.add(flGrp);
      }

      // Storybook Windmill perched atop right hillock
      var mill = new THREE.Group();
      mill.position.set(0.95, 0.30, -0.78);
      mill.rotation.y = -0.35;
      var millStone = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.50, 1.22, 8), pMat(0xe6d9bc, { roughness: 0.80 }));
      millStone.position.y = 0.61;
      millStone.castShadow = true;
      mill.add(millStone);
      var millRoof = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.46, 8), pMat(0xa34e31, { roughness: 0.74 }));
      millRoof.position.y = 1.42;
      mill.add(millRoof);
      var millDoor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.08), pMat(0x633c1e, { roughness: 0.85 }));
      millDoor.position.set(0, 0.18, 0.44);
      mill.add(millDoor);
      var sailHub = new THREE.Group();
      sailHub.position.set(0, 1.10, 0.42);
      var hubPin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 8), pMat(0x523117));
      hubPin.rotation.x = Math.PI * 0.5;
      sailHub.add(hubPin);
      var sailWoodMat = pMat(0x6e4423, { roughness: 0.84 });
      var sailCanvasMat = pMat(0xf0e7cf, { roughness: 0.76 });
      for (var sb = 0; sb < 4; sb++) {
        var armGrp = new THREE.Group();
        armGrp.rotation.z = sb * (Math.PI * 0.5);
        var spar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.88, 0.03), sailWoodMat);
        spar.position.y = 0.44;
        var canvasPanel = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.64, 0.015), sailCanvasMat);
        canvasPanel.position.set(0.10, 0.52, 0.01);
        armGrp.add(spar, canvasPanel);
        sailHub.add(armGrp);
      }
      mill.add(sailHub);
      grassGrp.add(mill);
      promoAnimState.windmillHub = sailHub;

      // Grazing meadow animals (3 animated grazers nibbling grass!)
      var grazers = [
        createPromoGrazingAnimal('sheep', -0.95, 0.25, 1.12, 0.65),
        createPromoGrazingAnimal('sheep', -1.48, 0.24, 0.75, -0.45),
        createPromoGrazingAnimal('calf', 0.52, 0.25, 1.25, -0.78)
      ];
      for (var gzi = 0; gzi < grazers.length; gzi++) {
        grassGrp.add(grazers[gzi].root);
        promoAnimState.grassGrazers.push({ grp: grazers[gzi], phase: gzi * 1.9 });
      }

      // 2. POND: Water filling most of the island, waterfall, jetty, lily pads, reeds, dragonflies & heron
      var pondGrp = promoBiomeProps.pond;
      addPromoTree(pondGrp, -1.68, -1.02, 0.88, 0x3b6931, false, woodMat);
      addPromoTree(pondGrp, 1.52, -0.92, 0.84, 0x355c2b, false, woodMat);

      // Uneven mossy shoreline bank mounds around pond perimeter
      var bankMat = pMat(0x4b7038, { roughness: 0.88 });
      var rimRockMat = pMat(0x736b5c, { roughness: 0.90 });
      for (var bki = 0; bki < 12; bki++) {
        var bka = (bki / 12) * Math.PI * 2 + 0.15;
        var mound = new THREE.Mesh(new THREE.SphereGeometry(0.42 + (bki % 2) * 0.12, 10, 6), bki % 3 === 0 ? rimRockMat : bankMat);
        mound.scale.set(1.25, 0.42, 0.95);
        mound.position.set(Math.cos(bka) * 3.18, 0.18, Math.sin(bka) * 3.18);
        mound.rotation.y = -bka;
        pondGrp.add(mound);
      }

      // Back mossy rock cliff ridge + animated flowing shader waterfall + plunge foam
      var cliffRockMat = pMat(0x5b6a78, { roughness: 0.86 });
      var cliffSpecs = [
        [-0.68, 0.62, -1.85, 0.56], [0.64, 0.58, -1.85, 0.54],
        [0.0, 0.98, -2.18, 0.72], [-0.36, 1.08, -2.06, 0.45], [0.36, 1.05, -2.06, 0.45]
      ];
      for (var cs = 0; cs < cliffSpecs.length; cs++) {
        var csp = cliffSpecs[cs];
        var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(csp[3], 0), cliffRockMat);
        rock.position.set(csp[0], csp[1], csp[2]);
        pondGrp.add(rock);
      }
      var wfU = { uTime: { value: 0 } };
      promoAnimState.wfTimeUniform = wfU.uTime;
      var wfMat = new THREE.ShaderMaterial({
        uniforms: wfU,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: [
          'uniform float uTime;',
          'varying vec2 vUv;',
          'void main() {',
          '  float st = sin(vUv.x * 16.0 + sin(vUv.y * 8.0 - uTime * 3.2)) * 0.5 + 0.5;',
          '  float foam = smoothstep(0.62, 0.96, fract(vUv.y * 3.2 - uTime * 2.0) * 0.7 + st * 0.45);',
          '  float plunge = smoothstep(0.75, 1.0, vUv.y);',
          '  vec3 col = mix(vec3(0.08, 0.48, 0.72), vec3(0.28, 0.70, 0.86), st * 0.65);',
          '  col = mix(col, vec3(0.84, 0.94, 0.98), clamp(foam * 0.65 + plunge * 0.75, 0.0, 0.84));',
          '  gl_FragColor = vec4(col, 0.94);',
          '}'
        ].join('\n'),
        transparent: true,
        side: THREE.DoubleSide
      });
      promoAnimState.wfMat = wfMat;
      var cascadeGeo = new THREE.PlaneGeometry(0.72, 1.12, 6, 10);
      var cPos = cascadeGeo.attributes.position;
      for (var cpi = 0; cpi < cPos.count; cpi++) {
        var py = cPos.getY(cpi);
        var normT = 0.5 - (py / 1.12);
        cPos.setZ(cpi, Math.pow(normT, 1.6) * 0.45);
      }
      cascadeGeo.computeVertexNormals();
      var wfMesh = new THREE.Mesh(cascadeGeo, wfMat);
      wfMesh.position.set(0.0, 0.88, -1.78);
      pondGrp.add(wfMesh);

      var plungeFoam = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.08, 16), pMat(0xd6eef7, { roughness: 0.60 }));
      plungeFoam.position.set(0.0, 0.39, -1.32);
      pondGrp.add(plungeFoam);

      // Wooden Jetty extending out from left bank over pond water + lantern post
      var jettyGrp = new THREE.Group();
      jettyGrp.position.set(-1.95, 0.38, 1.05);
      jettyGrp.rotation.y = 0.52;
      var plankMat = pMat(0x875f38, { roughness: 0.86 });
      var postMat = pMat(0x5c3e22, { roughness: 0.90 });
      for (var plk = 0; plk < 7; plk++) {
        var plank = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.055, 0.16), plankMat);
        plank.position.set(0, 0.06, -plk * 0.19);
        plank.castShadow = true;
        jettyGrp.add(plank);
      }
      for (var rSide = -1; rSide <= 1; rSide += 2) {
        var beam = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 1.30), postMat);
        beam.position.set(rSide * 0.23, 0.02, -0.56);
        jettyGrp.add(beam);
        for (var pRow = 0; pRow < 2; pRow++) {
          var post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.42, 6), postMat);
          post.position.set(rSide * 0.25, -0.04, -0.15 - pRow * 0.95);
          jettyGrp.add(post);
        }
      }
      var lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.48, 6), postMat);
      lanternPost.position.set(0.25, 0.28, -1.10);
      var lanternGlow = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), pMat(0xf5cf6e, { emissive: 0xe6a832, emissiveIntensity: 0.85 }));
      lanternGlow.position.set(0.25, 0.54, -1.10);
      jettyGrp.add(lanternPost, lanternGlow);
      pondGrp.add(jettyGrp);

      // Tall white Heron standing near the jetty looking into the pond
      if (global.FoodChainModels && typeof global.FoodChainModels.createOrganismModel === 'function') {
        var heronCtrl = global.FoodChainModels.createOrganismModel('heron');
        if (heronCtrl && heronCtrl.group) {
          heronCtrl.group.scale.setScalar(0.56);
          heronCtrl.group.position.set(-1.38, 0.34, 1.82);
          heronCtrl.group.rotation.y = 0.85;
          pondGrp.add(heronCtrl.group);
          promoAnimState.pondHeron = heronCtrl;
        }
      }

      // 11 notched lily pads + lotus blooms floating across the wide water
      var lilyPadMat = pMat(0x52943e, { roughness: 0.70 });
      var lotusPinkMat = pMat(0xdc7692, { roughness: 0.56 });
      var lotusCreamMat = pMat(0xf2e9d2, { roughness: 0.56 });
      var lilySpots = [
        [-1.15, -0.35, 0.38, true], [0.55, 1.55, 0.42, false], [1.18, 1.12, 0.40, true],
        [1.85, 0.35, 0.34, false], [-0.45, 0.12, 0.36, true], [0.85, -0.25, 0.32, true],
        [0.05, 1.12, 0.36, false], [1.45, -0.82, 0.30, false], [-0.62, 1.95, 0.33, true],
        [1.92, 1.48, 0.28, false], [0.35, 2.25, 0.34, false]
      ];
      for (var li = 0; li < lilySpots.length; li++) {
        var ls = lilySpots[li];
        var pad = new THREE.Mesh(new THREE.CylinderGeometry(ls[2], ls[2], 0.036, 12, 1, false, 0, Math.PI * 1.82), lilyPadMat);
        pad.position.set(ls[0], 0.42, ls[1]);
        pad.rotation.y = li * 1.1;
        pondGrp.add(pad);
        if (ls[3]) {
          var lotus = new THREE.Group();
          lotus.position.set(ls[0], 0.44, ls[1]);
          var bMat = li % 2 === 0 ? lotusPinkMat : lotusCreamMat;
          for (var lp = 0; lp < 6; lp++) {
            var petal = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.13, 4), bMat);
            var pa = (lp / 6) * Math.PI * 2;
            petal.position.set(Math.cos(pa) * 0.06, 0.04, Math.sin(pa) * 0.06);
            petal.rotation.z = -Math.cos(pa) * 0.45;
            petal.rotation.x = Math.sin(pa) * 0.45;
            lotus.add(petal);
          }
          pondGrp.add(lotus);
        }
      }

      // Tall green reeds & cattails around edge banks
      var cattailMat = pMat(0x633c20, { roughness: 0.88 });
      var stalkMat = pMat(0x4a7830, { roughness: 0.80 });
      for (var cti = 0; cti < 14; cti++) {
        var cta = cti * 0.46 + 0.2;
        var ctr = 2.75 + (cti % 2) * 0.30;
        var clumpReeds = new THREE.Group();
        clumpReeds.position.set(Math.cos(cta) * ctr, 0.38, Math.sin(cta) * ctr);
        for (var rs = 0; rs < 2; rs++) {
          var st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.85 + rs * 0.22, 5), stalkMat);
          st.position.set(rs * 0.07 - 0.03, 0.42, (rs - 0.5) * 0.06);
          st.rotation.z = (rs - 0.5) * 0.14;
          if ((cti + rs) % 2 === 0) {
            var hd = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.20, 6), cattailMat);
            hd.position.y = 0.26;
            st.add(hd);
          }
          clumpReeds.add(st);
        }
        pondGrp.add(clumpReeds);
      }

      // 4 animated hovering Dragonflies cruising above pond & lily pads
      var dfCols = [0x0ea5e9, 0x10b981, 0x38bdf8, 0x06b6d4];
      for (var dfi = 0; dfi < 4; dfi++) {
        var df = createDragonfly(0xe0f2fe, dfCols[dfi % dfCols.length]);
        df.root.scale.setScalar(1.38);
        pondGrp.add(df.root);
        promoAnimState.pondDragonflies.push({
          df: df,
          phase: dfi * 1.55,
          r: 0.95 + (dfi % 2) * 0.85,
          y: 0.78 + (dfi % 3) * 0.18
        });
      }

      var mistDisc = new THREE.Mesh(
        new THREE.CircleGeometry(3.1, 24),
        new THREE.MeshBasicMaterial({ color: pColor(0xaec79e), transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
      );
      mistDisc.rotation.x = -Math.PI * 0.5;
      mistDisc.position.y = 0.48;
      pondGrp.add(mistDisc);
      promoAnimState.mistDisc = mistDisc;

      // 3. FOREST: Dense layered pines & oaks, winding stream, fallen log, mushrooms & fireflies
      var forestGrp = promoBiomeProps.forest;
      var mossMoundMat = pMat(0x306b33, { roughness: 0.88, flatShading: false });
      for (var mmi = 0; mmi < 4; mmi++) {
        var ma = mmi * 1.57 + 0.3;
        var mHill = new THREE.Mesh(new THREE.SphereGeometry(1.65, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mossMoundMat);
        mHill.scale.set(1.0, 0.24, 0.95);
        mHill.position.set(Math.cos(ma) * 1.25, 0.14, Math.sin(ma) * 1.25);
        forestGrp.add(mHill);
      }

      // Winding woodland stream clearly visible through front glade
      var fStreamPts = [
        new THREE.Vector3(-1.35, 0.22, -1.75),
        new THREE.Vector3(-0.18, 0.22, -0.35),
        new THREE.Vector3(-0.72, 0.22, 0.92),
        new THREE.Vector3(0.62, 0.22, 2.52)
      ];
      var fStreamGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fStreamPts), 30, 0.36, 8, false);
      var fStreamMesh = new THREE.Mesh(
        fStreamGeo,
        pMat(0x3ba0ba, { roughness: 0.16, metalness: 0.08, transparent: true, opacity: 0.88, flatShading: false })
      );
      fStreamMesh.scale.set(1.0, 0.16, 1.0);
      fStreamMesh.position.y = 0.22;
      forestGrp.add(fStreamMesh);

      // Dense layered alpine Pines & spreading Oaks flanking stream (14 trees)
      var fTreeSpecs = [
        [-1.95, -0.95, 1.25, 0x255930, true], [-0.95, -1.65, 1.48, 0x1e4d26, true],
        [0.45, -1.62, 1.42, 0x2c6934, true], [1.45, -1.05, 1.22, 0x23592c, true],
        [2.05, -0.15, 1.08, 0x2d6b36, true], [-2.15, 0.25, 1.12, 0x286131, true],
        [-0.35, -2.25, 1.35, 0x214f29, true], [1.15, -2.02, 1.26, 0x2b6333, true],
        [-1.42, 0.88, 0.96, 0x427d3b, false], [1.35, 0.65, 0.94, 0x4b8742, false],
        [-1.62, 1.52, 0.85, 0x3a7335, false], [-2.05, 1.18, 0.82, 0x45803d, false],
        [2.02, 1.12, 0.88, 0x3f7838, false], [-1.05, -0.25, 1.02, 0x356e32, false]
      ];
      for (var fti = 0; fti < fTreeSpecs.length; fti++) {
        var ft = fTreeSpecs[fti];
        addPromoTree(forestGrp, ft[0], ft[1], ft[2], ft[3], ft[4], woodMat);
      }

      // Mossy boulders & fallen hollow log beside the stream
      var boulderMat = pMat(0x6e7871, { roughness: 0.92 });
      for (var rki = 0; rki < 7; rki++) {
        var rka = (rki / 7) * Math.PI * 2 + 0.4;
        var rkMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + (rki % 2) * 0.10, 0), boulderMat);
        rkMesh.position.set(Math.cos(rka) * 2.35, 0.26, Math.sin(rka) * 2.20);
        forestGrp.add(rkMesh);
      }
      var fallenLog = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 1.55, 8), woodMat);
      fallenLog.rotation.z = Math.PI * 0.5;
      fallenLog.rotation.y = 0.48;
      fallenLog.position.set(0.25, 0.32, 1.58);
      fallenLog.castShadow = true;
      forestGrp.add(fallenLog);

      // Bright red-spotted toadstools & cream mushrooms on the fallen log & forest floor
      var mushStemMat = pMat(0xf0e6cf, { roughness: 0.82 });
      var mushRedMat = pMat(0xc94238, { roughness: 0.65 });
      var mushTanMat = pMat(0xc99658, { roughness: 0.72 });
      var mushSpots = [
        [0.05, 0.48, 1.55, 1.15, true], [0.22, 0.49, 1.62, 0.85, true],
        [-0.35, 0.26, 1.88, 1.05, true], [0.75, 0.26, 1.25, 0.95, false],
        [-1.08, 0.28, 0.45, 1.10, true], [-0.95, 0.26, 0.58, 0.80, false],
        [1.02, 0.26, -0.35, 1.05, true], [-0.15, 0.26, 2.25, 0.92, false]
      ];
      for (var msi = 0; msi < mushSpots.length; msi++) {
        var ms = mushSpots[msi];
        var mGrp = new THREE.Group();
        var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.14, 6), mushStemMat);
        stem.position.y = 0.07;
        var cap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), ms[4] ? mushRedMat : mushTanMat);
        cap.position.y = 0.13;
        mGrp.add(stem, cap);
        mGrp.position.set(ms[0], ms[1], ms[2]);
        mGrp.scale.setScalar(ms[3]);
        forestGrp.add(mGrp);
      }

      // Warm glowing Fireflies weaving between the pines & stream
      var ffCount = 30;
      var ffGeo = new THREE.BufferGeometry();
      var ffPos = new Float32Array(ffCount * 3);
      for (var ffi = 0; ffi < ffCount; ffi++) {
        ffPos[ffi * 3] = (Math.random() - 0.5) * 5.0;
        ffPos[ffi * 3 + 1] = 0.55 + Math.random() * 2.2;
        ffPos[ffi * 3 + 2] = (Math.random() - 0.5) * 5.0;
      }
      ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
      promoAnimState.firefliesGeo = ffGeo;
      forestGrp.add(new THREE.Points(ffGeo, new THREE.PointsMaterial({
        color: pColor(0xf0d667),
        map: createPromoPointDotTex(),
        size: 0.22,
        transparent: true,
        opacity: 0.85,
        alphaTest: 0.02,
        depthWrite: false
      })));

      var leafCount = 26;
      var leafGeo = new THREE.BufferGeometry();
      var leafPos = new Float32Array(leafCount * 3);
      for (var lfi = 0; lfi < leafCount; lfi++) {
        leafPos[lfi * 3] = (Math.random() - 0.5) * 5.2;
        leafPos[lfi * 3 + 1] = 0.5 + Math.random() * 3.0;
        leafPos[lfi * 3 + 2] = (Math.random() - 0.5) * 5.2;
      }
      leafGeo.setAttribute('position', new THREE.BufferAttribute(leafPos, 3));
      promoAnimState.leavesGeo = leafGeo;
      forestGrp.add(new THREE.Points(leafGeo, new THREE.PointsMaterial({
        color: pColor(0xd98e4e),
        map: createPromoPointDotTex(),
        size: 0.16,
        transparent: true,
        opacity: 0.78,
        alphaTest: 0.02,
        depthWrite: false
      })));

      // 4. OCEAN: See-through Dome of Water with Coral Reef, Kelp, Sunken Ship, Fish Schools & Bubbles
      var oceanGrp = promoBiomeProps.ocean;
      // Sculpted warm sandy seabed floor inside the dome
      var sandMat = pMat(0xd6c18c, { roughness: 0.86, flatShading: false });
      var sandBed = new THREE.Mesh(new THREE.CylinderGeometry(3.38, 3.30, 0.16, 28), sandMat);
      sandBed.position.y = 0.22;
      sandBed.receiveShadow = true;
      oceanGrp.add(sandBed);
      for (var sdi = 0; sdi < 4; sdi++) {
        var sa = sdi * 1.65 + 0.4;
        var dune = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), sandMat);
        dune.scale.set(1.0, 0.22, 0.88);
        dune.position.set(Math.cos(sa) * 1.25, 0.24, Math.sin(sa) * 1.25);
        oceanGrp.add(dune);
      }

      // Sunken Wooden Shipwreck on left-front sandy seabed
      var shipwreck = createPromoSunkenShip();
      shipwreck.position.set(-0.78, 0.26, 0.52);
      shipwreck.rotation.set(0.14, 0.58, -0.22);
      oceanGrp.add(shipwreck);

      // Multi-shape Coral Reef clusters on right/back seabed
      var coralCols = [0xcf6457, 0xcc9145, 0x3a9c96, 0xb86182];
      for (var ci = 0; ci < 16; ci++) {
        var ca = (ci / 16) * Math.PI * 2 + 0.2;
        var cr = 1.05 + (ci % 3) * 0.68;
        var cx = Math.cos(ca) * cr;
        var cz = Math.sin(ca) * cr;
        if (Math.hypot(cx + 0.78, cz - 0.52) < 0.85) continue;
        var ch = 0.42 + (ci % 3) * 0.26;
        var cMat = pMat(coralCols[ci % 4], { roughness: 0.68 });
        if (ci % 3 === 0) {
          var dome = new THREE.Mesh(new THREE.SphereGeometry(0.26 + (ci % 2) * 0.10, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), cMat);
          dome.position.set(cx, 0.28, cz);
          oceanGrp.add(dome);
        } else {
          var branchBase = new THREE.Group();
          branchBase.position.set(cx, 0.26, cz);
          var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.12, ch, 6), cMat);
          stem.position.y = ch * 0.5;
          branchBase.add(stem);
          for (var fb = -1; fb <= 1; fb += 2) {
            var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.068, ch * 0.62, 5), cMat);
            arm.position.set(fb * 0.10, ch * 0.72, fb * 0.04);
            arm.rotation.z = -fb * 0.52;
            branchBase.add(arm);
          }
          oceanGrp.add(branchBase);
        }
      }

      // Tall swaying emerald Kelp inside the dome
      var kelpMat = pMat(0x217a5f, { roughness: 0.76 });
      for (var ki = 0; ki < 11; ki++) {
        var ka = (ki / 11) * Math.PI * 2 + 0.35;
        var kr = 1.95 + (ki % 2) * 0.45;
        var kh = 1.05 + (ki % 3) * 0.32;
        var kelp = new THREE.Mesh(new THREE.BoxGeometry(0.11, kh, 0.04), kelpMat);
        kelp.position.set(Math.cos(ka) * kr, 0.26 + kh * 0.5, Math.sin(ka) * kr);
        oceanGrp.add(kelp);
        promoAnimState.kelp.push({ m: kelp, p: ki * 0.75 });
      }

      // 2 coordinated Fish Schools (14 vibrant mini fish swimming inside the water dome)
      var fishBodyCols = [0x3b96b0, 0xde913c, 0x4ca17b, 0xd46d59, 0x5682cc];
      for (var fi = 0; fi < 14; fi++) {
        var schoolIdx = fi < 7 ? 0 : 1;
        var memberIdx = fi % 7;
        var fGrp = new THREE.Group();
        var fMat = pMat(fishBodyCols[fi % fishBodyCols.length], { roughness: 0.46 });
        var fBody = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), fMat);
        fBody.scale.set(1.55, 0.72, 0.62);
        var fTail = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.17, 4), fMat);
        fTail.rotation.z = Math.PI * 0.5;
        fTail.position.x = -0.19;
        var fFin = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.10, 4), fMat);
        fFin.position.set(0.02, 0.095, 0);
        fGrp.add(fBody, fTail, fFin);
        oceanGrp.add(fGrp);
        promoAnimState.fish.push({
          m: fGrp,
          r: (schoolIdx === 0 ? 1.55 : 2.15) + (memberIdx % 2) * 0.16,
          sp: schoolIdx === 0 ? 0.62 : -0.48,
          ph: schoolIdx * 1.4 + memberIdx * 0.24,
          y: (schoolIdx === 0 ? 0.92 : 1.38) + ((memberIdx % 3) - 1) * 0.14
        });
      }

      // Rising Bubbles inside the water dome
      var bubbleCount = 42;
      var bubbleGeo = new THREE.BufferGeometry();
      var bubblePos = new Float32Array(bubbleCount * 3);
      for (var bi = 0; bi < bubbleCount; bi++) {
        var ba = Math.random() * Math.PI * 2;
        var br = Math.random() * 2.4;
        bubblePos[bi * 3] = Math.cos(ba) * br;
        bubblePos[bi * 3 + 1] = 0.35 + Math.random() * 2.1;
        bubblePos[bi * 3 + 2] = Math.sin(ba) * br;
      }
      bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
      promoAnimState.bubblesGeo = bubbleGeo;
      oceanGrp.add(new THREE.Points(bubbleGeo, new THREE.PointsMaterial({
        color: pColor(0xbce6f2),
        map: createPromoPointDotTex(),
        size: 0.17,
        transparent: true,
        opacity: 0.72,
        alphaTest: 0.02,
        depthWrite: false
      })));

      // See-through Hemispherical Ocean Water Dome encasing the reef, kelp, fish & shipwreck
      var domeGeo = new THREE.SphereGeometry(3.40, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.48);
      var domeMat = new THREE.MeshStandardMaterial({
        color: pColor(0x3ba8c4),
        emissive: pColor(0x165e78),
        emissiveIntensity: 0.22,
        roughness: 0.10,
        metalness: 0.08,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      var waterDome = new THREE.Mesh(domeGeo, domeMat);
      waterDome.position.y = 0.26;
      waterDome.renderOrder = 4;
      oceanGrp.add(waterDome);

      var domeRim = new THREE.Mesh(
        new THREE.TorusGeometry(3.38, 0.055, 8, 48),
        new THREE.MeshBasicMaterial({ color: pColor(0x6cd0e3), transparent: true, opacity: 0.56 })
      );
      domeRim.rotation.x = Math.PI * 0.5;
      domeRim.position.y = 0.28;
      oceanGrp.add(domeRim);
    }

    function updatePromoCameraFraming() {
      if (!promoCamera) return;
      var w = viewportW || 1;
      var h = viewportH || 1;
      var aspect = w / h;
      var isShortLandscape = h <= 500 && aspect > 1.2;
      var isPortrait = aspect < 0.85;

      promoCamera.aspect = aspect;
      if (isPortrait) {
        promoCamera.fov = 50;
        var halfTanP = Math.tan(THREE.MathUtils.degToRad(25));
        promoHomeCamZ = clamp(6.3 / (halfTanP * Math.max(0.35, aspect)), 17.8, 30.5);
        promoHomeCamY = 5.65;
        promoHomeLookY = -0.35;
        promoLevelsCamZ = clamp(6.6 / (halfTanP * Math.max(0.35, aspect)), 18.4, 31.6);
        promoLevelsCamY = 8.65;
        promoLevelsLookY = -0.68;
      } else if (isShortLandscape) {
        promoCamera.fov = 44;
        promoHomeCamZ = 16.4;
        promoHomeCamY = 4.90;
        promoHomeLookY = -0.25;
        promoLevelsCamZ = 16.4;
        promoLevelsCamY = 7.25;
        promoLevelsLookY = -0.98;
      } else {
        promoCamera.fov = 42;
        promoHomeCamZ = 16.6;
        promoHomeCamY = 5.35;
        promoHomeLookY = -0.35;
        promoLevelsCamZ = 16.6;
        promoLevelsCamY = 7.80;
        promoLevelsLookY = -0.82;
      }

      var isLevels = promoViewMode === 'levels';
      promoBaseCamZ = isLevels ? promoLevelsCamZ : promoHomeCamZ;
      promoBaseCamY = isLevels ? promoLevelsCamY : promoHomeCamY;
      promoLookY = isLevels ? promoLevelsLookY : promoHomeLookY;
      if (!promoTrans && !promoZoomActive) {
        promoCamera.position.set(0, promoBaseCamY, promoBaseCamZ);
      }
      promoCamera.lookAt(0, promoLookY, 0);
      promoCamera.updateProjectionMatrix();
    }

    function initPromoHome() {
      if (promoScene) return;
      promoScene = new THREE.Scene();
      var initSpec = PROMO_BIOMES[promoBiomeId] || PROMO_BIOMES.grassland;
      promoFog = new THREE.FogExp2(pColor(initSpec.fog).getHex(), 0.013);
      promoScene.fog = promoFog;

      promoCamera = new THREE.PerspectiveCamera(42, (viewportW || 1) / (viewportH || 1), 0.1, 200);
      updatePromoCameraFraming();

      // BackSide Sky Dome matches promo gradient cleanly inside our single WebGLRenderer
      promoSkyUniforms = {
        uTopColor: { value: pColor(initSpec.sky[0]) },
        uMidColor: { value: pColor(initSpec.sky[1]) },
        uHorizonColor: { value: pColor(initSpec.sky[2]) },
        uBottomColor: { value: pColor(initSpec.sky[2]) },
        uSunDir: { value: new THREE.Vector3(-0.35, 0.25, -0.88) }
      };
      var promoSky = new THREE.Mesh(
        new THREE.SphereGeometry(140, 24, 16),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
          uniforms: promoSkyUniforms,
          vertexShader: SKY_VERT,
          fragmentShader: SKY_FRAG
        })
      );
      promoScene.add(promoSky);

      var promoAmbient = new THREE.AmbientLight(pColor(0xf8edd5), 0.44);
      promoScene.add(promoAmbient);

      promoHemiLight = new THREE.HemisphereLight(pColor(initSpec.hemiColor), pColor(0x64798c), 1.18);
      promoScene.add(promoHemiLight);

      promoDirLight = new THREE.DirectionalLight(pColor(initSpec.dirColor), 1.48);
      promoDirLight.position.set(9, 14, 10);
      promoDirLight.castShadow = true;
      promoScene.add(promoDirLight);

      promoRimLight = new THREE.PointLight(pColor(initSpec.arcColor), 1.42, 38);
      promoRimLight.position.set(-9, 3.5, -7);
      promoScene.add(promoRimLight);

      promoUnderGlow = new THREE.PointLight(pColor(initSpec.crystalColor), 2.45, 25);
      promoUnderGlow.position.set(0, -3.5, 0);
      promoScene.add(promoUnderGlow);

      // Starry celestial observatory space layer
      promoSpaceGroup = new THREE.Group();
      promoScene.add(promoSpaceGroup);
      promoStarsFar = createPromoStarLayer(380, 52, 80, 0.30, 0.78);
      promoStarsNear = createPromoStarLayer(160, 34, 52, 0.40, 0.88);
      promoSpaceGroup.add(promoStarsFar, promoStarsNear);

      var nebulaOffsets = [[-16, 7, -26, 26], [18, -5, -28, 30], [0, 11, -32, 34], [-12, -10, -24, 24], [15, 8, -22, 22]];
      for (var ni = 0; ni < nebulaOffsets.length; ni++) {
        var no = nebulaOffsets[ni];
        var nMat = new THREE.SpriteMaterial({
          map: createPromoNebulaTex(initSpec.nebula[ni % 3]),
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        var sp = new THREE.Sprite(nMat);
        sp.position.set(no[0], no[1], no[2]);
        sp.scale.set(no[3], no[3], 1);
        promoSpaceGroup.add(sp);
        promoNebulaSprites.push(sp);
      }

      var odCount = 180;
      var odGeo = new THREE.BufferGeometry();
      var odPos = new Float32Array(odCount * 3);
      for (var oi = 0; oi < odCount; oi++) {
        var oa = Math.random() * Math.PI * 2;
        var or = 6.1 + Math.random() * 3.1;
        odPos[oi * 3] = Math.cos(oa) * or;
        odPos[oi * 3 + 1] = (Math.random() - 0.5) * 1.4;
        odPos[oi * 3 + 2] = Math.sin(oa) * or;
      }
      odGeo.setAttribute('position', new THREE.BufferAttribute(odPos, 3));
      promoOrbitDustMat = new THREE.PointsMaterial({
        color: pColor(initSpec.crystalColor),
        map: createPromoPointDotTex(),
        size: 0.16,
        transparent: true,
        opacity: 0.58,
        alphaTest: 0.02,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      promoOrbitDust = new THREE.Points(odGeo, promoOrbitDustMat);
      promoOrbitDust.rotation.set(0.25, 0, -0.18);
      promoSpaceGroup.add(promoOrbitDust);

      for (var si = 0; si < 3; si++) {
        var sGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(2.8, 0.9, 0)]);
        var sMat = new THREE.LineBasicMaterial({ color: pColor(0xfaf0d2), transparent: true, opacity: 0 });
        var sLine = new THREE.Line(sGeo, sMat);
        promoSpaceGroup.add(sLine);
        promoShootingStars.push({ line: sLine, mat: sMat, life: -Math.random() * 6, vx: 0, vy: 0 });
      }

      promoArmillaryCage = new THREE.Group();
      var cageMat = pMat(0xba8f3a, { metalness: 0.80, roughness: 0.34, transparent: true, opacity: 0.38, flatShading: false });
      var cageAngles = [[0, 0], [Math.PI * 0.5, 0], [0, Math.PI / 3], [0, -Math.PI / 3]];
      for (var ca = 0; ca < cageAngles.length; ca++) {
        var cRing = new THREE.Mesh(new THREE.TorusGeometry(11.4, 0.052, 8, 96), cageMat);
        cRing.rotation.set(cageAngles[ca][0], cageAngles[ca][1], 0);
        promoArmillaryCage.add(cRing);
      }
      var eqCage = new THREE.Mesh(new THREE.TorusGeometry(11.4, 0.075, 10, 96), cageMat);
      eqCage.rotation.x = Math.PI * 0.5;
      promoArmillaryCage.add(eqCage);
      promoSpaceGroup.add(promoArmillaryCage);

      // Root spinning diorama
      promoDiorama = new THREE.Group();
      promoScene.add(promoDiorama);
      promoIsland = new THREE.Group();
      promoDiorama.add(promoIsland);

      promoRockMat = pMat(initSpec.rockColor, { roughness: 0.82 });
      promoEarthMat = pMat(initSpec.earthColor, { roughness: 0.80 });
      promoTopMat = pMat(initSpec.topColor, { roughness: 0.78 });
      promoCrystalMat = pMat(initSpec.crystalColor, {
        roughness: 0.22, metalness: 0.30, emissive: initSpec.crystalColor, emissiveIntensity: 0.72
      });
      promoWaterMat = pMat(initSpec.waterColor, {
        roughness: 0.16, metalness: 0.08, flatShading: false, transparent: true, opacity: initSpec.waterOp
      });

      var baseRock = new THREE.Mesh(new THREE.CylinderGeometry(2.78, 0.44, 2.48, 9), promoRockMat);
      baseRock.position.y = -2.28;
      var midRock = new THREE.Mesh(new THREE.CylinderGeometry(3.12, 2.58, 0.54, 10), promoRockMat);
      midRock.position.y = -1.20;
      var earthLayer = new THREE.Mesh(new THREE.CylinderGeometry(3.36, 2.84, 0.80, 11), promoEarthMat);
      earthLayer.position.y = -0.64;
      var topCap = new THREE.Mesh(new THREE.CylinderGeometry(3.52, 3.36, 0.46, 12), promoTopMat);
      topCap.position.y = -0.02;
      topCap.receiveShadow = true;
      promoWaterMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.26, 3.18, 0.24, 32), promoWaterMat);
      promoWaterMesh.position.y = 0.24;
      promoIsland.add(baseRock, midRock, earthLayer, topCap, promoWaterMesh);

      promoRippleMat1 = new THREE.MeshBasicMaterial({ color: pColor(0xd2eef5), transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false });
      promoRippleMat2 = new THREE.MeshBasicMaterial({ color: pColor(0xd2eef5), transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
      promoRipple1 = new THREE.Mesh(new THREE.RingGeometry(3.36, 3.52, 40), promoRippleMat1);
      promoRipple1.rotation.x = -Math.PI * 0.5;
      promoRipple1.position.y = 0.39;
      promoRipple2 = new THREE.Mesh(new THREE.RingGeometry(3.60, 3.74, 40), promoRippleMat2);
      promoRipple2.rotation.x = -Math.PI * 0.5;
      promoRipple2.position.y = 0.39;
      promoIsland.add(promoRipple1, promoRipple2);

      for (var xi = 0; xi < 10; xi++) {
        var xa = (xi / 10) * Math.PI * 2 + 0.25;
        var xr = 0.96 + (xi % 3) * 0.62;
        var xh = 0.58 + (xi % 3) * 0.28;
        var shard = new THREE.Mesh(new THREE.ConeGeometry(0.19, xh, 5), promoCrystalMat);
        shard.position.set(Math.cos(xa) * xr, -1.92 - (xi % 2) * 0.38, Math.sin(xa) * xr);
        shard.rotation.set(Math.PI + (xi % 3 - 1) * 0.28, xi * 0.7, (xi % 2 ? 1 : -1) * 0.22);
        promoIsland.add(shard);
      }
      var rootVineMat = pMat(0x7d5a3b, { roughness: 0.88 });
      for (var vi = 0; vi < 12; vi++) {
        var va = (vi / 12) * Math.PI * 2;
        var vr = 2.48 + (vi % 2) * 0.42;
        var vlen = 0.88 + (vi % 3) * 0.48;
        var vine = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.016, vlen, 5), rootVineMat);
        vine.position.set(Math.cos(va) * vr, -1.00 - vlen * 0.5, Math.sin(va) * vr);
        vine.rotation.z = (vi % 3 - 1) * 0.14;
        promoIsland.add(vine);
      }

      // Golden astrolabe gimbal rings
      var brassMat = pMat(0xc8983b, { metalness: 0.80, roughness: 0.34, flatShading: false });
      var tickMat = pMat(0xe0be6f, { metalness: 0.68, roughness: 0.36, flatShading: false });
      promoFiligreeMat = new THREE.MeshBasicMaterial({ color: pColor(initSpec.arcColor), transparent: true, opacity: 0.48 });

      promoGimbalOuter = new THREE.Group();
      promoGimbalOuter.add(new THREE.Mesh(new THREE.TorusGeometry(4.32, 0.068, 12, 96), brassMat));
      promoGimbalOuter.rotation.set(Math.PI / 2.85, 0.24, 0);
      for (var gi = 0; gi < 36; gi++) {
        var ga = (gi / 36) * Math.PI * 2;
        var major = gi % 3 === 0;
        var cardinal = gi % 9 === 0;
        var tick = new THREE.Mesh(new THREE.BoxGeometry(major ? 0.045 : 0.024, major ? 0.28 : 0.15, 0.052), tickMat);
        tick.position.set(Math.cos(ga) * 4.32, Math.sin(ga) * 4.32, 0);
        tick.rotation.z = ga - Math.PI * 0.5;
        promoGimbalOuter.add(tick);
        if (major) {
          var riv = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), tickMat);
          riv.position.set(Math.cos(ga) * 4.32, Math.sin(ga) * 4.32, 0.065);
          promoGimbalOuter.add(riv);
        }
        if (cardinal) {
          var cardMark = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), promoCrystalMat);
          cardMark.position.set(Math.cos(ga) * 4.66, Math.sin(ga) * 4.66, 0);
          promoGimbalOuter.add(cardMark);
        }
      }
      promoGimbalOuter.add(new THREE.Mesh(new THREE.TorusGeometry(4.14, 0.017, 8, 96), promoFiligreeMat));
      promoDiorama.add(promoGimbalOuter);

      promoGimbalInner = new THREE.Mesh(new THREE.TorusGeometry(3.96, 0.046, 10, 80), brassMat);
      promoGimbalInner.rotation.set(Math.PI / 3.1, 0, -0.35);
      promoDiorama.add(promoGimbalInner);

      // Home Totem Ring + 5 scrambled 3D organism totems
      promoRingGroup = new THREE.Group();
      promoDiorama.add(promoRingGroup);
      promoArcMat = new THREE.MeshBasicMaterial({ color: pColor(initSpec.arcColor), transparent: true, opacity: 0.65 });
      var ringTube = new THREE.Mesh(new THREE.TorusGeometry(promoRingRadius, 0.052, 12, 96), promoArcMat);
      ringTube.rotation.x = Math.PI * 0.5;
      promoRingGroup.add(ringTube);

      var pulseMat = new THREE.MeshBasicMaterial({ color: pColor(0xf7ecd2) });
      for (var pi = 0; pi < 5; pi++) {
        var pSphere = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), pulseMat);
        promoRingGroup.add(pSphere);
        promoPulses.push({ m: pSphere, a: (pi / 5) * Math.PI * 2 });
      }

      // Level Stepping-Stone Path Group (appears continuously when PLAY zooms into Level Page)
      promoLevelPathGroup = new THREE.Group();
      promoLevelPathGroup.visible = false;
      promoLevelPathGroup.scale.setScalar(0.01);
      promoDiorama.add(promoLevelPathGroup);

      buildPromoBiomeProps();
      setHomeBiome(promoBiomeId);
    }

    function setHomeBiome(biomeId) {
      var bKey = PROMO_BIOMES[biomeId] ? biomeId : 'grassland';
      promoBiomeId = bKey;
      currentBiomeId = bKey;
      var spec = PROMO_BIOMES[bKey];
      if (!promoScene) return;

      if (promoSkyUniforms) {
        promoSkyUniforms.uTopColor.value.copy(pColor(spec.sky[0]));
        promoSkyUniforms.uMidColor.value.copy(pColor(spec.sky[1]));
        promoSkyUniforms.uHorizonColor.value.copy(pColor(spec.sky[2]));
        promoSkyUniforms.uBottomColor.value.copy(pColor(spec.sky[2]));
      }
      if (promoFog) promoFog.color.copy(pColor(spec.fog));
      if (promoHemiLight) promoHemiLight.color.copy(pColor(spec.hemiColor));
      if (promoDirLight) promoDirLight.color.copy(pColor(spec.dirColor));
      if (promoRimLight) promoRimLight.color.copy(pColor(spec.arcColor));
      if (promoUnderGlow) promoUnderGlow.color.copy(pColor(spec.crystalColor));

      if (promoTopMat) promoTopMat.color.copy(pColor(spec.topColor));
      if (promoWaterMat) {
        promoWaterMat.color.copy(pColor(spec.waterColor));
        promoWaterMat.opacity = spec.waterOp;
      }
      var showPondWater = bKey === 'pond';
      if (promoWaterMesh) promoWaterMesh.visible = showPondWater;
      if (promoRipple1) promoRipple1.visible = showPondWater;
      if (promoRipple2) promoRipple2.visible = showPondWater;

      if (promoEarthMat) promoEarthMat.color.copy(pColor(spec.earthColor));
      if (promoRockMat) promoRockMat.color.copy(pColor(spec.rockColor));
      if (promoCrystalMat) {
        promoCrystalMat.color.copy(pColor(spec.crystalColor));
        promoCrystalMat.emissive.copy(pColor(spec.crystalColor));
      }
      if (promoArcMat) promoArcMat.color.copy(pColor(spec.arcColor));
      if (promoFiligreeMat) promoFiligreeMat.color.copy(pColor(spec.arcColor));
      if (promoOrbitDustMat) promoOrbitDustMat.color.copy(pColor(spec.crystalColor));

      for (var ni = 0; ni < promoNebulaSprites.length; ni++) {
        var sp = promoNebulaSprites[ni];
        if (sp.material.map && sp.material.map.dispose) sp.material.map.dispose();
        sp.material.map = createPromoNebulaTex(spec.nebula[ni % 3]);
        sp.material.needsUpdate = true;
      }
      var bpKeys = Object.keys(promoBiomeProps);
      for (var bk = 0; bk < bpKeys.length; bk++) {
        promoBiomeProps[bpKeys[bk]].visible = bpKeys[bk] === bKey;
      }

      rebuildPromoTotems(bKey);
      if (promoLevelConfigs && promoLevelConfigs.length) {
        rebuildLevelSteppingStones(promoLevelConfigs);
      }
      if (onHomeBiomeChanged) onHomeBiomeChanged(bKey, spec);
    }

    function enterBiomeLevels(stoneConfigs, immediate, callbacks) {
      if (!promoScene) initPromoHome();
      promoHoveredTotem = null;
      promoSelectedLevelIdx = -1;
      rebuildLevelSteppingStones(stoneConfigs);
      var cbs = callbacks || {};

      if (immediate || reducedMotion) {
        promoViewMode = 'levels';
        promoTrans = null;
        promoZoomActive = false;
        promoTotemScale = 0;
        promoStoneScale = 1;
        promoTargetRotY = 0.06;
        promoCurrentRotY = 0.06;
        promoTargetRotX = 0.14;
        promoCurrentRotX = 0.14;
        if (promoRingGroup) {
          promoRingGroup.visible = false;
          promoRingGroup.scale.setScalar(0.01);
        }
        if (promoLevelPathGroup) {
          promoLevelPathGroup.visible = true;
          promoLevelPathGroup.scale.setScalar(1);
        }
        updatePromoCameraFraming();
        if (promoDiorama) {
          promoDiorama.rotation.y = promoCurrentRotY;
          promoDiorama.rotation.x = promoCurrentRotX;
        }
        promoScene.updateMatrixWorld(true);
        if (cbs.onMidpoint) cbs.onMidpoint();
        if (cbs.onComplete) cbs.onComplete();
        if (onLevelStonesUpdate) onLevelStonesUpdate(getProjectedLevelStones());
        return;
      }

      promoViewMode = 'to_levels';
      promoZoomActive = true;
      var normRotY = promoCurrentRotY % (Math.PI * 2);
      if (normRotY > Math.PI) normRotY -= Math.PI * 2;
      if (normRotY < -Math.PI) normRotY += Math.PI * 2;
      promoCurrentRotY = normRotY;
      promoTargetRotY = 0.06;

      promoTrans = {
        elapsed: 0,
        duration: 0.96,
        fromZ: promoCamera ? promoCamera.position.z : promoHomeCamZ,
        fromY: promoCamera ? promoCamera.position.y : promoHomeCamY,
        fromLookY: promoLookY,
        fromRotY: normRotY,
        fromRotX: promoCurrentRotX,
        toRotY: 0.06,
        toRotX: 0.14,
        midpointFired: false,
        onMidpoint: typeof cbs.onMidpoint === 'function' ? cbs.onMidpoint : null,
        onComplete: typeof cbs.onComplete === 'function' ? cbs.onComplete : null
      };
    }

    function exitBiomeLevelsToHome(immediate, callbacks) {
      if (!promoScene) return;
      promoSelectedLevelIdx = -1;
      var cbs = callbacks || {};

      if (immediate || reducedMotion) {
        promoViewMode = 'home';
        promoTrans = null;
        promoZoomActive = false;
        promoTotemScale = 1;
        promoStoneScale = 0;
        if (promoRingGroup) {
          promoRingGroup.visible = true;
          promoRingGroup.scale.setScalar(1);
        }
        if (promoLevelPathGroup) {
          promoLevelPathGroup.visible = false;
          promoLevelPathGroup.scale.setScalar(0.01);
        }
        updatePromoCameraFraming();
        promoScene.updateMatrixWorld(true);
        if (cbs.onMidpoint) cbs.onMidpoint();
        if (cbs.onComplete) cbs.onComplete();
        return;
      }

      promoViewMode = 'to_home';
      promoZoomActive = false;
      var normRotY = promoCurrentRotY % (Math.PI * 2);
      if (normRotY > Math.PI) normRotY -= Math.PI * 2;
      if (normRotY < -Math.PI) normRotY += Math.PI * 2;
      promoCurrentRotY = normRotY;
      promoTargetRotY = 0.24;

      promoTrans = {
        elapsed: 0,
        duration: 0.80,
        fromZ: promoCamera ? promoCamera.position.z : promoLevelsCamZ,
        fromY: promoCamera ? promoCamera.position.y : promoLevelsCamY,
        fromLookY: promoLookY,
        fromRotY: normRotY,
        fromRotX: promoCurrentRotX,
        toRotY: 0.24,
        toRotX: 0.14,
        midpointFired: false,
        onMidpoint: typeof cbs.onMidpoint === 'function' ? cbs.onMidpoint : null,
        onComplete: typeof cbs.onComplete === 'function' ? cbs.onComplete : null
      };
    }

    function setHomePlayZoom(active) {
      promoZoomActive = !!active;
      if (promoZoomActive && reducedMotion && promoCamera) {
        promoCamera.position.z = promoHomeCamZ * 0.54;
      }
    }

    function pickPromoTotemAt(clientX, clientY) {
      if (!promoCamera || promoTotemHits.length === 0 || promoTotemScale < 0.4) return null;
      if (promoDiorama) promoDiorama.updateMatrixWorld(true);
      promoCamera.updateMatrixWorld();
      var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      var w = rect && rect.width ? rect.width : (viewportW || 1);
      var h = rect && rect.height ? rect.height : (viewportH || 1);
      var left = rect ? rect.left : 0;
      var top = rect ? rect.top : 0;
      promoPointerNdc.x = ((clientX - left) / w) * 2 - 1;
      promoPointerNdc.y = -((clientY - top) / h) * 2 + 1;
      promoRaycaster.setFromCamera(promoPointerNdc, promoCamera);
      var hits = promoRaycaster.intersectObjects(promoTotemHits, false);
      return hits && hits.length > 0 ? hits[0].object : null;
    }

    function tickPromoHome(dt) {
      if (!promoScene || !promoCamera) return;
      var mScale = reducedMotion ? 0 : 1;
      promoClockTime += dt * mScale;
      var t = promoClockTime;

      if (!dragState && !reducedMotion && !promoTrans) {
        promoTargetRotY += dt * (promoViewMode === 'levels' ? 0.032 : 0.11);
      }
      if (!promoTrans) {
        promoCurrentRotY += (promoTargetRotY - promoCurrentRotY) * Math.min(1, dt * 6.5 || 1);
        promoCurrentRotX += (promoTargetRotX - promoCurrentRotX) * Math.min(1, dt * 6.5 || 1);
      }

      if (promoDiorama) {
        promoDiorama.rotation.y = promoCurrentRotY;
        promoDiorama.rotation.x = promoCurrentRotX;
        promoDiorama.position.y = reducedMotion ? 0 : Math.sin(t * 0.9) * 0.14;
      }
      if (promoGimbalInner) {
        promoGimbalInner.rotation.z = -0.35 + (reducedMotion ? 0 : Math.sin(t * 0.5) * 0.11);
      }
      if (promoStarsFar) promoStarsFar.rotation.y = t * 0.008;
      if (promoStarsNear) promoStarsNear.rotation.y = t * 0.016;
      if (promoOrbitDust) promoOrbitDust.rotation.y = -t * 0.03;
      if (promoArmillaryCage) {
        promoArmillaryCage.rotation.y = t * 0.024;
        promoArmillaryCage.rotation.x = reducedMotion ? 0 : Math.sin(t * 0.1) * 0.08;
      }

      if (promoRipple1 && promoRippleMat1 && promoRipple2 && promoRippleMat2) {
        var r1 = 1 + ((t * 0.35) % 0.18);
        promoRipple1.scale.set(r1, r1, 1);
        promoRippleMat1.opacity = 0.36 * (1 - ((t * 0.35) % 0.18) / 0.18);
        var r2 = 1 + (((t * 0.35) + 0.09) % 0.18);
        promoRipple2.scale.set(r2, r2, 1);
        promoRippleMat2.opacity = 0.28 * (1 - (((t * 0.35) + 0.09) % 0.18) / 0.18);
      }

      if (!reducedMotion) {
        for (var si = 0; si < promoShootingStars.length; si++) {
          var st = promoShootingStars[si];
          st.life += dt;
          if (st.life > 0 && st.life < 1.1) {
            st.line.position.x += st.vx * (dt * 60);
            st.line.position.y += st.vy * (dt * 60);
            st.mat.opacity = Math.sin((st.life / 1.1) * Math.PI) * 0.52;
          } else if (st.life >= 1.1) {
            st.mat.opacity = 0;
            st.life = -(3 + Math.random() * 5);
            st.line.position.set(-18 + Math.random() * 20, 6 + Math.random() * 8, -22);
            st.vx = 0.38 + Math.random() * 0.18;
            st.vy = -0.14 - Math.random() * 0.08;
          }
        }
      }

      if (promoBiomeId === 'ocean' && !reducedMotion) {
        for (var ki = 0; ki < promoAnimState.kelp.length; ki++) {
          promoAnimState.kelp[ki].m.rotation.z = Math.sin(t * 1.8 + promoAnimState.kelp[ki].p) * 0.18;
        }
        for (var fi = 0; fi < promoAnimState.fish.length; fi++) {
          var fo = promoAnimState.fish[fi];
          var fa = t * fo.sp + fo.ph;
          fo.m.position.set(Math.cos(fa) * fo.r, fo.y + Math.sin(t * 2 + fo.ph) * 0.07, Math.sin(fa) * fo.r);
          fo.m.rotation.y = (fo.sp >= 0 ? -fa + Math.PI * 0.5 : -fa - Math.PI * 0.5);
        }
        if (promoAnimState.bubblesGeo) {
          var bp = promoAnimState.bubblesGeo.attributes.position;
          for (var bi = 0; bi < bp.count; bi++) {
            var by = bp.getY(bi) + dt * 1.25;
            if (by > 2.85) by = 0.35;
            bp.setY(bi, by);
          }
          bp.needsUpdate = true;
        }
      } else if (promoBiomeId === 'pond' && !reducedMotion) {
        if (promoAnimState.wfTimeUniform) promoAnimState.wfTimeUniform.value = t;
        if (promoAnimState.mistDisc) promoAnimState.mistDisc.rotation.z = t * 0.08;
        if (promoAnimState.pondHeron && promoAnimState.pondHeron.update) {
          promoAnimState.pondHeron.update(t, 'idle', (t * 0.6) % 1, { reducedMotion: false });
        }
        for (var dfi = 0; dfi < promoAnimState.pondDragonflies.length; dfi++) {
          var dfo = promoAnimState.pondDragonflies[dfi];
          var da = t * 1.45 + dfo.phase;
          var dx = Math.sin(da) * dfo.r;
          var dz = Math.sin(da * 2) * (dfo.r * 0.52);
          dfo.df.root.position.set(dx, dfo.y + Math.sin(t * 4.5 + dfo.phase) * 0.06, dz);
          dfo.df.root.rotation.y = Math.atan2(Math.cos(da) * dfo.r, Math.cos(da * 2) * dfo.r);
          var fl = Math.sin(t * 28 + dfi) * 0.42;
          dfo.df.wingL.rotation.z = fl;
          dfo.df.wingR.rotation.z = -fl;
        }
      } else if (promoBiomeId === 'forest' && !reducedMotion) {
        if (promoAnimState.firefliesGeo) {
          var fp = promoAnimState.firefliesGeo.attributes.position;
          for (var ffi = 0; ffi < fp.count; ffi++) {
            fp.setY(ffi, fp.getY(ffi) + Math.sin(t * 1.8 + ffi) * dt * 0.45);
          }
          fp.needsUpdate = true;
        }
        if (promoAnimState.leavesGeo) {
          var lp = promoAnimState.leavesGeo.attributes.position;
          for (var li = 0; li < lp.count; li++) {
            var ly = lp.getY(li) - dt * 0.90;
            var lx = lp.getX(li) + Math.sin(t + li) * dt * 0.42;
            if (ly < 0.35) ly = 3.5;
            lp.setY(li, ly);
            lp.setX(li, lx);
          }
          lp.needsUpdate = true;
        }
      } else if (promoBiomeId === 'grassland' && !reducedMotion) {
        for (var gi = 0; gi < promoAnimState.grassTufts.length; gi++) {
          promoAnimState.grassTufts[gi].m.rotation.z = Math.sin(t * 2.3 + promoAnimState.grassTufts[gi].p) * 0.16;
        }
        if (promoAnimState.windmillHub) {
          promoAnimState.windmillHub.rotation.z += dt * 0.95;
        }
        for (var gzi = 0; gzi < promoAnimState.grassGrazers.length; gzi++) {
          var gzItem = promoAnimState.grassGrazers[gzi];
          var gWave = Math.sin(t * 1.9 + gzItem.phase);
          gzItem.grp.headPivot.rotation.x = 0.25 + Math.max(0, gWave) * 0.48;
          gzItem.grp.root.position.y = gzItem.grp.baseY + Math.abs(Math.sin(t * 1.2 + gzItem.phase)) * 0.015;
        }
      }

      if (promoWaveActive) {
        promoWaveTime += dt;
        if (promoWaveTime > 1.2) promoWaveActive = false;
      }
      for (var pi = 0; pi < promoPulses.length; pi++) {
        promoPulses[pi].a += dt * (promoWaveActive ? 1.55 : 0.65) * mScale;
        promoPulses[pi].m.position.set(Math.cos(promoPulses[pi].a) * promoRingRadius, 0, Math.sin(promoPulses[pi].a) * promoRingRadius);
      }

      // Continuous Camera Move + Ring/Stone Cross-Scale
      var curLookY = promoLookY;
      if (promoTrans) {
        promoTrans.elapsed += dt;
        var normT = clamp(promoTrans.elapsed / promoTrans.duration, 0, 1);
        var e = easeInOutCubic(normT);
        var goingToLevels = promoViewMode === 'to_levels';

        if (!promoTrans.midpointFired && normT >= 0.48) {
          promoTrans.midpointFired = true;
          if (promoTrans.onMidpoint) promoTrans.onMidpoint();
        }

        promoCurrentRotY = lerp(promoTrans.fromRotY, promoTrans.toRotY, e);
        promoCurrentRotX = lerp(promoTrans.fromRotX, promoTrans.toRotX, e);
        if (promoDiorama) {
          promoDiorama.rotation.y = promoCurrentRotY;
          promoDiorama.rotation.x = promoCurrentRotX;
        }

        var destZ = goingToLevels ? promoLevelsCamZ : promoHomeCamZ;
        var destY = goingToLevels ? promoLevelsCamY : promoHomeCamY;
        var destLookY = goingToLevels ? promoLevelsLookY : promoHomeLookY;
        var plunge = Math.sin(Math.PI * Math.pow(normT, 0.84));
        var plungeZ = promoHomeCamZ * (goingToLevels ? 0.54 : 0.36);
        var plungeY = goingToLevels ? 2.65 : 1.45;

        promoCamera.position.z = lerp(promoTrans.fromZ, destZ, e) - plunge * plungeZ;
        promoCamera.position.y = lerp(promoTrans.fromY, destY, e) - plunge * plungeY;
        curLookY = lerp(promoTrans.fromLookY, destLookY, e) + plunge * 0.50;
        promoLookY = curLookY;

        if (goingToLevels) {
          promoTotemScale = 1 - smoothstepVal(0.20, 0.44, normT);
          promoStoneScale = smoothstepVal(0.38, 0.68, normT);
        } else {
          promoStoneScale = 1 - smoothstepVal(0.14, 0.42, normT);
          promoTotemScale = smoothstepVal(0.40, 0.74, normT);
        }

        if (normT >= 1) {
          var finishCb = promoTrans.onComplete;
          promoTrans = null;
          promoZoomActive = false;
          promoViewMode = goingToLevels ? 'levels' : 'home';
          promoTotemScale = goingToLevels ? 0 : 1;
          promoStoneScale = goingToLevels ? 1 : 0;
          updatePromoCameraFraming();
          if (finishCb) finishCb();
        }
      } else {
        promoTotemScale = promoViewMode === 'home' ? 1 : 0;
        promoStoneScale = promoViewMode === 'levels' ? 1 : 0;
        var goalZ = promoViewMode === 'levels' ? promoLevelsCamZ : (promoZoomActive ? promoHomeCamZ * 0.54 : promoHomeCamZ);
        var goalY = promoViewMode === 'levels' ? promoLevelsCamY : (promoZoomActive ? 2.15 : promoHomeCamY);
        curLookY = promoViewMode === 'levels' ? promoLevelsLookY : (promoZoomActive ? 0.18 : promoHomeLookY);
        promoLookY = curLookY;
        var camLerp = reducedMotion ? 1.0 : Math.min(1, dt * 5.2 || 1);
        promoCamera.position.z += (goalZ - promoCamera.position.z) * camLerp;
        promoCamera.position.y += (goalY - promoCamera.position.y) * camLerp;
      }

      if (promoRingGroup) {
        promoRingGroup.visible = promoTotemScale > 0.02;
        promoRingGroup.scale.setScalar(Math.max(0.01, promoTotemScale));
      }
      if (promoLevelPathGroup) {
        promoLevelPathGroup.visible = promoStoneScale > 0.02;
        promoLevelPathGroup.scale.setScalar(Math.max(0.01, promoStoneScale));
      }

      if (promoRingGroup && promoRingGroup.visible) {
        for (var ti = 0; ti < promoTotems.length; ti++) {
          var pt = promoTotems[ti];
          var isReact = promoWaveActive || t < pt.reactUntil;
          var bounce = 0;
          if (isReact && !reducedMotion) {
            bounce = Math.abs(Math.sin(t * 6.0 + ti)) * 0.24;
          }
          pt.root.position.y = 0.24 + (reducedMotion ? 0 : Math.sin(t * 1.8 + ti) * 0.08) + bounce;
          if (pt.modelCtrl && pt.modelCtrl.update) {
            pt.modelCtrl.update(t + ti * 0.7, isReact ? 'happy' : 'idle', (t * 0.9) % 1, { reducedMotion: reducedMotion });
          }
          var targetSc = pt.hit === promoHoveredTotem ? 1.16 : 1.0;
          pt.root.scale.lerp(new THREE.Vector3(targetSc, targetSc, targetSc), Math.min(1, dt * 10 || 1));
        }
      }

      if (promoLevelPathGroup && promoLevelPathGroup.visible) {
        for (var lsi = 0; lsi < promoLevelStones.length; lsi++) {
          var lstone = promoLevelStones[lsi];
          var isSel = lstone.index === promoSelectedLevelIdx;
          var bob = reducedMotion ? 0 : Math.sin(t * 2.2 + lsi * 0.9) * 0.045;
          lstone.root.position.y = lstone.baseY + bob + (isSel ? 0.16 : 0);
          var targetScale = isSel ? 1.22 : (lstone.stateKind === 'locked' ? 0.94 : 1.04);
          lstone.root.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), Math.min(1, dt * 10 || 1));
          if (lstone.haloMat) {
            var pulseAlpha = lstone.stateKind === 'unlocked'
              ? (0.68 + Math.sin(t * 3.4 + lsi) * 0.26)
              : (lstone.stateKind === 'completed' ? 0.92 : 0.32);
            lstone.haloMat.opacity = isSel ? 1.0 : pulseAlpha;
          }
          if (lstone.emblem && lstone.stateKind === 'completed' && !reducedMotion) {
            lstone.emblem.rotation.y = t * 1.4 + lsi;
          }
        }
      }

      promoCamera.lookAt(0, curLookY, 0);
      promoCamera.updateMatrixWorld();
      promoScene.updateMatrixWorld(true);

      if (onLevelStonesUpdate && (promoViewMode === 'levels' || (promoViewMode === 'to_levels' && promoStoneScale > 0.25))) {
        onLevelStonesUpdate(getProjectedLevelStones());
      }
    }

    function createCartoonBush(scale, colHex) {
      var bg = new THREE.Group();
      var bMat = smoothMat(colHex || 0x2e9e3d, 0.72);
      var puffs = [
        [0, 0.24, 0, 0.34],
        [-0.22, 0.17, 0.08, 0.25],
        [0.24, 0.17, -0.06, 0.26],
        [0.04, 0.35, -0.04, 0.24]
      ];
      for (var i = 0; i < puffs.length; i++) {
        var s = new THREE.Mesh(new THREE.SphereGeometry(puffs[i][3] * scale, 12, 10), bMat);
        s.position.set(puffs[i][0] * scale, puffs[i][1] * scale, puffs[i][2] * scale);
        s.castShadow = true;
        s.receiveShadow = true;
        bg.add(s);
      }
      return bg;
    }

    function createCartoonTree(scale, leafHex, variant) {
      var g = new THREE.Group();
      var kind = variant || 0;
      var trunkHex = kind === 1 ? 0xc2a988 : 0x7d4c2a;
      var trunkMat = smoothMat(trunkHex, 0.84);
      var canopyMat = smoothMat(leafHex || 0x35b043, 0.72);

      if (kind === 1) {
        // Tall tapered poplar / birch tree
        var trunkB = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * scale, 0.145 * scale, 1.05 * scale, 10), trunkMat);
        trunkB.position.y = 0.52 * scale;
        trunkB.castShadow = true;
        trunkB.receiveShadow = true;
        g.add(trunkB);

        var tallTiers = [
          [0, 1.25, 0, 0.44, 0.68],
          [0, 1.72, 0, 0.36, 0.60],
          [0, 2.12, 0, 0.24, 0.42]
        ];
        for (var tt = 0; tt < tallTiers.length; tt++) {
          var td = tallTiers[tt];
          var tier = new THREE.Mesh(new THREE.SphereGeometry(td[3] * scale, 14, 12), canopyMat);
          tier.scale.set(1, td[4] / td[3], 1);
          tier.position.set(td[0] * scale, td[1] * scale, td[2] * scale);
          tier.castShadow = true;
          tier.receiveShadow = true;
          g.add(tier);
        }
        return g;
      }

      var trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.04 * scale, 0.46 * scale, 0),
        new THREE.Vector3(0, 0.96 * scale, 0.03 * scale)
      ]);
      var trunk = new THREE.Mesh(
        new THREE.TubeGeometry(trunkCurve, 8, 0.13 * scale, 10, false),
        trunkMat
      );
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      g.add(trunk);

      var puffs = kind === 2
        ? [
          [0, 1.26, 0, 0.60],
          [-0.42, 1.08, 0.14, 0.44],
          [0.42, 1.06, -0.10, 0.45],
          [0.02, 1.54, -0.05, 0.40]
        ]
        : [
          [0, 1.22, 0, 0.56],
          [-0.32, 1.04, 0.12, 0.40],
          [0.32, 1.02, -0.08, 0.42],
          [0.05, 1.46, -0.05, 0.38]
        ];
      for (var i = 0; i < puffs.length; i++) {
        var puff = new THREE.Mesh(new THREE.SphereGeometry(puffs[i][3] * scale, 14, 12), canopyMat);
        puff.position.set(puffs[i][0] * scale, puffs[i][1] * scale, puffs[i][2] * scale);
        puff.castShadow = true;
        puff.receiveShadow = true;
        g.add(puff);
      }

      if (kind === 2) {
        // Warm bright orchard fruit dots on branching tree
        var appleMat = smoothMat(0xf43f5e, 0.5);
        var applePts = [[-0.38, 1.08, 0.48], [0.22, 1.26, 0.46], [-0.08, 0.98, 0.52], [0.42, 1.02, 0.25]];
        for (var ap = 0; ap < applePts.length; ap++) {
          var app = new THREE.Mesh(new THREE.SphereGeometry(0.068 * scale, 8, 8), appleMat);
          app.position.set(applePts[ap][0] * scale, applePts[ap][1] * scale, applePts[ap][2] * scale);
          g.add(app);
        }
      }
      return g;
    }

    function createCartoonRockCluster(scale) {
      var rg = new THREE.Group();
      var rMatA = smoothMat(0x7c8a96, 0.85);
      var rMatB = smoothMat(0x63717d, 0.88);
      var specs = [
        [0, 0.18, 0, 0.34, 1.2, 0.72, 1.05, 0],
        [-0.26, 0.12, 0.14, 0.22, 1.1, 0.68, 0.95, 1],
        [0.24, 0.11, -0.1, 0.18, 1.0, 0.65, 1.1, 0]
      ];
      for (var i = 0; i < specs.length; i++) {
        var sp = specs[i];
        var m = new THREE.Mesh(new THREE.DodecahedronGeometry(sp[3] * scale, 1), sp[7] === 0 ? rMatA : rMatB);
        m.scale.set(sp[4], sp[5], sp[6]);
        m.position.set(sp[0] * scale, sp[1] * scale, sp[2] * scale);
        m.castShadow = true;
        m.receiveShadow = true;
        rg.add(m);
      }
      return rg;
    }

    function createGrassGroundTexture() {
      if (typeof document === 'undefined') return null;
      var cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 512;
      var c = cv.getContext('2d');
      if (!c) return null;

      c.fillStyle = '#2d9129';
      c.fillRect(0, 0, 512, 512);

      // Rich organic meadow blotches (darker emerald & sunlit chartreuse)
      var patches = [
        [80, 90, 96, '#217521'], [340, 120, 110, '#237b23'], [210, 340, 120, '#1f6e20'],
        [430, 390, 90, '#237d23'], [150, 210, 88, '#4ba828'], [390, 250, 95, '#5bb82b'],
        [60, 410, 85, '#46a327'], [280, 60, 80, '#58b32a']
      ];
      for (var p = 0; p < patches.length; p++) {
        var pt = patches[p];
        var grad = c.createRadialGradient(pt[0], pt[1], 8, pt[0], pt[1], pt[2]);
        grad.addColorStop(0, pt[3]);
        grad.addColorStop(1, 'rgba(45, 145, 41, 0)');
        c.fillStyle = grad;
        c.beginPath();
        c.arc(pt[0], pt[1], pt[2], 0, Math.PI * 2);
        c.fill();
      }

      // Fine painted grass blades & clover detail so terrain reads tactile & textured
      var s = 42;
      function rnd() {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      }
      for (var i = 0; i < 650; i++) {
        var gx = rnd() * 512;
        var gy = rnd() * 512;
        var pick = rnd();
        c.strokeStyle = pick < 0.35 ? 'rgba(20, 82, 24, 0.42)' : (pick < 0.7 ? 'rgba(106, 198, 46, 0.38)' : 'rgba(148, 224, 62, 0.32)');
        c.lineWidth = 1.2 + rnd() * 1.4;
        c.beginPath();
        c.moveTo(gx, gy);
        c.lineTo(gx + (rnd() - 0.5) * 6, gy - 6 - rnd() * 8);
        c.stroke();
      }

      var tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(24, 24);
      return tex;
    }

    function createPondGroundTexture() {
      if (typeof document === 'undefined') return null;
      var cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 512;
      var c = cv.getContext('2d');
      if (!c) return null;

      c.fillStyle = '#267d3d';
      c.fillRect(0, 0, 512, 512);

      var patches = [
        [95, 110, 105, '#1d6833'], [360, 125, 112, '#1f6e36'], [220, 355, 118, '#1b5f2e'],
        [430, 385, 92, '#34923e'], [155, 215, 90, '#389b44'], [385, 260, 96, '#3ea342'],
        [75, 420, 86, '#2e883b'], [275, 75, 84, '#399e44']
      ];
      for (var p = 0; p < patches.length; p++) {
        var pt = patches[p];
        var grad = c.createRadialGradient(pt[0], pt[1], 8, pt[0], pt[1], pt[2]);
        grad.addColorStop(0, pt[3]);
        grad.addColorStop(1, 'rgba(38, 125, 61, 0)');
        c.fillStyle = grad;
        c.beginPath();
        c.arc(pt[0], pt[1], pt[2], 0, Math.PI * 2);
        c.fill();
      }

      var s = 91;
      function rnd() {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      }
      for (var i = 0; i < 620; i++) {
        var gx = rnd() * 512;
        var gy = rnd() * 512;
        var pick = rnd();
        c.strokeStyle = pick < 0.35 ? 'rgba(18, 66, 36, 0.44)' : (pick < 0.72 ? 'rgba(72, 168, 76, 0.36)' : 'rgba(126, 206, 98, 0.28)');
        c.lineWidth = 1.2 + rnd() * 1.4;
        c.beginPath();
        c.moveTo(gx, gy);
        c.lineTo(gx + (rnd() - 0.5) * 6, gy - 6 - rnd() * 8);
        c.stroke();
      }

      var tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(24, 24);
      return tex;
    }

    function createDragonfly(wingHex, bodyHex) {
      var g = new THREE.Group();
      var bMat = smoothMat(bodyHex || 0x06b6d4, 0.36);
      var tailMat = smoothMat(bodyHex || 0x0891b2, 0.42);
      var thorax = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), bMat);
      thorax.scale.set(0.95, 0.92, 1.3);
      g.add(thorax);

      var head = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), bMat);
      head.position.set(0, 0.008, 0.062);
      g.add(head);

      var eyeM = smoothMat(0x0f172a, 0.14);
      for (var es = -1; es <= 1; es += 2) {
        var eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), eyeM);
        eye.position.set(es * 0.025, 0.014, 0.082);
        g.add(eye);
      }

      var segs = 5;
      for (var s = 0; s < segs; s++) {
        var seg = new THREE.Mesh(new THREE.SphereGeometry(0.024 - s * 0.0022, 8, 6), s % 2 === 0 ? tailMat : bMat);
        seg.scale.set(0.85, 0.85, 1.6);
        seg.position.set(0, -0.006, -0.055 - s * 0.055);
        g.add(seg);
      }

      var wMat = new THREE.MeshStandardMaterial({
        color: wingHex || 0xe0f2fe,
        roughness: 0.18,
        metalness: 0.05,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide
      });
      var wingL = new THREE.Group();
      var wingR = new THREE.Group();
      var wingSpecs = [
        { z: 0.015, rz: 0.14, sx: 1.55 },
        { z: -0.022, rz: -0.14, sx: 1.40 }
      ];
      for (var ws = 0; ws < wingSpecs.length; ws++) {
        var w = wingSpecs[ws];
        var wl = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), wMat);
        wl.scale.set(w.sx, 0.09, 0.36);
        wl.position.set(-0.11, 0, w.z);
        wl.rotation.y = w.rz;
        wingL.add(wl);

        var wr = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), wMat);
        wr.scale.set(w.sx, 0.09, 0.36);
        wr.position.set(0.11, 0, w.z);
        wr.rotation.y = -w.rz;
        wingR.add(wr);
      }
      wingL.position.set(-0.02, 0.025, 0.005);
      wingR.position.set(0.02, 0.025, 0.005);
      g.add(wingL, wingR);

      return { root: g, wingL: wingL, wingR: wingR };
    }

    function createForestGroundTexture() {
      if (typeof document === 'undefined') return null;
      var cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 512;
      var c = cv.getContext('2d');
      if (!c) return null;

      c.fillStyle = '#1e6328';
      c.fillRect(0, 0, 512, 512);

      var patches = [
        [90, 95, 110, '#164d1f'], [350, 120, 115, '#185422'], [220, 350, 120, '#14451d'],
        [430, 390, 95, '#2b7a2c'], [155, 220, 95, '#3b872a'], [395, 260, 100, '#45942d'],
        [75, 415, 88, '#327d29'], [285, 65, 86, '#3e8c2c']
      ];
      for (var p = 0; p < patches.length; p++) {
        var pt = patches[p];
        var grad = c.createRadialGradient(pt[0], pt[1], 8, pt[0], pt[1], pt[2]);
        grad.addColorStop(0, pt[3]);
        grad.addColorStop(1, 'rgba(30, 99, 40, 0)');
        c.fillStyle = grad;
        c.beginPath();
        c.arc(pt[0], pt[1], pt[2], 0, Math.PI * 2);
        c.fill();
      }

      var s = 137;
      function rnd() {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      }
      for (var i = 0; i < 650; i++) {
        var gx = rnd() * 512;
        var gy = rnd() * 512;
        var pick = rnd();
        c.strokeStyle = pick < 0.36
          ? 'rgba(17, 58, 22, 0.44)'
          : (pick < 0.72 ? 'rgba(84, 58, 30, 0.32)' : 'rgba(128, 174, 52, 0.32)');
        c.lineWidth = 1.2 + rnd() * 1.4;
        c.beginPath();
        c.moveTo(gx, gy);
        c.lineTo(gx + (rnd() - 0.5) * 6, gy - 6 - rnd() * 8);
        c.stroke();
      }

      var tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(24, 24);
      return tex;
    }

    function createSunBeamTexture() {
      if (typeof document === 'undefined') return null;
      var cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 128;
      var c = cv.getContext('2d');
      if (!c) return null;

      var hGrad = c.createLinearGradient(0, 0, 64, 0);
      hGrad.addColorStop(0, 'rgba(255, 248, 200, 0)');
      hGrad.addColorStop(0.5, 'rgba(255, 244, 185, 0.92)');
      hGrad.addColorStop(1, 'rgba(255, 248, 200, 0)');
      c.fillStyle = hGrad;
      c.fillRect(0, 0, 64, 128);

      c.globalCompositeOperation = 'destination-in';
      var vGrad = c.createLinearGradient(0, 0, 0, 128);
      vGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      vGrad.addColorStop(0.28, 'rgba(255, 255, 255, 0.95)');
      vGrad.addColorStop(0.82, 'rgba(255, 255, 255, 0.55)');
      vGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      c.fillStyle = vGrad;
      c.fillRect(0, 0, 64, 128);

      var tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function createTallForestPine(scale, leafHex) {
      var g = new THREE.Group();
      var trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11 * scale, 0.19 * scale, 1.05 * scale, 8),
        smoothMat(0x5a3820, 0.86)
      );
      trunk.position.y = 0.52 * scale;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      g.add(trunk);

      var tierMatA = smoothMat(leafHex || 0x1b6127, 0.78);
      var tierMatB = smoothMat(0x287833, 0.76);
      var tiers = [
        [0.64, 0.74, 0.98],
        [0.52, 0.68, 1.44],
        [0.40, 0.60, 1.84],
        [0.26, 0.48, 2.18]
      ];
      for (var t = 0; t < tiers.length; t++) {
        var tr = tiers[t];
        var cone = new THREE.Mesh(
          new THREE.ConeGeometry(tr[0] * scale, tr[1] * scale, 9),
          t % 2 === 0 ? tierMatA : tierMatB
        );
        cone.position.y = tr[2] * scale;
        cone.castShadow = true;
        cone.receiveShadow = true;
        g.add(cone);
      }
      return g;
    }

    function createForestFern(scale, frondGeo, bladeMatA, bladeMatB) {
      var fg = new THREE.Group();
      var swayParts = [];
      var s = scale || 1.0;
      for (var i = 0; i < 7; i++) {
        var ang = (i / 7) * Math.PI * 2 + 0.25;
        var piv = new THREE.Group();
        piv.rotation.set(0.62 + (i % 2) * 0.16, ang, 0);
        var frond = new THREE.Mesh(frondGeo, i % 2 === 0 ? bladeMatA : bladeMatB);
        frond.scale.set(1.35 * s, 1.15 * s, 1.0 * s);
        piv.add(frond);
        // Add wide sub-leaflets at mid-frond so fern rosette reads wide & feathery from front angles
        var subL = new THREE.Mesh(frondGeo, i % 2 === 0 ? bladeMatB : bladeMatA);
        subL.scale.set(1.1 * s, 0.65 * s, 0.85 * s);
        subL.position.set(-0.04 * s, 0.12 * s, 0.04 * s);
        subL.rotation.z = 0.48;
        var subR = new THREE.Mesh(frondGeo, i % 2 === 0 ? bladeMatB : bladeMatA);
        subR.scale.set(1.1 * s, 0.65 * s, 0.85 * s);
        subR.position.set(0.04 * s, 0.12 * s, 0.04 * s);
        subR.rotation.z = -0.48;
        piv.add(subL, subR);
        fg.add(piv);
        swayParts.push(piv);
      }
      return { root: fg, fronds: swayParts };
    }

    function createOceanGroundTexture() {
      if (typeof document === 'undefined') return null;
      var cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 512;
      var c = cv.getContext('2d');
      if (!c) return null;

      c.fillStyle = '#d9b977';
      c.fillRect(0, 0, 512, 512);

      // Soft undulating sea-current sandbank shading
      var patches = [
        [100, 110, 115, '#c8a55f'], [350, 130, 118, '#cbb070'], [230, 360, 125, '#c7a25c'],
        [430, 380, 95, '#ead196'], [160, 220, 98, '#ebd49b'], [385, 250, 102, '#e6cc8e']
      ];
      for (var p = 0; p < patches.length; p++) {
        var pt = patches[p];
        var grad = c.createRadialGradient(pt[0], pt[1], 8, pt[0], pt[1], pt[2]);
        grad.addColorStop(0, pt[3]);
        grad.addColorStop(1, 'rgba(217, 185, 119, 0)');
        c.fillStyle = grad;
        c.beginPath();
        c.arc(pt[0], pt[1], pt[2], 0, Math.PI * 2);
        c.fill();
      }

      // Gentle painted ocean-floor ripple arcs & tiny shell flecks
      for (var ry = 20; ry < 512; ry += 42) {
        c.strokeStyle = 'rgba(176, 138, 76, 0.24)';
        c.lineWidth = 4.5;
        c.beginPath();
        c.moveTo(0, ry);
        c.bezierCurveTo(170, ry - 12, 340, ry + 12, 512, ry);
        c.stroke();
      }
      var s = 211;
      function rnd() {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      }
      for (var i = 0; i < 320; i++) {
        c.fillStyle = rnd() < 0.5 ? 'rgba(255, 248, 225, 0.45)' : 'rgba(155, 122, 68, 0.35)';
        c.beginPath();
        c.arc(rnd() * 512, rnd() * 512, 1.4 + rnd() * 1.8, 0, Math.PI * 2);
        c.fill();
      }

      var tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(22, 22);
      return tex;
    }

    function createOceanCoral(scale, colHex, kindOrBrain) {
      var cg = new THREE.Group();
      var s = scale || 1.0;
      var cMat = smoothMat(colHex, 0.58);
      var kind = typeof kindOrBrain === 'string' ? kindOrBrain : (kindOrBrain ? 'brain' : 'staghorn');

      if (kind === 'brain') {
        // Textured porous brain coral mound with raised labyrinth coil ridges & glowing polyp rims clearly above dome!
        var dome = new THREE.Mesh(new THREE.SphereGeometry(0.30 * s, 16, 12), cMat);
        dome.scale.set(1.16, 0.56, 1.08);
        dome.position.y = 0.08 * s;
        dome.castShadow = true;
        dome.receiveShadow = true;
        cg.add(dome);

        var grooveMat = smoothMat(0xfde047, 0.54);
        for (var rg = 0; rg < 3; rg++) {
          var ridgeLoop = new THREE.Mesh(new THREE.TorusGeometry((0.15 - rg * 0.035) * s, 0.026 * s, 7, 16), rg === 1 ? grooveMat : cMat);
          ridgeLoop.rotation.x = Math.PI * 0.5 + (rg - 1) * 0.24;
          ridgeLoop.rotation.y = rg * 0.55;
          ridgeLoop.position.set((rg - 1) * 0.05 * s, (0.19 + rg * 0.025) * s, (rg % 2 === 0 ? 0.03 : -0.03) * s);
          cg.add(ridgeLoop);
        }

        var polypMat = smoothMat(0xfef08a, 0.50);
        for (var b = 0; b < 7; b++) {
          var ba = (b / 7) * Math.PI * 2;
          var radP = (b % 2 === 0 ? 0.20 : 0.12) * s;
          var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.044 * s, 0.034 * s, 0.085 * s, 8), polypMat);
          cup.position.set(Math.cos(ba) * radP, (b % 2 === 0 ? 0.21 : 0.255) * s, Math.sin(ba) * radP);
          cup.rotation.set(Math.sin(ba) * 0.42, 0, -Math.cos(ba) * 0.42);
          cg.add(cup);
        }
      } else if (kind === 'table') {
        // Tiered scalloped table/plate coral shelves supported on a sturdy reef pedestal
        var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.16 * s, 0.36 * s, 8), smoothMat(0x52657a, 0.72));
        stem.position.y = 0.18 * s;
        stem.castShadow = true;
        cg.add(stem);

        var rimMat = smoothMat(0xfef08a, 0.50);
        var plates = [
          { y: 0.24, r: 0.34, x: -0.10, z: 0.06 },
          { y: 0.36, r: 0.44, x: 0.04, z: -0.04 },
          { y: 0.48, r: 0.28, x: 0.14, z: 0.10 }
        ];
        for (var pl = 0; pl < plates.length; pl++) {
          var pd = plates[pl];
          var disc = new THREE.Mesh(new THREE.CylinderGeometry(pd.r * s, pd.r * 0.72 * s, 0.06 * s, 14), cMat);
          disc.scale.set(1.12, 1.0, 0.92);
          disc.position.set(pd.x * s, pd.y * s, pd.z * s);
          disc.castShadow = true;
          disc.receiveShadow = true;
          var lip = new THREE.Mesh(new THREE.TorusGeometry(pd.r * 0.96 * s, 0.018 * s, 6, 16), rimMat);
          lip.rotation.x = Math.PI * 0.5;
          lip.scale.set(1.12, 0.92, 1.0);
          lip.position.set(pd.x * s, (pd.y + 0.02) * s, pd.z * s);
          cg.add(disc, lip);
        }
      } else if (kind === 'tubes') {
        // Cluster of colorful ribbed reef tube sponges with dark hollow crater tops
        var rimDotMat = smoothMat(0x0f172a, 0.75);
        var collarMat = smoothMat(0xfde68a, 0.52);
        var tubeSpecs = [
          [0, 0, 0.62, 0.11, 0, 0],
          [-0.14, 0.08, 0.46, 0.085, 0.14, -0.10],
          [0.15, 0.05, 0.52, 0.095, -0.12, 0.12],
          [0.04, -0.14, 0.42, 0.08, -0.16, -0.06],
          [-0.10, -0.12, 0.34, 0.07, 0.12, 0.12]
        ];
        for (var tb = 0; tb < tubeSpecs.length; tb++) {
          var ts = tubeSpecs[tb];
          var th = ts[2] * s;
          var tr = ts[3] * s;
          var grp = new THREE.Group();
          grp.position.set(ts[0] * s, 0, ts[1] * s);
          grp.rotation.set(ts[5], 0, ts[4]);
          var body = new THREE.Mesh(new THREE.CylinderGeometry(tr, tr * 0.72, th, 10), cMat);
          body.position.y = th * 0.5;
          body.castShadow = true;
          body.receiveShadow = true;
          var rimT = new THREE.Mesh(new THREE.TorusGeometry(tr * 0.88, tr * 0.24, 6, 12), collarMat);
          rimT.rotation.x = Math.PI * 0.5;
          rimT.position.y = th;
          var pore = new THREE.Mesh(new THREE.CircleGeometry(tr * 0.65, 10), rimDotMat);
          pore.rotation.x = -Math.PI * 0.5;
          pore.position.y = th + 0.008 * s;
          grp.add(body, rimT, pore);
          cg.add(grp);
        }
      } else if (kind === 'fan') {
        // Delicate branching gorgonian sea fan arching organically forward into currents
        var fanBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.09 * s, 0.16 * s, 7), cMat);
        fanBase.position.y = 0.08 * s;
        cg.add(fanBase);
        for (var fn = -3; fn <= 3; fn++) {
          var angF = fn * 0.28;
          var fH = (0.64 - Math.abs(fn) * 0.08) * s;
          var fanRib = new THREE.Mesh(new THREE.CapsuleGeometry(0.024 * s, fH, 4, 6), cMat);
          fanRib.position.set(Math.sin(angF) * (fH * 0.45), 0.14 * s + fH * 0.48, Math.sin(fn * 0.7) * 0.03 * s);
          fanRib.rotation.z = -angF;
          fanRib.castShadow = true;
          cg.add(fanRib);

          var crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015 * s, 0.015 * s, 0.14 * s, 5), smoothMat(0xfde68a, 0.55));
          crossBar.rotation.z = Math.PI * 0.5;
          crossBar.position.set(Math.sin(angF) * 0.22 * s, 0.34 * s, 0);
          cg.add(crossBar);
        }
      } else {
        // Multi-armed branching staghorn coral reef with vibrant bulbous anemone tips
        var tipMat = smoothMat(0xfde68a, 0.48);
        for (var br = 0; br < 6; br++) {
          var ang = (br / 6) * Math.PI * 2 + 0.25;
          var h = (0.44 + (br % 3) * 0.13) * s;
          var arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062 * s, h, 5, 8), cMat);
          var ax = Math.cos(ang) * 0.14 * s;
          var az = Math.sin(ang) * 0.14 * s;
          arm.position.set(ax, h * 0.54, az);
          arm.rotation.set(Math.sin(ang) * 0.28, 0, -Math.cos(ang) * 0.28);
          arm.castShadow = true;
          arm.receiveShadow = true;
          cg.add(arm);

          var tip = new THREE.Mesh(new THREE.SphereGeometry(0.056 * s, 8, 8), tipMat);
          tip.position.set(ax * 1.48, h * 0.98, az * 1.48);
          cg.add(tip);

          if (br % 2 === 0) {
            var fork = new THREE.Mesh(new THREE.CapsuleGeometry(0.044 * s, h * 0.52, 4, 6), cMat);
            fork.position.set(Math.cos(ang) * 0.26 * s, h * 0.68, Math.sin(ang) * 0.26 * s);
            fork.rotation.set(Math.sin(ang) * 0.58, 0, -Math.cos(ang) * 0.58);
            cg.add(fork);
          }
        }
      }
      return cg;
    }

    function createOceanStarfish(scale, colHex) {
      var sg = new THREE.Group();
      var starMat = smoothMat(colHex || 0xf97316, 0.58);
      var dotMat = smoothMat(0xfef08a, 0.52);
      var hub = new THREE.Mesh(new THREE.SphereGeometry(0.085 * scale, 10, 8), starMat);
      hub.scale.set(1.1, 0.45, 1.1);
      hub.position.y = 0.028 * scale;
      hub.castShadow = true;
      sg.add(hub);

      for (var arm = 0; arm < 5; arm++) {
        var aa = (arm / 5) * Math.PI * 2;
        var limb = new THREE.Mesh(new THREE.ConeGeometry(0.062 * scale, 0.24 * scale, 8), starMat);
        limb.scale.set(1.0, 1.0, 0.42);
        limb.rotation.set(Math.PI * 0.5, 0, -aa);
        limb.position.set(Math.sin(aa) * 0.13 * scale, 0.024 * scale, Math.cos(aa) * 0.13 * scale);
        limb.castShadow = true;
        sg.add(limb);

        var pip = new THREE.Mesh(new THREE.SphereGeometry(0.018 * scale, 6, 6), dotMat);
        pip.position.set(Math.sin(aa) * 0.11 * scale, 0.044 * scale, Math.cos(aa) * 0.11 * scale);
        sg.add(pip);
      }
      return sg;
    }

    function sampleTerrainHeight(x, z, targets) {
      if (!targets || targets.length === 0) return 0;
      downRaycaster.set(new THREE.Vector3(x, 45, z), DOWN_DIR);
      var hits = downRaycaster.intersectObjects(targets, true);
      if (hits && hits.length > 0) {
        return hits[0].point.y;
      }
      return 0;
    }

    function createButterfly(wingColorHex) {
      var g = new THREE.Group();
      var body = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.1, 4, 6), smoothMat(0x451a03, 0.7));
      body.rotation.x = Math.PI * 0.5;
      g.add(body);

      var wMat = smoothMat(wingColorHex, 0.55);
      var wingL = new THREE.Group();
      var wlTop = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), wMat);
      wlTop.scale.set(1.2, 0.14, 0.95);
      wlTop.position.set(-0.08, 0, 0.03);
      var wlBot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), wMat);
      wlBot.scale.set(1.0, 0.14, 0.85);
      wlBot.position.set(-0.06, 0, -0.05);
      wingL.add(wlTop, wlBot);

      var wingR = new THREE.Group();
      var wrTop = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), wMat);
      wrTop.scale.set(1.2, 0.14, 0.95);
      wrTop.position.set(0.08, 0, 0.03);
      var wrBot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), wMat);
      wrBot.scale.set(1.0, 0.14, 0.85);
      wrBot.position.set(0.06, 0, -0.05);
      wingR.add(wrTop, wrBot);

      g.add(wingL, wingR);
      return { root: g, wingL: wingL, wingR: wingR };
    }

    function createForestGroundTexture() {
      if (typeof document === 'undefined') return null;
      var cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 512;
      var c = cv.getContext('2d');
      if (!c) return null;

      c.fillStyle = '#1e6328';
      c.fillRect(0, 0, 512, 512);

      var patches = [
        [90, 95, 110, '#164d1f'], [350, 120, 115, '#185422'], [220, 350, 120, '#14451d'],
        [430, 390, 95, '#2b7a2c'], [155, 220, 95, '#3b872a'], [395, 260, 100, '#45942d'],
        [75, 415, 88, '#327d29'], [285, 65, 86, '#3e8c2c']
      ];
      for (var p = 0; p < patches.length; p++) {
        var pt = patches[p];
        var grad = c.createRadialGradient(pt[0], pt[1], 8, pt[0], pt[1], pt[2]);
        grad.addColorStop(0, pt[3]);
        grad.addColorStop(1, 'rgba(30, 99, 40, 0)');
        c.fillStyle = grad;
        c.beginPath();
        c.arc(pt[0], pt[1], pt[2], 0, Math.PI * 2);
        c.fill();
      }

      var s = 137;
      function rnd() {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      }
      for (var i = 0; i < 650; i++) {
        var gx = rnd() * 512;
        var gy = rnd() * 512;
        var pick = rnd();
        c.strokeStyle = pick < 0.36
          ? 'rgba(17, 58, 22, 0.44)'
          : (pick < 0.72 ? 'rgba(84, 58, 30, 0.32)' : 'rgba(128, 174, 52, 0.32)');
        c.lineWidth = 1.2 + rnd() * 1.4;
        c.beginPath();
        c.moveTo(gx, gy);
        c.lineTo(gx + (rnd() - 0.5) * 6, gy - 6 - rnd() * 8);
        c.stroke();
      }

      var tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(24, 24);
      return tex;
    }

    function createSunBeamTexture() {
      if (typeof document === 'undefined') return null;
      var cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 128;
      var c = cv.getContext('2d');
      if (!c) return null;

      var hGrad = c.createLinearGradient(0, 0, 64, 0);
      hGrad.addColorStop(0, 'rgba(255, 248, 200, 0)');
      hGrad.addColorStop(0.5, 'rgba(255, 244, 185, 0.92)');
      hGrad.addColorStop(1, 'rgba(255, 248, 200, 0)');
      c.fillStyle = hGrad;
      c.fillRect(0, 0, 64, 128);

      c.globalCompositeOperation = 'destination-in';
      var vGrad = c.createLinearGradient(0, 0, 0, 128);
      vGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      vGrad.addColorStop(0.28, 'rgba(255, 255, 255, 0.95)');
      vGrad.addColorStop(0.82, 'rgba(255, 255, 255, 0.55)');
      vGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      c.fillStyle = vGrad;
      c.fillRect(0, 0, 64, 128);

      var tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function createTallForestPine(scale, leafHex) {
      var g = new THREE.Group();
      var trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11 * scale, 0.19 * scale, 1.05 * scale, 8),
        smoothMat(0x5a3820, 0.86)
      );
      trunk.position.y = 0.52 * scale;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      g.add(trunk);

      var tierMatA = smoothMat(leafHex || 0x1b6127, 0.78);
      var tierMatB = smoothMat(0x287833, 0.76);
      var tiers = [
        [0.64, 0.74, 0.98],
        [0.52, 0.68, 1.44],
        [0.40, 0.60, 1.84],
        [0.26, 0.48, 2.18]
      ];
      for (var t = 0; t < tiers.length; t++) {
        var tr = tiers[t];
        var cone = new THREE.Mesh(
          new THREE.ConeGeometry(tr[0] * scale, tr[1] * scale, 9),
          t % 2 === 0 ? tierMatA : tierMatB
        );
        cone.position.y = tr[2] * scale;
        cone.castShadow = true;
        cone.receiveShadow = true;
        g.add(cone);
      }
      return g;
    }

    function createForestFern(scale, frondGeo, bladeMatA, bladeMatB) {
      var fg = new THREE.Group();
      var swayParts = [];
      var s = scale || 1.0;
      for (var i = 0; i < 7; i++) {
        var ang = (i / 7) * Math.PI * 2 + 0.25;
        var piv = new THREE.Group();
        piv.rotation.set(0.62 + (i % 2) * 0.16, ang, 0);
        var frond = new THREE.Mesh(frondGeo, i % 2 === 0 ? bladeMatA : bladeMatB);
        frond.scale.set(1.35 * s, 1.15 * s, 1.0 * s);
        piv.add(frond);
        // Add wide sub-leaflets at mid-frond so fern rosette reads wide & feathery from front angles
        var subL = new THREE.Mesh(frondGeo, i % 2 === 0 ? bladeMatB : bladeMatA);
        subL.scale.set(1.1 * s, 0.65 * s, 0.85 * s);
        subL.position.set(-0.04 * s, 0.12 * s, 0.04 * s);
        subL.rotation.z = 0.48;
        var subR = new THREE.Mesh(frondGeo, i % 2 === 0 ? bladeMatB : bladeMatA);
        subR.scale.set(1.1 * s, 0.65 * s, 0.85 * s);
        subR.position.set(0.04 * s, 0.12 * s, 0.04 * s);
        subR.rotation.z = -0.48;
        piv.add(subL, subR);
        fg.add(piv);
        swayParts.push(piv);
      }
      return { root: fg, fronds: swayParts };
    }

    function createOceanGroundTexture() {
      if (typeof document === 'undefined') return null;
      var cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 512;
      var c = cv.getContext('2d');
      if (!c) return null;

      c.fillStyle = '#d9b977';
      c.fillRect(0, 0, 512, 512);

      // Soft undulating sea-current sandbank shading
      var patches = [
        [100, 110, 115, '#c8a55f'], [350, 130, 118, '#cbb070'], [230, 360, 125, '#c7a25c'],
        [430, 380, 95, '#ead196'], [160, 220, 98, '#ebd49b'], [385, 250, 102, '#e6cc8e']
      ];
      for (var p = 0; p < patches.length; p++) {
        var pt = patches[p];
        var grad = c.createRadialGradient(pt[0], pt[1], 8, pt[0], pt[1], pt[2]);
        grad.addColorStop(0, pt[3]);
        grad.addColorStop(1, 'rgba(217, 185, 119, 0)');
        c.fillStyle = grad;
        c.beginPath();
        c.arc(pt[0], pt[1], pt[2], 0, Math.PI * 2);
        c.fill();
      }

      // Gentle painted ocean-floor ripple arcs & tiny shell flecks
      for (var ry = 20; ry < 512; ry += 42) {
        c.strokeStyle = 'rgba(176, 138, 76, 0.24)';
        c.lineWidth = 4.5;
        c.beginPath();
        c.moveTo(0, ry);
        c.bezierCurveTo(170, ry - 12, 340, ry + 12, 512, ry);
        c.stroke();
      }
      var s = 211;
      function rnd() {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      }
      for (var i = 0; i < 320; i++) {
        c.fillStyle = rnd() < 0.5 ? 'rgba(255, 248, 225, 0.45)' : 'rgba(155, 122, 68, 0.35)';
        c.beginPath();
        c.arc(rnd() * 512, rnd() * 512, 1.4 + rnd() * 1.8, 0, Math.PI * 2);
        c.fill();
      }

      var tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(22, 22);
      return tex;
    }

    function createOceanCoral(scale, colHex, kindOrBrain) {
      var cg = new THREE.Group();
      var s = scale || 1.0;
      var cMat = smoothMat(colHex, 0.58);
      var kind = typeof kindOrBrain === 'string' ? kindOrBrain : (kindOrBrain ? 'brain' : 'staghorn');

      if (kind === 'brain') {
        // Textured porous brain coral mound with raised labyrinth coil ridges & glowing polyp rims clearly above dome!
        var dome = new THREE.Mesh(new THREE.SphereGeometry(0.30 * s, 16, 12), cMat);
        dome.scale.set(1.16, 0.56, 1.08);
        dome.position.y = 0.08 * s;
        dome.castShadow = true;
        dome.receiveShadow = true;
        cg.add(dome);

        var grooveMat = smoothMat(0xfde047, 0.54);
        for (var rg = 0; rg < 3; rg++) {
          var ridgeLoop = new THREE.Mesh(new THREE.TorusGeometry((0.15 - rg * 0.035) * s, 0.026 * s, 7, 16), rg === 1 ? grooveMat : cMat);
          ridgeLoop.rotation.x = Math.PI * 0.5 + (rg - 1) * 0.24;
          ridgeLoop.rotation.y = rg * 0.55;
          ridgeLoop.position.set((rg - 1) * 0.05 * s, (0.19 + rg * 0.025) * s, (rg % 2 === 0 ? 0.03 : -0.03) * s);
          cg.add(ridgeLoop);
        }

        var polypMat = smoothMat(0xfef08a, 0.50);
        for (var b = 0; b < 7; b++) {
          var ba = (b / 7) * Math.PI * 2;
          var radP = (b % 2 === 0 ? 0.20 : 0.12) * s;
          var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.044 * s, 0.034 * s, 0.085 * s, 8), polypMat);
          cup.position.set(Math.cos(ba) * radP, (b % 2 === 0 ? 0.21 : 0.255) * s, Math.sin(ba) * radP);
          cup.rotation.set(Math.sin(ba) * 0.42, 0, -Math.cos(ba) * 0.42);
          cg.add(cup);
        }
      } else if (kind === 'table') {
        // Tiered scalloped table/plate coral shelves supported on a sturdy reef pedestal
        var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.16 * s, 0.36 * s, 8), smoothMat(0x52657a, 0.72));
        stem.position.y = 0.18 * s;
        stem.castShadow = true;
        cg.add(stem);

        var rimMat = smoothMat(0xfef08a, 0.50);
        var plates = [
          { y: 0.24, r: 0.34, x: -0.10, z: 0.06 },
          { y: 0.36, r: 0.44, x: 0.04, z: -0.04 },
          { y: 0.48, r: 0.28, x: 0.14, z: 0.10 }
        ];
        for (var pl = 0; pl < plates.length; pl++) {
          var pd = plates[pl];
          var disc = new THREE.Mesh(new THREE.CylinderGeometry(pd.r * s, pd.r * 0.72 * s, 0.06 * s, 14), cMat);
          disc.scale.set(1.12, 1.0, 0.92);
          disc.position.set(pd.x * s, pd.y * s, pd.z * s);
          disc.castShadow = true;
          disc.receiveShadow = true;
          var lip = new THREE.Mesh(new THREE.TorusGeometry(pd.r * 0.96 * s, 0.018 * s, 6, 16), rimMat);
          lip.rotation.x = Math.PI * 0.5;
          lip.scale.set(1.12, 0.92, 1.0);
          lip.position.set(pd.x * s, (pd.y + 0.02) * s, pd.z * s);
          cg.add(disc, lip);
        }
      } else if (kind === 'tubes') {
        // Cluster of colorful ribbed reef tube sponges with dark hollow crater tops
        var rimDotMat = smoothMat(0x0f172a, 0.75);
        var collarMat = smoothMat(0xfde68a, 0.52);
        var tubeSpecs = [
          [0, 0, 0.62, 0.11, 0, 0],
          [-0.14, 0.08, 0.46, 0.085, 0.14, -0.10],
          [0.15, 0.05, 0.52, 0.095, -0.12, 0.12],
          [0.04, -0.14, 0.42, 0.08, -0.16, -0.06],
          [-0.10, -0.12, 0.34, 0.07, 0.12, 0.12]
        ];
        for (var tb = 0; tb < tubeSpecs.length; tb++) {
          var ts = tubeSpecs[tb];
          var th = ts[2] * s;
          var tr = ts[3] * s;
          var grp = new THREE.Group();
          grp.position.set(ts[0] * s, 0, ts[1] * s);
          grp.rotation.set(ts[5], 0, ts[4]);
          var body = new THREE.Mesh(new THREE.CylinderGeometry(tr, tr * 0.72, th, 10), cMat);
          body.position.y = th * 0.5;
          body.castShadow = true;
          body.receiveShadow = true;
          var rimT = new THREE.Mesh(new THREE.TorusGeometry(tr * 0.88, tr * 0.24, 6, 12), collarMat);
          rimT.rotation.x = Math.PI * 0.5;
          rimT.position.y = th;
          var pore = new THREE.Mesh(new THREE.CircleGeometry(tr * 0.65, 10), rimDotMat);
          pore.rotation.x = -Math.PI * 0.5;
          pore.position.y = th + 0.008 * s;
          grp.add(body, rimT, pore);
          cg.add(grp);
        }
      } else if (kind === 'fan') {
        // Delicate branching gorgonian sea fan arching organically forward into currents
        var fanBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.09 * s, 0.16 * s, 7), cMat);
        fanBase.position.y = 0.08 * s;
        cg.add(fanBase);
        for (var fn = -3; fn <= 3; fn++) {
          var angF = fn * 0.28;
          var fH = (0.64 - Math.abs(fn) * 0.08) * s;
          var fanRib = new THREE.Mesh(new THREE.CapsuleGeometry(0.024 * s, fH, 4, 6), cMat);
          fanRib.position.set(Math.sin(angF) * (fH * 0.45), 0.14 * s + fH * 0.48, Math.sin(fn * 0.7) * 0.03 * s);
          fanRib.rotation.z = -angF;
          fanRib.castShadow = true;
          cg.add(fanRib);

          var crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015 * s, 0.015 * s, 0.14 * s, 5), smoothMat(0xfde68a, 0.55));
          crossBar.rotation.z = Math.PI * 0.5;
          crossBar.position.set(Math.sin(angF) * 0.22 * s, 0.34 * s, 0);
          cg.add(crossBar);
        }
      } else {
        // Multi-armed branching staghorn coral reef with vibrant bulbous anemone tips
        var tipMat = smoothMat(0xfde68a, 0.48);
        for (var br = 0; br < 6; br++) {
          var ang = (br / 6) * Math.PI * 2 + 0.25;
          var h = (0.44 + (br % 3) * 0.13) * s;
          var arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062 * s, h, 5, 8), cMat);
          var ax = Math.cos(ang) * 0.14 * s;
          var az = Math.sin(ang) * 0.14 * s;
          arm.position.set(ax, h * 0.54, az);
          arm.rotation.set(Math.sin(ang) * 0.28, 0, -Math.cos(ang) * 0.28);
          arm.castShadow = true;
          arm.receiveShadow = true;
          cg.add(arm);

          var tip = new THREE.Mesh(new THREE.SphereGeometry(0.056 * s, 8, 8), tipMat);
          tip.position.set(ax * 1.48, h * 0.98, az * 1.48);
          cg.add(tip);

          if (br % 2 === 0) {
            var fork = new THREE.Mesh(new THREE.CapsuleGeometry(0.044 * s, h * 0.52, 4, 6), cMat);
            fork.position.set(Math.cos(ang) * 0.26 * s, h * 0.68, Math.sin(ang) * 0.26 * s);
            fork.rotation.set(Math.sin(ang) * 0.58, 0, -Math.cos(ang) * 0.58);
            cg.add(fork);
          }
        }
      }
      return cg;
    }

    function createOceanStarfish(scale, colHex) {
      var sg = new THREE.Group();
      var starMat = smoothMat(colHex || 0xf97316, 0.58);
      var dotMat = smoothMat(0xfef08a, 0.52);
      var hub = new THREE.Mesh(new THREE.SphereGeometry(0.085 * scale, 10, 8), starMat);
      hub.scale.set(1.1, 0.45, 1.1);
      hub.position.y = 0.028 * scale;
      hub.castShadow = true;
      sg.add(hub);

      for (var arm = 0; arm < 5; arm++) {
        var aa = (arm / 5) * Math.PI * 2;
        var limb = new THREE.Mesh(new THREE.ConeGeometry(0.062 * scale, 0.24 * scale, 8), starMat);
        limb.scale.set(1.0, 1.0, 0.42);
        limb.rotation.set(Math.PI * 0.5, 0, -aa);
        limb.position.set(Math.sin(aa) * 0.13 * scale, 0.024 * scale, Math.cos(aa) * 0.13 * scale);
        limb.castShadow = true;
        sg.add(limb);

        var pip = new THREE.Mesh(new THREE.SphereGeometry(0.018 * scale, 6, 6), dotMat);
        pip.position.set(Math.sin(aa) * 0.11 * scale, 0.044 * scale, Math.cos(aa) * 0.11 * scale);
        sg.add(pip);
      }
      return sg;
    }

    function createDeciduousTree(scale, leafHex) {
      var g = new THREE.Group();
      var trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1 * scale, 0.16 * scale, 0.72 * scale, 7),
        matteMat(0x633e22)
      );
      trunk.position.y = 0.36 * scale;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      g.add(trunk);

      var crownMat = matteMat(leafHex);
      var c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.44 * scale, 0), crownMat);
      c1.position.y = 0.9 * scale;
      c1.castShadow = true;
      var c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 * scale, 0), crownMat);
      c2.position.set(0.2 * scale, 0.74 * scale, 0.1 * scale);
      c2.castShadow = true;
      g.add(c1, c2);
      return g;
    }

    function createPineTree(scale, leafHex) {
      var g = new THREE.Group();
      var trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08 * scale, 0.13 * scale, 0.55 * scale, 7),
        matteMat(0x52341d)
      );
      trunk.position.y = 0.27 * scale;
      trunk.castShadow = true;
      g.add(trunk);

      var tierMat = matteMat(leafHex);
      var tiers = [
        [0.44, 0.55, 0.62],
        [0.34, 0.48, 0.96],
        [0.24, 0.4, 1.24]
      ];
      for (var i = 0; i < tiers.length; i++) {
        var cone = new THREE.Mesh(
          new THREE.ConeGeometry(tiers[i][0] * scale, tiers[i][1] * scale, 7),
          tierMat
        );
        cone.position.y = tiers[i][2] * scale;
        cone.castShadow = true;
        cone.receiveShadow = true;
        g.add(cone);
      }
      return g;
    }

    function clearGroupChildren(grp) {
      if (!grp) return;
      while (grp.children.length > 0) {
        grp.remove(grp.children[0]);
      }
    }

    function createSceneBladeGeometry(height, width, curve) {
      var segs = 5;
      var h = height || 0.42;
      var w = width || 0.052;
      var cv = curve || 0.14;
      var positions = [];
      var indices = [];

      for (var i = 0; i <= segs; i++) {
        var t = i / segs;
        var y = t * h;
        var z = t * t * cv;
        var hw = (1 - t * 0.88) * (w * 0.5);
        positions.push(-hw, y, z, hw, y, z);
        if (i < segs) {
          var r0 = i * 2;
          var r1 = r0 + 2;
          indices.push(r0, r0 + 1, r1, r0 + 1, r1 + 1, r1);
        }
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    function createGrasslandHill(rx, ry, rz, colorHex) {
      var g = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
        smoothMat(colorHex, 0.88)
      );
      g.scale.set(rx, ry, rz);
      g.receiveShadow = true;
      return g;
    }

    function createGroundPatch(rx, rz, rotY, colorHex, yOffset) {
      var patch = new THREE.Mesh(
        new THREE.CircleGeometry(1.0, 18),
        smoothMat(colorHex, 0.9)
      );
      patch.rotation.x = -Math.PI * 0.5;
      patch.rotation.z = rotY || 0;
      patch.scale.set(rx, rz, 1);
      patch.position.y = yOffset || 0.008;
      patch.receiveShadow = true;
      return patch;
    }

    function createDistantMountain(width, height, depth, colorHex) {
      var group = new THREE.Group();
      var pts = [];
      var cols = [];
      var colBase = new THREE.Color(colorHex || 0x4b5c78);
      var colSnow = new THREE.Color(0xf1f7ff);
      var rSegs = 6;
      for (var s = 0; s < rSegs; s++) {
        var a0 = (s / rSegs) * Math.PI * 2;
        var a1 = ((s + 1) / rSegs) * Math.PI * 2;
        var r0 = width * (0.85 + 0.18 * Math.sin(s * 2.1));
        var r1 = width * (0.85 + 0.18 * Math.sin((s + 1) * 2.1));
        var p0 = [Math.cos(a0) * r0, 0, Math.sin(a0) * r0 * (depth / Math.max(1, width))];
        var p1 = [Math.cos(a1) * r1, 0, Math.sin(a1) * r1 * (depth / Math.max(1, width))];
        var pTop = [Math.sin(width) * 0.08, height, Math.cos(depth) * 0.08];
        pts.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], pTop[0], pTop[1], pTop[2]);
        cols.push(colBase.r, colBase.g, colBase.b, colBase.r, colBase.g, colBase.b, colSnow.r, colSnow.g, colSnow.b);
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      geo.computeVertexNormals();
      var mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.90,
        metalness: 0,
        flatShading: true
      });
      group.add(new THREE.Mesh(geo, mat));
      return group;
    }

    // =========================================================================
    // Rebuilt Grassland World Builders (Terrain, Mountains, Waterfall, Trees)
    // =========================================================================

    function hash2D(ix, iz) {
      var n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
      return n - Math.floor(n);
    }

    function valueNoise2D(x, z) {
      var ix = Math.floor(x);
      var iz = Math.floor(z);
      var fx = x - ix;
      var fz = z - iz;
      var ux = fx * fx * (3 - 2 * fx);
      var uz = fz * fz * (3 - 2 * fz);
      var a = hash2D(ix, iz);
      var b = hash2D(ix + 1, iz);
      var c = hash2D(ix, iz + 1);
      var d = hash2D(ix + 1, iz + 1);
      return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
    }

    function fbm2D(x, z) {
      var v = 0;
      var amp = 0.5;
      var freq = 1.0;
      for (var i = 0; i < 3; i++) {
        v += valueNoise2D(x * freq, z * freq) * amp;
        freq *= 2.04;
        amp *= 0.48;
      }
      return v;
    }

    function distToPolyline2D(px, pz, pts) {
      var bestDistSq = 1e9;
      var bestT = 0;
      var bestX = px;
      var bestZ = pz;
      var nSeg = pts.length - 1;
      for (var i = 0; i < nSeg; i++) {
        var ax = pts[i][0], az = pts[i][1];
        var bx = pts[i + 1][0], bz = pts[i + 1][1];
        var dx = bx - ax, dz = bz - az;
        var lenSq = dx * dx + dz * dz;
        var t = lenSq > 1e-6 ? clamp(((px - ax) * dx + (pz - az) * dz) / lenSq, 0, 1) : 0;
        var cx = ax + dx * t, cz = az + dz * t;
        var d2 = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestT = (i + t) / nSeg;
          bestX = cx;
          bestZ = cz;
        }
      }
      return { dist: Math.sqrt(bestDistSq), t: bestT, x: bestX, z: bestZ };
    }

    // Stream centerline from waterfall plunge pool (-2.35, -5.15) smoothly into pond (-2.55, -1.55)
    var GRASS_STREAM_CTRL = [
      [-2.35, -5.15],
      [-2.05, -4.25],
      [-2.62, -3.35],
      [-2.85, -2.45],
      [-2.55, -1.65]
    ];
    // Curved meadow dirt footpath weaving visibly across foreground clear of all 8 platforms
    var GRASS_PATH_CTRL = [
      [-5.90, 2.75],
      [-3.15, 1.55],
      [-1.30, 1.04],
      [0.35, 1.50],
      [2.25, 2.28],
      [5.40, 3.25]
    ];

    function sampleCatmull2D(ctrl, stepsPerSeg) {
      var out = [];
      for (var i = 0; i < ctrl.length - 1; i++) {
        var p0 = ctrl[Math.max(0, i - 1)];
        var p1 = ctrl[i];
        var p2 = ctrl[i + 1];
        var p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
        var steps = (i === ctrl.length - 2) ? stepsPerSeg + 1 : stepsPerSeg;
        for (var s = 0; s < steps; s++) {
          var t = s / stepsPerSeg;
          var t2 = t * t;
          var t3 = t2 * t;
          var x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
          var z = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
          out.push([x, z]);
        }
      }
      return out;
    }

    var GRASS_STREAM_SAMPLES = sampleCatmull2D(GRASS_STREAM_CTRL, 8);
    var GRASS_PATH_SAMPLES = sampleCatmull2D(GRASS_PATH_CTRL, 8);

    // Protect all 8 playable pedestals (desktop + portrait) so turf directly beneath them stays flat & crisp
    var GRASS_PAD_ZONES = [
      [-3.35, 0.45], [-1.12, -0.45], [1.12, -0.45], [3.35, 0.45],
      [-1.12, 2.25], [1.18, 0.85], [-0.62, -0.95], [0.45, -2.72]
    ];

    function grasslandPadProtection(x, z) {
      var p = 0;
      for (var i = 0; i < GRASS_PAD_ZONES.length; i++) {
        var dx = x - GRASS_PAD_ZONES[i][0];
        var dz = z - GRASS_PAD_ZONES[i][1];
        var d = Math.sqrt(dx * dx + dz * dz);
        var w = 1.0 - smoothstepJS(0.68, 1.48, d);
        if (w > p) p = w;
      }
      return p;
    }

    function smoothstepJS(e0, e1, x) {
      var t = clamp((x - e0) / (e1 - e0), 0, 1);
      return t * t * (3 - 2 * t);
    }

    function grasslandPondNormDist(x, z) {
      var dx = x - (-2.55);
      var dz = z - (-1.55);
      var ang = Math.atan2(dz, dx);
      var lobe = 1.0 + 0.14 * Math.cos(ang * 2.0 + 0.65) + 0.08 * Math.sin(ang * 3.0);
      var rx = 1.46 * lobe;
      var rz = 1.00 * lobe;
      return Math.sqrt((dx * dx) / (rx * rx) + (dz * dz) / (rz * rz));
    }

    function grasslandWaterSurfaceY(streamT) {
      return lerp(0.06, -0.055, smoothstepJS(0.0, 0.80, streamT || 1.0));
    }

    function grasslandHeightAt(x, z) {
      var padProt = grasslandPadProtection(x, z);
      var distCenter = Math.sqrt(x * x + z * z);

      // Gentle rolling meadow swells & scenic framing hillocks; taper horizon terrain back down
      // before z < -16 so multi-layered jagged mountain ranges rise boldly in full view!
      var roll = (fbm2D(x * 0.14 + 7.4, z * 0.14 - 3.1) - 0.48) * 0.88
               + Math.sin(x * 0.25 + 0.5) * Math.cos(z * 0.22 - 0.3) * 0.18;
      roll *= (1.0 - padProt * 0.94);

      var backTaper = 1.0 - smoothstepJS(13.0, 21.0, -z);
      var perimeterMask = smoothstepJS(4.6, 13.5, distCenter) * (1.0 - smoothstepJS(55.0, 110.0, distCenter));
      var midRidge = Math.exp(-Math.pow((-z - 11.2) / 5.2, 2.0)) * (1.25 + 0.85 * fbm2D(x * 0.08, 3.1));
      var bigHills = (fbm2D(x * 0.058 + 12.1, z * 0.058 + 5.7) * 1.45 * perimeterMask + midRidge) * (0.28 + 0.72 * backTaper);
      var knollR = Math.exp(-((x - 7.6) * (x - 7.6) / 14.0 + (z + 5.4) * (z + 5.4) / 12.0)) * 1.45;
      var knollL = Math.exp(-((x + 7.8) * (x + 7.8) / 14.0 + (z + 4.8) * (z + 4.8) / 12.0)) * 1.55;

      // Elevated backdrop knoll behind waterfall cliff (-2.35, -7.45) keeping rock cliff front exposed
      var cliffMound = Math.exp(-((x + 2.35) * (x + 2.35) / 5.4 + (z + 7.55) * (z + 7.55) / 2.4)) * 1.75;

      var y = roll * (0.35 + 0.65 * backTaper) + bigHills + knollR + knollL + cliffMound;

      // Recessed S-curve stream channel (deepened smoothly below flowing stream ribbon)
      var sInfo = distToPolyline2D(x, z, GRASS_STREAM_SAMPLES);
      var streamHalfW = 0.56 + 0.24 * sInfo.t;
      var streamCarve = 1.0 - smoothstepJS(streamHalfW * 0.52, streamHalfW + 0.36, sInfo.dist);
      var targetBedStream = grasslandWaterSurfaceY(sInfo.t) - 0.38;
      y = lerp(y, Math.min(y, targetBedStream), streamCarve);

      // Sculpted Pond basin at (-2.55, -1.55)
      var pd = grasslandPondNormDist(x, z);
      var pondCarve = 1.0 - smoothstepJS(0.55, 1.38, pd);
      var pondDepth = -0.44 * (1.0 - smoothstepJS(0.0, 1.02, pd));
      y = lerp(y, Math.min(y, pondDepth + 0.04), pondCarve);

      // Sunken winding dirt footpath clearly pressed into meadow turf
      var pInfo = distToPolyline2D(x, z, GRASS_PATH_SAMPLES);
      var pathIndent = 1.0 - smoothstepJS(0.24, 0.72, pInfo.dist);
      y -= pathIndent * 0.042 * (1.0 - Math.max(streamCarve, pondCarve));

      if (padProt > 0.72) {
        y = lerp(y, 0.015, smoothstepJS(0.72, 0.98, padProt));
      }
      return y;
    }

    function createNeutralDetailTexture() {
      if (typeof document === 'undefined') return null;
      var cv = document.createElement('canvas');
      cv.width = 256;
      cv.height = 256;
      var c = cv.getContext('2d');
      if (!c) return null;
      c.fillStyle = '#f2f3ed';
      c.fillRect(0, 0, 256, 256);
      var s = 409;
      function rnd() {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      }
      for (var i = 0; i < 650; i++) {
        var x = rnd() * 256;
        var y = rnd() * 256;
        c.fillStyle = rnd() < 0.5 ? 'rgba(218, 224, 210, 0.52)' : 'rgba(255, 255, 248, 0.55)';
        c.beginPath();
        c.arc(x, y, 1.5 + rnd() * 3.8, 0, Math.PI * 2);
        c.fill();
      }
      for (var j = 0; j < 260; j++) {
        var sx = rnd() * 256;
        var sy = rnd() * 256;
        c.strokeStyle = 'rgba(205, 212, 198, 0.42)';
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(sx + (rnd() - 0.5) * 4, sy - 4 - rnd() * 5);
        c.stroke();
      }
      var tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      return tex;
    }

    function createGrasslandTerrainMesh() {
      var segs = 136;
      var geo = new THREE.PlaneGeometry(2, 2, segs, segs);
      geo.rotateX(-Math.PI * 0.5);
      var pos = geo.attributes.position;
      var count = pos.count;
      var uvs = geo.attributes.uv;

      // Power-warped X/Z coordinates: fine ~0.18m mesh resolution inside center meadow [-14..14],
      // expanding smoothly out to +-135 at horizon edges in one unified BufferGeometry!
      for (var i = 0; i < count; i++) {
        var nx = pos.getX(i); // [-1, 1]
        var nz = pos.getZ(i); // [-1, 1]
        var sx = nx < 0 ? -1 : 1;
        var sz = nz < 0 ? -1 : 1;
        var ax = Math.abs(nx);
        var az = Math.abs(nz);
        var wx = sx * (ax * 13.5 + Math.pow(ax, 3.0) * 121.5);
        var wz = sz * (az * 13.5 + Math.pow(az, 3.0) * 121.5);
        var wy = grasslandHeightAt(wx, wz);
        pos.setXYZ(i, wx, wy, wz);
        uvs.setXY(i, wx * 0.16, wz * 0.16);
      }
      geo.computeVertexNormals();

      var norm = geo.attributes.normal;
      var colors = new Float32Array(count * 3);
      var cLush = new THREE.Color(0x349131).convertSRGBToLinear();
      var cDeep = new THREE.Color(0x206824).convertSRGBToLinear();
      var cSunlit = new THREE.Color(0x52a830).convertSRGBToLinear();
      var cSoil = new THREE.Color(0x734922).convertSRGBToLinear();
      var cPath = new THREE.Color(0x9b6b3a).convertSRGBToLinear();
      var cPathEdge = new THREE.Color(0x6e4823).convertSRGBToLinear();
      var cBed = new THREE.Color(0x423d28).convertSRGBToLinear();
      var cSandBank = new THREE.Color(0x8d6f3d).convertSRGBToLinear();
      var cFarHaze = new THREE.Color(0x2b7530).convertSRGBToLinear();
      var tmpC = new THREE.Color();

      for (var c = 0; c < count; c++) {
        var vx = pos.getX(c);
        var vy = pos.getY(c);
        var vz = pos.getZ(c);
        var vny = norm.getY(c);
        var patchNoise = fbm2D(vx * 0.24 + 3.1, vz * 0.24 - 8.2);
        var hillTint = fbm2D(vx * 0.09 - 1.9, vz * 0.09 + 4.4);

        // Rich mottled meadow palette with clear warm sunlit hillocks and cool deeper hollows
        tmpC.copy(cDeep).lerp(cLush, smoothstepJS(0.24, 0.56, patchNoise));
        tmpC.lerp(cSunlit, smoothstepJS(0.50, 0.82, hillTint + Math.max(0, vy * 0.14)) * 0.78);

        // Expose earthy warm soil along steeper hillsides & rocky cliff aprons
        var slope = 1.0 - clamp(vny, 0, 1);
        var soilMix = smoothstepJS(0.09, 0.28, slope);
        tmpC.lerp(cSoil, soilMix * 0.90);

        // Prominent curved golden-tan storybook dirt footpath cleanly bordered with soft soil
        var pInfo = distToPolyline2D(vx, vz, GRASS_PATH_SAMPLES);
        var pathEdgeMix = 1.0 - smoothstepJS(0.32, 0.74, pInfo.dist);
        var pathCoreMix = 1.0 - smoothstepJS(0.18, 0.44, pInfo.dist);
        var pathGrain = 0.88 + 0.24 * fbm2D(vx * 1.5, vz * 1.5);
        tmpC.lerp(cPathEdge, pathEdgeMix * 0.90);
        tmpC.lerp(cPath, pathCoreMix * clamp(pathGrain, 0.76, 1.0));

        // Wet sandy shore & earthy submerged bed inside pond & stream channel (wins over path!)
        var sInfo = distToPolyline2D(vx, vz, GRASS_STREAM_SAMPLES);
        var pd = grasslandPondNormDist(vx, vz);
        var nearWater = Math.max(
          1.0 - smoothstepJS(0.42, 0.84, sInfo.dist),
          1.0 - smoothstepJS(0.80, 1.28, pd)
        );
        var submerged = Math.max(
          1.0 - smoothstepJS(0.32, 0.62, sInfo.dist),
          1.0 - smoothstepJS(0.60, 1.04, pd)
        );
        tmpC.lerp(cSandBank, nearWater * 0.78);
        tmpC.lerp(cBed, submerged * 0.92);

        // Minimal atmospheric blend near outer horizon so far slopes keep lush green color
        var distC = Math.sqrt(vx * vx + vz * vz);
        var farFade = smoothstepJS(30.0, 95.0, distC);
        tmpC.lerp(cFarHaze, farFade * 0.24);

        colors[c * 3] = tmpC.r;
        colors[c * 3 + 1] = tmpC.g;
        colors[c * 3 + 2] = tmpC.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      var tex = createNeutralDetailTexture();
      var mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: tex || null,
        roughness: 0.88,
        metalness: 0
      });
      var mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      mesh.position.y = -0.004;
      return mesh;
    }

    function createMountainRangeLayerMesh(cfg) {
      var xCols = 76;
      var zRows = 6;
      var xMin = -cfg.halfSpan;
      var xMax = cfg.halfSpan;
      var posGrid = [];

      for (var ix = 0; ix <= xCols; ix++) {
        var u = ix / xCols;
        var xBase = lerp(xMin, xMax, u);
        // Sharp multi-harmonic jagged alpine peaks & serrated ridgelines
        var tri1 = 1.0 - Math.abs(((u * cfg.peakFreq + cfg.phase) % 1.0) * 2.0 - 1.0);
        var tri2 = 1.0 - Math.abs(((u * (cfg.peakFreq * 2.15) + cfg.phase * 1.45) % 1.0) * 2.0 - 1.0);
        var tri3 = 1.0 - Math.abs(((u * (cfg.peakFreq * 3.85) + cfg.phase * 2.7) % 1.0) * 2.0 - 1.0);
        var spurN = fbm2D(u * 14.5 + cfg.phase * 3.1, cfg.phase * 5.7);
        var ridgeH = cfg.baseH
                   + Math.pow(tri1, 1.35) * cfg.ampMain
                   + Math.pow(tri2, 1.2) * cfg.ampSub
                   + tri3 * (cfg.ampSub * 0.42)
                   + (spurN - 0.5) * cfg.ampJitter;

        // Open deep sky saddle projected along true sun view rays on desktop & portrait so sun shines in pure azure sky
        var rayProgress = (-cfg.zCenter + 9.5) / 43.0;
        var sunDeskX = lerp(-15.8, -22.5, clamp((rayProgress - 0.8) * 1.1, 0, 1));
        var sunPortX = lerp(-5.4, -8.8, clamp((rayProgress - 0.8) * 1.1, 0, 1));
        var saddleDesktop = Math.exp(-Math.pow((xBase - sunDeskX) / 12.2, 2.0)) * cfg.sunSaddleDip;
        var saddlePortrait = Math.exp(-Math.pow((xBase - sunPortX) / 7.4, 2.0)) * (cfg.sunSaddleDip * 0.96);
        var saddleDip = Math.max(saddleDesktop, saddlePortrait);
        ridgeH = Math.max(cfg.minH, ridgeH * (1.0 - saddleDip));

        var zigX = (spurN - 0.5) * 1.65;
        var zigZ = (fbm2D(u * 9.2, cfg.phase + 2.4) - 0.5) * cfg.depth * 0.52;
        var rowPts = [
          [xBase, -1.6, cfg.zCenter - cfg.depth * 1.05],
          [xBase + zigX * 0.5, ridgeH * 0.58, cfg.zCenter - cfg.depth * 0.42 + zigZ * 0.4],
          [xBase + zigX, ridgeH, cfg.zCenter + zigZ],
          [xBase + zigX * 0.4, ridgeH * (0.46 + 0.22 * tri2), cfg.zCenter + cfg.depth * 0.36 + zigZ * 0.55],
          [xBase - zigX * 0.2, ridgeH * (0.16 + 0.10 * tri3), cfg.zCenter + cfg.depth * 0.72],
          [xBase, -1.2, cfg.zCenter + cfg.depth * 1.12]
        ];
        posGrid.push(rowPts);
      }

      var rawPositions = [];
      for (var cx = 0; cx < xCols; cx++) {
        for (var rz = 0; rz < zRows - 1; rz++) {
          var p00 = posGrid[cx][rz];
          var p10 = posGrid[cx + 1][rz];
          var p01 = posGrid[cx][rz + 1];
          var p11 = posGrid[cx + 1][rz + 1];
          if ((cx + rz) % 2 === 0) {
            rawPositions.push(
              p00[0], p00[1], p00[2], p01[0], p01[1], p01[2], p11[0], p11[1], p11[2],
              p00[0], p00[1], p00[2], p11[0], p11[1], p11[2], p10[0], p10[1], p10[2]
            );
          } else {
            rawPositions.push(
              p00[0], p00[1], p00[2], p01[0], p01[1], p01[2], p10[0], p10[1], p10[2],
              p10[0], p10[1], p10[2], p01[0], p01[1], p01[2], p11[0], p11[1], p11[2]
            );
          }
        }
      }

      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(rawPositions, 3));
      geo.computeVertexNormals();

      var posAttr = geo.attributes.position;
      var normAttr = geo.attributes.normal;
      var triCount = posAttr.count / 3;
      var colors = new Float32Array(posAttr.count * 3);
      var cRockLight = new THREE.Color(cfg.rockLight).convertSRGBToLinear();
      var cRockMid = new THREE.Color(cfg.rockMid).convertSRGBToLinear();
      var cRockDark = new THREE.Color(cfg.rockDark).convertSRGBToLinear();
      var cFoothill = new THREE.Color(cfg.foothill).convertSRGBToLinear();
      var cSnow = new THREE.Color(cfg.snowColor).convertSRGBToLinear();
      var cSnowShade = new THREE.Color(0x7ea1cc).convertSRGBToLinear();
      var cHaze = new THREE.Color(0x3b7bbf).convertSRGBToLinear();
      var triColor = new THREE.Color();

      for (var t = 0; t < triCount; t++) {
        var i0 = t * 3;
        var avgX = (posAttr.getX(i0) + posAttr.getX(i0 + 1) + posAttr.getX(i0 + 2)) / 3;
        var avgY = (posAttr.getY(i0) + posAttr.getY(i0 + 1) + posAttr.getY(i0 + 2)) / 3;
        var ny = normAttr.getY(i0);
        var nx = normAttr.getX(i0);
        var faceVar = hash2D(Math.floor(avgX * 2.3 + t * 0.17), Math.floor(avgY * 3.9));
        var rockBand = fbm2D(avgX * 0.20, avgY * 0.36 + cfg.phase * 4.0);

        // Varied slate, warm taupe granite & shadowed cliff facets
        triColor.copy(cRockMid).lerp(cRockLight, smoothstepJS(0.32, 0.78, rockBand + nx * 0.30));
        triColor.lerp(cRockDark, smoothstepJS(0.50, 0.90, faceVar * 0.72 - nx * 0.38));

        // Verdant green lower foothills blending into horizon terrain
        var greenMask = 1.0 - smoothstepJS(cfg.baseH * 0.25, cfg.baseH * 0.75 + 1.0, avgY);
        triColor.lerp(cFoothill, greenMask * cfg.foothillStrength);

        // Uneven jagged snow caps on upper peaks while dark rocky ribs poke cleanly through
        if (cfg.snowFraction > 0) {
          var snowThreshold = cfg.peakCapStart + (fbm2D(avgX * 0.32 + cfg.phase * 6.0, 2.3) - 0.5) * 2.6 - ny * 1.1;
          var isSnowy = avgY > snowThreshold && ny > 0.42;
          if (isSnowy) {
            triColor.copy(nx < -0.08 ? cSnow : cSnowShade);
          }
        }

        // Subtle aerial perspective haze so distant mountains keep clear alpine colors
        var mistLift = cfg.haze + (1.0 - smoothstepJS(0, cfg.baseH + 4.5, avgY)) * cfg.haze * 0.12;
        triColor.lerp(cHaze, clamp(mistLift, 0, 0.42));

        for (var k = 0; k < 3; k++) {
          var cIdx = (i0 + k) * 3;
          colors[cIdx] = triColor.r;
          colors[cIdx + 1] = triColor.g;
          colors[cIdx + 2] = triColor.b;
        }
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      var mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: cfg.roughness,
        metalness: 0,
        flatShading: true
      });
      var mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      return mesh;
    }

    function buildGrasslandMountainRanges() {
      var layers = [
        {
          // Near wooded foothills & rugged dark slate crags rising clearly behind meadow valley
          halfSpan: 64, depth: 8.5, zCenter: -20.0, phase: 0.4,
          peakFreq: 6.5, baseH: 2.1, minH: 0.9, ampMain: 3.6, ampSub: 1.35, ampJitter: 1.5,
          sunSaddleDip: 0.70,
          rockLight: 0x556478, rockMid: 0x3b4c63, rockDark: 0x263447,
          foothill: 0x236a27, foothillStrength: 0.94,
          snowFraction: 0, peakCapStart: 99, snowColor: 0xc6dcf2,
          haze: 0.02, roughness: 0.90
        },
        {
          // Mid alpine jagged mountain peaks with bold slate ridges & uneven ice-tinted snow caps
          halfSpan: 78, depth: 11.5, zCenter: -34.0, phase: 1.8,
          peakFreq: 6.2, baseH: 3.4, minH: 1.5, ampMain: 7.4, ampSub: 2.3, ampJitter: 2.4,
          sunSaddleDip: 0.76,
          rockLight: 0x5c6b85, rockMid: 0x3c5278, rockDark: 0x253859,
          foothill: 0x22633c, foothillStrength: 0.74,
          snowFraction: 1, peakCapStart: 6.8, snowColor: 0xc8ddf2,
          haze: 0.10, roughness: 0.92
        },
        {
          // Far atmospheric alpine range keeping crisp indigo-blue depth & non-blown snow caps
          halfSpan: 96, depth: 14.0, zCenter: -53.5, phase: 3.1,
          peakFreq: 7.2, baseH: 4.8, minH: 2.2, ampMain: 10.8, ampSub: 2.8, ampJitter: 2.8,
          sunSaddleDip: 0.78,
          rockLight: 0x4f74a8, rockMid: 0x32588f, rockDark: 0x214070,
          foothill: 0x29695a, foothillStrength: 0.55,
          snowFraction: 1, peakCapStart: 9.6, snowColor: 0xb8d2ed,
          haze: 0.22, roughness: 0.95
        }
      ];
      for (var i = 0; i < layers.length; i++) {
        biomePropsGroup.add(createMountainRangeLayerMesh(layers[i]));
      }
    }

    // Lush sculpted storybook trees & bushes (multiple silhouettes & shades with leaf clusters!)
    function createStylizedLeafClusterTree(scale, variant) {
      var g = new THREE.Group();
      var s = scale || 1.0;
      var palettes = [
        [0x1e782e, 0x34a235, 0x5ec63a], // Vibrant meadow emerald
        [0x268531, 0x4bb636, 0x7bd33d], // Sunlit lime-emerald oak
        [0x1a6830, 0x2b8c3b, 0x46ad45], // Cool deep woodland shade
        [0x2d8b2c, 0x56b834, 0x8ad63e]  // Golden spring olive canopy
      ];
      var pal = palettes[variant % palettes.length];
      var barkMat = smoothMat(variant % 2 === 0 ? 0x754524 : 0x663b1e, 0.86);
      var leafDarkMat = smoothMat(pal[0], 0.78);
      var leafMidMat = smoothMat(pal[1], 0.75);
      var leafLightMat = smoothMat(pal[2], 0.72);

      var trunkH = (variant === 2 ? 0.95 : (variant === 1 ? 0.78 : 0.66)) * s;
      var trunkGeo = new THREE.CylinderGeometry(0.08 * s, 0.16 * s, trunkH, 8);
      var trunk = new THREE.Mesh(trunkGeo, barkMat);
      trunk.position.y = trunkH * 0.48;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      g.add(trunk);

      // Visible forked side branch stub
      var br = new THREE.Mesh(new THREE.CylinderGeometry(0.036 * s, 0.062 * s, trunkH * 0.45, 6), barkMat);
      br.position.set(0.11 * s, trunkH * 0.68, 0.03 * s);
      br.rotation.z = -0.62;
      br.castShadow = true;
      g.add(br);

      var canopy = new THREE.Group();
      canopy.position.y = trunkH * 0.88;
      var puffGeo = new THREE.IcosahedronGeometry(1.0, 1);

      var clusterSpecs;
      if (variant === 1) {
        // Tall layered woodland elm silhouette
        clusterSpecs = [
          [0, 0.34, 0, 0.38, 1.15, 0.95, 1],
          [-0.28, 0.24, 0.14, 0.26, 1.1, 0.9, 0],
          [0.30, 0.26, 0.12, 0.27, 1.1, 0.9, 1],
          [0.04, 0.24, -0.28, 0.26, 1.05, 0.9, 0],
          [-0.14, 0.56, 0.08, 0.28, 1.1, 0.95, 2],
          [0.16, 0.54, -0.06, 0.26, 1.05, 0.92, 2],
          [0, 0.72, 0, 0.24, 1.1, 0.88, 2]
        ];
      } else if (variant === 2) {
        // Spreading acacia / parasol umbrella silhouette
        clusterSpecs = [
          [0, 0.28, 0, 0.42, 1.45, 0.68, 0],
          [-0.38, 0.24, 0.12, 0.28, 1.30, 0.72, 1],
          [0.38, 0.25, -0.10, 0.29, 1.32, 0.72, 1],
          [0.08, 0.26, 0.30, 0.26, 1.25, 0.70, 1],
          [-0.16, 0.42, 0.05, 0.30, 1.38, 0.66, 2],
          [0.20, 0.40, -0.05, 0.28, 1.35, 0.66, 2]
        ];
      } else {
        // Lush chunky cartoon oak silhouette with asymmetric leaf pillows
        clusterSpecs = [
          [0, 0.30, 0, 0.42, 1.08, 0.96, 0],
          [-0.30, 0.22, 0.18, 0.28, 1.05, 0.92, 1],
          [0.32, 0.24, 0.16, 0.29, 1.05, 0.90, 1],
          [-0.24, 0.22, -0.22, 0.27, 1.02, 0.92, 0],
          [0.26, 0.23, -0.22, 0.26, 1.04, 0.90, 0],
          [-0.14, 0.48, 0.10, 0.26, 1.08, 0.92, 2],
          [0.18, 0.46, 0.08, 0.25, 1.08, 0.92, 2],
          [0.02, 0.56, -0.08, 0.24, 1.12, 0.88, 2]
        ];
      }

      for (var ci = 0; ci < clusterSpecs.length; ci++) {
        var cp = clusterSpecs[ci];
        var lMat = cp[6] === 0 ? leafDarkMat : (cp[6] === 1 ? leafMidMat : leafLightMat);
        var puff = new THREE.Mesh(puffGeo, lMat);
        puff.scale.set(cp[3] * cp[4] * s, cp[3] * cp[5] * s, cp[3] * cp[4] * s);
        puff.position.set(cp[0] * s, cp[1] * s, cp[2] * s);
        puff.rotation.set(ci * 0.5, ci * 0.9, ci * 0.3);
        puff.castShadow = true;
        puff.receiveShadow = true;
        canopy.add(puff);
      }
      g.add(canopy);
      return g;
    }

    function createStylizedLeafBush(scale, colHex) {
      var bg = new THREE.Group();
      var s = scale || 1.0;
      var colBase = new THREE.Color(colHex || 0x38a334);
      var mDark = smoothMat(colBase.clone().multiplyScalar(0.78).getHex(), 0.80);
      var mMid = smoothMat(colBase.getHex(), 0.76);
      var mBright = smoothMat(colBase.clone().lerp(new THREE.Color(0x9be346), 0.34).getHex(), 0.72);
      var geo = new THREE.IcosahedronGeometry(1.0, 1);
      var cl = [
        [0, 0.17, 0, 0.24, 1.18, 0.84, mDark],
        [-0.20, 0.13, 0.10, 0.17, 1.05, 0.88, mMid],
        [0.21, 0.14, 0.08, 0.18, 1.08, 0.88, mMid],
        [0.02, 0.14, -0.18, 0.17, 1.05, 0.86, mDark],
        [-0.08, 0.27, 0.04, 0.15, 1.10, 0.84, mBright],
        [0.10, 0.26, -0.02, 0.14, 1.06, 0.84, mBright]
      ];
      for (var i = 0; i < cl.length; i++) {
        var sp = cl[i];
        var m = new THREE.Mesh(geo, sp[6]);
        m.scale.set(sp[3] * sp[4] * s, sp[3] * sp[5] * s, sp[3] * sp[4] * s);
        m.position.set(sp[0] * s, sp[1] * s, sp[2] * s);
        m.castShadow = true;
        m.receiveShadow = true;
        bg.add(m);
      }
      return bg;
    }

    // Faceted stylized fallbacks (used immediately until CC0 Kenney GLBs finish loading)
    function createFacetedTreeFallback(scale, leafHex, variant) {
      var g = new THREE.Group();
      var trunkH = (variant === 2 ? 0.68 : 0.56) * scale;
      var trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085 * scale, 0.145 * scale, trunkH, 7),
        smoothMat(0x7c4a26, 0.86)
      );
      trunk.position.y = trunkH * 0.5;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      g.add(trunk);

      var baseCol = new THREE.Color(leafHex || 0x3ca832);
      var crownMatA = new THREE.MeshStandardMaterial({ color: baseCol, roughness: 0.78, metalness: 0, flatShading: true });
      var crownMatB = new THREE.MeshStandardMaterial({ color: baseCol.clone().multiplyScalar(0.86), roughness: 0.80, metalness: 0, flatShading: true });
      var canopyPivot = new THREE.Group();
      canopyPivot.position.y = trunkH * 0.82;

      if (variant === 2) {
        // Layered faceted pine tiers
        var cones = [[0.46, 0.66, 0.18], [0.36, 0.58, 0.52], [0.24, 0.48, 0.84]];
        for (var ci = 0; ci < cones.length; ci++) {
          var tier = new THREE.Mesh(
            new THREE.ConeGeometry(cones[ci][0] * scale, cones[ci][1] * scale, 7),
            ci % 2 === 0 ? crownMatA : crownMatB
          );
          tier.position.y = cones[ci][2] * scale;
          tier.castShadow = true;
          tier.receiveShadow = true;
          canopyPivot.add(tier);
        }
      } else {
        // Distinct faceted multi-lobe leaf clusters (NOT smooth sphere balls!)
        var lobes = [
          [0, 0.34, 0, 0.36],
          [-0.24, 0.24, 0.16, 0.25],
          [0.25, 0.26, 0.14, 0.26],
          [0.06, 0.24, -0.24, 0.25],
          [-0.12, 0.50, -0.05, 0.24],
          [0.14, 0.48, 0.08, 0.22]
        ];
        for (var li = 0; li < lobes.length; li++) {
          var lb = lobes[li];
          var puff = new THREE.Mesh(
            new THREE.IcosahedronGeometry(lb[3] * scale, 0),
            li % 2 === 0 ? crownMatA : crownMatB
          );
          puff.position.set(lb[0] * scale, lb[1] * scale, lb[2] * scale);
          puff.rotation.set(li * 0.7, li * 1.1, li * 0.4);
          puff.castShadow = true;
          puff.receiveShadow = true;
          canopyPivot.add(puff);
        }
      }
      g.add(canopyPivot);
      g.userData.swayPivot = canopyPivot;
      return g;
    }

    function cloneAndStyleKenneyScene(srcScene, leafTintHex, barkTintHex, flatAll, rockTintHex) {
      var clone = srcScene.clone(true);
      var leafTint = leafTintHex ? new THREE.Color(leafTintHex) : null;
      var barkTint = barkTintHex ? new THREE.Color(barkTintHex) : null;
      var rockTint = rockTintHex ? new THREE.Color(rockTintHex) : null;
      clone.traverse(function (child) {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          var mat = child.material.clone();
          var mName = (mat.name || '').toLowerCase();
          if (leafTint && (mName.indexOf('leaf') >= 0 || mName.indexOf('grass') >= 0)) {
            mat.color.copy(leafTint);
          } else if (barkTint && mName.indexOf('wood') >= 0) {
            mat.color.copy(barkTint);
          } else if (rockTint && (mName.indexOf('dirt') >= 0 || mName.indexOf('stone') >= 0 || mName.indexOf('default') >= 0)) {
            mat.color.copy(rockTint);
          }
          mat.roughness = flatAll ? 0.86 : 0.78;
          mat.metalness = 0.0;
          mat.flatShading = true;
          mat.needsUpdate = true;
          child.material = mat;
        }
      });
      return clone;
    }

    function requestKenneyAsset(filename, onLoaded) {
      if (kenneyModelCache[filename]) {
        onLoaded(kenneyModelCache[filename]);
        return;
      }
      if (kenneyInflight[filename]) {
        kenneyInflight[filename].push(onLoaded);
        return;
      }
      var hasLoader = typeof THREE.GLTFLoader === 'function' && typeof fetch === 'function';
      var isHttp = global.location && global.location.protocol && global.location.protocol.indexOf('http') === 0;
      if (!hasLoader || !isHttp) return;

      kenneyInflight[filename] = [onLoaded];
      try {
        var loader = new THREE.GLTFLoader();
        loader.load(
          'assets/models/' + filename,
          function (gltf) {
            var root = gltf && gltf.scene ? gltf.scene : null;
            kenneyModelCache[filename] = root;
            var cbs = kenneyInflight[filename] || [];
            delete kenneyInflight[filename];
            if (!root) return;
            for (var c = 0; c < cbs.length; c++) {
              try { cbs[c](root); } catch (e) {}
            }
          },
          undefined,
          function () {
            delete kenneyInflight[filename];
          }
        );
      } catch (err) {
        delete kenneyInflight[filename];
      }
    }

    function mountKenneyPropSlot(hostGroup, filename, targetScale, leafTintHex, barkTintHex, flatAll, rockTintHex) {
      requestKenneyAsset(filename, function (assetScene) {
        if (!hostGroup || !hostGroup.parent) return;
        clearGroupChildren(hostGroup);
        var styled = cloneAndStyleKenneyScene(assetScene, leafTintHex, barkTintHex, flatAll, rockTintHex);
        styled.scale.setScalar(targetScale);
        hostGroup.add(styled);
      });
    }

    function createWaterfallCascadeGeometry() {
      // Curved 3D cascade ribbon sweeping over rocky cliff crest (y=2.12, z=-5.82) to plunge pool (y=-0.06, z=-5.12)
      var cols = 12;
      var rows = 22;
      var positions = [];
      var uvs = [];
      var indices = [];

      for (var r = 0; r <= rows; r++) {
        var v = r / rows;
        var zBase = -5.82 + smoothstepJS(0.0, 0.25, v) * 0.26 + smoothstepJS(0.25, 1.0, v) * 0.50;
        var bulge = Math.exp(-Math.pow((v - 0.50) / 0.14, 2.0)) * 0.09;
        var yBase = 2.10 - smoothstepJS(0.0, 0.15, v) * 0.18 - Math.pow(Math.max(0, v - 0.06) / 0.94, 0.86) * 2.06;
        var halfW = lerp(0.46, 0.72, v) + Math.sin(v * Math.PI) * 0.06;

        for (var c = 0; c <= cols; c++) {
          var u = c / cols;
          var xOff = (u - 0.5) * 2.0 * halfW;
          var curveZ = Math.cos((u - 0.5) * Math.PI) * (0.11 + bulge);
          positions.push(xOff, yBase, zBase + curveZ);
          uvs.push(u, v);
        }
      }

      for (var rr = 0; rr < rows; rr++) {
        for (var cc = 0; cc < cols; cc++) {
          var a = rr * (cols + 1) + cc;
          var b = a + 1;
          var d = a + cols + 1;
          var e = d + 1;
          indices.push(a, d, b, b, d, e);
        }
      }

      var geo = new THREE.BufferGeometry();
      geo.setIndex(indices);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return geo;
    }

    function createStreamSurfaceGeometry() {
      var pts = GRASS_STREAM_SAMPLES;
      var positions = [];
      var uvs = [];
      var indices = [];

      for (var i = 0; i < pts.length; i++) {
        var t = i / (pts.length - 1);
        var p = pts[i];
        var pPrev = pts[Math.max(0, i - 1)];
        var pNext = pts[Math.min(pts.length - 1, i + 1)];
        var tx = pNext[0] - pPrev[0];
        var tz = pNext[1] - pPrev[1];
        var len = Math.sqrt(tx * tx + tz * tz) || 1;
        var nx = -tz / len;
        var nz = tx / len;
        var halfW = 0.58 + t * 0.28;
        var ySurf = grasslandWaterSurfaceY(t);

        for (var s = 0; s <= 4; s++) {
          var u = s / 4;
          var offset = (u - 0.5) * 2.0 * halfW;
          positions.push(p[0] + nx * offset, ySurf, p[1] + nz * offset);
          uvs.push(u, t);
        }
      }

      for (var r = 0; r < pts.length - 1; r++) {
        for (var c = 0; c < 4; c++) {
          var a = r * 5 + c;
          var b = a + 1;
          var d = a + 5;
          var e = d + 1;
          indices.push(a, d, b, b, d, e);
        }
      }

      var geo = new THREE.BufferGeometry();
      geo.setIndex(indices);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return geo;
    }

    function createPondSurfaceGeometry() {
      var segs = 36;
      var rings = 5;
      var positions = [-2.55, -0.055, -1.55];
      var uvs = [0.5, 0.5]; // center UV
      var rimDist = [0.0];
      var indices = [];

      for (var r = 1; r <= rings; r++) {
        var frac = r / rings;
        for (var s = 0; s < segs; s++) {
          var ang = (s / segs) * Math.PI * 2;
          var lobe = 1.0 + 0.14 * Math.cos(ang * 2.0 + 0.65) + 0.08 * Math.sin(ang * 3.0);
          var px = -2.55 + Math.cos(ang) * 1.38 * lobe * frac;
          var pz = -1.55 + Math.sin(ang) * 0.94 * lobe * frac;
          positions.push(px, -0.055, pz);
          uvs.push(0.5 + Math.cos(ang) * 0.5 * frac, 0.5 + Math.sin(ang) * 0.5 * frac);
          rimDist.push(frac);
        }
      }

      // Inner center fan
      for (var s0 = 0; s0 < segs; s0++) {
        var next0 = (s0 + 1) % segs;
        indices.push(0, 1 + next0, 1 + s0);
      }
      // Outer rings
      for (var rr = 1; rr < rings; rr++) {
        var rowA = 1 + (rr - 1) * segs;
        var rowB = 1 + rr * segs;
        for (var ss = 0; ss < segs; ss++) {
          var sn = (ss + 1) % segs;
          var a = rowA + ss, b = rowA + sn;
          var c = rowB + ss, d = rowB + sn;
          indices.push(a, b, d, a, d, c);
        }
      }

      var geo = new THREE.BufferGeometry();
      geo.setIndex(indices);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setAttribute('aRim', new THREE.Float32BufferAttribute(rimDist, 1));
      geo.computeVertexNormals();
      return geo;
    }

    function buildGrasslandWaterfallAndPond() {
      // 1. Sculpted Organic Multi-Tiered Rock Cliff Escarpment (stacked faceted rock strata + wet slate plunge stones)
      var cliffGroup = new THREE.Group();
      var rockPalette = [
        new THREE.MeshStandardMaterial({ color: 0x526074, roughness: 0.86, metalness: 0, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x677284, roughness: 0.84, metalness: 0, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x414d60, roughness: 0.88, metalness: 0, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x6e665f, roughness: 0.87, metalness: 0, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x354354, roughness: 0.36, metalness: 0.05, flatShading: true }) // Wet splash zone slate
      ];
      var cliffMossMat = new THREE.MeshStandardMaterial({ color: 0x359630, roughness: 0.82, metalness: 0, flatShading: true });

      // Build stepped angular rocky cliff crags wrapping the cascade gorge prominently in front of backdrop knoll
      var strata = [
        [-3.55, 0.78, -5.85, 1.02, 1.38, 0.92, 0, 0.3],
        [-3.20, 1.52, -6.08, 0.92, 1.18, 0.86, 1, 0.8],
        [-1.18, 0.74, -5.82, 0.98, 1.32, 0.90, 2, -0.4],
        [-1.52, 1.48, -6.05, 0.88, 1.12, 0.84, 0, -0.9],
        [-2.35, 1.88, -6.32, 1.18, 0.82, 0.95, 3, 0.2],
        [-2.85, 2.05, -6.22, 0.72, 0.65, 0.72, 2, 0.6],
        [-1.85, 2.02, -6.18, 0.70, 0.62, 0.70, 1, -0.6],
        [-2.96, 0.42, -5.42, 0.64, 0.78, 0.60, 4, 1.1],
        [-1.74, 0.40, -5.38, 0.62, 0.76, 0.58, 4, -1.2],
        [-2.35, 0.98, -5.72, 0.68, 0.58, 0.54, 2, 0.5],
        [-3.95, 0.46, -5.35, 0.72, 0.78, 0.64, 1, 0.6],
        [-0.82, 0.44, -5.32, 0.70, 0.74, 0.62, 3, -0.5]
      ];
      var boulderGeo = new THREE.DodecahedronGeometry(0.62, 1);
      for (var st = 0; st < strata.length; st++) {
        var sp = strata[st];
        var m = new THREE.Mesh(boulderGeo, rockPalette[sp[6]]);
        m.position.set(sp[0], sp[1], sp[2]);
        m.scale.set(sp[3], sp[4], sp[5]);
        m.rotation.set(sp[7] * 0.22, sp[7], sp[7] * 0.14);
        m.castShadow = true;
        m.receiveShadow = true;
        cliffGroup.add(m);
      }

      // Soft sculpted mossy cushions & leaf-cluster shrubs crowning cliff shelves (no flat pancakes!)
      var cliffBushPos = [
        [-3.25, 2.15, -6.12, 0.78, 0x359c32],
        [-1.48, 2.10, -6.08, 0.74, 0x45ad36],
        [-2.62, 2.38, -6.48, 0.85, 0x2c8a30],
        [-1.98, 2.34, -6.45, 0.80, 0x3da635]
      ];
      for (var ml = 0; ml < cliffBushPos.length; ml++) {
        var cbp = cliffBushPos[ml];
        var cbush = createStylizedLeafBush(cbp[3], cbp[4]);
        cbush.position.set(cbp[0], cbp[1], cbp[2]);
        cliffGroup.add(cbush);
      }
      biomePropsGroup.add(cliffGroup);

      // Shore & plunge-base organic CC0 Kenney rocks tinted in varied granite/slate tones
      var poolRocks = [
        [-3.02, -5.18, 0.92, 'rock_largeB.glb', 0.6, 0x526074],
        [-1.68, -5.14, 0.90, 'rock_largeD.glb', -0.7, 0x5d687a],
        [-3.28, -4.60, 0.68, 'rock_largeA.glb', 1.1, 0x677282]
      ];
      for (var prk = 0; prk < poolRocks.length; prk++) {
        var pr = poolRocks[prk];
        var pry = grasslandHeightAt(pr[0], pr[1]);
        var prSlot = new THREE.Group();
        prSlot.position.set(pr[0], pry - 0.04, pr[1]);
        prSlot.rotation.y = pr[4];
        var prFb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 * pr[2], 1), rockPalette[prk % 3]);
        prFb.scale.set(1.2, 0.75, 1.0);
        prFb.position.y = 0.14 * pr[2];
        prSlot.add(prFb);
        biomePropsGroup.add(prSlot);
        mountKenneyPropSlot(prSlot, pr[3], pr[2], 0x3b9c35, null, true, pr[5]);
      }

      // 2. Flowing Animated Waterfall Cascade Shader
      var wfUniforms = { uTime: { value: 0 } };
      grasslandShaderUniforms.push(wfUniforms.uTime);
      var wfMat = new THREE.ShaderMaterial({
        uniforms: wfUniforms,
        vertexShader: [
          'uniform float uTime;',
          'varying vec2 vUv;',
          'void main() {',
          '  vUv = uv;',
          '  vec3 p = position;',
          '  float ripple = sin(uv.y * 14.0 - uTime * 7.5 + uv.x * 6.0) * 0.025 * sin(uv.y * 3.14159);',
          '  p.z += ripple;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uTime;',
          'varying vec2 vUv;',
          'void main() {',
          '  float flow1 = fract(vUv.y * 3.2 - uTime * 1.85);',
          '  float flow2 = fract(vUv.y * 5.0 - uTime * 2.55 + sin(vUv.x * 12.0) * 0.14);',
          '  float streak = sin(vUv.x * 24.0 + sin(flow1 * 6.283) * 1.6) * 0.5 + 0.5;',
          '  float fastFoam = smoothstep(0.60, 0.94, streak * 0.55 + flow2 * 0.55);',
          '  float crestFoam = 1.0 - smoothstep(0.0, 0.18, vUv.y);',
          '  float midBreak = exp(-pow((vUv.y - 0.48) / 0.075, 2.0)) * (0.55 + 0.45 * streak);',
          '  float plungeFoam = smoothstep(0.76, 0.99, vUv.y);',
          '  float sideEdge = smoothstep(0.36, 0.50, abs(vUv.x - 0.5));',
          '  float foam = clamp(fastFoam * 0.60 + crestFoam * 0.85 + midBreak * 0.70 + plungeFoam * 0.85 + sideEdge * 0.38, 0.0, 0.84);',
          '  vec3 deepWater = vec3(0.03, 0.44, 0.78);',
          '  vec3 brightWater = vec3(0.15, 0.65, 0.88);',
          '  vec3 foamWhite = vec3(0.75, 0.88, 0.96);',
          '  vec3 col = mix(deepWater, brightWater, streak * 0.6 + 0.25);',
          '  col = mix(col, foamWhite, foam);',
          '  gl_FragColor = vec4(col, 0.93);',
          '}'
        ].join('\n'),
        transparent: true,
        side: THREE.DoubleSide
      });
      var wfMesh = new THREE.Mesh(createWaterfallCascadeGeometry(), wfMat);
      wfMesh.position.set(-2.35, 0.0, 0.0);
      biomePropsGroup.add(wfMesh);

      // 3. Flowing Animated Stream & Rippling Pond Shader
      var streamUniforms = { uTime: { value: 0 } };
      grasslandShaderUniforms.push(streamUniforms.uTime);
      var streamMat = new THREE.ShaderMaterial({
        uniforms: streamUniforms,
        vertexShader: [
          'varying vec2 vUv;',
          'void main() {',
          '  vUv = uv;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uTime;',
          'varying vec2 vUv;',
          'void main() {',
          '  float edgeDist = abs(vUv.x - 0.5) * 2.0;',
          '  float scroll = vUv.y * 10.0 - uTime * 2.4;',
          '  float ribbon = sin(scroll + sin(vUv.x * 9.0) * 1.3) * 0.5 + 0.5;',
          '  float sparkle = pow(sin(vUv.y * 18.0 - uTime * 3.8 + vUv.x * 11.0) * 0.5 + 0.5, 4.0);',
          '  float bankFoam = smoothstep(0.70, 0.97, edgeDist + sin(vUv.y * 26.0 - uTime * 2.2) * 0.08);',
          '  float entryFoam = (1.0 - smoothstep(0.0, 0.22, vUv.y)) * 0.85;',
          '  vec3 col = mix(vec3(0.04, 0.48, 0.80), vec3(0.18, 0.72, 0.91), ribbon * 0.56 + sparkle * 0.36);',
          '  col = mix(col, vec3(0.76, 0.89, 0.97), clamp(bankFoam * 0.70 + entryFoam * 0.82 + sparkle * 0.28, 0.0, 0.82));',
          '  float alpha = 0.94 * (1.0 - smoothstep(0.93, 1.0, edgeDist));',
          '  gl_FragColor = vec4(col, alpha);',
          '}'
        ].join('\n'),
        transparent: true,
        depthWrite: false
      });
      var streamMesh = new THREE.Mesh(createStreamSurfaceGeometry(), streamMat);
      biomePropsGroup.add(streamMesh);

      var pondUniforms = { uTime: { value: 0 } };
      grasslandShaderUniforms.push(pondUniforms.uTime);
      var pondMat = new THREE.ShaderMaterial({
        uniforms: pondUniforms,
        vertexShader: [
          'attribute float aRim;',
          'varying vec2 vUv;',
          'varying float vRim;',
          'void main() {',
          '  vUv = uv;',
          '  vRim = aRim;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uTime;',
          'varying vec2 vUv;',
          'varying float vRim;',
          'void main() {',
          '  vec2 p = vUv - vec2(0.5);',
          '  float d = length(p) * 2.0;',
          '  float dInlet = length(vUv - vec2(0.46, 0.22)) * 2.0;',
          '  float rippleIn = sin(dInlet * 16.0 - uTime * 3.8) * 0.5 + 0.5;',
          '  float rippleC = sin(d * 11.0 - uTime * 2.2) * 0.5 + 0.5;',
          '  float caustics = pow(sin(vUv.x * 16.0 + uTime * 1.1) * cos(vUv.y * 16.0 - uTime * 0.9) * 0.5 + 0.5, 2.0);',
          '  float shoreWave = sin(atan(p.y, p.x) * 8.0 + uTime * 1.9) * 0.045;',
          '  float shoreFoam = smoothstep(0.79, 0.97, vRim + shoreWave);',
          '  vec3 deepPool = vec3(0.02, 0.42, 0.74);',
          '  vec3 shallowTeal = vec3(0.14, 0.68, 0.86);',
          '  vec3 col = mix(deepPool, shallowTeal, clamp(vRim * 0.62 + rippleIn * 0.20 + caustics * 0.32, 0.0, 1.0));',
          '  col = mix(col, vec3(0.76, 0.89, 0.97), clamp(shoreFoam * 0.72 + rippleC * 0.12 * (1.0 - vRim) + caustics * 0.18, 0.0, 0.80));',
          '  float alpha = 0.94 * (1.0 - smoothstep(0.94, 1.0, vRim));',
          '  gl_FragColor = vec4(col, alpha);',
          '}'
        ].join('\n'),
        transparent: true,
        depthWrite: false
      });
      var pondMesh = new THREE.Mesh(createPondSurfaceGeometry(), pondMat);
      biomePropsGroup.add(pondMesh);

      // 4. Frothy Plunge Pool Foam Cushion + Water Ripples
      var foamGroup = new THREE.Group();
      foamGroup.position.set(-2.35, 0.04, -5.10);
      var foamMat = new THREE.MeshStandardMaterial({ color: 0xcce4f5, roughness: 0.62, metalness: 0 });
      var fSphereGeo = new THREE.SphereGeometry(0.18, 10, 8);
      for (var fm = 0; fm < 11; fm++) {
        var fa = (fm / 10) * Math.PI * 2;
        var fRad = fm === 0 ? 0 : (0.34 + (fm % 2) * 0.14);
        var puff = new THREE.Mesh(fSphereGeo, foamMat);
        var fSc = fm === 0 ? 1.35 : (0.68 + (fm % 3) * 0.18);
        puff.scale.set(fSc * 1.25, fSc * 0.55, fSc * 1.05);
        puff.position.set(Math.cos(fa) * fRad, 0.01 + (fm % 2) * 0.025, Math.sin(fa) * fRad * 0.68);
        foamGroup.add(puff);
      }
      biomePropsGroup.add(foamGroup);
      waterfallStreams.push({ foam: foamGroup, water: wfMesh });

      var rippleSpots = [
        [-2.35, -4.95, 0.48, 0.04],
        [-2.52, -3.35, 0.32, -0.02],
        [-2.75, -2.15, 0.36, -0.075],
        [-2.48, -1.42, 0.44, -0.085]
      ];
      for (var rp = 0; rp < rippleSpots.length; rp++) {
        var rMat = new THREE.MeshBasicMaterial({
          color: 0xd0eafc,
          transparent: true,
          opacity: 0.50,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        var rRing = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 22), rMat);
        rRing.rotation.x = -Math.PI * 0.5;
        rRing.position.set(rippleSpots[rp][0], rippleSpots[rp][3], rippleSpots[rp][1]);
        biomePropsGroup.add(rRing);
        waterRipples.push({ mesh: rRing, mat: rMat, baseScale: rippleSpots[rp][2] * 2.1, phase: rp * 0.31 });
      }

      // 5. Splash Droplets (InstancedMesh droplets bursting upward)
      if (typeof THREE.InstancedMesh === 'function') {
        var dropGeo = new THREE.IcosahedronGeometry(0.052, 0);
        var dropMat = new THREE.MeshBasicMaterial({ color: 0xd8effc, transparent: true, opacity: 0.80 });
        var dropCount = 34;
        grasslandSplashInstanced = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
        grasslandSplashInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        biomePropsGroup.add(grasslandSplashInstanced);
        for (var sp = 0; sp < dropCount; sp++) {
          var sAng = (sp * 2.399) % (Math.PI * 2);
          grasslandSplashPool.push({
            phase: (sp / dropCount),
            speed: 1.05 + (sp % 5) * 0.14,
            vx: Math.cos(sAng) * (0.45 + (sp % 4) * 0.22),
            vy: 1.75 + (sp % 6) * 0.26,
            vz: Math.sin(sAng) * (0.40 + (sp % 3) * 0.24),
            baseX: -2.35 + Math.cos(sAng) * 0.22,
            baseY: 0.06,
            baseZ: -5.10 + Math.sin(sAng) * 0.18
          });
        }
      }

      // 6. Soft Rising Waterfall Mist Clouds (ShaderMaterial radial soft quads)
      var mistPlaneGeo = new THREE.PlaneGeometry(1.55, 1.55);
      for (var ms = 0; ms < 7; ms++) {
        var mistU = { uTime: { value: ms * 0.9 }, uOpacity: { value: 0.13 } };
        grasslandShaderUniforms.push(mistU.uTime);
        var mistMat = new THREE.ShaderMaterial({
          uniforms: mistU,
          vertexShader: [
            'varying vec2 vUv;',
            'void main() {',
            '  vUv = uv;',
            '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
            '}'
          ].join('\n'),
          fragmentShader: [
            'uniform float uTime;',
            'uniform float uOpacity;',
            'varying vec2 vUv;',
            'void main() {',
            '  vec2 p = vUv - vec2(0.5);',
            '  float d = length(p) * 2.0;',
            '  float wisp = 0.82 + 0.18 * sin(p.x * 8.0 + uTime * 1.2) * cos(p.y * 7.0 - uTime * 1.0);',
            '  float alpha = exp(-d * d * 3.1) * (1.0 - smoothstep(0.45, 1.0, d)) * uOpacity * wisp;',
            '  gl_FragColor = vec4(0.80, 0.91, 0.98, alpha);',
            '}'
          ].join('\n'),
          transparent: true,
          depthWrite: false
        });
        var mistMesh = new THREE.Mesh(mistPlaneGeo, mistMat);
        var mx0 = -2.35 + ((ms - 3) / 3) * 0.56;
        var my0 = 0.26 + (ms % 3) * 0.22;
        var mz0 = -5.02 + (ms % 2) * 0.22;
        mistMesh.position.set(mx0, my0, mz0);
        biomePropsGroup.add(mistMesh);
        grasslandMistPuffs.push({ mesh: mistMesh, baseX: mx0, baseY: my0, baseZ: mz0, phase: ms * 0.88 });
      }

      // 7. CC0 Kenney Lily Pads & Blossoms gently bobbing on pond surface
      var pondLilies = [
        [-3.32, -1.25, 1.85, true], [-2.95, -2.02, 1.55, false],
        [-1.88, -1.12, 1.75, true], [-1.62, -1.85, 1.45, false]
      ];
      for (var pl = 0; pl < pondLilies.length; pl++) {
        var ld = pondLilies[pl];
        var lGroup = new THREE.Group();
        lGroup.position.set(ld[0], -0.040, ld[1]);
        lGroup.rotation.y = pl * 1.5;
        var fbPad = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.18, 0.02, 14, 1, false, 0, Math.PI * 1.82),
          smoothMat(0x2fa845, 0.72)
        );
        lGroup.add(fbPad);
        biomePropsGroup.add(lGroup);
        mountKenneyPropSlot(lGroup, ld[3] ? 'lily_large.glb' : 'lily_small.glb', ld[2], 0x35b34b, null, false);
      }
    }

    function buildGrasslandInstancedGrass(windUniform) {
      if (typeof THREE.InstancedMesh !== 'function') return;

      // Build 3-blade curved tufted grass clump with upward-softened normals & root-to-tip shading
      var blades = 3;
      var segs = 3;
      var positions = [];
      var normals = [];
      var colors = [];
      var uvs = [];
      var indices = [];
      var vOff = 0;

      for (var b = 0; b < blades; b++) {
        var bAng = (b / blades) * Math.PI * 2 + 0.35;
        var bx = Math.cos(bAng) * 0.042;
        var bz = Math.sin(bAng) * 0.042;
        var dirX = Math.cos(bAng + 0.2);
        var dirZ = Math.sin(bAng + 0.2);
        var perpX = -dirZ;
        var perpZ = dirX;
        var bHeight = 0.25 + (b % 2) * 0.07;
        var baseHalfW = 0.034;

        for (var s = 0; s <= segs; s++) {
          var t = s / segs;
          var w = baseHalfW * (1.0 - t * 0.90);
          var curveOut = t * t * 0.090;
          var cx = bx + dirX * curveOut;
          var cz = bz + dirZ * curveOut;
          var cy = bHeight * t;
          positions.push(cx - perpX * w, cy, cz - perpZ * w);
          positions.push(cx + perpX * w, cy, cz + perpZ * w);
          // Upward-biased normals match terrain lighting cleanly without white edge glare
          normals.push(dirX * 0.25, 0.94, dirZ * 0.25, dirX * 0.25, 0.94, dirZ * 0.25);
          // Vertical shade: deeper lush base blending up into rich emerald sunlit tip
          var shade = lerp(0.68, 0.96, t);
          colors.push(shade, shade * 1.02, shade * 0.90, shade, shade * 1.02, shade * 0.90);
          uvs.push(0, t, 1, t);
          if (s < segs) {
            var r0 = vOff + s * 2;
            indices.push(r0, r0 + 1, r0 + 3, r0, r0 + 3, r0 + 2);
          }
        }
        vOff += (segs + 1) * 2;
      }

      var grassGeo = new THREE.BufferGeometry();
      grassGeo.setIndex(indices);
      grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      grassGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      grassGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      grassGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

      var grassMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        color: 0xffffff,
        roughness: 0.90,
        metalness: 0,
        side: THREE.DoubleSide
      });

      grassMat.onBeforeCompile = function (shader) {
        shader.uniforms.uWindTime = windUniform;
        shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          [
            '#include <begin_vertex>',
            'vec4 gWorld0 = vec4(0.0, 0.0, 0.0, 1.0);',
            '#ifdef USE_INSTANCING',
            '  gWorld0 = instanceMatrix * gWorld0;',
            '#endif',
            'float swayMask = uv.y * uv.y;',
            'float gust = sin(uWindTime * 2.15 + gWorld0.x * 0.58 + gWorld0.z * 0.42) * 0.14',
            '           + sin(uWindTime * 3.4 - gWorld0.x * 0.95) * 0.05;',
            'transformed.x += gust * swayMask;',
            'transformed.z += gust * 0.45 * swayMask;'
          ].join('\n')
        );
        // Prevent DoubleSide back-facing triangles from flipping normal downward into black shadow!
        shader.fragmentShader = shader.fragmentShader.replace(
          'vec3 normal = normalize( vNormal );',
          'vec3 normal = normalize( vNormal );'
        ).replace(
          '#include <normal_fragment_begin>',
          [
            'vec3 normal = normalize( vNormal );',
            'normal = vec3(normal.x, abs(normal.y) + 0.35, normal.z);',
            'normal = normalize( normal );',
            'vec3 geometryNormal = normal;'
          ].join('\n')
        );
      };

      var maxInstances = 1500;
      var instMesh = new THREE.InstancedMesh(grassGeo, grassMat, maxInstances);
      instMesh.castShadow = false;
      instMesh.receiveShadow = true;

      var dummy = new THREE.Object3D();
      var palette = [
        new THREE.Color(0x28852c).convertSRGBToLinear(),
        new THREE.Color(0x3a9d34).convertSRGBToLinear(),
        new THREE.Color(0x4eb338).convertSRGBToLinear(),
        new THREE.Color(0x206d24).convertSRGBToLinear(),
        new THREE.Color(0x5ec03d).convertSRGBToLinear()
      ];
      var placed = 0;

      for (var k = 0; k < 3800 && placed < maxInstances; k++) {
        var frac = (k + 0.5) / 3800;
        var rad = 0.72 + Math.pow(frac, 0.62) * 14.5;
        var ang = k * 2.3999632;
        var gx = Math.cos(ang) * rad * 1.15;
        var gz = Math.sin(ang) * rad * 0.85 - 1.0;

        if (grasslandPadProtection(gx, gz) > 0.35) continue;
        if (grasslandPondNormDist(gx, gz) < 1.14) continue;
        var sDist = distToPolyline2D(gx, gz, GRASS_STREAM_SAMPLES).dist;
        if (sDist < 0.88) continue;
        var pDist = distToPolyline2D(gx, gz, GRASS_PATH_SAMPLES).dist;
        if (pDist < 0.52) continue;
        if (Math.abs(gx + 2.35) < 2.25 && gz < -4.8 && gz > -7.8) continue;

        var gy = grasslandHeightAt(gx, gz);
        if (gy > 2.2) continue;

        dummy.position.set(gx, gy - 0.018, gz);
        dummy.rotation.set(0, (hash2D(gx, gz) * Math.PI * 2), (hash2D(gz, gx) - 0.5) * 0.14);
        var edgeBoost = smoothstepJS(3.2, 8.5, Math.sqrt(gx * gx + gz * gz));
        var sc = (0.72 + hash2D(gx + 3.1, gz + 7.2) * 0.52) * (0.92 + edgeBoost * 0.35);
        dummy.scale.set(sc, sc * (0.85 + edgeBoost * 0.35), sc);
        dummy.updateMatrix();
        instMesh.setMatrixAt(placed, dummy.matrix);
        if (typeof instMesh.setColorAt === 'function') {
          instMesh.setColorAt(placed, palette[k % palette.length]);
        }
        placed++;
      }

      instMesh.count = placed;
      instMesh.instanceMatrix.needsUpdate = true;
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
      biomePropsGroup.add(instMesh);
    }

    function populateGrasslandEnvironment() {
      var grassWindU = { value: 0 };
      grasslandShaderUniforms.push(grassWindU);

      // 1. Sculpted multi-layered jagged mountain ranges
      buildGrasslandMountainRanges();

      // 2. Waterfall cliff, animated GLSL cascade & stream + pond, foam, splashes, mist, lily pads
      buildGrasslandWaterfallAndPond();

      // 3. Dense wind-swaying instanced meadow grass
      buildGrasslandInstancedGrass(grassWindU);

      // 4. Stylized leaf-cluster trees in multiple silhouettes & shades + CC0 Kenney pines on ridges
      var treeConfigs = [
        [-6.4, -4.8, 1.38, 0, null],
        [-4.5, -6.5, 1.24, 1, null],
        [0.55, -6.9, 1.35, 3, null],
        [4.75, -5.8, 1.28, 2, null],
        [7.15, -4.5, 1.40, 0, null],
        [-9.2, -7.8, 2.55, 2, 'tree_pineTallA_detailed.glb'],
        [10.2, -7.4, 2.50, 2, 'tree_pineRoundA.glb'],
        [-13.5, -10.6, 1.55, 1, null],
        [13.8, -10.4, 1.50, 0, null],
        [-8.4, 0.9, 1.22, 3, null],
        [8.9, 0.6, 1.25, 1, null],
        [-12.0, -2.0, 2.40, 2, 'tree_pineTallA_detailed.glb'],
        [12.2, -2.1, 2.40, 2, 'tree_pineTallC_detailed.glb'],
        [-6.9, -11.4, 1.42, 2, null],
        [6.8, -11.8, 2.65, 2, 'tree_pineTallA_detailed.glb']
      ];
      for (var tIdx = 0; tIdx < treeConfigs.length; tIdx++) {
        var td = treeConfigs[tIdx];
        var tx = td[0], tz = td[1];
        var ty = grasslandHeightAt(tx, tz);
        var treeRoot = new THREE.Group();
        treeRoot.position.set(tx, ty - 0.04, tz);
        treeRoot.rotation.y = tIdx * 1.15;

        if (td[4]) {
          treeRoot.add(createFacetedTreeFallback(td[2] * 0.62, 0x227834, 2));
          mountKenneyPropSlot(treeRoot, td[4], td[2], 0x228238, 0x5e381e, false, null);
        } else {
          treeRoot.add(createStylizedLeafClusterTree(td[2], td[3]));
        }
        biomePropsGroup.add(treeRoot);
        swayTrees.push({ group: treeRoot, phase: tIdx * 0.72, amp: 0.024 + (tIdx % 3) * 0.006 });
      }

      // 5. Lush Leaf-Cluster Bushes & Shrubs (multiple shades, swaying softly)
      var bushConfigs = [
        [-4.95, 2.25, 1.15, 0x34a135],
        [-3.85, -5.45, 0.95, 0x4bb835],
        [2.95, -5.85, 1.05, 0x2e9434],
        [5.65, 2.15, 1.18, 0x55c237],
        [-6.65, -0.35, 1.10, 0x268530],
        [6.85, -0.25, 1.12, 0x3fad33],
        [-0.85, -6.35, 1.15, 0x2e9434],
        [2.25, -6.45, 1.12, 0x46b332],
        [-4.25, -2.45, 0.95, 0x329c3a]
      ];
      for (var bi = 0; bi < bushConfigs.length; bi++) {
        var bd = bushConfigs[bi];
        var bx = bd[0], bz = bd[1];
        var by = grasslandHeightAt(bx, bz);
        var bRoot = createStylizedLeafBush(bd[2], bd[3]);
        bRoot.position.set(bx, by - 0.03, bz);
        bRoot.rotation.y = bi * 0.85;
        biomePropsGroup.add(bRoot);
        swayTrees.push({ group: bRoot, phase: bi * 0.9 + 0.4, amp: 0.028 });
      }

      // 6. Cattail Reeds lining the winding stream & pond banks (swaying gently)
      var cattailStalkMat = smoothMat(0x277a2e, 0.74);
      var cattailHeadMat = smoothMat(0x5c3317, 0.78);
      var ctGeo = new THREE.CylinderGeometry(0.017, 0.024, 0.72, 6);
      ctGeo.translate(0, 0.36, 0);
      var ctHeadGeo = new THREE.CapsuleGeometry(0.034, 0.14, 4, 8);
      var ctSpots = [
        [-3.65, -2.45], [-3.85, -1.65], [-1.42, -2.32], [-2.00, -3.55],
        [-3.25, -3.95], [-1.52, -4.65], [-3.22, -0.70], [-1.18, -1.25]
      ];
      for (var ct = 0; ct < ctSpots.length; ct++) {
        var cxp = ctSpots[ct][0], czp = ctSpots[ct][1];
        var cyp = grasslandHeightAt(cxp, czp);
        var ctGrp = new THREE.Group();
        ctGrp.position.set(cxp, cyp - 0.02, czp);
        ctGrp.add(new THREE.Mesh(ctGeo, cattailStalkMat));
        var head = new THREE.Mesh(ctHeadGeo, cattailHeadMat);
        head.position.y = 0.62;
        ctGrp.add(head);
        ctGrp.castShadow = true;
        biomePropsGroup.add(ctGrp);
        swayBlades.push({ mesh: ctGrp, x: cxp, z: czp, phase: ct * 0.55, baseRotZ: ((ct % 3) - 1) * 0.04, amp: 0.09 });
      }

      // 7. CC0 Wildflowers, Pond-Bank Rocks, Mossy Log, Mushrooms & Wooden Pasture Fence
      var flowerSpots = [
        [-3.15, 2.55, 'flower_redA.glb', 0xff477e],
        [-1.95, 2.85, 'flower_yellowA.glb', 0xfacc15],
        [-0.35, 2.65, 'flower_purpleA.glb', 0xa855f7],
        [0.95, 2.95, 'flower_redA.glb', 0xff477e],
        [2.55, 2.95, 'flower_yellowA.glb', 0xfacc15],
        [3.65, 2.45, 'flower_purpleA.glb', 0xa855f7],
        [-4.25, 1.85, 'flower_yellowA.glb', 0xfacc15],
        [4.45, 1.75, 'flower_redA.glb', 0xff477e],
        [-1.25, -0.45, 'flower_yellowA.glb', 0xfacc15],
        [-3.95, -0.55, 'flower_purpleA.glb', 0xa855f7],
        [-1.55, -3.15, 'flower_redA.glb', 0xff477e],
        [1.85, -3.45, 'flower_yellowA.glb', 0xfacc15]
      ];
      for (var fl = 0; fl < flowerSpots.length; fl++) {
        var fd = flowerSpots[fl];
        if (grasslandPadProtection(fd[0], fd[1]) > 0.35) continue;
        var fy = grasslandHeightAt(fd[0], fd[1]);
        var flGrp = new THREE.Group();
        flGrp.position.set(fd[0], fy - 0.01, fd[1]);
        flGrp.rotation.y = fl * 1.1;
        var fbDot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), smoothMat(fd[3], 0.65));
        fbDot.position.y = 0.14;
        flGrp.add(fbDot);
        biomePropsGroup.add(flGrp);
        mountKenneyPropSlot(flGrp, fd[2], 1.65, 0x2ea038, null, false, null);
      }

      // Rocks along pond bank & outer slopes (CC0 Kenney rocks tinted slate-grey)
      var shoreRocks = [
        [-4.12, -1.15, 0.85, 'rock_largeA.glb', 0x5c6878],
        [-3.58, -3.22, 0.74, 'rock_largeD.glb', 0x677282],
        [4.85, -2.55, 0.90, 'rock_largeB.glb', 0x5a6575],
        [-5.15, 0.45, 0.88, 'rock_largeA.glb', 0x626c7c],
        [5.35, 0.55, 0.85, 'rock_largeD.glb', 0x5b6676]
      ];
      for (var rk = 0; rk < shoreRocks.length; rk++) {
        var sr = shoreRocks[rk];
        var sy = grasslandHeightAt(sr[0], sr[1]);
        var rkSlot = new THREE.Group();
        rkSlot.position.set(sr[0], sy - 0.03, sr[1]);
        rkSlot.rotation.y = rk * 0.95;
        var fbR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 * sr[2], 0), smoothMat(sr[4], 0.86));
        fbR.scale.set(1.2, 0.7, 1.0);
        fbR.position.y = 0.14 * sr[2];
        fbR.castShadow = true;
        fbR.receiveShadow = true;
        rkSlot.add(fbR);
        biomePropsGroup.add(rkSlot);
        mountKenneyPropSlot(rkSlot, sr[3], sr[2], 0x3b9c35, null, true, sr[4]);
      }

      // Fallen mossy log & mushrooms at scenic meadow flank
      var logX = -4.95, logZ = 0.95;
      var logY = grasslandHeightAt(logX, logZ);
      var logSlot = new THREE.Group();
      logSlot.position.set(logX, logY - 0.02, logZ);
      logSlot.rotation.y = 0.45;
      var fbLog = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 1.45, 10), smoothMat(0x6e4324, 0.86));
      fbLog.rotation.z = Math.PI * 0.5;
      fbLog.position.y = 0.18;
      fbLog.castShadow = true;
      logSlot.add(fbLog);
      biomePropsGroup.add(logSlot);
      mountKenneyPropSlot(logSlot, 'log_large.glb', 1.45, null, 0x734625, false, null);

      var mushSpots = [[-4.35, 1.25, 1.35], [4.95, 1.35, 1.30]];
      for (var msIdx = 0; msIdx < mushSpots.length; msIdx++) {
        var md = mushSpots[msIdx];
        var my = grasslandHeightAt(md[0], md[1]);
        var mushGrp = createCartoonMushroom(0.85, true);
        mushGrp.position.set(md[0], my - 0.015, md[1]);
        biomePropsGroup.add(mushGrp);
        mountKenneyPropSlot(mushGrp, 'mushroom_redGroup.glb', md[2], null, null, false, null);
      }

      // Distant wooden pasture fence winding cleanly along sunlit hill ridge
      for (var fzIdx = 0; fzIdx < 7; fzIdx++) {
        var fx = 1.6 + fzIdx * 1.42;
        var fz = -9.6 - Math.sin(fzIdx * 0.65) * 0.9;
        var fy = grasslandHeightAt(fx, fz);
        var fenceSlot = new THREE.Group();
        fenceSlot.position.set(fx, fy - 0.02, fz);
        fenceSlot.rotation.y = Math.cos(fzIdx * 0.65) * 0.28;
        biomePropsGroup.add(fenceSlot);
        mountKenneyPropSlot(fenceSlot, 'fence_simple.glb', 1.45, null, 0x8f582e, true, null);
      }

      // 8. Animated Sky Birds, Drifting Petals & Fluttering Butterflies
      var birdSpecs = [
        { cx: 1.8, cy: 6.4, cz: -20.0, rx: 4.5, spd: 0.42, scale: 0.92 },
        { cx: -2.4, cy: 7.1, cz: -22.5, rx: 5.0, spd: 0.36, scale: 0.88 },
        { cx: 4.6, cy: 6.8, cz: -24.5, rx: 5.2, spd: 0.40, scale: 0.84 }
      ];
      for (var bIdx = 0; bIdx < birdSpecs.length; bIdx++) {
        var br = createSkyBird(birdSpecs[bIdx].scale);
        biomePropsGroup.add(br.root);
        flyingBirds.push({
          ctrl: br, cx: birdSpecs[bIdx].cx, cy: birdSpecs[bIdx].cy, cz: birdSpecs[bIdx].cz,
          rx: birdSpecs[bIdx].rx, spd: birdSpecs[bIdx].spd, phase: bIdx * 2.1
        });
      }

      var petalDriftGeo = createDriftingLeafGeometry();
      var petalDriftCols = [0x4ade80, 0x84cc16, 0xfacc15, 0xfb923c, 0xff8fab, 0x22c55e];
      for (var pdIdx = 0; pdIdx < 16; pdIdx++) {
        var pdMat = new THREE.MeshBasicMaterial({
          color: petalDriftCols[pdIdx % petalDriftCols.length],
          side: THREE.DoubleSide, transparent: true, opacity: 0.90
        });
        var pdMesh = new THREE.Mesh(petalDriftGeo, pdMat);
        var px0 = -4.2 + (pdIdx / 15) * 8.4;
        var py0 = 1.25 + (pdIdx % 5) * 0.48;
        var pz0 = -2.6 + (pdIdx % 5) * 1.0;
        pdMesh.position.set(px0, py0, pz0);
        biomePropsGroup.add(pdMesh);
        driftingPetals.push({
          mesh: pdMesh, baseX: px0, baseY: py0, baseZ: pz0,
          speed: 0.42 + (pdIdx % 3) * 0.14, phase: pdIdx * 0.68
        });
      }

      var bSpecs = [
        { cx: -4.65, cy: 1.42, cz: 1.05, rx: 0.95, rz: 0.60, spd: 0.92, col: 0xff7b1c },
        { cx: 4.75, cy: 1.45, cz: 1.05, rx: 0.92, rz: 0.62, spd: 0.80, col: 0x38bdf8 },
        { cx: -0.25, cy: 2.05, cz: -2.15, rx: 1.15, rz: 0.55, spd: 0.86, col: 0xfacc15 },
        { cx: -1.75, cy: 1.72, cz: 0.55, rx: 0.85, rz: 0.58, spd: 0.96, col: 0xf43f5e },
        { cx: 1.85, cy: 1.82, cz: -1.10, rx: 0.88, rz: 0.54, spd: 0.84, col: 0xa855f7 }
      ];
      for (var bf = 0; bf < bSpecs.length; bf++) {
        var bsSpec = bSpecs[bf];
        var bfly = createButterfly(bsSpec.col);
        biomePropsGroup.add(bfly.root);
        butterflies.push({
          ctrl: bfly, cx: bsSpec.cx, cy: bsSpec.cy, cz: bsSpec.cz,
          rx: bsSpec.rx, rz: bsSpec.rz, speed: bsSpec.spd, phase: bf * 1.7
        });
      }
    }

    function createCartoonMushroom(scale, redCap) {
      var mg = new THREE.Group();
      var stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042 * scale, 0.056 * scale, 0.14 * scale, 8),
        smoothMat(0xf5eedc, 0.82)
      );
      stem.position.y = 0.07 * scale;
      stem.castShadow = true;
      mg.add(stem);

      var cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.115 * scale, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
        smoothMat(redCap ? 0xef4444 : 0xf59e0b, 0.62)
      );
      cap.position.y = 0.13 * scale;
      cap.scale.set(1.12, 0.82, 1.12);
      cap.castShadow = true;
      mg.add(cap);

      if (redCap) {
        var dotMat = smoothMat(0xffffff, 0.65);
        var dots = [[0.055, 0.185, 0.04], [-0.05, 0.19, 0.04], [0.0, 0.205, -0.05]];
        for (var d = 0; d < dots.length; d++) {
          var dot = new THREE.Mesh(new THREE.SphereGeometry(0.022 * scale, 6, 6), dotMat);
          dot.position.set(dots[d][0] * scale, dots[d][1] * scale, dots[d][2] * scale);
          mg.add(dot);
        }
      }
      return mg;
    }

    function createSkyBird(scale) {
      var bg = new THREE.Group();
      var birdMat = smoothMat(0xf8fafc, 0.72);
      var wingL = new THREE.Group();
      var wlm = new THREE.Mesh(new THREE.BoxGeometry(0.26 * scale, 0.018 * scale, 0.09 * scale), birdMat);
      wlm.position.set(-0.13 * scale, 0, 0);
      wingL.add(wlm);

      var wingR = new THREE.Group();
      var wrm = new THREE.Mesh(new THREE.BoxGeometry(0.26 * scale, 0.018 * scale, 0.09 * scale), birdMat);
      wrm.position.set(0.13 * scale, 0, 0);
      wingR.add(wrm);

      var body = new THREE.Mesh(new THREE.SphereGeometry(0.045 * scale, 8, 6), smoothMat(0x475569, 0.75));
      body.scale.set(0.8, 0.65, 1.9);
      bg.add(body, wingL, wingR);
      return { root: bg, wingL: wingL, wingR: wingR };
    }

    // =========================================================================
    // Rebuilt Pond World Builders (Uneven Shore, Clear Layered Water, Jetty, Boat, Ducks, Willows)
    // =========================================================================

    var POND_WATER_Y = 0.068;
    var POND_CENTER_Z = -0.22;

    function pondShoreScaleAtAngle(ang) {
      var w = 1.0
        + 0.085 * Math.cos(ang * 2.0 + 0.45)
        + 0.058 * Math.sin(ang * 3.0 - 0.72)
        + 0.042 * Math.cos(ang * 5.0 + 1.15)
        + 0.025 * Math.sin(ang * 7.0);
      return Math.max(0.86, Math.min(1.18, w));
    }

    function pondNormRadiusAt(x, z) {
      var dx = x;
      var dz = z - POND_CENTER_Z;
      var ang = Math.atan2(dz, dx);
      var s = pondShoreScaleAtAngle(ang);
      var rx = 6.55 * s;
      var rz = 4.55 * s;
      return Math.sqrt((dx * dx) / (rx * rx) + (dz * dz) / (rz * rz));
    }

    function pondShorePointAt(ang, scaleMul) {
      var s = pondShoreScaleAtAngle(ang) * (scaleMul || 1.0);
      return [Math.cos(ang) * 6.55 * s, POND_CENTER_Z + Math.sin(ang) * 4.55 * s];
    }

    function pondHeightAt(x, z) {
      var nr = pondNormRadiusAt(x, z);
      var distCenter = Math.sqrt(x * x + z * z);

      if (nr < 1.02) {
        // Clear recessed pond basin: deeper in middle (-0.62), shelving smoothly up to sunlit shoals at edges
        var bedMicro = (fbm2D(x * 0.42 + 2.1, z * 0.42 - 1.7) - 0.5) * 0.07;
        var deepBowl = -0.62 * (1.0 - smoothstepJS(0.18, 0.94, nr));
        var shoreShelf = lerp(-0.14, POND_WATER_Y + 0.02, smoothstepJS(0.76, 1.02, nr));
        return Math.min(shoreShelf, deepBowl) + bedMicro * (1.0 - smoothstepJS(0.84, 1.02, nr));
      }

      // Natural mossy earthen pond bank rising from water rim into rolling lakeside hills
      var bankProfile = smoothstepJS(1.00, 1.24, nr) * (1.0 - smoothstepJS(1.24, 1.75, nr) * 0.35);
      var frontSoft = z > 1.8 ? lerp(1.0, 0.52, smoothstepJS(1.8, 4.2, z)) : 1.0;
      var bankY = POND_WATER_Y + 0.02 + bankProfile * 0.28 * frontSoft;

      var backTaper = 1.0 - smoothstepJS(13.5, 21.5, -z);
      var outerRoll = (fbm2D(x * 0.12 + 5.3, z * 0.12 + 8.9) - 0.46) * 0.95
                    + Math.sin(x * 0.22) * Math.cos(z * 0.20) * 0.16;
      var outerBlend = smoothstepJS(1.12, 2.2, nr);

      var knollL = Math.exp(-((x + 8.4) * (x + 8.4) / 14.0 + (z + 4.4) * (z + 4.4) / 11.0)) * 1.45;
      var knollR = Math.exp(-((x - 8.6) * (x - 8.6) / 14.0 + (z + 4.0) * (z + 4.0) / 11.0)) * 1.40;
      var shoreBackRise = Math.exp(-Math.pow((-z - 9.8) / 4.8, 2.0)) * (1.10 + 0.70 * fbm2D(x * 0.09, 1.7)) * backTaper;

      return bankY + (outerRoll * backTaper + shoreBackRise + knollL + knollR) * outerBlend;
    }

    function isClearPondWaterSpot(x, z, margin) {
      var m = margin || 1.38;
      var slots = [
        [-3.35, 0.45], [-1.12, -0.45], [1.12, -0.45], [3.35, 0.45],
        [-1.12, 2.25], [1.18, 0.85], [-0.62, -0.95], [0.56, -2.72]
      ];
      for (var i = 0; i < slots.length; i++) {
        var dx = x - slots[i][0];
        var dz = z - slots[i][1];
        if (dx * dx + dz * dz < m * m) return false;
      }
      // Keep wooden jetty & bobbing boat cove clear (-4.2..-1.8, -4.5..-2.2)
      if (x > -4.25 && x < -1.80 && z > -4.55 && z < -2.20) return false;
      return true;
    }

    function createPondTerrainMesh() {
      var segs = 136;
      var geo = new THREE.PlaneGeometry(2, 2, segs, segs);
      geo.rotateX(-Math.PI * 0.5);
      var pos = geo.attributes.position;
      var uvs = geo.attributes.uv;
      var count = pos.count;

      for (var i = 0; i < count; i++) {
        var nx = pos.getX(i);
        var nz = pos.getZ(i);
        var sx = nx < 0 ? -1 : 1;
        var sz = nz < 0 ? -1 : 1;
        var ax = Math.abs(nx);
        var az = Math.abs(nz);
        var wx = sx * (ax * 13.5 + Math.pow(ax, 3.0) * 121.5);
        var wz = sz * (az * 13.5 + Math.pow(az, 3.0) * 121.5);
        var wy = pondHeightAt(wx, wz);
        pos.setXYZ(i, wx, wy, wz);
        uvs.setXY(i, wx * 0.16, wz * 0.16);
      }
      geo.computeVertexNormals();

      var norm = geo.attributes.normal;
      var colors = new Float32Array(count * 3);
      var cDeepBed = new THREE.Color(0x0f4959);
      var cMidBed = new THREE.Color(0x286962);
      var cShoalSand = new THREE.Color(0x9a8356);
      var cWetMud = new THREE.Color(0x4b3824);
      var cShoreSoil = new THREE.Color(0x6e5434);
      var cShoreGrass = new THREE.Color(0x237d35);
      var cSunGrass = new THREE.Color(0x3a9638);
      var cDeepMoss = new THREE.Color(0x195e2c);
      var cFarHaze = new THREE.Color(0x2d7656);
      var tmpC = new THREE.Color();

      for (var c = 0; c < count; c++) {
        var vx = pos.getX(c);
        var vy = pos.getY(c);
        var vz = pos.getZ(c);
        var vny = norm.getY(c);
        var nr = pondNormRadiusAt(vx, vz);
        var nPatch = fbm2D(vx * 0.25 + 6.2, vz * 0.25 - 4.1);

        if (nr < 1.04) {
          tmpC.copy(cDeepBed).lerp(cMidBed, smoothstepJS(0.25, 0.72, nr));
          tmpC.lerp(cShoalSand, smoothstepJS(0.70, 0.96, nr));
          tmpC.lerp(cWetMud, smoothstepJS(0.95, 1.04, nr));
        } else {
          tmpC.copy(cDeepMoss).lerp(cShoreGrass, smoothstepJS(0.25, 0.62, nPatch));
          tmpC.lerp(cSunGrass, smoothstepJS(0.55, 0.88, nPatch + Math.max(0, vy * 0.16)) * 0.75);
          var mudEdge = 1.0 - smoothstepJS(1.03, 1.18, nr);
          var slopeSoil = smoothstepJS(0.11, 0.30, 1.0 - clamp(vny, 0, 1));
          tmpC.lerp(cWetMud, mudEdge * 0.85);
          tmpC.lerp(cShoreSoil, slopeSoil * 0.72 * (1.0 - mudEdge * 0.5));
          var distC = Math.sqrt(vx * vx + vz * vz);
          tmpC.lerp(cFarHaze, smoothstepJS(24.0, 82.0, distC) * 0.55);
        }

        colors[c * 3] = tmpC.r;
        colors[c * 3 + 1] = tmpC.g;
        colors[c * 3 + 2] = tmpC.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      var tex = createNeutralDetailTexture();
      var mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: tex || null,
        roughness: 0.88,
        metalness: 0
      });
      var mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      return mesh;
    }

    function createPondWaterMesh() {
      var segs = 88;
      var rings = 22;
      var y0 = POND_WATER_Y;
      var d0 = Math.max(0.01, y0 - pondHeightAt(0, POND_CENTER_Z));
      var positions = [0, y0, POND_CENTER_Z];
      var uvs = [0.5, 0.5];
      var depths = [d0];
      var indices = [];

      for (var r = 1; r <= rings; r++) {
        var frac = r / rings;
        for (var s = 0; s < segs; s++) {
          var ang = (s / segs) * Math.PI * 2;
          var pt = pondShorePointAt(ang, frac * 1.035);
          var bedY = pondHeightAt(pt[0], pt[1]);
          var depth = Math.max(0.0, y0 - bedY);
          positions.push(pt[0], y0, pt[1]);
          uvs.push(0.5 + (pt[0] / 14.0), 0.5 + ((pt[1] - POND_CENTER_Z) / 10.0));
          depths.push(depth);
        }
      }

      for (var s0 = 0; s0 < segs; s0++) {
        var sn0 = (s0 + 1) % segs;
        indices.push(0, 1 + sn0, 1 + s0);
      }
      for (var rr = 1; rr < rings; rr++) {
        var rowA = 1 + (rr - 1) * segs;
        var rowB = 1 + rr * segs;
        for (var ss = 0; ss < segs; ss++) {
          var sn = (ss + 1) % segs;
          var a = rowA + ss, b = rowA + sn;
          var c = rowB + ss, d = rowB + sn;
          indices.push(a, b, d, a, d, c);
        }
      }

      var geo = new THREE.BufferGeometry();
      geo.setIndex(indices);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setAttribute('aDepth', new THREE.Float32BufferAttribute(depths, 1));
      geo.computeVertexNormals();

      var waterU = { uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(-0.42, 0.28, -0.86) } };
      pondShaderUniforms.push(waterU.uTime);

      var waterMat = new THREE.ShaderMaterial({
        uniforms: waterU,
        vertexShader: [
          'attribute float aDepth;',
          'varying vec2 vUv;',
          'varying float vDepth;',
          'varying vec3 vWorldPos;',
          'void main() {',
          '  vUv = uv;',
          '  vDepth = aDepth;',
          '  vec4 wp = modelMatrix * vec4(position, 1.0);',
          '  vWorldPos = wp.xyz;',
          '  gl_Position = projectionMatrix * viewMatrix * wp;',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uTime;',
          'uniform vec3 uSunDir;',
          'varying vec2 vUv;',
          'varying float vDepth;',
          'varying vec3 vWorldPos;',
          'void main() {',
          '  float depthN = clamp(vDepth / 0.65, 0.0, 1.0);',
          '  vec2 p = vWorldPos.xz;',
          '  float w1 = sin(p.x * 3.1 + p.y * 2.2 + uTime * 1.45);',
          '  float w2 = cos(p.x * 2.4 - p.y * 3.4 - uTime * 1.15);',
          '  float w3 = sin((p.x + p.y) * 5.2 + uTime * 2.2);',
          '  vec3 n = normalize(vec3((w1 + w3 * 0.5) * 0.06, 1.0, (w2 + w3 * 0.5) * 0.06));',
          '  vec3 viewDir = normalize(cameraPosition - vWorldPos);',
          '  float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 2.4);',
          '  vec3 halfDir = normalize(normalize(vec3(-0.4, 0.55, -0.7)) + viewDir);',
          '  float sunGlint = pow(max(dot(n, halfDir), 0.0), 36.0) * 0.45;',
          '  float caustics = pow((w1 * w2) * 0.5 + 0.5, 2.4) * (1.0 - depthN * 0.65) * 0.24;',
          '  vec3 shallowCol = vec3(0.46, 0.90, 0.95);',
          '  vec3 midCol = vec3(0.11, 0.72, 0.88);',
          '  vec3 deepCol = vec3(0.035, 0.34, 0.56);',
          '  vec3 waterCol = mix(shallowCol, midCol, smoothstep(0.0, 0.46, depthN));',
          '  waterCol = mix(waterCol, deepCol, smoothstep(0.42, 0.96, depthN));',
          '  vec3 reflectSky = mix(vec3(0.58, 0.85, 0.99), vec3(1.0, 0.95, 0.80), clamp(sunGlint * 1.8, 0.0, 1.0));',
          '  waterCol = mix(waterCol, reflectSky, clamp(fresnel * 0.52, 0.08, 0.55));',
          '  waterCol += vec3(0.85, 0.98, 1.0) * (caustics + sunGlint);',
          '  float shoreEdge = 1.0 - smoothstep(0.005, 0.075, vDepth);',
          '  float lapRipple = sin(vDepth * 55.0 - uTime * 2.8) * 0.5 + 0.5;',
          '  waterCol = mix(waterCol, vec3(0.92, 0.98, 1.0), shoreEdge * 0.38 * lapRipple);',
          '  float alpha = mix(0.36, 0.80, smoothstep(0.02, 0.85, depthN)) + fresnel * 0.14;',
          '  float edgeFade = smoothstep(0.0, 0.015, vDepth);',
          '  gl_FragColor = vec4(waterCol, clamp(alpha * edgeFade, 0.0, 0.90));',
          '}'
        ].join('\n'),
        transparent: true,
        depthWrite: false
      });

      var mesh = new THREE.Mesh(geo, waterMat);
      mesh.receiveShadow = true;
      return mesh;
    }

    function buildPondLayeredHills() {
      var hillLayers = [
        {
          // Near rolling pondside green hills dipping smoothly behind willow skyline
          halfSpan: 64, depth: 8.5, zCenter: -20.5, phase: 0.7,
          peakFreq: 3.4, baseH: 1.5, minH: 0.8, ampMain: 2.3, ampSub: 0.65, ampJitter: 0.6,
          sunSaddleDip: 0.62,
          rockLight: 0x358c3f, rockMid: 0x267536, rockDark: 0x1d5e2e,
          foothill: 0x237534, foothillStrength: 0.95,
          snowFraction: 0, peakCapStart: 99, snowColor: 0xffffff,
          haze: 0.10, roughness: 0.90
        },
        {
          // Mid sage-teal misty hills softening gently across morning lake vista
          halfSpan: 78, depth: 11.0, zCenter: -34.0, phase: 2.1,
          peakFreq: 3.8, baseH: 2.6, minH: 1.4, ampMain: 3.8, ampSub: 0.95, ampJitter: 0.9,
          sunSaddleDip: 0.68,
          rockLight: 0x3d8a6e, rockMid: 0x2d7463, rockDark: 0x246258,
          foothill: 0x2c785c, foothillStrength: 0.82,
          snowFraction: 0, peakCapStart: 99, snowColor: 0xffffff,
          haze: 0.36, roughness: 0.93
        },
        {
          // Far dreamy blue-hazed horizon hills
          halfSpan: 96, depth: 13.5, zCenter: -53.0, phase: 3.5,
          peakFreq: 4.2, baseH: 3.8, minH: 2.0, ampMain: 5.2, ampSub: 1.2, ampJitter: 1.1,
          sunSaddleDip: 0.72,
          rockLight: 0x5d8eb8, rockMid: 0x477ca8, rockDark: 0x386a96,
          foothill: 0x4c87a8, foothillStrength: 0.60,
          snowFraction: 0, peakCapStart: 99, snowColor: 0xffffff,
          haze: 0.64, roughness: 0.95
        }
      ];
      for (var i = 0; i < hillLayers.length; i++) {
        biomePropsGroup.add(createMountainRangeLayerMesh(hillLayers[i]));
      }
    }

    function createWillowTree(scale, hueVariant) {
      var wg = new THREE.Group();
      var s = scale || 1.0;
      var barkMat = smoothMat(0x633b20, 0.88);
      var darkLeafMat = smoothMat(hueVariant ? 0x217a34 : 0x1d7031, 0.80);
      var midLeafMat = smoothMat(hueVariant ? 0x3bb042 : 0x309c3b, 0.76);
      var tipLeafMat = smoothMat(hueVariant ? 0x6dd94c : 0x58c945, 0.74);

      // Gnarled curved main trunk + arched boughs
      var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.21 * s, 0.95 * s, 8), barkMat);
      trunk.position.set(0, 0.45 * s, 0);
      trunk.rotation.z = 0.08;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      wg.add(trunk);

      var boughs = [[0.24, 0.86, 0.08, -0.58], [-0.26, 0.82, -0.06, 0.56]];
      for (var b = 0; b < boughs.length; b++) {
        var bm = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * s, 0.095 * s, 0.62 * s, 7), barkMat);
        bm.position.set(boughs[b][0] * s, boughs[b][1] * s, boughs[b][2] * s);
        bm.rotation.z = boughs[b][3];
        bm.castShadow = true;
        wg.add(bm);
      }

      // Lush rounded weeping dome
      var domeGeo = new THREE.IcosahedronGeometry(1.0, 1);
      var canopyDomes = [
        [0, 1.32, 0, 0.56, 1.18, 0.82, midLeafMat],
        [-0.36, 1.16, 0.14, 0.36, 1.12, 0.80, darkLeafMat],
        [0.38, 1.18, -0.10, 0.36, 1.12, 0.80, darkLeafMat],
        [0.06, 1.54, 0.04, 0.34, 1.15, 0.72, tipLeafMat]
      ];
      for (var d = 0; d < canopyDomes.length; d++) {
        var cd = canopyDomes[d];
        var dm = new THREE.Mesh(domeGeo, cd[6]);
        dm.scale.set(cd[3] * cd[4] * s, cd[3] * cd[5] * s, cd[3] * cd[4] * s);
        dm.position.set(cd[0] * s, cd[1] * s, cd[2] * s);
        dm.castShadow = true;
        dm.receiveShadow = true;
        wg.add(dm);
      }

      // Graceful hanging willow leaf-curtain fronds (continuous overlapping foliage ribbons, no beads!)
      var frondCount = 14;
      var strandGeo = new THREE.ConeGeometry(0.052 * s, 0.88 * s, 5);
      strandGeo.scale(1.0, 1.0, 0.38);
      strandGeo.translate(0, -0.44 * s, 0);
      var subLeafGeo = new THREE.ConeGeometry(0.042 * s, 0.62 * s, 5);
      subLeafGeo.scale(1.0, 1.0, 0.42);
      subLeafGeo.translate(0, -0.31 * s, 0);

      for (var f = 0; f < frondCount; f++) {
        var ang = (f / frondCount) * Math.PI * 2 + 0.14;
        var rOut = (0.44 + (f % 3) * 0.09) * s;
        var fPivot = new THREE.Group();
        fPivot.position.set(Math.cos(ang) * rOut, (1.14 + (f % 2) * 0.10) * s, Math.sin(ang) * rOut);
        fPivot.rotation.set(Math.sin(ang) * 0.12, ang, -Math.cos(ang) * 0.12);

        var frondMain = new THREE.Mesh(strandGeo, f % 2 === 0 ? midLeafMat : tipLeafMat);
        frondMain.scale.set(1.0, 0.82 + (f % 3) * 0.18, 1.0);
        frondMain.rotation.x = Math.PI; // Tip hangs gracefully downward!
        frondMain.position.y = -0.78 * s * (0.82 + (f % 3) * 0.18);
        frondMain.castShadow = true;

        var frondSide = new THREE.Mesh(subLeafGeo, f % 2 === 0 ? tipLeafMat : darkLeafMat);
        frondSide.rotation.set(Math.PI, 0.5, 0.18);
        frondSide.position.set(0.04 * s, -0.52 * s, 0.03 * s);
        frondSide.castShadow = true;

        fPivot.add(frondMain, frondSide);
        wg.add(fPivot);
        pondWillowCurtains.push({ group: fPivot, phase: f * 0.52 + scale, amp: 0.068 });
      }
      return wg;
    }

    function buildPondJettyAndBoat() {
      // 1. Small weathered cedar jetty extending cleanly into open water between Algae & Shrimp
      var jetty = new THREE.Group();
      jetty.position.set(-3.65, 0, -4.15);
      jetty.rotation.y = 0.44;

      var timberMat = smoothMat(0x8c5933, 0.84);
      var darkTimberMat = smoothMat(0x704525, 0.86);
      var wetPostMat = smoothMat(0x4a2f1a, 0.62);

      // Horizontal stringer rails supporting deck at y = 0.22
      for (var st = -1; st <= 1; st += 2) {
        var beam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 1.85), darkTimberMat);
        beam.position.set(st * 0.34, 0.17, 0.86);
        beam.castShadow = true;
        jetty.add(beam);
      }

      // 8 Deck planks with cozy spacing and alternating cedar tones
      for (var p = 0; p < 8; p++) {
        var plank = new THREE.Mesh(
          new THREE.BoxGeometry(0.96, 0.048, 0.18),
          p % 2 === 0 ? timberMat : darkTimberMat
        );
        plank.position.set(((p % 3) - 1) * 0.012, 0.232, 0.08 + p * 0.225);
        plank.rotation.y = ((p % 2) - 0.5) * 0.02;
        plank.castShadow = true;
        plank.receiveShadow = true;
        jetty.add(plank);
      }

      // 6 Pilings standing firmly into pond bed
      var postXs = [-0.42, 0.42];
      var postZs = [0.22, 0.96, 1.66];
      for (var px = 0; px < postXs.length; px++) {
        for (var pz = 0; pz < postZs.length; pz++) {
          var height = (pz === 2) ? 0.92 : 0.72;
          var post = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.074, height, 8), timberMat);
          post.position.set(postXs[px], height * 0.5 - 0.36, postZs[pz]);
          post.castShadow = true;
          jetty.add(post);

          var wetRing = new THREE.Mesh(new THREE.CylinderGeometry(0.070, 0.074, 0.22, 8), wetPostMat);
          wetRing.position.set(postXs[px], 0.02, postZs[pz]);
          jetty.add(wetRing);
        }
      }

      // Warm miniature dockside post lantern at front-left jetty corner
      var lanternGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.048, 0.11, 8),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      lanternGlass.position.set(-0.42, 0.62, 1.66);
      var lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.065, 8), matteMat(0x334155));
      lanternCap.position.set(-0.42, 0.70, 1.66);
      jetty.add(lanternGlass, lanternCap);
      biomePropsGroup.add(jetty);

      // 2. Cheerful curved storybook wooden rowboat bobbing gently beside the jetty (cleanly between Algae & Shrimp!)
      var boatPivot = new THREE.Group();
      boatPivot.position.set(-2.45, POND_WATER_Y + 0.008, -2.62);
      boatPivot.rotation.y = -0.45;

      var boatOuterMat = smoothMat(0xf59e0b, 0.62); // Sunny marigold painted strake
      var boatHullWood = smoothMat(0x8d5730, 0.76);
      var boatTrimMat = smoothMat(0xfffbeb, 0.65);  // Warm cream gunwale lip

      // Sculpted smooth oval boat hull flush with cream gunwale rim
      var hullOuter = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 20, 12, 0, Math.PI * 2, Math.PI * 0.50, Math.PI * 0.50),
        boatOuterMat
      );
      hullOuter.scale.set(0.76, 0.50, 1.56);
      hullOuter.position.y = 0.145;
      hullOuter.castShadow = true;
      hullOuter.receiveShadow = true;
      boatPivot.add(hullOuter);

      var hullInnerFloor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.04, 16), boatHullWood);
      hullInnerFloor.scale.set(0.84, 1.0, 1.85);
      hullInnerFloor.position.y = 0.042;
      boatPivot.add(hullInnerFloor);

      var gunwale = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.036, 8, 24), boatTrimMat);
      gunwale.rotation.x = Math.PI * 0.5;
      gunwale.scale.set(0.76, 1.56, 0.85);
      gunwale.position.y = 0.145;
      gunwale.castShadow = true;
      boatPivot.add(gunwale);

      for (var bt = -1; bt <= 1; bt += 2) {
        var bench = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.032, 0.14), boatHullWood);
        bench.position.set(0, 0.115, bt * 0.22);
        bench.castShadow = true;
        boatPivot.add(bench);
      }

      // Cozy miniature wooden oar resting across the seats
      var oarShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.86, 6), timberMat);
      oarShaft.rotation.z = Math.PI * 0.5;
      oarShaft.rotation.y = 0.35;
      oarShaft.position.set(0.05, 0.145, 0.02);
      var oarBlade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.085), timberMat);
      oarBlade.position.set(0.38, 0.145, -0.10);
      oarBlade.rotation.y = 0.35;
      boatPivot.add(oarShaft, oarBlade);

      biomePropsGroup.add(boatPivot);
      pondBobbers.push({ group: boatPivot, baseY: POND_WATER_Y + 0.008, ampY: 0.020, ampRot: 0.042, phase: 0.2 });

      // Mooring rope connecting front jetty post cleanly to boat bow
      var ropeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.60, 0.28, -2.84),
        new THREE.Vector3(-2.58, 0.11, -3.02),
        new THREE.Vector3(-2.64, 0.20, -3.26)
      ]);
      var rope = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 10, 0.012, 5, false), smoothMat(0xd6b888, 0.85));
      biomePropsGroup.add(rope);
    }

    function createCartoonDuck(isMother) {
      var dg = new THREE.Group();
      var sc = isMother ? 1.0 : 0.54;
      var bodyMat = smoothMat(isMother ? 0xfff8e6 : 0xfde047, 0.72);
      var headMat = smoothMat(isMother ? 0x15803d : 0xfef08a, 0.66); // Classic mallard sheen for mom, bright fluff for ducklings
      var wingMat = smoothMat(isMother ? 0xb48a64 : 0xfacc15, 0.76);
      var billMat = smoothMat(0xf97316, 0.54);
      var eyeMat = smoothMat(0x0f172a, 0.2);

      var body = new THREE.Mesh(new THREE.SphereGeometry(0.16 * sc, 12, 10), bodyMat);
      body.scale.set(0.95, 0.78, 1.32);
      body.position.set(0, 0.09 * sc, 0);
      body.castShadow = true;
      dg.add(body);

      var tail = new THREE.Mesh(new THREE.ConeGeometry(0.065 * sc, 0.14 * sc, 7), wingMat);
      tail.position.set(0, 0.15 * sc, -0.20 * sc);
      tail.rotation.x = -0.82;
      dg.add(tail);

      if (isMother) {
        var collar = new THREE.Mesh(new THREE.TorusGeometry(0.072 * sc, 0.016 * sc, 6, 12), smoothMat(0xffffff, 0.7));
        collar.rotation.x = Math.PI * 0.5;
        collar.position.set(0, 0.19 * sc, 0.10 * sc);
        dg.add(collar);
      }

      var head = new THREE.Mesh(new THREE.SphereGeometry(0.092 * sc, 12, 10), headMat);
      head.position.set(0, 0.24 * sc, 0.11 * sc);
      head.castShadow = true;
      dg.add(head);

      var bill = new THREE.Mesh(new THREE.SphereGeometry(0.055 * sc, 8, 6), billMat);
      bill.scale.set(0.95, 0.45, 1.45);
      bill.position.set(0, 0.225 * sc, 0.205 * sc);
      dg.add(bill);

      for (var side = -1; side <= 1; side += 2) {
        var eye = new THREE.Mesh(new THREE.SphereGeometry(0.022 * sc, 7, 6), eyeMat);
        eye.position.set(side * 0.058 * sc, 0.265 * sc, 0.165 * sc);
        dg.add(eye);

        var wing = new THREE.Mesh(new THREE.SphereGeometry(0.095 * sc, 8, 7), wingMat);
        wing.scale.set(0.45, 0.65, 1.35);
        wing.position.set(side * 0.13 * sc, 0.11 * sc, -0.02 * sc);
        dg.add(wing);
      }
      return dg;
    }

    function createPondJumpingFish() {
      var fg = new THREE.Group();
      var bodyMat = smoothMat(0xfb923c, 0.44);
      var finMat = smoothMat(0xfecdd3, 0.52);
      var eyeMat = smoothMat(0x0f172a, 0.2);

      var body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bodyMat);
      body.scale.set(0.62, 0.85, 1.55);
      var tail = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.13, 6), finMat);
      tail.scale.set(0.28, 1.0, 1.0);
      tail.rotation.x = Math.PI * 0.5;
      tail.position.z = -0.18;
      var dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.10, 5), finMat);
      dorsal.position.set(0, 0.09, -0.02);
      dorsal.rotation.x = -0.45;
      var eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
      eyeL.position.set(0.05, 0.025, 0.09);
      var eyeR = eyeL.clone();
      eyeR.position.x = -0.05;
      fg.add(body, tail, dorsal, eyeL, eyeR);
      return fg;
    }

    function buildPondShoreGrassAndMossyRocks() {
      // 1. Dense InstancedMesh grass along uneven pond shoreline banks
      if (typeof THREE.InstancedMesh === 'function') {
        var blades = 3;
        var segs = 3;
        var positions = [], normals = [], colors = [], uvs = [], indices = [];
        var vOff = 0;
        for (var b = 0; b < blades; b++) {
          var bAng = (b / blades) * Math.PI * 2 + 0.3;
          var bx = Math.cos(bAng) * 0.04, bz = Math.sin(bAng) * 0.04;
          var dx = Math.cos(bAng + 0.2), dz = Math.sin(bAng + 0.2);
          var px = -dz, pz = dx;
          var bh = 0.28 + (b % 2) * 0.08;
          for (var s = 0; s <= segs; s++) {
            var t = s / segs;
            var w = 0.036 * (1.0 - t * 0.90);
            var curve = t * t * 0.095;
            positions.push(bx + dx * curve - px * w, bh * t, bz + dz * curve - pz * w);
            positions.push(bx + dx * curve + px * w, bh * t, bz + dz * curve + pz * w);
            normals.push(dx * 0.25, 0.94, dz * 0.25, dx * 0.25, 0.94, dz * 0.25);
            var sh = lerp(0.74, 1.04, t);
            colors.push(sh, sh * 1.02, sh * 0.90, sh, sh * 1.02, sh * 0.90);
            uvs.push(0, t, 1, t);
            if (s < segs) {
              var r0 = vOff + s * 2;
              indices.push(r0, r0 + 1, r0 + 3, r0, r0 + 3, r0 + 2);
            }
          }
          vOff += (segs + 1) * 2;
        }
        var gGeo = new THREE.BufferGeometry();
        gGeo.setIndex(indices);
        gGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        gGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
        gGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        gGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

        var gWindU = { value: 0 };
        pondShaderUniforms.push(gWindU);
        var gMat = new THREE.MeshStandardMaterial({
          vertexColors: true, color: 0xffffff, roughness: 0.88, metalness: 0, side: THREE.DoubleSide
        });
        gMat.onBeforeCompile = function (shader) {
          shader.uniforms.uWindTime = gWindU;
          shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', [
            '#include <begin_vertex>',
            'vec4 gw = vec4(0.0, 0.0, 0.0, 1.0);',
            '#ifdef USE_INSTANCING',
            '  gw = instanceMatrix * gw;',
            '#endif',
            'float sm = uv.y * uv.y;',
            'float gus = sin(uWindTime * 2.0 + gw.x * 0.55 + gw.z * 0.45) * 0.13;',
            'transformed.x += gus * sm;',
            'transformed.z += gus * 0.4 * sm;'
          ].join('\n'));
          shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', [
            'vec3 normal = normalize(vNormal);',
            'normal = normalize(vec3(normal.x, abs(normal.y) + 0.35, normal.z));',
            'vec3 geometryNormal = normal;'
          ].join('\n'));
        };

        var maxGrass = 900;
        var inst = new THREE.InstancedMesh(gGeo, gMat, maxGrass);
        inst.receiveShadow = true;
        var dummy = new THREE.Object3D();
        var pal = [
          new THREE.Color(0x217a30), new THREE.Color(0x2d9435),
          new THREE.Color(0x43b038), new THREE.Color(0x1c692b)
        ];
        var placed = 0;
        for (var k = 0; k < 2600 && placed < maxGrass; k++) {
          var frac = (k + 0.5) / 2600;
          var rad = 4.2 + Math.pow(frac, 0.65) * 11.2;
          var ang = k * 2.3999632;
          var gx = Math.cos(ang) * rad * 1.18;
          var gz = Math.sin(ang) * rad * 0.85 - 0.3;
          if (pondNormRadiusAt(gx, gz) < 1.05) continue;
          if (gx > -4.1 && gx < -2.6 && gz > -4.7 && gz < -3.4) continue; // Keep jetty shore anchor clean
          var gy = pondHeightAt(gx, gz);
          if (gy > 2.0) continue;
          dummy.position.set(gx, gy - 0.015, gz);
          dummy.rotation.set(0, hash2D(gx, gz) * Math.PI * 2, (hash2D(gz, gx) - 0.5) * 0.14);
          var sc = 0.72 + hash2D(gx + 1.7, gz + 3.4) * 0.52;
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          inst.setMatrixAt(placed, dummy.matrix);
          if (typeof inst.setColorAt === 'function') inst.setColorAt(placed, pal[k % pal.length]);
          placed++;
        }
        inst.count = placed;
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        biomePropsGroup.add(inst);
      }

      // 2. Mossy Shore Rocks (CC0 Kenney boulders + soft mossy pillows) hugging shoreline coves
      var mossRockSpots = [
        [-6.15, 1.35, 1.12, 'rock_largeA.glb', 0x566475],
        [5.95, 1.45, 1.08, 'rock_largeB.glb', 0x5d6a7a],
        [-5.25, -3.55, 1.05, 'rock_largeD.glb', 0x4f5c6c],
        [5.15, -3.45, 1.06, 'rock_largeA.glb', 0x586575],
        [-6.95, -1.10, 0.96, 'rock_largeB.glb', 0x515f70],
        [6.85, -1.00, 0.98, 'rock_largeD.glb', 0x5a6878],
        [-3.65, -4.45, 0.85, 'rock_largeA.glb', 0x4f5c6d]
      ];
      var mossCapMat = smoothMat(0x2fa33d, 0.78);
      for (var rk = 0; rk < mossRockSpots.length; rk++) {
        var mr = mossRockSpots[rk];
        var my = pondHeightAt(mr[0], mr[1]);
        var rkSlot = new THREE.Group();
        rkSlot.position.set(mr[0], my - 0.04, mr[1]);
        rkSlot.rotation.y = rk * 1.15;
        var fb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38 * mr[2], 1), smoothMat(mr[4], 0.84));
        fb.scale.set(1.22, 0.72, 1.02);
        fb.position.y = 0.16 * mr[2];
        fb.castShadow = true;
        fb.receiveShadow = true;
        rkSlot.add(fb);
        biomePropsGroup.add(rkSlot);
        mountKenneyPropSlot(rkSlot, mr[3], mr[2], 0x35ab3e, null, true, mr[4]);

        // Soft emerald moss cushion crowning one corner of shoreline boulder
        var mossPad = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18 * mr[2], 1), mossCapMat);
        mossPad.scale.set(1.25, 0.44, 0.95);
        mossPad.position.set(mr[0] - 0.12 * mr[2], my + 0.24 * mr[2], mr[1] + 0.08 * mr[2]);
        biomePropsGroup.add(mossPad);
      }
    }

    function populatePondEnvironment() {
      // 1. Sculpted layered hillside horizon & uneven organic basin terrain
      buildPondLayeredHills();

      // 2. Clear optical depth water shader with shoreline foam, sky reflections & ripples
      var waterMesh = createPondWaterMesh();
      biomePropsGroup.add(waterMesh);

      // Submerged natural pond pebbles & sunken river stones visible through clear shallows
      var bedStoneMat = smoothMat(0x3b4856, 0.68);
      var bedSiltMat = smoothMat(0x4f4332, 0.88);
      var pebbleSpots = [
        [-4.25, 1.55, 0.19], [-2.15, 2.35, 0.17], [2.25, 2.25, 0.18], [4.35, 1.25, 0.20],
        [-3.95, -2.05, 0.20], [3.65, -2.25, 0.19], [-0.45, -3.55, 0.18], [1.95, -3.25, 0.18]
      ];
      for (var pbi = 0; pbi < pebbleSpots.length; pbi++) {
        var ps = pebbleSpots[pbi];
        var pby = pondHeightAt(ps[0], ps[1]);
        var pbl = new THREE.Mesh(new THREE.DodecahedronGeometry(ps[2], 0), pbi % 2 === 0 ? bedStoneMat : bedSiltMat);
        pbl.scale.set(1.25, 0.28, 0.95);
        pbl.rotation.y = pbi * 0.9;
        pbl.position.set(ps[0], pby + 0.004, ps[1]);
        pbl.receiveShadow = true;
        biomePropsGroup.add(pbl);
      }

      // 3. Landmark: Weathered Wooden Jetty + Bobbing Boat moored at back-left cove
      buildPondJettyAndBoat();

      // 4. Concentric Surface Ripples around platforms, jetty boat & coves
      var rippleSpots = [
        [-3.35, 0.45, 0.90], [-1.12, -0.45, 0.88], [1.12, -0.45, 0.90], [3.35, 0.45, 0.88],
        [-2.45, -2.62, 0.72], [2.55, -2.05, 0.56], [-0.35, -3.55, 0.56], [2.28, -3.15, 0.62]
      ];
      for (var rp = 0; rp < rippleSpots.length; rp++) {
        var rMat = new THREE.MeshBasicMaterial({
          color: 0xe6f9ff, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false
        });
        var rRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.30, 24), rMat);
        rRing.rotation.x = -Math.PI * 0.5;
        rRing.position.set(rippleSpots[rp][0], POND_WATER_Y + 0.008, rippleSpots[rp][1]);
        biomePropsGroup.add(rRing);
        waterRipples.push({ mesh: rRing, mat: rMat, baseScale: rippleSpots[rp][2] * 1.85, phase: rp * 0.75 });
      }

      // 5. Lily Pads in varied sizes + Multi-petal PINK and WHITE lotus flowers (clear of platforms!)
      var lilyPadMatA = smoothMat(0x279c3b, 0.52);
      var lilyPadMatB = smoothMat(0x36b544, 0.48);
      var lotusPinkOut = smoothMat(0xff729f, 0.46);
      var lotusPinkIn = smoothMat(0xffb8cf, 0.44);
      var lotusWhiteOut = smoothMat(0xffffff, 0.42);
      var lotusWhiteIn = smoothMat(0xfffbeb, 0.40);
      var lotusGold = smoothMat(0xfacc15, 0.45);

      var padClusters = [
        // [x, z, radius, flowerType: 'none'|'pink'|'white']
        [-5.15, -1.65, 0.44, 'pink'], [-5.55, -1.25, 0.24, 'none'], [-4.72, -2.02, 0.28, 'white'],
        [4.85, -1.55, 0.46, 'white'], [5.35, -1.18, 0.25, 'none'], [4.42, -1.95, 0.30, 'pink'],
        [-4.55, 1.85, 0.40, 'white'], [-4.98, 1.55, 0.22, 'none'],
        [4.55, 1.75, 0.42, 'pink'], [4.95, 1.38, 0.24, 'white'],
        [0.08, 2.55, 0.38, 'pink'], [-0.38, 2.75, 0.21, 'none'], [0.55, 2.42, 0.27, 'white'],
        [-2.75, 2.35, 0.34, 'white'], [2.85, 2.25, 0.36, 'pink'],
        [3.35, -2.55, 0.38, 'white'], [3.82, -2.35, 0.22, 'none']
      ];
      for (var lp = 0; lp < padClusters.length; lp++) {
        var lc = padClusters[lp];
        if (!isClearPondWaterSpot(lc[0], lc[1], 1.35)) continue;
        var pGrp = new THREE.Group();
        pGrp.position.set(lc[0], POND_WATER_Y + 0.005, lc[1]);
        pGrp.rotation.y = lp * 1.15;

        var padMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(lc[2], lc[2] * 0.94, 0.024, 18, 1, false, 0.24, Math.PI * 1.82),
          lp % 2 === 0 ? lilyPadMatA : lilyPadMatB
        );
        padMesh.receiveShadow = true;
        pGrp.add(padMesh);

        if (lc[3] !== 'none') {
          var isWhite = lc[3] === 'white';
          var outM = isWhite ? lotusWhiteOut : lotusPinkOut;
          var inM = isWhite ? lotusWhiteIn : lotusPinkIn;
          var fl = new THREE.Group();
          fl.position.set(0.02, 0.022, -0.02);
          fl.scale.setScalar(0.85 + lc[2] * 0.45);
          var stm = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), lotusGold);
          stm.position.y = 0.036;
          fl.add(stm);
          for (var pt = 0; pt < 7; pt++) {
            var pa = (pt / 7) * Math.PI * 2;
            var op = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 6), outM);
            op.scale.set(0.62, 0.38, 1.42);
            op.position.set(Math.sin(pa) * 0.072, 0.022, Math.cos(pa) * 0.072);
            op.rotation.set(0.32, pa, 0);
            var ip = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 6), inM);
            ip.scale.set(0.58, 0.44, 1.28);
            ip.position.set(Math.sin(pa + 0.45) * 0.048, 0.048, Math.cos(pa + 0.45) * 0.048);
            ip.rotation.set(0.62, pa + 0.45, 0);
            fl.add(op, ip);
          }
          pGrp.add(fl);
        }
        biomePropsGroup.add(pGrp);
        pondBobbers.push({ group: pGrp, baseY: POND_WATER_Y + 0.005, ampY: 0.008, ampRot: 0.018, phase: lp * 0.85 });
      }

      // 6. Swaying Tall Reeds, Iris Blades & Cattails along the natural uneven shoreline edges
      var reedMat = smoothMat(0x257c30, 0.72);
      var cattailHeadMat = smoothMat(0x5c3317, 0.78);
      var pondBladeMat = smoothMat(0x3ba83c, 0.70);
      pondBladeMat.side = THREE.DoubleSide;
      var pondBladeGeo = createSceneBladeGeometry(0.62, 0.056, 0.16);
      var reedGeo = new THREE.CylinderGeometry(0.021, 0.031, 0.96, 7);
      reedGeo.translate(0, 0.48, 0);
      var tipGeo = new THREE.CapsuleGeometry(0.042, 0.17, 4, 8);

      var reedAngles = [
        -2.75, -2.55, -2.18, -1.92, -1.35, -1.05, -0.78, -0.45, -0.18,
        0.16, 0.42, 0.88, 2.25, 2.68, 2.95
      ];
      for (var ra = 0; ra < reedAngles.length; ra++) {
        var rPt = pondShorePointAt(reedAngles[ra], 1.01);
        var rxp = rPt[0], rzp = rPt[1];
        if (!isClearPondWaterSpot(rxp, rzp, 1.35)) continue;
        var ryp = pondHeightAt(rxp, rzp);
        for (var st = 0; st < 2; st++) {
          var sx = rxp + (st - 0.5) * 0.24;
          var sz = rzp + (ra % 2 === 0 ? 0.12 : -0.12) * st;
          var sy = pondHeightAt(sx, sz);
          var stalk = new THREE.Mesh(reedGeo, reedMat);
          stalk.position.set(sx, sy - 0.03, sz);
          var head = new THREE.Mesh(tipGeo, cattailHeadMat);
          head.position.y = 0.82;
          stalk.add(head);
          stalk.castShadow = true;
          biomePropsGroup.add(stalk);
          swayBlades.push({ mesh: stalk, x: sx, z: sz, phase: ra * 0.6 + st * 0.4, baseRotZ: (st - 0.5) * 0.06, amp: 0.095 });
        }
        for (var bl = 0; bl < 4; bl++) {
          var bx = rxp + ((bl % 2) - 0.5) * 0.28;
          var bz = rzp + (bl > 1 ? 0.18 : -0.18);
          var by = pondHeightAt(bx, bz);
          var blade = new THREE.Mesh(pondBladeGeo, pondBladeMat);
          blade.position.set(bx, by - 0.02, bz);
          blade.rotation.y = ra * 0.9 + bl * 1.4;
          biomePropsGroup.add(blade);
          swayBlades.push({ mesh: blade, x: bx, z: bz, phase: ra + bl * 0.5, baseRotZ: 0.05, amp: 0.12 });
        }
      }

      // 7. Dense Shore Grass + Mossy Rocks along banks
      buildPondShoreGrassAndMossyRocks();

      // 8. Background Weeping Willows + Varied Lakeside Foliage Trees & Shrubs
      var willowSpecs = [
        [-6.15, -5.25, 1.42, 0],
        [-7.85, -2.35, 1.32, 1],
        [-0.75, -6.55, 1.38, 1],
        [5.95, -4.95, 1.45, 0],
        [8.05, -2.05, 1.34, 1],
        [-10.4, -7.2, 1.55, 0],
        [10.8, -6.8, 1.52, 1]
      ];
      for (var wl = 0; wl < willowSpecs.length; wl++) {
        var ws = willowSpecs[wl];
        var wy = pondHeightAt(ws[0], ws[1]);
        var wTree = createWillowTree(ws[2], ws[3]);
        wTree.position.set(ws[0], wy - 0.04, ws[1]);
        wTree.rotation.y = wl * 1.1;
        biomePropsGroup.add(wTree);
        swayTrees.push({ group: wTree, phase: wl * 0.75, amp: 0.020 });
      }

      // Accent leafy cluster trees & lakeside bushes framing far outer banks
      var accentTrees = [
        [-4.2, -6.8, 1.25, 0], [3.6, -6.4, 1.30, 2], [-9.2, 1.2, 1.22, 1], [9.4, 1.0, 1.24, 3]
      ];
      for (var at = 0; at < accentTrees.length; at++) {
        var ad = accentTrees[at];
        var ay = pondHeightAt(ad[0], ad[1]);
        var aTr = createStylizedLeafClusterTree(ad[2], ad[3]);
        aTr.position.set(ad[0], ay - 0.04, ad[1]);
        biomePropsGroup.add(aTr);
        swayTrees.push({ group: aTr, phase: at * 0.9, amp: 0.022 });
      }

      var lakeBushes = [
        [-6.55, -3.55, 1.08, 0x268834], [6.65, -3.45, 1.06, 0x2b8f38],
        [-4.35, -5.85, 1.12, 0x359c3c], [3.65, -5.55, 1.10, 0x2d943a],
        [-7.65, 2.15, 1.05, 0x2f913d], [7.85, 1.95, 1.06, 0x258235]
      ];
      for (var lbi = 0; lbi < lakeBushes.length; lbi++) {
        var lb = lakeBushes[lbi];
        var lby = pondHeightAt(lb[0], lb[1]);
        var lbMesh = createStylizedLeafBush(lb[2], lb[3]);
        lbMesh.position.set(lb[0], lby - 0.03, lb[1]);
        biomePropsGroup.add(lbMesh);
        swayTrees.push({ group: lbMesh, phase: lbi * 0.85, amp: 0.026 });
      }

      // 9. Soft Morning Mist drifting serenely across back shoreline & under willows
      var pondMistGeo = new THREE.PlaneGeometry(3.2, 1.45);
      var pondMistSpots = [
        [-4.2, 0.48, -5.0], [-2.2, 0.50, -4.6], [0.4, 0.48, -5.2], [3.0, 0.50, -4.8],
        [5.2, 0.48, -4.2], [-6.2, 0.52, -3.2], [6.4, 0.50, -2.6], [-1.2, 0.54, -6.2]
      ];
      for (var pm = 0; pm < pondMistSpots.length; pm++) {
        var pmPos = pondMistSpots[pm];
        var pMistU = { uTime: { value: pm * 0.8 }, uOpacity: { value: 0.34 } };
        pondShaderUniforms.push(pMistU.uTime);
        var pmMat = new THREE.ShaderMaterial({
          uniforms: pMistU,
          vertexShader: [
            'varying vec2 vUv;',
            'void main() {',
            '  vUv = uv;',
            '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
            '}'
          ].join('\n'),
          fragmentShader: [
            'uniform float uTime;',
            'uniform float uOpacity;',
            'varying vec2 vUv;',
            'void main() {',
            '  vec2 p = vUv - vec2(0.5);',
            '  float d = length(vec2(p.x * 1.4, p.y * 2.1));',
            '  float wisp = 0.82 + 0.18 * sin(p.x * 7.0 + uTime * 0.55) * cos(p.y * 6.0 - uTime * 0.45);',
            '  float alpha = exp(-d * d * 3.0) * (1.0 - smoothstep(0.45, 1.0, d)) * uOpacity * wisp;',
            '  gl_FragColor = vec4(0.92, 0.97, 1.0, alpha);',
            '}'
          ].join('\n'),
          transparent: true,
          depthWrite: false
        });
        var pmMesh = new THREE.Mesh(pondMistGeo, pmMat);
        pmMesh.position.set(pmPos[0], pmPos[1], pmPos[2]);
        biomePropsGroup.add(pmMesh);
        pondMistPuffs.push({ mesh: pmMesh, baseX: pmPos[0], baseY: pmPos[1], baseZ: pmPos[2], phase: pm * 0.95 });
      }

      // 10. Wildlife: Duck Family swimming in clear back-right cove, Jumping Fish, Dragonflies, Butterflies, Birds
      var momDuck = createCartoonDuck(true);
      biomePropsGroup.add(momDuck);
      pondDuckFamily.push({
        group: momDuck, isMother: true, lag: 0,
        cx: 2.30, cz: -3.10, rx: 0.68, rz: 0.28, spd: 0.34, scale: 1.0
      });
      for (var dk = 0; dk < 3; dk++) {
        var duckling = createCartoonDuck(false);
        biomePropsGroup.add(duckling);
        pondDuckFamily.push({
          group: duckling, isMother: false, lag: (dk + 1) * 0.46,
          cx: 2.30, cz: -3.10, rx: 0.68, rz: 0.28, spd: 0.34, scale: 1.0
        });
      }

      var jumpFishSpots = [
        { x: 2.45, z: -2.05, cycle: 5.4, phase: 0.6 },
        { x: -0.35, z: -3.55, cycle: 6.2, phase: 3.1 }
      ];
      for (var jf = 0; jf < jumpFishSpots.length; jf++) {
        var jfs = jumpFishSpots[jf];
        var jfMesh = createPondJumpingFish();
        jfMesh.visible = false;
        biomePropsGroup.add(jfMesh);
        pondJumpingFish.push({
          group: jfMesh, baseX: jfs.x, baseZ: jfs.z, cycle: jfs.cycle, phase: jfs.phase,
          arcDir: jf === 0 ? -1 : 1
        });
      }

      // Small splash droplet burst pool for jumping pond fish
      if (typeof THREE.InstancedMesh === 'function') {
        var psGeo = new THREE.IcosahedronGeometry(0.042, 0);
        var psMat = new THREE.MeshBasicMaterial({ color: 0xeff9ff, transparent: true, opacity: 0.88 });
        pondSplashInstanced = new THREE.InstancedMesh(psGeo, psMat, 16);
        pondSplashInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        biomePropsGroup.add(pondSplashInstanced);
        for (var psIdx = 0; psIdx < 16; psIdx++) {
          var fishRef = pondJumpingFish[psIdx < 8 ? 0 : 1];
          var sAng = ((psIdx % 8) / 8) * Math.PI * 2;
          pondSplashEvents.push({
            fish: fishRef,
            vx: Math.cos(sAng) * (0.48 + (psIdx % 3) * 0.14),
            vy: 1.35 + (psIdx % 4) * 0.18,
            vz: Math.sin(sAng) * (0.48 + (psIdx % 3) * 0.14)
          });
        }
      }

      var dfSpecs = [
        { cx: -4.55, cy: 1.25, cz: 1.25, rx: 1.05, rz: 0.65, spd: 1.05, wingHex: 0xe0f2fe, bodyHex: 0x06b6d4 },
        { cx: 4.65, cy: 1.32, cz: 1.15, rx: 0.98, rz: 0.68, spd: 0.94, wingHex: 0xfef08a, bodyHex: 0x22c55e },
        { cx: -2.45, cy: 1.55, cz: -3.25, rx: 1.15, rz: 0.58, spd: 1.12, wingHex: 0xfce7f3, bodyHex: 0x3b82f6 },
        { cx: 2.55, cy: 1.48, cz: -3.15, rx: 1.10, rz: 0.60, spd: 0.98, wingHex: 0xe0f2fe, bodyHex: 0x10b981 }
      ];
      for (var df = 0; df < dfSpecs.length; df++) {
        var dfs = dfSpecs[df];
        var dObj = createDragonfly(dfs.wingHex, dfs.bodyHex);
        biomePropsGroup.add(dObj.root);
        dragonflies.push({
          ctrl: dObj, cx: dfs.cx, cy: dfs.cy, cz: dfs.cz,
          rx: dfs.rx, rz: dfs.rz, speed: dfs.spd, phase: df * 1.55
        });
      }

      var bfSpecs = [
        { cx: -5.15, cy: 0.95, cz: -1.45, rx: 0.85, rz: 0.55, spd: 0.86, col: 0xff7b1c },
        { cx: 4.85, cy: 0.98, cz: -1.40, rx: 0.85, rz: 0.52, spd: 0.82, col: 0xf43f5e },
        { cx: -4.25, cy: 1.10, cz: 1.95, rx: 0.80, rz: 0.50, spd: 0.90, col: 0xfacc15 },
        { cx: 4.35, cy: 1.05, cz: 1.85, rx: 0.82, rz: 0.50, spd: 0.84, col: 0xa855f7 }
      ];
      for (var pbf = 0; pbf < bfSpecs.length; pbf++) {
        var bfs = bfSpecs[pbf];
        var bfly = createButterfly(bfs.col);
        biomePropsGroup.add(bfly.root);
        butterflies.push({
          ctrl: bfly, cx: bfs.cx, cy: bfs.cy, cz: bfs.cz,
          rx: bfs.rx, rz: bfs.rz, speed: bfs.spd, phase: pbf * 1.65
        });
      }

      var pondBirdSpecs = [
        { cx: 1.8, cy: 6.3, cz: -20.0, rx: 4.4, spd: 0.40, scale: 0.90 },
        { cx: -2.4, cy: 6.8, cz: -23.0, rx: 4.8, spd: 0.36, scale: 0.86 }
      ];
      for (var pbIdx = 0; pbIdx < pondBirdSpecs.length; pbIdx++) {
        var pbr = createSkyBird(pondBirdSpecs[pbIdx].scale);
        biomePropsGroup.add(pbr.root);
        flyingBirds.push({
          ctrl: pbr, cx: pondBirdSpecs[pbIdx].cx, cy: pondBirdSpecs[pbIdx].cy, cz: pondBirdSpecs[pbIdx].cz,
          rx: pondBirdSpecs[pbIdx].rx, spd: pondBirdSpecs[pbIdx].spd, phase: pbIdx * 2.4
        });
      }
    }

    // =========================================================================
    // Rebuilt Forest World Builders (Layered Pines & Ancient Trees, Moss/Soil/Stream, Hollow Tree & Bridge, Life)
    // =========================================================================

    var FOREST_STREAM_CTRL = [
      [-14.5, -3.40],
      [-6.8, -2.85],
      [-3.9, -3.10],
      [-2.15, -3.65],
      [0.65, -4.42],
      [3.55, -3.55],
      [6.4, -2.70],
      [14.5, -2.60]
    ];
    var FOREST_PATH_CTRL = [
      [-5.85, 2.75],
      [-3.05, 1.56],
      [-1.30, 1.06],
      [0.42, 1.52],
      [2.28, 2.34],
      [5.50, 3.25]
    ];
    var FOREST_BRIDGE_PATH_CTRL = [
      [-2.65, -2.15],
      [-2.35, -2.95],
      [-2.15, -3.65],
      [-1.55, -4.65],
      [0.35, -5.30],
      [1.85, -5.55]
    ];
    var FOREST_STREAM_SAMPLES = sampleCatmull2D(FOREST_STREAM_CTRL, 8);
    var FOREST_PATH_SAMPLES = sampleCatmull2D(FOREST_PATH_CTRL, 8);
    var FOREST_BRIDGE_PATH_SAMPLES = sampleCatmull2D(FOREST_BRIDGE_PATH_CTRL, 6);
    var FOREST_WATER_Y = 0.115;

    function forestHeightAt(x, z) {
      var padProt = grasslandPadProtection(x, z);
      var distCenter = Math.sqrt(x * x + z * z);

      var roll = (fbm2D(x * 0.14 + 3.2, z * 0.14 - 6.8) - 0.46) * 0.68
               + Math.sin(x * 0.22 - 0.4) * Math.cos(z * 0.20 + 0.5) * 0.12;
      roll *= (1.0 - padProt * 0.94);

      var backTaper = 1.0 - smoothstepJS(14.0, 22.5, -z);
      var perimeterMask = smoothstepJS(5.8, 14.8, distCenter) * (1.0 - smoothstepJS(55.0, 110.0, distCenter));
      var midRidge = Math.exp(-Math.pow((-z - 13.0) / 5.0, 2.0)) * (1.15 + 0.62 * fbm2D(x * 0.08, 4.9));
      var bigHills = (fbm2D(x * 0.055 + 9.2, z * 0.055 + 2.4) * 1.20 * perimeterMask + midRidge) * (0.28 + 0.72 * backTaper);
      var knollL = Math.exp(-((x + 8.6) * (x + 8.6) / 14.5 + (z + 4.8) * (z + 4.8) / 12.0)) * 1.18;
      var knollR = Math.exp(-((x - 8.8) * (x - 8.8) / 14.5 + (z + 4.4) * (z + 4.4) / 12.0)) * 1.18;
      var hollowRise = Math.exp(-((x - 2.2) * (x - 2.2) / 5.2 + (z + 6.25) * (z + 6.25) / 2.8)) * 0.18;

      var y = roll * (0.34 + 0.66 * backTaper) + bigHills + knollL + knollR + hollowRise;

      // Keep wide gentle mossy apron along creek banks so clear brook water is plainly visible from low & high angles!
      var sInfo = distToPolyline2D(x, z, FOREST_STREAM_SAMPLES);
      var bankApron = 1.0 - smoothstepJS(0.80, 2.35, sInfo.dist);
      y = lerp(y, Math.min(y, FOREST_WATER_Y + 0.045), bankApron * 0.88);

      // Recessed clear woodland creek channel
      var streamHalfW = 0.78;
      var streamCarve = 1.0 - smoothstepJS(streamHalfW * 0.42, streamHalfW + 0.34, sInfo.dist);
      var bedTarget = FOREST_WATER_Y - 0.34;
      y = lerp(y, Math.min(y, bedTarget), streamCarve);

      // Gently sunken foreground soil path & hollow-tree bridge path
      var pInfo = distToPolyline2D(x, z, FOREST_PATH_SAMPLES);
      var bpInfo = distToPolyline2D(x, z, FOREST_BRIDGE_PATH_SAMPLES);
      var pathIndent = Math.max(
        1.0 - smoothstepJS(0.22, 0.65, pInfo.dist),
        (1.0 - smoothstepJS(0.20, 0.56, bpInfo.dist)) * smoothstepJS(0.85, 1.25, sInfo.dist)
      );
      y -= pathIndent * 0.036 * (1.0 - streamCarve);

      if (padProt > 0.72) {
        y = lerp(y, 0.015, smoothstepJS(0.72, 0.98, padProt));
      }
      return y;
    }

    function isClearForForestClearing(px, pz, margin) {
      var m = margin || 1.48;
      for (var i = 0; i < GRASS_PAD_ZONES.length; i++) {
        var dx = px - GRASS_PAD_ZONES[i][0];
        var dz = pz - GRASS_PAD_ZONES[i][1];
        if (dx * dx + dz * dz < m * m) return false;
      }
      var sDist = distToPolyline2D(px, pz, FOREST_STREAM_SAMPLES).dist;
      if (sDist < 1.02) return false;
      if (Math.abs(px + 2.15) < 1.25 && Math.abs(pz + 3.65) < 1.25) return false;
      if (Math.abs(px - 2.20) < 1.45 && Math.abs(pz + 6.25) < 1.45) return false;
      return true;
    }

    function createForestTerrainMesh() {
      var segs = 136;
      var geo = new THREE.PlaneGeometry(2, 2, segs, segs);
      geo.rotateX(-Math.PI * 0.5);
      var pos = geo.attributes.position;
      var uvs = geo.attributes.uv;
      var count = pos.count;

      for (var i = 0; i < count; i++) {
        var nx = pos.getX(i);
        var nz = pos.getZ(i);
        var sx = nx < 0 ? -1 : 1;
        var sz = nz < 0 ? -1 : 1;
        var ax = Math.abs(nx);
        var az = Math.abs(nz);
        var wx = sx * (ax * 13.5 + Math.pow(ax, 3.0) * 121.5);
        var wz = sz * (az * 13.5 + Math.pow(az, 3.0) * 121.5);
        var wy = forestHeightAt(wx, wz);
        pos.setXYZ(i, wx, wy, wz);
        uvs.setXY(i, wx * 0.16, wz * 0.16);
      }
      geo.computeVertexNormals();

      var norm = geo.attributes.normal;
      var colors = new Float32Array(count * 3);
      var cDeepMoss = new THREE.Color(0x11451c);
      var cGladeGreen = new THREE.Color(0x216b29);
      var cSunFern = new THREE.Color(0x33862f);
      var cHumusSoil = new THREE.Color(0x5c3f26);
      var cPathSoil = new THREE.Color(0x966b43);
      var cPathEdge = new THREE.Color(0x6e4e2e);
      var cStreamBed = new THREE.Color(0x3b3d30);
      var cBankPebble = new THREE.Color(0x7c684b);
      var cFarMist = new THREE.Color(0x2b6254);
      var tmpC = new THREE.Color();

      for (var c = 0; c < count; c++) {
        var vx = pos.getX(c);
        var vy = pos.getY(c);
        var vz = pos.getZ(c);
        var vny = norm.getY(c);
        var patchN = fbm2D(vx * 0.26 + 4.3, vz * 0.26 - 2.9);
        var humusN = fbm2D(vx * 0.34 - 7.1, vz * 0.34 + 6.4);

        tmpC.copy(cDeepMoss).lerp(cGladeGreen, smoothstepJS(0.24, 0.58, patchN));
        tmpC.lerp(cSunFern, smoothstepJS(0.55, 0.85, patchN + Math.max(0, vy * 0.12)) * 0.65);

        // Woodland humus & pine-needle earth patches beneath canopy & steeper slopes
        var backDark = smoothstepJS(-1.5, -8.5, vz) * 0.34;
        tmpC.lerp(cDeepMoss, backDark);
        var slopeSoil = smoothstepJS(0.24, 0.50, 1.0 - clamp(vny, 0, 1));
        tmpC.lerp(cHumusSoil, Math.max(slopeSoil * 0.58, smoothstepJS(0.70, 0.90, humusN) * 0.34));

        // Sunken woodland dirt footpath + hollow-tree bridge approach path
        var pInfo = distToPolyline2D(vx, vz, FOREST_PATH_SAMPLES);
        var bpInfo = distToPolyline2D(vx, vz, FOREST_BRIDGE_PATH_SAMPLES);
        var minPathD = Math.min(pInfo.dist, bpInfo.dist);
        var pathEdgeMix = 1.0 - smoothstepJS(0.26, 0.68, minPathD);
        var pathCoreMix = 1.0 - smoothstepJS(0.16, 0.40, minPathD);
        tmpC.lerp(cPathEdge, pathEdgeMix * 0.88);
        tmpC.lerp(cPathSoil, pathCoreMix * 0.92);

        // Recessed stream pebble shoals & creek bed
        var sInfo = distToPolyline2D(vx, vz, FOREST_STREAM_SAMPLES);
        var nearCreek = 1.0 - smoothstepJS(0.55, 1.02, sInfo.dist);
        var submerged = 1.0 - smoothstepJS(0.42, 0.78, sInfo.dist);
        tmpC.lerp(cBankPebble, nearCreek * 0.78);
        tmpC.lerp(cStreamBed, submerged * 0.94);

        // Distant woodland mist fade
        var distC = Math.sqrt(vx * vx + vz * vz);
        tmpC.lerp(cFarMist, smoothstepJS(22.0, 82.0, distC) * 0.62);

        colors[c * 3] = tmpC.r;
        colors[c * 3 + 1] = tmpC.g;
        colors[c * 3 + 2] = tmpC.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      var tex = createNeutralDetailTexture();
      var mat = new THREE.MeshStandardMaterial({
        vertexColors: true, map: tex || null, roughness: 0.90, metalness: 0
      });
      var mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      return mesh;
    }

    function createForestStreamMesh() {
      var pts = FOREST_STREAM_SAMPLES;
      var positions = [], uvs = [], indices = [];
      for (var i = 0; i < pts.length; i++) {
        var t = i / (pts.length - 1);
        var p = pts[i];
        var pPrev = pts[Math.max(0, i - 1)];
        var pNext = pts[Math.min(pts.length - 1, i + 1)];
        var tx = pNext[0] - pPrev[0], tz = pNext[1] - pPrev[1];
        var len = Math.sqrt(tx * tx + tz * tz) || 1;
        var nx = -tz / len, nz = tx / len;
        var halfW = 0.84 + Math.sin(t * Math.PI * 2.5) * 0.08;
        for (var s = 0; s <= 4; s++) {
          var u = s / 4;
          var off = (u - 0.5) * 2.0 * halfW;
          positions.push(p[0] + nx * off, FOREST_WATER_Y, p[1] + nz * off);
          uvs.push(u, t * 5.0);
        }
      }
      for (var r = 0; r < pts.length - 1; r++) {
        for (var c = 0; c < 4; c++) {
          var a = r * 5 + c, b = a + 1, d = a + 5, e = d + 1;
          indices.push(a, b, d, b, e, d);
        }
      }
      var geo = new THREE.BufferGeometry();
      geo.setIndex(indices);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.computeVertexNormals();

      var creekU = { uTime: { value: 0 } };
      forestShaderUniforms.push(creekU.uTime);
      var mat = new THREE.ShaderMaterial({
        uniforms: creekU,
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: [
          'uniform float uTime;',
          'varying vec2 vUv;',
          'void main() {',
          '  float edgeD = abs(vUv.x - 0.5) * 2.0;',
          '  float flow = vUv.y * 2.8 - uTime * 2.2;',
          '  float streak = sin(flow + sin(vUv.x * 8.0) * 1.2) * 0.5 + 0.5;',
          '  float glint = pow(sin(vUv.y * 6.0 - uTime * 3.1 + vUv.x * 9.0) * 0.5 + 0.5, 4.0);',
          '  float bankFoam = smoothstep(0.66, 0.95, edgeD + sin(vUv.y * 12.0 - uTime * 1.7) * 0.08);',
          '  vec3 col = mix(vec3(0.08, 0.60, 0.86), vec3(0.32, 0.90, 0.99), streak * 0.60 + glint * 0.45);',
          '  col = mix(col, vec3(0.94, 0.99, 1.0), clamp(bankFoam * 0.80 + glint * 0.34, 0.0, 1.0));',
          '  float alpha = mix(0.88, 0.97, streak * 0.4) * (1.0 - smoothstep(0.92, 1.0, edgeD));',
          '  gl_FragColor = vec4(col, alpha);',
          '}'
        ].join('\n'),
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false
      });
      var mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      return mesh;
    }

    function buildForestHazySkyline() {
      var layers = [
        {
          // Mid-depth rolling spruce ridge with deep lush woodland greens
          halfSpan: 68, depth: 10.0, zCenter: -21.5, phase: 0.9,
          peakFreq: 6.2, baseH: 1.85, minH: 0.9, ampMain: 2.0, ampSub: 0.85, ampJitter: 0.45,
          sunSaddleDip: 0.65,
          rockLight: 0x19522e, rockMid: 0x124024, rockDark: 0x0d301b,
          foothill: 0x185629, foothillStrength: 0.96,
          snowFraction: 0, peakCapStart: 99, snowColor: 0xffffff,
          haze: 0.24, roughness: 0.94
        },
        {
          // Far misty sage-emerald forested ridge receding softly
          halfSpan: 86, depth: 13.0, zCenter: -36.0, phase: 2.3,
          peakFreq: 5.5, baseH: 2.7, minH: 1.4, ampMain: 2.8, ampSub: 1.05, ampJitter: 0.55,
          sunSaddleDip: 0.70,
          rockLight: 0x326e68, rockMid: 0x265b5b, rockDark: 0x1c484c,
          foothill: 0x2c665d, foothillStrength: 0.90,
          snowFraction: 0, peakCapStart: 99, snowColor: 0xffffff,
          haze: 0.46, roughness: 0.95
        },
        {
          // Horizon soft hazy blue-teal woodland hills melting gently into sky
          halfSpan: 102, depth: 15.0, zCenter: -54.0, phase: 3.8,
          peakFreq: 4.4, baseH: 3.5, minH: 1.8, ampMain: 3.4, ampSub: 1.15, ampJitter: 0.55,
          sunSaddleDip: 0.72,
          rockLight: 0x4f8ca4, rockMid: 0x3e7693, rockDark: 0x316280,
          foothill: 0x45829a, foothillStrength: 0.80,
          snowFraction: 0, peakCapStart: 99, snowColor: 0xffffff,
          haze: 0.66, roughness: 0.96
        }
      ];
      for (var i = 0; i < layers.length; i++) {
        biomePropsGroup.add(createMountainRangeLayerMesh(layers[i]));
      }
    }

    function createStylizedAncientTree(scale, depthShade) {
      var tg = new THREE.Group();
      var s = scale || 1.0;
      // depthShade 0 = rich deep dark foreground oak, 1 = mid woodland, 2 = misty cool far tree
      var palSet = [
        [0x0c3816, 0x154f1f, 0x236e27, 0x472a16],
        [0x246b45, 0x327d53, 0x459462, 0x5e422c],
        [0x437e76, 0x538f86, 0x69a398, 0x6e5d4f]
      ];
      var p = palSet[depthShade || 0];
      var barkMat = smoothMat(p[3], 0.88);
      var lDark = smoothMat(p[0], 0.84);
      var lMid = smoothMat(p[1], 0.80);
      var lTop = smoothMat(p[2], 0.78);

      var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.25 * s, 1.05 * s, 8), barkMat);
      trunk.position.y = 0.50 * s;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      tg.add(trunk);

      // Sprawling surface roots gripping the mossy earth
      for (var r = 0; r < 4; r++) {
        var ra = (r / 4) * Math.PI * 2 + 0.35;
        var rootC = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ra) * 0.14 * s, 0.24 * s, Math.sin(ra) * 0.14 * s),
          new THREE.Vector3(Math.cos(ra) * 0.32 * s, 0.08 * s, Math.sin(ra) * 0.32 * s),
          new THREE.Vector3(Math.cos(ra) * 0.48 * s, -0.02 * s, Math.sin(ra) * 0.48 * s)
        ]);
        var rm = new THREE.Mesh(new THREE.TubeGeometry(rootC, 6, 0.055 * s, 6, false), barkMat);
        rm.castShadow = true;
        tg.add(rm);
      }

      // Sculpted layered ancient oak canopy pillows
      var puffGeo = new THREE.IcosahedronGeometry(1.0, 1);
      var canopy = new THREE.Group();
      canopy.position.y = 0.96 * s;
      var clusters = [
        [0, 0.38, 0, 0.54, 1.16, 0.86, lDark],
        [-0.38, 0.26, 0.16, 0.38, 1.12, 0.84, lMid],
        [0.40, 0.28, 0.14, 0.39, 1.12, 0.84, lMid],
        [0.06, 0.28, -0.36, 0.37, 1.08, 0.84, lDark],
        [-0.20, 0.58, 0.08, 0.35, 1.10, 0.82, lTop],
        [0.22, 0.56, -0.04, 0.34, 1.08, 0.82, lTop],
        [0.0, 0.72, 0.0, 0.32, 1.14, 0.78, lTop]
      ];
      for (var c = 0; c < clusters.length; c++) {
        var cp = clusters[c];
        var m = new THREE.Mesh(puffGeo, cp[6]);
        m.scale.set(cp[3] * cp[4] * s, cp[3] * cp[5] * s, cp[3] * cp[4] * s);
        m.position.set(cp[0] * s, cp[1] * s, cp[2] * s);
        m.castShadow = true;
        m.receiveShadow = true;
        canopy.add(m);
      }
      tg.add(canopy);
      return tg;
    }

    function buildGiantHollowTree() {
      // Landmark Giant Ancient Hollow Tree on right-mid bank facing center meadow & bridge!
      var hx = 2.20, hz = -6.25;
      var hy = forestHeightAt(hx, hz);
      var hg = new THREE.Group();
      hg.position.set(hx, hy - 0.04, hz);
      var hYaw = -0.26;
      hg.rotation.y = hYaw;

      var barkMat = smoothMat(0x5a361d, 0.88);
      var barkDarkMat = smoothMat(0x3f2311, 0.90);
      var innerShadowMat = new THREE.MeshBasicMaterial({ color: 0x160904 });
      var mossMat = smoothMat(0x237a2c, 0.80);

      // Smooth continuous hollow trunk flowing cleanly into rounded upper bole without front crossing seams
      var leftPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.44, 2.35, 10), barkMat);
      leftPillar.position.set(-0.36, 1.12, 0.06);
      leftPillar.rotation.z = -0.05;
      leftPillar.castShadow = true;
      leftPillar.receiveShadow = true;

      var rightPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.44, 2.35, 10), barkMat);
      rightPillar.position.set(0.36, 1.12, 0.06);
      rightPillar.rotation.z = 0.05;
      rightPillar.castShadow = true;
      rightPillar.receiveShadow = true;

      var backTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.68, 2.55, 14), barkMat);
      backTrunk.position.set(0, 1.24, -0.42);
      backTrunk.castShadow = true;
      backTrunk.receiveShadow = true;

      var archLintel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.21, 8, 16, Math.PI), barkMat);
      archLintel.position.set(0, 1.02, 0.16);
      archLintel.castShadow = true;

      var upperCore = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 1.55, 14), barkMat);
      upperCore.position.set(0, 2.28, -0.10);
      upperCore.castShadow = true;

      // Deep arched wooden hollow opening with soft amber ground bounce & hanging brass fairy-lantern cleanly visible in front
      var doorChamber = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 1.14, 12), innerShadowMat);
      doorChamber.scale.set(1.0, 1.0, 0.64);
      doorChamber.position.set(0, 0.57, 0.10);

      var archInteriorDomed = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), innerShadowMat);
      archInteriorDomed.scale.set(0.95, 1.02, 0.58);
      archInteriorDomed.position.set(0, 1.06, 0.10);

      var warmFloorGlow = new THREE.Mesh(
        new THREE.CircleGeometry(0.35, 14),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.48 })
      );
      warmFloorGlow.rotation.x = -Math.PI * 0.5;
      warmFloorGlow.position.set(0, 0.06, 0.34);

      // Cute mini brass fairy-lantern hanging visibly in the upper-right arch opening
      var lanternBracket = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.16, 6), barkDarkMat);
      lanternBracket.rotation.z = Math.PI * 0.38;
      lanternBracket.position.set(0.24, 1.06, 0.34);
      var lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.050, 7), barkDarkMat);
      lanternCap.position.set(0.18, 1.04, 0.36);
      var lanternOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 8, 7),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
      );
      lanternOrb.position.set(0.18, 0.98, 0.36);

      // Cozy threshold step sitting cleanly in front of doorway arch
      var threshStone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.44, 0.50, 0.08, 12),
        smoothMat(0x5b6776, 0.84)
      );
      threshStone.scale.set(1.12, 1.0, 0.70);
      threshStone.position.set(0, 0.02, 0.45);
      threshStone.receiveShadow = true;

      hg.add(leftPillar, rightPillar, backTrunk, archLintel, upperCore, doorChamber, archInteriorDomed, warmFloorGlow, lanternBracket, lanternCap, lanternOrb, threshStone);

      // 6 massive gnarled buttress roots snapping cleanly down into exact world ground terrain height!
      var cosY = Math.cos(hYaw);
      var sinY = Math.sin(hYaw);
      var rootDirs = [
        [-0.50, 0.64, 0.24, -1.28, 0.88, 0.16],
        [0.50, 0.64, 0.24, 1.30, 0.85, 0.16],
        [-0.62, 0.54, -0.20, -1.52, -0.50, 0.15],
        [0.62, 0.54, -0.20, 1.54, -0.46, 0.15],
        [-0.38, 0.46, -0.62, -0.88, -1.36, 0.14],
        [0.38, 0.46, -0.62, 0.90, -1.34, 0.14]
      ];
      for (var rs = 0; rs < rootDirs.length; rs++) {
        var rd = rootDirs[rs];
        var ex = rd[3], ez = rd[4];
        // Rotate local tip X/Z by hYaw to query true terrain elevation at each root's world foot
        var wTipX = hx + ex * cosY + ez * sinY;
        var wTipZ = hz - ex * sinY + ez * cosY;
        var localEndY = (forestHeightAt(wTipX, wTipZ) - (hy - 0.04)) - 0.08;
        var midX = (rd[0] + ex) * 0.52;
        var midZ = (rd[2] + ez) * 0.52;
        var wMidX = hx + midX * cosY + midZ * sinY;
        var wMidZ = hz - midX * sinY + midZ * cosY;
        var localMidY = Math.max(localEndY + 0.14, (forestHeightAt(wMidX, wMidZ) - (hy - 0.04)) + 0.10);

        var rc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(rd[0], rd[1], rd[2]),
          new THREE.Vector3(midX, localMidY, midZ),
          new THREE.Vector3(ex, localEndY, ez)
        ]);
        var rootMesh = new THREE.Mesh(new THREE.TubeGeometry(rc, 9, rd[5], 7, false), barkMat);
        rootMesh.castShadow = true;
        rootMesh.receiveShadow = true;
        hg.add(rootMesh);

        // Snug mossy boulder cushion seated flush at the ground pocket beside alternate roots
        if (rs % 2 === 0) {
          var pocketMoss = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), mossMat);
          pocketMoss.scale.set(1.25, 0.55, 1.05);
          pocketMoss.position.set(ex * 0.78, localEndY + 0.06, ez * 0.78 + 0.12);
          hg.add(pocketMoss);
        }
      }

      // Gnarled spreading limbs & broad multi-shade ancient leafy crown
      var branchAngles = [-0.85, 0.85, -0.25, 0.35];
      for (var b = 0; b < 4; b++) {
        var bAng = branchAngles[b];
        var limb = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 1.35, 7), barkDarkMat);
        limb.position.set(Math.sin(bAng) * 0.58, 2.75, (b < 2 ? 0.18 : -0.24));
        limb.rotation.z = -bAng * 0.65;
        limb.rotation.x = (b < 2 ? 0.22 : -0.22);
        limb.castShadow = true;
        hg.add(limb);
      }

      var cDark = smoothMat(0x165a24, 0.82);
      var cMid = smoothMat(0x288531, 0.78);
      var cTop = smoothMat(0x4cb83a, 0.74);
      var crownGeo = new THREE.IcosahedronGeometry(1.0, 1);
      var crownPuffs = [
        [0, 3.35, 0, 1.15, 1.25, 0.78, cDark],
        [-0.95, 3.10, 0.30, 0.78, 1.15, 0.76, cMid],
        [0.98, 3.12, 0.25, 0.80, 1.15, 0.76, cMid],
        [-0.25, 3.12, -0.78, 0.76, 1.10, 0.78, cDark],
        [0.45, 3.10, -0.72, 0.72, 1.10, 0.76, cDark],
        [-0.55, 3.68, 0.18, 0.68, 1.15, 0.74, cTop],
        [0.56, 3.70, 0.10, 0.66, 1.15, 0.74, cTop],
        [0.02, 3.92, -0.05, 0.65, 1.20, 0.72, cTop]
      ];
      for (var cp = 0; cp < crownPuffs.length; cp++) {
        var kf = crownPuffs[cp];
        var cm = new THREE.Mesh(crownGeo, kf[6]);
        cm.scale.set(kf[3] * kf[4], kf[3] * kf[5], kf[3] * kf[4]);
        cm.position.set(kf[0], kf[1], kf[2]);
        cm.castShadow = true;
        cm.receiveShadow = true;
        hg.add(cm);
      }

      biomePropsGroup.add(hg);
      swayTrees.push({ group: hg, phase: 0.4, amp: 0.008 });
    }

    function buildForestWoodenBridge() {
      // Cozy arched wooden bridge spanning the woodland creek at (-2.15, -3.65) with clear water underneath!
      var bg = new THREE.Group();
      var bx = -2.15, bz = -3.65;
      bg.position.set(bx, 0, bz);
      bg.rotation.y = -0.18;

      var woodA = smoothMat(0x824f29, 0.84);
      var woodB = smoothMat(0x633a1d, 0.86);
      var postMat = smoothMat(0x4f2c15, 0.84);

      // 4 sturdy timber bridge pilings driven into the creek channel beneath the stringers
      for (var pxSide = -1; pxSide <= 1; pxSide += 2) {
        for (var pzBay = -1; pzBay <= 1; pzBay += 2) {
          var piling = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.62, 7), postMat);
          piling.position.set(pxSide * 0.42, 0.02, pzBay * 0.72);
          piling.castShadow = true;
          bg.add(piling);
        }
      }

      // 9 arched deck planks lifted cleanly above FOREST_WATER_Y so sparkling blue brook is visible below!
      for (var i = 0; i < 9; i++) {
        var u = (i / 8) * 2.0 - 1.0; // [-1, 1]
        var zPlank = u * 0.98;
        var yArch = 0.21 + (1.0 - u * u) * 0.31;
        var slopeX = -u * 0.30;
        var plank = new THREE.Mesh(
          new THREE.BoxGeometry(1.04, 0.055, 0.19),
          i % 2 === 0 ? woodA : woodB
        );
        plank.position.set(0, yArch, zPlank);
        plank.rotation.x = slopeX;
        plank.castShadow = true;
        plank.receiveShadow = true;
        bg.add(plank);
      }

      // Curved under-stringer arch beams + vertical side posts + curved wooden handrails
      for (var sx = -1; sx <= 1; sx += 2) {
        var stringerCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx * 0.44, 0.14, -1.02),
          new THREE.Vector3(sx * 0.44, 0.46, 0.0),
          new THREE.Vector3(sx * 0.44, 0.14, 1.02)
        ]);
        var strMesh = new THREE.Mesh(new THREE.TubeGeometry(stringerCurve, 12, 0.048, 6, false), woodB);
        strMesh.castShadow = true;
        bg.add(strMesh);

        var railCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx * 0.48, 0.56, -0.94),
          new THREE.Vector3(sx * 0.48, 0.86, 0.0),
          new THREE.Vector3(sx * 0.48, 0.56, 0.94)
        ]);
        var railMesh = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 12, 0.036, 6, false), woodA);
        railMesh.castShadow = true;
        bg.add(railMesh);

        for (var pz = -1; pz <= 1; pz++) {
          var postY = pz === 0 ? 0.49 : 0.24;
          var postH = pz === 0 ? 0.78 : 0.66;
          var post = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, postH, 7), postMat);
          post.position.set(sx * 0.48, postY, pz * 0.86);
          post.castShadow = true;
          bg.add(post);
        }
      }
      biomePropsGroup.add(bg);
    }

    function createCartoonSquirrel(scale) {
      var sg = new THREE.Group();
      var s = scale || 1.0;
      var furMat = smoothMat(0xd96b27, 0.72);
      var bellyMat = smoothMat(0xfef3c7, 0.74);
      var earTipMat = smoothMat(0x9a3412, 0.74);
      var acornMat = smoothMat(0x78350f, 0.76);
      var eyeMat = smoothMat(0x0f172a, 0.20);

      // Plump seated torso + cream chest
      var body = new THREE.Mesh(new THREE.SphereGeometry(0.14 * s, 12, 10), furMat);
      body.scale.set(0.92, 1.15, 0.96);
      body.position.set(0, 0.14 * s, 0);
      body.castShadow = true;
      var belly = new THREE.Mesh(new THREE.SphereGeometry(0.105 * s, 10, 8), bellyMat);
      belly.scale.set(0.84, 0.96, 0.65);
      belly.position.set(0, 0.13 * s, 0.068 * s);
      sg.add(body, belly);

      // Friendly head + tufted ears + shiny cartoon eyes + holding tiny acorn
      var headGroup = new THREE.Group();
      headGroup.position.set(0, 0.29 * s, 0.04 * s);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.105 * s, 12, 10), furMat);
      head.scale.set(1.06, 0.96, 1.04);
      head.castShadow = true;
      var nose = new THREE.Mesh(new THREE.SphereGeometry(0.022 * s, 7, 6), eyeMat);
      nose.position.set(0, -0.01 * s, 0.105 * s);
      headGroup.add(head, nose);
      for (var side = -1; side <= 1; side += 2) {
        var ear = new THREE.Mesh(new THREE.ConeGeometry(0.032 * s, 0.08 * s, 6), earTipMat);
        ear.position.set(side * 0.065 * s, 0.095 * s, -0.01 * s);
        ear.rotation.z = -side * 0.18;
        var eye = new THREE.Mesh(new THREE.SphereGeometry(0.024 * s, 8, 7), eyeMat);
        eye.position.set(side * 0.052 * s, 0.025 * s, 0.082 * s);
        var shine = new THREE.Mesh(new THREE.SphereGeometry(0.008 * s, 5, 5), smoothMat(0xffffff, 0.1));
        shine.position.set(side * 0.056 * s, 0.032 * s, 0.102 * s);
        headGroup.add(ear, eye, shine);
      }
      sg.add(headGroup);

      // Tiny acorn held in paws
      var acorn = new THREE.Mesh(new THREE.SphereGeometry(0.042 * s, 8, 7), acornMat);
      acorn.scale.set(0.88, 1.15, 0.88);
      acorn.position.set(0, 0.16 * s, 0.135 * s);
      sg.add(acorn);

      // Fluffy S-curved bushy tail pivot that wags joyfully
      var tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.10 * s, -0.09 * s);
      var tailSpecs = [
        [0, 0.06, -0.06, 0.072],
        [0, 0.16, -0.10, 0.090],
        [0, 0.27, -0.07, 0.098],
        [0, 0.34, 0.01, 0.078]
      ];
      for (var t = 0; t < tailSpecs.length; t++) {
        var tp = tailSpecs[t];
        var puff = new THREE.Mesh(new THREE.SphereGeometry(tp[3] * s, 9, 8), furMat);
        puff.position.set(tp[0] * s, tp[1] * s, tp[2] * s);
        puff.castShadow = true;
        tailPivot.add(puff);
      }
      sg.add(tailPivot);

      return { group: sg, head: headGroup, tail: tailPivot };
    }

    function buildForestFloorInstancedGrass() {
      if (typeof THREE.InstancedMesh !== 'function') return;
      var blades = 3, segs = 3, positions = [], normals = [], colors = [], uvs = [], indices = [], vOff = 0;
      for (var b = 0; b < blades; b++) {
        var bAng = (b / blades) * Math.PI * 2 + 0.32;
        var bx = Math.cos(bAng) * 0.04, bz = Math.sin(bAng) * 0.04;
        var dx = Math.cos(bAng + 0.2), dz = Math.sin(bAng + 0.2);
        var px = -dz, pz = dx;
        var bh = 0.26 + (b % 2) * 0.07;
        for (var s = 0; s <= segs; s++) {
          var t = s / segs;
          var w = 0.034 * (1.0 - t * 0.90);
          var curve = t * t * 0.09;
          positions.push(bx + dx * curve - px * w, bh * t, bz + dz * curve - pz * w);
          positions.push(bx + dx * curve + px * w, bh * t, bz + dz * curve + pz * w);
          normals.push(dx * 0.25, 0.94, dz * 0.25, dx * 0.25, 0.94, dz * 0.25);
          var sh = lerp(0.72, 1.02, t);
          colors.push(sh, sh * 1.02, sh * 0.88, sh, sh * 1.02, sh * 0.88);
          uvs.push(0, t, 1, t);
          if (s < segs) {
            var r0 = vOff + s * 2;
            indices.push(r0, r0 + 1, r0 + 3, r0, r0 + 3, r0 + 2);
          }
        }
        vOff += (segs + 1) * 2;
      }
      var gGeo = new THREE.BufferGeometry();
      gGeo.setIndex(indices);
      gGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      gGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      gGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      gGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

      var gWindU = { value: 0 };
      forestShaderUniforms.push(gWindU);
      var gMat = new THREE.MeshStandardMaterial({
        vertexColors: true, color: 0xffffff, roughness: 0.90, metalness: 0, side: THREE.DoubleSide
      });
      gMat.onBeforeCompile = function (shader) {
        shader.uniforms.uWindTime = gWindU;
        shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          'vec4 fw = vec4(0.0, 0.0, 0.0, 1.0);',
          '#ifdef USE_INSTANCING',
          '  fw = instanceMatrix * fw;',
          '#endif',
          'float sm = uv.y * uv.y;',
          'float gus = sin(uWindTime * 1.85 + fw.x * 0.55 + fw.z * 0.45) * 0.11;',
          'transformed.x += gus * sm;',
          'transformed.z += gus * 0.4 * sm;'
        ].join('\n'));
        shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', [
          'vec3 normal = normalize(vNormal);',
          'normal = normalize(vec3(normal.x, abs(normal.y) + 0.35, normal.z));',
          'vec3 geometryNormal = normal;'
        ].join('\n'));
      };

      var maxGrass = 1050;
      var inst = new THREE.InstancedMesh(gGeo, gMat, maxGrass);
      inst.receiveShadow = true;
      var dummy = new THREE.Object3D();
      var pal = [
        new THREE.Color(0x195e23), new THREE.Color(0x247829),
        new THREE.Color(0x318c2e), new THREE.Color(0x144f1d)
      ];
      var placed = 0;
      for (var k = 0; k < 2800 && placed < maxGrass; k++) {
        var frac = (k + 0.5) / 2800;
        var rad = 0.85 + Math.pow(frac, 0.62) * 14.0;
        var ang = k * 2.3999632;
        var gx = Math.cos(ang) * rad * 1.15;
        var gz = Math.sin(ang) * rad * 0.85 - 1.0;
        if (!isClearForForestClearing(gx, gz, 1.05)) continue;
        if (distToPolyline2D(gx, gz, FOREST_PATH_SAMPLES).dist < 0.48) continue;
        if (distToPolyline2D(gx, gz, FOREST_BRIDGE_PATH_SAMPLES).dist < 0.45) continue;
        var gy = forestHeightAt(gx, gz);
        if (gy > 2.2) continue;
        dummy.position.set(gx, gy - 0.015, gz);
        dummy.rotation.set(0, hash2D(gx, gz) * Math.PI * 2, (hash2D(gz, gx) - 0.5) * 0.14);
        var sc = 0.72 + hash2D(gx + 2.1, gz + 5.4) * 0.50;
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        inst.setMatrixAt(placed, dummy.matrix);
        if (typeof inst.setColorAt === 'function') inst.setColorAt(placed, pal[k % pal.length]);
        placed++;
      }
      inst.count = placed;
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      biomePropsGroup.add(inst);
    }

    function populateForestEnvironment() {
      // 1. Far hazy woodland treeline & mountain ridges
      buildForestHazySkyline();

      // 2. Winding Forest Brook + Arched Wooden Bridge + Giant Ancient Hollow Tree
      biomePropsGroup.add(createForestStreamMesh());
      buildForestWoodenBridge();
      buildGiantHollowTree();

      var creekRipplePts = [[-4.25, -3.12, 0.38], [-0.75, -3.98, 0.38], [2.55, -3.92, 0.40], [5.10, -3.05, 0.36]];
      for (var crp = 0; crp < creekRipplePts.length; crp++) {
        var crMat = new THREE.MeshBasicMaterial({
          color: 0xe0f2fe, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false
        });
        var crMesh = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 18), crMat);
        crMesh.rotation.x = -Math.PI * 0.5;
        crMesh.position.set(creekRipplePts[crp][0], FOREST_WATER_Y + 0.008, creekRipplePts[crp][1]);
        biomePropsGroup.add(crMesh);
        waterRipples.push({ mesh: crMesh, mat: crMat, baseScale: creekRipplePts[crp][2] * 2.1, phase: crp * 1.3 });
      }

      // Small rounded stream-edge pebbles along the mossy banks so the winding creek shoreline reads clearly
      var pebbleMat = smoothMat(0x64748b, 0.84);
      var pebbleSpots = [
        [-4.85, -3.90, 0.16], [-3.45, -2.30, 0.14], [-0.95, -3.15, 0.15],
        [0.85, -3.55, 0.17], [3.65, -2.75, 0.16], [4.95, -3.70, 0.15], [2.75, -4.65, 0.15]
      ];
      for (var pb = 0; pb < pebbleSpots.length; pb++) {
        var pbs = pebbleSpots[pb];
        var pby = forestHeightAt(pbs[0], pbs[1]);
        var pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(pbs[2], 1), pebbleMat);
        pebble.scale.set(1.35, 0.58, 1.05);
        pebble.position.set(pbs[0], pby + 0.015, pbs[1]);
        pebble.rotation.y = pb * 0.9;
        pebble.receiveShadow = true;
        biomePropsGroup.add(pebble);
      }

      // 3. Dense moss-floor sedge grass
      buildForestFloorInstancedGrass();

      // 4. Tall Pines & Broad Old Trees in distinct depth layers (deep dark in front, hazy misty far away)
      var forestTreeSpecs = [
        // Front / Clearing Rim (dark deep forest spruce & ancient oak greens)
        [-6.35, -4.75, 2.55, 0x0d3b17, 'tree_pineTallA_detailed.glb', 0],
        [-4.55, -6.45, 2.75, 0x10471c, 'tree_pineTallC_detailed.glb', 0],
        [-1.35, -6.95, 1.36, 0x134a1f, null, 0],
        [-3.45, -6.85, 1.25, 0x0f3f19, null, 0],
        [4.95, -5.85, 2.65, 0x0d3b17, 'tree_pineTallA_detailed.glb', 0],
        [6.85, -4.55, 1.38, 0x134a1f, null, 0],
        [-8.65, -2.05, 1.32, 0x10471c, null, 0],
        [8.75, -1.95, 2.55, 0x0d3b17, 'tree_pineTallC_detailed.glb', 0],
        [-9.25, 0.95, 1.26, 0x154d21, null, 0],
        [9.45, 0.85, 2.45, 0x12471d, 'tree_pineTallA_detailed.glb', 0],
        // Mid Woodland Layer (softer cool woodland sage greens)
        [-11.8, -7.2, 2.90, 0x2d7355, 'tree_pineTallA_detailed.glb', 1],
        [11.8, -6.8, 2.90, 0x2d7355, 'tree_pineTallC_detailed.glb', 1],
        [-7.55, -11.4, 1.56, 0x317a5c, null, 1],
        [-0.35, -11.8, 3.05, 0x2a6e52, 'tree_pineTallA_detailed.glb', 1],
        [7.85, -11.2, 1.52, 0x2e7558, null, 1],
        // Far Misty Canopy Layer (cool teal-blue aerial haze)
        [-15.2, -14.8, 3.45, 0x4f8e8d, 'tree_pineTallA_detailed.glb', 2],
        [-5.2, -16.2, 3.55, 0x569698, 'tree_pineTallC_detailed.glb', 2],
        [5.2, -16.0, 3.50, 0x4f8e8d, 'tree_pineTallA_detailed.glb', 2],
        [15.4, -14.6, 3.45, 0x569698, 'tree_pineTallC_detailed.glb', 2]
      ];
      for (var tIdx = 0; tIdx < forestTreeSpecs.length; tIdx++) {
        var td = forestTreeSpecs[tIdx];
        var tx = td[0], tz = td[1];
        var ty = forestHeightAt(tx, tz);
        var trGrp = new THREE.Group();
        trGrp.position.set(tx, ty - 0.04, tz);
        trGrp.rotation.y = tIdx * 1.1;

        if (td[4]) {
          trGrp.add(createTallForestPine(td[2] * 0.56, td[3]));
          mountKenneyPropSlot(trGrp, td[4], td[2], td[3], td[5] === 2 ? 0x5c4a3f : 0x4d311d, false, null);
        } else {
          trGrp.add(createStylizedAncientTree(td[2], td[5]));
        }
        biomePropsGroup.add(trGrp);
        swayTrees.push({ group: trGrp, phase: tIdx * 0.68, amp: 0.018 + (tIdx % 3) * 0.004 });
      }

      // 5. Crisp individual soft Golden Canopy Light Beams filtering diagonally from top-left sun across darker spruce
      var beamTex = createSunBeamTexture();
      if (beamTex) {
        var beamSpecs = [
          { x: -4.2, y: 2.9, z: -4.4, w: 1.25, h: 10.6, rz: 0.44, op: 0.34 },
          { x: -1.4, y: 3.1, z: -4.8, w: 1.45, h: 11.2, rz: 0.44, op: 0.36 },
          { x: 1.15, y: 3.0, z: -5.0, w: 1.40, h: 11.0, rz: 0.44, op: 0.35 },
          { x: 3.85, y: 2.8, z: -5.4, w: 1.25, h: 10.4, rz: 0.44, op: 0.30 }
        ];
        for (var bm = 0; bm < beamSpecs.length; bm++) {
          var bs = beamSpecs[bm];
          var bMat = new THREE.MeshBasicMaterial({
            map: beamTex, color: 0xfef08a, transparent: true, opacity: bs.op,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
          });
          var bMesh = new THREE.Mesh(new THREE.PlaneGeometry(bs.w, bs.h), bMat);
          bMesh.position.set(bs.x, bs.y, bs.z);
          bMesh.rotation.z = bs.rz;
          biomePropsGroup.add(bMesh);
          forestSunBeams.push({ mat: bMat, baseOp: bs.op, phase: bm * 1.4 });
        }
      }

      // 6. Fallen Mossy Logs, Surface Roots, Ferns, Red & Tan Mushrooms, and Forest Boulders
      var logSpecs = [
        [-4.95, 1.35, 1.50, 0.42],
        [4.45, -1.95, 1.25, -0.58]
      ];
      var logMossMat = smoothMat(0x278532, 0.78);
      for (var lg = 0; lg < logSpecs.length; lg++) {
        var ld = logSpecs[lg];
        var ly = forestHeightAt(ld[0], ld[1]);
        var logGrp = new THREE.Group();
        logGrp.position.set(ld[0], ly - 0.02, ld[1]);
        logGrp.rotation.y = ld[3];
        var fbL = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 1.65, 10), smoothMat(0x52311b, 0.86));
        fbL.rotation.z = Math.PI * 0.5;
        fbL.position.y = 0.20;
        fbL.castShadow = true;
        logGrp.add(fbL);

        var mossPadL = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), logMossMat);
        mossPadL.scale.set(1.25, 0.28, 0.50);
        mossPadL.position.set(0.42, 0.30, 0.0);
        logGrp.add(mossPadL);

        biomePropsGroup.add(logGrp);
        mountKenneyPropSlot(logGrp, 'log_large.glb', ld[2], null, 0x52311b, false, null);
      }

      // Mushrooms (red spotted cartoon toadstools + CC0 red & tan clusters beside logs, roots & clearing rims)
      var mushSpecs = [
        [-4.25, 1.75, 1.05, true], [-5.25, 1.95, 1.25, false], [4.55, 1.65, 1.12, true],
        [4.88, 1.32, 1.15, false], [-4.35, -2.15, 1.05, true], [4.35, -2.55, 1.18, false],
        [1.15, -5.85, 1.05, true], [3.35, -5.75, 1.20, false], [-3.85, 2.85, 1.0, true], [3.95, 2.65, 1.12, false]
      ];
      for (var ms = 0; ms < mushSpecs.length; ms++) {
        var md = mushSpecs[ms];
        if (!isClearForForestClearing(md[0], md[1], 1.42)) continue;
        var my = forestHeightAt(md[0], md[1]);
        if (md[3]) {
          var mObj = createCartoonMushroom(md[2], true);
          mObj.position.set(md[0], my - 0.015, md[1]);
          biomePropsGroup.add(mObj);
        } else {
          var mSlot = new THREE.Group();
          mSlot.position.set(md[0], my - 0.015, md[1]);
          mSlot.rotation.y = ms * 1.1;
          mSlot.add(createCartoonMushroom(0.8, false));
          biomePropsGroup.add(mSlot);
          mountKenneyPropSlot(mSlot, ms % 4 === 1 ? 'mushroom_redGroup.glb' : 'mushroom_tanGroup.glb', md[2], null, null, false, null);
        }
      }

      // Lush arching Forest Ferns swaying softly along creek banks, trees & clearing perimeter
      var fernFrondGeo = createSceneBladeGeometry(0.58, 0.125, 0.28);
      var fernMatA = smoothMat(0x1b732a, 0.68);
      fernMatA.side = THREE.DoubleSide;
      var fernMatB = smoothMat(0x329c3a, 0.66);
      fernMatB.side = THREE.DoubleSide;

      var fernSpots = [
        [-5.2, -2.5, 1.2], [-3.65, -3.05, 1.08], [-1.35, -2.85, 1.05], [1.65, -2.85, 1.08],
        [3.65, -2.95, 1.15], [5.3, -2.4, 1.2], [-5.8, -0.3, 1.25], [5.9, -0.2, 1.25],
        [-4.9, 2.35, 1.18], [4.9, 2.25, 1.18], [-3.2, 2.95, 1.12], [3.3, 2.90, 1.12],
        [-5.8, -5.0, 1.25], [5.8, -4.9, 1.25], [-0.4, -5.3, 1.15], [3.9, -5.2, 1.18]
      ];
      for (var fn = 0; fn < fernSpots.length; fn++) {
        var fs = fernSpots[fn];
        if (!isClearForForestClearing(fs[0], fs[1], 1.45)) continue;
        var fy = forestHeightAt(fs[0], fs[1]);
        var fernCtrl = createForestFern(fs[2], fernFrondGeo, fernMatA, fernMatB);
        fernCtrl.root.position.set(fs[0], fy - 0.02, fs[1]);
        biomePropsGroup.add(fernCtrl.root);
        for (var fp = 0; fp < fernCtrl.fronds.length; fp++) {
          swayBlades.push({
            mesh: fernCtrl.fronds[fp], x: fs[0], z: fs[1],
            phase: fn * 0.6 + fp * 0.4, baseRotZ: 0, amp: 0.07
          });
        }
      }

      // Mossy Woodland Boulders & Bushes
      var rockSpots = [
        [-6.15, 0.85, 1.05, 'rock_largeA.glb', 0x455260],
        [6.25, 0.78, 1.02, 'rock_largeB.glb', 0x485664],
        [-5.35, -4.55, 0.98, 'rock_largeD.glb', 0x3d4b58],
        [5.45, -4.45, 0.98, 'rock_largeA.glb', 0x42505e]
      ];
      for (var frk = 0; frk < rockSpots.length; frk++) {
        var frd = rockSpots[frk];
        var fry = forestHeightAt(frd[0], frd[1]);
        var rkS = new THREE.Group();
        rkS.position.set(frd[0], fry - 0.03, frd[1]);
        rkS.rotation.y = frk * 1.25;
        rkS.add(createCartoonRockCluster(0.75));
        biomePropsGroup.add(rkS);
        mountKenneyPropSlot(rkS, frd[3], frd[2], 0x268232, null, true, frd[4]);
      }

      var forestBushes = [
        [-6.75, -4.35, 1.16, 0x1b6926], [6.65, -4.25, 1.14, 0x247c2e],
        [-3.75, -5.65, 1.18, 0x165b21], [4.15, -5.45, 1.14, 0x1f732b]
      ];
      for (var fbi = 0; fbi < forestBushes.length; fbi++) {
        var fbd = forestBushes[fbi];
        var fby = forestHeightAt(fbd[0], fbd[1]);
        var fBush = createStylizedLeafBush(fbd[2], fbd[3]);
        fBush.position.set(fbd[0], fby - 0.03, fbd[1]);
        biomePropsGroup.add(fBush);
        swayTrees.push({ group: fBush, phase: fbi * 0.8, amp: 0.024 });
      }

      // 7. Wildlife: Animated Squirrels (on log & hollow tree root), Glowing Fireflies, Butterflies, Falling Leaves, Birds
      var sq1 = createCartoonSquirrel(1.0);
      sq1.group.position.set(-4.95, forestHeightAt(-4.95, 1.35) + 0.34, 1.35);
      sq1.group.rotation.y = 0.72;
      biomePropsGroup.add(sq1.group);
      forestSquirrels.push({ ctrl: sq1, baseY: sq1.group.position.y, phase: 0.3 });

      var sq2 = createCartoonSquirrel(0.95);
      var sq2Y = forestHeightAt(1.38, -5.25);
      sq2.group.position.set(1.38, sq2Y + 0.05, -5.25);
      sq2.group.rotation.y = -0.35;
      biomePropsGroup.add(sq2.group);
      forestSquirrels.push({ ctrl: sq2, baseY: sq2Y + 0.05, phase: 1.9 });

      // 18 Glowing Fireflies drifting gently around hollow tree, bridge & woods
      var ffCoreGeo = new THREE.SphereGeometry(0.032, 6, 6);
      var ffHaloGeo = new THREE.PlaneGeometry(0.28, 0.28);
      var ffSpots = [
        [1.15, 0.95, -5.25], [3.25, 1.25, -5.35], [1.45, 0.72, -4.95], [3.05, 0.95, -5.75],
        [-2.25, 0.78, -3.55], [-1.75, 0.92, -3.75], [-2.55, 0.65, -3.25],
        [-4.85, 0.75, 1.25], [-4.35, 0.95, 1.55], [4.45, 0.78, -1.95],
        [-3.95, 1.15, -4.85], [4.15, 1.25, -4.95], [-0.45, 1.05, -4.65], [0.65, 1.18, -4.85],
        [-5.65, 1.45, -1.25], [5.75, 1.42, -1.15], [-2.95, 1.32, -5.85], [3.55, 1.38, -5.65]
      ];
      for (var ff = 0; ff < ffSpots.length; ff++) {
        var fp = ffSpots[ff];
        var ffGrp = new THREE.Group();
        ffGrp.position.set(fp[0], fp[1], fp[2]);
        var ffCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
        var ffCore = new THREE.Mesh(ffCoreGeo, ffCoreMat);
        var ffHaloU = { uColor: { value: new THREE.Color(0xfacc15) }, uOpacity: { value: 0.75 } };
        var ffHaloMat = new THREE.ShaderMaterial({
          uniforms: ffHaloU,
          vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
          fragmentShader: [
            'uniform vec3 uColor;',
            'uniform float uOpacity;',
            'varying vec2 vUv;',
            'void main() {',
            '  float d = length(vUv - vec2(0.5)) * 2.0;',
            '  float g = exp(-d * d * 4.5) * (1.0 - smoothstep(0.35, 1.0, d)) * uOpacity;',
            '  gl_FragColor = vec4(uColor, g);',
            '}'
          ].join('\n'),
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
        });
        var ffHalo = new THREE.Mesh(ffHaloGeo, ffHaloMat);
        ffGrp.add(ffCore, ffHalo);
        biomePropsGroup.add(ffGrp);
        forestFireflies.push({
          group: ffGrp, halo: ffHalo, coreMat: ffCoreMat, haloU: ffHaloU,
          baseX: fp[0], baseY: fp[1], baseZ: fp[2], phase: ff * 0.95, speed: 0.8 + (ff % 4) * 0.16
        });
      }

      // 4 Woodland Butterflies gliding across sunny clearing rims
      var fBfSpecs = [
        { cx: -4.45, cy: 1.15, cz: 2.05, rx: 0.88, rz: 0.55, spd: 0.88, col: 0xf97316 },
        { cx: 4.55, cy: 1.18, cz: 1.95, rx: 0.86, rz: 0.52, spd: 0.82, col: 0xfacc15 },
        { cx: -3.25, cy: 1.35, cz: -3.05, rx: 0.92, rz: 0.58, spd: 0.94, col: 0x38bdf8 },
        { cx: 3.15, cy: 1.30, cz: -3.10, rx: 0.90, rz: 0.56, spd: 0.85, col: 0xc084fc }
      ];
      for (var fbf = 0; fbf < fBfSpecs.length; fbf++) {
        var fbs = fBfSpecs[fbf];
        var fbfly = createButterfly(fbs.col);
        biomePropsGroup.add(fbfly.root);
        butterflies.push({
          ctrl: fbfly, cx: fbs.cx, cy: fbs.cy, cz: fbs.cz,
          rx: fbs.rx, rz: fbs.rz, speed: fbs.spd, phase: fbf * 1.65
        });
      }

      // 18 Falling Autumn & Fresh Woodland Leaves tumbling softly through sunbeams
      var leafFallGeo = createDriftingLeafGeometry();
      var leafFallCols = [0xf59e0b, 0xfacc15, 0x84cc16, 0xef4444, 0x4ade80];
      for (var flIdx = 0; flIdx < 18; flIdx++) {
        var flMat = new THREE.MeshBasicMaterial({
          color: leafFallCols[flIdx % leafFallCols.length], side: THREE.DoubleSide, transparent: true, opacity: 0.90
        });
        var flMesh = new THREE.Mesh(leafFallGeo, flMat);
        var lx0 = -5.6 + (flIdx / 17) * 11.2;
        var ly0 = 2.6 + (flIdx % 4) * 0.55;
        var lz0 = -1.8 + (flIdx % 5) * 0.72;
        flMesh.position.set(lx0, ly0, lz0);
        biomePropsGroup.add(flMesh);
        driftingPetals.push({
          mesh: flMesh, baseX: lx0, baseY: ly0, baseZ: lz0,
          speed: 0.36 + (flIdx % 3) * 0.12, phase: flIdx * 0.82, isFallingLeaf: true
        });
      }

      var forestBirdSpecs = [
        { cx: 1.6, cy: 6.4, cz: -20.5, rx: 4.5, spd: 0.40, scale: 0.90 },
        { cx: -2.6, cy: 6.9, cz: -23.0, rx: 4.8, spd: 0.36, scale: 0.85 }
      ];
      for (var fbIdx = 0; fbIdx < forestBirdSpecs.length; fbIdx++) {
        var fbr = createSkyBird(forestBirdSpecs[fbIdx].scale);
        biomePropsGroup.add(fbr.root);
        flyingBirds.push({
          ctrl: fbr, cx: forestBirdSpecs[fbIdx].cx, cy: forestBirdSpecs[fbIdx].cy, cz: forestBirdSpecs[fbIdx].cz,
          rx: forestBirdSpecs[fbIdx].rx, spd: forestBirdSpecs[fbIdx].spd, phase: fbIdx * 2.2
        });
      }
    }

    // Rebuilt Ocean World Builders (Caustic Sand Seabed, Layered Coral Reef, Shipwreck & Treasure Chest, Marine Life)
    var OCEAN_PAD_ZONES = [
      // 4-step
      [-3.35, 0.45], [-1.12, -0.45], [1.12, -0.45], [3.35, 0.45],
      [-1.12, 2.25], [1.18, 0.85], [-0.62, -0.95], [0.56, -2.72],
      // 5-step
      [-3.72, 0.55], [-1.86, -0.42], [0.00, 0.40], [1.86, -0.42], [3.72, 0.55],
      [-1.08, 2.48], [1.08, 1.28], [-1.00, -0.05], [1.04, -1.42], [-0.12, -2.85],
      // 3-step
      [-2.65, 0.32], [0.00, -0.45], [2.65, 0.32],
      [-0.88, 1.95], [0.95, -0.10], [-0.25, -2.15]
    ];

    function oceanPadProtection(x, z) {
      var p = grasslandPadProtection(x, z);
      for (var i = 0; i < OCEAN_PAD_ZONES.length; i++) {
        var dx = x - OCEAN_PAD_ZONES[i][0];
        var dz = z - OCEAN_PAD_ZONES[i][1];
        var d = Math.sqrt(dx * dx + dz * dz);
        var w = 1.0 - smoothstepJS(0.66, 1.38, d);
        if (w > p) p = w;
      }
      return p;
    }

    function oceanHeightAt(x, z) {
      var padProt = oceanPadProtection(x, z);
      var distCenter = Math.sqrt(x * x + z * z);

      // Gentle seabed sand dunes & natural underwater current ripples
      var roll = (fbm2D(x * 0.16 + 5.7, z * 0.16 - 3.4) - 0.46) * 0.62
               + Math.sin(x * 1.15 + Math.cos(z * 0.65) * 1.2) * 0.045;
      roll *= (1.0 - padProt * 0.95);

      // Tiered coral reef banks curving behind the clearing & sides without enclosing horizon
      var backTaper = 1.0 - smoothstepJS(16.0, 28.0, -z);
      var perimeterMask = smoothstepJS(4.8, 13.0, distCenter) * (1.0 - smoothstepJS(52.0, 108.0, distCenter));
      var reefShelfL = Math.exp(-((x + 6.4) * (x + 6.4) / 9.5 + (z + 3.4) * (z + 3.4) / 8.5)) * 0.82;
      var reefShelfR = Math.exp(-((x - 6.6) * (x - 6.6) / 9.5 + (z + 3.2) * (z + 3.2) / 8.5)) * 0.82;
      var backShelf = Math.exp(-Math.pow((-z - 8.2) / 3.6, 2.0)) * (0.68 + 0.38 * fbm2D(x * 0.11, 1.8));
      var outerDunes = fbm2D(x * 0.055 - 4.1, z * 0.055 + 8.3) * 1.10 * perimeterMask * (0.35 + 0.65 * backTaper);

      var y = roll * (0.40 + 0.60 * backTaper) + reefShelfL + reefShelfR + backShelf * (0.45 + 0.55 * backTaper) + outerDunes;

      // Gently cradle the sunken ship & treasure chest cove at (-0.35..+1.8, -5.0..-6.2)
      var shipBasin = Math.exp(-((x - 1.55) * (x - 1.55) / 4.2 + (z + 5.95) * (z + 5.95) / 2.4));
      y = lerp(y, Math.min(y, 0.24), shipBasin * 0.65);

      if (padProt > 0.72) {
        y = lerp(y, 0.015, smoothstepJS(0.72, 0.98, padProt));
      }
      return y;
    }

    function isClearForOceanSeabed(px, pz, margin) {
      var m = margin || 1.65;
      if (Math.abs(px) < 4.55 && pz > -1.75 && pz < 1.85) return false;
      var pDesk = [
        [-3.35, 0.45], [-1.12, -0.45], [1.12, -0.45], [3.35, 0.45],
        [-3.72, 0.55], [-1.86, -0.42], [0.00, 0.40], [1.86, -0.42], [3.72, 0.55]
      ];
      for (var i = 0; i < pDesk.length; i++) {
        var dx = px - pDesk[i][0];
        var dz = pz - pDesk[i][1];
        if (dx * dx + dz * dz < m * m) return false;
      }
      var pPort = [
        [-1.12, 2.25], [1.18, 0.85], [-0.62, -0.95], [0.56, -2.72],
        [-1.08, 2.48], [1.08, 1.28], [-1.00, -0.05], [1.04, -1.42], [-0.12, -2.85]
      ];
      var mp = Math.max(1.42, m * 0.88);
      for (var j = 0; j < pPort.length; j++) {
        var px2 = px - pPort[j][0];
        var pz2 = pz - pPort[j][1];
        if (px2 * px2 + pz2 * pz2 < mp * mp) return false;
      }
      // Clear shipwreck & chest cove footprint
      if (px > -0.95 && px < 2.95 && pz > -7.1 && pz < -4.45) return false;
      return true;
    }

    function createOceanTerrainMesh() {
      var segs = 136;
      var geo = new THREE.PlaneGeometry(2, 2, segs, segs);
      geo.rotateX(-Math.PI * 0.5);
      var pos = geo.attributes.position;
      var uvs = geo.attributes.uv;
      var count = pos.count;

      for (var i = 0; i < count; i++) {
        var nx = pos.getX(i);
        var nz = pos.getZ(i);
        var sx = nx < 0 ? -1 : 1;
        var sz = nz < 0 ? -1 : 1;
        var ax = Math.abs(nx);
        var az = Math.abs(nz);
        var wx = sx * (ax * 13.5 + Math.pow(ax, 3.0) * 121.5);
        var wz = sz * (az * 13.5 + Math.pow(az, 3.0) * 121.5);
        var wy = oceanHeightAt(wx, wz);
        pos.setXYZ(i, wx, wy, wz);
        uvs.setXY(i, wx * 0.16, wz * 0.16);
      }
      geo.computeVertexNormals();

      var norm = geo.attributes.normal;
      var colors = new Float32Array(count * 3);
      var cWarmSand = new THREE.Color(0xcfb274);
      var cSunSand = new THREE.Color(0xe4c784);
      var cReefSand = new THREE.Color(0x6ebcb2);
      var cTroughBlue = new THREE.Color(0x3b84a4);
      var cCoralShelf = new THREE.Color(0x456d82);
      var cDeepOcean = new THREE.Color(0x045d8c);
      var tmpC = new THREE.Color();

      for (var c = 0; c < count; c++) {
        var vx = pos.getX(c);
        var vy = pos.getY(c);
        var vz = pos.getZ(c);
        var vny = norm.getY(c);
        var sandN = fbm2D(vx * 0.24 + 3.1, vz * 0.24 - 1.7);
        var rippleN = 0.5 + 0.5 * Math.sin(vx * 1.15 + Math.cos(vz * 0.65) * 1.2);

        tmpC.copy(cWarmSand).lerp(cSunSand, smoothstepJS(0.30, 0.78, sandN * 0.65 + rippleN * 0.35));
        tmpC.lerp(cReefSand, smoothstepJS(0.55, 0.92, 1.0 - sandN) * 0.38);
        var troughMix = smoothstepJS(0.08, -0.35, vy);
        tmpC.lerp(cTroughBlue, troughMix * 0.58);

        // Steeper reef banks pick up cool teal reef stone tone
        var slopeMix = smoothstepJS(0.14, 0.36, 1.0 - clamp(vny, 0, 1));
        tmpC.lerp(cCoralShelf, slopeMix * 0.72);

        // Blend distant seabed gently toward deep ocean blue fog color
        var distC = Math.sqrt(vx * vx + vz * vz);
        tmpC.lerp(cDeepOcean, smoothstepJS(18.0, 68.0, distC) * 0.80);

        colors[c * 3] = tmpC.r;
        colors[c * 3 + 1] = tmpC.g;
        colors[c * 3 + 2] = tmpC.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      var causticTimeU = { value: 0 };
      oceanShaderUniforms.push(causticTimeU);
      var tex = createNeutralDetailTexture();
      var mat = new THREE.MeshStandardMaterial({
        vertexColors: true, map: tex || null, roughness: 0.88, metalness: 0
      });
      mat.onBeforeCompile = function (shader) {
        shader.uniforms.uCausticTime = causticTimeU;
        shader.vertexShader = 'varying vec3 vOceanWPos;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          'vOceanWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
        ].join('\n'));
        shader.fragmentShader = 'uniform float uCausticTime;\nvarying vec3 vOceanWPos;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'vec2 ccUv = vOceanWPos.xz;',
          'float k1 = sin(ccUv.x * 1.95 + uCausticTime * 1.35 + sin(ccUv.y * 1.55 - uCausticTime * 0.90) * 1.15);',
          'float k2 = sin(ccUv.y * 2.15 - uCausticTime * 1.15 + cos(ccUv.x * 1.65 + uCausticTime * 1.05) * 1.15);',
          'float k3 = sin((ccUv.x * 0.76 + ccUv.y * 0.64) * 2.8 - uCausticTime * 1.45);',
          'float kWeb = 1.0 - abs(k1 + k2 * 0.85 + k3 * 0.55) * 0.42;',
          'float kMask = smoothstep(0.28, 0.94, pow(clamp(kWeb, 0.0, 1.0), 2.8));',
          'float kFade = 1.0 - smoothstep(8.0, 22.0, length(ccUv));',
          'diffuseColor.rgb *= mix(0.84, 1.14, kMask * kFade);'
        ].join('\n'));
        shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', [
          '#include <emissivemap_fragment>',
          'vec2 cUv = vOceanWPos.xz;',
          'float cw1 = sin(cUv.x * 1.95 + uCausticTime * 1.35 + sin(cUv.y * 1.55 - uCausticTime * 0.90) * 1.15);',
          'float cw2 = sin(cUv.y * 2.15 - uCausticTime * 1.15 + cos(cUv.x * 1.65 + uCausticTime * 1.05) * 1.15);',
          'float cw3 = sin((cUv.x * 0.76 + cUv.y * 0.64) * 2.8 - uCausticTime * 1.45);',
          'float cWeb = 1.0 - abs(cw1 + cw2 * 0.85 + cw3 * 0.55) * 0.42;',
          'float cSp = smoothstep(0.32, 0.95, pow(clamp(cWeb, 0.0, 1.0), 2.8));',
          'float cFade = 1.0 - smoothstep(8.0, 22.0, length(cUv));',
          'totalEmissiveRadiance += vec3(0.20, 0.58, 0.68) * cSp * cFade * 0.65;'
        ].join('\n'));
      };
      var mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      return mesh;
    }

    function buildOceanReefSkyline() {
      // Distant layered reef shelves curving behind & melting softly into azure ocean depth
      var shelfSpecs = [
        [-12.5, -13.0, 2.35, 0x265872],
        [-5.8, -14.8, 2.65, 0x22516b],
        [4.8, -14.5, 2.55, 0x255670],
        [12.8, -12.6, 2.35, 0x265872],
        [-17.2, -17.0, 2.95, 0x1b465e],
        [17.4, -16.8, 2.85, 0x1b465e]
      ];
      for (var i = 0; i < shelfSpecs.length; i++) {
        var sp = shelfSpecs[i];
        var sy = oceanHeightAt(sp[0], sp[1]);
        var mound = createCartoonRockCluster(sp[2]);
        mound.position.set(sp[0], sy - 0.16, sp[1]);
        mound.rotation.y = i * 1.3;
        mound.traverse(function (o) {
          if (o.isMesh && o.material) {
            o.material = smoothMat(sp[3], 0.88);
          }
        });
        biomePropsGroup.add(mound);
      }
    }

    function buildOceanShipwreckLandmark() {
      // Small tilted sunken wooden ship landmark at (1.58, -5.95) with open golden treasure chest at (-0.28, -5.05) releasing bubbles!
      var sg = new THREE.Group();
      var sx = 1.58, sz = -5.95;
      var sy = oceanHeightAt(sx, sz);
      sg.position.set(sx, sy - 0.08, sz);
      sg.rotation.set(-0.10, -0.44, 0.17);

      var woodMain = smoothMat(0x8f562e, 0.80);
      var woodDark = smoothMat(0x5c371c, 0.84);
      var woodTrim = smoothMat(0xa86c40, 0.78);
      var deckMat = smoothMat(0x754929, 0.84);
      var brassMat = smoothMat(0xfbbf24, 0.42);
      var ironMat = smoothMat(0x334155, 0.65);
      var sailMat = smoothMat(0xecfeff, 0.72);
      sailMat.transparent = true;
      sailMat.opacity = 0.82;
      sailMat.side = THREE.DoubleSide;

      // Sculpted rounded boat hull (tapered waist, curved prow + stern)
      var hullLower = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 12), woodDark);
      hullLower.scale.set(1.62, 0.56, 0.72);
      hullLower.position.set(0, 0.28, 0);
      hullLower.castShadow = true;
      hullLower.receiveShadow = true;

      var hullUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.70, 0.58, 2.55, 14), woodMain);
      hullUpper.rotation.z = Math.PI * 0.5;
      hullUpper.scale.set(1.0, 1.0, 0.72);
      hullUpper.position.set(-0.08, 0.52, 0);
      hullUpper.castShadow = true;
      hullUpper.receiveShadow = true;

      var deck = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.09, 0.94), deckMat);
      deck.position.set(-0.08, 0.76, 0);
      deck.receiveShadow = true;

      // Raised cabin stern on right (+X local)
      var stern = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.50, 0.90), woodMain);
      stern.position.set(0.84, 0.96, 0);
      stern.castShadow = true;
      var sternRoof = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.08, 0.98), woodTrim);
      sternRoof.position.set(0.84, 1.24, 0);

      // Carved side gunwale rails + prow figure spar pointing toward (-X)
      for (var rSide = -1; rSide <= 1; rSide += 2) {
        var rail = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 0.07), woodTrim);
        rail.position.set(-0.08, 0.86, rSide * 0.48);
        rail.castShadow = true;
        sg.add(rail);
      }

      var bowCone = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.88, 10), woodMain);
      bowCone.rotation.z = Math.PI * 0.45;
      bowCone.scale.set(0.78, 1.0, 0.88);
      bowCone.position.set(-1.38, 0.64, 0);
      bowCone.castShadow = true;

      var bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.062, 1.15, 7), woodDark);
      bowsprit.rotation.z = Math.PI * 0.34;
      bowsprit.position.set(-1.72, 0.98, 0);
      bowsprit.castShadow = true;

      // Shiny brass portholes along camera-facing front flank (+Z)
      for (var ph = -1; ph <= 1; ph++) {
        var rim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 6, 12), brassMat);
        rim.position.set(-0.12 + ph * 0.44, 0.56, 0.47);
        var glass = new THREE.Mesh(new THREE.CircleGeometry(0.075, 10), smoothMat(0x0c4a6e, 0.35));
        glass.position.set(-0.12 + ph * 0.44, 0.56, 0.475);
        sg.add(rim, glass);
      }

      // Mainmast + broken crow's nest + yardarm & gently swaying tattered sail!
      var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.078, 2.35, 8), woodDark);
      mast.position.set(-0.15, 1.85, 0);
      mast.castShadow = true;
      var yard = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 1.38, 7), woodTrim);
      yard.rotation.x = Math.PI * 0.5;
      yard.rotation.z = 0.22;
      yard.position.set(-0.15, 2.35, 0);
      var crowNest = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.14, 10), woodMain);
      crowNest.position.set(-0.15, 2.70, 0);

      var sail = new THREE.Mesh(createSceneBladeGeometry(0.95, 0.42, 0.28), sailMat);
      sail.position.set(-0.15, 1.48, 0.04);
      sail.rotation.x = 0.12;
      sail.rotation.y = 0.35;
      oceanSwayRibbons.push({ mesh: sail, baseRotZ: 0.08, amp: 0.12, phase: 0.5 });

      // Coral & starfish growing naturally onto the sunken wreck!
      var wreckCoral = createOceanCoral(0.68, 0xf43f5e, 'tubes');
      wreckCoral.position.set(-0.62, 0.78, 0.22);
      var wreckStar = createOceanStarfish(0.65, 0xf97316);
      wreckStar.rotation.x = Math.PI * 0.46;
      wreckStar.position.set(0.45, 0.62, 0.49);

      sg.add(hullLower, hullUpper, deck, stern, sternRoof, bowCone, bowsprit, mast, yard, crowNest, sail, wreckCoral, wreckStar);
      biomePropsGroup.add(sg);

      // Anchor resting into seabed in front of the ship prow
      var ax = sx - 1.55, az = sz + 0.72;
      var ay = oceanHeightAt(ax, az);
      var anchor = new THREE.Group();
      anchor.position.set(ax, ay + 0.04, az);
      anchor.rotation.set(0.65, 0.42, -0.35);
      var aShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.68, 7), ironMat);
      var aCross = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.38, 6), ironMat);
      aCross.rotation.z = Math.PI * 0.5;
      aCross.position.y = 0.22;
      var aFluke = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 6, 12, Math.PI), ironMat);
      aFluke.rotation.z = Math.PI;
      aFluke.position.y = -0.14;
      anchor.add(aShaft, aCross, aFluke);
      biomePropsGroup.add(anchor);

      // Open Golden Treasure Chest seated cleanly on sand in front-left of the ship, tilted slightly forward so coins gleam clearly!
      var cx = -0.32, cz = -5.05;
      var cy = oceanHeightAt(cx, cz);
      var cg = new THREE.Group();
      cg.position.set(cx, cy - 0.02, cz);
      cg.rotation.set(0.14, 0.28, -0.05);

      var chestBox = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 0.56), woodDark);
      chestBox.position.y = 0.21;
      chestBox.castShadow = true;
      chestBox.receiveShadow = true;
      cg.add(chestBox);

      for (var bd = -1; bd <= 1; bd += 2) {
        var strap = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.44, 0.585), brassMat);
        strap.position.set(bd * 0.26, 0.21, 0);
        cg.add(strap);
      }
      var goldLock = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.06), brassMat);
      goldLock.position.set(0, 0.28, 0.29);
      cg.add(goldLock);

      // Propped-open hinged chest lid
      var lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.41, -0.26);
      lidPivot.rotation.x = -0.92;
      var lidArc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.84, 12, 1, false, 0, Math.PI), woodMain);
      lidArc.rotation.z = Math.PI * 0.5;
      lidArc.position.set(0, 0, 0.26);
      lidArc.castShadow = true;
      lidPivot.add(lidArc);
      for (var ls = -1; ls <= 1; ls += 2) {
        var lStrap = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.032, 6, 12, Math.PI), brassMat);
        lStrap.rotation.y = Math.PI * 0.5;
        lStrap.position.set(ls * 0.26, 0, 0.26);
        lidPivot.add(lStrap);
      }
      cg.add(lidPivot);

      // Brimming mound of glittering gold coins & jewel gems clearly visible above open chest rim
      var goldMat = new THREE.MeshStandardMaterial({
        color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.42, roughness: 0.22, metalness: 0.42
      });
      var coinMound = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), goldMat);
      coinMound.scale.set(1.18, 0.56, 0.74);
      coinMound.position.set(0, 0.45, 0.02);
      cg.add(coinMound);
      var gemCols = [0xf43f5e, 0x10b981, 0x38bdf8, 0xa855f7];
      for (var gm = 0; gm < 6; gm++) {
        var gMesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.072, 0),
          new THREE.MeshStandardMaterial({
            color: gemCols[gm % gemCols.length],
            emissive: gemCols[gm % gemCols.length],
            emissiveIntensity: 0.46,
            roughness: 0.14
          })
        );
        gMesh.position.set(-0.22 + gm * 0.088, 0.54 + (gm % 2) * 0.04, (gm % 3 - 1) * 0.07);
        cg.add(gMesh);
      }
      // Subtle spilled gold coins on front sand
      for (var sc = 0; sc < 5; sc++) {
        var spCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.016, 10), goldMat);
        spCoin.position.set(-0.25 + sc * 0.12, 0.028, 0.38 + (sc % 2) * 0.08);
        spCoin.rotation.y = sc * 0.7;
        cg.add(spCoin);
      }
      biomePropsGroup.add(cg);

      // Continuous pearl bubble stream rising from the open treasure chest!
      var chestBubMat = new THREE.MeshStandardMaterial({
        color: 0xe0f9ff, emissive: 0xbae6fd, emissiveIntensity: 0.48, roughness: 0.06, transparent: true, opacity: 0.78
      });
      for (var cb = 0; cb < 14; cb++) {
        var cbRad = 0.036 + (cb % 4) * 0.018;
        var cbMesh = new THREE.Mesh(new THREE.SphereGeometry(cbRad, 10, 8), chestBubMat);
        cbMesh.position.set(cx, cy + 0.55, cz);
        biomePropsGroup.add(cbMesh);
        oceanChestBubbles.push({
          mesh: cbMesh, baseX: cx + ((cb % 3) - 1) * 0.09, baseY: cy + 0.48, baseZ: cz + ((cb % 2) - 0.5) * 0.08,
          phase: cb * 0.58, speed: 0.62 + (cb % 3) * 0.14
        });
      }
    }

    function createCartoonSeaTurtle(scale) {
      var tg = new THREE.Group();
      var s = scale || 1.0;
      var shellMat = smoothMat(0x2d7a47, 0.58);
      var scuteMat = smoothMat(0xd99b26, 0.54);
      var skinMat = smoothMat(0x4ade80, 0.52);
      var bellyMat = smoothMat(0xfef3c7, 0.65);
      var eyeMat = smoothMat(0x0f172a, 0.15);

      var carapace = new THREE.Mesh(new THREE.SphereGeometry(0.32 * s, 14, 10), shellMat);
      carapace.scale.set(0.88, 0.46, 1.18);
      carapace.castShadow = true;
      var plastron = new THREE.Mesh(new THREE.SphereGeometry(0.28 * s, 12, 8), bellyMat);
      plastron.scale.set(0.86, 0.30, 1.12);
      plastron.position.y = -0.05 * s;
      var rim = new THREE.Mesh(new THREE.TorusGeometry(0.29 * s, 0.042 * s, 7, 16), scuteMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.scale.set(0.92, 1.24, 1.0);
      rim.position.y = 0.01 * s;
      tg.add(carapace, plastron, rim);

      for (var sc = -1; sc <= 1; sc++) {
        var hex = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * s, 0.095 * s, 0.04 * s, 6), scuteMat);
        hex.position.set(0, 0.135 * s - Math.abs(sc) * 0.025 * s, sc * 0.14 * s);
        tg.add(hex);
      }

      // Friendly head looking forward (+Z)
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.115 * s, 10, 8), skinMat);
      head.scale.set(0.92, 0.86, 1.18);
      head.position.set(0, 0.04 * s, 0.40 * s);
      head.castShadow = true;
      tg.add(head);
      for (var sd = -1; sd <= 1; sd += 2) {
        var eye = new THREE.Mesh(new THREE.SphereGeometry(0.026 * s, 7, 6), eyeMat);
        eye.position.set(sd * 0.08 * s, 0.075 * s, 0.46 * s);
        var shine = new THREE.Mesh(new THREE.SphereGeometry(0.009 * s, 5, 5), smoothMat(0xffffff, 0.1));
        shine.position.set(sd * 0.088 * s, 0.084 * s, 0.48 * s);
        tg.add(eye, shine);
      }

      // Animated front & rear swimming flippers
      var flipperL = new THREE.Group();
      flipperL.position.set(-0.24 * s, 0.0, 0.16 * s);
      var fMeshL = new THREE.Mesh(new THREE.SphereGeometry(0.14 * s, 10, 8), skinMat);
      fMeshL.scale.set(1.85, 0.22, 0.72);
      fMeshL.position.set(-0.18 * s, 0, -0.02 * s);
      fMeshL.rotation.y = 0.35;
      flipperL.add(fMeshL);

      var flipperR = new THREE.Group();
      flipperR.position.set(0.24 * s, 0.0, 0.16 * s);
      var fMeshR = new THREE.Mesh(new THREE.SphereGeometry(0.14 * s, 10, 8), skinMat);
      fMeshR.scale.set(1.85, 0.22, 0.72);
      fMeshR.position.set(0.18 * s, 0, -0.02 * s);
      fMeshR.rotation.y = -0.35;
      flipperR.add(fMeshR);

      for (var hr = -1; hr <= 1; hr += 2) {
        var hind = new THREE.Mesh(new THREE.SphereGeometry(0.09 * s, 8, 6), skinMat);
        hind.scale.set(0.75, 0.20, 1.35);
        hind.position.set(hr * 0.18 * s, -0.02 * s, -0.34 * s);
        hind.rotation.y = hr * -0.45;
        tg.add(hind);
      }
      tg.add(flipperL, flipperR);

      return { group: tg, flipperL: flipperL, flipperR: flipperR };
    }

    function createCartoonJellyfish(scale, tintHex) {
      var jg = new THREE.Group();
      var s = scale || 1.0;
      var bellMat = new THREE.MeshStandardMaterial({
        color: tintHex, emissive: tintHex, emissiveIntensity: 0.32, roughness: 0.22,
        transparent: true, opacity: 0.78, side: THREE.DoubleSide
      });
      var coreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 });

      var bellPivot = new THREE.Group();
      var dome = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), bellMat);
      dome.scale.set(1.06, 0.82, 1.06);
      var core = new THREE.Mesh(new THREE.SphereGeometry(0.095 * s, 10, 8), coreMat);
      core.position.y = 0.06 * s;
      var collar = new THREE.Mesh(new THREE.TorusGeometry(0.21 * s, 0.026 * s, 6, 16), bellMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.y = 0.01 * s;
      bellPivot.add(dome, core, collar);
      jg.add(bellPivot);

      var tentacles = [];
      for (var t = 0; t < 5; t++) {
        var ta = (t / 5) * Math.PI * 2;
        var rad = (t === 4 ? 0.02 : 0.12) * s;
        var tc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(Math.cos(ta) * 0.05 * s, -0.18 * s, Math.sin(ta) * 0.05 * s),
          new THREE.Vector3(-Math.cos(ta) * 0.04 * s, -0.36 * s, -Math.sin(ta) * 0.04 * s),
          new THREE.Vector3(Math.cos(ta) * 0.03 * s, -0.50 * s, Math.sin(ta) * 0.03 * s)
        ]);
        var tMesh = new THREE.Mesh(new THREE.TubeGeometry(tc, 8, 0.013 * s, 5, false), bellMat);
        tMesh.position.set(Math.cos(ta) * rad, 0.01 * s, Math.sin(ta) * rad);
        jg.add(tMesh);
        tentacles.push(tMesh);
      }
      return { group: jg, bell: bellPivot, tentacles: tentacles };
    }

    function createCartoonCrab(scale) {
      var crg = new THREE.Group();
      var s = scale || 1.0;
      var shellMat = smoothMat(0xef4444, 0.52);
      var darkMat = smoothMat(0xdc2626, 0.56);
      var bellyMat = smoothMat(0xfed7aa, 0.65);
      var eyeWhite = smoothMat(0xffffff, 0.25);
      var pupilMat = smoothMat(0x0f172a, 0.15);

      var body = new THREE.Mesh(new THREE.SphereGeometry(0.16 * s, 12, 9), shellMat);
      body.scale.set(1.32, 0.62, 0.96);
      body.position.y = 0.11 * s;
      body.castShadow = true;
      var belly = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 10, 8), bellyMat);
      belly.scale.set(1.20, 0.35, 0.85);
      belly.position.y = 0.075 * s;
      crg.add(body, belly);

      var claws = [];
      for (var sd = -1; sd <= 1; sd += 2) {
        // Eye stalk + bright cartoon eye
        var stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015 * s, 0.018 * s, 0.09 * s, 6), shellMat);
        stalk.position.set(sd * 0.068 * s, 0.21 * s, 0.09 * s);
        var eBall = new THREE.Mesh(new THREE.SphereGeometry(0.032 * s, 8, 7), eyeWhite);
        eBall.position.set(sd * 0.068 * s, 0.26 * s, 0.09 * s);
        var ePup = new THREE.Mesh(new THREE.SphereGeometry(0.016 * s, 6, 6), pupilMat);
        ePup.position.set(sd * 0.068 * s, 0.262 * s, 0.118 * s);
        crg.add(stalk, eBall, ePup);

        // Waving pincer claw
        var clawGrp = new THREE.Group();
        clawGrp.position.set(sd * 0.20 * s, 0.13 * s, 0.08 * s);
        var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * s, 0.026 * s, 0.12 * s, 6), darkMat);
        arm.rotation.z = -sd * 0.55;
        arm.position.set(sd * 0.04 * s, 0.04 * s, 0.03 * s);
        var pincer = new THREE.Mesh(new THREE.SphereGeometry(0.052 * s, 8, 7), shellMat);
        pincer.scale.set(1.15, 0.85, 0.82);
        pincer.position.set(sd * 0.09 * s, 0.08 * s, 0.06 * s);
        clawGrp.add(arm, pincer);
        crg.add(clawGrp);
        claws.push(clawGrp);

        // 3 little side legs grounded on sand
        for (var lg = 0; lg < 3; lg++) {
          var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * s, 0.010 * s, 0.12 * s, 6), darkMat);
          leg.rotation.z = -sd * 0.92;
          leg.rotation.y = (lg - 1) * 0.32;
          leg.position.set(sd * 0.21 * s, 0.045 * s, (lg - 1) * 0.065 * s);
          crg.add(leg);
        }
      }
      return { group: crg, claws: claws };
    }

    function createOceanSchoolFish(bodyHex, stripeHex, scale) {
      var fg = new THREE.Group();
      var s = scale || 1.0;
      var bodyMat = smoothMat(bodyHex, 0.42);
      var trimMat = smoothMat(stripeHex, 0.40);
      var eyeMat = smoothMat(0x0f172a, 0.15);

      var body = new THREE.Mesh(new THREE.SphereGeometry(0.075 * s, 10, 8), bodyMat);
      body.scale.set(0.55, 0.88, 1.55);
      var finTop = new THREE.Mesh(new THREE.ConeGeometry(0.042 * s, 0.085 * s, 5), trimMat);
      finTop.scale.set(0.35, 1.0, 1.2);
      finTop.rotation.x = -0.35;
      finTop.position.set(0, 0.07 * s, -0.02 * s);
      var tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.105 * s);
      var tail = new THREE.Mesh(new THREE.ConeGeometry(0.056 * s, 0.095 * s, 5), trimMat);
      tail.scale.set(0.35, 1.0, 0.95);
      tail.rotation.x = Math.PI * 0.5;
      tail.position.z = -0.045 * s;
      tailPivot.add(tail);

      for (var sd = -1; sd <= 1; sd += 2) {
        var fEye = new THREE.Mesh(new THREE.SphereGeometry(0.015 * s, 6, 5), eyeMat);
        fEye.position.set(sd * 0.035 * s, 0.022 * s, 0.072 * s);
        fg.add(fEye);
      }
      fg.add(body, finTop, tailPivot);
      return { group: fg, tail: tailPivot };
    }

    function populateOceanEnvironment() {
      // 1. Distant Underwater Reef Ridges fading softly into deep marine fog
      buildOceanReefSkyline();

      // 2. Diagonal Underwater Sun Rays streaming from surface above onto reef, ship & chest
      var oceanBeamTex = createSunBeamTexture();
      if (oceanBeamTex) {
        var oBeamSpecs = [
          { x: -3.9, y: 3.4, z: -4.2, w: 1.55, h: 11.4, rz: 0.40, op: 0.34 },
          { x: -1.1, y: 3.7, z: -4.8, w: 1.85, h: 12.0, rz: 0.40, op: 0.36 },
          { x: 1.45, y: 3.6, z: -5.2, w: 1.75, h: 11.8, rz: 0.40, op: 0.34 },
          { x: 4.15, y: 3.3, z: -5.5, w: 1.55, h: 11.0, rz: 0.40, op: 0.28 }
        ];
        for (var obm = 0; obm < oBeamSpecs.length; obm++) {
          var obs = oBeamSpecs[obm];
          var obMat = new THREE.MeshBasicMaterial({
            map: oceanBeamTex, color: 0xbeffff, transparent: true, opacity: obs.op,
            blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide
          });
          var obMesh = new THREE.Mesh(new THREE.PlaneGeometry(obs.w, obs.h), obMat);
          obMesh.position.set(obs.x, obs.y, obs.z);
          obMesh.rotation.z = obs.rz;
          biomePropsGroup.add(obMesh);
          forestSunBeams.push({ mat: obMat, baseOp: obs.op, phase: obm * 1.3 });
        }
      }

      // 3. Landmark: Small Tilted Sunken Ship + Open Treasure Chest releasing Pearl Bubbles
      buildOceanShipwreckLandmark();

      // 4. Seafloor Reef Boulders + Starfish + Layered Multi-Shape & Multi-Color Coral Reefs
      var reefRocks = [
        [-5.85, 1.45, 1.25, 'rock_largeA.glb', 0x4b6b80],
        [5.95, 1.35, 1.22, 'rock_largeB.glb', 0x527288],
        [-5.45, -3.55, 1.20, 'rock_largeD.glb', 0x456278],
        [5.55, -3.45, 1.18, 'rock_largeA.glb', 0x4b6b80],
        [-2.75, -4.55, 1.08, 'rock_largeB.glb', 0x527288],
        [3.35, -4.15, 1.10, 'rock_largeD.glb', 0x48677c],
        [-6.85, -1.15, 1.18, null, 0x4a697e],
        [6.95, -0.95, 1.18, null, 0x4a697e]
      ];
      for (var rr = 0; rr < reefRocks.length; rr++) {
        var rrd = reefRocks[rr];
        if (!isClearForOceanSeabed(rrd[0], rrd[1], 1.55)) continue;
        var rry = oceanHeightAt(rrd[0], rrd[1]);
        var rRock = createCartoonRockCluster(rrd[2] * (rrd[3] ? 0.72 : 1.0));
        rRock.position.set(rrd[0], rry - 0.04, rrd[1]);
        rRock.rotation.y = rr * 1.15;
        biomePropsGroup.add(rRock);
        if (rrd[3]) {
          mountKenneyPropSlot(rRock, rrd[3], rrd[2], 0x14b8a6, null, true, rrd[4]);
        }
      }

      // Colourful 5-arm starfish resting cleanly on sculpted sandy cove & banks
      var starSpots = [
        [-2.75, 2.75, 1.18, 0xf97316],
        [2.75, 2.70, 1.14, 0xf43f5e],
        [0.92, 2.82, 1.06, 0xfb923c],
        [-4.95, 1.45, 1.08, 0xfacc15],
        [4.85, -1.35, 1.10, 0xf97316],
        [-1.85, -3.95, 1.05, 0xec4899],
        [-0.95, 2.95, 0.96, 0xfb7185]
      ];
      for (var stIdx = 0; stIdx < starSpots.length; stIdx++) {
        var sts = starSpots[stIdx];
        if (!isClearForOceanSeabed(sts[0], sts[1], 1.48)) continue;
        var sty = oceanHeightAt(sts[0], sts[1]);
        var star = createOceanStarfish(sts[2], sts[3]);
        star.position.set(sts[0], sty - 0.005, sts[1]);
        star.rotation.y = stIdx * 1.25;
        biomePropsGroup.add(star);
      }

      // Rich layered Coral Reef terraces in 5 distinct species (staghorn, brain, table, tubes, fan) & bright hues
      var coralPalette = [0xf43f5e, 0xf97316, 0xa855f7, 0xfacc15, 0x14b8a6, 0xfb7185, 0x38bdf8];
      var coralSpots = [
        // Inner shelf frame around clearing sides & coral gardens
        [-5.35, -2.35, 1.22, 0, 'staghorn'], [5.45, -2.20, 1.22, 1, 'staghorn'],
        [-5.05, 2.15, 1.15, 2, 'table'],     [5.10, 2.05, 1.15, 5, 'table'],
        [-3.85, -4.05, 1.18, 1, 'brain'],    [-1.95, -4.65, 1.20, 4, 'tubes'],
        [3.75, -3.85, 1.18, 3, 'brain'],     [4.65, -3.15, 1.14, 2, 'tubes'],
        [-5.90, -0.45, 1.18, 4, 'brain'],    [5.95, -0.35, 1.18, 6, 'fan'],
        [-4.55, -3.05, 1.08, 2, 'fan'],      [4.55, -1.05, 1.08, 0, 'tubes'],
        [-4.85, 2.65, 1.05, 4, 'tubes'],     [4.85, 2.60, 1.05, 2, 'brain'],
        // Elevated outer reef backdrop behind clearing & flanking sunken ship
        [-6.95, -4.75, 1.42, 0, 'table'],    [6.95, -4.65, 1.42, 4, 'table'],
        [-4.85, -6.55, 1.38, 5, 'staghorn'], [4.95, -6.25, 1.38, 1, 'staghorn'],
        [-2.85, -6.85, 1.30, 3, 'fan'],      [3.55, -6.85, 1.32, 6, 'tubes'],
        [-8.15, -1.85, 1.48, 2, 'staghorn'], [8.25, -1.75, 1.48, 0, 'table']
      ];
      for (var cr = 0; cr < coralSpots.length; cr++) {
        var csp = coralSpots[cr];
        if (!isClearForOceanSeabed(csp[0], csp[1], 1.52)) continue;
        var cry = oceanHeightAt(csp[0], csp[1]);
        var coralObj = createOceanCoral(csp[2], coralPalette[csp[3] % coralPalette.length], csp[4]);
        coralObj.position.set(csp[0], cry - 0.025, csp[1]);
        coralObj.rotation.y = cr * 0.85;
        biomePropsGroup.add(coralObj);
      }

      // 5. Lush Swaying S-Curved Ocean Kelp Ribbons & Verdant Instanced Seagrass Tufts
      function createOceanKelpRibbonGeometry(height, baseHalfW, waveAmp) {
        var segs = 9;
        var positions = [], uvs = [], indices = [];
        for (var s = 0; s <= segs; s++) {
          var t = s / segs;
          var wave = Math.sin(t * Math.PI * 3.0) * waveAmp * t;
          var ruffle = 0.55 + 0.45 * Math.sin(t * Math.PI * 5.0);
          var hw = baseHalfW * (1.0 - t * 0.68) * ruffle + 0.015 * (1.0 - t);
          positions.push(wave - hw, height * t, Math.cos(t * 4.5) * 0.03 * t);
          positions.push(wave + hw, height * t, -Math.cos(t * 4.5) * 0.03 * t);
          uvs.push(0, t, 1, t);
          if (s < segs) {
            var r0 = s * 2;
            indices.push(r0, r0 + 1, r0 + 3, r0, r0 + 3, r0 + 2);
          }
        }
        var kGeo = new THREE.BufferGeometry();
        kGeo.setIndex(indices);
        kGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        kGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        kGeo.computeVertexNormals();
        return kGeo;
      }

      var kelpMatA = smoothMat(0x0d9488, 0.56);
      kelpMatA.side = THREE.DoubleSide;
      var kelpMatB = smoothMat(0x10b981, 0.54);
      kelpMatB.side = THREE.DoubleSide;
      var kelpBladderMat = smoothMat(0xa3e635, 0.45);
      var kelpGeoTall = createOceanKelpRibbonGeometry(1.52, 0.145, 0.18);
      var kelpGeoMed = createOceanKelpRibbonGeometry(1.06, 0.115, 0.14);

      var kelpSpots = [
        [-5.6, -2.9], [-4.2, -4.4], [-2.5, -5.2], [4.3, -4.2], [5.8, -2.8],
        [-6.3, 0.3], [6.4, 0.2], [-5.2, 1.7], [5.2, 1.8], [-4.4, 2.8], [4.5, 2.7],
        [-3.1, -3.5], [3.3, -3.4], [-2.75, 0.65], [2.95, 0.65],
        [-7.6, -4.9], [7.6, -4.8], [-3.6, -6.2], [3.9, -5.8]
      ];
      for (var kp = 0; kp < kelpSpots.length; kp++) {
        var ks = kelpSpots[kp];
        if (!isClearForOceanSeabed(ks[0], ks[1], 1.55)) continue;
        var ky = oceanHeightAt(ks[0], ks[1]);
        for (var st = 0; st < 4; st++) {
          var kelpGrp = new THREE.Group();
          kelpGrp.position.set(ks[0] + (st - 1.5) * 0.11, ky - 0.02, ks[1] + ((st % 2) - 0.5) * 0.10);
          kelpGrp.rotation.y = kp * 0.75 + st * 0.95;

          var frond = new THREE.Mesh(st % 2 === 0 ? kelpGeoTall : kelpGeoMed, (kp + st) % 2 === 0 ? kelpMatA : kelpMatB);
          kelpGrp.add(frond);
          if (st < 2) {
            var bladder = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), kelpBladderMat);
            bladder.position.set(0.03, 0.56 + st * 0.24, 0.06);
            kelpGrp.add(bladder);
          }
          biomePropsGroup.add(kelpGrp);
          swayBlades.push({
            mesh: kelpGrp, x: ks[0], z: ks[1],
            phase: kp * 0.65 + st * 0.55, baseRotZ: (st - 1.5) * 0.04, amp: 0.22
          });
        }
      }

      if (typeof THREE.InstancedMesh === 'function') {
        var sBlades = 3, sSegs = 3, sPos = [], sNorm = [], sCol = [], sUv = [], sIdx = [], svOff = 0;
        for (var sb2 = 0; sb2 < sBlades; sb2++) {
          var bAng2 = (sb2 / sBlades) * Math.PI * 2 + 0.4;
          var bx2 = Math.cos(bAng2) * 0.04, bz2 = Math.sin(bAng2) * 0.04;
          var dx2 = Math.cos(bAng2 + 0.15), dz2 = Math.sin(bAng2 + 0.15);
          var px2 = -dz2, pz2 = dx2;
          var bh2 = 0.28 + (sb2 % 2) * 0.08;
          for (var ss2 = 0; ss2 <= sSegs; ss2++) {
            var t2 = ss2 / sSegs;
            var w2 = 0.036 * (1.0 - t2 * 0.86);
            var curve2 = t2 * t2 * 0.095;
            sPos.push(bx2 + dx2 * curve2 - px2 * w2, bh2 * t2, bz2 + dz2 * curve2 - pz2 * w2);
            sPos.push(bx2 + dx2 * curve2 + px2 * w2, bh2 * t2, bz2 + dz2 * curve2 + pz2 * w2);
            sNorm.push(dx2 * 0.25, 0.94, dz2 * 0.25, dx2 * 0.25, 0.94, dz2 * 0.25);
            var sh2 = lerp(0.68, 1.06, t2);
            sCol.push(sh2 * 0.86, sh2 * 1.04, sh2 * 0.98, sh2 * 0.86, sh2 * 1.04, sh2 * 0.98);
            sUv.push(0, t2, 1, t2);
            if (ss2 < sSegs) {
              var sr0 = svOff + ss2 * 2;
              sIdx.push(sr0, sr0 + 1, sr0 + 3, sr0, sr0 + 3, sr0 + 2);
            }
          }
          svOff += (sSegs + 1) * 2;
        }
        var sgGeo = new THREE.BufferGeometry();
        sgGeo.setIndex(sIdx);
        sgGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
        sgGeo.setAttribute('normal', new THREE.Float32BufferAttribute(sNorm, 3));
        sgGeo.setAttribute('color', new THREE.Float32BufferAttribute(sCol, 3));
        sgGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUv, 2));

        var sgWindU = { value: 0 };
        oceanShaderUniforms.push(sgWindU);
        var sgMat = new THREE.MeshStandardMaterial({
          vertexColors: true, color: 0xffffff, roughness: 0.72, metalness: 0, side: THREE.DoubleSide
        });
        sgMat.onBeforeCompile = function (shader) {
          shader.uniforms.uWindTime = sgWindU;
          shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', [
            '#include <begin_vertex>',
            'vec4 sw = vec4(0.0, 0.0, 0.0, 1.0);',
            '#ifdef USE_INSTANCING',
            '  sw = instanceMatrix * sw;',
            '#endif',
            'float sm = uv.y * uv.y;',
            'float cw = sin(uWindTime * 1.9 + sw.x * 0.65 + sw.z * 0.45) * 0.14;',
            'transformed.x += cw * sm;',
            'transformed.z += cw * 0.45 * sm;'
          ].join('\n'));
          shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', [
            'vec3 normal = normalize(vNormal);',
            'normal = normalize(vec3(normal.x, abs(normal.y) + 0.35, normal.z));',
            'vec3 geometryNormal = normal;'
          ].join('\n'));
        };
        var maxSG = 520;
        var sgInst = new THREE.InstancedMesh(sgGeo, sgMat, maxSG);
        var sgDummy = new THREE.Object3D();
        var sgPal = [new THREE.Color(0x0d9488), new THREE.Color(0x14b8a6), new THREE.Color(0x2dd4bf), new THREE.Color(0x10b981)];
        var sgPlaced = 0;
        for (var sk = 0; sk < 1800 && sgPlaced < maxSG; sk++) {
          var radS = 2.0 + Math.pow((sk + 0.5) / 1800, 0.62) * 11.5;
          var angS = sk * 2.3999632;
          var sx2 = Math.cos(angS) * radS * 1.15;
          var sz2 = Math.sin(angS) * radS * 0.85 - 0.8;
          if (!isClearForOceanSeabed(sx2, sz2, 1.56)) continue;
          // Keep clean sandy foreground strip uncluttered around front platform labels
          if (Math.abs(sx2) < 3.4 && sz2 > 1.35) continue;
          var sy2 = oceanHeightAt(sx2, sz2);
          if (sy2 > 1.35) continue;
          sgDummy.position.set(sx2, sy2 - 0.015, sz2);
          sgDummy.rotation.set(0, hash2D(sx2, sz2) * Math.PI * 2, (hash2D(sz2, sx2) - 0.5) * 0.16);
          var scS = 0.72 + hash2D(sx2 + 1.3, sz2 + 4.1) * 0.48;
          sgDummy.scale.set(scS, scS, scS);
          sgDummy.updateMatrix();
          sgInst.setMatrixAt(sgPlaced, sgDummy.matrix);
          if (typeof sgInst.setColorAt === 'function') sgInst.setColorAt(sgPlaced, sgPal[sk % sgPal.length]);
          sgPlaced++;
        }
        sgInst.count = sgPlaced;
        sgInst.instanceMatrix.needsUpdate = true;
        if (sgInst.instanceColor) sgInst.instanceColor.needsUpdate = true;
        biomePropsGroup.add(sgInst);
      }

      // 6. Ocean Wildlife: Two Colorful Fish Schools, Slow Sea Turtle, Drifting Jellyfish, Scuttling Crabs & Bubbles
      var schoolDefs = [
        { cx: -3.2, cy: 1.90, cz: -5.2, rx: 1.95, rz: 1.10, spd: 0.48, dir: 1, count: 11, body: 0xf97316, trim: 0xfef08a },
        { cx: 3.35, cy: 2.15, cz: -4.75, rx: 1.85, rz: 1.05, spd: 0.44, dir: -1, count: 11, body: 0x38bdf8, trim: 0xfde047 }
      ];
      for (var scIdx = 0; scIdx < schoolDefs.length; scIdx++) {
        var sd = schoolDefs[scIdx];
        for (var fi = 0; fi < sd.count; fi++) {
          var fish = createOceanSchoolFish(sd.body, sd.trim, 0.90 + (fi % 3) * 0.14);
          biomePropsGroup.add(fish.group);
          oceanFishSchools.push({
            ctrl: fish, cx: sd.cx, cy: sd.cy + ((fi % 3) - 1) * 0.24, cz: sd.cz,
            rx: sd.rx + ((fi % 4) - 1.5) * 0.18, rz: sd.rz + ((fi % 3) - 1) * 0.15,
            spd: sd.spd * sd.dir, lag: fi * 0.34, phase: scIdx * 2.1 + fi * 0.5
          });
        }
      }

      // Slow friendly sea turtle gliding calmly through mid-left water clearly away from ship mast
      var turtleCtrl = createCartoonSeaTurtle(1.12);
      biomePropsGroup.add(turtleCtrl.group);
      oceanTurtle = {
        ctrl: turtleCtrl, cx: -1.65, cy: 2.34, cz: -4.55, rx: 1.85, rz: 0.90, spd: 0.16, phase: 0.15
      };

      // 4 Glowing translucent Jellyfish pulsing smoothly across clear mid-water
      var jellySpecs = [
        [-4.45, 2.30, -3.45, 1.05, 0xf472b6],
        [-1.35, 2.52, -6.25, 0.98, 0x38bdf8],
        [3.85, 2.38, -3.75, 1.02, 0xc084fc],
        [1.15, 2.75, -7.15, 0.95, 0xfb923c]
      ];
      for (var ji = 0; ji < jellySpecs.length; ji++) {
        var jsp = jellySpecs[ji];
        var jCtrl = createCartoonJellyfish(jsp[3], jsp[4]);
        jCtrl.group.position.set(jsp[0], jsp[1], jsp[2]);
        biomePropsGroup.add(jCtrl.group);
        oceanJellyfish.push({
          ctrl: jCtrl, baseX: jsp[0], baseY: jsp[1], baseZ: jsp[2], phase: ji * 1.45, spd: 0.92 + ji * 0.12
        });
      }

      // 3 Cute Reef Crabs grounded cleanly on open foreground sandy coves & beside treasure chest
      var crabSpots = [
        [-3.55, 2.55, 1.08, 0.42],
        [3.55, 2.55, 1.05, -0.46],
        [-1.08, -4.45, 1.02, 0.25]
      ];
      for (var ci = 0; ci < crabSpots.length; ci++) {
        var cbs = crabSpots[ci];
        var cby = oceanHeightAt(cbs[0], cbs[1]);
        var crabCtrl = createCartoonCrab(cbs[2]);
        crabCtrl.group.position.set(cbs[0], cby - 0.005, cbs[1]);
        crabCtrl.group.rotation.y = cbs[3];
        biomePropsGroup.add(crabCtrl.group);
        oceanCrabs.push({
          ctrl: crabCtrl, baseX: cbs[0], baseY: cby - 0.005, baseZ: cbs[1], phase: ci * 1.75
        });
      }

      // Soft ambient rising water bubbles throughout the coral reef
      var bubbleMat = new THREE.MeshStandardMaterial({
        color: 0xe0f9ff, emissive: 0xbae6fd, emissiveIntensity: 0.34,
        roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.64
      });
      for (var bIdx = 0; bIdx < 24; bIdx++) {
        var bRad = 0.038 + (bIdx % 4) * 0.014;
        var bMesh = new THREE.Mesh(new THREE.SphereGeometry(bRad, 9, 7), bubbleMat);
        var bx0 = -5.6 + (bIdx / 23) * 11.2;
        var by0 = 0.25 + (bIdx % 5) * 0.65;
        var bz0 = -4.2 + (bIdx % 6) * 1.1;
        bMesh.position.set(bx0, by0, bz0);
        biomePropsGroup.add(bMesh);
        driftingPetals.push({
          mesh: bMesh, baseX: bx0, baseY: by0, baseZ: bz0,
          speed: 0.34 + (bIdx % 3) * 0.10, phase: bIdx * 0.72, isRisingBubble: true
        });
      }
    }

    function populateBiomeProps(biomeId) {
      clearGroupChildren(biomePropsGroup);
      swayBlades = [];
      butterflies = [];
      dragonflies = [];
      waterRipples = [];
      flyingBirds = [];
      driftingPetals = [];
      forestSunBeams = [];
      waterfallStreams = [];
      grasslandShaderUniforms = [];
      grasslandSplashInstanced = null;
      grasslandSplashPool = [];
      grasslandMistPuffs = [];
      swayTrees = [];
      pondShaderUniforms = [];
      pondBobbers = [];
      pondJumpingFish = [];
      pondDuckFamily = [];
      pondMistPuffs = [];
      pondWillowCurtains = [];
      pondSplashInstanced = null;
      pondSplashEvents = [];
      forestShaderUniforms = [];
      forestFireflies = [];
      forestSquirrels = [];
      oceanShaderUniforms = [];
      oceanFishSchools = [];
      oceanTurtle = null;
      oceanJellyfish = [];
      oceanCrabs = [];
      oceanChestBubbles = [];
      oceanSwayRibbons = [];

      var stoneMat = matteMat(0x6d7782);
      var grassMatA = smoothMat(biomeId === 'pond' ? 0x266e46 : 0x227824, 0.78);

      if (biomeId === 'grassland') {
        populateGrasslandEnvironment();
        return;
      }

      if (biomeId === 'pond') {
        populatePondEnvironment();
        return;
      }

      if (biomeId === 'forest') {
        populateForestEnvironment();
        return;
      }

      if (biomeId === 'ocean') {
        populateOceanEnvironment();
        return;
      }
    }

    function buildHorizonGround() {
      var theme = BIOME_THEMES[currentBiomeId] || BIOME_THEMES.grassland;
      var isGrassland = currentBiomeId === 'grassland';
      islandRoot = new THREE.Group();

      var groundGeo = new THREE.PlaneGeometry(280, 280, 56, 56);
      groundGeo.rotateX(-Math.PI * 0.5);
      var posAttr = groundGeo.attributes.position;
      for (var v = 0; v < posAttr.count; v++) {
        var gx = posAttr.getX(v);
        var gz = posAttr.getZ(v);
        var dist = Math.sqrt(gx * gx + gz * gz);
        var gy = 0;
        if (dist > 6.5 && dist < 110) {
          var riseFactor = Math.sin(Math.min(1, (dist - 6.5) / 20.0) * Math.PI * 0.5);
          var fadeOut = 1.0 - Math.max(0, (dist - 68.0) / 42.0);
          var gentleRoll = Math.sin(gx * 0.11) * Math.cos(gz * 0.10) * 0.55 + Math.cos(gx * 0.06 + gz * 0.08) * 0.45;
          var backSwell = gz < -4.5 ? Math.min(1.8, (-gz - 4.5) * 0.06) : 0;
          gy = Math.max(0, (gentleRoll + backSwell) * riseFactor * Math.max(0, fadeOut));
        }
        posAttr.setY(v, gy);
      }
      groundGeo.computeVertexNormals();

      grassGroundTex = createGrassGroundTexture();
      pondGroundTex = createPondGroundTexture();
      forestGroundTex = createForestGroundTexture();
      oceanGroundTex = createOceanGroundTexture();
      topDiskMat = smoothMat(0xf2fff0, 0.88);
      if (isGrassland && grassGroundTex) {
        topDiskMat.map = grassGroundTex;
      } else if (currentBiomeId === 'pond' && pondGroundTex) {
        topDiskMat.map = pondGroundTex;
      } else if (currentBiomeId === 'forest' && forestGroundTex) {
        topDiskMat.map = forestGroundTex;
      } else if (currentBiomeId === 'ocean' && oceanGroundTex) {
        topDiskMat.map = oceanGroundTex;
      }
      groundMesh = new THREE.Mesh(groundGeo, topDiskMat);
      groundMesh.position.y = -0.025;
      groundMesh.receiveShadow = true;
      groundMesh.visible = false;
      islandRoot.add(groundMesh);

      grasslandTerrainMesh = createGrasslandTerrainMesh();
      grasslandTerrainMesh.visible = isGrassland;
      islandRoot.add(grasslandTerrainMesh);

      pondTerrainMesh = createPondTerrainMesh();
      pondTerrainMesh.visible = currentBiomeId === 'pond';
      islandRoot.add(pondTerrainMesh);

      forestTerrainMesh = createForestTerrainMesh();
      forestTerrainMesh.visible = currentBiomeId === 'forest';
      islandRoot.add(forestTerrainMesh);

      oceanTerrainMesh = createOceanTerrainMesh();
      oceanTerrainMesh.visible = currentBiomeId === 'ocean';
      islandRoot.add(oceanTerrainMesh);

      meadowMat = smoothMat(theme.meadow, 0.86);
      meadowMesh = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 9.0, 0.05, 48), meadowMat);
      meadowMesh.position.y = -0.018;
      meadowMesh.receiveShadow = true;
      meadowMesh.visible = false;
      islandRoot.add(meadowMesh);

      dirtMat = smoothMat(theme.dirt, 0.88);
      rockTipMat = smoothMat(theme.rock, 0.9);

      biomePropsGroup = new THREE.Group();
      islandRoot.add(biomePropsGroup);
      scene.add(islandRoot);
      populateBiomeProps(currentBiomeId);
    }

    function setBiome(biomeId) {
      var id = BIOME_THEMES[biomeId] ? biomeId : 'grassland';
      var isGrassland = id === 'grassland';
      var isPond = id === 'pond';
      var isForest = id === 'forest';
      var isOcean = id === 'ocean';
      currentBiomeId = id;
      var theme = BIOME_THEMES[id];

      if (skyUniforms) {
        skyUniforms.uTopColor.value.setHex(theme.skyTop);
        skyUniforms.uMidColor.value.setHex(theme.skyMid);
        skyUniforms.uHorizonColor.value.setHex(theme.skyHorizon);
        skyUniforms.uBottomColor.value.setHex(theme.skyBottom);
      }

      // Ocean uses deep cobalt-turquoise underwater depth fog so distant seabed contours melt seamlessly into open ocean!
      scene.fog = isOcean ? new THREE.FogExp2(0x045d8c, 0.032) : null;
      if (hemiLight) {
        var isGrass = id === 'grassland';
        hemiLight.intensity = isOcean ? 0.42 : (isGrass ? 0.48 : 0.38);
        hemiLight.color.setHex(isOcean ? 0x67e8f9 : 0x7ac5f8);
        hemiLight.groundColor.setHex(theme.rimTop);
      }
      if (fillLight) {
        fillLight.intensity = id === 'grassland' ? 0.24 : (isOcean ? 0.28 : 0.30);
      }
      if (creatureLight) {
        creatureLight.intensity = id === 'grassland' ? 0.86 : (isOcean ? 0.18 : 0.22);
      }
      if (sunLight) {
        sunLight.intensity = isOcean ? 1.12 : (isGrassland ? 1.14 : 1.22);
        sunLight.color.setHex(isOcean ? 0xd8f8ff : 0xfff0bc);
      }
      if (sunRaysGroup) {
        sunRaysGroup.visible = !isOcean;
      }
      if (sunCoreMesh) {
        sunCoreMesh.visible = !isOcean;
      }
      if (sunCoreMat) {
        sunCoreMat.color.setHex(0xffb703);
        sunCoreMat.transparent = false;
        sunCoreMat.opacity = 1.0;
        sunCoreMat.needsUpdate = true;
      }
      if (sunGlowMatRef && sunGlowMatRef.uniforms && sunGlowMatRef.uniforms.uColor) {
        sunGlowMatRef.uniforms.uColor.value.setHex(isOcean ? 0x7beeff : 0xffaa14);
      }
      for (var clVis = 0; clVis < clouds.length; clVis++) {
        clouds[clVis].group.visible = !isOcean;
      }
      if (renderer) {
        renderer.toneMappingExposure = id === 'grassland' ? 0.75 : (isOcean ? 0.82 : 0.80);
      }

      if (topDiskMat) {
        topDiskMat.map = isGrassland
          ? grassGroundTex
          : (isPond ? pondGroundTex : (isForest ? forestGroundTex : (isOcean ? oceanGroundTex : null)));
        topDiskMat.color.setHex(topDiskMat.map ? 0xf2fff0 : theme.rimTop);
        topDiskMat.roughness = 0.88;
        topDiskMat.needsUpdate = true;
      }
      if (groundMesh) {
        groundMesh.visible = false;
      }
      if (grasslandTerrainMesh) {
        grasslandTerrainMesh.visible = isGrassland;
      }
      if (pondTerrainMesh) {
        pondTerrainMesh.visible = isPond;
      }
      if (forestTerrainMesh) {
        forestTerrainMesh.visible = isForest;
      }
      if (oceanTerrainMesh) {
        oceanTerrainMesh.visible = isOcean;
      }
      if (meadowMat) {
        meadowMat.color.setHex(theme.meadow);
        meadowMat.roughness = 0.86;
        meadowMat.needsUpdate = true;
      }
      if (meadowMesh) {
        meadowMesh.visible = false;
      }
      if (dirtMat) {
        dirtMat.color.setHex(theme.dirt);
        dirtMat.needsUpdate = true;
      }
      if (rockTipMat) {
        rockTipMat.color.setHex(theme.rock);
        rockTipMat.needsUpdate = true;
      }

      populateBiomeProps(id);

      for (var i = 0; i < platforms.length; i++) {
        var slot = platforms[i];
        slot.padMat.color.setHex(slot.cardId ? theme.padDone : theme.padBase);
        if (slot.standardGroup) slot.standardGroup.visible = false;
        if (slot.naturalGroup) slot.naturalGroup.visible = isGrassland || isForest;
        if (slot.pondGroup) slot.pondGroup.visible = isPond;
        if (slot.oceanGroup) slot.oceanGroup.visible = isOcean;
        var mountY = (isGrassland || isForest) ? 0.238 : (isPond ? 0.118 : 0.135);
        slot.creatureMount.position.y = mountY;
        slot.cloneMount.position.y = mountY;
        slot.labelAnchorOffset.set(0, -0.14, 0.82);
      }

      for (var a = 0; a < arrows.length; a++) {
        if (arrows[a].stickGroup) arrows[a].stickGroup.visible = false;
        if (arrows[a].lineGroup) arrows[a].lineGroup.visible = true;
      }

      setLayoutMode(isPortraitMode);
    }

    function createDriftingLeafGeometry() {
      var geo = new THREE.PlaneGeometry(0.22, 0.13, 2, 2);
      var pos = geo.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        var x = pos.getX(i);
        var y = pos.getY(i);
        var taper = 1.0 - (Math.abs(x) / 0.11) * 0.72;
        pos.setY(i, y * taper);
        pos.setZ(i, (x * x) * 10.0 - Math.abs(y) * 0.16);
      }
      geo.computeVertexNormals();
      return geo;
    }

    function buildClouds() {
      // Soft sculpted cartoon cumulus clouds gliding high in the clear upper sky
      var cloudTopMat = smoothMat(0xfcfdff, 0.86);
      var cloudBellyMat = smoothMat(0xdcebff, 0.90);
      var puffGeo = new THREE.SphereGeometry(1.0, 12, 9);
      var cloudConfigs = [
        { x: -12.8, y: 5.15, z: -29.5, scale: 1.24, speed: 0.16 },
        { x: -5.2, y: 5.55, z: -31.0, scale: 1.15, speed: 0.14 },
        { x: 9.6, y: 5.05, z: -28.5, scale: 1.28, speed: 0.17 },
        { x: 17.5, y: 5.35, z: -31.5, scale: 1.38, speed: 0.15 }
      ];
      for (var i = 0; i < cloudConfigs.length; i++) {
        var cfg = cloudConfigs[i];
        var cGroup = new THREE.Group();
        var puffs = [
          [0, 0.10, 0, 0.56, 1.32, 0.84, 0.92, true],
          [-0.48, -0.02, 0.04, 0.44, 1.25, 0.78, 0.88, true],
          [0.52, -0.04, -0.02, 0.46, 1.28, 0.76, 0.88, true],
          [0.16, 0.24, 0.06, 0.38, 1.18, 0.82, 0.86, true],
          [-0.22, 0.20, -0.05, 0.34, 1.15, 0.80, 0.84, true],
          [0.02, -0.14, 0.04, 0.52, 1.55, 0.50, 0.90, false]
        ];
        for (var j = 0; j < puffs.length; j++) {
          var pf = puffs[j];
          var m = new THREE.Mesh(puffGeo, pf[7] ? cloudTopMat : cloudBellyMat);
          m.scale.set(pf[3] * pf[4], pf[3] * pf[5], pf[3] * pf[6]);
          m.position.set(pf[0], pf[1], pf[2]);
          cGroup.add(m);
        }
        cGroup.position.set(cfg.x, cfg.y, cfg.z);
        cGroup.scale.setScalar(cfg.scale);
        scene.add(cGroup);
        clouds.push({
          group: cGroup,
          baseY: cfg.y,
          speed: cfg.speed,
          phase: i * 1.4
        });
      }
    }

    function buildAmbientMotes() {
      // Minimal subtle 3D pollen specks (reduced count, no washout)
      var moteGeo = new THREE.OctahedronGeometry(0.04, 0);
      var moteMat = new THREE.MeshBasicMaterial({
        color: 0xf7e38b,
        transparent: true,
        opacity: 0.42
      });
      for (var i = 0; i < 6; i++) {
        var px = (Math.random() - 0.5) * 7.2;
        var py = 0.8 + Math.random() * 1.8;
        var pz = (Math.random() - 0.5) * 5.6;
        var mesh = new THREE.Mesh(moteGeo, moteMat);
        mesh.position.set(px, py, pz);
        scene.add(mesh);
        ambientMotes.push({
          mesh: mesh,
          baseX: px,
          baseY: py,
          baseZ: pz,
          phase: Math.random() * Math.PI * 2,
          speed: 0.5 + Math.random() * 0.4
        });
      }
    }

    function createNaturalPlatformGroup(slotIndex, ringMat) {
      var nat = new THREE.Group();
      var isStump = slotIndex % 2 === 0;

      if (isStump) {
        // Cartoon tree stump with flared roots, warm wood-grain slab & side leaf sprout
        var barkMat = smoothMat(0x7d4c2a, 0.84);
        var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.84, 0.34, 18), barkMat);
        trunk.position.y = 0.04;
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        nat.add(trunk);

        for (var rt = 0; rt < 5; rt++) {
          var ra = (rt / 5) * Math.PI * 2 + 0.3;
          var rootBulge = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), barkMat);
          rootBulge.scale.set(1.1, 0.55, 1.35);
          rootBulge.position.set(Math.sin(ra) * 0.72, -0.06, Math.cos(ra) * 0.72);
          rootBulge.rotation.y = ra;
          rootBulge.castShadow = true;
          rootBulge.receiveShadow = true;
          nat.add(rootBulge);
        }

        var topRingWood = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.65, 0.05, 18), smoothMat(0xe5ba78, 0.78));
        topRingWood.position.y = 0.21;
        topRingWood.receiveShadow = true;
        nat.add(topRingWood);

        var innerWood = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 16), smoothMat(0xd49c54, 0.8));
        innerWood.position.y = 0.23;
        innerWood.receiveShadow = true;
        nat.add(innerWood);

        var sprout = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), smoothMat(0x42bf49, 0.7));
        sprout.scale.set(1.3, 0.6, 0.9);
        sprout.position.set(0.66, 0.06, 0.28);
        sprout.rotation.z = 0.4;
        nat.add(sprout);
      } else {
        // Chunky rounded river boulder capped with plush emerald moss pillow
        var rockMat = smoothMat(0x8896a4, 0.84);
        var stoneBase = new THREE.Mesh(new THREE.SphereGeometry(0.76, 18, 14), rockMat);
        stoneBase.scale.set(1.12, 0.36, 1.04);
        stoneBase.position.y = 0.02;
        stoneBase.castShadow = true;
        stoneBase.receiveShadow = true;
        nat.add(stoneBase);

        var mossPillow = new THREE.Mesh(new THREE.SphereGeometry(0.64, 16, 12), smoothMat(0x46bd42, 0.78));
        mossPillow.scale.set(1.06, 0.14, 1.0);
        mossPillow.position.y = 0.15;
        mossPillow.receiveShadow = true;
        nat.add(mossPillow);

        var accentStone = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), rockMat);
        accentStone.scale.set(1.15, 0.7, 1.0);
        accentStone.position.set(-0.66, -0.02, 0.36);
        accentStone.castShadow = true;
        nat.add(accentStone);
      }

      var natRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.036, 8, 28), ringMat);
      natRing.rotation.x = Math.PI * 0.5;
      natRing.position.y = 0.05;
      nat.add(natRing);

      return nat;
    }

    function createPondPlatformGroup(slotIndex, ringMat) {
      var pg = new THREE.Group();
      var isLilyPad = slotIndex % 2 === 0;

      if (isLilyPad) {
        // Large sculpted emerald lily pad with matched rim collar, delicate leaf veins & blossom bud (top y = 0.118)
        var padRimMat = smoothMat(0x166534, 0.56);
        var padTopMat = smoothMat(0x32bd48, 0.38);
        var veinMat = smoothMat(0x52cf46, 0.44);

        var padRim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.85, 0.78, 0.042, 28, 1, false, 0.28, Math.PI * 1.84),
          padRimMat
        );
        padRim.position.y = 0.088;
        padRim.castShadow = true;
        padRim.receiveShadow = true;
        pg.add(padRim);

        var padTop = new THREE.Mesh(
          new THREE.CylinderGeometry(0.80, 0.80, 0.018, 28, 1, false, 0.28, Math.PI * 1.84),
          padTopMat
        );
        padTop.position.y = 0.109;
        padTop.receiveShadow = true;
        pg.add(padTop);

        for (var v = 0; v < 7; v++) {
          var va = 0.58 + (v / 6) * (Math.PI * 1.56);
          var vein = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.011, 0.56, 5), veinMat);
          vein.rotation.x = Math.PI * 0.5;
          vein.rotation.z = -va;
          vein.position.set(Math.sin(va) * 0.35, 0.118, Math.cos(va) * 0.35);
          pg.add(vein);
        }

        // Delicate miniature multi-petal lotus flower at outer back edge (clear of centered character!)
        var petalColor = slotIndex === 0 ? 0xff78a6 : 0xffffff;
        var flOut = smoothMat(petalColor, 0.44);
        var budGrp = new THREE.Group();
        budGrp.position.set(-0.54, 0.14, -0.44);
        budGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 7), smoothMat(0xfacc15, 0.45)));
        for (var bp = 0; bp < 5; bp++) {
          var ba = (bp / 5) * Math.PI * 2;
          var pet = new THREE.Mesh(new THREE.SphereGeometry(0.044, 7, 6), flOut);
          pet.scale.set(0.65, 0.45, 1.35);
          pet.position.set(Math.sin(ba) * 0.048, 0.015, Math.cos(ba) * 0.048);
          pet.rotation.set(0.45, ba, 0);
          budGrp.add(pet);
        }
        pg.add(budGrp);
      } else {
        // Wide sculpted mossy flat stepping stone protruding cleanly above water (top y = 0.118)
        var wetRockMat = smoothMat(0x4a5968, 0.28);
        var wetCapMat = smoothMat(0x637384, 0.32);

        var wetBase = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 1), wetRockMat);
        wetBase.scale.set(1.18, 0.24, 1.06);
        wetBase.position.y = 0.032;
        wetBase.castShadow = true;
        wetBase.receiveShadow = true;
        pg.add(wetBase);

        var flatSlab = new THREE.Mesh(new THREE.CylinderGeometry(0.69, 0.77, 0.056, 22), wetCapMat);
        flatSlab.scale.set(1.06, 1.0, 0.96);
        flatSlab.position.y = 0.090;
        flatSlab.castShadow = true;
        flatSlab.receiveShadow = true;
        pg.add(flatSlab);

        var sidePeb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), wetRockMat);
        sidePeb.scale.set(1.25, 0.60, 1.0);
        sidePeb.position.set(0.64, 0.04, 0.32);
        sidePeb.castShadow = true;
        pg.add(sidePeb);

        for (var mp = 0; mp < 2; mp++) {
          var mossTouch = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13 - mp * 0.03, 1), smoothMat(0x2ca341, 0.66));
          mossTouch.scale.set(1.3, 0.42, 0.95);
          mossTouch.position.set(-0.56 + mp * 0.14, 0.112, -0.28 - mp * 0.10);
          pg.add(mossTouch);
        }
      }

      var pondRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.036, 8, 28), ringMat);
      pondRing.rotation.x = Math.PI * 0.5;
      pondRing.position.y = 0.072;
      pg.add(pondRing);

      return pg;
    }

    function createOceanPlatformGroup(slotIndex, ringMat) {
      var og = new THREE.Group();
      var isShell = slotIndex % 2 === 0;

      if (isShell) {
        // Large sculpted scalloped fan shell with warm peach-coral rim, visible fan flutes & warm cream interior (top y = 0.135)
        var shellOuterMat = smoothMat(0xe87a62, 0.58);
        var shellRimMat = smoothMat(0xf7ac92, 0.54);
        var shellInnerMat = smoothMat(0xfde8d7, 0.44);
        var ridgeMat = smoothMat(0xd6684f, 0.60);

        var shellDish = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.72, 0.10, 28), shellOuterMat);
        shellDish.position.y = 0.055;
        shellDish.scale.set(1.08, 1.0, 0.98);
        shellDish.castShadow = true;
        shellDish.receiveShadow = true;
        og.add(shellDish);

        // Fluted scalloped edge lobes around shell arc so shell silhouette pops cleanly from above & 3/4 view!
        for (var sc = 0; sc < 9; sc++) {
          var sa = -1.35 + (sc / 8) * 2.70;
          var lobe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), sc % 2 === 0 ? shellOuterMat : shellRimMat);
          lobe.scale.set(1.05, 0.34, 1.15);
          lobe.position.set(Math.sin(sa) * 0.78, 0.095, Math.cos(sa) * 0.72);
          lobe.rotation.y = sa;
          lobe.castShadow = true;
          lobe.receiveShadow = true;
          og.add(lobe);
        }

        var pearlCup = new THREE.Mesh(new THREE.CylinderGeometry(0.70, 0.70, 0.036, 24), shellInnerMat);
        pearlCup.position.y = 0.118;
        pearlCup.scale.set(1.04, 1.0, 0.94);
        pearlCup.receiveShadow = true;
        og.add(pearlCup);

        // Prominent raised scallop hinge ears behind & clearly raised radiating shell ridges on top surface
        for (var e = -1; e <= 1; e += 2) {
          var ear = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.22), shellOuterMat);
          ear.position.set(e * 0.24, 0.055, -0.78);
          ear.rotation.y = e * -0.18;
          ear.castShadow = true;
          og.add(ear);
        }
        for (var rg = 0; rg < 7; rg++) {
          var ra = -1.08 + (rg / 6) * 2.16;
          var rib = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.62, 4, 6), ridgeMat);
          rib.rotation.set(Math.PI * 0.5, ra, 0);
          rib.position.set(Math.sin(ra) * 0.42, 0.125, -0.05 + Math.cos(ra) * 0.38);
          og.add(rib);
        }
      } else {
        // Sea-worn ocean reef rock flat perch with tiny coral barnacle accent (flat top y = 0.135)
        var reefRockMat = smoothMat(0x52657a, 0.68);
        var reefTopMat = smoothMat(0x6b8096, 0.62);

        var rockBase = new THREE.Mesh(new THREE.SphereGeometry(0.84, 20, 14), reefRockMat);
        rockBase.scale.set(1.12, 0.26, 1.02);
        rockBase.position.y = 0.028;
        rockBase.castShadow = true;
        rockBase.receiveShadow = true;
        og.add(rockBase);

        var rockTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 0.06, 20), reefTopMat);
        rockTop.scale.set(1.06, 1.0, 0.96);
        rockTop.position.y = 0.105;
        rockTop.castShadow = true;
        rockTop.receiveShadow = true;
        og.add(rockTop);

        var barnacleMat = smoothMat(0xeab308, 0.58);
        for (var bn = 0; bn < 3; bn++) {
          var barn = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.055, 8), barnacleMat);
          barn.position.set(-0.58 + bn * 0.11, 0.115, -0.36 + (bn % 2) * 0.08);
          og.add(barn);
        }
      }

      var oceanRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.036, 8, 28), ringMat);
      oceanRing.rotation.x = Math.PI * 0.5;
      oceanRing.position.y = 0.065;
      og.add(oceanRing);

      return og;
    }

    function buildPlatformsAndArrows() {
      var isGrassland = currentBiomeId === 'grassland';
      var isPond = currentBiomeId === 'pond';
      var isForest = currentBiomeId === 'forest';
      var isOcean = currentBiomeId === 'ocean';
      var theme = BIOME_THEMES[currentBiomeId] || BIOME_THEMES.grassland;
      gameGroup = new THREE.Group();
      scene.add(gameGroup);

      // Standard disc geometry for non-grassland biomes (Pond, Forest, Ocean)
      var diskGeo = new THREE.CylinderGeometry(0.62, 0.68, 0.2, 12);
      var padGeo = new THREE.CylinderGeometry(0.50, 0.52, 0.05, 12);
      var ringGeo = new THREE.TorusGeometry(0.65, 0.042, 8, 24);
      var hitGeo = new THREE.CylinderGeometry(0.76, 0.76, 1.35, 12);
      var pipGeo = new THREE.SphereGeometry(0.048, 8, 8);
      var pipMat = matteMat(0xd99e1e);

      for (var i = 0; i < MAX_CHAIN_STEPS; i++) {
        var root = new THREE.Group();
        root.visible = i < activeStepCount;

        var standardGroup = new THREE.Group();
        var diskMat = matteMat(0xcbd5df);
        var disk = new THREE.Mesh(diskGeo, diskMat);
        disk.receiveShadow = true;
        disk.castShadow = true;
        standardGroup.add(disk);

        var padMat = matteMat(theme.padBase);
        var pad = new THREE.Mesh(padGeo, padMat);
        pad.position.y = 0.11;
        pad.receiveShadow = true;
        standardGroup.add(pad);

        var ringMat = new THREE.MeshStandardMaterial({
          color: 0x2a85c7,
          emissive: 0x165382,
          emissiveIntensity: 0.1,
          roughness: 0.75,
          metalness: 0
        });
        var ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.y = 0.12;
        standardGroup.add(ring);

        var pipCount = i + 1;
        var spacing = 0.13;
        var startX = -((pipCount - 1) * spacing) * 0.5;
        for (var k = 0; k < pipCount; k++) {
          var pip = new THREE.Mesh(pipGeo, pipMat);
          pip.position.set(startX + k * spacing, 0.09, 0.65);
          pip.castShadow = true;
          standardGroup.add(pip);
        }
        standardGroup.visible = false;
        root.add(standardGroup);

        var naturalGroup = createNaturalPlatformGroup(i, ringMat);
        naturalGroup.visible = isGrassland || isForest;
        root.add(naturalGroup);

        var pondGroup = createPondPlatformGroup(i, ringMat);
        pondGroup.visible = isPond;
        root.add(pondGroup);

        var oceanGroup = createOceanPlatformGroup(i, ringMat);
        oceanGroup.visible = isOcean;
        root.add(oceanGroup);

        var mountY = (isGrassland || isForest) ? 0.238 : (isPond ? 0.118 : 0.135);
        var creatureMount = new THREE.Group();
        creatureMount.position.y = mountY;
        root.add(creatureMount);

        var cloneMount = new THREE.Group();
        cloneMount.position.y = mountY;
        root.add(cloneMount);

        var hitMesh = new THREE.Mesh(
          hitGeo,
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitMesh.position.y = 0.62;
        hitMesh.userData.slotIndex = i;
        root.add(hitMesh);
        hitTargets.push(hitMesh);

        gameGroup.add(root);

        platforms.push({
          index: i,
          root: root,
          standardGroup: standardGroup,
          naturalGroup: naturalGroup,
          pondGroup: pondGroup,
          oceanGroup: oceanGroup,
          targetPos: new THREE.Vector3(),
          labelAnchorOffset: new THREE.Vector3(0, -0.14, 0.82),
          diskMat: diskMat,
          padMat: padMat,
          ring: ring,
          ringMat: ringMat,
          creatureMount: creatureMount,
          cloneMount: cloneMount,
          creature: null,
          cardId: null,
          anim: 'idle',
          animStartedAt: 0,
          animDuration: 0,
          targetScale: 1,
          currentScale: 1,
          targetOpacity: 1,
          currentOpacity: 1,
          wrongFlashUntil: 0,
          ringBaseColor: 0x2a85c7,
          ringBaseEmissive: 0x165382,
          ringBaseIntensity: 0.1
        });
      }

      // Connector trails: Thin curved glowing line with sleek single arrowhead for Grassland; classic stick arrows for other biomes
      var headGeo = new THREE.ConeGeometry(0.064, 0.16, 10);
      var midHeadGeo = new THREE.ConeGeometry(0.050, 0.12, 8);
      for (var a = 0; a < MAX_CHAIN_STEPS - 1; a++) {
        var arrowMat = new THREE.MeshStandardMaterial({
          color: 0xffd23f,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.42,
          transparent: true,
          opacity: 0.94,
          roughness: 0.35,
          metalness: 0
        });

        var stickGroup = new THREE.Group();
        var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), arrowMat);
        shaft.rotation.x = Math.PI * 0.5;
        shaft.castShadow = true;
        stickGroup.add(shaft);

        var head = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 8), arrowMat);
        head.rotation.x = Math.PI * 0.5;
        head.position.z = 0.56;
        head.castShadow = true;
        stickGroup.add(head);
        stickGroup.visible = false;
        gameGroup.add(stickGroup);

        // Faint -> glowing thin curved arrow trail with crisp arrowhead across all 4 biomes
        var lineMat = new THREE.MeshStandardMaterial({
          color: 0xfde047,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.16,
          transparent: true,
          opacity: 0.30,
          roughness: 0.28,
          metalness: 0
        });
        var lineGroup = new THREE.Group();
        var lineMesh = new THREE.Mesh(new THREE.BufferGeometry(), lineMat);
        var headMesh = new THREE.Mesh(headGeo, lineMat);
        var midHeadMesh = new THREE.Mesh(midHeadGeo, lineMat);
        midHeadMesh.visible = false;
        lineGroup.add(lineMesh, headMesh, midHeadMesh);
        lineGroup.visible = true;
        gameGroup.add(lineGroup);

        arrows.push({
          stickGroup: stickGroup,
          lineGroup: lineGroup,
          lineMesh: lineMesh,
          headMesh: headMesh,
          midHeadMesh: midHeadMesh,
          lineMat: lineMat,
          curve: null,
          shaft: shaft,
          head: head,
          mat: arrowMat,
          broken: false,
          lit: false
        });
      }
    }

    function buildEnergyOrb() {
      energyOrb = new THREE.Group();
      var core = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0xffe45e, fog: false })
      );
      var shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 14, 10),
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
          fog: false
        })
      );
      energyOrb.add(core, shell);
      energyOrb.visible = false;
      gameGroup.add(energyOrb);

      var trailGeo = new THREE.OctahedronGeometry(0.085, 0);
      for (var i = 0; i < 12; i++) {
        var dot = new THREE.Mesh(
          trailGeo,
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xffeb6e : 0xffb703,
            transparent: true,
            opacity: 0.92 - i * 0.06,
            fog: false
          })
        );
        dot.visible = false;
        gameGroup.add(dot);
        energyTrail.push({ mesh: dot, pos: new THREE.Vector3(), phase: i * 0.55 });
      }
    }

    function setGameplayVisible(visible) {
      if (gameGroup) {
        gameGroup.visible = !!visible;
      }
    }

    function spawnBurst(worldPos, hexColor, count) {
      var n = count || 7;
      var burstGeo = new THREE.OctahedronGeometry(0.06, 0);
      var burstMat = new THREE.MeshBasicMaterial({
        color: hexColor || 0xe6b822,
        transparent: true,
        opacity: 0.85,
        fog: false
      });
      for (var i = 0; i < n; i++) {
        var mesh = new THREE.Mesh(burstGeo, burstMat.clone());
        mesh.position.set(worldPos.x, worldPos.y + 0.56, worldPos.z);
        var ang = Math.random() * Math.PI * 2;
        var spd = 1.0 + Math.random() * 1.6;
        scene.add(mesh);
        burstMotes.push({
          mesh: mesh,
          vx: Math.cos(ang) * spd,
          vy: 1.5 + Math.random() * 1.7,
          vz: Math.sin(ang) * spd,
          age: 0,
          life: 0.55
        });
      }
    }

    var CONE_UP_VEC = new THREE.Vector3(0, 1, 0);

    function syncArrowGlowStyle(arr, forceBurstGlow) {
      if (!arr || !arr.lineMat) return;
      if (arr.broken) {
        arr.lineMat.color.setHex(0x64748b);
        arr.lineMat.emissive.setHex(0x334155);
        arr.lineMat.emissiveIntensity = 0.04;
        arr.lineMat.opacity = 0.22;
      } else if (forceBurstGlow) {
        arr.lineMat.color.setHex(0xfff07a);
        arr.lineMat.emissive.setHex(0xf59e0b);
        arr.lineMat.emissiveIntensity = 0.92;
        arr.lineMat.opacity = 1.0;
      } else if (arr.lit) {
        arr.lineMat.color.setHex(0xffd43b);
        arr.lineMat.emissive.setHex(0xf59e0b);
        arr.lineMat.emissiveIntensity = 0.54;
        arr.lineMat.opacity = 0.88;
      } else {
        arr.lineMat.color.setHex(0xfde68a);
        arr.lineMat.emissive.setHex(0xf59e0b);
        arr.lineMat.emissiveIntensity = 0.14;
        arr.lineMat.opacity = 0.30;
      }
    }

    function updateArrowTransforms() {
      var arrowCount = Math.min(arrows.length, Math.max(0, activeStepCount - 1));
      for (var i = 0; i < arrows.length; i++) {
        var arr = arrows[i];
        arr.stickGroup.visible = false;
        if (i >= arrowCount || !platforms[i] || !platforms[i + 1]) {
          arr.curve = null;
          if (arr.lineGroup) arr.lineGroup.visible = false;
          continue;
        }
        var from = platforms[i].targetPos;
        var to = platforms[i + 1].targetPos;

        // Thin curved glowing line + sleek arrowhead
        var startPt = new THREE.Vector3().lerpVectors(from, to, 0.24);
        var endPt = new THREE.Vector3().lerpVectors(from, to, 0.74);
        startPt.y += 0.52;
        endPt.y += 0.52;
        var ctrlPt = new THREE.Vector3().addVectors(startPt, endPt).multiplyScalar(0.5);
        ctrlPt.y += 0.56;

        var bezierPts = [];
        for (var s = 0; s <= 12; s++) {
          var u = s / 12;
          var inv = 1 - u;
          bezierPts.push(new THREE.Vector3(
            inv * inv * startPt.x + 2 * inv * u * ctrlPt.x + u * u * endPt.x,
            inv * inv * startPt.y + 2 * inv * u * ctrlPt.y + u * u * endPt.y,
            inv * inv * startPt.z + 2 * inv * u * ctrlPt.z + u * u * endPt.z
          ));
        }
        var curve = new THREE.CatmullRomCurve3(bezierPts);
        arr.curve = curve;

        if (arr.lineMesh.geometry) arr.lineMesh.geometry.dispose();
        arr.lineMesh.geometry = new THREE.TubeGeometry(curve, 24, 0.026, 8, false);

        var tipPos = curve.getPointAt(0.91);
        var tipTan = curve.getTangentAt(0.91).normalize();
        arr.headMesh.position.copy(tipPos);
        arr.headMesh.quaternion.setFromUnitVectors(CONE_UP_VEC, tipTan);
        arr.midHeadMesh.visible = false;

        arr.lineGroup.visible = !homeShowcaseMode;
        syncArrowGlowStyle(arr, false);
      }
    }

    function applyPlatformTargetsImmediate() {
      var padScale = activeStepCount === 5 ? (isPortraitMode ? 0.88 : 0.90) : 1.0;
      var lblZ = activeStepCount === 5 ? 0.74 : 0.82;
      for (var i = 0; i < platforms.length; i++) {
        platforms[i].root.visible = i < activeStepCount;
        platforms[i].root.position.copy(platforms[i].targetPos);
        platforms[i].root.scale.setScalar(padScale);
        platforms[i].labelAnchorOffset.set(0, -0.14, lblZ);
      }
      updateArrowTransforms();
    }

    function setLayoutMode(isPortrait) {
      isPortraitMode = !!isPortrait;
      var isPond = currentBiomeId === 'pond';
      var isOcean = currentBiomeId === 'ocean';
      var flatFloor = isPond || isOcean;
      var nSteps = homeShowcaseMode ? 4 : activeStepCount;

      if (islandRoot) islandRoot.scale.set(1.0, 1.0, 1.0);

      if (isPortraitMode) {
        if (nSteps === 3) {
          platforms[0].targetPos.set(-1.02, 0.02, 2.02);
          platforms[1].targetPos.set(1.12, flatFloor ? 0.02 : 0.04, 0.14);
          platforms[2].targetPos.set(0.06, flatFloor ? 0.02 : 0.06, -2.56);
          baseDist = 12.1;
          basePitch = 0.50;
          baseTarget.set(0, 0.48, -0.22);
        } else if (nSteps === 5) {
          platforms[0].targetPos.set(-1.05, 0.02, 2.92);
          platforms[1].targetPos.set(1.10, flatFloor ? 0.02 : 0.04, 1.56);
          platforms[2].targetPos.set(-1.08, flatFloor ? 0.02 : 0.05, 0.10);
          platforms[3].targetPos.set(1.24, flatFloor ? 0.02 : 0.06, -1.12);
          platforms[4].targetPos.set(0.06, flatFloor ? 0.02 : 0.08, -3.52);
          baseDist = 14.35;
          basePitch = 0.54;
          baseTarget.set(0, 0.54, -0.24);
        } else {
          // 4-step zigzag with clean separation & upper-sky sun clearance on phones
          var pBaseY0 = 0.02;
          var pBaseY1 = flatFloor ? 0.02 : 0.04;
          var pBaseY2 = flatFloor ? 0.02 : 0.06;
          var pBaseY3 = flatFloor ? 0.02 : 0.08;
          platforms[0].targetPos.set(-1.12, pBaseY0, 2.28);
          platforms[1].targetPos.set(1.18, pBaseY1, 0.88);
          platforms[2].targetPos.set(-0.68, pBaseY2, -0.96);
          platforms[3].targetPos.set((isPond || isOcean) ? 0.66 : 0.58, pBaseY3, -2.78);
          baseDist = 11.8;
          basePitch = 0.42;
          baseTarget.set(0, 0.46, -0.25);
        }

        if (sunGroup) {
          var sunY = nSteps === 5 ? 1.85 : (nSteps === 3 ? 2.45 : 3.85);
          sunGroup.position.set(-5.35, sunY, -28.0);
          sunGroup.scale.setScalar(1.02);
        }
        camera.fov = 54;
        baseYaw = 0.0;
      } else {
        if (nSteps === 3) {
          platforms[0].targetPos.set(-2.65, flatFloor ? 0.02 : 0.04, 0.32);
          platforms[1].targetPos.set(0.00, flatFloor ? 0.02 : 0.06, -0.45);
          platforms[2].targetPos.set(2.65, flatFloor ? 0.02 : 0.04, 0.32);
          baseDist = 9.15;
          basePitch = 0.21;
          baseTarget.set(0, 0.65, -0.10);
        } else if (nSteps === 5) {
          platforms[0].targetPos.set(-4.08, flatFloor ? 0.02 : 0.04, 0.68);
          platforms[1].targetPos.set(-2.04, flatFloor ? 0.02 : 0.06, -0.56);
          platforms[2].targetPos.set(0.00, flatFloor ? 0.02 : 0.05, 0.54);
          platforms[3].targetPos.set(2.04, flatFloor ? 0.02 : 0.06, -0.56);
          platforms[4].targetPos.set(4.08, flatFloor ? 0.02 : 0.04, 0.68);
          baseDist = 10.65;
          basePitch = 0.25;
          baseTarget.set(0, 0.72, -0.08);
        } else {
          // Existing 4-step arc preserved unchanged!
          platforms[0].targetPos.set(-3.28, flatFloor ? 0.02 : 0.04, 0.45);
          platforms[1].targetPos.set(-1.10, flatFloor ? 0.02 : 0.06, -0.45);
          platforms[2].targetPos.set(1.10, flatFloor ? 0.02 : 0.06, -0.45);
          platforms[3].targetPos.set(3.28, flatFloor ? 0.02 : 0.04, 0.45);
          baseDist = 9.75;
          basePitch = 0.21;
          baseTarget.set(0, 0.65, -0.10);
        }

        if (sunGroup) {
          sunGroup.position.set(-15.8, 6.85, -34.0);
          sunGroup.scale.setScalar(1.14);
        }
        camera.fov = 42;
        baseYaw = 0.02;
      }

      if (sunGroup && skyUniforms && skyUniforms.uSunDir) {
        skyUniforms.uSunDir.value.copy(sunGroup.position).normalize();
      }

      if (!homeIntro || !homeIntro.active) {
        targetYaw = baseYaw;
        targetPitch = basePitch;
        targetDist = baseDist;
      }

      var cloudBaseY = isPortraitMode ? 3.55 : 5.35;
      for (var clIdx = 0; clIdx < clouds.length; clIdx++) {
        clouds[clIdx].baseY = cloudBaseY + (clIdx % 2) * 0.28;
        clouds[clIdx].group.position.y = clouds[clIdx].baseY;
      }

      camera.updateProjectionMatrix();
      applyPlatformTargetsImmediate();
    }

    function setStepCount(count) {
      var clamped = Math.max(3, Math.min(MAX_CHAIN_STEPS, count || 4));
      activeStepCount = clamped;
      setLayoutMode(isPortraitMode);
    }

    function setHomeShowcaseMode(enabled) {
      homeShowcaseMode = !!enabled;
      var isGrassland = currentBiomeId === 'grassland';
      var isPond = currentBiomeId === 'pond';
      var isOcean = currentBiomeId === 'ocean';

      if (!homeShowcaseMode) {
        homeIntro = null;
        promoZoomActive = false;
        promoTrans = null;
        promoHoveredTotem = null;
        if (onHomeCreatureHover) onHomeCreatureHover(null, 0, 0);
        for (var rs = 0; rs < platforms.length; rs++) {
          var pSlot = platforms[rs];
          pSlot.root.visible = rs < activeStepCount;
          if (pSlot.naturalGroup) pSlot.naturalGroup.visible = isGrassland || currentBiomeId === 'forest';
          if (pSlot.pondGroup) pSlot.pondGroup.visible = isPond;
          if (pSlot.oceanGroup) pSlot.oceanGroup.visible = isOcean;
          var restoreY = (isGrassland || currentBiomeId === 'forest') ? 0.238 : (isPond ? 0.118 : 0.135);
          pSlot.creatureMount.position.y = restoreY;
          pSlot.cloneMount.position.y = restoreY;
        }
        for (var ra = 0; ra < arrows.length; ra++) {
          if (arrows[ra].lineGroup) arrows[ra].lineGroup.visible = ra < activeStepCount - 1;
        }
        return;
      }

      if (!promoScene) initPromoHome();
      setGameplayVisible(false);
      promoZoomActive = false;
      promoHoveredTotem = null;
      updatePromoCameraFraming();
      if (renderer) renderer.toneMappingExposure = 0.78;
      setHomeBiome(promoBiomeId);
      if (onLabelsUpdate && sceneMode === 'game') onLabelsUpdate([]);
    }

    function reactHomeCreature(cardId) {
      var slot = findSlotByCardId(cardId);
      if (!slot || !slot.creature) return;
      if (cardId === 'grasshopper') {
        slot.anim = 'hop';
        slot.animDuration = 1.25;
      } else if (cardId === 'frog') {
        slot.anim = 'eat';
        slot.animDuration = 1.20;
      } else if (cardId === 'snake') {
        slot.anim = 'eat';
        slot.animDuration = 1.25;
      } else {
        slot.anim = 'happy';
        slot.animDuration = 1.25;
      }
      slot.animStartedAt = clockTime;
      if (!reducedMotion) {
        spawnBurst(slot.targetPos, cardId === 'grass' ? 0x4ade80 : 0xffd23f, 10);
      }
    }

    function resetView() {
      homeIntro = null;
      targetYaw = baseYaw;
      targetPitch = basePitch;
      targetDist = baseDist;
      zoomFocus = null;
      inspectFocus = null;
    }

    function setAllCreaturesAnim(animName) {
      var name = animName || 'idle';
      var dur = (name === 'hop' || name === 'eat') ? 1.8 : 0;
      for (var i = 0; i < platforms.length; i++) {
        if (platforms[i].creature) {
          platforms[i].anim = name;
          platforms[i].animStartedAt = clockTime;
          platforms[i].animDuration = dur;
        }
      }
      if (name === 'hop' || name === 'happy') {
        spawnBurst(new THREE.Vector3(0, 0.4, 0), 0xffd23f, 8);
      }
    }

    function triggerCameraZoom(worldTarget, durationSec) {
      zoomFocus = {
        target: new THREE.Vector3(worldTarget.x, worldTarget.y + 0.45, worldTarget.z),
        distMul: 0.82,
        elapsed: 0,
        duration: durationSec || 1.2
      };
    }

    function focusOnSlot(slotIndex, creatureHeight) {
      var slot = platforms[slotIndex];
      if (!slot) return;
      zoomFocus = null;
      var h = Math.max(0.75, creatureHeight || 1.25);
      var fy = slot.targetPos.y + h * 0.28;
      var frameH = Math.max(1.35, h * 1.15);
      var halfFov = THREE.MathUtils.degToRad((camera.fov || 44) * 0.5);
      var distByHeight = (frameH / (2 * Math.tan(halfFov))) * (isPortraitMode ? 1.85 : 1.32);
      var minD = isPortraitMode ? 2.75 : 2.35;
      var zoomDist = clamp(distByHeight, minD, 4.95);
      targetYaw = baseYaw;
      targetPitch = isPortraitMode ? 0.36 : 0.24;
      inspectFocus = {
        target: new THREE.Vector3(slot.targetPos.x, fy, slot.targetPos.z),
        dist: zoomDist
      };
    }

    function clearInspectFocus() {
      if (!inspectFocus) return;
      inspectFocus = null;
      targetYaw = baseYaw;
      targetPitch = basePitch;
      targetDist = baseDist;
    }

    function setRingStyle(slot, colorHex, emissiveHex, intensity) {
      slot.ringBaseColor = colorHex;
      slot.ringBaseEmissive = emissiveHex;
      slot.ringBaseIntensity = intensity;
      slot.ringMat.color.setHex(colorHex);
      slot.ringMat.emissive.setHex(emissiveHex);
      slot.ringMat.emissiveIntensity = intensity;
    }

    function clearClones(slot) {
      while (slot.cloneMount.children.length > 0) {
        slot.cloneMount.remove(slot.cloneMount.children[0]);
      }
    }

    function clearSlotCreature(slot) {
      clearClones(slot);
      while (slot.creatureMount.children.length > 0) {
        slot.creatureMount.remove(slot.creatureMount.children[0]);
      }
      slot.creature = null;
      slot.cardId = null;
      slot.anim = 'idle';
      slot.targetScale = 1;
      slot.currentScale = 1;
      slot.targetOpacity = 1;
      slot.currentOpacity = 1;
      slot.creatureMount.scale.setScalar(1);
    }

    function setSelectedMode(hasSelection) {
      hasSelectionHighlight = !!hasSelection;
    }

    function highlightWrongPlatform(slotIndex) {
      var slot = platforms[slotIndex];
      if (!slot) return;
      slot.wrongFlashUntil = clockTime + 0.52;
    }

    function placeCreature(slotIndex, cardId) {
      var slot = platforms[slotIndex];
      if (!slot) return;
      clearSlotCreature(slot);

      var theme = BIOME_THEMES[currentBiomeId] || BIOME_THEMES.grassland;
      var model = global.FoodChainModels.createOrganismModel(cardId);
      slot.creature = model;
      slot.cardId = cardId;
      slot.creatureMount.add(model.group);
      slot.anim = 'hop';
      slot.animStartedAt = clockTime;
      slot.animDuration = 0.88;
      slot.currentScale = 0.2;
      slot.targetScale = 1.0;

      setRingStyle(slot, 0x22994c, 0x145e2e, 0.14);
      slot.padMat.color.setHex(theme.padDone);

      if (slotIndex > 0 && arrows[slotIndex - 1]) {
        arrows[slotIndex - 1].lit = true;
        arrows[slotIndex - 1].mat.color.setHex(0xe6a825);
        arrows[slotIndex - 1].mat.emissive.setHex(0x8c5a06);
        arrows[slotIndex - 1].mat.emissiveIntensity = 0.16;
        syncArrowGlowStyle(arrows[slotIndex - 1], false);
      }

      spawnBurst(slot.targetPos, 0xe6b822, 8);
      triggerCameraZoom(slot.targetPos, 1.25);
    }

    function playEnergySequence(callbacks) {
      var optsArg = typeof callbacks === 'function'
        ? { onComplete: callbacks }
        : (callbacks || {});

      var startPoint = sunGroup ? sunGroup.position.clone() : new THREE.Vector3(-4, 2, -9);
      var waypoints = [startPoint];
      var segmentDurations = [];
      for (var i = 0; i < activeStepCount && i < platforms.length; i++) {
        var wp = platforms[i].targetPos.clone();
        wp.y += 0.82;
        waypoints.push(wp);
        segmentDurations.push(i === 0 ? 0.85 : 0.60);
      }

      energyFlight = {
        waypoints: waypoints,
        segmentIndex: 0,
        segmentElapsed: 0,
        segmentDurations: segmentDurations,
        finishHold: 0.45,
        finishing: false,
        onStep: optsArg.onStep || null,
        onComplete: optsArg.onComplete || null
      };

      energyOrb.position.copy(startPoint);
      energyOrb.visible = true;
      for (var t = 0; t < energyTrail.length; t++) {
        energyTrail[t].pos.copy(startPoint);
        energyTrail[t].mesh.visible = true;
      }
      zoomFocus = null;
      inspectFocus = null;
    }

    function setWhatIfChooseMode() {
      if (energyOrb) energyOrb.visible = false;
      energyFlight = null;
      for (var t = 0; t < energyTrail.length; t++) {
        energyTrail[t].mesh.visible = false;
      }
      setBrokenLinks([]);
      for (var i = 0; i < platforms.length; i++) {
        var slot = platforms[i];
        clearClones(slot);
        slot.anim = 'idle';
        slot.targetScale = 1.0;
        slot.targetOpacity = 1.0;
        setRingStyle(slot, 0xd99e1e, 0x8c5a06, 0.16);
      }
    }

    function findSlotByCardId(cardId) {
      for (var i = 0; i < platforms.length; i++) {
        if (platforms[i].cardId === cardId) return platforms[i];
      }
      return null;
    }

    function previewWhatIfRemoval(cardId) {
      var slot = findSlotByCardId(cardId);
      if (!slot) return;
      slot.anim = 'sad';
      slot.animStartedAt = clockTime;
      slot.animDuration = 0;
      slot.targetOpacity = 0.25;
      slot.targetScale = 0.78;
      setRingStyle(slot, 0xc93b3b, 0x7a1c1c, 0.16);
      spawnBurst(slot.targetPos, 0xe2e8f0, 7);
      triggerCameraZoom(slot.targetPos, 1.05);
    }

    function applyWhatIfEffect(effect) {
      if (!effect) return;
      var slot = findSlotByCardId(effect.cardId);
      if (!slot) return;
      clearClones(slot);

      if (effect.kind === 'removed') {
        slot.anim = 'sad';
        slot.animStartedAt = clockTime;
        slot.animDuration = 0;
        slot.targetScale = 0.38;
        slot.targetOpacity = 0.14;
        setRingStyle(slot, 0xc93b3b, 0x7a1c1c, 0.16);
        return;
      }

      if (effect.kind === 'grow' || effect.kind === 'multiply') {
        slot.anim = effect.kind === 'multiply' ? 'happy' : 'hop';
        slot.animStartedAt = clockTime;
        slot.animDuration = 2.8;
        slot.targetScale = 1.18;
        slot.targetOpacity = 1.0;
        setRingStyle(slot, 0x22994c, 0x145e2e, 0.2);
        spawnBurst(slot.targetPos, 0x5cb874, 8);

        if (effect.kind === 'multiply') {
          var offsets = [
            [-0.36, 0, -0.24, 0.45],
            [0.36, 0, 0.24, -0.5]
          ];
          for (var c = 0; c < offsets.length; c++) {
            var cloneModel = global.FoodChainModels.createOrganismModel(effect.cardId);
            cloneModel.group.position.set(offsets[c][0], offsets[c][1], offsets[c][2]);
            cloneModel.group.rotation.y = offsets[c][3];
            cloneModel.group.scale.setScalar(0.54);
            cloneModel.group.userData.phaseOffset = c * 1.1;
            cloneModel.group.userData.modelCtrl = cloneModel;
            slot.cloneMount.add(cloneModel.group);
          }
        }
        return;
      }

      slot.anim = 'sad';
      slot.animStartedAt = clockTime;
      slot.animDuration = 0;
      slot.targetScale = effect.kind === 'starve' ? 0.6 : 0.74;
      slot.targetOpacity = effect.kind === 'starve' ? 0.46 : 0.78;
      setRingStyle(slot, 0xc96422, 0x7a3a12, 0.14);
    }

    function setBrokenLinks(brokenLinks) {
      var brokenSet = {};
      if (brokenLinks && brokenLinks.length) {
        for (var b = 0; b < brokenLinks.length; b++) {
          brokenSet[brokenLinks[b]] = true;
        }
      }
      for (var i = 0; i < arrows.length; i++) {
        var arr = arrows[i];
        arr.broken = !!brokenSet[i];
        if (arr.broken) {
          arr.mat.color.setHex(0x64748b);
          arr.mat.emissive.setHex(0x334155);
          arr.mat.emissiveIntensity = 0.02;
          arr.mat.opacity = 0.35;
        } else {
          arr.mat.color.setHex(arr.lit ? 0xe6a825 : 0xd99e1e);
          arr.mat.emissive.setHex(0x8c5a06);
          arr.mat.emissiveIntensity = arr.lit ? 0.16 : 0.08;
          arr.mat.opacity = 0.92;
        }
        syncArrowGlowStyle(arr, false);
      }
    }

    function resetWhatIfVisuals() {
      setBrokenLinks([]);
      for (var i = 0; i < platforms.length; i++) {
        var slot = platforms[i];
        clearClones(slot);
        slot.anim = 'idle';
        slot.targetScale = 1.0;
        slot.targetOpacity = 1.0;
        if (slot.cardId) {
          setRingStyle(slot, 0x22994c, 0x145e2e, 0.14);
        }
      }
    }

    function resetBoard() {
      if (energyOrb) energyOrb.visible = false;
      energyFlight = null;
      for (var t = 0; t < energyTrail.length; t++) {
        energyTrail[t].mesh.visible = false;
      }
      setGameplayVisible(true);
      zoomFocus = null;
      inspectFocus = null;
      hasSelectionHighlight = false;

      var theme = BIOME_THEMES[currentBiomeId] || BIOME_THEMES.grassland;
      for (var i = 0; i < platforms.length; i++) {
        var slot = platforms[i];
        clearSlotCreature(slot);
        slot.padMat.color.setHex(theme.padBase);
        setRingStyle(slot, 0x2a85c7, 0x165382, 0.1);
      }

      for (var a = 0; a < arrows.length; a++) {
        arrows[a].lit = false;
        arrows[a].broken = false;
        arrows[a].mat.color.setHex(0xd99e1e);
        arrows[a].mat.emissive.setHex(0x8c5a06);
        arrows[a].mat.emissiveIntensity = 0.08;
        arrows[a].mat.opacity = 0.92;
        syncArrowGlowStyle(arrows[a], false);
      }
    }

    function pickPlatformAt(clientX, clientY) {
      if (!gameGroup || !gameGroup.visible) return -1;
      var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      var w = rect && rect.width ? rect.width : (viewportW || 1);
      var h = rect && rect.height ? rect.height : (viewportH || 1);
      var left = rect ? rect.left : 0;
      var top = rect ? rect.top : 0;

      pointerNdc.x = ((clientX - left) / w) * 2 - 1;
      pointerNdc.y = -((clientY - top) / h) * 2 + 1;

      camera.updateMatrixWorld();
      for (var p = 0; p < platforms.length; p++) {
        if (platforms[p].root.visible) platforms[p].root.updateMatrixWorld(true);
      }
      raycaster.setFromCamera(pointerNdc, camera);
      var hits = raycaster.intersectObjects(hitTargets, false);
      if (hits && hits.length > 0) {
        var bestSlot = -1;
        var bestScreenDistSq = Infinity;
        for (var hIdx = 0; hIdx < hits.length; hIdx++) {
          var candSlot = hits[hIdx].object.userData.slotIndex;
          if (typeof candSlot !== 'number' || !platforms[candSlot] || !platforms[candSlot].root.visible) continue;
          projCenterTemp.set(
            platforms[candSlot].root.position.x,
            platforms[candSlot].root.position.y + 0.36,
            platforms[candSlot].root.position.z
          ).project(camera);
          var sx = (projCenterTemp.x * 0.5 + 0.5) * w + left;
          var sy = (-projCenterTemp.y * 0.5 + 0.5) * h + top;
          var dSq = (sx - clientX) * (sx - clientX) + (sy - clientY) * (sy - clientY);
          if (dSq < bestScreenDistSq) {
            bestScreenDistSq = dSq;
            bestSlot = candSlot;
          }
        }
        return bestSlot;
      }
      return -1;
    }

    function projectWorldPoint(vec3) {
      camera.updateMatrixWorld();
      projTemp.copy(vec3).project(camera);
      return {
        x: (projTemp.x * 0.5 + 0.5) * viewportW,
        y: (-projTemp.y * 0.5 + 0.5) * viewportH,
        visible: projTemp.z >= -1 && projTemp.z <= 1
      };
    }

    function getProjectedLabels() {
      var out = [];
      for (var i = 0; i < activeStepCount && i < platforms.length; i++) {
        var slot = platforms[i];
        projTemp.copy(slot.root.position).add(slot.labelAnchorOffset);
        projTemp.project(camera);
        projCenterTemp.set(
          slot.root.position.x,
          slot.root.position.y + 0.36,
          slot.root.position.z
        );
        projCenterTemp.project(camera);
        var visible = projTemp.z >= -1 && projTemp.z <= 1;
        out.push({
          index: i,
          cardId: slot.cardId,
          x: (projTemp.x * 0.5 + 0.5) * viewportW,
          y: (-projTemp.y * 0.5 + 0.5) * viewportH,
          centerX: (projCenterTemp.x * 0.5 + 0.5) * viewportW,
          centerY: (-projCenterTemp.y * 0.5 + 0.5) * viewportH,
          visible: visible
        });
      }
      return out;
    }

    function attachPointerOrbitControls() {
      function updatePointerLookFromClient(clientX, clientY) {
        var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
        var w = rect && rect.width ? rect.width : (viewportW || 1);
        var h = rect && rect.height ? rect.height : (viewportH || 1);
        var left = rect ? rect.left : 0;
        var top = rect ? rect.top : 0;
        pointerLookNdc.x = clamp(((clientX - left) / w) * 2 - 1, -1, 1);
        pointerLookNdc.y = clamp(-((clientY - top) / h) * 2 + 1, -1, 1);
        pointerLookNdc.active = true;
      }

      function onDown(e) {
        if (e.button !== undefined && e.button !== 0) return;
        updatePointerLookFromClient(e.clientX, e.clientY);
        dragState = {
          id: e.pointerId,
          downX: e.clientX,
          downY: e.clientY,
          lastX: e.clientX,
          lastY: e.clientY,
          maxDistSq: 0,
          notifiedOrbit: false
        };
      }

      function onMove(e) {
        updatePointerLookFromClient(e.clientX, e.clientY);
        if (homeShowcaseMode && sceneMode === 'game' && (!dragState || dragState.id !== e.pointerId)) {
          var hitObj = pickPromoTotemAt(e.clientX, e.clientY);
          if (hitObj !== promoHoveredTotem) {
            promoHoveredTotem = hitObj;
            if (onHomeCreatureHover) {
              onHomeCreatureHover(hitObj ? hitObj.userData.speciesId : null, e.clientX, e.clientY);
            }
          } else if (hitObj && onHomeCreatureHover) {
            onHomeCreatureHover(hitObj.userData.speciesId, e.clientX, e.clientY);
          }
        }
        if (!dragState || dragState.id !== e.pointerId) return;
        var stepDx = e.clientX - dragState.lastX;
        var stepDy = e.clientY - dragState.lastY;
        dragState.lastX = e.clientX;
        dragState.lastY = e.clientY;

        var totalDx = e.clientX - dragState.downX;
        var totalDy = e.clientY - dragState.downY;
        dragState.maxDistSq = Math.max(dragState.maxDistSq, totalDx * totalDx + totalDy * totalDy);

        if (dragState.maxDistSq > 16) {
          homeIntro = null;
          if (homeShowcaseMode && sceneMode === 'game') {
            promoTargetRotY += stepDx * 0.008;
            promoTargetRotX = clamp(promoTargetRotX + stepDy * 0.004, -0.32, 0.44);
          } else {
            targetYaw -= stepDx * 0.0085;
            targetPitch = clamp(targetPitch + stepDy * 0.0065, 0.16, 1.2);
          }
          if (!dragState.notifiedOrbit) {
            dragState.notifiedOrbit = true;
            if (onOrbitStart) onOrbitStart();
          }
        }
      }

      function onUp(e) {
        if (!dragState || dragState.id !== e.pointerId) return;
        var dx = e.clientX - dragState.downX;
        var dy = e.clientY - dragState.downY;
        var distSq = Math.max(dragState.maxDistSq, dx * dx + dy * dy);
        dragState = null;

        if (distSq <= 14 * 14 && sceneMode === 'game') {
          if (homeShowcaseMode) {
            if (promoViewMode === 'levels') {
              var stoneHit = pickPromoStoneAt(e.clientX, e.clientY);
              if (stoneHit >= 0 && onLevelStoneTap) {
                promoSelectedLevelIdx = stoneHit;
                onLevelStoneTap(stoneHit);
              }
            } else if (promoViewMode === 'home') {
              var hitPromo = pickPromoTotemAt(e.clientX, e.clientY);
              if (hitPromo && hitPromo.userData && hitPromo.userData.speciesId) {
                var tappedPromoId = hitPromo.userData.speciesId;
                promoWaveActive = true;
                promoWaveTime = 0;
                for (var ptIdx = 0; ptIdx < promoTotems.length; ptIdx++) {
                  if (promoTotems[ptIdx].hit === hitPromo) {
                    promoTotems[ptIdx].reactUntil = promoClockTime + 1.4;
                  }
                }
                if (onHomeCreatureTap) onHomeCreatureTap(tappedPromoId, e.clientX, e.clientY);
              } else if (onHomeCreatureTap) {
                onHomeCreatureTap(null, e.clientX, e.clientY);
              }
            }
          } else if (onPlatformTap) {
            var slotIdx = pickPlatformAt(e.clientX, e.clientY);
            onPlatformTap(slotIdx, e.clientX, e.clientY);
          }
        }
      }

      function onWheel(e) {
        if (e.preventDefault) e.preventDefault();
        homeIntro = null;
        var minD = sceneMode === 'test' ? 4.4 : 7.0;
        var maxD = sceneMode === 'test' ? 12.5 : 17.5;
        targetDist = clamp(targetDist + (e.deltaY || 0) * 0.005, minD, maxD);
      }

      if (global.PointerEvent) {
        canvas.addEventListener('pointerdown', onDown);
        canvas.addEventListener('pointermove', onMove);
        canvas.addEventListener('pointerup', onUp);
        canvas.addEventListener('pointercancel', function () { dragState = null; });
        if (global.window) {
          global.window.addEventListener('pointermove', function (e) {
            if (homeShowcaseMode && e && typeof e.clientX === 'number') {
              updatePointerLookFromClient(e.clientX, e.clientY);
            }
          });
        }
      } else {
        canvas.addEventListener('click', function (e) {
          if (sceneMode !== 'game') return;
          var slotIdx = pickPlatformAt(e.clientX, e.clientY);
          if (homeShowcaseMode && slotIdx >= 0 && platforms[slotIdx] && platforms[slotIdx].cardId) {
            reactHomeCreature(platforms[slotIdx].cardId);
            if (onHomeCreatureTap) onHomeCreatureTap(platforms[slotIdx].cardId, e.clientX, e.clientY);
          } else if (onPlatformTap) {
            onPlatformTap(slotIdx, e.clientX, e.clientY);
          }
        });
      }
      canvas.addEventListener('wheel', onWheel, { passive: false });
    }

    function updateEnergyFlight(dt) {
      if (!energyFlight) return;
      if (energyFlight.finishing) {
        energyFlight.finishHold -= dt;
        if (energyFlight.finishHold <= 0) {
          var cb = energyFlight.onComplete;
          energyOrb.visible = false;
          for (var t = 0; t < energyTrail.length; t++) {
            energyTrail[t].mesh.visible = false;
          }
          energyFlight = null;
          if (cb) cb();
        }
        return;
      }

      var idx = energyFlight.segmentIndex;
      var dur = energyFlight.segmentDurations[idx];
      energyFlight.segmentElapsed += dt;
      var u = clamp(energyFlight.segmentElapsed / dur, 0, 1);

      var activeCurve = (idx > 0 && arrows[idx - 1] && arrows[idx - 1].curve)
        ? arrows[idx - 1].curve
        : null;

      var pos;
      if (activeCurve) {
        pos = activeCurve.getPointAt(u);
        syncArrowGlowStyle(arrows[idx - 1], true);
      } else {
        var p0 = energyFlight.waypoints[idx];
        var p2 = energyFlight.waypoints[idx + 1];
        var ctrl = new THREE.Vector3().addVectors(p0, p2).multiplyScalar(0.5);
        ctrl.y += idx === 0 ? 1.8 : 1.2;
        var inv = 1 - u;
        pos = new THREE.Vector3()
          .addScaledVector(p0, inv * inv)
          .addScaledVector(ctrl, 2 * inv * u)
          .addScaledVector(p2, u * u);
      }

      energyOrb.position.copy(pos);
      energyOrb.scale.setScalar(1 + Math.sin(clockTime * 16) * 0.14);

      for (var k = energyTrail.length - 1; k > 0; k--) {
        if (activeCurve) {
          var sparkU = Math.max(0, u - k * 0.055);
          var spPt = activeCurve.getPointAt(sparkU);
          energyTrail[k].pos.copy(spPt);
          energyTrail[k].pos.x += Math.sin(clockTime * 18 + k) * 0.04;
          energyTrail[k].pos.y += Math.cos(clockTime * 16 + k) * 0.04;
        } else {
          energyTrail[k].pos.lerp(energyTrail[k - 1].pos, Math.min(1, dt * 18));
        }
        energyTrail[k].mesh.position.copy(energyTrail[k].pos);
        energyTrail[k].mesh.rotation.y += dt * 7;
        energyTrail[k].mesh.scale.setScalar(0.65 + 0.45 * Math.sin(clockTime * 14 + energyTrail[k].phase));
      }
      energyTrail[0].pos.lerp(pos, Math.min(1, dt * 26));
      energyTrail[0].mesh.position.copy(energyTrail[0].pos);

      if (u >= 1) {
        if (activeCurve && arrows[idx - 1]) {
          syncArrowGlowStyle(arrows[idx - 1], false);
        }
        var reachedSlot = platforms[idx];
        if (reachedSlot) {
          reachedSlot.anim = 'happy';
          reachedSlot.animStartedAt = clockTime;
          reachedSlot.animDuration = 1.65;
          spawnBurst(reachedSlot.targetPos, 0xffd700, 14);
        }
        if (energyFlight.onStep) energyFlight.onStep(idx);
        energyFlight.segmentIndex += 1;
        energyFlight.segmentElapsed = 0;
        if (energyFlight.segmentIndex >= energyFlight.waypoints.length - 1) {
          energyFlight.finishing = true;
          for (var hp = 0; hp < platforms.length; hp++) {
            if (platforms[hp].creature) {
              platforms[hp].anim = 'happy';
              platforms[hp].animStartedAt = clockTime;
              platforms[hp].animDuration = 2.6;
            }
          }
        }
      }
    }

    function updateBursts(dt) {
      for (var i = burstMotes.length - 1; i >= 0; i--) {
        var b = burstMotes[i];
        b.age += dt;
        if (b.age >= b.life) {
          scene.remove(b.mesh);
          b.mesh.material.dispose();
          burstMotes.splice(i, 1);
          continue;
        }
        b.vy -= 5.0 * dt;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        b.mesh.rotation.y += 4.0 * dt;
        b.mesh.material.opacity = clamp(0.85 * (1 - b.age / b.life), 0, 0.85);
      }
    }

    function tick(dt) {
      if (homeShowcaseMode && sceneMode === 'game') {
        tickPromoHome(dt);
        return;
      }

      var motionScale = reducedMotion ? 0 : 1;
      clockTime += dt * motionScale;

      if (sunRaysGroup && !reducedMotion) sunRaysGroup.rotation.z = clockTime * 0.22;
      if (sunGroup) sunGroup.lookAt(camera.position);
      if (islandRoot) islandRoot.position.y = 0;

      if (homeShowcaseMode && homeIntro && homeIntro.active && !reducedMotion && !dragState) {
        homeIntro.elapsed += dt;
        var introU = clamp(homeIntro.elapsed / homeIntro.duration, 0, 1);
        var introEase = easeInOutCubic(introU);
        targetYaw = lerp(homeIntro.startYaw, baseYaw, introEase);
        targetPitch = lerp(homeIntro.startPitch, basePitch, introEase);
        targetDist = lerp(homeIntro.startDist, baseDist, introEase);
        if (introU >= 1) {
          homeIntro.active = false;
        }
      } else if (homeShowcaseMode && !dragState && !reducedMotion) {
        targetYaw = baseYaw + Math.sin(clockTime * 0.28) * 0.12;
        targetPitch = basePitch + Math.sin(clockTime * 0.22) * 0.012;
      }

      if (!reducedMotion) {
        for (var c = 0; c < clouds.length; c++) {
          var cl = clouds[c];
          cl.group.position.x += cl.speed * dt;
          cl.group.position.y = cl.baseY + Math.sin(clockTime * 0.65 + cl.phase) * 0.08;
          if (cl.group.position.x > 24.0) cl.group.position.x = -24.0;
        }
      }

      // Grass & cattails sway gently in a traveling wind wave
      for (var g = 0; g < swayBlades.length; g++) {
        var sb = swayBlades[g];
        var windWave = reducedMotion ? 0 : Math.sin(clockTime * 2.2 - (sb.x || 0) * 0.42 - (sb.z || 0) * 0.28);
        sb.mesh.rotation.z = sb.baseRotZ + (windWave + (reducedMotion ? 0 : Math.sin(clockTime * 1.4 + sb.phase) * 0.35)) * (sb.amp || 0.13);
      }

      // Animate stream ripples, waterfall foam pulse, shaders, splashes, mist & swaying trees
      var activeAnimTime = reducedMotion ? 0 : clockTime;
      for (var sbu = 0; sbu < sunBloomUniforms.length; sbu++) {
        sunBloomUniforms[sbu].value = activeAnimTime;
      }
      for (var gsu = 0; gsu < grasslandShaderUniforms.length; gsu++) {
        grasslandShaderUniforms[gsu].value = activeAnimTime;
      }
      for (var psu = 0; psu < pondShaderUniforms.length; psu++) {
        pondShaderUniforms[psu].value = activeAnimTime;
      }
      for (var fsu = 0; fsu < forestShaderUniforms.length; fsu++) {
        forestShaderUniforms[fsu].value = activeAnimTime;
      }
      for (var osu = 0; osu < oceanShaderUniforms.length; osu++) {
        oceanShaderUniforms[osu].value = activeAnimTime;
      }

      if (!reducedMotion) {
        for (var ofi = 0; ofi < oceanFishSchools.length; ofi++) {
          var ofh = oceanFishSchools[ofi];
          var oT = clockTime * ofh.spd - ofh.lag;
          var oNext = oT + (ofh.spd >= 0 ? 0.05 : -0.05);
          var ofx = ofh.cx + Math.sin(oT) * ofh.rx;
          var ofz = ofh.cz + Math.sin(oT * 2.0) * ofh.rz;
          var ofy = ofh.cy + Math.sin(clockTime * 1.8 + ofh.phase) * 0.10;
          var onx = ofh.cx + Math.sin(oNext) * ofh.rx;
          var onz = ofh.cz + Math.sin(oNext * 2.0) * ofh.rz;
          ofh.ctrl.group.position.set(ofx, ofy, ofz);
          ofh.ctrl.group.lookAt(onx, ofy, onz);
          ofh.ctrl.tail.rotation.y = Math.sin(clockTime * 9.5 + ofh.phase) * 0.42;
        }
        if (oceanTurtle) {
          var otT = clockTime * oceanTurtle.spd + oceanTurtle.phase;
          var otNext = otT + 0.04;
          var otx = oceanTurtle.cx + Math.sin(otT) * oceanTurtle.rx;
          var otz = oceanTurtle.cz + Math.cos(otT) * oceanTurtle.rz;
          var oty = oceanTurtle.cy + Math.sin(clockTime * 0.85) * 0.16;
          var ontx = oceanTurtle.cx + Math.sin(otNext) * oceanTurtle.rx;
          var ontz = oceanTurtle.cz + Math.cos(otNext) * oceanTurtle.rz;
          oceanTurtle.ctrl.group.position.set(otx, oty, otz);
          oceanTurtle.ctrl.group.lookAt(ontx, oty + Math.sin(clockTime * 0.85) * 0.04, ontz);
          var flap = Math.sin(clockTime * 2.2) * 0.42;
          oceanTurtle.ctrl.flipperL.rotation.z = flap;
          oceanTurtle.ctrl.flipperR.rotation.z = -flap;
        }
        for (var oji = 0; oji < oceanJellyfish.length; oji++) {
          var ojf = oceanJellyfish[oji];
          var jt = clockTime * ojf.spd + ojf.phase;
          var pulse = Math.sin(jt * 1.6);
          ojf.ctrl.group.position.set(
            ojf.baseX + Math.sin(jt * 0.45) * 0.22,
            ojf.baseY + Math.sin(jt * 0.95) * 0.20,
            ojf.baseZ + Math.cos(jt * 0.40) * 0.14
          );
          ojf.ctrl.bell.scale.set(1.0 + pulse * 0.12, 1.0 - pulse * 0.14, 1.0 + pulse * 0.12);
          for (var jti = 0; jti < ojf.ctrl.tentacles.length; jti++) {
            ojf.ctrl.tentacles[jti].rotation.z = Math.sin(jt * 1.8 + jti) * 0.18;
          }
        }
        for (var oci = 0; oci < oceanCrabs.length; oci++) {
          var ocr = oceanCrabs[oci];
          var ct = clockTime * 1.45 + ocr.phase;
          ocr.ctrl.group.position.x = ocr.baseX + Math.sin(ct * 0.72) * 0.34;
          ocr.ctrl.group.position.y = oceanHeightAt(ocr.ctrl.group.position.x, ocr.baseZ) - 0.005 + Math.abs(Math.sin(ct * 5.0)) * 0.014;
          ocr.ctrl.claws[0].rotation.z = Math.sin(ct * 3.1) * 0.22;
          ocr.ctrl.claws[1].rotation.z = -Math.sin(ct * 3.1 + 0.8) * 0.22;
        }
        for (var cbi = 0; cbi < oceanChestBubbles.length; cbi++) {
          var ocb = oceanChestBubbles[cbi];
          var bh = (clockTime * ocb.speed + ocb.phase) % 3.6;
          ocb.mesh.position.set(
            ocb.baseX + Math.sin(clockTime * 2.8 + ocb.phase) * (0.08 + bh * 0.06),
            ocb.baseY + bh * 1.05,
            ocb.baseZ + Math.cos(clockTime * 2.3 + ocb.phase) * 0.08
          );
          var scB = 0.85 + bh * 0.15;
          ocb.mesh.scale.setScalar(scB);
        }
        for (var osri = 0; osri < oceanSwayRibbons.length; osri++) {
          var osr = oceanSwayRibbons[osri];
          osr.mesh.rotation.z = osr.baseRotZ + Math.sin(clockTime * 1.65 + osr.phase) * osr.amp;
        }
        for (var ffi = 0; ffi < forestFireflies.length; ffi++) {
          var ffl = forestFireflies[ffi];
          var ft = clockTime * ffl.speed + ffl.phase;
          ffl.group.position.set(
            ffl.baseX + Math.sin(ft * 1.1) * 0.28,
            ffl.baseY + Math.sin(ft * 1.7 + 0.5) * 0.16,
            ffl.baseZ + Math.cos(ft * 0.9) * 0.24
          );
          ffl.halo.lookAt(camera.position);
          var glow = 0.38 + 0.62 * (0.5 + 0.5 * Math.sin(clockTime * 3.1 + ffl.phase * 1.9));
          ffl.coreMat.opacity = glow;
          ffl.haloU.uOpacity.value = glow * 0.85;
        }
        for (var sqi = 0; sqi < forestSquirrels.length; sqi++) {
          var sq = forestSquirrels[sqi];
          sq.ctrl.group.position.y = sq.baseY + Math.abs(Math.sin(clockTime * 2.6 + sq.phase)) * 0.015;
          sq.ctrl.tail.rotation.x = Math.sin(clockTime * 4.5 + sq.phase) * 0.14;
          sq.ctrl.tail.rotation.z = Math.cos(clockTime * 3.8 + sq.phase) * 0.08;
          sq.ctrl.head.rotation.y = Math.sin(clockTime * 1.8 + sq.phase) * 0.26;
        }
        for (var pbb = 0; pbb < pondBobbers.length; pbb++) {
          var pbObj = pondBobbers[pbb];
          pbObj.group.position.y = pbObj.baseY + Math.sin(clockTime * 1.45 + pbObj.phase) * pbObj.ampY;
          pbObj.group.rotation.z = Math.sin(clockTime * 1.15 + pbObj.phase) * pbObj.ampRot;
          pbObj.group.rotation.x = Math.cos(clockTime * 0.95 + pbObj.phase) * pbObj.ampRot * 0.65;
        }
        for (var wc = 0; wc < pondWillowCurtains.length; wc++) {
          var wCur = pondWillowCurtains[wc];
          wCur.group.rotation.z = Math.sin(clockTime * 1.55 + wCur.phase) * wCur.amp;
          wCur.group.rotation.x = Math.cos(clockTime * 1.15 + wCur.phase) * wCur.amp * 0.5;
        }
        for (var pmIdx = 0; pmIdx < pondMistPuffs.length; pmIdx++) {
          var pmp = pondMistPuffs[pmIdx];
          pmp.mesh.position.set(
            pmp.baseX + Math.sin(clockTime * 0.35 + pmp.phase) * 0.38,
            pmp.baseY + Math.cos(clockTime * 0.48 + pmp.phase) * 0.05,
            pmp.baseZ + Math.sin(clockTime * 0.28 + pmp.phase) * 0.14
          );
          pmp.mesh.lookAt(camera.position);
        }
        for (var dIdx = 0; dIdx < pondDuckFamily.length; dIdx++) {
          var dk = pondDuckFamily[dIdx];
          var dT = clockTime * dk.spd - dk.lag;
          var dNext = dT + 0.05;
          var dx = dk.cx + Math.sin(dT) * dk.rx;
          var dz = dk.cz + Math.sin(dT * 2.0) * dk.rz;
          var nx = dk.cx + Math.sin(dNext) * dk.rx;
          var nz = dk.cz + Math.sin(dNext * 2.0) * dk.rz;
          dk.group.position.set(dx, POND_WATER_Y + 0.004 + Math.sin(clockTime * 3.8 + dIdx) * 0.008, dz);
          dk.group.lookAt(nx, dk.group.position.y, nz);
          dk.group.rotation.z = Math.sin(clockTime * 3.2 + dIdx * 0.9) * 0.05;
        }
        var splashDummyPond = new THREE.Object3D();
        var anySplashVisible = false;
        for (var jfi = 0; jfi < pondJumpingFish.length; jfi++) {
          var jf = pondJumpingFish[jfi];
          var tCy = (clockTime + jf.phase) % jf.cycle;
          if (tCy < 1.15) {
            var u = tCy / 1.15;
            jf.group.visible = true;
            var jx = jf.baseX + (u - 0.5) * 0.85 * jf.arcDir;
            var jy = POND_WATER_Y - 0.18 + Math.sin(u * Math.PI) * 0.88;
            jf.group.position.set(jx, jy, jf.baseZ);
            jf.group.rotation.y = jf.arcDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
            jf.group.rotation.x = lerp(-0.95, 0.95, u);
            jf.group.rotation.z = Math.sin(clockTime * 22.0) * 0.12;
          } else {
            jf.group.visible = false;
          }
        }
        if (pondSplashInstanced && pondSplashEvents.length > 0) {
          anySplashVisible = true;
          for (var pse = 0; pse < pondSplashEvents.length; pse++) {
            var ev = pondSplashEvents[pse];
            var fCycle = (clockTime + ev.fish.phase) % ev.fish.cycle;
            // Burst right at water exit (t ~ 0.05..0.48) or entry (t ~ 0.95..1.45)
            var tBurst = -1;
            var bxOff = -0.35 * ev.fish.arcDir;
            if (fCycle < 0.55) {
              tBurst = fCycle;
            } else if (fCycle > 0.98 && fCycle < 1.55) {
              tBurst = fCycle - 0.98;
              bxOff = 0.35 * ev.fish.arcDir;
            }
            if (tBurst >= 0) {
              var sLife = tBurst;
              var scP = Math.max(0.01, Math.sin((tBurst / 0.56) * Math.PI) * 1.1);
              splashDummyPond.position.set(
                ev.fish.baseX + bxOff + ev.vx * sLife,
                POND_WATER_Y + ev.vy * sLife - 4.9 * sLife * sLife,
                ev.fish.baseZ + ev.vz * sLife
              );
              splashDummyPond.scale.setScalar(scP);
            } else {
              splashDummyPond.position.set(0, -10, 0);
              splashDummyPond.scale.setScalar(0.001);
            }
            splashDummyPond.updateMatrix();
            pondSplashInstanced.setMatrixAt(pse, splashDummyPond.matrix);
          }
          pondSplashInstanced.instanceMatrix.needsUpdate = true;
        }
      }

      if (!reducedMotion) {
        for (var rp = 0; rp < waterRipples.length; rp++) {
          var wr = waterRipples[rp];
          var rPhase = (clockTime * 0.65 + wr.phase) % 1;
          wr.mesh.scale.setScalar(wr.baseScale * (0.55 + rPhase * 1.15));
          wr.mat.opacity = 0.6 * (1 - rPhase);
        }
        for (var wfIdx = 0; wfIdx < waterfallStreams.length; wfIdx++) {
          var wfObj = waterfallStreams[wfIdx];
          if (wfObj.foam) {
            var pulse = 1.0 + Math.sin(clockTime * 8.5) * 0.08;
            wfObj.foam.scale.set(pulse, 1.0 + Math.cos(clockTime * 10.5) * 0.10, pulse);
          }
        }
        if (grasslandSplashInstanced && grasslandSplashPool.length > 0) {
          var splashDummy = new THREE.Object3D();
          for (var spIdx = 0; spIdx < grasslandSplashPool.length; spIdx++) {
            var sp = grasslandSplashPool[spIdx];
            var st = (clockTime * sp.speed + sp.phase) % 1.0;
            var life = st * 0.52;
            var pxS = sp.baseX + sp.vx * life;
            var pyS = sp.baseY + sp.vy * life - 4.9 * life * life;
            var pzS = sp.baseZ + sp.vz * life;
            var scS = Math.max(0.01, Math.sin(st * Math.PI) * 1.15);
            splashDummy.position.set(pxS, Math.max(-0.06, pyS), pzS);
            splashDummy.scale.setScalar(scS);
            splashDummy.updateMatrix();
            grasslandSplashInstanced.setMatrixAt(spIdx, splashDummy.matrix);
          }
          grasslandSplashInstanced.instanceMatrix.needsUpdate = true;
        }
        for (var msIdx = 0; msIdx < grasslandMistPuffs.length; msIdx++) {
          var mp = grasslandMistPuffs[msIdx];
          mp.mesh.position.set(
            mp.baseX + Math.sin(clockTime * 0.9 + mp.phase) * 0.14,
            mp.baseY + ((clockTime * 0.25 + mp.phase) % 0.45),
            mp.baseZ + Math.cos(clockTime * 0.8 + mp.phase) * 0.09
          );
          mp.mesh.lookAt(camera.position);
        }
        for (var stIdx = 0; stIdx < swayTrees.length; stIdx++) {
          var stw = swayTrees[stIdx];
          stw.group.rotation.z = Math.sin(clockTime * 1.35 + stw.phase) * stw.amp;
          stw.group.rotation.x = Math.cos(clockTime * 1.05 + stw.phase) * stw.amp * 0.5;
        }
      }

      // Animate distant flying sky birds
      if (!reducedMotion) {
        for (var fb = 0; fb < flyingBirds.length; fb++) {
          var bird = flyingBirds[fb];
          var bAng = clockTime * bird.spd + bird.phase;
          var bNext = bAng + 0.05;
          var bx = bird.cx + Math.cos(bAng) * bird.rx;
          var bz = bird.cz + Math.sin(bAng) * 2.2;
          var by = bird.cy + Math.sin(clockTime * 1.4 + bird.phase) * 0.24;
          bird.ctrl.root.position.set(bx, by, bz);
          bird.ctrl.root.lookAt(bird.cx + Math.cos(bNext) * bird.rx, by, bird.cz + Math.sin(bNext) * 2.2);
          var bFlap = Math.sin(clockTime * 8.5 + bird.phase) * 0.58;
          bird.ctrl.wingL.rotation.z = bFlap;
          bird.ctrl.wingR.rotation.z = -bFlap;
        }
      }

      // Subtle sunlit pulse on Forest woodland sunbeams
      for (var sbIdx = 0; sbIdx < forestSunBeams.length; sbIdx++) {
        var fBeam = forestSunBeams[sbIdx];
        fBeam.mat.opacity = fBeam.baseOp * (reducedMotion ? 0.92 : (0.82 + 0.18 * Math.sin(clockTime * 1.1 + fBeam.phase)));
      }

      // Animate drifting leaves & petals (Grassland), gently falling leaves (Forest) & bubbles (Ocean)
      if (!reducedMotion) {
        for (var dpIdx = 0; dpIdx < driftingPetals.length; dpIdx++) {
          var dpt = driftingPetals[dpIdx];
          var driftT = (clockTime * dpt.speed + dpt.phase) % 6.0;
          if (dpt.isRisingBubble) {
            dpt.mesh.position.set(
              dpt.baseX + Math.sin(clockTime * 2.2 + dpt.phase) * 0.16,
              0.15 + ((dpt.baseY + clockTime * dpt.speed * 1.4) % 4.4),
              dpt.baseZ + Math.cos(clockTime * 1.8 + dpt.phase) * 0.12
            );
          } else if (dpt.isFallingLeaf) {
            dpt.mesh.position.set(
              dpt.baseX + Math.sin(clockTime * 1.6 + dpt.phase) * 0.65 + driftT * 0.28,
              Math.max(0.08, dpt.baseY - driftT * 0.42),
              dpt.baseZ + Math.cos(clockTime * 1.3 + dpt.phase) * 0.35
            );
            dpt.mesh.rotation.x += dt * 1.4;
            dpt.mesh.rotation.z = Math.sin(clockTime * 2.4 + dpt.phase) * 0.65;
          } else {
            dpt.mesh.position.set(
              dpt.baseX + driftT * 0.85 - 2.3,
              Math.max(0.18, dpt.baseY + Math.sin(clockTime * 1.9 + dpt.phase) * 0.26 - (driftT * 0.11)),
              dpt.baseZ + Math.cos(clockTime * 1.4 + dpt.phase) * 0.38
            );
            dpt.mesh.rotation.x += dt * 1.6;
            dpt.mesh.rotation.y += dt * 1.1;
            dpt.mesh.rotation.z = Math.sin(clockTime * 2.3 + dpt.phase) * 0.52;
          }
        }

        for (var m = 0; m < ambientMotes.length; m++) {
          var mt = ambientMotes[m];
          mt.mesh.position.set(
            mt.baseX + Math.sin(clockTime * mt.speed + mt.phase) * 0.24,
            mt.baseY + Math.sin(clockTime * (mt.speed * 1.2) + mt.phase) * 0.18,
            mt.baseZ + Math.cos(clockTime * mt.speed + mt.phase) * 0.2
          );
          mt.mesh.rotation.y += dt * 1.4;
        }
      }

      // Animate flying meadow insects (Grassland butterflies & Pond dragonflies)
      function updateFlyingInsects(list, flapFreq, flapAmp, bobFreq, bobAmp) {
        if (reducedMotion) return;
        for (var idx = 0; idx < list.length; idx++) {
          var item = list[idx];
          var angle = clockTime * item.speed + item.phase;
          var nextAngle = angle + 0.05;
          var x = item.cx + Math.cos(angle) * item.rx;
          var z = item.cz + Math.sin(angle * 2.0) * item.rz * 0.55;
          var y = item.cy + Math.sin(clockTime * bobFreq + item.phase) * bobAmp;
          var nx = item.cx + Math.cos(nextAngle) * item.rx;
          var nz = item.cz + Math.sin(nextAngle * 2.0) * item.rz * 0.55;
          item.ctrl.root.position.set(x, y, z);
          item.ctrl.root.lookAt(nx, y, nz);
          var flap = Math.sin(clockTime * flapFreq + item.phase) * flapAmp;
          item.ctrl.wingL.rotation.z = flap;
          item.ctrl.wingR.rotation.z = -flap;
        }
      }
      updateFlyingInsects(butterflies, 16.0, 0.85, 3.1, 0.22);
      updateFlyingInsects(dragonflies, 28.0, 0.65, 3.6, 0.18);

      // Compute smooth relative Snake head-look offset toward current pointer/tap on Home screen
      if (homeShowcaseMode && pointerLookNdc.active && platforms[3] && !reducedMotion) {
        projTemp.copy(platforms[3].root.position);
        projTemp.y += 1.05;
        projTemp.project(camera);
        var relX = clamp((pointerLookNdc.x - projTemp.x) * 1.35, -1, 1);
        var relY = clamp((pointerLookNdc.y - projTemp.y) * 1.35, -1, 1);
        smoothedSnakeLook.x = lerp(smoothedSnakeLook.x, relX, Math.min(1, dt * 8.0));
        smoothedSnakeLook.y = lerp(smoothedSnakeLook.y, relY, Math.min(1, dt * 8.0));
      } else {
        smoothedSnakeLook.x = lerp(smoothedSnakeLook.x, 0, Math.min(1, dt * 5.0));
        smoothedSnakeLook.y = lerp(smoothedSnakeLook.y, 0, Math.min(1, dt * 5.0));
      }

      // Subtle pulse on completed thin curved trails across all 4 biomes
      if (!energyFlight) {
        for (var a = 0; a < arrows.length; a++) {
          var arr = arrows[a];
          if (arr.lit && !arr.broken && arr.lineMat) {
            arr.lineMat.emissiveIntensity = 0.45 + Math.sin(clockTime * 3.2 - a * 0.8) * 0.14;
          }
        }
      }

      for (var i = 0; i < platforms.length; i++) {
        var slot = platforms[i];
        var hoverOffset = 0;
        var shakeX = 0;
        if (clockTime < slot.wrongFlashUntil) {
          var rem = slot.wrongFlashUntil - clockTime;
          shakeX = Math.sin(rem * 42) * 0.09;
          slot.ringMat.color.setHex(0xc93b3b);
          slot.ringMat.emissive.setHex(0x7a1c1c);
          slot.ringMat.emissiveIntensity = 0.22;
        } else {
          slot.ringMat.color.setHex(slot.ringBaseColor);
          slot.ringMat.emissive.setHex(slot.ringBaseEmissive);
          if (hasSelectionHighlight && !slot.cardId) {
            var pulse = 0.12 + 0.16 * (0.5 + 0.5 * Math.sin(clockTime * 5.0 + i * 0.7));
            slot.ringMat.emissiveIntensity = pulse;
            slot.ring.scale.setScalar(1.0 + 0.045 * Math.sin(clockTime * 5.0));
          } else {
            slot.ringMat.emissiveIntensity = slot.ringBaseIntensity;
            slot.ring.scale.setScalar(1.0);
          }
        }

        slot.root.position.set(
          slot.targetPos.x + shakeX,
          slot.targetPos.y + hoverOffset,
          slot.targetPos.z
        );
        slot.root.updateMatrixWorld(true);

        slot.currentScale = lerp(slot.currentScale, slot.targetScale, Math.min(1, dt * 8));
        slot.creatureMount.scale.setScalar(slot.currentScale);

        if (Math.abs(slot.currentOpacity - slot.targetOpacity) > 0.005 && slot.creature) {
          slot.currentOpacity = lerp(slot.currentOpacity, slot.targetOpacity, Math.min(1, dt * 7));
          global.FoodChainModels.setModelOpacity(slot.creature.group, slot.currentOpacity);
        }

        if (slot.creature) {
          var animElapsed = clockTime - slot.animStartedAt;
          if (homeShowcaseMode && i === 1 && !reducedMotion && (slot.animDuration <= 0 || animElapsed > slot.animDuration)) {
            // Alternating crouch idle (0.55s) and energetic meadow hop arc (0.85s)
            var hopperPhase = clockTime % 1.40;
            if (hopperPhase < 0.85) {
              slot.anim = 'hop';
              animElapsed = hopperPhase;
              slot.animDuration = 0.85;
            } else {
              slot.anim = 'idle';
              animElapsed = hopperPhase - 0.85;
              slot.animDuration = 0;
            }
          } else if (slot.animDuration > 0 && animElapsed > slot.animDuration) {
            slot.anim = 'idle';
            slot.animDuration = 0;
          }
          var animT = slot.animDuration > 0 ? clamp(animElapsed / slot.animDuration, 0, 1) : animElapsed;
          var updateOpts = {
            homeMode: homeShowcaseMode,
            reducedMotion: reducedMotion,
            lookX: (homeShowcaseMode && i === 3) ? smoothedSnakeLook.x : undefined,
            lookY: (homeShowcaseMode && i === 3) ? smoothedSnakeLook.y : undefined
          };
          slot.creature.update(clockTime + i * 0.7, slot.anim, animT, updateOpts);
        }

        for (var clIdx = 0; clIdx < slot.cloneMount.children.length; clIdx++) {
          var cg = slot.cloneMount.children[clIdx];
          if (cg.userData && cg.userData.modelCtrl) {
            cg.userData.modelCtrl.update(clockTime + cg.userData.phaseOffset, 'hop', (clockTime * 0.9 + clIdx * 0.4) % 1);
          }
        }
      }

      var desiredTarget = baseTarget.clone();
      var desiredDist = targetDist;
      if (homeShowcaseMode && homeIntro && homeIntro.active && !reducedMotion) {
        var iEase = easeInOutCubic(clamp(homeIntro.elapsed / homeIntro.duration, 0, 1));
        desiredTarget.y = lerp(homeIntro.startTargetY, baseTarget.y, iEase);
      } else if (inspectFocus) {
        desiredTarget.copy(inspectFocus.target);
        desiredDist = inspectFocus.dist;
      } else if (zoomFocus) {
        zoomFocus.elapsed += dt;
        var zt = zoomFocus.elapsed / zoomFocus.duration;
        if (zt >= 1) {
          zoomFocus = null;
        } else {
          var weight = zt < 0.35 ? easeOutCubic(zt / 0.35) : 1 - easeOutCubic((zt - 0.35) / 0.65);
          desiredTarget.lerp(zoomFocus.target, weight);
          desiredDist = lerp(targetDist, targetDist * zoomFocus.distMul, weight);
        }
      }

      var smoothFactor = Math.min(1, dt * 8.0);
      currentYaw = lerp(currentYaw, targetYaw, smoothFactor);
      currentPitch = lerp(currentPitch, targetPitch, smoothFactor);
      currentDist = lerp(currentDist, desiredDist, smoothFactor);
      currentTarget.lerp(desiredTarget, smoothFactor);

      var cosP = Math.cos(currentPitch);
      camera.position.set(
        currentTarget.x + currentDist * cosP * Math.sin(currentYaw),
        currentTarget.y + currentDist * Math.sin(currentPitch),
        currentTarget.z + currentDist * cosP * Math.cos(currentYaw)
      );
      camera.lookAt(currentTarget);
      camera.updateMatrixWorld();

      if (onLabelsUpdate && sceneMode === 'game') {
        onLabelsUpdate(getProjectedLabels());
      }

      updateEnergyFlight(dt);
      updateBursts(dt);
    }

    function loop(nowMs) {
      if (disposed) return;
      var dt = lastFrameMs ? Math.min(0.08, (nowMs - lastFrameMs) / 1000) : 0.016;
      lastFrameMs = nowMs;
      tick(dt);
      var usePromo = homeShowcaseMode && sceneMode === 'game' && promoScene && promoCamera;
      renderer.render(usePromo ? promoScene : scene, usePromo ? promoCamera : camera);
      rafId = global.requestAnimationFrame(loop);
    }

    function resize(width, height) {
      viewportW = Math.max(1, width || global.innerWidth || 1);
      viewportH = Math.max(1, height || global.innerHeight || 1);
      camera.aspect = viewportW / viewportH;
      setLayoutMode(viewportW / viewportH < 0.85);
      updatePromoCameraFraming();
      renderer.setSize(viewportW, viewportH, false);
      if (homeShowcaseMode && promoViewMode === 'levels' && onLevelStonesUpdate) {
        onLevelStonesUpdate(getProjectedLevelStones());
      }
    }

    function init() {
      buildSkyAndLighting();
      initPromoHome();
      buildHorizonGround();
      buildClouds();
      buildAmbientMotes();
      buildPlatformsAndArrows();
      buildEnergyOrb();
      if (sceneMode === 'test') {
        var testIds = ['grass', 'grasshopper', 'frog', 'snake'];
        for (var t = 0; t < testIds.length; t++) {
          placeCreature(t, testIds[t]);
          platforms[t].anim = 'idle';
          platforms[t].currentScale = 1;
          platforms[t].animDuration = 0;
        }
        zoomFocus = null;
      }
      attachPointerOrbitControls();
      resize(global.innerWidth, global.innerHeight);

      currentYaw = baseYaw;
      currentPitch = basePitch;
      currentDist = baseDist;
      currentTarget.copy(baseTarget);
      tick(0);

      rafId = global.requestAnimationFrame(loop);
    }

    function dispose() {
      disposed = true;
      if (rafId && global.cancelAnimationFrame) {
        global.cancelAnimationFrame(rafId);
      }
      renderer.dispose();
    }

    return {
      init: init,
      setBiome: setBiome,
      setStepCount: setStepCount,
      setHomeShowcaseMode: setHomeShowcaseMode,
      setHomeBiome: setHomeBiome,
      getHomeBiome: function () { return promoBiomeId; },
      setHomePlayZoom: setHomePlayZoom,
      enterBiomeLevels: enterBiomeLevels,
      updateLevelStones: updateLevelStones,
      getProjectedLevelStones: getProjectedLevelStones,
      exitBiomeLevelsToHome: exitBiomeLevelsToHome,
      reactHomeCreature: reactHomeCreature,
      prefersReducedMotion: function () { return reducedMotion; },
      setGameplayVisible: setGameplayVisible,
      resetView: resetView,
      focusOnSlot: focusOnSlot,
      clearInspectFocus: clearInspectFocus,
      setAllCreaturesAnim: setAllCreaturesAnim,
      setTestFrogAnim: setAllCreaturesAnim,
      setLayoutMode: setLayoutMode,
      pickPlatformAt: pickPlatformAt,
      getProjectedLabels: getProjectedLabels,
      setSelectedMode: setSelectedMode,
      highlightWrongPlatform: highlightWrongPlatform,
      placeCreature: placeCreature,
      playEnergySequence: playEnergySequence,
      setWhatIfChooseMode: setWhatIfChooseMode,
      previewWhatIfRemoval: previewWhatIfRemoval,
      applyWhatIfEffect: applyWhatIfEffect,
      setBrokenLinks: setBrokenLinks,
      resetWhatIfVisuals: resetWhatIfVisuals,
      resetBoard: resetBoard,
      resize: resize,
      dispose: dispose,
      _tickForTest: tick,
      _setHomePointerLookForTest: function (ndcX, ndcY) {
        pointerLookNdc.x = clamp(ndcX, -1, 1);
        pointerLookNdc.y = clamp(ndcY, -1, 1);
        pointerLookNdc.active = true;
      },
      _getSnakeLookForTest: function () {
        return { x: smoothedSnakeLook.x, y: smoothedSnakeLook.y };
      },
      _isHomeIntroActiveForTest: function () {
        return !!(homeIntro && homeIntro.active);
      },
      _getSkyHudPositionsForTest: function () {
        var pts = [];
        if (sunGroup) pts.push({ name: 'sun', pos: projectWorldPoint(sunGroup.position) });
        for (var c = 0; c < clouds.length; c++) {
          pts.push({ name: 'cloud-' + c, pos: projectWorldPoint(clouds[c].group.position) });
        }
        return pts;
      },
      _getPromoStateForTest: function () {
        if (promoDiorama) promoDiorama.updateMatrixWorld(true);
        if (promoCamera) promoCamera.updateMatrixWorld();
        var totemsOut = [];
        for (var i = 0; i < promoTotems.length; i++) {
          var wp = new THREE.Vector3();
          promoTotems[i].hit.getWorldPosition(wp);
          var sp = wp.clone();
          if (promoCamera) sp.project(promoCamera);
          totemsOut.push({
            speciesId: promoTotems[i].speciesId,
            slotIndex: promoTotems[i].slotIndex,
            worldPos: { x: wp.x, y: wp.y, z: wp.z },
            screenX: (sp.x * 0.5 + 0.5) * (viewportW || 1),
            screenY: (-sp.y * 0.5 + 0.5) * (viewportH || 1),
            hasModel: !!(promoTotems[i].modelCtrl && promoTotems[i].modelCtrl.group)
          });
        }
        return {
          active: !!homeShowcaseMode,
          viewMode: promoViewMode,
          transitionActive: !!promoTrans,
          totemScale: promoTotemScale,
          stoneScale: promoStoneScale,
          selectedStoneIdx: promoSelectedLevelIdx,
          biomeId: promoBiomeId,
          clockTime: promoClockTime,
          rotY: promoCurrentRotY,
          rotX: promoCurrentRotX,
          camZ: promoCamera ? promoCamera.position.z : 0,
          camY: promoCamera ? promoCamera.position.y : 0,
          baseCamZ: promoBaseCamZ,
          zooming: !!(promoZoomActive || promoViewMode === 'to_levels'),
          windmillSpin: promoAnimState.windmillHub ? promoAnimState.windmillHub.rotation.z : 0,
          totems: totemsOut,
          levelStones: getProjectedLevelStones()
        };
      },
      _getCameraStateForTest: function () {
        return {
          yaw: targetYaw,
          pitch: targetPitch,
          dist: targetDist,
        currentDist: currentDist,
        inspecting: !!inspectFocus,
          position: camera.position.clone()
        };
      }
    };
  }

  global.FoodChainScene3D = FoodChainScene3D;
})(window);
