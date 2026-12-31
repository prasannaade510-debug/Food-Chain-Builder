/**
 * Entry point: waits briefly for Fredoka font, configures HiDPI Phaser 3 game,
 * handles responsive resizes/orientation changes, and falls back gracefully if offline.
 */
(function () {
  var container = document.getElementById('game-container');
  var loadingEl = document.getElementById('loading-screen');

  function hideLoader() {
    if (!loadingEl) return;
    loadingEl.classList.add('hidden');
    window.setTimeout(function () {
      if (loadingEl && loadingEl.parentNode) {
        loadingEl.parentNode.removeChild(loadingEl);
      }
    }, 350);
  }

  function showLoadError(message) {
    if (!loadingEl) return;
    loadingEl.innerHTML =
      '<div class="error-box">' +
      '<h2>Could not load the game</h2>' +
      '<p>' +
      message +
      '</p>' +
      '</div>';
  }

  function waitForFonts() {
    if (!document.fonts || typeof document.fonts.load !== 'function') {
      return Promise.resolve();
    }
    var fontPromise = Promise.all([
      document.fonts.load('500 18px Fredoka'),
      document.fonts.load('700 32px Fredoka'),
      document.fonts.ready,
    ]).catch(function () {});

    var timeoutPromise = new Promise(function (resolve) {
      window.setTimeout(resolve, 1200);
    });

    return Promise.race([fontPromise, timeoutPromise]);
  }

  function getViewportSize() {
    var w = container ? container.clientWidth : window.innerWidth;
    var h = container ? container.clientHeight : window.innerHeight;
    return {
      width: Math.max(300, w || window.innerWidth || 800),
      height: Math.max(320, h || window.innerHeight || 600),
    };
  }

  function boot() {
    if (!window.Phaser) {
      showLoadError(
        'Phaser 3 could not be loaded. Please check your internet connection and refresh the page.'
      );
      return;
    }

    waitForFonts().then(function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var vp = getViewportSize();

      var config = {
        type: Phaser.AUTO,
        parent: 'game-container',
        width: Math.round(vp.width * dpr),
        height: Math.round(vp.height * dpr),
        backgroundColor: '#5CC4FF',
        antialias: true,
        pixelArt: false,
        callbacks: {
          preBoot: function (g) {
            g.registry.set('dpr', dpr);
          },
        },
        scale: {
          mode: Phaser.Scale.NONE,
          zoom: 1 / dpr,
          autoCenter: Phaser.Scale.NO_CENTER,
          expandParent: false,
        },
        scene: [window.StartScene, window.BiomeSelectScene, window.GameScene, window.LivingWorldScene],
      };

      var game = new Phaser.Game(config);

      var resizeTimer = null;
      function applyResize() {
        var nextDpr = Math.min(window.devicePixelRatio || 1, 2);
        var nextVp = getViewportSize();
        game.registry.set('dpr', nextDpr);
        if (Math.abs(game.scale.zoom - 1 / nextDpr) > 0.001) {
          game.scale.setZoom(1 / nextDpr);
        }
        game.scale.resize(Math.round(nextVp.width * nextDpr), Math.round(nextVp.height * nextDpr));
        game.scale.updateBounds();
      }

      window.addEventListener('resize', function () {
        if (resizeTimer) window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(applyResize, 60);
      });

      window.addEventListener('orientationchange', function () {
        window.setTimeout(applyResize, 160);
      });

      hideLoader();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
