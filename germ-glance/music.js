// A 20-second song that follows the scrub timer. 120 bpm, 10 bars of 8th notes = 80 notes = 20 s.
// It builds a new layer every 2 bars, so you can hear how far along you are without looking.
// Because it is driven by the timer, it stops by itself when the timer pauses.

const Music = {
  noiseBuf: null,
  last: -1,                       // last 8th note played

  reset() { this.last = -1; },

  midi(m) { return 440 * Math.pow(2, (m - 69) / 12); },

  noise(dur, vol) {
    const ctx = Sound.ctx;
    if (Sound.muted || !ctx) return;
    if (!this.noiseBuf) {
      this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7000;
    const g = ctx.createGain();
    const t0 = ctx.currentTime;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(hp).connect(g).connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  },

  // chord per bar (MIDI notes). Last two bars climb toward the finish.
  CHORDS: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62],
           [60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62],
           [53, 57, 60], [55, 59, 62]],
  MELODY: [0, 1, 2, 1, 2, 1, 0, 2],   // index into chord tones (+ octave)

  // Call every frame with the scrub time in ms.
  update(latherMs) {
    const n = Math.min(79, Math.floor(latherMs / 250));
    while (this.last < n) {
      this.last++;
      this.play(this.last);
    }
  },

  play(i) {
    const bar = Math.floor(i / 8), pos = i % 8;
    const ch = this.CHORDS[bar];
    if (pos === 0 || pos === 4) Sound.tone(150, 0.14, { vol: 0.16, slide: 45 });                          // kick
    if (pos === 0 || pos === 3 || pos === 6) Sound.tone(this.midi(ch[0] - 24), 0.22, { type: 'triangle', vol: 0.1 }); // bass
    if (bar >= 2 && pos % 2 === 1) this.noise(0.04, 0.05);                                               // hi-hat
    if (bar >= 4 && [0, 2, 3, 4, 6].includes(pos)) {
      const m = ch[this.MELODY[pos]] + 12 + (bar >= 8 ? 12 : 0);
      Sound.tone(this.midi(m), 0.18, { type: 'square', vol: 0.03 });                                     // melody
    }
    if (bar >= 6) Sound.tone(this.midi(ch[pos % 3] + 24), 0.1, { vol: 0.025 });                            // sparkle arpeggio
  },

  finish() {   // big resolving chord when the 20 seconds are up
    [60, 64, 67, 72].forEach((m, i) => Sound.tone(this.midi(m + 12), 0.9, { type: 'triangle', vol: 0.07, delay: i * 0.06 }));
    Sound.tone(this.midi(36), 0.9, { type: 'triangle', vol: 0.12 });
  },

  scratch() { Sound.tone(500, 0.3, { type: 'sawtooth', vol: 0.05, slide: 70 }); },
  bonk()    { Sound.tone(180, 0.18, { type: 'square', vol: 0.06, slide: 90 }); },
  drip()    { Sound.tone(1400, 0.08, { vol: 0.05, slide: 600 }); },
};
