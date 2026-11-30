// Tiny sound kit: synthesized blips (no audio files needed) + spoken prompts.

const Sound = {
  ctx: null,
  muted: false,
  voice: null,

  // Browsers only allow audio after a user gesture. A Makey Makey key press counts.
  unlock() {
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { /* no audio available */ }
  },

  tone(freq, dur, { type = 'sine', vol = 0.12, delay = 0, slide = null } = {}) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  },

  chime() { this.tone(784, 0.25, { vol: 0.1 }); this.tone(1175, 0.35, { vol: 0.07, delay: 0.09 }); },
  pop()   { this.tone(420, 0.09, { type: 'triangle', vol: 0.14, slide: 1300 }); },
  oops()  { this.tone(523, 0.16, { vol: 0.1 }); this.tone(392, 0.24, { vol: 0.1, delay: 0.16 }); },
  tick()  { this.tone(1000, 0.06, { type: 'square', vol: 0.035 }); },
  yay()   { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', vol: 0.1, delay: i * 0.1 })); },

  say(text) {
    if (this.muted || !CONFIG.VOICE || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.0;
    u.pitch = 1.25;
    u.volume = 0.9;
    if (this.voice) u.voice = this.voice;
    speechSynthesis.speak(u);
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && 'speechSynthesis' in window) speechSynthesis.cancel();
  },
};

// Pick a friendly English voice once the browser has loaded its voice list.
if ('speechSynthesis' in window) {
  const pickVoice = () => {
    const vs = speechSynthesis.getVoices();
    Sound.voice = vs.find(v => /en-US/i.test(v.lang) && /female|samantha|zira|google us/i.test(v.name))
               || vs.find(v => /^en/i.test(v.lang)) || null;
  };
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}
