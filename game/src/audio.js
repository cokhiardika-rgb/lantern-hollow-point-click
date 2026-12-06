// Tiny synthesized sounds (WebAudio, no audio files): a soft click blip, a two-note
// pickup chime and a three-note win chord. Everything is guarded: audio starts only
// after a user gesture, and a browser without WebAudio just plays silent.

export function createAudio() {
  let ctx = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, at, dur, gain) {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0, ac.currentTime + at);
      g.gain.linearRampToValueAtTime(gain, ac.currentTime + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(ac.currentTime + at);
      osc.stop(ac.currentTime + at + dur + 0.05);
    } catch {
      // Sound is garnish: a failed note never breaks the game.
    }
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    click() {
      tone(520, 0, 0.09, 0.08);
    },
    pickup() {
      tone(660, 0, 0.14, 0.1);
      tone(880, 0.09, 0.2, 0.1);
    },
    win() {
      tone(523, 0, 0.3, 0.1);
      tone(659, 0.12, 0.3, 0.1);
      tone(784, 0.24, 0.5, 0.12);
    },
  };
}
