// All sound is synthesized here, so there are no audio files.
const Sound = (() => {
  let ac, out, music, noiseBuf, step = 0, nextT = 0, level = -1, key = 0, bpm = 138, voice = 1, muted = false, rush = 0;
  try { muted = localStorage.muted === '1'; } catch {}
  const mtof = m => 440 * 2 ** ((m - 69) / 12);
  function init() {
    if (ac) { ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    out = ac.createGain(); out.gain.value = muted ? 0 : .8; out.connect(comp);
    music = ac.createGain(); music.gain.value = .32; music.connect(out);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(schedule, 60);
  }
  function env(t, peak, dur, dest = out, att = .006) {
    const g = ac.createGain(); g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    g.connect(dest); return g;
  }
  function tone(type, f0, f1, dur, vol, at = 0, dest, att) {
    if (!ac) return; const t = (dest === music ? at : ac.currentTime + at), o = ac.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(env(t, vol, dur, dest, att)); o.start(t); o.stop(t + dur + .05);
  }
  function noise(type, f0, f1, dur, vol, at = 0, dest, att) {
    if (!ac) return; const t = (dest === music ? at : ac.currentTime + at), s = ac.createBufferSource(), f = ac.createBiquadFilter();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = 1.2;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    s.connect(f); f.connect(env(t, vol, dur, dest, att)); s.start(t, Math.random()); s.stop(t + dur + .05);
  }
  // Battle loop: more layers join as each head falls.
  const bass = [38,0,38,38, 0,38,41,0, 34,0,34,34, 0,34,36,0, 31,0,31,31, 0,31,34,0, 33,0,33,33, 37,0,40,0];
  const arp  = [62,69,74,69, 65,69,74,77, 58,65,70,65, 62,65,70,74, 55,62,67,62, 58,62,67,70, 57,61,64,69, 61,64,69,73];
  const lead = [74,0,0,77, 0,76,74,0, 70,0,0,74, 0,0,0,0, 67,0,70,0, 74,0,72,70, 69,0,0,0, 73,0,76,0];
  function schedule() {
    if (level < 0) { nextT = 0; return; }
    if (nextT < ac.currentTime) nextT = ac.currentTime + .05;
    while (nextT < ac.currentTime + .25) {
      const i = step % 32, t = nextT, mk = n => mtof(n + key);
      if (i % 4 === 0) tone('sine', 130, 42, .2, .9, t, music);
      if (i % 8 === 4) noise('bandpass', 1900, 900, .16, .7, t, music);
      if (i % 2) noise('highpass', 7000, 8000, .04, .18, t, music);
      if (bass[i]) tone('sawtooth', mk(bass[i]), mk(bass[i]), .2, .34, t, music);
      if (level > 0) tone('square', mk(arp[i]), mk(arp[i]), .13, .09, t, music);
      if (level > 1 && lead[i]) tone('triangle', mk(lead[i]), mk(lead[i]), .4, .5, t, music);
      step++; nextT += 60 / (bpm + rush) / 2;
    }
  }
  const chord = (notes, gap, type = 'triangle', v = .3, d = .5) => notes.forEach((n, i) => tone(type, mtof(n), mtof(n), d, v, i * gap));
  return {
    init, get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.muted = muted ? '1' : '0'; } catch {} if (out) out.gain.value = muted ? 0 : .8; },
    music(l) { level = l; },
    tune(k, v) { key = k; voice = v; bpm = 138 + k * 2; },
    rage(v) { rush = v; },
    alarm() { [0, .16, .32].forEach(a => { tone('square', 880, 660, .12, .16, a); tone('sawtooth', 220, 165, .13, .2, a); }); },
    tick() { tone('square', 1100, 900, .05, .12); },
    jump() { tone('triangle', 260, 900, .28, .4); noise('bandpass', 600, 2400, .2, .3); },
    hurt() { tone('sawtooth', 420, 70, .4, .35); tone('sine', 160, 36, .5, 1); noise('lowpass', 1800, 160, .4, .9); },
    chomp() { noise('bandpass', 1500, 500, .09, .8); tone('square', 190, 90, .07, .15); },
    ko() { [67, 62, 58, 50].forEach((n, i) => tone('triangle', mtof(n), mtof(n) * .97, .45, .4, i * .24)); },
    revive() { chord([62, 66, 69, 74, 78, 81, 86, 90], .07, 'sine', .35, .6); },
    beat() { tone('sine', 70, 40, .14, .8); tone('sine', 60, 36, .16, .6, .17); },
    tap() { tone('triangle', 520, 760, .08, .3); },
    count(n) { const f = mtof(60 + [0,2,4,5,7,9,11,12,14,16,17,19,21,23,24,26,28,29,31,33][n - 1 | 0]); tone('triangle', f, f, .25, .4); },
    good() { chord([74, 78, 81, 86], .05, 'triangle', .3, .35); },
    star() { chord([86, 90, 93], .06, 'sine', .3, .4); },
    whoosh() { noise('bandpass', 500, 3200, .28, .5, 0, undefined, .1); },
    slash() { noise('highpass', 5000, 1200, .16, .7); tone('sawtooth', 1500, 180, .14, .2); },
    hit(big) { tone('sine', big ? 190 : 240, 34, big ? .7 : .35, 1); noise('lowpass', 2600, 160, big ? .8 : .35, .9); },
    charge() { tone('sawtooth', 90, 900, .75, .16, 0, undefined, .5); tone('sine', 220, 1800, .75, .25, 0, undefined, .5); },
    beam() { tone('sawtooth', 620, 170, .9, .3); tone('square', 312, 82, .9, .16); noise('bandpass', 2600, 700, .9, .7); },
    fire() { noise('lowpass', 500, 2600, .5, .8, 0, undefined, .2); tone('sawtooth', 110, 60, .5, .25); },
    ice(i = 0) { [0, .03, .07].forEach((a, j) => tone('triangle', 1900 + i * 160 + j * 420, 1500 + j * 300, .22, .22, a)); noise('highpass', 6000, 8000, .1, .3); },
    zap() { noise('highpass', 2500, 900, .2, .9); tone('sawtooth', 1400, 90, .18, .3); },
    boom() { tone('sine', 120, 26, 1.1, 1); noise('lowpass', 900, 60, 1.1, 1); },
    wind() { noise('bandpass', 400, 1800, .5, .9, 0, undefined, .2); noise('bandpass', 1700, 500, .6, .7, .4, undefined, .1); },
    spit() { noise('bandpass', 900, 300, .3, .35, 0, undefined, .05); tone('sine', 300, 110, .25, .2); },
    pop() { tone('sine', 150, 45, .3, .4); noise('lowpass', 1200, 200, .3, .35); },
    loot() { chord([69, 74, 78, 81], .11, 'triangle', .4, .3); tone('triangle', mtof(86), mtof(86), 1.6, .45, .5); tone('triangle', mtof(78), mtof(78), 1.6, .3, .5); tone('sawtooth', mtof(50), mtof(50), 1.5, .12, .5); },
    block() { tone('square', 1250, 830, .3, .16); tone('triangle', 1870, 1400, .5, .35); noise('highpass', 4000, 6000, .1, .4); },
    breath(k) { k === 2 ? [0,.12,.2,.34,.46].forEach(a => noise('highpass', 2200, 700, .11, .8, a)) : noise('lowpass', k ? 1900 : 900, 300, .9, 1, 0, undefined, .15); },
    roar(p = 1) { p *= voice; [1, 1.34, .51].forEach(m => tone('sawtooth', 128 * p * m, 46 * p * m, 1.25, .26, 0, undefined, .16)); noise('bandpass', 720 * p, 190 * p, 1.35, 1.1, 0, undefined, .2); },
    win() { chord([62, 66, 69, 74, 78, 81, 86], .13, 'triangle', .4, .9); chord([50, 57, 62], .0, 'sawtooth', .12, 1.6); },
  };
})();
