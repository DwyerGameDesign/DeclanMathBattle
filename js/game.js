(async () => {
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const S = Art.sprite, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a);
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, out = t => 1 - (1 - t) ** 3, lin = t => t;

const app = new PIXI.Application(); window.app = app;
await app.init({ resizeTo: window, background: 0x10202c, antialias: true, resolution: Math.min(devicePixelRatio || 1, 2), autoDensity: true, preference: 'webgl' });
$('stage').appendChild(app.canvas);
await document.fonts.load('40px Lilita').catch(() => {});
const T = Art.build();

const any = a => a[Math.random() * a.length | 0];

/* ---------- scene ---------- */
const add = (parent, child, x = 0, y = 0) => { child.position.set(x, y); parent.addChild(child); return child; };
const layer = p => add(p, new PIXI.Container());
const sky = add(app.stage, S(T.sky)), dawn = add(app.stage, S(T.glow)); dawn.tint = 0xffc27a; dawn.blendMode = 'add'; dawn.alpha = 0;
const world = layer(app.stage), farL = layer(world), boss = layer(world), midL = layer(world), heroL = layer(world), fx = layer(world), top = layer(world);
const flashG = add(app.stage, new PIXI.Sprite(PIXI.Texture.WHITE)); flashG.alpha = 0;
[[330, 660, .8], [560, 640, .5], [1560, 690, .95], [-120, 680, 1]].forEach(([x, y, s]) => { const p = add(farL, S(T.spire), x, y); p.scale.set(s); p.alpha = .8; });
const clouds = [];
const cloud = (l, x, y, s, v, i, a = 1) => { const c = add(l, S(T.clouds[i]), x, y); c.scale.set(s); c.alpha = a; clouds.push({ c, v, x0: x, y0: y, ph: x }); };
for (let i = 0; i < 6; i++) cloud(farL, i * 430 - 400, 560 + (i % 2) * 50, 1, 7, i % 3, .9);

for (let i = 0; i < 6; i++) cloud(midL, i * 380 + 420, 770 + (i % 2) * 36, 1.05, -10, (i + 1) % 3);

add(heroL, S(T.ledge), 330, 600);
// Lower cloud banks, only visible on tall phone screens
for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) cloud(heroL, i * 420 + 170 + (r % 2) * 200, 1085 + r * 140, 1.1, r % 2 ? 8 : -8, (i + r) % 3);

/* ---------- the current boss (made in bosses.js) ---------- */
let hueNow = 0, B = null, heads = [], heart = null;
function loadBoss(n) {
  if (B) B.destroy(); B = Bosses.build(n); boss.addChild(B.root); heads = B.heads; heart = B.core;
  if (B.hue !== hueNow) { hueNow = B.hue; [T.sky, T.spire, ...T.clouds].forEach(p => Art.rehue(p, hueNow)); } Sound.tune(B.key, B.pitch);
  prizeGem.texture = B.gemArt.tex; $('bossname').textContent = B.name;
  $('bars').innerHTML = (B.solo ? heads.slice(0, 1) : heads).map(h => `<div class="bar" style="--c:${h.H.css}"><i></i></div>`).join(''); drawBars();
}
function placeHead(h, t, dt) {
  const p = h.i * 2.1, a = h.active, k = h.ko, b = h.back, d = h.droop, FRONT = h.front;
  h.kvx += (-h.kx * 120 - h.kvx * 11) * dt; h.kvy += (-h.ky * 120 - h.kvy * 11) * dt; h.kx += h.kvx * dt; h.ky += h.kvy * dt;
  const live = 1 - k * .85;
  h.x = lerp(lerp(b[0], FRONT[0], a), d[0], k) + Math.sin(t * 1.1 + p) * 20 * live + h.kx;
  h.y = lerp(lerp(b[1], FRONT[1], a), d[1], k) + Math.sin(t * 1.7 + p) * 15 * live + h.ky;
  if (h.lk) { h.x = lerp(h.x, h.lx, h.lk); h.y = lerp(h.y, h.ly, h.lk); }
  h.box.position.set(h.x, h.y); h.box.rotation = Math.sin(t * 1.3 + p) * .06 * live - h.kx * .0016 - k * .35 + h.open * .12; h.box.scale.set(lerp(.86, 1.08, a) * h.size);
  if (h.drop) h.jaw.y = h.jy + h.open * h.drop; else h.jaw.rotation = -h.open * .55 * (h.swing || 1); h.c.zIndex = k > .5 ? -1 : a * 5 + (h.i === 1 ? 0 : 1);
  h.maw.alpha = h.charge * (.75 + Math.sin(t * 18) * .2); h.maw.scale.set(1 + h.charge * 1.4);
  h.eye.visible = h.eyeG.visible = k < .5 && ((t * .9 + p) % 4 > .12); h.eyeG.alpha = .6 + Math.sin(t * 5 + p) * .2;
  const O = h.base, ex = h.x + 18, ey = h.y + 6, c1 = [O[0] + h.bow, O[1] - lerp(150, 210, k)], c2 = h.arc ? [ex + h.arc[0], ey + h.arc[1] * (1 - k)] : [ex + 215 - 60 * k, ey - 20 - 150 * k], n = h.pts.length - 1;
  h.pts.forEach((q, j) => { const u = j / n, v = 1 - u, w = Math.sin(t * 2.4 - u * 5 + p) * 9 * Math.sin(u * Math.PI) * live;
    q.set((v * v * v * O[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * ex) * h.res, (v * v * v * O[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * ey + w) * h.res); });
  h.chain.forEach((c, i) => { const q = h.pts[c.at], z = h.pts[Math.max(0, c.at - 1)]; c.position.set(q.x, q.y + (c.wisp ? Math.sin(t * 3 + i) * 12 : 0)); c.rotation = Math.atan2(q.y - z.y, q.x - z.x) + (i % 2 ? .3 : 0); c.scale.set(c.size); c.alpha = c.wisp ? .5 * (1 - k) : 1; });
}
const shade = h => { const g = lerp(255, 105, h.ko), f = h.frost; return Math.round(g * (1 - f * .5)) << 16 | Math.round(g * (1 - f * .12)) << 8 | Math.min(255, Math.round(g + 20)); };

/* ---------- hero ---------- */
const HOME = [330, 600], hero = add(heroL, new PIXI.Container(), ...HOME); hero.scale.set(1.2);
const scarfPts = Array.from({ length: 10 }, () => new PIXI.Point()), scarfBox = add(hero, new PIXI.Container(), -4, -88); scarfBox.scale.set(-.5, .5);
scarfBox.addChild(new PIXI.MeshRope({ texture: T.scarf.tex, points: scarfPts }));
const sword = add(hero, S(T.sword), 42, -58), torso = add(hero, S(T.hero)), face = add(hero, S(T.face), 2, -114), shield = add(hero, S(T.shield), 28, -48);
const swordGlow = add(sword, S(T.glow), 80, 0); swordGlow.blendMode = 'add'; swordGlow.tint = 0x8fefff; swordGlow.alpha = .35; swordGlow.scale.set(1.3, .6);
const guard = add(heroL, S(T.glow), HOME[0] + 60, HOME[1] - 70); guard.blendMode = 'add'; guard.tint = 0x7ff0e0; guard.alpha = 0; guard.scale.set(3.4);
const H = { sword: -.9, block: 0, air: 0, duck: 0 };

/* ---------- particles and effects ---------- */
const parts = [], pool = [];
function spark(x, y, o) {
  if (parts.length > 700) return;
  const kind = o.dab ? T.dab : T.glow; let s = pool.pop() || new PIXI.Sprite(); s.texture = kind.tex; s.anchor.set(.5); s.blendMode = o.flat ? 'normal' : 'add'; s.tint = o.color ?? 0xffffff; s.visible = true;
  if (!s.parent) fx.addChild(s); s.position.set(x, y);
  parts.push({ s, vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, drag: o.drag ?? 1.5, life: o.life, max: o.life, size: o.size || .3, grow: o.grow || 0, dab: o.dab, a: o.a ?? 1 });
}
function burst(x, y, colors, n, v, size = .35) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), q = rand(.2, 1) * v; spark(x, y, { vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * .2, g: v * 1.1, life: rand(.4, 1), size: size * rand(.5, 1.6), color: colors[i % colors.length], dab: i % 3 }); }
  spark(x, y, { life: .28, size: size * 11, grow: 5, color: colors[0] });
}
const bolts = add(fx, new PIXI.Graphics()); bolts.blendMode = 'add';
function bolt(x0, y0, x1, y1, col, w) { const n = 11, p = [[x0, y0]]; for (let i = 1; i < n; i++) { const t = i / n; p.push([lerp(x0, x1, t) + rand(-30, 30), lerp(y0, y1, t) + rand(-30, 30)]); } p.push([x1, y1]);
  [[w * 3, .25, col], [w, 1, 0xffffff]].forEach(([lw, al, c]) => { bolts.moveTo(...p[0]); p.slice(1).forEach(q => bolts.lineTo(...q)); bolts.stroke({ width: lw, color: c, alpha: al, join: 'round' }); }); }
let shakeV = 0, stopT = 0, zoom = 1, zoomTo = 1, pan = 0, panTo = 0, frameFx = null;
const shake = v => { shakeV = Math.max(shakeV, calm ? v * .15 : v); };
const flash = (a, c = 0xffffff) => { flashG.tint = c; flashG.alpha = calm ? a * .3 : a; };
function number(x, y, txt, col, size) {
  const n = new PIXI.Text({ text: txt, style: { fontFamily: 'Lilita', fontSize: size, fill: col, stroke: { color: 0x14202b, width: 12, join: 'round' } } }); n.anchor.set(.5); add(top, n, x, y);
  tween(1, t => { n.y = y - out(t) * 90; n.scale.set(t < .15 ? lerp(2, 1, t / .15) : 1); n.alpha = t > .7 ? (1 - t) / .3 : 1; }, lin).then(() => n.destroy());
}

/* ---------- clock ---------- */
let tweens = [], time = 0;
const tween = (dur, fn, e = ease) => new Promise(res => tweens.push({ t: 0, dur, fn, e, res }));
const wait = s => tween(s, () => {});
let base = 1, wx = 0, wy = 0;
function frame(real) {
  let dt = Math.min(real, .05); if (stopT > 0) { stopT -= dt; dt *= .06; } time += dt;
  for (const w of tweens.slice()) { w.t += dt; const k = Math.min(1, w.t / w.dur); w.fn(w.e(k)); if (k === 1) { tweens.splice(tweens.indexOf(w), 1); w.res(); } }
  const W = app.screen.width, Hh = app.screen.height;
  const c = Math.max(W / 1600, Hh / 900) * 1.1; sky.scale.set(c); sky.position.set((W - 1600 * c) / 2 + Math.sin(time * .12) * 20 * c, (Hh * .92 - 900 * c) / 2);
  dawn.position.set(W * .62, Hh * .4); dawn.scale.set(Math.max(W, Hh) / 50); flashG.width = W; flashG.height = Hh; flashG.alpha = Math.max(0, flashG.alpha - dt * 2.4);
  base = Math.min(W / 1240, Hh / 900); zoom += (zoomTo - zoom) * Math.min(1, dt * 4); shakeV *= Math.exp(-dt * 6);
  const s = base * zoom; world.scale.set(s); pan += ((W / Hh < 1.35 ? panTo : 0) - pan) * Math.min(1, dt * 5); wx = W / 2 - (800 - pan) * s; // narrow screens look toward the hero when he is attacked
  wy = Hh * (W < Hh ? .6 : .667) - 600 * s;
  world.position.set(wx + rand(-1, 1) * shakeV * base, wy + rand(-1, 1) * shakeV * base);
  clouds.forEach(q => { q.c.x = q.x0 + Math.sin(time * .07 + q.ph) * 70 * Math.sign(q.v); q.c.y = q.y0 + Math.sin(time * .6 + q.ph) * 7; });
  B.update(time, finale); if (clock) clock(dt);
  if (hp === 1 && running && !fallen) { beatT -= dt; if (beatT < 0) { beatT = 1; Sound.beat(); } }
  if (rage) { stormT -= dt; if (stormT < 0) { stormT = rand(4, 8); flash(.14, 0xffd0d0); const x = rand(700, 1500); bolt(x, -300, x + rand(-150, 150), 640, 0xffb0a0, 8); Sound.zap(); } }
  B.rigs.forEach(h => { placeHead(h, time, dt); const c = shade(h); if (h.last !== c) { h.last = c; h.tints.forEach(s => s.tint = c); }
    if (h.charge > .2 && Math.random() < .5) { const a = rand(0, TAU), m = mouth(h); spark(m[0] + Math.cos(a) * 90, m[1] + Math.sin(a) * 90, { vx: -Math.cos(a) * 200, vy: -Math.sin(a) * 200, life: .42, size: .22, color: h.H.color, drag: 0 }); } });
  if (prize.visible) { prize.y = 290 + Math.sin(time * 2) * 12; prize.rotation = Math.sin(time * 1.3) * .08; }
  hero.scale.set(1.2 * (1 + H.duck * .12), 1.2 * (1 - H.duck * .45));
  if (idle && $('hint').hidden) { shotT -= dt; if (shotT < 0) { shotT = rand(2.2, 4.2); shoot(); } }
  if (loot.visible) { rays.rotation += dt * .4; lootItem.y = Math.sin(time * 2) * 9; lootItem.rotation = -.6 + Math.sin(time * 1.4) * .07; }
  // hero pose
  const still = 1 - H.air; torso.scale.set(1, 1 + Math.sin(time * 4) * .015 * still); face.y = -114 + Math.sin(time * 4 - .5) * 2 * still; sword.rotation = H.sword + Math.sin(time * 2) * .05;
  shield.position.set(lerp(26, 42, H.block), lerp(-46, -62, H.block)); shield.scale.set(lerp(.85, 1.35, H.block));
  scarfPts.forEach((p, i) => p.set(i * 42, Math.sin(time * 7 - i * .75) * i * 5 + i * (6 - H.air * 10)));
  bolts.clear(); if (frameFx) frameFx(dt);
  if (Math.random() < .25) spark(rand(100, 1500), 700, { vx: rand(-30, 10), vy: rand(-90, -40), life: rand(2, 4), size: .09, color: 0xffb36b, drag: 0, a: .8 });
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= dt; if (p.life <= 0) { p.s.visible = false; pool.push(p.s); parts.splice(i, 1); continue; }
    const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.s.x += p.vx * dt; p.s.y += p.vy * dt; const k = p.life / p.max; p.size += p.grow * dt; p.s.scale.set(p.size * (p.grow ? 1 : k), p.size * (p.dab ? .6 : 1) * (p.grow ? 1 : k)); p.s.alpha = p.a * Math.min(1, k * 2); if (p.dab) p.s.rotation = Math.atan2(p.vy, p.vx); }
}
const mouth = h => h.mouth ? [h.x + h.mouth[0] * h.box.scale.x, h.y + h.mouth[1] * h.box.scale.x] : [h.x - 155 * h.box.scale.x, h.y + 28];

/* ---------- moves ---------- */
let finale = 0, idle = false, shotT = 2, clock = null, rage = false, stormT = 3, beatT = 0;
async function roar(h, p = 1) { Sound.roar(p); shake(16); tween(.2, t => h.open = lerp(.1, 1, t)); await wait(.9); await tween(.3, t => h.open = lerp(1, .1, t)); }
function strike(h, hits, big, label = gear.now.p) {
  Sound.hit(big); shake(big ? 34 : 18); flash(big ? .45 : .22, h.H.hot); stopT = big ? .14 : .08;
  h.kvx += big ? 1500 : 850; h.kvy -= big ? 500 : 260; burst(h.x - 70, h.y, [h.H.color, 0xffffff, 0xffe9a8], big ? 90 : 40, big ? 900 : 620, big ? .5 : .35);
  h.hp -= hits; if (h.hp < .01) h.hp = 0; number(h.x - 60, h.y - 120, String(label), big ? 0xffc83d : 0xffffff, big ? 130 : 88); drawBars();
  h.open = .9; tween(.7, t => h.open = lerp(.9, .1, t));
}
function slashAt(x, y, rot, size) { const s = add(fx, S(T.slash), x, y); s.blendMode = 'add'; tween(.26, t => { s.rotation = rot + t * .5; s.scale.set(size * (.7 + t * .5)); s.alpha = 1 - t * t; }, lin).then(() => s.destroy({ children: true })); }
// Mega finisher: leap in and slash with the weapon itself
async function leapAttack(h, hits) {
  const mega = true;
  Sound.whoosh(); H.air = 1; const tx = B.solo ? Math.min(h.x - 210, mouth(h)[0] - 60) : h.x - 210, ty = h.y + 100; zoomTo = 1.07;
  await tween(.36, t => { hero.x = lerp(HOME[0], tx, t); hero.y = lerp(HOME[1], ty, t) - Math.sin(t * Math.PI) * 130; H.sword = lerp(-.9, -2.7, t); if (Math.random() < .8) spark(hero.x - 20, hero.y - 60, { life: .4, size: .5, color: 0x8fefff }); });
  const cuts = mega ? 3 : 1;
  for (let i = 0; i < cuts; i++) { Sound.slash(); slashAt(h.x - 110, h.y + 10, [-.5, .8, -.1][i], mega ? 1.35 : 1); await tween(.09, t => H.sword = lerp(-2.7, .9, t), lin);
    if (i < cuts - 1) { h.kvx += 400; shake(10); burst(h.x - 80, h.y, [h.H.color, 0xffffff], 18, 500); await wait(.1); } }
  strike(h, hits, mega); await wait(.12);
  const x = hero.x, y = hero.y; await tween(.42, t => { hero.x = lerp(x, HOME[0], t); hero.y = lerp(y, HOME[1], t) - Math.sin(t * Math.PI) * 90; H.sword = lerp(.9, -.9, t); }); H.air = 0; zoomTo = 1; shake(4);
}
// One beam that can be re-aimed every frame
function makeBeam(color, hot = .8) {
  const b = add(fx, new PIXI.Container()), lay = [[1.5, color, .55], [1, color, .9], [.4, 0xffffff, hot]].map(([w, c, a]) => { const s = add(b, new PIXI.Sprite(T.beam.tex)); s.anchor.set(0, .5); s.tint = c; s.alpha = a; s.blendMode = 'add'; s.w = w; return s; });
  return { aim(p, q, w) { const dx = q[0] - p[0], dy = q[1] - p[1]; b.position.set(...p); b.rotation = Math.atan2(dy, dx); lay.forEach(s => { s.width = Math.max(1, Math.hypot(dx, dy)); s.height = Math.max(.01, 90 * s.w * w * rand(.85, 1.15)); }); }, end: () => b.destroy({ children: true }) };
}

/* The five powers. Each one ends by calling hit(). */
const tip = () => [hero.x + 146, hero.y - 187], spot = h => [h.x - 90, h.y + 10];
async function gather(color, dur) {
  Sound.charge(); const ball = add(fx, S(T.glow), ...tip()); ball.blendMode = 'add'; ball.tint = color;
  frameFx = () => { const a = rand(0, TAU), p = tip(); for (let i = 0; i < 2; i++) spark(p[0] + Math.cos(a + i) * 130, p[1] + Math.sin(a + i) * 130, { vx: -Math.cos(a + i) * 380, vy: -Math.sin(a + i) * 380, life: .32, size: .3, color, drag: 0, dab: 1 }); };
  await tween(dur, t => ball.scale.set(.3 + t * 2.4 + Math.sin(time * 40) * .12)); frameFx = null; return ball;
}
const POWERS = {
  fire: { color: 0xff8a3a, async go(h, hit) {
    const ball = await gather(0xff8a3a, .5), a = tip(); Sound.fire(); let p = a;
    frameFx = () => { for (let i = 0; i < 7; i++) spark(p[0] + rand(-26, 26), p[1] + rand(-26, 26), { vx: rand(-220, -40), vy: rand(-130, 70), life: rand(.3, .7), size: rand(.6, 1.5), color: [0xff5a14, 0xff7a24, 0xffa63c][i % 3], a: .26 }); };
    await tween(.42, t => { const b = spot(h); p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * 90]; ball.position.set(...p); ball.scale.set(2); }, t => t * t);
    frameFx = null; ball.destroy({ children: true }); hit(); burst(...spot(h), [0xff6a1f, 0xffd36b, 0xff9a3c], 60, 700, .8);
  } },
  ice: { color: 0x8fe6ff, async go(h, hit) {
    const ball = await gather(0x8fe6ff, .4); ball.destroy({ children: true }); const shots = [];
    for (let i = 0; i < 6; i++) { const s = add(fx, new PIXI.Graphics().moveTo(52, 0).lineTo(6, -13).lineTo(-34, 0).lineTo(6, 13).closePath().fill(0xbff2ff).stroke({ width: 4, color: 0x14506e })), x = hero.x - 60 + i * 52, y = hero.y - 235 - Math.sin(i / 5 * Math.PI) * 60;
      s.position.set(x, y); s.scale.set(0); Sound.ice(i); tween(.15, t => s.scale.set(t)); shots.push([s, x, y]); await wait(.06); }
    await Promise.all(shots.map(async ([s, x, y], i) => { await wait(i * .07); const dy = rand(-45, 45);
      await tween(.24, t => { const b = spot(h); s.position.set(lerp(x, b[0], t), lerp(y, b[1] + dy, t)); s.rotation = Math.atan2(b[1] + dy - y, b[0] - x); }, t => t * t);
      s.destroy(); burst(h.x - 80, h.y + dy, [0xffffff, 0x8fe6ff], 10, 420, .3); h.kvx += 120; Sound.ice(i + 3); }));
    hit(); const ice = add(fx, new PIXI.Graphics()); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = rand(70, 120); ice.moveTo(Math.cos(a - .22) * 46, Math.sin(a - .22) * 34).lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * .8).lineTo(Math.cos(a + .22) * 46, Math.sin(a + .22) * 34).closePath().fill({ color: 0xc4f3ff, alpha: .75 }).stroke({ width: 3, color: 0x14506e }); }
    tween(1.1, t => { h.frost = t < .75 ? 1 : (1 - t) * 4; ice.position.set(h.x - 70, h.y); ice.scale.set(Math.min(1, t * 9)); ice.alpha = h.frost; }, lin).then(() => { ice.destroy(); h.frost = 0; });
  } },
  bolt: { color: 0xffe14a, async go(h, hit) {
    const ball = await gather(0xffe14a, .45); ball.destroy({ children: true });
    for (let i = 0; i < 3; i++) { const dx = rand(-160, 160); Sound.zap(); flash(.12, 0xfff3b0); shake(12); h.kvx += 180; burst(...spot(h), [0xffe14a, 0xffffff], 16, 520);
      frameFx = () => { const b = spot(h); bolt(b[0] + dx, -260, ...b, 0xffe14a, i === 2 ? 14 : 8); if (i === 2) bolt(...tip(), ...b, 0xffe14a, 6); }; if (i === 2) hit(); await wait(i === 2 ? .3 : .13); frameFx = null; await wait(.06); }
  } },
  boom: { color: 0xb392f0, async go(h, hit) {
    Sound.whoosh(); H.air = 1; await tween(.42, t => { hero.y = HOME[1] - Math.sin(t * Math.PI) * 190; H.sword = lerp(-2.2, .7, t); }, lin); hero.y = HOME[1]; H.air = 0;
    Sound.boom(); shake(24); burst(hero.x + 90, hero.y, [0xb392f0, 0xffffff], 26, 480); let k = 0;
    frameFx = dt => { k += dt / .5; const b = spot(h); for (let i = 0; i < 5; i++) { const u = k - i * .13; if (u < 0 || u > 1) continue; const x = lerp(hero.x + 80, b[0], u), y = lerp(hero.y - 60, b[1], u); bolts.ellipse(x, y, 34 + u * 46, 60 + u * 90).stroke({ width: 13 - i * 1.5, color: i % 2 ? 0xffffff : 0xb392f0, alpha: .85 - u * .3 }); } };
    await wait(.5); hit(); await wait(.25); frameFx = null; tween(.3, t => H.sword = lerp(.7, -.9, t));
  } },
  wind: { color: 0x9df0b4, async go(h, hit) {
    const ball = await gather(0x9df0b4, .4); ball.destroy({ children: true }); Sound.wind(); let k = 0;
    frameFx = dt => { k += dt; const u = Math.min(1, k / .45), b = spot(h), x = lerp(hero.x + 120, b[0], u), y = lerp(hero.y, b[1] + 150, u);
      for (let i = 0; i < 9; i++) { const v = i / 8, r = 18 + v * 95, a = time * 15 + i * .9; bolts.ellipse(x + Math.sin(time * 9 + v * 4) * 16, y - v * 290, r, r * .3).stroke({ width: 7, color: i % 2 ? 0xf0ffe6 : 0x7fe0a0, alpha: .6 }); spark(x + Math.cos(a) * r, y - v * 290 + Math.sin(a) * r * .3, { vx: -Math.sin(a) * 260, vy: -90, life: .35, size: .4, color: 0x9df0b4, dab: 1 }); }
      if (u === 1) { h.kvx += Math.cos(time * 28) * 130; } shake(7); };
    await wait(.95); hit(); await wait(.12); frameFx = null;
  } },
};
const WEAK = ['ice', 'bolt', 'boom']; // by the kind of breath: flame, water, lightning
async function attack(h, el, mega) {
  const hits = Math.max(.67, gear.now.p / gear.best), soft = el === WEAK[h.H.kind]; zoomTo = 1.05;
  await POWERS[el].go(h, () => { strike(h, soft ? hits * 1.5 : hits, true); if (soft) { number(h.x - 40, h.y + 110, 'Super hit!', 0xffc83d, 84); Sound.star(); h.known = true; } }); zoomTo = 1;
  if (mega) { await wait(.25); await leapAttack(h, hits); }
}

// While he thinks about an attack the boss peppers the cliff edge. These never touch him; the real attacks are in DEFENSE.
async function shoot() {
  const h = any(heads.filter(h => h.ko < .1 && (!B.solo || h.H === B.rigs[0].H))); if (!h) return; const to = [rand(520, 575), rand(660, 720)];
  await tween(.35, t => h.open = lerp(.1, .85, t)); Sound.spit(); const a = mouth(h), ball = orb(a, h.H, 1.5);
  tween(.4, t => h.open = lerp(.85, .1, t)); await tween(.75, t => { ball.position.set(lerp(a[0], to[0], t), lerp(a[1], to[1], t) - Math.sin(t * Math.PI) * 40); trail(ball, h.H); }, lin);
  ball.destroy({ children: true }); Sound.pop(); shake(7); burst(...to, [h.H.color, 0xffffff], 22, 420, .4); rubble(...to);
}
function orb(at, E, size) { const ball = add(fx, S(T.glow), ...at), core = add(ball, S(T.glow)); ball.art.tint = E.color; ball.art.blendMode = core.art.blendMode = 'add'; core.scale.set(.5); ball.scale.set(size); return ball; }
function trail(ball, E) { if (E.kind === 2) bolt(ball.x, ball.y, ball.x + rand(50, 110), ball.y - rand(20, 70), E.color, 3); spark(ball.x, ball.y, { vx: rand(20, 140), vy: rand(-80, 30), life: .4, size: rand(.5, 1), color: E.color, a: .7, dab: E.kind === 1 }); }
function rubble(x, y) { for (let i = 0; i < 9; i++) spark(x, y, { vx: rand(-220, 260), vy: rand(-420, -120), g: 1000, life: rand(.5, 1), size: rand(.3, .6), color: 0x5a6d84, flat: 1, dab: 1 }); }

/* ---------- weapons ---------- */
const SHAPES = ['Sword', 'Axe', 'Hammer', 'Spear', 'Saber'], NAMES = { fire: ['Ember', 'Lava', 'Blaze'], ice: ['Frost', 'Icicle', 'Blizzard'], bolt: ['Spark', 'Zap', 'Volt'], boom: ['Thunder', 'Quake', 'Rumble'], wind: ['Gust', 'Whirlwind', 'Cyclone'] };
const gear = { list: [{ s: 'Sword', e: 'steel', n: 'Knight Sword', p: 5 }], on: 0, get now() { return this.list[this.on]; }, get best() { return Math.max(...this.list.map(w => w.p)); } };
try { const d = JSON.parse(localStorage.gear); if (d.list.length && d.list[d.on] && d.list.every(w => SHAPES.includes(w.s) && w.p > 0 && (w.e === 'steel' || NAMES[w.e]))) { gear.list = d.list; gear.on = d.on; } } catch {}
const save = () => { try { localStorage.gear = JSON.stringify({ list: gear.list, on: gear.on }); } catch {} };
function hold() { // put the chosen weapon in the hero's hand
  const w = gear.now, p = Art.weapon(w.s, w.e), a = sword.art; a.texture = p.tex; a.anchor.set(p.ax, p.ay); a.scale.set(1 / p.res); swordGlow.tint = POWERS[w.e]?.color ?? 0x8fefff;
  $('weapon').innerHTML = icon(w) + `<b>${w.p}</b>`; $('weapon').setAttribute('aria-label', `${w.n}, power ${w.p}`);
  document.querySelectorAll('.shelf').forEach(el => { el.hidden = gear.list.length < 2; el.innerHTML = gear.list.map((w, i) => `<button class="slot${i === gear.on ? ' on' : ''}" data-i="${i}" aria-pressed="${i === gear.on}" aria-label="${w.n}, power ${w.p}">${icon(w)}<b>${w.p}</b></button>`).reverse().join(''); });
}
const urls = {}, icon = w => `<img alt="" src="${urls[w.s + w.e] ??= Art.weapon(w.s, w.e).canvas.toDataURL()}">`;
document.querySelectorAll('.shelf').forEach(el => el.onclick = e => { const b = e.target.closest('.slot'); if (!b) return; gear.on = +b.dataset.i; save(); hold(); Sound.init(); Sound.star(); });
function newWeapon() {
  const old = gear.list.at(-1); let s, e; do { s = any(SHAPES); e = any(Object.keys(NAMES)); } while (s === old.s || e === old.e);
  const w = { s, e, n: `${any(NAMES[e])} ${s}`, p: gear.best + 3 + Math.floor(Math.random() * 6) }; gear.list.push(w); gear.on = gear.list.length - 1; save(); return w;
}
const loot = add(top, new PIXI.Container(), 800, 250), rays = add(loot, new PIXI.Graphics()), lootGlow = add(loot, S(T.glow)), lootItem = add(loot, new PIXI.Container()); loot.visible = false; rays.blendMode = lootGlow.blendMode = 'add'; lootGlow.scale.set(6);
const lootNum = add(loot, new PIXI.Text({ text: '', style: { fontFamily: 'Lilita', fontSize: 170, fill: 0xffc83d, stroke: { color: 0x14202b, width: 18, join: 'round' } } }), 300, 20); lootNum.anchor.set(.5);
async function showLoot(w) {
  const c = POWERS[w.e].color; rays.clear(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rays.moveTo(0, 0).lineTo(Math.cos(a - .11) * 420, Math.sin(a - .11) * 420).lineTo(Math.cos(a + .11) * 420, Math.sin(a + .11) * 420).closePath().fill({ color: c, alpha: .22 }); }
  lootGlow.tint = c; lootItem.removeChildren(); const s = add(lootItem, S(Art.weapon(w.s, w.e))); s.pivot.set(66, 0); s.scale.set(2.1); lootNum.text = ''; loot.visible = true; Sound.loot(); flash(.35, c); burst(800, 250, [c, 0xffffff, 0xffc83d], 90, 950, .5);
  await tween(.5, t => { lootItem.scale.set(t * (1 + Math.sin(t * Math.PI) * .5)); rays.scale.set(t); lootGlow.scale.set(t * 6); }, out); await wait(.4);
  let n = 0; await tween(1.2, t => { const v = Math.max(1, Math.round(w.p * t)); if (v !== n) { n = v; lootNum.text = v; Sound.count(1 + Math.round(t * 14)); } }, lin);
  Sound.star(); shake(8); burst(1050, 250, [0xffc83d, 0xffffff], 40, 600); await tween(.35, t => lootNum.scale.set(1 + Math.sin(t * Math.PI) * .45), lin);
}
/* ---------- hearts and food ---------- */
const HEARTS = 5, FOOD = { apple: ['Apple', 1], meat: ['Drumstick', 2], cake: ['Cake', 5] };
let running = false, hp = HEARTS, food = [], fairy = true, fallen = false, eating = false, streak = 0, dodges = 0, bag = [], seen = {};
const pic = {}, picture = k => pic[k] ??= T[k].canvas.toDataURL();
function drawHearts(from = hp) {
  $('hearts').innerHTML = Array.from({ length: HEARTS }, (_, i) => `<img alt="" src="${picture('heart')}" class="${i < hp ? i >= from ? 'gain' : '' : i < from ? 'gone lost' : 'gone'}">`).join('');
  $('hearts').setAttribute('aria-label', `${hp} of ${HEARTS} hearts`); $('danger').hidden = hp > 1 || !running; drawFood();
}
function drawFood() {
  $('food').innerHTML = food.map((k, i) => `<button class="food" data-i="${i}" aria-label="Eat ${FOOD[k][0]}, heals ${FOOD[k][1]}"${hp < HEARTS ? '' : ' disabled'}><img alt="" src="${picture(k)}"><b>+${FOOD[k][1]}</b></button>`).join('');
  $('food').classList.toggle('hungry', hp <= 2);
}
function newHero() { hp = HEARTS; food = ['apple', 'meat']; fairy = true; fallen = eating = false; streak = dodges = 0; bag = []; seen = {}; hero.rotation = 0; hero.tint = 0xffffff; hero.position.set(...HOME); drawHearts(); }
$('food').onclick = e => { const b = e.target.closest('.food'); if (b && idle && !eating && hp < HEARTS) eat(+b.dataset.i); };
async function eat(i) { // three bites, then the hearts fill one at a time
  eating = true; const k = food.splice(i, 1)[0]; drawFood(); const s = add(heroL, S(T[k]), hero.x + 74, hero.y - 128); s.scale.set(0); Sound.star(); await tween(.2, t => s.scale.set(t * .9));
  for (let j = 0; j < 3; j++) { Sound.chomp(); for (let c = 0; c < 6; c++) spark(s.x - 10, s.y, { vx: rand(-120, 160), vy: rand(-200, -20), g: 800, life: .5, size: .22, color: 0xffd9a0, flat: 1, dab: 1 }); const a = s.x; await tween(.2, t => { s.x = a - t * 9; s.scale.set(.9 - (j + t) * .27); H.sword = -.9 - Math.sin(t * Math.PI) * .25; }); }
  s.destroy({ children: true });
  for (let n = 0; n < FOOD[k][1] && hp < HEARTS; n++) { hp++; drawHearts(hp - 1); Sound.count(hp * 2 + 3); burst(hero.x, hero.y - 110, [0xff7a8a, 0xffffff], 10, 260, .3); await wait(.2); }
  eating = false;
}
async function giveFood(k, from) {
  if (food.length >= 4) return; const s = add(top, S(T[k]), ...from), x = from[0], y = from[1]; Sound.star();
  await tween(.45, t => { s.scale.set(1.5 * t); s.position.set(lerp(x, 760, t), lerp(y, 300, t)); }, out); await wait(.35); const to = [(70 - wx) / base, (140 - wy) / base];
  await tween(.45, t => { s.position.set(lerp(760, to[0], t), lerp(300, to[1], t)); s.scale.set(1.5 - t * .8); }); s.destroy({ children: true }); food.push(k); Sound.good(); drawFood();
}
async function hurt(n) {
  const was = hp; hp = Math.max(0, hp - n); streak = 0; drawHearts(was); Sound.hurt(); shake(38); flash(.32, 0xff2030); stopT = .13; number(Math.max(390, hero.x), hero.y - 230, 'Ouch!', 0xff6a6a, 90);
  burst(hero.x, hero.y - 90, [0xff5a5a, 0xffffff], 26, 560); const x = hero.x;
  await tween(.6, t => { hero.x = x - Math.sin(t * Math.PI) * 60; hero.rotation = -Math.sin(t * Math.PI) * .45; hero.tint = Math.floor(t * 9) % 2 ? 0xffffff : 0xff7070; }, lin); hero.tint = 0xffffff; hero.rotation = 0;
}
// Out of hearts. The first time a fairy helps him up; after that he restarts this part of the boss.
async function knockedOut(h) {
  fallen = true; panTo = 130; $('danger').hidden = true; panel(false); Sound.music(-1); Sound.ko(); await tween(.5, t => { hero.rotation = -1.45 * t; hero.y = HOME[1] - 16 * t; }); await wait(.5);
  if (fairy) {
    fairy = false; const f = add(top, S(T.glow), hero.x + 500, 100); f.art.tint = 0xffb0e0; f.blendMode = 'add'; Sound.revive();
    frameFx = () => { const x = hero.x - 60 + Math.cos(time * 2.4) * 90, y = hero.y - 130 + Math.sin(time * 3.1) * 40; f.x += (x - f.x) * .07; f.y += (y - f.y) * .07; f.scale.set(1.2 + Math.sin(time * 12) * .2); spark(f.x, f.y, { vy: 60, life: .7, size: .25, color: 0xffd0f0, dab: 1 }); };
    await banner('Get up!', 1.1, 'A fairy came to help', '#ffb0e0'); panel(true); await ask(Quiz.next(0), null); panel(false); frameFx = null;
    Sound.revive(); burst(hero.x, hero.y - 80, [0xffb0e0, 0xffffff, 0xffc83d], 60, 700, .5); tween(.4, t => f.alpha = 1 - t).then(() => f.destroy({ children: true })); hp = 3;
  } else {
    $('losetext').textContent = B.solo ? `${B.name} is still standing.` : `${B.name} has ${heads.filter(q => q.hp > 0).length > 1 ? heads.filter(q => q.hp > 0).length + ' parts' : 'just a little power'} left.`; $('lose').hidden = false; $('hud').hidden = true;
    await new Promise(res => $('retry').onclick = res); $('lose').hidden = true; $('hud').hidden = false; $('retry').onclick = null;
    hp = HEARTS; food = ['apple', 'meat']; fairy = true; Quiz.pace(2); if (h) { h.hp = h.max; drawBars(); } Sound.revive();
  }
  drawHearts(0); Sound.music(h ? h.i : 2); await tween(.4, t => { hero.rotation = -1.45 * (1 - t); hero.y = HOME[1] - 16 * (1 - t); }); hero.rotation = 0; hero.y = HOME[1]; fallen = false; panTo = 0;
}

/* ---------- defense: solve it to raise the shield, jump, duck or find the safe spot ---------- */
const MOVE = { shield: ['Shield!', '#7ff0e0'], jump: ['Jump!', '#9df0b4'], dodge: ['Dodge!', '#ffe14a'], duck: ['Duck!', '#ffb27a'] }, LANES = [-118, 0, 138];
const setRage = v => { rage = v; Sound.rage(v ? 26 : 0); const a = v ? 0 : 1, b = 1 - a; if (!!sky.rage !== v) tween(1.2, t => { const k = lerp(a, b, v ? t : 1 - t), g = Math.round(255 - 115 * (v ? t : 1 - t)); sky.tint = 255 << 16 | g << 8 | g; }); sky.rage = v; };
const panel = on => { $('panel').hidden = !on; $('panel').style.visibility = ''; };
function addStar() { if (stars < STARS) stars++; Sound.star(); drawStars(); }

// Each returns step(u), run while he thinks (u goes 0 to 1), and end(ok, choice), which plays the result.
const DEFENSE = {
  shield(h) { // breath attack
    const ball = orb(mouth(h), h.H, .1);
    return { step(u) { h.open = .25 + u * .5; h.charge = .3 + u; shake(u * 6); const m = mouth(h); ball.position.set(m[0] - 20, m[1] + 10); ball.scale.set(.6 + u * 3.6 + Math.sin(time * 30) * .12 * (1 + u)); if (h.H.kind === 2 && Math.random() < .3 + u) bolt(ball.x, ball.y, ball.x + rand(-170, 170), ball.y + rand(-150, 150), h.H.color, 3); },
      async end(ok) {
        tween(.5, t => ball.alpha = 1 - t).then(() => ball.destroy({ children: true }));
        if (ok) await tween(.15, t => { H.block = t; guard.alpha = t * .8; }); h.open = 1; Sound.breath(h.H.kind); if (ok) Sound.block(); let z = 0, hit = null;
        frameFx = dt => { const m = mouth(h), q = [HOME[0] + (ok ? 95 : 10), HOME[1] - 90], a = Math.atan2(q[1] - m[1], q[0] - m[0]); shake(7); z += dt;
          if (h.H.kind === 2) { bolt(...m, ...q, h.H.color, 7); bolt(...m, ...q, 0xffffff, 3); }
          for (let i = 0; i < 6; i++) { const v = rand(900, 1150), s = a + rand(-.09, .09); spark(...m, { vx: Math.cos(s) * v, vy: Math.sin(s) * v, life: .42, drag: 0, size: rand(.6, 1.4), color: i ? h.H.color : h.H.hot, dab: h.H.kind === 1 && i % 2, a: .35 }); }
          if (ok && z > .25) for (let i = 0; i < 5; i++) spark(...q, { vx: rand(-60, 620), vy: rand(-800, -100), g: 900, life: .6, size: .4, color: h.H.color, dab: 1 });
          if (!ok && z > .3 && !hit) hit = hurt(1); };
        await wait(.75); frameFx = null; await hit; tween(.35, t => { H.block = ok ? 1 - t : 0; guard.alpha = ok ? (1 - t) * .8 : 0; h.open = lerp(1, .1, t); h.charge = 1 - t; }); await wait(.35);
      } };
  },
  jump(h) { // a spiked boulder rolls at his feet
    const a = mouth(h), G = 545, rock = add(fx, S(T.rock), ...a), aura = add(rock, S(T.glow)); aura.art.tint = h.H.color; aura.blendMode = 'add'; aura.alpha = .55; aura.scale.set(2.6); rock.scale.set(.4); Sound.spit(); let down = false;
    const dust = () => spark(rock.x + 30, G + 50, { vx: rand(40, 200), vy: rand(-140, -20), life: .5, size: rand(.4, .8), color: h.H.color, a: .6, dab: 1 });
    return { step(u) { const v = Math.min(1, u / .14), w = Math.max(0, (u - .14) / .86); h.open = 1 - v * .9; rock.scale.set(.4 + v * .55); rock.position.set(lerp(lerp(a[0], 960, v), 590, w), lerp(a[1], G, v * v) - Math.abs(Math.sin(w * 16)) * 30 * (1 - w)); rock.rotation = -time * (4 + w * 5); if (v === 1) { if (!down) { down = true; shake(16); Sound.pop(); } dust(); } },
      async end(ok) {
        const x = rock.x, y = rock.y, roll = to => t => { rock.x = to[0] + (to[1] - to[0]) * t; rock.y = G; rock.rotation -= .2; dust(); };
        rock.scale.set(.95); await tween(Math.max(.08, (x - 560) / 1400), t => { roll([x, 560])(t); rock.y = lerp(y, G, t); }, lin);
        if (ok) { Sound.jump(); H.air = 1; hero.pivot.y = -70; await tween(.66, t => { roll([560, 90])(t); hero.y = HOME[1] - 84 - Math.sin(t * Math.PI) * 235; hero.rotation = ease(t) * TAU; }, lin); hero.pivot.y = hero.rotation = H.air = 0; hero.y = HOME[1]; Sound.pop(); shake(6); tween(.4, roll([90, -330]), lin).then(() => rock.destroy({ children: true })); }
        else { await tween(.14, roll([560, 400]), lin); burst(rock.x, rock.y, [h.H.color, 0xffffff], 40, 700); rubble(rock.x, rock.y); rock.destroy({ children: true }); await hurt(1); }
      } };
  },
  dodge(h, opts, safe) { // three fireballs come down; the right answer marks the safe spot
    const g = add(heroL, new PIXI.Graphics()), tags = opts.map((n, i) => { const x = new PIXI.Text({ text: String(n), style: { fontFamily: 'Lilita', fontSize: 64, fill: 0xffffff, stroke: { color: 0x14202b, width: 11, join: 'round' } } }); x.anchor.set(.5); return add(top, x, HOME[0] + LANES[i], 345); });
    const a = mouth(h), balls = LANES.map(() => orb(a, h.H, .1)); Sound.fire();
    return { step(u) { h.open = Math.max(.1, 1 - u * 6); g.clear(); LANES.forEach((x, i) => { const r = 24 + u * 34 + Math.sin(time * 9) * 4; g.ellipse(HOME[0] + x, HOME[1] + 6, r, r * .32).fill({ color: 0xff3a2a, alpha: .25 + u * .4 }).stroke({ width: 5, color: 0xffe08a, alpha: .9 }); tags[i].y = 345 + Math.sin(time * 4 + i) * 6;
        const v = Math.min(1, u / .16), b = balls[i], y = 60 + 185 * (u - .16) / .84; b.position.set(lerp(a[0], HOME[0] + x, v), v < 1 ? lerp(a[1], 60, v) - Math.sin(v * Math.PI) * 160 : y); b.scale.set(1 + u * 1.5 + Math.sin(time * 20 + i) * .1); trail(b, h.H); }); },
      async end(ok, i) {
        if (i < 0) i = safe === 1 ? 0 : 1; const x = HOME[0] + LANES[i]; g.clear(); g.ellipse(HOME[0] + LANES[safe], HOME[1] + 6, 60, 19).fill({ color: 0x7ef06a, alpha: .5 }).stroke({ width: 6, color: 0xd6ffb0 }); tags.forEach((q, j) => q.alpha = j === safe ? 1 : .35);
        if (i !== 1) { Sound.whoosh(); await tween(.2, t => { hero.x = lerp(HOME[0], x, t); hero.y = HOME[1] - Math.sin(t * Math.PI) * 40; hero.rotation = Math.sin(t * Math.PI) * (i ? .35 : -.35); spark(hero.x, hero.y - 60, { life: .3, size: .8, color: 0x8fefff, a: .5 }); }); hero.rotation = 0; }
        tween(.3, t => balls[safe].alpha = 1 - t).then(() => balls[safe].destroy({ children: true }));
        await Promise.all([0, 1, 2].filter(j => j !== safe).map(async (j, k) => { await wait(k * .1); const b = balls[j], tx = HOME[0] + LANES[j], x0 = b.x, y0 = b.y;
          await tween(.24, t => { b.position.set(lerp(x0, tx, t), lerp(y0, HOME[1] - 30, t)); trail(b, h.H); }, t => t * t); b.destroy({ children: true }); Sound.boom(); shake(24); burst(tx, HOME[1] - 20, [h.H.color, 0xffffff, 0xffc83d], 40, 700, .5); rubble(tx, HOME[1]); if (j === i) await hurt(1); }));
        await wait(.15); g.destroy(); tags.forEach(q => q.destroy()); const x1 = hero.x; await tween(.25, t => hero.x = lerp(x1, HOME[0], t));
      } };
  },
  duck(h) { // the head itself lunges
    h.lx = h.x; h.ly = h.y; h.lk = 0; const s = [h.x, h.y];
    return { step(u) { const v = Math.min(1, u * 5); h.lk = v; h.lx = lerp(s[0], 890 + (h.reach ? 60 : 0), v) + rand(-1, 1) * u * 9; h.ly = lerp(s[1], 250 + (h.reach ? 40 : 0), v) + rand(-1, 1) * u * 9; h.open = .15 + u * .5; h.charge = u * .5; },
      async end(ok) {
        const x = h.lx, y = h.ly, far = h.reach || [0, 0], to = ok ? [350 + far[0], 335 + far[1]] : [520 + far[0], 470 + far[1]]; h.lk = 1; Sound.roar(1.4); if (ok) tween(.7, t => H.duck = Math.min(1, Math.sin(t * Math.PI) * 1.6), lin);
        await tween(.3, t => { h.lx = lerp(x, to[0], t); h.ly = lerp(y, to[1], t); h.open = lerp(.6, 1, t); }, t => t * t); h.open = 0; Sound.chomp(); Sound.hit(false); shake(20); if (ok) await wait(.16); else await hurt(1);
        await tween(.4, t => { h.lk = 1 - t; h.open = .1 * t; }); h.lk = h.charge = 0;
      } };
  },
};
function timedPick(html, limit, step) { // resolves with [button or -1 when time ran out, part of the time used]
  return new Promise(res => { let t = 0, u = 0, tick = 0; const done = i => { clock = null; $('food').classList.remove('wait'); idle = false; [...$('choices').children].forEach(x => x.onclick = null); res([i, u]); };
    pick(html).then(done); idle = false; $('timer').hidden = false; $('food').classList.add('wait');
    clock = dt => { t += dt; u = Math.min(1, t / limit); step(u); $('timer').firstChild.style.transform = `scaleX(${1 - u})`; $('timer').className = u > .7 ? 'low' : u > .45 ? 'mid' : ''; if (u > .65 && (tick -= dt) < 0) { tick = .45; Sound.tick(); } if (u === 1) done(-1); }; });
}
async function counter(h) { // a perfect defense throws a star back at the boss
  const s = add(fx, S(T.glow), hero.x + 60, hero.y - 90); s.art.tint = 0xffc83d; s.blendMode = 'add'; Sound.slash(); tween(.3, t => H.sword = lerp(-.9, .8, Math.sin(t * Math.PI)));
  const x = s.x, y = s.y; await tween(.24, t => { const b = spot(h); s.position.set(lerp(x, b[0], t), lerp(y, b[1], t)); s.scale.set(2 + Math.sin(time * 50) * .4); spark(s.x, s.y, { life: .3, size: .6, color: 0xffe08a, dab: 1 }); }, t => t * t); s.destroy({ children: true }); slashAt(h.x - 90, h.y, .4, 1); strike(h, .5, false, 'Counter!');
}
async function defend(h, again) {
  if (!bag.length) bag = seen.duck ? shuffle(Object.keys(MOVE)) : ['shield', 'jump', 'dodge', 'duck']; const kind = bag.shift(), [word, color] = MOVE[kind], limit = Math.max(6, Quiz.limit - h.i) + (seen[kind] ? 0 : 3); seen[kind] = 1;
  const q = Quiz.quick(h.i), opts = Quiz.options(q), safe = opts.indexOf(q.ans); Quiz.asked++;
  Sound.alarm(); zoomTo = 1.05; panTo = 130; tween(.6, t => { h.charge = t * .3; h.open = t * .5; }); await banner(word, .8, again ? 'Double attack!' : '', color);
  const act = DEFENSE[kind](h, opts, safe), icons = kind === 'dodge' ? [ICON.left, '', ICON.right] : Array(3).fill('');
  $('question').innerHTML = `${q.text} = <b>?</b>`; $('mega').hidden = true; $('move').hidden = false; $('move').style.setProperty('--m', color); $('move').innerHTML = ICON[kind] + `<span>${word}</span>`; panel(true);
  const [i, u] = await timedPick(opts.map((n, j) => `<button class="choice guard">${j ? '' : icons[0]}<span>${n}</span>${j === 2 ? icons[2] : ''}</button>`).join(''), limit, act.step), ok = i === safe, perfect = ok && u < .5;
  $('choices').children[safe].classList.add('yes'); if (i >= 0 && !ok) $('choices').children[i].classList.add('bad'); $('question').innerHTML = `${q.text} = <b>${q.ans}</b>`; $('timer').hidden = true;
  if (ok) { Quiz.right++; Sound.good(); if (perfect) Quiz.pace(-.3); } else { Quiz.missed(q); Quiz.pace(i < 0 ? 2 : 1); }
  await act.end(ok, i); zoomTo = 1; h.charge = 0; h.open = .1;
  if (ok) { dodges++; streak++; number(hero.x + 30, hero.y - 230, perfect ? 'Perfect!' : 'Nice!', perfect ? 0xffc83d : 0xffffff, 84); if (perfect) { addStar(); await counter(h); } await wait(.3); } else await wait(1.1);
  panel(false); $('choices').innerHTML = ''; $('mega').hidden = false; $('move').hidden = true;
  if (hp <= 0) await knockedOut(h); panTo = 0; if (ok && streak % 3 === 0) await giveFood('apple', [hero.x, hero.y - 200]);
}
async function fizzle(h) { // wrong attack answer: the weapon sputters and the boss laughs
  Sound.spit(); const p = tip(); burst(...p, [0x9fb0bd, 0xffffff], 14, 260, .3); number(p[0], p[1] - 40, 'Miss!', 0xcfdbe4, 76); await tween(.3, t => H.sword = -.9 + Math.sin(t * Math.PI * 3) * .2, lin); Sound.roar(1.7); await tween(.5, t => h.open = .1 + Math.abs(Math.sin(t * Math.PI * 3)) * .5, lin); h.open = .1;
}
// The finish: his beam against the boss's beam. Every right answer pushes it back.
async function clash() {
  await tween(.8, t => finale = t); Sound.alarm(); await banner('Final clash!', 1.3, 'Push it back!', '#ffc83d'); zoomTo = 1.05; Sound.charge(); await tween(.5, t => H.sword = lerp(-.9, -.75, t)); Sound.beam();
  const mine = makeBeam(0xffc83d), theirs = makeBeam(B.coreColor, .45), glow = add(fx, S(T.glow)), core = add(fx, S(T.glow)); glow.blendMode = core.blendMode = 'add'; glow.art.tint = 0xffc83d; let goal = .42, at = .42, amp = 0, hum = 0, thinking = false, floor = 0;
  frameFx = dt => { amp = Math.min(1, amp + dt * 5); if (thinking) goal = Math.max(floor, goal - dt * .012); at += (goal - at) * Math.min(1, dt * 5); const p = tip(), q = [heart.x, heart.y], k = at + Math.sin(time * 31) * .006, m = [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
    mine.aim(p, m, amp * (.6 + at * .9)); theirs.aim(q, m, amp * (1.5 - at * .9)); glow.position.set(...m); core.position.set(...m); glow.scale.set(rand(2.6, 3.4) * amp); core.scale.set(rand(1, 1.5) * amp); shake(6);
    for (let i = 0; i < 3; i++) { const a = rand(0, TAU); spark(...m, { vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, g: 500, life: .5, size: .45, color: i % 2 ? 0xffc83d : B.coreColor, dab: 1 }); } if ((hum -= dt) < 0) { hum = .85; Sound.beam(); } };
  $('bars').innerHTML = '<div class="bar on" style="--c:#ffc83d"><i></i></div>'; const left = () => $('bars').firstChild.firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, (.95 - goal) / .53))})`; // the boss's last bar
  panel(true); $('mega').hidden = true;
  while (goal < .95) {
    const q = Quiz.retry.length ? Quiz.retry.shift().q : Quiz.quick(2), opts = Quiz.options(q); Quiz.asked++; $('question').innerHTML = `${q.text} = <b>?</b>`; const choice = pick(opts.map(n => `<button class="choice">${n}</button>`).join('')); floor = goal - .04; thinking = true; const i = await choice, ok = opts[i] === q.ans; thinking = false; while (eating) await wait(.05);
    $('choices').children[opts.indexOf(q.ans)].classList.add('yes'); $('question').innerHTML = `${q.text} = <b>${q.ans}</b>`;
    if (ok) { Quiz.right++; Sound.good(); Sound.hit(true); goal += .2; left(); shake(26); flash(.15, 0xffe9a8); await wait(.6); } else { $('choices').children[i].classList.add('bad'); Quiz.missed(q); goal -= .07; left(); Sound.roar(1.2); await wait(1.5); }
    if (goal <= .16) { goal = .4; left(); await hurt(1); if (hp <= 0) { const fxNow = frameFx; frameFx = null; mine.aim([0, 0], [0, 0], 0); theirs.aim([0, 0], [0, 0], 0); glow.scale.set(0); core.scale.set(0); await knockedOut(null); frameFx = fxNow; panel(true); $('mega').hidden = true; } }
  }
  panel(false); $('mega').hidden = false; goal = 1; left(); Sound.charge(); await wait(.4); Sound.hit(true); Sound.boom(); flash(.6, 0xfff0c0); stopT = .2; shake(44); burst(heart.x, heart.y, [B.coreColor, 0xffffff, 0xffc83d], 130, 1100, .6);
  await wait(.8); frameFx = null; [mine, theirs].forEach(b => b.end()); [glow, core].forEach(g => g.destroy({ children: true })); zoomTo = 1; tween(.3, t => H.sword = lerp(-.75, -.9, t));
}
async function faint(h) {
  h.charge = 0; Sound.roar(.8); shake(26); for (let i = 0; i < 3; i++) { burst(h.x - rand(-30, 90), h.y + rand(-50, 50), [h.H.color, 0xffffff], 40, 700, .5); await wait(.14); }
  await tween(.95, t => { h.ko = t; h.open = lerp(.9, .25, t); }); shake(20); Sound.hit(true); for (let i = 0; i < 22; i++) spark(h.x + rand(-170, 120), h.y + 60, { vx: rand(-260, 260), vy: rand(-170, -30), life: rand(.6, 1.2), size: rand(.8, 1.7), color: 0x8fb8b0, a: .35, flat: 1 });
}
// A one-headed giant switches to a new power partway down its health bar.
async function powerUp(h, last) {
  await wait(.3); B.stage(h.i); Sound.charge(); if (!last) banner(`${B.name} has a new power!`, 1.3);
  frameFx = () => { const a = rand(0, TAU); for (let i = 0; i < 3; i++) spark(h.x + Math.cos(a + i * 2) * 210, h.y + Math.sin(a + i * 2) * 190, { vx: -Math.cos(a + i * 2) * 420, vy: -Math.sin(a + i * 2) * 420, life: .45, size: .5, color: h.H.color, drag: 0, dab: 1 }); };
  await tween(.9, t => { h.charge = t * .8; h.open = .1 + t * .6; }); frameFx = null; h.charge = 0; flash(.25, h.H.hot); shake(24); burst(h.x, h.y, [h.H.color, 0xffffff], 50, 800, .5);
}

/* ---------- controls ---------- */
const ICON = {
  fire: '<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="#ff7a2e" stroke="#14202b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M25 3c3 9 15 13 15 26a16 16 0 0 1-32 0c0-7 4-10 6-16 4 2 5 5 5 8 4-4 7-9 6-18Z"/><path fill="#ffe08a" d="M24 25c2 5 7 7 7 12a7 7 0 0 1-14 0c0-5 5-7 7-12Z"/></g></svg>',
  ice: '<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="#8fe6ff" stroke="#14202b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="m24 2 9 16-9 28-9-28Z"/><path d="m8 14 8 10-3 18L3 26ZM40 14l-8 10 3 18 10-16Z"/></g></svg>',
  bolt: '<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="#ffe14a" stroke="#14202b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M28 2 8 27h13l-4 19 22-27H26Z"/></g></svg>',
  boom: '<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="#b392f0" stroke="#14202b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><circle cx="24" cy="24" r="21"/><circle cx="24" cy="24" r="13" fill="#e9dcff"/><circle cx="24" cy="24" r="5"/></g></svg>',
  wind: '<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="#7fe0a0" stroke="#14202b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M4 8h40l-5 8H9Z"/><path d="M10 19h28l-5 8H15Z"/><path d="M17 30h15l-4 6h-8Z"/><path d="m21 39 7 0-5 8Z"/></g></svg>',
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.500 3 4.500v7c0 5.500 4 9 9 11 5-2 9-5.500 9-11v-7Z"/></svg>',
  jump: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1 2 12h6v10h8V12h6Z"/></svg>',
  duck: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 23 2 12h6V2h8v10h6Z"/></svg>',
  dodge: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M1 12 8 4v5h8V4l7 8-7 8v-5H8v5Z"/></svg>',
  left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M1 12 12 2v6h10v8H12v6Z"/></svg>',
  right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23 12 12 2v6H2v8h10v6Z"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 7 7 .6-5.400 4.800 1.700 7.200L12 17.700 5.700 21.600l1.700-7.200L2 9.600 9 9Z"/></svg>',
  on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9ZM17 9q2 3 0 6M20 6q4 6 0 12"/></svg>',
  off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9ZM17 9l5 6M22 9l-5 6"/></svg>',
};
const LABEL = { fire: 'Fire', ice: 'Freeze', bolt: 'Lightning', boom: 'Thunder', wind: 'Tornado' };
const STARS = 4; let stars = 0;
const drawStars = () => { $('mega').innerHTML = Array.from({ length: STARS }, (_, i) => ICON.star.replace('<svg', `<svg class="${i < stars ? 'on' : ''}"`)).join(''); $('mega').classList.toggle('full', stars === STARS); };
const drawMute = () => $('mute').innerHTML = Sound.muted ? ICON.off : ICON.on;
$('mute').onclick = () => { Sound.toggle(); drawMute(); }; drawMute();
const drawBars = () => B.solo ? drawOneBar() : heads.forEach((h, i) => { const b = $('bars').children[i]; b.classList.toggle('on', h.active > 0 && h === heads.find(q => q.hp > 0)); b.firstChild.style.transform = `scaleX(${h.hp / h.max})`; });
function drawOneBar() { // a giant has a single bar covering all of its stages
  const b = $('bars').firstChild, sum = k => heads.reduce((n, h) => n + h[k], 0); b.classList.toggle('on', heads[0].active > 0 && sum('hp') > 0); b.firstChild.style.transform = `scaleX(${sum('hp') / sum('max')})`;
}
function pick(html) { // show buttons, resolve with the index pressed
  const c = $('choices'); c.innerHTML = html; const born = performance.now();
  return repick(born);
}
const repick = (born = performance.now()) => { idle = true; return new Promise(res => [...$('choices').children].forEach((b, i) => b.onclick = () => { if (performance.now() - born < 220) return; [...$('choices').children].forEach(x => x.onclick = null); idle = false; res(i); })); };
addEventListener('keydown', e => { const n = +e.key || { ArrowLeft: 1, ArrowUp: 2, ArrowDown: 2, ArrowRight: 3 }[$('timer').hidden ? '' : e.key]; if (n >= 1 && n <= 3 && !e.repeat) { const b = $('choices').children[n - 1]; if (b && !b.classList.contains('no')) b.click(); } });
async function banner(txt, s = 1.1, sub = '', color = '') { $('banner').hidden = true; $('banner').textContent = txt; $('banner').style.color = color; if (sub) $('banner').append(Object.assign(document.createElement('small'), { textContent: sub })); void $('banner').offsetWidth; $('banner').hidden = false; await wait(s); $('banner').hidden = true; }

async function showHint(q) { // count it out together
  const box = $('hint'), orb = (c, n) => `<div class="group">${`<div class="orb" style="--o:${c}"></div>`.repeat(n)}</div>`;
  box.innerHTML = q.op === '+' ? orb('#ffb03a', q.a) + orb('#6fe3ee', q.b) : orb('#ffb03a', q.a); box.hidden = false; const o = [...box.querySelectorAll('.orb')];
  if (q.op === '−') { await wait(.5); for (let i = 0; i < q.b; i++) { o[q.a - 1 - i].classList.add('gone'); Sound.tap(); await wait(.2); } await wait(.2); }
  for (let i = 0; i < (q.op === '+' ? q.a + q.b : q.ans); i++) { o[i].classList.add('lit'); o[i].textContent = i + 1; Sound.count(i + 1); await wait(q.ans > 10 ? .2 : .27); }
}
// Ask until it is right. Returns true if the first try was right.
async function ask(q, attacker) {
  const opts = Quiz.options(q); let first = true; Quiz.asked++; $('question').innerHTML = `${q.text} = <b>?</b>`;
  let i = await pick(opts.map(n => `<button class="choice">${n}</button>`).join(''));
  while (opts[i] !== q.ans) {
    if (first) Quiz.missed(q); first = false; $('choices').children[i].classList.add('no'); $('choices').style.opacity = .45;
    if (attacker) await fizzle(attacker); if ($('hint').hidden) await showHint(q);
    $('choices').style.opacity = 1; i = await repick();
  }
  if (first) Quiz.right++; Sound.good(); $('choices').children[i].classList.add('yes'); $('question').innerHTML = `${q.text} = <b>${q.ans}</b>`; await wait(.5);
  $('hint').hidden = true; $('choices').innerHTML = ''; return first;
}

/* ---------- the fight ---------- */
const prize = add(top, new PIXI.Container(), 830, 300), prizeGlow = add(prize, S(T.glow)); prizeGlow.tint = 0xffc83d; prizeGlow.blendMode = 'add'; prizeGlow.scale.set(5); const prizeBox = add(prize, S(T.glow)), prizeGem = prizeBox.art; prizeGem.scale.set(1 / 1.6); prize.visible = false;
async function fight() {
  if (running) return; running = true; Sound.init(); Quiz.reset(); stars = 0; finale = 0; drawStars(); setRage(false); newHero();
  heads.forEach(h => { h.hp = h.max; h.ko = h.active = h.charge = h.frost = h.lk = 0; h.open = .1; h.known = false; }); if (B.solo) B.stage(0); prize.visible = loot.visible = false; $('weapon').hidden = false; boss.alpha = 1; boss.y = 0; boss.visible = true; dawn.alpha = 0; drawBars();
  $('title').hidden = $('win').hidden = true; Sound.music(0); zoomTo = 1.12;
  if (!B.solo) heads.slice(1).forEach(h => roar(h, .9 + h.i * .15)); roar(heads[0], .8); await banner(B.name, 1.8, B.title); zoomTo = 1; $('bossbar').hidden = $('hud').hidden = false;
  for (const h of heads) {
    const last = h === heads.at(-1); Sound.music(h.i); if (B.solo && h.i) await powerUp(h, last); else await tween(.6, t => h.active = t); drawBars(); roar(h, 1 + h.i * .12); if (last) { setRage(true); await banner(`${B.name} is furious!`, 1.3, '', '#ff7a6a'); } else await wait(.6);
    if (h.i) await defend(h); // each new part opens with an attack
    while (h.hp > 0) {
      Quiz.turn++; panel(true); tween(.5, t => h.charge = t * .4); $('question').textContent = '';
      const weak = WEAK[h.H.kind], all = shuffle(Object.keys(POWERS).filter(k => k !== weak)), two = shuffle([Math.random() < .55 ? weak : all[1], all[0]]);
      const el = two[await pick(two.map(n => `<button class="choice attack ${n}${h.known && n === weak ? ' weak' : ''}">${ICON[n]}<span>${LABEL[n]}</span></button>`).join(''))]; Sound.tap();
      const good = await ask(Quiz.next(h.i), h); h.charge = 0;
      const mega = stars === STARS; if (mega) { stars = 0; drawStars(); banner('MEGA HIT!', .8); } else if (good) addStar(); panel(false);
      await attack(h, el, mega); await wait(.15);
      // The boss hits back, and later parts often attack twice in a row.
      if (h.hp > 0) await defend(h); if (h.hp > 0 && hp > 1 && h.i && Math.random() < (last ? .55 : .2) + (hp === HEARTS ? .3 : 0)) await defend(h, true);
    }
    panel(false); drawBars(); if (last || !B.solo) await faint(h); drawBars(); if (!last) await giveFood(h.i ? 'cake' : 'meat', [h.x, h.y]);
  }
  await clash();
  Sound.music(-1); Sound.roar(.6); $('bossbar').hidden = $('hud').hidden = true; setRage(false);
  frameFx = () => { for (let i = 0; i < 7; i++) spark(rand(760, 1450), rand(180, 660), { vx: rand(-60, 60), vy: rand(-320, -90), life: rand(.7, 1.5), size: rand(.3, .9), color: [0xffc83d, 0xff8a6a, 0x8fefff, 0xffffff][i % 4], drag: .3 }); shake(8); };
  await tween(2.1, t => { boss.alpha = 1 - t; boss.y = t * 60; dawn.alpha = t * .42; }); boss.visible = false; await wait(.3); frameFx = null; Sound.win(); prize.visible = true; tween(.6, t => prize.scale.set(t * 1.5));
  for (let j = 0; j < 2; j++) { burst(HOME[0] + 40, HOME[1] - 260, [0xffc83d, 0x8fefff, 0xff8a6a], 40, 600); await tween(.55, t => { hero.y = HOME[1] - Math.sin(t * Math.PI) * 110; H.sword = -1.5; }, lin); }
  const w = newWeapon(), rate = Quiz.right / Quiz.asked; Quiz.skill = Math.max(0, Math.min(6, Quiz.skill + (rate >= .85 ? 1 : rate < .6 ? -1 : 0))); if (quest.at === quest.top) quest.top++; quest.at = quest.top; saveQuest(); await banner('You won!', 1);
  for (let i = 0; i < 3; i++) { Sound.ice(i * 3); burst(830, prize.y, [B.coreColor, 0xffffff], 16, 380); shake(6 + i * 5); await tween(.28, t => prize.scale.set(1.5 + Math.sin(t * Math.PI) * .35 + i * .12)); }
  Sound.boom(); prize.visible = false; await showLoot(w); hold(); H.sword = -1.5; $('lootname').textContent = w.n; $('score').textContent = `${Quiz.right} right answers, ${dodges} attacks stopped`; $('tricky').textContent = Quiz.tricky.size ? 'To practice: ' + [...Quiz.tricky].join(',  ') : ''; $('win').hidden = false; running = false; $('again').disabled = true; $('again').textContent = 'Next boss'; await wait(.5); await showBoss(quest.at, true); $('again').disabled = false;
}
/* ---------- boss picker ---------- */
const quest = { top: Math.max(1, gear.list.length), at: 0, skill: 2 };
try { const d = JSON.parse(localStorage.quest); if (d.top >= 1) quest.top = Math.floor(d.top); Quiz.skill = Math.max(0, Math.min(6, d.skill | 0)); if (d.limit) Quiz.limit = Math.max(6, Math.min(20, +d.limit || 11)); } catch {}
quest.at = quest.top;
const saveQuest = () => { try { localStorage.quest = JSON.stringify({ top: quest.top, skill: Quiz.skill, limit: Quiz.limit }); } catch {} };
async function showBoss(n, hidden) {
  quest.at = n; loadBoss(n); const s = B; boss.visible = !hidden; boss.alpha = 1; boss.y = 0;
  $('vs').textContent = `${s.name}, ${s.title}`; $('num').textContent = `Boss ${n}`; $('prev').disabled = n <= 1; $('next').disabled = n >= quest.top;
}
async function reveal() { // the new boss rises out of the clouds
  loot.visible = prize.visible = false; dawn.alpha = 0; H.sword = -.9; $('win').hidden = true; $('title').hidden = false; boss.visible = true; shake(14); Sound.init(); Sound.boom(); Sound.roar(.9);
  await tween(1, t => { boss.y = (1 - t) * 620; if (Math.random() < .7) spark(rand(820, 1350), 690, { vx: rand(-200, 200), vy: rand(-260, -60), life: rand(.5, 1), size: rand(.8, 1.6), color: 0x8fb8b0, a: .35, flat: 1 }); }, out);
}
let busy = false; const once = f => async () => { if (busy || running) return; busy = true; try { await f(); } finally { busy = false; } };
$('prev').onclick = once(async () => { if (quest.at > 1) { await showBoss(quest.at - 1); await reveal(); } });
$('next').onclick = once(async () => { if (quest.at < quest.top) { await showBoss(quest.at + 1); await reveal(); } });
$('again').onclick = once(reveal);
$('start').onclick = () => { if (!busy) { H.sword = -.9; fight(); } };
await showBoss(quest.at); hold(); app.ticker.add(t => frame(t.deltaMS / 1000));
window.showBoss = n => { quest.top = Math.max(quest.top, n); return showBoss(n); };
$('start').disabled = false; $('start').textContent = 'Fight!';
})();
