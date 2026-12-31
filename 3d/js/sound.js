/**
 * Web Audio sound synthesizer + CC0/Public Domain animal sound effects across all 4 biomes.
 * Supports mute toggling and safe fallback when Audio playback is unavailable.
 */
window.SoundFX = (function () {
  var ctx = null;
  var muted = false;

  var ANIMAL_SOUND_CLIPS = {
    grass: { src: 'assets/sounds/grass.mp3', startAt: 0.1, durationMs: 1350, volume: 0.72 },
    grasshopper: { src: 'assets/sounds/grasshopper.mp3', startAt: 0.25, durationMs: 1450, volume: 0.75 },
    frog: { src: 'assets/sounds/frog.mp3', startAt: 0.0, durationMs: 1100, volume: 0.85 },
    snake: { src: 'assets/sounds/snake.mp3', startAt: 0.18, durationMs: 1400, volume: 0.8 },
    algae: { src: 'assets/sounds/algae.mp3', startAt: 0.15, durationMs: 1400, volume: 0.80 },
    shrimp: { src: 'assets/sounds/shrimp.mp3', startAt: 0.08, durationMs: 1850, volume: 0.82 },
    fish: { src: 'assets/sounds/fish.mp3', startAt: 0.35, durationMs: 1550, volume: 0.82 },
    heron: { src: 'assets/sounds/heron.mp3', startAt: 0.0, durationMs: 1850, volume: 0.78 },
    leaves: { src: 'assets/sounds/leaves.mp3', startAt: 0.45, durationMs: 1550, volume: 0.78 },
    caterpillar: { src: 'assets/sounds/caterpillar.mp3', startAt: 0.30, durationMs: 1650, volume: 0.80 },
    small_bird: { src: 'assets/sounds/small_bird.mp3', startAt: 0.45, durationMs: 1550, volume: 0.85 },
    hawk: { src: 'assets/sounds/hawk.mp3', startAt: 0.28, durationMs: 1500, volume: 0.80 },
    plankton: { src: 'assets/sounds/plankton.mp3', startAt: 0.12, durationMs: 1450, volume: 0.78 },
    krill: { src: 'assets/sounds/krill.mp3', startAt: 0.15, durationMs: 1450, volume: 0.85 },
    small_fish: { src: 'assets/sounds/small_fish.mp3', startAt: 0.08, durationMs: 1650, volume: 0.80 },
    shark: { src: 'assets/sounds/shark.mp3', startAt: 0.18, durationMs: 1500, volume: 0.84 }
  };

  var audioCache = {};
  var activeClip = null;
  var activeFadeTimer = null;
  var activeStopTimer = null;
  var lastPlayedClip = null;
  var WATER_AMBIENT_SRC = 'assets/sounds/water.mp3';
  var waterAudio = null;
  var waterWanted = false;

  function syncWaterAmbience() {
    if (typeof window.Audio !== 'function') return;
    if (waterWanted && !muted) {
      if (!waterAudio) {
        try {
          waterAudio = new window.Audio(WATER_AMBIENT_SRC);
          waterAudio.loop = true;
          waterAudio.preload = 'auto';
          waterAudio.volume = 0.14;
        } catch (e) {
          waterAudio = null;
          return;
        }
      }
      try {
        waterAudio.muted = false;
        waterAudio.volume = 0.14;
        if (waterAudio.paused) {
          var p = waterAudio.play();
          if (p && typeof p.catch === 'function') {
            p.catch(function () {});
          }
        }
      } catch (e2) {}
    } else if (waterAudio) {
      try {
        waterAudio.muted = muted;
        waterAudio.pause();
      } catch (e3) {}
    }
  }

  function ensureContext() {
    if (muted) return null;
    try {
      if (!ctx) {
        var AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function stopActiveAnimalAudio() {
    if (activeFadeTimer) {
      clearInterval(activeFadeTimer);
      activeFadeTimer = null;
    }
    if (activeStopTimer) {
      clearTimeout(activeStopTimer);
      activeStopTimer = null;
    }
    if (activeClip) {
      try {
        activeClip.pause();
        activeClip.currentTime = 0;
      } catch (e) {}
      activeClip = null;
    }
  }

  function getOrCreateAudio(cardId) {
    var spec = ANIMAL_SOUND_CLIPS[cardId];
    if (!spec || typeof window.Audio !== 'function') return null;
    if (!audioCache[cardId]) {
      try {
        var el = new window.Audio(spec.src);
        el.preload = 'auto';
        audioCache[cardId] = el;
      } catch (e) {
        return null;
      }
    }
    return audioCache[cardId];
  }

  function preloadAnimalSounds() {
    if (typeof window.Audio !== 'function') return;
    var keys = Object.keys(ANIMAL_SOUND_CLIPS);
    for (var i = 0; i < keys.length; i++) {
      getOrCreateAudio(keys[i]);
    }
  }

  function playTone(freqStart, freqEnd, duration, type, gainPeak, delay) {
    var audio = ensureContext();
    if (!audio) return;
    try {
      var startAt = audio.currentTime + (delay || 0);
      var osc = audio.createOscillator();
      var gain = audio.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freqStart, startAt);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startAt + duration);
      }

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(gainPeak || 0.12, startAt + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(startAt);
      osc.stop(startAt + duration + 0.02);
    } catch (e) {}
  }

  function playAnimalSound(cardId) {
    var spec = ANIMAL_SOUND_CLIPS[cardId];
    if (!spec) return false;
    if (muted) return true;

    lastPlayedClip = { cardId: cardId, src: spec.src };
    stopActiveAnimalAudio();

    var audioEl = getOrCreateAudio(cardId);
    if (!audioEl) {
      return false;
    }

    try {
      audioEl.muted = muted;
      audioEl.volume = spec.volume;
      try {
        audioEl.currentTime = spec.startAt || 0;
      } catch (seekErr) {}
      activeClip = audioEl;

      var playPromise = audioEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(function () {});
      }

      var dur = spec.durationMs || 1300;
      var fadeStart = Math.max(200, dur - 280);
      activeStopTimer = setTimeout(function () {
        var stepVol = spec.volume;
        activeFadeTimer = setInterval(function () {
          stepVol = Math.max(0, stepVol - spec.volume * 0.25);
          if (activeClip) {
            try { activeClip.volume = stepVol; } catch (e) {}
          }
          if (stepVol <= 0.02) {
            stopActiveAnimalAudio();
          }
        }, 65);
      }, fadeStart);
      return true;
    } catch (err) {
      return false;
    }
  }

  return {
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      if (muted) {
        stopActiveAnimalAudio();
      }
      var keys = Object.keys(audioCache);
      for (var i = 0; i < keys.length; i++) {
        try { audioCache[keys[i]].muted = muted; } catch (e) {}
      }
      syncWaterAmbience();
      return muted;
    },
    unlock: function () {
      ensureContext();
      preloadAnimalSounds();
      syncWaterAmbience();
    },
    setWaterAmbience: function (active) {
      waterWanted = !!active;
      syncWaterAmbience();
    },
    _getWaterStateForTest: function () {
      return {
        wanted: waterWanted,
        playing: !!(waterAudio && !waterAudio.paused),
        muted: muted
      };
    },
    hasAnimalSound: function (cardId) { return !!ANIMAL_SOUND_CLIPS[cardId]; },
    playAnimalSound: playAnimalSound,
    _getAnimalClipSpecsForTest: function () { return ANIMAL_SOUND_CLIPS; },
    _getLastPlayedForTest: function () { return lastPlayedClip; },
    _clearLastPlayedForTest: function () { lastPlayedClip = null; },
    playTap: function () { playTone(440, 580, 0.08, 'sine', 0.08, 0); },
    playPromoNote: function (freq, dur, type, vol) {
      playTone(freq || 392, (freq || 392) * 1.04, dur || 0.22, type || 'triangle', vol || 0.075, 0);
    },
    playCorrect: function () {
      playTone(523.25, 523.25, 0.12, 'triangle', 0.11, 0);
      playTone(659.25, 659.25, 0.12, 'triangle', 0.11, 0.07);
      playTone(783.99, 880, 0.2, 'sine', 0.12, 0.14);
    },
    playWrong: function () {
      playTone(250, 175, 0.16, 'triangle', 0.1, 0);
      playTone(195, 145, 0.18, 'sine', 0.08, 0.1);
    },
    playRemove: function () { playTone(360, 220, 0.16, 'sine', 0.09, 0); },
    playGrow: function () { playTone(480, 680, 0.18, 'triangle', 0.09, 0); },
    playShrink: function () { playTone(280, 190, 0.18, 'sine', 0.08, 0); },
    playEnergyHop: function (stepIndex) {
      var notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
      var f = notes[Math.min(stepIndex || 0, notes.length - 1)];
      playTone(f, f * 1.06, 0.22, 'sine', 0.1, 0);
    },
    playWin: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) {
        playTone(notes[i], notes[i], i === 3 ? 0.42 : 0.14, 'triangle', 0.12, i * 0.1);
      }
    }
  };
})();
