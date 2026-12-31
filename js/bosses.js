// Endless original bosses. Boss number in, monster out: the same number always makes the same boss.
const Bosses = (() => {
  const { paint, fill, taper, spiral, stroke, rr, reseed, sprite: S } = Art;
  const INK = '#101a26', lerp = (a, b, t) => a + (b - a) * t;
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hex = (h, s, l) => { h = ((h % 360) + 360) % 360; const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  const num = c => parseInt(c.slice(1), 16);
  const ramp = (h, s, n = 6, lo = .13, hi = .78) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return hex(h - 20 + t * 34, s * (1 - t * .15), lo + (hi - lo) * t); });

  // kind: 0 flame-like breath, 1 watery breath, 2 lightning breath
  const EL = {
    Ember: { h: 16, s: .72, kind: 0 }, Tide: { h: 182, s: .62, kind: 1 }, Storm: { h: 262, s: .42, kind: 2, glow: '#ffe14a' }, Moss: { h: 104, s: .45, kind: 0, glow: '#b8f34a' }, Frost: { h: 208, s: .5, kind: 1, glow: '#9fe8ff' },
    Shadow: { h: 292, s: .4, kind: 2, glow: '#ff7ae0' }, Sand: { h: 40, s: .6, kind: 0, glow: '#ffd36b' }, Ruby: { h: 344, s: .6, kind: 0, glow: '#ff6f91' }, Coral: { h: 4, s: .55, kind: 1, glow: '#ffb09a' }, Jade: { h: 150, s: .5, kind: 2, glow: '#7dffc0' },
  };
  const ELS = Object.keys(EL);
  const PLANS = { hydra: ['Dragon', 'Serpent', 'Hydra'], colossus: ['Colossus', 'Giant', 'Titan'], kraken: ['Lurker', 'Tentacle Beast', 'Deep One'], crab: ['Crusher', 'Shellback', 'Pincer King'], wraith: ['Wraith', 'Phantom', 'Mask Keeper'],
    cyclops: ['Cyclops'], drake: ['Mega Dragon'], spider: ['Giant Spider', 'Spider Queen'], cobra: ['King Cobra'], robot: ['Mega Robot', 'War Machine'], yeti: ['Yeti', 'Snow Beast'] };
  const A = ['Grum', 'Skar', 'Vor', 'Thra', 'Krag', 'Zur', 'Bram', 'Gnar', 'Ob', 'Drav', 'Quill', 'Fen', 'Hex', 'Rok', 'Tusk', 'Blor', 'Yig', 'Wump'], M = ['a', 'o', 'i', 'u', 'e', 'oo'], Z = ['gor', 'maw', 'thrax', 'dun', 'nok', 'zul', 'gash', 'morn', 'drith', 'bax', 'vex', 'gloom', 'snarl', 'bonk'];

  // Groups of eleven, every body type once. One-headed giants (js/giants.js) take turns with the many-limbed bosses.
  const FIRST = ['cyclops', 'drake', 'spider', 'kraken', 'robot', 'cobra', 'crab', 'yeti', 'wraith', 'colossus', 'hydra'], CROWDS = ['colossus', 'kraken', 'crab', 'wraith', 'hydra'];
  function plan(n) {
    const order = b => { if (!b) return FIRST; const r = rng(b * 311), mix = a => { const l = a.slice(); for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; }, G = mix(Giants.types), C = mix(CROWDS); return G.flatMap((g, i) => C[i] ? [g, C[i]] : [g]); };
    const b = (n - 2) / 11 | 0, l = order(b).slice(); if (b > 0 && order(b - 1)[10] === l[0]) [l[0], l[2]] = [l[2], l[0]]; return l[(n - 2) % 11];
  }
  function part(el, r, horn) { const E = EL[el], css = E.glow || hex(E.h, .9, .6); return { el, kind: E.kind, css, color: num(css), hot: E.kind === 2 ? 0xffffff : num(hex(E.h + 25, .9, .84)), ramp: ramp(E.h, E.s), horn: r ? ramp(E.h + 40 + r() * 200, .35 + r() * .35, 4, .22, .84) : horn, hornKind: r ? r() * 6 | 0 : 0, skull: r ? r() * 3 | 0 : 0 }; }
  function spec(n) {
    if (n <= 1) return { n: 1, type: 'hydra', name: 'Skarrowmaw', title: 'the Storm Dragon', parts: Art.HEADS.map((H, i) => ({ ...H, kind: i, hornKind: i, skull: 0 })), body: ['#131d2b', '#1f2d40', '#31435a', '#4b5f76', '#72869a', '#a9b9bf'], trim: ['#0e2230', '#153544', '#1d4a58', '#2c6a72', '#4a8f8c', '#7fb8a4'],
      belly: ['#5d4d48', '#957a5f', '#c9a878', '#ecd3a0'], core: ['#c4386f', '#ef5f86', '#ff9aa0', '#ffe3cf'], coreColor: 0xff5f8a, hue: 0, wing: 'bat', pitch: 1, key: 0, size: 1, seed: 7 };
    const r = rng(n * 7919), any = a => a[r() * a.length | 0], type = plan(n), els = ELS.slice(); for (let i = els.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [els[i], els[j]] = [els[j], els[i]]; }
    const count = { hydra: 2 + (r() * 2 | 0), colossus: 3, kraken: 3 + (r() * 2 | 0), crab: 2 + (r() * 2 | 0), wraith: 2 + (r() * 2 | 0) }[type] || 3, giant = Giants.types.includes(type), E = EL[els[0]], bodyHue = E.h + 160 + r() * 60, ch = r() * 360, bright = type === 'kraken' || type === 'crab';
    return { n, type, name: any(A) + any(M) + any(Z), title: `the ${els[0]} ${any(PLANS[type])}`, parts: els.slice(0, count).map(e => part(e, r)), body: type === 'yeti' ? ramp(E.h, E.s * .5, 6, .3, .96) : type === 'robot' ? ramp(E.h, E.s * .4, 6, .14, .8) : giant ? ramp(E.h, E.s * .95, 6, .11, type === 'spider' ? .58 : .74) : ramp(bright ? E.h + 20 : bodyHue, bright ? E.s * .8 : .12 + r() * .25, 6, .1, .72), trim: ramp(E.h + (r() < .5 ? 180 : 40), .4, 6, .12, .66),
      belly: ramp(ch + 60, .3 + r() * .3, 4, .34, .82), core: ramp(ch, .75, 4, .5, .92), coreColor: num(hex(ch, .9, .66)), hue: [35, 75, 110, 150, 190, -40, -75][(n * 3) % 7] + r() * 20, wing: type === 'drake' ? 'bat' : any(['bat', 'none', 'feather', 'bat']), pitch: .72 + r() * .5, key: (r() * 10 | 0) - 5, size: .92 + r() * .16, seed: n * 131 + 5 };
  }

  /* ---------- parts: things he fights one at a time. All face left, eye near -72,-42 ---------- */
  function horns(g, kind, H) {
    const box = [-110, -210, 260, 230], o = { ang: -1, wid: 7, len: 22 };
    if (kind === 0) fill(g, taper(spiral(12, -62, 62, 16, -2.7, 3.2), 40, 5), [-70, -150, 170, 170], H, { ang: (u, v) => Math.atan2(v - .5, u - .5), wid: 7, len: 20 });
    if (kind === 1) [[-30, -80, -20, -190], [0, -78, 50, -185], [22, -60, 108, -140], [34, -30, 132, -70]].forEach((f, i, a) => { if (i) { const p = a[i - 1]; fill(g, new Path2D(`M${p[0]} ${p[1]} L${p[2]} ${p[3]} Q${(p[2] + f[2]) / 2 - 14} ${(p[3] + f[3]) / 2 + 26} ${f[2]} ${f[3]} L${f[0]} ${f[1]} Z`), box, H, { ang: -1.1, wid: 8, len: 40 }); } });
    if (kind === 2) [[[-6, -70], [18, -118], [-8, -128], [30, -205]], [[24, -56], [70, -92], [52, -108], [122, -160]], [[10, -100], [58, -132], [48, -146], [84, -196]]].forEach(p => fill(g, taper(p, 22, 3), box, H, o));
    if (kind === 3) [[[20, -60], [70, -96], [80, -150], [46, -196]], [[-34, -74], [-30, -120], [-62, -156], [-104, -164]]].forEach(p => fill(g, taper(p, 42, 4), box, H, o));
    if (kind === 4) [[-60, -72, -52, -120], [-32, -80, -8, -152], [0, -80, 42, -160], [24, -62, 90, -128], [36, -34, 112, -70]].forEach(([x, y, a, b]) => fill(g, taper([[x, y + 14], [(x + a) / 2, (y + b) / 2 + 4], [a, b]], 34, 2), box, H, o));
    if (kind === 5) for (let i = 0; i < 7; i++) { const a = -2.1 + i * .36, x = Math.cos(a), y = Math.sin(a); fill(g, new Path2D(`M${4 - y * 16} ${-34 + x * 16} Q${4 + x * 90 - y * 38} ${-34 + y * 90 + x * 38} ${4 + x * 140} ${-34 + y * 140} Q${4 + x * 90 + y * 38} ${-34 + y * 90 - x * 38} ${4 + y * 16} ${-34 - x * 16} Z`), box, H, { ang: a, wid: 7, len: 26, dens: .6 }); }
  }
  const tooth = (g, list) => { g.fillStyle = '#fff4dc'; g.strokeStyle = INK; g.lineWidth = 3; list.forEach(([x, y, l, w = 9]) => { g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + 1, y + l); g.lineTo(x + w + 1, y); g.closePath(); g.fill(); g.stroke(); }); };
  function socket(g, H, dx = 0, brow = true) {
    g.fillStyle = INK; g.beginPath(); g.moveTo(-108 + dx, -44); g.quadraticCurveTo(-70 + dx, -66, -40 + dx, -38); g.quadraticCurveTo(-70 + dx, -14, -108 + dx, -44); g.fill();
    if (brow) fill(g, new Path2D(`M${-124 + dx} -52 C${-96 + dx} -76 ${-54 + dx} -78 ${-26 + dx} -44 C${-56 + dx} -58 ${-88 + dx} -54 ${-124 + dx} -40 Z`), [-126 + dx, -80, 102, 44], H.ramp.slice(3), { ang: -.1, wid: 6, len: 20, ink: 3 });
  }
  const BOX = [-220, -135, 280, 240], up = (u, v) => 1.15 - v * 1.35;
  const bumps = (g, H, l) => l.forEach(([x, y, s]) => { const p = new Path2D(); p.ellipse(x, y, s, s * .72, .4, 0, 7); fill(g, p, [x - s, y - s, s * 2, s * 2], H.ramp.slice(1), { wid: 6, len: 14, ink: 3 }); });
  const SKULL = ['M42 -6 C40 -62 6 -92 -40 -84 C-62 -82 -78 -74 -92 -62 C-126 -60 -168 -46 -192 -26 C-208 -14 -208 6 -190 14 C-150 10 -108 14 -66 24 C-40 48 14 58 38 38 C52 24 48 8 42 -6 Z',
    'M42 -6 C44 -66 4 -96 -46 -86 C-84 -80 -108 -66 -128 -48 C-170 -44 -206 -14 -210 40 C-190 18 -150 10 -108 14 L-66 24 C-40 48 14 58 38 38 C52 24 48 8 42 -6 Z',
    'M42 -6 C46 -80 -8 -106 -64 -94 C-122 -92 -170 -66 -180 -20 C-184 6 -172 16 -150 16 C-110 12 -90 16 -66 24 C-40 48 14 58 38 38 C52 24 48 8 42 -6 Z'];
  const PART = {
    head: H => [g => { horns(g, H.hornKind, H.horn); if (H.skull !== 1) tooth(g, [[-180, 9, 24], [-154, 9, 32], [-130, 9, 22], [-106, 9, 27], [-84, 9, 20]]);
      fill(g, new Path2D(SKULL[H.skull]), BOX, H.ramp, { ang: (u, v) => -.35 + u * .9, shade: up, wid: 11, len: 30 }); bumps(g, H, [[-14, 6, 24], [14, 16, 20], [-2, -26, 18]]);
      if (H.skull === 1) fill(g, new Path2D('M-118 -44 C-164 -42 -204 -12 -210 40 C-190 18 -150 10 -112 12 C-124 -8 -126 -26 -118 -44 Z'), BOX, H.horn, { ang: .5, wid: 7, len: 22 });
      socket(g, H); g.fillStyle = INK; g.beginPath(); g.ellipse(H.skull === 2 ? -164 : -180, -16, 8, 5, -.5, 0, 7); g.fill(); },
    g => { tooth(g, H.skull === 1 ? [] : H.skull === 2 ? [[-128, 10, -40, 13], [-84, 10, -26, 10]] : [[-140, 10, -24], [-116, 10, -17], [-92, 10, -20], [-68, 10, -14]]);
      fill(g, new Path2D('M20 -10 C10 6 -60 0 -150 2 C-172 4 -170 24 -146 30 C-90 44 -20 52 16 30 C34 16 32 -6 20 -10 Z'), [-172, -12, 208, 64], H.ramp, { ang: .05, shade: (u, v) => .75 - v * .8, wid: 9, len: 28 }); }],
    fist: H => [g => { // stone knuckles with a rune eye on the back of the hand
      [[-172, -78, 62, 44], [-186, -38, 70, 42], [-180, 2, 64, 38]].forEach(([x, y, w, h]) => fill(g, new Path2D(`M${x + 8} ${y} L${x + w} ${y - 4} L${x + w + 6} ${y + h} L${x + 4} ${y + h - 2} L${x - 4} ${y + h / 2} Z`), BOX, H.ramp, { ang: .1, wid: 9, len: 24, shade: up }));
      fill(g, new Path2D('M44 -40 L16 -98 L-60 -112 L-118 -92 L-128 -20 L-112 36 L-40 52 L28 40 Z'), BOX, H.ramp, { ang: .5, wid: 13, len: 32, shade: up });
      [[-10, -96, 20], [18, -84, 24], [34, -52, 18]].forEach(([x, y, s]) => fill(g, taper([[x, y + 10], [x + s * .8, y - s], [x + s * 1.8, y - s * 2.3]], 32, 3), BOX, H.horn, { ang: -1, wid: 6, len: 16 }));
      g.strokeStyle = H.css; g.lineWidth = 5; g.globalAlpha = .85; [[-20, 18, 14, -8, 8, -40], [-96, 14, -60, 26, -30, 34]].forEach(l => { g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.lineTo(l[4], l[5]); g.stroke(); }); g.globalAlpha = 1; socket(g, H); },
    g => fill(g, new Path2D('M24 -12 L-30 0 L-96 -6 L-130 8 L-126 38 L-84 52 L-6 46 L26 24 Z'), [-134, -14, 164, 70], H.ramp, { ang: .1, wid: 10, len: 26, shade: (u, v) => .8 - v * .7 })],
    club: H => [g => { if (H.hornKind > 2) horns(g, 4, H.horn);
      fill(g, new Path2D('M42 -28 C10 -70 -50 -100 -120 -72 C-176 -48 -206 -10 -212 22 C-170 6 -110 20 -66 26 C-20 36 28 38 42 26 Z'), BOX, H.ramp, { ang: (u, v) => -.5 + u * .8, wid: 12, len: 32, shade: up }); bumps(g, H, [[-6, -34, 15], [-26, -8, 12], [-122, -30, 11], [-146, -14, 9], [14, -8, 13]]); socket(g, H, 0, false); },
    g => { fill(g, new Path2D('M24 -10 C0 4 -60 2 -120 -4 C-150 -6 -186 -2 -182 10 C-160 40 -90 58 -30 48 C6 42 30 20 24 -10 Z'), [-186, -14, 214, 74], H.horn, { ang: .1, wid: 9, len: 24 }); [[-140, 12, 9], [-112, 18, 12], [-80, 22, 13], [-46, 22, 12], [-16, 16, 10]].forEach(([x, y, s]) => { g.fillStyle = '#fff4dc'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, s, s * .8, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(x, y, s * .4, s * .3, 0, 0, 7); g.stroke(); }); }],
    pincer: H => [g => { if (H.hornKind % 2) horns(g, 4, H.horn);
      fill(g, new Path2D('M42 -30 C24 -90 -50 -118 -112 -96 C-172 -74 -212 -20 -216 34 C-192 0 -150 -6 -122 6 L-104 22 L-86 8 L-66 26 C-40 46 22 46 42 26 Z'), BOX, H.ramp, { ang: (u, v) => -.6 + u, wid: 12, len: 32, shade: up }); bumps(g, H, [[0, -46, 16], [16, -14, 14], [-16, -14, 12], [-120, -66, 9], [-144, -46, 8]]); socket(g, H); },
    g => fill(g, new Path2D('M22 -12 C10 10 -40 2 -64 2 L-82 -12 L-100 8 L-128 2 C-156 4 -172 -4 -182 -22 C-184 30 -140 62 -80 58 C-30 54 14 40 22 -12 Z'), [-186, -24, 210, 88], H.ramp, { ang: .1, wid: 10, len: 26, shade: (u, v) => .85 - v * .75 })],
    mask: H => [g => { horns(g, [3, 4, 5, 3, 4, 5][H.hornKind], H.ramp);
      fill(g, new Path2D('M34 -14 C38 -92 -16 -130 -76 -126 C-142 -122 -178 -78 -178 -22 C-178 2 -168 16 -156 16 L-70 22 L22 22 Z'), BOX, ['#8d7f6c', '#c2b294', '#e6d8b6', '#fff6dc'], { ang: 1.3, wid: 11, len: 30, shade: up });
      g.save(); g.lineCap = 'round'; g.strokeStyle = H.ramp[3]; g.lineWidth = 11; (H.skull === 0 ? ['M-76 -118 L-76 -70', 'M-100 -110 L-94 -78', 'M-52 -110 L-58 -78'] : H.skull === 1 ? ['M-150 -8 L-116 -16', 'M-154 -26 L-126 -32', 'M20 -8 L-14 -16', 'M24 -26 L-6 -32'] : ['M-76 -110 C-30 -112 6 -80 10 -40', 'M-76 -110 C-120 -108 -152 -80 -160 -44']).forEach(d => g.stroke(new Path2D(d))); g.restore();
      socket(g, H, 28, false); socket(g, H, -52, false); g.fillStyle = INK; g.beginPath(); g.moveTo(-80, -10); g.lineTo(-90, 6); g.lineTo(-70, 6); g.fill(); tooth(g, [[-140, 15, 16], [-112, 17, 20], [-84, 18, 16], [-56, 19, 20], [-28, 20, 16]]); },
    g => { tooth(g, [[-126, 8, -16], [-98, 8, -20], [-70, 8, -16], [-42, 8, -20]]); fill(g, new Path2D('M30 -4 L-146 2 C-146 34 -106 62 -62 62 C-18 62 24 34 30 -4 Z'), [-150, -8, 184, 72], ['#8d7f6c', '#c2b294', '#e6d8b6', '#fff6dc'], { ang: .1, wid: 10, len: 26, shade: (u, v) => .8 - v * .7 }); }],
  };
  function link(type, H, s) { // neck, tentacle, or one piece of a chain
    if (type === 'hydra' || type === 'kraken') return paint(620, 124, 0, 62, g => { g.scale(1, -1);
      fill(g, new Path2D('M0 -58 C200 -54 420 -46 620 -38 L620 38 C420 46 200 54 0 58 Z'), [0, -60, 620, 120], H.ramp, { ang: 1.45, shade: (u, v) => .95 - v * .7, wid: 12, len: 26 });
      for (let x = 8; x < 610; x += type === 'hydra' ? 27 : 36) { const w = 50 - x * .026;
        if (type === 'hydra') { fill(g, new Path2D(`M${x} ${w * .3} q16 ${w * .36} 0 ${w * .68} l25 -1 q14 ${-w * .34} 0 ${-w * .66} Z`), [x, 0, 42, 60], s.belly.slice(-3), { wid: 6, len: 14, ink: 2.5, ang: 0 }); fill(g, new Path2D(`M${x} ${-w + 8} L${x + 20} ${-w - 9} L${x + 25} ${-w + 9} Z`), [x, -64, 28, 34], H.horn, { wid: 5, len: 10, ink: 2.5 }); }
        else { g.fillStyle = '#fff4dc'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.ellipse(x + 10, w * .66, 13, 10, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(x + 10, w * .66, 5, 4, 0, 0, 7); g.stroke(); const p = new Path2D(); p.ellipse(x + 14, -w * .4, 9, 6, 0, 0, 7); g.globalAlpha = .55; g.fillStyle = H.ramp[4]; g.fill(p); g.globalAlpha = 1; } } });
    if (type === 'wraith') return null;
    return paint(130, 120, 65, 60, g => type === 'colossus' ? fill(g, new Path2D('M-48 -26 L-14 -48 L34 -40 L54 -4 L36 40 L-18 48 L-54 18 Z'), [-60, -52, 120, 104], s.body, { ang: .6, wid: 11, len: 26, shade: up })
      : fill(g, new Path2D('M-52 -20 C-36 -48 36 -48 54 -18 C60 14 34 40 0 42 C-36 40 -60 12 -52 -20 Z'), [-60, -52, 120, 104], H.ramp, { ang: .3, wid: 11, len: 26, shade: up }));
  }

  /* ---------- bodies: drawn around 0,0 with the core at -60,-45 ---------- */
  function pit(g, round) { const P = new Path2D(); if (round) P.ellipse(-60, -45, 78, 86, 0, 0, 7); else P.addPath(new Path2D('M-60 -146 L2 -78 L-8 18 L-60 74 L-114 18 L-124 -76 Z')); fill(g, P, [-140, -150, 160, 230], ['#1c1026', '#33163c', '#552048'], { wid: 9, len: 24, ink: 7 }); }
  const slate = (u, v) => 1.02 - u * .5 - v * .55, W = [-380, -340, 760, 660];
  const BODY = {
    hydra: (g, s) => { const { body, belly, trim } = s, tusk = belly.map((c, i) => i ? c : belly[0]);
      for (let i = 0; i < 7; i++) { const a = -.95 + i * .3, x = 70 + Math.cos(a) * 200, y = 10 + Math.sin(a) * 215; fill(g, taper([[x, y], [x + Math.cos(a) * 40, y + Math.sin(a) * 40 - 10], [x + Math.cos(a) * 62, y + Math.sin(a) * 62 - 38]], 44, 2), [x - 30, y - 110, 140, 150], trim, { wid: 7, len: 18 }); }
      fill(g, new Path2D('M120 60 C230 -10 350 70 340 190 C336 260 300 300 240 300 L90 300 Z'), [90, 20, 260, 290], body, { ang: (u, v) => u * 2.4 - .6, wid: 18, len: 44, shade: slate });
      fill(g, new Path2D('M-200 300 C-230 170 -214 40 -176 -40 C-160 -120 -120 -176 -50 -186 C10 -206 90 -204 140 -176 C220 -130 250 -20 250 80 L250 300 Z'), [-235, -210, 490, 520], body, { ang: (u, v) => (u - .5) * 2.4 + 1.5, wid: 20, len: 46, shade: slate });
      for (let row = 0; row < 8; row++) for (let c = 0; c < 4; c++) { const x = 70 + c * 44 + (row % 2) * 22, y = -90 + row * 44; if (x > 205 + row * 3) continue; g.strokeStyle = INK; g.globalAlpha = .5; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 21, .2, 2.9); g.stroke(); g.globalAlpha = 1; }
      for (let j = 8; j >= 0; j--) { const y = -150 + j * 48, w = 58 + Math.sin(Math.min(1, j / 6) * 1.57) * 62; fill(g, new Path2D(`M${-66 - w} ${y} Q-66 ${y + 24} ${-66 + w} ${y} L${-66 + w * 1.03} ${y + 44} Q-66 ${y + 72} ${-66 - w * 1.03} ${y + 44} Z`), [-66 - w * 1.1, y, w * 2.2, 72], belly, { ang: 0, wid: 9, len: 30, ink: 4 }); }
      pit(g);
      [[-168, -96, 88, 74, -.5], [168, -96, 96, 80, .5]].forEach(([x, y, a, b, q]) => { fill(g, new Path2D(`M${x - a} ${y + 14} C${x - a} ${y - b * 1.15} ${x + a} ${y - b * 1.15} ${x + a} ${y + 14} Q${x + a * .62} ${y + b * 1.05} ${x + q * 30} ${y + b * .62} Q${x - a * .62} ${y + b * 1.05} ${x - a} ${y + 14} Z`), [x - a - 10, y - a, a * 2 + 20, a * 2], body, { ang: (u, v) => Math.atan2(v - .5, u - .5) + 1.5, wid: 14, len: 34, shade: (u, v) => 1.1 - v * .9 - u * .2 });
        [-.6, 0, .6].forEach(d => { const px = x + d * a * .9, py = y - b * .72 + Math.abs(d) * 22; fill(g, taper([[px, py + 16], [px + d * 12, py - 18], [px + d * 34, py - 50]], 34, 2), [px - 40, py - 60, 90, 90], tusk, { wid: 5, len: 16, ink: 4 }); }); }); },
    colossus: (g, s) => { const { body, trim, belly } = s, slab = (d, R = body, a = .6) => fill(g, new Path2D(d), W, R, { ang: a, wid: 18, len: 44, shade: (u, v) => 1.25 - v * 1.1 - u * .35, dens: .8 });
      slab('M-210 300 L-186 60 L-226 -50 L-176 -150 L-50 -196 L110 -192 L216 -144 L256 -50 L212 70 L240 300 Z');
      slab('M-190 150 L-60 176 L-50 290 L-204 296 Z', body, 1.2); slab('M-40 178 L120 160 L128 296 L-36 296 Z', body, .2); slab('M134 150 L216 110 L236 296 L140 296 Z', body, 1);
      slab('M40 -170 L140 -160 L130 -60 L48 -40 Z', body.slice(1), .3); slab('M60 -30 L190 -40 L180 70 L70 96 L44 30 Z', body.slice(1), 1); slab('M-60 100 L40 74 L60 130 L-20 160 L-120 148 Z', belly, .1);
      pit(g, s.n % 2); [-1, 1].forEach(k => { const x = k < 0 ? -190 : 210; for (let i = 0; i < 4; i++) { const a = -2.3 + i * .5; fill(g, taper([[x + Math.cos(a) * 60, -110 + Math.sin(a) * 50], [x + Math.cos(a) * 110, -110 + Math.sin(a) * 100], [x + Math.cos(a) * 130, -110 + Math.sin(a) * (130 + rr(0, 50))]], 44, 3), W, trim, { ang: a, wid: 8, len: 22, dens: .5 }); }
        slab(`M${x - 100} -80 L${x - 70} -160 L${x + 20} -186 L${x + 100} -140 L${x + 104} -60 L${x + 50} -8 L${x - 60} -14 Z`, body.slice(1), k); });
      g.strokeStyle = '#' + s.coreColor.toString(16).padStart(6, '0'); g.lineWidth = 7; g.globalAlpha = .85; ['M28 -30 L74 -8 L110 -20 L140 10', 'M10 40 L40 70 L96 60', 'M-130 20 L-160 50 L-150 104', 'M-214 -110 L-180 -90 L-160 -120', 'M190 -110 L220 -84 L246 -110'].forEach(d => g.stroke(new Path2D(d))); g.globalAlpha = 1; },
    kraken: (g, s) => { const { body, trim, belly } = s;
      [[-150, -150, -210, -236], [-80, -200, -110, -320], [20, -220, 30, -336], [120, -196, 180, -310], [200, -130, 280, -210]].forEach((f, i, a) => { if (i) { const p = a[i - 1]; fill(g, new Path2D(`M${p[0]} ${p[1] + 30} L${p[2]} ${p[3]} Q${(p[2] + f[2]) / 2} ${(p[3] + f[3]) / 2 + 50} ${f[2]} ${f[3]} L${f[0]} ${f[1] + 30} Z`), W, trim, { ang: -1.4, wid: 12, len: 50, dens: .6 }); } });
      fill(g, new Path2D('M-240 300 C-290 120 -262 -60 -170 -160 C-100 -240 80 -250 180 -176 C286 -80 300 120 260 300 Z'), W, body, { ang: (u, v) => (u - .5) * 2.6 + 1.5, wid: 20, len: 50, shade: slate });
      for (let i = 0; i < 16; i++) { const x = rr(40, 220), y = rr(-150, 230), q = rr(8, 24), p = new Path2D(); p.ellipse(x, y, q, q * .7, .4, 0, 7); fill(g, p, [x - q, y - q, q * 2, q * 2], body.slice(3), { wid: 6, len: 14, ink: 3 }); }
      fill(g, new Path2D('M-200 72 C-140 112 0 112 74 66 C80 150 10 196 -64 196 C-140 196 -204 150 -200 72 Z'), W, ['#1c1026', '#33163c', '#552048'], { ink: 6, dens: .4 }); tooth(g, [[-172, 88, 34, 13], [-134, 100, 40, 14], [-94, 104, 34, 14], [-52, 104, 42, 14], [-10, 98, 34, 14], [30, 86, 32, 13]]); tooth(g, [[-140, 180, -30, 13], [-92, 192, -36, 14], [-42, 192, -30, 14], [6, 178, -28, 13]]);
      pit(g, true); fill(g, new Path2D('M-170 -96 C-130 -170 0 -176 52 -98 C10 -124 -110 -124 -170 -72 Z'), W, belly, { ang: 0, wid: 9, len: 30, dens: .5 }); },
    crab: (g, s) => { const { body, trim, belly } = s;
      [-1, 1].forEach(k => [0, 1, 2].forEach(i => { const x = k < 0 ? -220 : 220, y = 120 + i * 34; fill(g, taper([[x, y], [x + k * 90, y - 60 + i * 24], [x + k * 140, y + 40], [x + k * 128, y + 150]], 46, 8), W, body, { ang: 1, wid: 9, len: 26, dens: .5 }); }));
      for (let i = 0; i < 7; i++) { const a = -2.75 + i * .39, x = Math.cos(a) * 300, y = 110 + Math.sin(a) * 280; fill(g, taper([[x, y + 20], [x * 1.06, y - 30], [x * 1.12, y - 84 - (i % 2) * 26]], 56, 3), W, trim, { ang: -1.2, wid: 9, len: 26, dens: .5 }); }
      fill(g, new Path2D('M-330 130 C-326 -60 -190 -186 0 -190 C190 -186 326 -60 335 130 C290 230 150 270 0 270 C-150 270 -290 230 -330 130 Z'), W, body, { ang: (u, v) => Math.atan2(v - 1, u - .5) + 1.57, wid: 20, len: 54, shade: (u, v) => 1.3 - v * 1.4 - u * .2 });
      g.strokeStyle = INK; g.lineWidth = 6; g.globalAlpha = .6; ['M60 -170 C130 -60 140 80 110 250', 'M150 -150 C230 -40 240 90 200 230', 'M-170 -140 C-240 -40 -250 80 -210 230'].forEach(d => g.stroke(new Path2D(d))); g.globalAlpha = 1;
      for (let i = 0; i < 11; i++) { const x = rr(60, 270), y = rr(-90, 160), q = rr(10, 22), p = new Path2D(); p.ellipse(x, y, q, q * .8, 0, 0, 7); fill(g, p, [x - q, y - q, q * 2, q * 2], belly, { wid: 6, len: 14, ink: 3 }); }
      [[-150, 1], [34, -1]].forEach(([x, k]) => { fill(g, taper([[x, 60], [x - 6 * k, 20], [x - 14 * k, -6]], 34, 26), W, body.slice(2), { wid: 7, len: 18, dens: .4 }); });
      fill(g, new Path2D('M-190 90 C-120 60 0 60 72 92 L56 150 L20 128 L-14 166 L-50 134 L-88 168 L-120 130 L-168 150 Z'), W, belly, { ang: 1.4, wid: 9, len: 26, dens: .5 }); pit(g, s.n % 2); },
    wraith: (g, s) => { const { body, trim, belly } = s;
      for (let i = 0; i < 8; i++) { const k = i < 4 ? -1 : 1, j = i % 4, x = k * (90 + j * 34) - 10; fill(g, taper([[x, -100 + j * 40], [x + k * 70, -190 + j * 56], [x + k * 130, -226 + j * 84]], 54, 4), W, trim, { ang: k, wid: 9, len: 30, dens: .5 }); }
      fill(g, new Path2D('M-30 -310 C70 -300 160 -200 190 -60 C240 80 290 200 330 300 L-330 300 C-280 190 -226 60 -206 -50 C-180 -200 -120 -300 -30 -310 Z'), W, body, { ang: (u, v) => 1.57 + (u - .5) * .9, wid: 20, len: 70, shade: slate });
      g.strokeStyle = INK; g.lineWidth = 6; g.globalAlpha = .55; ['M90 -120 C130 40 160 160 200 300', 'M40 20 C70 120 80 200 100 300', 'M-170 20 C-200 120 -220 200 -240 300', 'M-110 90 C-130 160 -140 220 -140 300'].forEach(d => g.stroke(new Path2D(d))); g.globalAlpha = 1;
      fill(g, new Path2D('M-34 -262 C40 -256 84 -200 80 -140 C60 -110 -130 -110 -156 -140 C-154 -210 -100 -260 -34 -262 Z'), W, ['#0a0812', '#171022', '#241634'], { ink: 6, dens: .4 });
      const eye = '#' + s.coreColor.toString(16).padStart(6, '0'); g.fillStyle = eye; ['M-120 -196 L-62 -172 L-108 -164 Z', 'M40 -196 L-18 -172 L28 -164 Z'].forEach(d => g.fill(new Path2D(d)));
      fill(g, new Path2D('M-200 -96 C-130 -150 60 -150 170 -100 C120 -76 60 -84 10 -104 L-60 -140 L-124 -100 C-150 -84 -180 -84 -200 -96 Z'), W, belly, { ang: 0, wid: 9, len: 26, dens: .5 }); pit(g, true); },
  };
  const wing = s => paint(640, 560, 60, 500, g => { const { trim, body } = s;
    if (s.wing === 'feather') { for (let i = 9; i >= 0; i--) { const a = -1.5 + i * .135, L = 470 - Math.abs(i - 5) * 22, x = Math.cos(a), y = Math.sin(a); fill(g, new Path2D(`M${-y * 20} ${x * 20} Q${x * L * .6 - y * 58} ${y * L * .6 + x * 58} ${x * L} ${y * L} Q${x * L * .6 + y * 40} ${y * L * .6 - x * 40} ${y * 20} ${-x * 20} Z`), [-40, -480, 600, 520], i % 2 ? trim : trim.slice(1), { ang: a, wid: 14, len: 60, dens: .3, ink: 4 }); } return; }
    fill(g, new Path2D('M0 0 L60 -440 Q130 -340 250 -430 Q290 -300 420 -330 Q430 -210 540 -160 Q380 -90 300 10 Q140 40 0 0 Z'), [0, -450, 550, 490], trim, { ang: (u, v) => Math.atan2(v - 1, u), wid: 20, len: 80, shade: (u, v) => .15 + u * .55 + (1 - v) * .25 });
    [[[0, 0], [70, -190], [60, -440]], [[0, 0], [170, -220], [250, -430]], [[0, 0], [240, -190], [420, -330]], [[0, 0], [270, -110], [540, -160]]].forEach(p => fill(g, taper(p, 30, 5), [-20, -460, 580, 480], body, { ang: -1, wid: 8, len: 40, dens: .4, ink: 4 })); }, 1.2);
  const claw = s => paint(210, 150, 120, 60, g => [[-58, 0], [-16, 10], [28, 6]].forEach(([x, y]) => { fill(g, taper([[x + 50, y - 34], [x + 8, y - 22], [x - 18, y + 14]], 46, 30), [x - 50, y - 60, 130, 110], s.body, { wid: 9, len: 22 }); fill(g, taper([[x - 14, y + 6], [x - 30, y + 30], [x - 28, y + 62]], 24, 2), [x - 50, y - 4, 50, 70], s.belly.slice(1), { wid: 5, len: 14, ink: 3 }); }));
  const gem = s => paint(150, 170, 75, 85, g => { fill(g, new Path2D('M0 -76 L44 -30 L34 40 L0 76 L-36 38 L-46 -28 Z'), [-50, -80, 100, 160], s.core, { ang: 1.1, wid: 8, len: 26, ink: 6, shade: (u, v) => 1 - (u + v) / 2 }); g.strokeStyle = '#fff9'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -76); g.lineTo(-8, 2); g.lineTo(0, 76); g.moveTo(-46, -28); g.lineTo(-8, 2); g.lineTo(44, -30); g.stroke(); });
  const eyeball = s => paint(180, 180, 90, 90, g => { const c = (x, q, R, ink) => { const p = new Path2D(); p.arc(x, 0, q, 0, 7); fill(g, p, [x - q, -q, q * 2, q * 2], R, { ang: (u, v) => Math.atan2(v - .5, u - .5), wid: 9, len: 24, ink, shade: (u, v) => 1.1 - v * .8 }); }; c(0, 74, ['#d9c8a8', '#fff1d0', '#ffffff'], 6); c(-20, 44, s.core, 5); g.fillStyle = INK; g.beginPath(); g.ellipse(-26, 0, 12, 32, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-40, -20, 8, 0, 7); g.fill(); });

  /* ---------- assembly ---------- */
  const FRONT = [735, 300], BACKS = { 2: [[850, 200], [1240, 175]], 3: [[820, 215], [1040, 120], [1270, 200]], 4: [[790, 240], [950, 115], [1175, 110], [1345, 225]] }, DROOP = [[800, 500], [740, 610], [1440, 560], [1400, 640]];
  function build(n) {
    const s = spec(n), made = [], keep = p => { made.push(p); return p; }, add = (p, c, x = 0, y = 0) => { c.position.set(x, y); p.addChild(c); return c; }; reseed(s.seed);
    if (Giants.types.includes(s.type)) { const gemArt = keep(gem(s)), G = Giants.build(s, { keep, wing, gemArt }); return { ...s, ...G, gemArt, destroy() { G.root.destroy({ children: true }); made.forEach(p => p.tex.destroy(true)); } }; }
    const root = new PIXI.Container(), back = add(root, new PIXI.Container()), limbs = new PIXI.Container(), bits = []; limbs.sortableChildren = true;
    const front = s.type === 'crab' || s.type === 'wraith', N = s.parts.length;
    if (s.type === 'hydra' && s.wing !== 'none') { const w = keep(wing(s)); [-1, 1].forEach(k => { const c = add(back, S(w), k < 0 ? 960 : 1150, 420); bits.push(t => { c.rotation = k * (Math.sin(t * 1.25) * .1 - .05); c.scale.set(k, 1 + Math.sin(t * 1.25 + .6) * .05); }); }); }
    if (!front) root.addChild(limbs);
    const body = add(root, S(keep(paint(760, 660, 380, 350, g => BODY[s.type](g, s), 1.2))), 1080, 520), float = s.type === 'wraith' ? 12 : 0;
    const glow = add(root, S(Art.T.glow), 1020, 475); glow.tint = s.coreColor; glow.blendMode = 'add'; glow.scale.set(3);
    const gemArt = keep(gem(s)), eyed = s.type === 'kraken', core = add(root, S(eyed ? keep(eyeball(s)) : gemArt), 1020, 475), cs = eyed ? .92 : .8;
    if (s.type === 'hydra') { const c = keep(claw(s)); add(root, S(c), 860, 655); add(root, S(c), 1230, 670); }
    if (front) root.addChild(limbs);
    const kindOf = { hydra: 'head', colossus: 'fist', kraken: 'club', crab: 'pincer', wraith: 'mask' }[s.type];
    const heads = s.parts.map((H, i) => {
      const kind = (s.type === 'colossus' && i === 2) || (s.type === 'crab' && i === 2) ? 'head' : kindOf, [u, j] = PART[kind](H), up = keep(paint(400, 330, 235, 215, u)), jw = keep(paint(230, 130, 190, 52, j)), c = new PIXI.Container();
      const pts = Array.from({ length: 18 }, () => new PIXI.Point()), L = link(s.type, H, s), tints = []; let res = 1, chain = [];
      if (L) { keep(L); if (s.type === 'hydra' || s.type === 'kraken') { res = L.res; const b = add(c, new PIXI.Container()); b.scale.set(1 / res); const rope = new PIXI.MeshRope({ texture: L.tex, points: pts }); b.addChild(rope); tints.push(rope); } else chain = Array.from({ length: 6 }, (_, k) => { const q = add(c, S(L)); q.at = Math.round(1 + k * 2.9); q.size = 1.05 - k * .07; tints.push(q.art); return q; }); }
      else chain = Array.from({ length: 7 }, (_, k) => { const q = add(c, S(Art.T.glow)); q.art.tint = H.color; q.art.blendMode = 'add'; q.at = 2 + k * 2; q.size = .5 + k * .09; q.wisp = 1; return q; });
      const box = add(c, new PIXI.Container()), jaw = add(box, S(jw), -14, 26), upper = add(box, S(up)); tints.push(jaw.art, upper.art);
      const eyeG = add(box, S(Art.T.glow), -72, -40); eyeG.tint = H.color; eyeG.blendMode = 'add'; eyeG.scale.set(.75);
      const eye = add(box, new PIXI.Container()); (kind === 'mask' ? [28, -52] : [0]).forEach(dx => add(eye, new PIXI.Graphics().moveTo(-96, -44).quadraticCurveTo(-68, -56, -50, -38).quadraticCurveTo(-72, -28, -96, -44).fill(H.hot).ellipse(-72, -42, 3.5, 8).fill(0x101a26), dx, 0));
      const maw = add(box, S(Art.T.glow), -150, 26); maw.tint = H.color; maw.blendMode = 'add'; maw.alpha = 0; limbs.addChild(c);
      const bk = BACKS[N][i], f = N > 1 ? i / (N - 1) : .5, wide = { hydra: [990, 1170, 450], colossus: [900, 1290, 420], kraken: [930, 1240, 450], crab: [820, 1340, 560], wraith: [1000, 1120, 480] }[s.type];
      const mid = (s.type === 'colossus' || s.type === 'crab') && N === 3, order = mid ? [0, 1, .5][i] : f, bb = mid ? BACKS[3][[0, 2, 1][i]] : bk; // third limb of these sits in the middle
      const lift = s.type === 'crab' ? 35 : s.type === 'colossus' ? 20 : 0, dr = mid ? DROOP[[0, 2, 1][i]] : N === 2 ? DROOP[[0, 2][i]] : DROOP[i];
      return { H, i, c, box, jaw, eye, eyeG, maw, pts, res, chain, tints, back: [bb[0], bb[1] + lift], front: FRONT, base: [lerp(wide[0], wide[1], order), wide[2]], bow: s.type === 'hydra' ? 50 + 90 * order : -40 + 200 * order, droop: dr, size: s.size, x: bb[0], y: bb[1], kx: 0, ky: 0, kvx: 0, kvy: 0, active: 0, ko: 0, open: .1, charge: 0, frost: 0, hp: 0, max: 0 };
    });
    const hp = { 2: 5, 3: 4, 4: 3 }[N]; heads.forEach(h => { h.hp = h.max = hp; });
    return { ...s, root, heads, rigs: heads, core, gemArt,
      update(t, finale) { const br = Math.sin(t * 1.5); body.scale.set(1 + br * .008, 1 + br * .014); body.y = 520 + Math.sin(t * .9) * float; const p = Math.sin(t * (3 + finale * 5)); glow.alpha = .3 + finale * .5 + p * .15; core.scale.set(cs * (1 + finale * .25 + p * .03)); core.y = 475 + Math.sin(t * .9) * float; if (eyed) { core.x = 1016 + Math.sin(t * .7) * 5; core.scale.y *= t % 4.3 < .13 ? .15 : 1; } bits.forEach(f => f(t)); },
      destroy() { root.destroy({ children: true }); made.forEach(p => p.tex.destroy(true)); } };
  }
  return { spec, build };
})();
