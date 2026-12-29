// Question making. skill goes from 0 (easier) to 6 (harder) and moves by one after a fight.
// Each row is [kind, smallest, biggest] for the first, second and third part of a boss.
const LEVELS = skill => { const lo = [7, 9][skill] ?? 11; return [
  ['add', lo, Math.min(20, 14 + skill)],
  ['sub', lo, Math.min(19, 13 + skill)],
  ['mix', lo, Math.min(20, 18 + skill)],
]; };
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const Quiz = {
  skill: 2,
  limit: 11, // seconds to answer a boss attack; it stretches after a miss and shrinks after fast answers
  reset() { this.asked = 0; this.recent = []; this.retry = []; this.turn = 0; this.right = 0; this.tricky = new Set(); },
  make([op, lo, hi]) {
    if (op === 'mix') op = Math.random() < .5 ? 'add' : 'sub';
    const top = rnd(lo, op === 'sub' ? Math.min(hi, 14 + this.skill) : hi);
    if (op === 'add') { const a = rnd(Math.max(1, top - 10), Math.min(10, top - 1)); return this.q(a, '+', top - a); }
    return this.q(top, '−', rnd(1, top > 10 ? Math.min(9, 4 + (this.skill >> 1)) : top - 1));
  },
  q(a, op, b) { return { a, op, b, ans: op === '+' ? a + b : a - b, text: `${a} ${op} ${b}` }; },
  next(level) {
    const due = this.retry.findIndex(r => r.at <= this.turn);
    if (due >= 0) return this.retry.splice(due, 1)[0].q;
    let q, n = 0;
    do q = this.make(LEVELS(this.skill)[level % 3]); while (this.recent.includes(q.text) && ++n < 30);
    this.recent.push(q.text); if (this.recent.length > 8) this.recent.shift();
    return q;
  },
  // Smaller, faster facts for blocking and dodging. Missed ones come back later as attack questions, where there is counting help.
  quick(part) {
    let q, n = 0; const top = Math.min(16, 8 + this.skill + part);
    do q = this.make([part ? 'mix' : 'add', 5, top]); while (this.recent.includes(q.text) && ++n < 30);
    this.recent.push(q.text); if (this.recent.length > 8) this.recent.shift();
    return q;
  },
  pace(d) { this.limit = Math.max(6, Math.min(20, this.limit + d)); },
  missed(q) { this.tricky.add(q.text); this.retry.push({ q, at: this.turn + 2 }); },
  options(q) {
    // Wrong answers are near misses, plus the "used the wrong sign" answer when it is close.
    const near = [q.ans - 1, q.ans + 1, q.ans - 2, q.ans + 2];
    const flip = q.op === '+' ? Math.abs(q.a - q.b) : q.a + q.b;
    if (Math.abs(flip - q.ans) < 6) near.push(flip);
    const wrong = shuffle([...new Set(near)].filter(n => n >= 0 && n !== q.ans)).slice(0, 2);
    return shuffle([q.ans, ...wrong]);
  },
};
