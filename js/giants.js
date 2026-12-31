// Giants: bosses with one huge head instead of several. One long health bar in three stages; the monster switches to a new power at each stage.
// Each maker paints its creature, adds it to the scene, and returns where the head sits plus update(t, h, ox, oy) for the moving limbs.
const Giants = (() => {
  const { paint, fill, taper, rr, sprite: S } = Art;
  const HP = 4; // hits needed for each of the three stages
  const INK = '#101a26', BONE = ['#b59a72', '#e0c99c', '#fff0cf', '#ffffff'], DARK = ['#1c1026', '#33163c', '#552048'];
  const add = (p, c, x = 0, y = 0) => { c.position.set(x, y); p.addChild(c); return c; }, mix = (a, b, t) => a + (b - a) * t;
  const lit = (u, v) => 1.15 - v * 1.1 - u * .15, round = (u, v) => Math.atan2(v - .5, u - .5) + 1.57;
  const F = (g, d, box, ramp, o) => fill(g, typeof d === 'string' ? new Path2D(d) : d, box, ramp, { ang: .5, wid: 14, len: 36, shade: lit, ...o });
  const oval = (g, x, y, a, b, ramp, o) => { const p = new Path2D(); p.ellipse(x, y, a, b, 0, 0, 7); F(g, p, [x - a, y - b, a * 2, b * 2], ramp, { ang: round, ...o }); };
  // Rounds off the corners between points
  const curve = p => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < 6; j++) { const t = j / 6; o.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); } } return [...o, p.at(-1)]; };
  const horn = (g, pts, w, ramp) => { pts = curve(pts); const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), x = Math.min(...X) - w, y = Math.min(...Y) - w; F(g, taper(pts, w, 4), [x, y, Math.max(...X) + w - x, Math.max(...Y) + w - y], ramp, { ang: -1, wid: 7, len: 20 }); };
  const teeth = (g, list) => { g.fillStyle = '#fff4dc'; g.strokeStyle = INK; g.lineWidth = 4; list.forEach(([x, y, l, w = 12]) => { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * .4, y + l * .6, x, y + l); g.quadraticCurveTo(x + w * .6, y + l * .5, x + w, y); g.closePath(); g.fill(); g.stroke(); }); };
  const lines = (g, list, w = 6, a = .5, col = INK) => { g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = a; list.forEach(d => g.stroke(new Path2D(d))); g.globalAlpha = 1; };
  // An oval with a ragged, furry edge
  const shag = (x, y, a, b, n, amp) => { const p = new Path2D(); for (let i = 0; i <= n; i++) { const q = i / n * 6.283, c = Math.cos(q), s = Math.sin(q), k = 1 + amp * rr(.6, 1.3), m = q - 3.14 / n; if (i) p.lineTo(x + Math.cos(m) * a * k, y + Math.sin(m) * b * k + amp * 60); p[i ? 'lineTo' : 'moveTo'](x + c * a, y + s * b); } p.closePath(); return p; };
  const pit = (g, x, y, q = 74) => oval(g, x, y, q, q, DARK, { wid: 9, len: 24, ink: 7 });

  // One piece of an arm or leg, pointing right from 0,0
  const bone = (keep, L, w0, w1, ramp, deco) => keep(paint(L + 160, Math.max(w0, w1) + 60, 80, Math.max(w0, w1) / 2 + 30, g => {
    const a = w0 / 2, b = w1 / 2; F(g, `M0 ${-a} C${L * .35} ${-a * 1.15} ${L * .7} ${-b} ${L} ${-b} A${b} ${b} 0 0 1 ${L} ${b} C${L * .7} ${b} ${L * .35} ${a * 1.15} 0 ${a} A${a} ${a} 0 0 1 0 ${-a} Z`, [-a, -Math.max(a, b) * 1.15, L + a + b, Math.max(a, b) * 2.3], ramp, { ang: .1, wid: 10, len: 28, ink: 6 }); if (deco) deco(g, a, b);
  }));
  // Two pieces and a hand. Joints can go anywhere: the pieces stretch to fit.
  function limb(p, up, L1, lo, L2, hand) {
    const a = add(p, S(up)), b = add(p, S(lo)), c = hand && add(p, S(hand)), put = (s, L, x, y, X, Y) => { s.position.set(x, y); s.rotation = Math.atan2(Y - y, X - x); s.scale.x = Math.hypot(X - x, Y - y) / L; };
    return (sx, sy, kx, ky, ex, ey, rot = 0) => { put(a, L1, sx, sy, kx, ky); put(b, L2, kx, ky, ex, ey); if (c) { c.position.set(ex, ey); c.rotation = rot; } };
  }
  // Left and right arms that lift when the boss charges up or roars
  function arms(p, L, R, l, r) {
    let up = 0; return (t, h, ox, oy) => { up += (Math.max(h.charge, (h.open - .1) * .9) * (1 - h.ko) - up) * .12;
      const one = (f, c, k) => { const sx = c.at[0] + ox, sy = c.at[1] + oy, ex = c.hand[0] + ox + k * h.ko * 20 + Math.sin(t * 1.2 + k) * 9, ey = c.hand[1] + oy * .5 + Math.sin(t * 1.5 + k) * 8 - up * c.lift; f(sx, sy, (sx + ex) / 2 + k * c.out, (sy + ey) / 2 + 12, ex, ey, (c.rot || 0) + k * (Math.sin(t * 1.5) * .05 + up * (c.turn ?? .25))); };
      one(l, L, -1); one(r, R, 1); };
  }
  // Glowing eyes are drawn white and tinted with the colour of the current power
  const eyes = (list, w = 1) => { const c = new PIXI.Container(), lit = add(c, new PIXI.Graphics()), dot = add(c, new PIXI.Graphics()); list.forEach(([x, y, q]) => { lit.ellipse(x, y, q * w, q).fill(0xffffff); dot.ellipse(x - q * .2, y, q * .26, q * .62).fill(0x101a26); }); c.lit = lit; return c; };
  const slit = (x, y, k) => { const c = new PIXI.Container(); c.lit = add(c, new PIXI.Graphics().moveTo(x - 30 * k, y - 4 * k).quadraticCurveTo(x + 2 * k, y - 20 * k, x + 26 * k, y + 6 * k).quadraticCurveTo(x - 2 * k, y + 16 * k, x - 30 * k, y - 4 * k).fill(0xffffff)); add(c, new PIXI.Graphics().ellipse(x - 2 * k, y - 1 * k, 4 * k, 11 * k).fill(0x101a26)); return c; };
  const socket = (g, x, y, k) => { g.fillStyle = INK; g.fill(new Path2D(`M${x - 40 * k} ${y - 6 * k} Q${x + 2 * k} ${y - 30 * k} ${x + 36 * k} ${y + 8 * k} Q${x - 2 * k} ${y + 26 * k} ${x - 40 * k} ${y - 6 * k} Z`)); };
  const fist = (keep, ramp, claw) => keep(paint(220, 220, 110, 90, g => { oval(g, 0, 10, 66, 58, ramp, { wid: 10, len: 26, ink: 6 }); [[-46, 40], [-14, 54], [20, 52], [48, 34]].forEach(([x, y]) => { oval(g, x, y, 21, 27, ramp.slice(1), { wid: 8, len: 18, ink: 5 }); if (claw) teeth(g, [[x, y + 16, 32, 10]]); }); oval(g, -54, 0, 20, 30, ramp.slice(1), { wid: 8, len: 18, ink: 5 }); }));

  const MAKE = {
    /* one enormous eye, a horn and a spiked club */
    cyclops(s, { keep, back, mid, front }) {
      const R = s.body, hide = s.trim, body = add(mid, S(keep(paint(760, 660, 380, 350, g => { const W = [-300, -200, 600, 510];
        F(g, 'M-250 310 C-262 190 -310 40 -262 -80 C-214 -170 -90 -196 20 -192 C160 -190 268 -140 290 -30 C304 90 262 200 252 310 Z', W, R, { ang: (u, v) => (u - .5) * 2 + 1.5, wid: 20, len: 50 });
        oval(g, -20, 130, 190, 150, R.slice(2), { wid: 18, len: 46, ink: 0, dens: .6 });
        lines(g, ['M-240 -30 C-190 50 -90 60 -40 14 C20 66 150 56 220 -20', 'M-40 14 L-36 70', 'M-150 -150 C-170 -120 -200 -100 -230 -96', 'M170 -150 C190 -120 220 -100 250 -90'], 8);
        F(g, 'M-262 -100 C-160 -40 60 90 262 170 L256 244 C60 170 -180 40 -284 -30 Z', [-290, -110, 560, 360], hide, { ang: .6, wid: 11, len: 34 });
        [[-190, -30], [-110, 18], [70, 116], [160, 158]].forEach(([x, y]) => oval(g, x, y, 15, 15, BONE, { wid: 5, len: 10, ink: 4 }));
        F(g, 'M-266 190 Q0 250 262 190 L268 310 L-262 310 Z', [-270, 190, 540, 130], hide, { ang: 1.4, wid: 10, len: 30 }); pit(g, -50, 90); }, 1.3))), 1080, 520);
      const head = keep(paint(620, 540, 330, 320, g => {
        horn(g, [[-60, -170], [-70, -230], [-40, -276], [10, -300]], 74, BONE);
        F(g, 'M116 -70 C160 -120 200 -110 232 -130 C226 -60 190 10 116 14 Z', [110, -140, 130, 160], R.slice(1), { ang: -.5 }); F(g, 'M130 -50 C160 -84 186 -84 204 -98 C196 -54 170 -14 128 -10 Z', [120, -100, 90, 96], ['#6b2a3a', '#a04a55'], { ink: 3 });
        F(g, 'M-184 -70 C-214 -110 -240 -104 -262 -116 C-260 -56 -232 0 -180 8 Z', [-266, -120, 90, 134], R.slice(1), { ang: .5 });
        F(g, 'M124 30 C160 -80 124 -196 6 -206 C-104 -214 -192 -160 -198 -66 C-200 -30 -196 14 -178 48 C-110 74 60 80 124 30 Z', [-204, -214, 350, 290], R, { ang: (u, v) => (u - .5) * 2, wid: 15, len: 40, ink: 7 });
        [[70, -150, 20], [96, -110, 13], [40, -176, 11], [90, -20, 15]].forEach(([x, y, q]) => oval(g, x, y, q, q * .8, R.slice(2), { wid: 6, len: 14, ink: 3 }));
        oval(g, -58, -70, 84, 76, R.slice(3), { ink: 6, wid: 10 }); lines(g, ['M-136 -58 Q-58 -14 22 -58', 'M-110 -40 L-120 -22', 'M-58 -32 L-58 -10', 'M-8 -40 L4 -22'], 8, .9);
        oval(g, -72, 22, 40, 26, R.slice(2), { ink: 5, wid: 8, len: 18 }); g.fillStyle = INK; [[-88, 30], [-56, 30]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 8, 6, 0, 0, 7); g.fill(); });
        teeth(g, [[-130, 58, 26], [-20, 68, 24], [40, 64, 26]]); }));
      const brow = keep(paint(260, 120, 130, 60, g => F(g, 'M-112 6 C-80 -50 60 -56 108 0 C112 26 90 30 78 20 C30 -8 -50 -8 -86 26 C-104 34 -116 22 -112 6 Z', [-116, -52, 230, 84], hide, { ang: 0, wid: 8, len: 26, ink: 6 })));
      const ball = keep(paint(180, 170, 90, 85, g => { oval(g, 0, 0, 72, 64, ['#d9c8a8', '#fff1d0', '#ffffff'], { ink: 6, wid: 9 }); lines(g, ['M66 -14 L44 -8 L34 -20', 'M62 20 L42 16 L34 26', 'M-60 24 L-46 18'], 3, .7, '#d0483a'); }));
      const eye = new PIXI.Container(); add(eye, S(ball)); const iris = eyes([[0, 0, 36]]); add(eye, iris); eye.lit = iris.lit; eye.position.set(-58, -70);
      const jaw = keep(paint(400, 260, 210, 60, g => { F(g, 'M-176 -30 C-200 70 -120 118 -34 116 C60 114 128 70 118 -30 Z', [-196, -40, 326, 160], R, { ink: 7 }); F(g, 'M-150 -30 C-152 34 -90 52 -30 52 C40 52 92 34 92 -30 Z', [-154, -34, 250, 90], DARK, { ink: 5 }); teeth(g, [[-122, 32, -62, 17], [-74, 48, -30], [-30, 52, -28], [14, 48, -30], [62, 32, -62, 17]]); }));
      const club = keep(paint(300, 520, 150, 400, g => { F(g, 'M-20 70 L-26 -120 C-70 -200 -74 -330 -20 -366 C40 -384 84 -330 70 -230 C62 -180 34 -140 24 -100 L22 70 Z', [-74, -380, 154, 456], ['#2c1c28', '#4d3036', '#7a4d40', '#a8754f', '#cfa06c'], { ang: 1.5, wid: 10, len: 44, ink: 6 });
        [[-56, -220, -106, -240], [-54, -300, -104, -334], [0, -366, -4, -396], [62, -320, 114, -350], [66, -230, 116, -236]].forEach(([x, y, a, b]) => horn(g, [[x, y], [(x + a) / 2, (y + b) / 2], [a, b]], 36, BONE)); oval(g, 0, 0, 58, 52, R, { ink: 6 }); [-34, -8, 18, 42].forEach((y, i) => oval(g, -30, y, 32, 16, R.slice(1), { wid: 7, len: 18, ink: 5 })); }));
      const up = bone(keep, 170, 130, 100, R), lo = bone(keep, 160, 104, 78, R, (g, a, b) => F(g, `M96 ${-b - 8} L140 ${-b - 6} L140 ${b + 6} L96 ${b + 8} Z`, [90, -b - 10, 56, b * 2 + 20], hide, { ink: 5, wid: 7, len: 18 }));
      const move = arms(front, { at: [846, 440], hand: [752, 640], out: 50, lift: 150, rot: -.32, turn: .5 }, { at: [1318, 450], hand: [1372, 680], out: 46, lift: 200 }, limb(front, up, 170, lo, 160, club), limb(front, up, 170, lo, 160, fist(keep, R)));
      return { head, jaw, eye, over: [brow, -56, -146], glow: [-58, -70, 1.5], at: [1000, 330], size: .9, drop: 62, jawAt: [0, 30], mouth: [-40, 85], core: [1030, 610], body, update(t, h, ox, oy) { move(t, h, ox, oy); iris.position.set(-16 + Math.sin(t * .8) * 9, 7 + Math.sin(t * 1.3) * 5); } };
    },

    /* a single huge winged dragon with a long tail */
    drake(s, { keep, back, mid, front, wing }) {
      const R = s.body, B = s.belly, w = keep(wing(s)), wings = [-1, 1].map(k => add(back, S(w), k < 0 ? 1010 : 1190, 440));
      const tailPts = Array.from({ length: 16 }, () => new PIXI.Point()), tail = keep(paint(620, 160, 0, 80, g => { F(g, 'M0 -56 C200 -50 420 -24 520 -10 L520 10 C420 24 200 50 0 56 Z', [0, -60, 524, 120], R, { ang: .1 }); for (let x = 20; x < 480; x += 46) F(g, `M${x} ${-52 + x * .08} L${x + 22} ${-84 + x * .1} L${x + 38} ${-48 + x * .08} Z`, [x, -86, 40, 50], s.trim, { wid: 6, len: 12, ink: 4 }); F(g, 'M500 0 C520 -60 560 -60 616 0 C560 60 520 60 500 0 Z', [498, -60, 120, 120], s.trim, { ink: 6, wid: 9 }); }));
      const rope = add(back, new PIXI.Container()); rope.scale.set(1 / tail.res); rope.addChild(new PIXI.MeshRope({ texture: tail.tex, points: tailPts }));
      const body = add(mid, S(keep(paint(800, 700, 400, 390, g => {
        [[70, -200], [150, -160], [220, -100], [280, -20], [322, 66]].forEach(([x, y]) => horn(g, [[x - 24, y + 40], [x + 14, y - 10], [x + 60, y - 50]], 60, s.trim));
        F(g, 'M-200 310 C-250 170 -220 0 -140 -110 C-80 -196 50 -216 140 -140 C250 -60 330 60 344 200 L346 310 Z', [-240, -210, 590, 520], R, { ang: (u, v) => (u - .5) * 2.4 + 1.5, wid: 20, len: 50 });
        for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) { const x = 60 + c * 46 + (r % 2) * 23, y = -90 + r * 46; if (x < 130 + r * 32) lines(g, [`M${x - 20} ${y} Q${x} ${y + 34} ${x + 20} ${y}`], 5, .5); }
        for (let j = 7; j >= 0; j--) { const y = -130 + j * 54, x = -100 - Math.sin(j / 7 * 2.4) * 26, a = 66 + j * 9; F(g, `M${x - a} ${y} Q${x} ${y + 26} ${x + a} ${y} L${x + a} ${y + 48} Q${x} ${y + 78} ${x - a} ${y + 48} Z`, [x - a, y, a * 2, 78], B, { ang: 0, wid: 9, len: 30, ink: 4 }); }
        pit(g, -110, 30, 70); oval(g, 210, 190, 136, 140, R.slice(1), { wid: 18, len: 44, ink: 7 });
        const foot = (x, y, q) => { oval(g, x, y, 84 * q, 44 * q, R.slice(1), { ink: 6 }); [-56, -14, 28].forEach(d => horn(g, [[x + d * q, y + 4], [x + (d - 22) * q, y + 22 * q], [x + (d - 28) * q, y + 54 * q]], 34 * q, BONE)); };
        foot(150, 250, 1); F(g, 'M-20 20 C70 40 80 130 40 180 L20 260 L-90 260 L-84 170 C-110 110 -90 40 -20 20 Z', [-110, 16, 190, 250], R.slice(1), { ang: 1.3, ink: 7 }); foot(-50, 252, 1); }, 1.3))), 1090, 530);
      const neck = keep(paint(620, 240, 0, 120, g => { g.scale(1, -1); F(g, 'M0 -110 C200 -96 420 -74 620 -66 L620 66 C420 74 200 96 0 110 Z', [0, -112, 620, 224], R, { ang: 1.45, shade: (u, v) => .95 - v * .7 });
        for (let x = 6; x < 600; x += 38) { const q = 104 - x * .06; F(g, `M${x} ${q * .3} q22 ${q * .34} 0 ${q * .68} l34 -2 q20 ${-q * .33} 0 ${-q * .64} Z`, [x, 0, 58, 110], B, { wid: 7, len: 16, ink: 3.5, ang: 0 }); F(g, `M${x} ${-q + 10} L${x + 30} ${-q - 20} L${x + 36} ${-q + 12} Z`, [x, -q - 22, 40, 40], s.trim, { wid: 6, len: 12, ink: 3.5 }); } }));
      const head = keep(paint(700, 520, 340, 290, g => {
        horn(g, [[70, -20], [130, -20], [180, 10], [210, 60]], 46, s.trim); horn(g, [[70, 20], [120, 40], [150, 80], [160, 130]], 40, s.trim); horn(g, [[80, -60], [150, -80], [210, -70], [260, -30]], 50, s.trim);
        horn(g, [[-10, -90], [60, -170], [160, -210], [280, -196]], 70, BONE); teeth(g, [[-262, 20, 50, 13], [-228, 18, 32], [-196, 18, 44, 13], [-162, 20, 30], [-130, 24, 40], [-98, 30, 28]]);
        F(g, 'M96 30 C108 -64 44 -128 -40 -118 C-92 -110 -122 -82 -154 -68 C-190 -84 -216 -84 -236 -66 C-276 -56 -296 -28 -294 0 C-292 24 -276 32 -250 28 C-190 18 -120 26 -60 42 C-20 74 66 84 96 30 Z', [-300, -130, 404, 220], R, { ang: (u, v) => -.35 + u * .9, wid: 13, len: 36, ink: 7 });
        [[10, 0, 26], [48, 6, 22], [40, -36, 22], [0, -34, 16], [-200, -52, 14], [-168, -46, 11]].forEach(([x, y, q]) => oval(g, x, y, q, q * .75, R.slice(2), { wid: 6, len: 14, ink: 3.5 }));
        socket(g, -70, -48, 1.25); F(g, 'M-136 -66 C-100 -100 -40 -100 0 -54 C-40 -72 -84 -72 -136 -48 Z', [-140, -100, 144, 56], R.slice(3), { ink: 5, wid: 7, len: 22 }); [[-90, -86, -84, -130], [-50, -94, -30, -142]].forEach(([x, y, a, b]) => horn(g, [[x, y + 6], [(x + a) / 2, (y + b) / 2], [a, b]], 30, BONE));
        g.fillStyle = INK; g.beginPath(); g.ellipse(-260, -34, 14, 8, -.5, 0, 7); g.fill(); }));
      const jaw = keep(paint(400, 240, 290, 80, g => { [[-150, 40, -164, 84], [-104, 50, -108, 104], [-56, 58, -40, 112]].forEach(([x, y, a, b]) => horn(g, [[x, y], [(x + a) / 2, (y + b) / 2], [a, b]], 30, BONE)); teeth(g, [[-222, 8, -40, 12], [-186, 8, -26], [-150, 8, -34], [-112, 10, -24]]); F(g, 'M50 -26 C20 14 -80 6 -220 -2 C-258 0 -262 34 -230 46 C-140 70 -20 92 54 50 C80 28 74 -14 50 -26 Z', [-262, -30, 340, 118], R, { ang: .05, ink: 7 }); }));
      return { head, jaw, neck, eye: slit(-70, -48, 1.3), glow: [-70, -46, 1.1], at: [775, 300], back: [830, 260], droop: [800, 590], base: [1090, 420], bow: 40, size: .95, jawAt: [0, 34], mouth: [-230, 50], core: [980, 560], body, planted: 1,
        update(t) { wings.forEach((c, i) => { const k = i ? 1 : -1; c.rotation = k * (Math.sin(t * 1.25) * .13 - .02); c.scale.set(k * 1.12, 1.08 + Math.sin(t * 1.25 + .6) * .07); });
          tailPts.forEach((p, i) => { const u = i / 15, v = 1 - u, q = Math.sin(t * 1.6 - u * 3) * 46 * u; p.set((v * v * v * 1290 + 3 * v * v * u * 1480 + 3 * v * u * u * 1470 + u * u * u * 1330 + q) * tail.res, (v * v * v * 690 + 3 * v * v * u * 700 + 3 * v * u * u * 420 + u * u * u * 330 + q * .3) * tail.res); }); } };
    },

    /* eight long legs that step around, eight eyes and fangs */
    spider(s, { keep, back, mid, front }) {
      const R = s.body, web = add(back, new PIXI.Graphics()), O = [1230, 250];
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; web.moveTo(...O).lineTo(O[0] + Math.cos(a) * 900, O[1] + Math.sin(a) * 900); } for (let r = 90; r < 700; r += 82) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = a + .5236, m = a + .2618; web.moveTo(O[0] + Math.cos(a) * r, O[1] + Math.sin(a) * r).quadraticCurveTo(O[0] + Math.cos(m) * r * .84, O[1] + Math.sin(m) * r * .84, O[0] + Math.cos(b) * r, O[1] + Math.sin(b) * r); } web.stroke({ width: 3.5, color: 0xe8f4f4, alpha: .3 });
      const band = (g, a) => [40, 100, 160].forEach(x => F(g, `M${x} ${-a} L${x + 22} ${-a} L${x + 22} ${a} L${x} ${a} Z`, [x, -a, 22, a * 2], s.trim.slice(2), { wid: 6, len: 14, ink: 3, ang: 1.5 })), hair = (g, a) => { for (let x = 6; x < 230; x += 16) lines(g, [`M${x} ${-a + 4} L${x + 8} ${-a - 14}`, `M${x} ${a - 4} L${x + 8} ${a + 14}`], 4, .9); };
      const up = bone(keep, 230, 58, 44, R, (g, a) => { hair(g, a * .85); band(g, a * .8); }), lo = bone(keep, 270, 42, 12, R, (g, a) => hair(g, a * .6)), hind = add(mid, new PIXI.Container());
      const body = add(mid, S(keep(paint(660, 560, 330, 280, g => {
        F(g, shag(0, 0, 262, 208, 74, .07), [-300, -240, 600, 490], R, { ang: round, wid: 18, len: 46, ink: 7 }); const c = s.trim.slice(2);
        [[-30, -132, 40], [70, -116, 34], [140, -60, 28]].forEach(([x, y, q]) => oval(g, x, y, q, q * .6, c, { wid: 7, len: 18, ink: 5 })); F(g, 'M-70 -70 L110 -70 L42 20 L130 130 L-90 130 L-2 20 Z', [-94, -74, 230, 208], c, { ink: 6, wid: 12 }); [[190, 30, 22], [186, 86, 16], [-160, -70, 24], [-190, 0, 18]].forEach(([x, y, q]) => oval(g, x, y, q, q, c, { wid: 6, len: 14, ink: 4 })); pit(g, 20, 24, 76); }, 1.3))), 1210, 340);
      const fore = add(mid, new PIXI.Container());
      const legs = [[0, 1080, 640, 700, -30], [1, 1040, 740, 720, -10], [0, 1120, 1130, 740, 20], [0, 1150, 1400, 720, 60], [1, 980, 600, 660, -60], [1, 1010, 830, 740, -10], [0, 1100, 1250, 745, 40], [0, 1130, 1465, 660, 70]].map(([f, hx, fx, fy, k], i) => ({ f: limb(f ? fore : hind, up, 230, lo, 270), hx, fx, fy, k, i }));
      const head = keep(paint(480, 420, 270, 220, g => { F(g, shag(0, 0, 176, 140, 56, .09), [-210, -170, 420, 340], R, { ang: round, wid: 14, len: 34, ink: 7 }); lines(g, ['M60 -120 C20 -60 30 40 70 120', 'M110 -80 L50 -40', 'M126 10 L46 10', 'M108 84 L52 50'], 6);
        [[-128, -26, 40], [-48, -34, 46], [-150, -80, 20], [-104, -94, 23], [-52, -104, 23], [2, -92, 20], [20, -50, 16], [-168, 14, 17]].forEach(([x, y, q]) => oval(g, x, y, q, q, ['#0a0812', '#171022', '#2b1838'], { ink: 5, wid: 6, len: 12 })); }));
      const jaw = keep(paint(320, 280, 170, 70, g => [[-108, 0], [-24, 10]].forEach(([x, y]) => { horn(g, [[x, y + 66], [x - 14, y + 112], [x - 4, y + 150], [x + 24, y + 176]], 44, BONE); F(g, `M${x - 42} ${y - 30} C${x - 54} ${y + 40} ${x - 40} ${y + 84} ${x} ${y + 86} C${x + 40} ${y + 80} ${x + 50} ${y + 30} ${x + 38} ${y - 30} Z`, [x - 54, y - 34, 106, 124], s.trim, { wid: 9, len: 22, ink: 6 }); })));
      return { head, jaw, eye: eyes([[-128, -26, 30], [-48, -34, 35], [-150, -80, 13], [-104, -94, 15], [-52, -104, 15], [2, -92, 13], [20, -50, 10], [-168, 14, 11]]), glow: [-90, -40, 1.8], at: [905, 400], droop: [890, 520], size: .95, jawAt: [0, 66], swing: .5, mouth: [-90, 120], core: [1230, 364], body, follow: 1, reach: [60, -20],
        update(t, h, ox, oy) { legs.forEach(q => { const step = Math.max(0, Math.sin(t * 1.9 + q.i * 2.4)) ** 3, fx = q.fx + ox * .8 + step * 16, fy = q.fy + oy * .2 - step * 42 - (q.i === 4 ? h.charge * 190 : 0), hx = q.hx + ox, hy = 440 + oy; q.f(hx, hy, (hx + fx) / 2 + q.k, Math.min(hy, fy) - 190 + Math.abs(fx - hx) * .16 + Math.sin(t * 1.5 + q.i) * 7 + h.ko * 70, fx, fy); }); } };
    },

    /* a coiled snake with a wide hood and a rattle */
    cobra(s, { keep, back, mid, front }) {
      const R = s.body, B = s.belly, T = s.trim.slice(2);
      const rattle = add(back, S(keep(paint(200, 380, 100, 340, g => { F(g, 'M-52 30 C-60 -60 -30 -110 -22 -150 L22 -150 C34 -110 60 -60 52 30 Z', [-60, -150, 120, 184], R, { ang: 0, ink: 6 }); [0, 1, 2, 3, 4].forEach(i => oval(g, 0, -160 - i * 32, 40 - i * 5, 22, BONE, { ink: 5, wid: 7, len: 16 })); }))), 1370, 560);
      const body = add(mid, S(keep(paint(800, 520, 400, 230, g => [[10, -70, 210, 92], [-6, 40, 290, 104], [0, 160, 350, 116]].forEach(([x, y, a, b], n) => {
        F(g, `M${x - a} ${y} C${x - a} ${y - b * 1.2} ${x + a} ${y - b * 1.2} ${x + a} ${y} C${x + a} ${y + b * 1.25} ${x - a} ${y + b * 1.25} ${x - a} ${y} Z`, [x - a, y - b, a * 2, b * 2], R, { ang: (u, v) => 1.5 - (u - .5) * 1.4, wid: 14, len: 32, ink: 7, shade: (u, v) => 1.2 - v * 1.2 });
        g.save(); const clip = new Path2D(); clip.ellipse(x, y, a - 4, b - 6, 0, 0, 7); g.clip(clip); for (let i = -4; i <= 4; i++) { const c = x + i * a * .26 + n * 12, e = y + 8 + (1 - (i / 4) ** 2) * b * .22; F(g, `M${c - 34} ${e} L${c} ${e - 38} L${c + 34} ${e} L${c} ${e + 38} Z`, [c - 34, e - 38, 68, 76], T, { ink: 5, wid: 8, len: 18 }); } g.restore();
        if (n === 1) pit(g, 50, 44, 74); }), 1.3))), 1080, 540);
      const neck = keep(paint(620, 220, 0, 110, g => { g.scale(1, -1); F(g, 'M0 -100 C200 -88 420 -70 620 -62 L620 62 C420 70 200 88 0 100 Z', [0, -104, 620, 208], R, { ang: 1.45, shade: (u, v) => .95 - v * .7 }); for (let x = 6; x < 600; x += 36) { const q = 94 - x * .05; F(g, `M${x} ${q * .1} q24 ${q * .4} 0 ${q * .86} l32 -2 q22 ${-q * .42} 0 ${-q * .82} Z`, [x, 0, 58, 100], B, { wid: 7, len: 16, ink: 3.5, ang: 0 }); } }));
      const hood = keep(paint(560, 620, 270, 180, g => { F(g, 'M20 -130 C150 -150 262 -30 246 120 C236 240 150 330 70 410 C0 340 -120 270 -150 150 C-176 30 -110 -110 20 -130 Z', [-180, -140, 440, 560], R, { ang: (u, v) => (u - .5) * -1.6 + 1.5, wid: 16, len: 40, ink: 7 });
        F(g, 'M20 -90 C90 -90 124 20 112 140 C106 250 90 320 68 384 C40 320 -20 240 -30 140 C-36 20 -40 -80 20 -90 Z', [-40, -92, 170, 480], B, { ang: 0, wid: 10, len: 30, ink: 5 }); for (let y = -40; y < 340; y += 36) lines(g, [`M${-30 + Math.max(0, y - 150) * .4} ${y} Q50 ${y + 22} ${112 - Math.max(0, y - 150) * .16} ${y}`], 5, .6);
        [[-90, 110], [178, 110]].forEach(([x, y]) => { oval(g, x, y, 40, 54, T, { ink: 6, wid: 9 }); oval(g, x, y, 19, 28, DARK, { ink: 4, wid: 6, len: 14 }); }); }));
      const head = keep(paint(480, 360, 300, 200, g => { teeth(g, [[-186, 18, 92, 15], [-136, 20, 78, 14]]);
        F(g, 'M112 20 C126 -60 60 -120 -20 -118 C-100 -114 -190 -76 -228 -30 C-250 0 -238 26 -206 28 C-140 26 -80 30 -20 46 C40 62 100 60 112 20 Z', [-246, -124, 364, 184], R, { ang: (u, v) => -.4 + u, wid: 13, len: 34, ink: 7 }); F(g, 'M-20 -112 C30 -110 70 -80 84 -44 C40 -70 0 -76 -60 -70 C-100 -66 -130 -56 -150 -46 C-120 -84 -70 -110 -20 -112 Z', [-152, -114, 240, 72], T, { ink: 5, wid: 8, len: 22 });
        socket(g, -76, -30, 1.25); [[30, 0, 18], [62, -8, 16], [44, 28, 14], [6, 18, 13]].forEach(([x, y, q]) => oval(g, x, y, q, q * .75, R.slice(2), { wid: 6, len: 12, ink: 3 })); g.fillStyle = INK; g.beginPath(); g.ellipse(-206, -22, 10, 6, -.5, 0, 7); g.fill(); }));
      const jaw = keep(paint(420, 220, 330, 70, g => { F(g, 'M-90 -6 C-150 -34 -210 -10 -262 10 L-306 -8 L-284 18 L-310 34 L-258 26 C-200 14 -150 0 -90 20 Z', [-312, -36, 226, 74], ['#8f1b3a', '#d63a5a', '#ff7a8a'], { ink: 5, wid: 6, len: 16 }); F(g, 'M44 -30 C10 10 -80 8 -186 2 C-214 6 -212 34 -186 42 C-110 62 0 72 50 38 C70 20 66 -16 44 -30 Z', [-212, -32, 274, 98], B, { ang: .05, ink: 6 }); }));
      return { head, jaw, neck, hood, eye: slit(-76, -30, 1.3), glow: [-76, -28, 1.1], at: [820, 270], back: [870, 270], droop: [800, 560], base: [1090, 500], bow: -20, arc: [190, 260], size: .95, jawAt: [0, 34], mouth: [-180, 60], core: [1130, 584], body, planted: 1, update(t, h) { rattle.rotation = .25 + Math.sin(t * 1.4) * .1 + Math.sin(t * 46) * (.03 + h.charge * .12); } };
    },

    /* riveted steel, a scanning visor, a claw and a hammer hand */
    robot(s, { keep, back, mid, front }) {
      const R = s.body, C = s.trim, P = (g, d, box, r = R, o) => F(g, d, box, r, { ang: .7, wid: 16, len: 46, ink: 7, ...o }), nuts = (g, l, q = 9) => l.forEach(([x, y]) => oval(g, x, y, q, q, R.slice(3), { ink: 4, wid: 5, len: 8 })), hex = s.parts[0].css;
      const stacks = add(back, S(keep(paint(560, 320, 280, 300, g => [[-190, 1], [-120, .8], [150, .8], [220, 1]].forEach(([x, k]) => { P(g, `M${x - 26} 0 L${x - 26} ${-210 * k} L${x + 26} ${-210 * k} L${x + 26} 0 Z`, [x - 26, -210 * k, 52, 210 * k], R, { ang: 1.5 }); P(g, `M${x - 36} ${-210 * k} L${x + 36} ${-210 * k} L${x + 36} ${-244 * k} L${x - 36} ${-244 * k} Z`, [x - 36, -244 * k, 72, 40], C); })))), 1080, 400);
      const smoke = [890, 1300].map((x, i) => Array.from({ length: 4 }, (_, j) => { const q = add(back, S(Art.T.glow), x, 150); q.art.tint = 0x9fb0bd; q.k = j / 4 + i * .12; q.x0 = x; return q; })).flat();
      const body = add(mid, S(keep(paint(760, 660, 380, 350, g => { P(g, 'M-250 -150 L-170 -196 L190 -196 L270 -140 L250 110 L160 190 L-150 190 L-236 110 Z', [-250, -200, 520, 392]); P(g, 'M-150 176 L160 176 L190 310 L-180 310 Z', [-180, 176, 370, 136], R, { ang: 0 }); lines(g, ['M-168 214 L176 214', 'M-172 250 L182 250', 'M-176 286 L188 286'], 9, .7);
        P(g, 'M90 -160 L220 -160 L226 -40 L90 -30 Z', [90, -160, 140, 130], C); lines(g, ['M112 -130 L202 -132', 'M112 -104 L204 -107', 'M112 -78 L206 -82', 'M112 -54 L206 -58'], 9, .8); P(g, 'M100 10 L222 0 L214 96 L140 150 L100 150 Z', [100, 0, 124, 152], R.slice(1));
        [[126, 48, '#ff5a4a'], [162, 44, '#ffe14a'], [196, 40, '#7ef06a']].forEach(([x, y, c]) => { oval(g, x, y, 14, 14, [c, c, '#ffffff'], { ink: 4, wid: 5, len: 8 }); }); g.save(); g.clip(new Path2D('M-210 120 L80 120 L80 168 L-150 168 Z')); g.fillStyle = '#ffc83d'; g.fillRect(-220, 110, 310, 70); g.strokeStyle = INK; g.lineWidth = 16; for (let x = -240; x < 120; x += 42) { g.beginPath(); g.moveTo(x, 180); g.lineTo(x + 50, 110); g.stroke(); } g.restore();
        oval(g, -60, -10, 116, 116, C, { ink: 7 }); pit(g, -60, -10, 84); nuts(g, Array.from({ length: 8 }, (_, i) => [-60 + Math.cos(i * .785 + .4) * 100, -10 + Math.sin(i * .785 + .4) * 100])); nuts(g, [[-220, -130], [-150, -174], [170, -176], [244, -126], [228, 100], [-212, 100]]); }, 1.3))), 1080, 520);
      const head = keep(paint(520, 480, 280, 310, g => { P(g, 'M-20 -170 L-12 -250 L4 -250 L8 -170 Z', [-20, -250, 30, 84]); oval(g, -4, -264, 24, 24, [hex, hex, '#ffffff'], { ink: 6, wid: 7, len: 12 }); [[138, 1], [-206, .8]].forEach(([x, k]) => { P(g, `M${x - 20} -110 L${x + 34 * k} -100 L${x + 34 * k} 0 L${x - 20} 12 Z`, [x - 20, -110, 60, 124], C); });
        P(g, 'M-196 -120 L-140 -176 L100 -180 L146 -124 L140 40 L-180 40 Z', [-196, -180, 342, 222]); P(g, 'M-206 -120 L-150 -136 L60 -136 L84 -96 L66 -26 L-150 -24 L-206 -50 Z', [-206, -136, 290, 112], ['#0a0f18', '#141d2b', '#1f2d40'], { ink: 8 }); P(g, 'M-214 -124 L-140 -190 L104 -194 L112 -150 L-130 -140 Z', [-214, -194, 326, 74], C); nuts(g, [[112, -96], [114, -50], [112, 6], [60, 8], [-150, 8], [-100, 10]]); lines(g, ['M-60 -6 L-60 38', 'M10 -6 L10 38'], 6, .6); }));
      const jaw = keep(paint(400, 240, 220, 50, g => { P(g, 'M-182 -30 L126 -30 L112 78 L60 112 L-128 112 L-174 74 Z', [-182, -30, 308, 142]); P(g, 'M-156 -30 L98 -30 L92 50 L-150 50 Z', [-156, -30, 254, 80], ['#2a0d10', '#6e1f18', '#c8482a'], { ink: 6 }); for (let x = -140; x < 90; x += 38) P(g, `M${x} 52 L${x + 4} 14 L${x + 28} 14 L${x + 32} 52 Z`, [x, 14, 32, 40], R.slice(3), { ink: 5, wid: 6, len: 14 }); nuts(g, [[-140, 82], [84, 80], [-30, 88]]); }));
      const ring = (g, a) => [30, 62, 94, 126].forEach(x => P(g, `M${x} ${-a * 1.05} L${x + 14} ${-a * 1.05} L${x + 14} ${a * 1.05} L${x} ${a * 1.05} Z`, [x, -a * 1.05, 14, a * 2.1], R.slice(2), { ink: 4, wid: 6, len: 14 })), up = bone(keep, 170, 84, 74, ['#141d2b', '#26364a', '#3d5068'], ring), lo = bone(keep, 160, 96, 116, C, g => nuts(g, [[20, 0], [130, -28], [130, 28]], 10));
      const claw = keep(paint(280, 280, 140, 110, g => { [[-1], [1]].forEach(([k]) => { P(g, `M${k * 10} 10 C${k * 80} 0 ${k * 116} 50 ${k * 92} 130 L${k * 38} 156 L${k * 54} 96 C${k * 60} 70 ${k * 40} 56 ${k * 4} 60 Z`, [-120, 0, 240, 160], R.slice(1), { ink: 7 }); }); oval(g, 0, 14, 52, 48, C, { ink: 7 }); nuts(g, [[0, 14]], 18); }));
      const maul = keep(paint(300, 260, 150, 80, g => { P(g, 'M-110 0 L-96 -30 L96 -30 L110 0 L110 110 L96 140 L-96 140 L-110 110 Z', [-110, -30, 220, 170]); P(g, 'M-110 40 L110 40 L110 74 L-110 74 Z', [-110, 40, 220, 34], ['#c97a12', '#ffc83d', '#fff0a8'], { ink: 6 }); nuts(g, [[-82, 6], [82, 6], [-82, 108], [82, 108]], 11); }));
      const move = arms(front, { at: [838, 420], hand: [734, 610], out: 54, lift: 170, rot: .3 }, { at: [1334, 430], hand: [1384, 640], out: 34, lift: 200 }, limb(front, up, 170, lo, 160, claw), limb(front, up, 170, lo, 160, maul));
      const pad = keep(paint(260, 220, 130, 120, g => { P(g, 'M-104 40 C-110 -60 -40 -96 0 -96 C50 -96 112 -60 106 40 Z', [-108, -98, 216, 140], C); nuts(g, [[-74, 16], [0, 16], [74, 16]], 11); })), pads = [842, 1328].map(x => add(front, S(pad), x, 420));
      const eye = eyes([[0, 0, 28]], 1.9); eye.position.set(-80, -80);
      return { head, jaw, eye, glow: [-80, -80, 1.4], at: [1000, 300], size: .88, drop: 56, jawAt: [0, 40], mouth: [-40, 70], core: [1020, 510], body,
        update(t, h, ox, oy) { move(t, h, ox, oy); eye.x = -70 + Math.sin(t * 1.6) * 58; stacks.position.set(1080 + ox, 400 + oy); pads.forEach((p, i) => p.position.set((i ? 1328 : 842) + ox, 420 + oy)); smoke.forEach(q => { const u = (t * .3 + q.k) % 1; q.position.set(q.x0 + ox + Math.sin(u * 5 + q.k * 9) * 20 + u * 30, 160 + oy - u * 190); q.scale.set(.6 + u * 1.6); q.alpha = Math.sin(u * Math.PI) * .45; }); } };
    },

    /* a mountain of fur with curled horns and huge clawed arms */
    yeti(s, { keep, back, mid, front }) {
      const R = s.body, skin = s.trim, tuft = (g, pts, r = R) => pts.forEach(([x, y, a, b, n = 34]) => F(g, shag(x, y, a, b, n, .13), [x - a * 1.2, y - b * 1.2, a * 2.4, b * 2.7], r, { ang: 1.4, wid: 14, len: 44, ink: 6 }));
      const body = add(mid, S(keep(paint(840, 700, 420, 380, g => { tuft(g, [[10, 90, 300, 260, 70]]); tuft(g, [[-210, -80, 130, 110], [220, -80, 136, 114]]); oval(g, -40, 90, 160, 150, skin.slice(1), { ink: 5, wid: 16, len: 40 }); lines(g, ['M-180 40 C-140 90 -80 84 -44 50 C0 88 70 88 104 36', 'M-120 190 C-80 206 0 206 40 186'], 8); tuft(g, [[-30, -60, 190, 74, 40]]);
        for (let i = 0; i < 40; i++) { const x = rr(-250, 270), y = rr(-60, 280); if (Math.hypot((x + 40) / 170, (y - 90) / 160) > 1.1) lines(g, [`M${x - 16} ${y} L${x} ${y + 26} L${x + 16} ${y}`], 5, .4); } pit(g, -40, 100, 72); }, 1.3))), 1080, 520);
      const head = keep(paint(680, 560, 360, 320, g => {
        [[1, 90], [-1, -140]].forEach(([k, x]) => { const p = [[x, -110], [x + k * 74, -130], [x + k * 120, -180], [x + k * 104, -236], [x + k * 50, -240]]; horn(g, p, 92, BONE); }); tuft(g, [[-24, -30, 186, 164, 48]]);
        F(g, 'M-160 -30 C-170 -110 -110 -126 -44 -98 C20 -126 96 -106 92 -26 C96 30 60 62 -40 66 C-130 62 -154 20 -160 -30 Z', [-166, -122, 262, 190], skin, { ink: 6, wid: 12 }); tuft(g, [[-40, -146, 60, 40, 18]]);
        [[-98, -36], [14, -36]].forEach(([x, y]) => oval(g, x, y, 36, 30, DARK, { ink: 5, wid: 7, len: 14 })); F(g, 'M-156 -80 L-60 -48 L-40 -52 L-20 -48 L88 -80 L92 -46 L10 -26 L-40 -30 L-94 -26 L-160 -46 Z', [-160, -82, 254, 58], R.slice(1), { ink: 6, wid: 8, len: 22 }); oval(g, -42, 12, 34, 22, skin.slice(0, 3), { ink: 5, wid: 7, len: 14 }); teeth(g, [[-120, 46, 56, 16], [-76, 60, 24], [-40, 62, 22], [-4, 60, 24], [44, 46, 56, 16]]); }));
      const jaw = keep(paint(440, 300, 230, 70, g => { tuft(g, [[-36, 40, 150, 96, 36]]); F(g, 'M-134 -40 C-140 44 -90 68 -38 68 C22 68 68 44 64 -40 Z', [-140, -44, 206, 114], DARK, { ink: 6 }); F(g, 'M-90 40 C-70 12 -8 12 12 40 C0 64 -76 64 -90 40 Z', [-92, 14, 106, 50], ['#8f1b3a', '#d63a5a', '#ff7a8a'], { ink: 4, wid: 7, len: 16 }); teeth(g, [[-104, 50, -34], [-70, 62, -26], [-6, 62, -26], [30, 50, -34]]); }));
      const furry = (g, a) => { for (let x = 0; x < 160; x += 26) lines(g, [`M${x} ${a * .5} L${x + 18} ${a * .95} L${x + 26} ${a * .5}`, `M${x} ${-a * .3} L${x + 18} ${a * .1} L${x + 26} ${-a * .3}`], 5, .5); }, up = bone(keep, 180, 150, 130, R, furry), lo = bone(keep, 170, 140, 120, R, furry), paw = fist(keep, skin.slice(1), true);
      const move = arms(front, { at: [840, 460], hand: [716, 662], out: 60, lift: 230 }, { at: [1330, 460], hand: [1400, 672], out: 40, lift: 230 }, limb(front, up, 180, lo, 170, paw), limb(front, up, 180, lo, 170, paw));
      return { head, jaw, eye: eyes([[-98, -30, 19], [14, -30, 19]], 1.2), glow: [-42, -34, 1.7], at: [1010, 330], size: .92, drop: 60, jawAt: [0, 34], mouth: [-38, 80], core: [1040, 620], body, update: move };
    },
  };

  // Builds the scene and the three stages. ctx has keep, wing, gemArt and spec s.
  function build(s, ctx) {
    const root = new PIXI.Container(), [back, mid, front, top] = [0, 1, 2, 3].map(() => add(root, new PIXI.Container()));
    const m = MAKE[s.type](s, { ...ctx, back, mid, front }), c = add(top, new PIXI.Container()), body = m.body, bx = body.x, by = body.y, tints = [];
    const glow = add(mid, S(Art.T.glow), ...m.core), core = add(mid, S(ctx.gemArt), ...m.core); glow.tint = s.coreColor; glow.blendMode = 'add'; glow.scale.set(3);
    const pts = Array.from({ length: 18 }, () => new PIXI.Point()); let res = 1; if (m.neck) { res = m.neck.res; const b = add(back, new PIXI.Container()), rope = new PIXI.MeshRope({ texture: m.neck.tex, points: pts }); b.scale.set(1 / res); b.addChild(rope); tints.push(rope); }
    const box = add(c, new PIXI.Container()); if (m.hood) tints.push(add(box, S(m.hood)).art); const jaw = add(box, S(m.jaw), ...m.jawAt), upper = add(box, S(m.head)); tints.push(jaw.art, upper.art);
    const eyeG = add(box, S(Art.T.glow), m.glow[0], m.glow[1]), eye = add(box, m.eye, m.eye.x, m.eye.y); eyeG.blendMode = 'add'; eyeG.scale.set(m.glow[2]); if (m.over) tints.push(add(box, S(m.over[0]), m.over[1], m.over[2]).art);
    const maw = add(box, S(Art.T.glow), ...m.mouth); maw.blendMode = 'add'; maw.alpha = 0;
    const at = m.at, bk = m.back || [at[0] + 26, at[1] + 6], rig = { H: s.parts[0], i: 0, c, box, jaw, eye, eyeG, maw, pts, res, chain: [], tints, back: bk, front: at, base: m.base || at, bow: m.bow || 0, arc: m.arc, droop: m.droop || [at[0] - 24, at[1] + 84], size: m.size, mouth: m.mouth, drop: m.drop || 0, swing: m.swing || 1, jy: m.jawAt[1], reach: m.reach || (m.planted ? [130, -20] : [110, -10]), x: bk[0], y: bk[1], kx: 0, ky: 0, kvx: 0, kvy: 0, active: 0, ko: 0, open: .1, charge: 0, frost: 0, lk: 0, lx: 0, ly: 0, last: null };
    // Each stage keeps its own power and health; everything else is the one shared head.
    const heads = s.parts.map((H, i) => { const h = { H, i, hp: HP, max: HP, known: false }; Object.keys(rig).forEach(k => { if (!(k in h)) Object.defineProperty(h, k, { get: () => rig[k], set: v => { rig[k] = v; } }); }); return h; });
    const stage = i => { const H = rig.H = s.parts[i]; eyeG.tint = maw.tint = H.color; m.eye.lit.tint = H.kind === 2 ? H.color : H.hot; }; stage(0);
    return { root, heads, rigs: [rig], stage, core, solo: true, update(t, finale) {
      const br = Math.sin(t * 1.5), ox = m.planted ? 0 : (rig.x - at[0]), oy = m.planted ? 0 : (rig.y - at[1]) * mix(m.follow || .35, 1, rig.lk); // the body leans along with its head
      body.position.set(bx + ox, by + oy); body.scale.set(1 + br * .008, 1 + br * .014); m.update(t, rig, ox, oy); const p = Math.sin(t * (3 + finale * 5)); glow.position.set(m.core[0] + ox, m.core[1] + oy); core.position.copyFrom(glow.position); glow.alpha = .3 + finale * .5 + p * .15; core.scale.set(.76 * (1 + finale * .25 + p * .03)); } };
  }
  return { build, types: Object.keys(MAKE) };
})();
