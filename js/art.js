// Everything is painted at load time with layered bristle strokes on 2D canvases, then handed to PixiJS as textures.
const Art = (() => {
  const R = 1.6;                       // paint resolution
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + r() * (b - a);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  function paint(w, h, ox, oy, fn, res = R) {
    const c = document.createElement('canvas'); c.width = w * res; c.height = h * res;
    const g = c.getContext('2d'); g.scale(res, res); g.translate(ox, oy); g.lineCap = g.lineJoin = 'round'; fn(g);
    return { canvas: c, tex: PIXI.Texture.from(c), ax: ox / w, ay: oy / h, res };
  }
  function sprite(p) { const s = new PIXI.Sprite(p.tex); s.anchor.set(p.ax, p.ay); const c = new PIXI.Container(); s.scale.set(1 / p.res); c.addChild(s); c.art = s; return c; }

  function stroke(g, x, y, ang, len, wid, col, alpha) {
    const n = Math.max(3, wid / 2.4 | 0), ca = Math.cos(ang), sa = Math.sin(ang), bend = rr(-.18, .18) * len;
    g.strokeStyle = col;
    for (let i = 0; i < n; i++) {
      const o = (i / (n - 1) - .5) * wid, s = -len / 2 + rr(0, len * .22), e = len / 2 - rr(0, len * .3);
      g.globalAlpha = alpha * rr(.35, 1); g.lineWidth = rr(1, 3.4);
      g.beginPath(); g.moveTo(x + ca * s - sa * o, y + sa * s + ca * o);
      g.quadraticCurveTo(x - sa * (o + bend), y + ca * (o + bend), x + ca * e - sa * o, y + sa * e + ca * o); g.stroke();
    }
    g.globalAlpha = 1;
  }
  // Fill a shape with strokes. shade(x,y) picks 0 (dark) to 1 (light) from the ramp.
  function fill(g, path, [x, y, w, h], ramp, o = {}) {
    const { ang = .4, wid = 12, len = 34, shade = (u, v) => 1 - v, ink = 5, dens = 1 } = o;
    g.save(); g.clip(path); g.fillStyle = ramp[ramp.length >> 1]; g.fillRect(x, y, w, h);
    const n = w * h / (wid * len) * 3.4 * dens;
    for (let i = 0; i < n; i++) {
      const u = r(), v = r(), k = clamp(shade(u, v) + rr(-.16, .16), 0, .999);
      stroke(g, x + u * w, y + v * h, (typeof ang === 'function' ? ang(u, v) : ang) + rr(-.25, .25), len * rr(.6, 1.3), wid * rr(.6, 1.2), ramp[k * ramp.length | 0], .8);
    }
    g.restore();
    if (ink) { g.strokeStyle = '#101a26'; g.lineWidth = ink; g.stroke(path); g.globalAlpha = .5; g.lineWidth = ink * .5; g.save(); g.translate(1.6, 1.2); g.stroke(path); g.restore(); g.globalAlpha = 1; }
  }
  // Tapered tube along points, for horns, claws and fingers.
  function taper(pts, w0, w1) {
    const L = [], Q = [];
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (w0 + (w1 - w0) * i / (pts.length - 1)) / 2;
      const nx = -(b[1] - a[1]) / d * w, ny = (b[0] - a[0]) / d * w; L.push([p[0] + nx, p[1] + ny]); Q.unshift([p[0] - nx, p[1] - ny]); });
    const P = new Path2D(); [...L, ...Q].forEach((p, i) => i ? P.lineTo(...p) : P.moveTo(...p)); P.closePath(); return P;
  }
  const spiral = (cx, cy, r0, r1, a0, a1) => Array.from({ length: 26 }, (_, i) => { const t = i / 25, a = a0 + (a1 - a0) * t, q = r0 + (r1 - r0) * t; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });

  const HEADS = [
    { name: 'ember', css: '#ff7a2e', color: 0xff8a3a, hot: 0xffe08a, ramp: ['#2c1420', '#54202a', '#8a2f2c', '#bf4a2c', '#e8793a', '#ffb765'], horn: ['#33262a', '#6b4a42', '#b98a63', '#f0cf98'] },
    { name: 'tide',  css: '#35c9d6', color: 0x46d8e8, hot: 0xd8fbff, ramp: ['#0c2438', '#0f3f57', '#14677a', '#1f949c', '#4cc4bd', '#a5ecd6'], horn: ['#123a5c', '#1d6c94', '#48b4cf', '#b8f1ee'] },
    { name: 'volt',  css: '#ffd93b', color: 0xffe14a, hot: 0xffffff, ramp: ['#1c1838', '#352a5e', '#54408a', '#7a5cb0', '#a888d6', '#dcc4f5'], horn: ['#7a4c12', '#c98a1c', '#ffcf3a', '#fff3a8'] },
  ];

  const stone = ['#131d2b', '#1f2d40', '#31435a', '#4b5f76', '#72869a', '#a9b9bf'];

  function build() {
    seed = 7; const T = {};
    // Sky: strokes swirl around the eye of the storm
    T.sky = paint(1600, 900, 0, 0, g => {
      const ramp = ['#0d2431', '#12374a', '#185163', '#2a7079', '#5b9688', '#c08d6c', '#f0895c', '#ffb36b', '#ffd894'];
      g.fillStyle = ramp[2]; g.fillRect(0, 0, 1600, 900);
      for (let i = 0; i < 4600; i++) {
        const x = rr(-40, 1640), y = rr(-40, 940), dx = x - 1000, dy = (y - 250) * 1.7, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
        const band = Math.sin(d / 46 + a * 3) * .07, k = clamp((y / 900) ** 1.6 * 1.05 + (1 - x / 1600) * .16 + band + rr(-.06, .06) + (d < 150 ? .3 * (1 - d / 150) : 0), 0, .999);
        stroke(g, x, y, Math.atan2(dx, -dy * .6) + Math.PI, rr(50, 130), rr(12, 30), ramp[k * ramp.length | 0], .7);
      }
    }, 1);
    T.clouds = [0, 1, 2].map(i => paint(760, 300, 380, 170, g => {
      const P = new Path2D(); for (let j = 0; j < 15; j++) { const t = j / 14, x = (t - .5) * 620, q = 44 + Math.sin(t * Math.PI) * 66 * rr(.7, 1.1), y = 50 - Math.sin(t * Math.PI) * rr(10, 70); P.moveTo(x + q, y); P.arc(x, y, q, 0, 7); }
      fill(g, P, [-380, -170, 760, 300], ['#1a3444', '#26505e', '#3b737a', '#6c9a8d', '#d89a74', '#ffc78a'], { ink: 0, ang: (u, v) => -.7 + u * 1.4, wid: 20, len: 60, shade: (u, v) => 1 - v * 1.35 });
    }, 1));
    T.spire = paint(260, 520, 130, 500, g => fill(g, new Path2D('M-110 20 L-70 -170 L-84 -240 L-30 -330 L-22 -470 L14 -380 L40 -300 L36 -220 L78 -150 L112 20 Z'), [-120, -480, 240, 500], ['#17394a', '#225361', '#397179', '#7f9a86', '#e39a70'], { ink: 0, ang: 1.4, wid: 14, len: 60, shade: (u, v) => 1.05 - u * 1.1 }), 1);
    T.ledge = paint(1500, 520, 1200, 60, g => {
      fill(g, new Path2D('M-1200 0 L-700 -8 L-300 6 L60 -6 L170 2 L236 26 L196 84 L214 150 L140 250 L60 460 L-1200 460 Z'), [-1200, -20, 1440, 480], stone, { ang: (u, v) => v < .1 ? 0 : 1.2, wid: 18, len: 50, shade: (u, v) => v < .09 ? .95 : .55 - v * .7 });
      for (let i = 0; i < 130; i++) { const x = rr(-1190, 210); stroke(g, x, rr(-8, 6), -1.4 + rr(-.4, .4), rr(14, 30), 8, ['#3d6b4e', '#6f9a55', '#c4b765'][r() * 3 | 0], .9); }
    }, 1);
    // Hero
    const coat = ['#8f2e24', '#c94a2a', '#f0702f', '#ff9f4a'], cream = ['#a98a68', '#dcc196', '#fff0cf'];
    T.hero = paint(150, 130, 75, 110, g => {
      [[-19, '#0'], [17, '#1']].forEach(([x]) => fill(g, new Path2D(`M${x - 13} -34 L${x + 11} -34 L${x + 12} -10 Q${x + 26} -8 ${x + 24} 2 L${x - 14} 2 Z`), [x - 16, -36, 44, 40], ['#2a2233', '#453a52', '#6d5b78'], { wid: 6, len: 14, ink: 4 }));
      fill(g, new Path2D('M-22 -90 Q0 -98 22 -90 L38 -28 Q2 -16 -38 -28 Z'), [-40, -98, 80, 82], coat, { ang: 1.4, wid: 8, len: 22, ink: 4 });
      fill(g, new Path2D('M-31 -56 Q0 -46 30 -56 L33 -45 Q0 -34 -34 -45 Z'), [-36, -58, 72, 26], cream, { ang: 0, wid: 5, len: 14, ink: 3 });
    }, 2);
    T.face = paint(130, 150, 62, 98, g => {
      const P = new Path2D(); P.ellipse(4, 0, 34, 32, 0, 0, 7); fill(g, P, [-32, -34, 72, 68], ['#c98458', '#eeb184', '#ffd3a8'], { wid: 9, len: 20, ink: 4 });
      g.fillStyle = '#14202b'; [[14, 4], [31, 4]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 4, 6.5, 0, 0, 7); g.fill(); });
      g.strokeStyle = '#14202b'; g.lineWidth = 3; g.beginPath(); g.moveTo(8, -7); g.lineTo(18, -4); g.moveTo(28, -4); g.lineTo(37, -8); g.stroke(); g.beginPath(); g.arc(22, 13, 6, .2, 2.7); g.stroke();
      // round helmet with a comet plume
      fill(g, new Path2D('M-4 -36 C-18 -66 -52 -74 -58 -50 C-46 -54 -40 -40 -20 -28 Z'), [-60, -76, 62, 52], ['#c97a12', '#ffc83d', '#fff0a8'], { ang: .7, wid: 7, len: 20, ink: 4 });
      fill(g, new Path2D('M-34 8 C-40 -48 42 -56 42 -8 Q10 -18 -12 -6 L-16 20 Q-30 22 -34 8 Z'), [-40, -48, 84, 72], ['#38506b', '#5f7f9b', '#9dbccc', '#e4f1ee'], { ang: -.5, wid: 8, len: 22, ink: 4 });
    }, 2);
    T.sword = paint(180, 60, 34, 30, g => {
      fill(g, new Path2D('M12 -9 L112 -8 L134 0 L112 8 L12 9 Z'), [10, -10, 126, 20], ['#7fc4d8', '#c4f0f2', '#ffffff'], { ang: 0, wid: 5, len: 30, ink: 4 });
      fill(g, new Path2D('M4 -20 L14 -20 L14 20 L4 20 Z M-24 -5 L6 -5 L6 5 L-24 5 Z'), [-26, -22, 42, 44], ['#c97a12', '#ffc83d', '#fff0a8'], { wid: 5, len: 10, ink: 4 });
    }, 2);
    T.shield = paint(100, 110, 50, 55, g => {
      fill(g, new Path2D('M-36 -36 Q0 -50 36 -36 Q42 18 0 46 Q-42 18 -36 -36 Z'), [-42, -48, 84, 96], ['#1b4a5c', '#2a7f8c', '#5cc0b4'], { ang: .9, wid: 9, len: 24, ink: 5 });
      const s = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 9 : 22; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, -4 + Math.sin(a) * q); } s.closePath(); fill(g, s, [-24, -28, 48, 48], ['#ffc83d', '#fff0a8'], { wid: 5, len: 10, ink: 3 });
    }, 2);
    T.scarf = paint(200, 26, 0, 13, g => fill(g, new Path2D('M0 -9 L186 -12 L172 0 L196 11 L0 9 Z'), [0, -13, 200, 26], ['#c97a12', '#ffc83d', '#fff0a8'], { ang: 0, wid: 6, len: 30, ink: 3 }), 2);
    // Effects
    T.glow = paint(128, 128, 64, 64, g => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 64); q.addColorStop(0, '#fff'); q.addColorStop(.25, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); }, 1);
    T.dab = paint(64, 40, 32, 20, g => { for (let i = 0; i < 4; i++) stroke(g, 0, rr(-3, 3), 0, 50, 20, '#fff', 1); }, 1);
    T.slash = paint(420, 420, 210, 210, g => { for (let i = 0; i < 46; i++) { const t = i / 45, q = 150 + t * 44; g.strokeStyle = i > 36 ? '#fff' : i > 18 ? '#bff4ff' : '#58c8e8'; g.globalAlpha = rr(.4, .95); g.lineWidth = rr(1, 3); g.beginPath(); g.arc(0, 0, q, -1.25 + (1 - t) * .75 + rr(-.1, .1), 1.25 - (1 - t) * .75 + rr(-.1, .1)); g.stroke(); } }, 1);
    T.beam = paint(256, 90, 0, 45, g => { for (let i = 0; i < 130; i++) { const o = (r() + r() + r() - 1.5) / 1.5; g.globalAlpha = (1 - Math.abs(o)) * .55; g.strokeStyle = '#fff'; g.lineWidth = rr(2, 7); g.beginPath(); g.moveTo(4, o * 5); g.bezierCurveTo(26, o * 42, 40, o * 42, 80, o * 42); g.lineTo(270, o * 42); g.stroke(); } }, 1);
    // Hearts, food and the rolling boulder
    const red = ['#7d1430', '#c8203c', '#f0445a', '#ff9aa0'], blob = (x, y, w, h) => { const p = new Path2D(); p.ellipse(x, y, w, h, 0, 0, 7); return p; };
    T.heart = paint(100, 96, 50, 46, g => { fill(g, new Path2D('M0 40 C-52 6 -46 -36 -20 -36 C-8 -36 -2 -28 0 -20 C2 -28 8 -36 20 -36 C46 -36 52 6 0 40 Z'), [-48, -40, 96, 84], red, { ang: .8, wid: 8, len: 20, ink: 6 }); g.fillStyle = '#fff'; g.globalAlpha = .8; g.fill(blob(-20, -18, 8, 6)); }, 2);
    T.apple = paint(100, 110, 50, 60, g => { fill(g, taper([[0, -14], [2, -32], [12, -46]], 9, 6), [-8, -50, 28, 40], ['#3a2430', '#6b4038'], { ink: 4 }); fill(g, new Path2D('M6 -30 Q24 -54 42 -40 Q30 -22 6 -30 Z'), [4, -52, 40, 30], ['#2f7a3a', '#5cb04a', '#a8e070'], { wid: 5, len: 12, ink: 4 });
      fill(g, new Path2D('M0 -18 C-14 -34 -44 -24 -40 6 C-38 32 -16 44 0 36 C16 44 38 32 40 6 C44 -24 14 -34 0 -18 Z'), [-44, -34, 88, 80], red, { ang: 1.2, wid: 8, len: 22, ink: 5 }); g.fillStyle = '#fff'; g.globalAlpha = .7; g.fill(blob(-20, -8, 6, 9)); }, 2);
    T.meat = paint(120, 110, 60, 55, g => { const bone = ['#c9ab82', '#fff0cf', '#ffffff']; fill(g, taper([[0, 0], [28, 24], [44, 37]], 22, 20), [-4, -4, 60, 56], bone, { ink: 5 }); fill(g, blob(48, 30, 11, 10), [36, 18, 24, 24], bone, { ink: 4 }); fill(g, blob(37, 43, 11, 10), [25, 31, 24, 24], bone, { ink: 4 });
      fill(g, new Path2D('M12 12 C-6 30 -46 22 -52 -8 C-54 -38 -20 -50 0 -36 C18 -24 24 -2 12 12 Z'), [-54, -50, 88, 88], ['#6e2c1a', '#a34a22', '#d67c34', '#ffbe6a'], { ang: .7, wid: 9, len: 22, ink: 5 }); g.fillStyle = '#fff'; g.globalAlpha = .55; g.fill(blob(-24, -22, 9, 5)); }, 2);
    T.cake = paint(120, 110, 60, 58, g => { fill(g, new Path2D('M-46 -4 L46 -4 L46 40 L-46 40 Z'), [-48, -6, 96, 48], ['#c98a4a', '#f0c070', '#ffe3a0'], { ang: 0, wid: 7, len: 20, ink: 5 }); fill(g, new Path2D('M-46 14 L46 14 L46 24 L-46 24 Z'), [-48, 12, 96, 14], red, { ang: 0, wid: 5, len: 16, ink: 3 });
      fill(g, new Path2D('M-50 -6 Q-50 -28 0 -28 Q50 -28 50 -6 Q42 12 34 -2 Q24 14 14 -2 Q2 14 -8 -2 Q-20 14 -28 -2 Q-42 12 -50 -6 Z'), [-52, -30, 104, 44], ['#d9a0c8', '#ffd0e6', '#ffffff'], { ang: 0, wid: 7, len: 18, ink: 5 }); fill(g, blob(0, -36, 12, 12), [-14, -50, 28, 28], red, { ink: 4 }); }, 2);
    T.rock = paint(190, 190, 95, 95, g => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; fill(g, taper([[Math.cos(a) * 46, Math.sin(a) * 46], [Math.cos(a) * 88, Math.sin(a) * 88]], 34, 2), [-92, -92, 184, 184], ['#a9b9bf', '#e6d8b6', '#ffffff'], { ink: 5, dens: .15 }); }
      fill(g, blob(0, 0, 62, 60), [-64, -64, 128, 128], stone, { ang: (u, v) => Math.atan2(v - .5, u - .5) + 1.57, wid: 12, len: 28, ink: 6 }); }, 1.5);
    return api.T = T;
  }
  const METAL = {
    steel: ['#7fc4d8', '#c4f0f2', '#ffffff'], fire: ['#8f2418', '#e2521f', '#ff9a3c', '#ffe08a'], ice: ['#2a7fb0', '#6cc9e8', '#c4f3ff', '#ffffff'],
    bolt: ['#a8690c', '#f0b01e', '#ffe14a', '#fffbd0'], boom: ['#4a2f8a', '#7a55c8', '#b392f0', '#e9dcff'], wind: ['#1f7a5a', '#4fbf86', '#a4ecb4', '#f0ffe6'],
  };
  const made = {};
  // Painted the first time each one is needed. Grip is at 0,0 and the weapon points right.
  function weapon(shape, el) {
    return made[shape + el] ??= paint(230, 130, 40, 65, g => {
      seed = 11 + shape.length * 97 + el.length * 13;
      const m = METAL[el], gold = ['#c97a12', '#ffc83d', '#fff0a8'], wood = ['#3a2430', '#6b4038', '#a86a48'];
      const bar = (x0, x1, w, ramp) => fill(g, new Path2D(`M${x0} ${-w} L${x1} ${-w} L${x1} ${w} L${x0} ${w} Z`), [x0, -w, x1 - x0, w * 2], ramp, { ang: 0, wid: 5, len: 16, ink: 4 });
      const head = (d, box, ang = 0) => fill(g, new Path2D(d), box, m, { ang, wid: 7, len: 26, ink: 5 });
      if (shape === 'Sword') { head('M10 -13 L112 -15 L104 -24 L132 -20 L158 0 L132 20 L104 24 L112 15 L10 13 Z', [8, -26, 152, 52]); bar(-26, 8, 6, wood); bar(4, 16, 27, gold); }
      if (shape === 'Saber') { head('M10 -10 C60 -8 110 -26 158 -56 C154 -10 104 28 60 24 L52 14 L10 14 Z', [8, -58, 152, 86], -.3); bar(-26, 8, 6, wood); bar(4, 15, 22, gold); }
      if (shape === 'Axe') { bar(-28, 142, 6, wood); head('M94 -6 C88 -28 74 -40 66 -54 C98 -62 142 -58 158 -44 C142 -20 142 20 158 44 C142 58 98 62 66 54 C74 40 88 28 94 6 Z', [62, -62, 100, 124], 1.4); bar(92, 106, 11, gold); }
      if (shape === 'Hammer') { bar(-28, 120, 7, wood); head('M88 -50 L146 -50 L156 -36 L148 -14 L148 14 L156 36 L146 50 L88 50 L78 36 L86 14 L86 -14 L78 -36 Z', [76, -52, 82, 104], 1.5); bar(80, 154, 9, gold); }
      if (shape === 'Spear') { bar(-34, 112, 6, wood); head('M104 -6 C104 -34 126 -34 184 0 C126 34 104 34 104 6 Z', [100, -34, 88, 68]); head('M104 -10 L82 -36 L112 -24 Z M104 10 L82 36 L112 24 Z', [80, -38, 36, 76], .8); bar(96, 108, 11, gold); }
      const gem = new Path2D(); gem.arc({ Axe: 99, Hammer: 117, Spear: 102 }[shape] ?? 10, 0, 7, 0, 7); g.fillStyle = m[2]; g.fill(gem); g.strokeStyle = '#101a26'; g.lineWidth = 3.5; g.stroke(gem);
    }, 2);
  }
  // Turn the hue of an already painted texture (used to give each boss its own sky)
  function rehue(p, deg) {
    const g = p.canvas.getContext('2d'), { width: w, height: h } = p.canvas; p.orig ??= g.getImageData(0, 0, w, h);
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), o = p.orig.data, out = g.createImageData(w, h), d = out.data;
    const m = [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072];
    for (let i = 0; i < o.length; i += 4) { const r = o[i], G = o[i + 1], b = o[i + 2]; d[i] = m[0] * r + m[1] * G + m[2] * b; d[i + 1] = m[3] * r + m[4] * G + m[5] * b; d[i + 2] = m[6] * r + m[7] * G + m[8] * b; d[i + 3] = o[i + 3]; }
    g.putImageData(out, 0, 0); p.tex.source.update();
  }
  const api = { rehue, build, sprite, weapon, HEADS, paint, fill, taper, spiral, stroke, rr, reseed: n => { seed = n; } };
  return api;
})();
