(function (global) {
  'use strict';

  function initTestScene() {
    var doc = global.document;
    var canvas = doc.getElementById('scene-canvas');
    var resetBtn = doc.getElementById('test-reset-view');
    var statusEl = doc.getElementById('test-status');
    var errorOverlay = doc.getElementById('error-overlay');
    var errorMsg = doc.getElementById('error-msg');
    var animButtons = doc.querySelectorAll('.test-anim-btn');

    var scene3d;
    try {
      scene3d = new global.FoodChainScene3D(canvas, {
        mode: 'test',
        biomeId: 'grassland',
        onOrbitStart: function () {
          if (statusEl) {
            statusEl.textContent = 'Orbiting around the Grassland cartoon diorama.';
            statusEl.className = 'feedback-pill is-success';
          }
        }
      });
      scene3d.init();
    } catch (err) {
      if (errorMsg) {
        errorMsg.textContent = err && err.message ? err.message : 'Unable to initialize WebGL 3D scene.';
      }
      if (errorOverlay) {
        errorOverlay.classList.remove('hidden');
      }
      return null;
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        scene3d.resetView();
        if (statusEl) {
          statusEl.textContent = 'View reset! Drag to spin Grass, Grasshopper, Frog & Snake.';
          statusEl.className = 'feedback-pill is-info';
        }
      });
    }

    for (var i = 0; i < animButtons.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var anim = btn.getAttribute('data-anim') || 'idle';
          scene3d.setAllCreaturesAnim(anim);
          for (var j = 0; j < animButtons.length; j++) {
            animButtons[j].classList.remove('is-active');
          }
          btn.classList.add('is-active');
          if (statusEl) {
            statusEl.textContent = 'Playing "' + anim + '" animation on all 4 Grassland characters!';
            statusEl.className = 'feedback-pill is-energy';
          }
        });
      })(animButtons[i]);
    }

    global.addEventListener('resize', function () {
      scene3d.resize(global.innerWidth, global.innerHeight);
    });

    return { scene3d: scene3d };
  }

  global.FoodChainTestScene = { initTestScene: initTestScene };

  if (global.document && !global.__FOOD_CHAIN_3D_NO_AUTO_INIT__) {
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', initTestScene);
    } else {
      initTestScene();
    }
  }
})(window);
