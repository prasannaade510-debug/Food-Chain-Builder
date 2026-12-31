/**
 * Lightweight Web Audio synthesizer for kid-friendly feedback sounds.
 * Fails gracefully if Web Audio is unavailable or blocked.
 */
window.SoundFX = (function () {
  var ctx = null;
  var muted = false;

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

  return {
    isMuted: function () {
      return muted;
    },
    toggleMute: function () {
      muted = !muted;
      return muted;
    },
    unlock: function () {
      ensureContext();
    },
    playTap: function () {
      playTone(440, 580, 0.08, 'sine', 0.08, 0);
    },
    playPickup: function () {
      playTone(390, 520, 0.09, 'triangle', 0.09, 0);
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
    playRemove: function () {
      playTone(360, 220, 0.16, 'sine', 0.09, 0);
    },
    playGrow: function () {
      playTone(480, 680, 0.18, 'triangle', 0.09, 0);
    },
    playShrink: function () {
      playTone(280, 190, 0.18, 'sine', 0.08, 0);
    },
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
    },
  };
})();
