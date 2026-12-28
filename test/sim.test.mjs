import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, move, K, BOSSES, BOOK, MAX_LV, CHAR_IDS, isBoss } from '../js/sim.js';
import { encode, newStill, RemoteView } from '../js/net.js';
import { blank, load, settle, buy, isOpen, resetUp } from '../js/meta.js';

const DT = 1 / 60;
// Basit bot: en yakın düşmanlardan kaçar, boncuklara gider.
function bot(s, p) {
  let ax = 0, ay = 0;
  for (const e of [...s.foes, ...s.shots.filter(b => b.k === K.guano || b.k === K.bullet)]) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, r = isBoss(e.k) ? 100 : 52;
    if (e.mode === 'aim' || e.mode === 'dive' || (e.k === K.ice && d < 230)) { const side = (e.id + (e.n || 0)) % 2 ? 1 : -1; if (d < 330) { ax += (-dy / d) * side * 4 + (dx / d); ay += (dx / d) * side * 4 + (dy / d); } }
    if (d < r) { ax += (dx / d) * (r / d) ; ay += (dy / d) * (r / d); }
  }
  let g = null, gd = 1e9;
  for (const o of [...s.gems, ...s.teas]) { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < gd) { gd = d; g = o; } }
  if (g) { ax += ((g.x - p.x) / (gd || 1)) * 0.9; ay += ((g.y - p.y) / (gd || 1)) * 0.9; }
  move(p, ax, ay, DT, s);
}
export function run(chars, seed, diff, up, max = 1200, map = process.env.MAP) {
  const s = new Sim(chars.map((ch, i) => ({ name: 'p' + i, ch, up })), seed, diff, map);
  const log = [];
  while (s.phase !== 'over' && s.t < max) {
    if (s.phase === 'level') { for (const p of s.live) if (!p.picked) s.pick(p.id, 0); continue; }
    for (const p of s.up) bot(s, p);
    const h = s.hurt; if (process.env.BALANCE && !s.dmgBy) { s.dmgBy = {}; s.hurt = function (p, d, e) { const was = p.hp; h.call(this, p, d, e); const k = Object.keys(K).find(n => K[n] === e?.k) || 'atış'; this.dmgBy[k] = (this.dmgBy[k] || 0) + Math.round(was - p.hp); }; }
    s.step(DT); s.fx.length = 0;
    if ((s.t / 60 | 0) >= log.length) log.push([s.level, s.foes.length, s.kills]);
  }
  return Object.assign(s, { log });
}

test('uzun tur: sayılar bozulmaz, martı 5. dakikada gelir', () => {
  const s = new Sim([{ name: 'a', ch: 'simitci' }], 1);
  s.players[0].max = s.players[0].hp = 1e9;
  let bossT = 0;
  for (let i = 0; i < 60 * 330 && s.phase !== 'over'; i++) {
    if (s.phase === 'level') s.pick(0, 0);
    bot(s, s.players[0]); s.step(DT); s.fx.length = 0;
    if (s.boss?.k === K.boss && !bossT) bossT = s.t;
  }
  assert.ok(Math.abs(bossT - 300) < 0.1);
  assert.ok([...s.foes, ...s.gems, ...s.players].every(o => Number.isFinite(o.x) && Number.isFinite(o.y)));
  assert.ok(s.players[0].w.simit <= MAX_LV && s.level > 5);
});

test('birleşme: tek kişide de, yan yana iki kişide de çalışır, uzaklaşınca durur', () => {
  const solo = new Sim([{ name: 'a', ch: 'simitci' }], 1);
  solo.players[0].w = { simit: 3, balik: 3 }; solo.step(DT);
  assert.equal(solo.players[0].fu, 1);
  const s = new Sim([{ name: 'a', ch: 'donerci' }, { name: 'b', ch: 'balikci' }], 1), [a, b] = s.players;
  a.w.bicak = 3; b.w.balik = 2; s.step(DT); assert.equal(a.fu, 0);
  b.w.balik = 3; s.step(DT); assert.equal(a.fu, 2);
  b.x += 300; s.step(DT); assert.equal(a.fu, 0);
});

test('seviye: online en çok 10 sn bekler, seçmeyene rastgele gelir', () => {
  const s = new Sim([{ name: 'a', ch: 'cayci' }, { name: 'b', ch: 'balikci' }], 3);
  s.xp = s.need; s.step(DT); assert.equal(s.phase, 'level');
  assert.ok(s.pick(0, 1)); assert.ok(!s.pick(0, 1)); assert.ok(!s.pick(1, 99));
  for (let i = 0; i < 9.5 * 60; i++) s.step(DT);
  assert.equal(s.phase, 'level');
  for (let i = 0; i < 60; i++) s.step(DT);
  assert.equal(s.phase, 'play');
});

test('XP barı ve düşman dalgası kişi sayısı kadar büyür, ayrılan düşülür', () => {
  const make = n => new Sim(CHAR_IDS.slice(0, n).map(ch => ({ name: ch, ch })), 3), wave = s => { s.t = 60.01; s.spawn = 1e9; s.spawnFoes(DT); return s.foes.length; };
  const need = make(1).need, base = wave(make(1));
  for (const n of [2, 3, 4]) { assert.equal(make(n).need, need * n); assert.equal(wave(make(n)), base * n); }
  const s = make(4); s.leave(3); assert.equal(s.need, need * 3);
});

test('düşen kalkar, herkes düşerse ya da ayrılırsa tur biter', () => {
  const s = new Sim([{ name: 'a', ch: 'cayci' }, { name: 'b', ch: 'balikci' }], 3), [a, b] = s.players;
  s.hurt(b, 999); assert.ok(b.down); assert.equal(s.phase, 'play');
  a.safe = 1e9; a.x = b.x; a.y = b.y;
  for (let i = 0; i < 3.2 * 60; i++) s.step(DT);
  assert.ok(!b.down && b.hp > 0);
  s.leave(1); assert.equal(s.phase, 'play');
  a.safe = 0; s.hurt(a, 999); assert.equal(s.phase, 'over'); assert.equal(s.won, false);
});

test('uzaktaki oyuncunun bozuk ya da hileli konumu geçmez', () => {
  const s = new Sim([{ name: 'a', ch: 'cayci' }, { name: 'b', ch: 'balikci' }], 3), b = s.players[1], x0 = b.x;
  s.remoteMove(1, NaN, 0, 0, 0, 1, 1, 0.05); s.remoteMove(1, '5', 0, 0, 0, 1, 1, 0.05); assert.equal(b.x, x0);
  s.remoteMove(1, 1e6, 0, 1, 0, 1, 1, 0.05); assert.ok(b.x < x0 + 40);
});

test('yeni silahlar vurur, zar seker, midye basınca patlar', () => {
  for (const k of ['zar', 'midye', 'marti', 'darbuka']) {
    const s = new Sim([{ name: 'a', ch: 'simitci' }], 5), p = s.players[0]; p.w = { [k]: 5 }; p.max = p.hp = 1e9;
    let hits = 0, seen = new Set();
    for (let i = 0; i < 60 * 40; i++) { if (s.phase === 'level') { s.phase = 'play'; } s.xp = 0; s.step(DT); for (const f of s.fx.splice(0)) if (f[0] === 'hit') { hits++; seen.add(f[4]); } }
    assert.ok(hits > 20, k + ' ' + hits); assert.deepEqual([...seen].filter(x => x !== 'tram'), [k]);
  }
});

test('boss sandık bırakır, sandık yükseltir, silah yuvası 5 ile sınırlı', () => {
  const s = new Sim([{ name: 'a', ch: 'simitci' }], 5), p = s.players[0]; p.max = p.hp = 1e9; s.t = 179.99; s.wave = 4;
  s.step(DT); s.foes = s.foes.filter(f => f.k === K.burger); const e = s.foes.find(f => f.k === K.burger); assert.ok(e);
  s.hit(e, 1e9, 0, 0, 'simit', p); const c = s.loot.find(l => l.k === K.chest); p.x = c.x; p.y = c.y; s.step(DT);
  assert.equal(s.foes.filter(f => f.k === K.slider).length, 7); assert.ok(p.w.simit > 1); assert.equal(s.phase, 'play'); assert.ok(s.gold >= 20);
  p.w = { simit: 1, balik: 1, bicak: 1, cay: 1, zar: 1 };
  for (let i = 0; i < 50; i++) assert.ok(s.makeOffer(p).every(k => !['midye', 'marti', 'darbuka'].includes(k)));
});

test('kalıcı güçler ve ikinci hayat işler, zorluk canı artırır', () => {
  const s = new Sim([{ name: 'a', ch: 'simitci', up: { can: 5, hayat: 1 } }], 5, 'kabus'), p = s.players[0];
  assert.ok(s.addFoe(K.pigeon).hp > 12); assert.equal(p.max, 150); s.hurt(p, 999); assert.ok(!p.down); s.t += 4; s.hurt(p, 999); assert.ok(p.down);
});

test('bosslar: hepsi saldırır, final yenilince tur kazanılır', () => {
  for (const [map, list] of Object.entries(BOSSES)) for (const b of list) {
    const s = new Sim([{ name: 'a', ch: 'cayci' }], 5, 'normal', map), p = s.players[0]; p.max = p.hp = 1e9; p.w = {}; s.t = b.at - 0.01; s.wave = 99; s.bossN = list.indexOf(b);
    s.step(DT); const e = s.boss, kinds = new Set(); assert.equal(e.k, b.k);
    for (let i = 0; i < 60 * 25; i++) { s.foes = s.foes.filter(f => f === e); s.xp = 0; move(p, Math.cos(i / 200), Math.sin(i / 200), DT, s); s.step(DT); for (const f of s.fx.splice(0)) kinds.add(f[0]); }
    assert.ok(Number.isFinite(e.x)); assert.ok(kinds.has({ [K.burger]: 'slam', [K.boss]: 'screech', [K.selfie]: 'flash', [K.ice]: 'hook', [K.ghost]: 'ouch', [K.builder]: 'build', [K.metro]: 'horn', [K.tekel]: 'phone' }[b.k]), b.k + ' ' + [...kinds]);
    s.hit(e, 1e9, 0, 0, 'simit', p); assert.equal(s.won, b === list.at(-1));
  }
});

test('yeni düşmanlar: martı çalar ve geri verir, valiz önden keser, kedi tek vuruşta gider, scooter sersemler, balon savurur, müzisyen hızlandırır', () => {
  const fresh = () => { const s = new Sim([{ name: 'a', ch: 'simitci' }], 5), p = s.players[0]; p.w = {}; p.max = p.hp = 1e9; s.spawn = 1e9; s.wave = 99; s.tram.at = 1e9; s.t = 1; return [s, p]; };
  const put = (s, k, x, y) => Object.assign(s.addFoe(k), { x, y, hp: k === K.cat ? 1 : 1e4 });
  let [s, p] = fresh(), e = put(s, K.thief, 120, 30); s.dropGem(100, 100, 7);
  for (let i = 0; i < 60 * 8 && !e.bag; i++) s.step(DT);
  assert.equal(e.bag, 7); assert.equal(s.gems.length, 0); s.hit(e, 1e6, 0, 0, 'simit', p); assert.equal(s.gems[0].v, 9);
  [s, p] = fresh(); e = put(s, K.luggage, 100, 30); e.ax = -1; e.ay = 0; s.rnd = () => 0.5;
  s.hit(e, 100, 0, 0, 'simit', p); assert.equal(e.hp, 1e4 - 20); s.hit(e, 100, Math.PI, 0, 'simit', p); assert.equal(e.hp, 1e4 - 120);
  [s, p] = fresh(); e = put(s, K.scooter, 140, 30); let modes = new Set(); for (let i = 0; i < 60 * 9; i++) { s.step(DT); modes.add(e.mode); } assert.ok(modes.has('dive') && modes.has('dizzy'));
  [s, p] = fresh(); e = put(s, K.balloon, 100, 30); const o = put(s, K.tourist, 120, 30); s.buildGrid(); s.hit(e, 1e6, 0, 0, 'simit', p); assert.ok(o.kx > 300 && o.hp < 1e4);
  [s, p] = fresh(); put(s, K.busker, 170, 30); const c = put(s, K.tourist, 175, 60); for (let i = 0; i < 240; i++) s.step(DT); assert.ok(c.fast > 0);
  [s, p] = fresh(); e = put(s, K.cat, 50, 30); s.hit(e, 1, 0, 0, 'simit', p); assert.ok(e.hp <= 0);
});

test('Esenyurt: keko atılır, silahlı sıkar, emlakçı yavaşlatır, kurye sos döker, dolmuş yolcu indirir, bina yol keser', () => {
  const fresh = () => { const s = new Sim([{ name: 'a', ch: 'simitci' }], 5, 'normal', 'esenyurt'), p = s.players[0]; p.w = {}; p.max = p.hp = 1e9; s.spawn = 1e9; s.wave = 99; s.tram.at = 1e9; s.t = 1; return [s, p]; };
  const put = (s, k, x, y) => Object.assign(s.addFoe(k), { x, y, hp: 1e4 }), play = (s, sec, fn) => { for (let i = 0; i < sec * 60; i++) { s.step(DT); fn?.(); } };
  let [s, p] = fresh(), e = put(s, K.knife, 55, 30), dash = false; play(s, 4, () => { dash ||= e.mode === 'dive'; }); assert.ok(dash);
  [s, p] = fresh(); put(s, K.gunner, 150, 30); let shot = false; play(s, 6, () => { shot ||= s.shots.some(b => b.k === K.bullet); }); assert.ok(shot && p.hp < 1e9);
  [s, p] = fresh(); put(s, K.agent, 10, 30); play(s, 0.2); assert.ok(p.slow > s.t);
  const x0 = p.x; move(p, 1, 0, 0.1, s); assert.ok(p.x - x0 < 6);
  [s, p] = fresh(); put(s, K.courier, 200, 30); let wet = 0; play(s, 8, () => { wet = Math.max(wet, s.sauces.length); }); assert.ok(wet >= 2);
  [s, p] = fresh(); put(s, K.dolmus, 220, 30); play(s, 8); assert.ok(s.foes.filter(f => f.k === K.passenger).length >= 4);
  [s, p] = fresh(); s.walls.push({ id: 1, k: K.wall, x: 60, y: p.y, end: 99, fl: 0 }); for (let i = 0; i < 120; i++) move(p, 1, 0, DT, s); assert.ok(p.x <= 37);
});

test('dükkân: sıfırlama yalnız harcananı geri verir, denemede altın bitmez', () => {
  const s = blank(); s.gold = 200; buy(s, 'can'); buy(s, 'can'); assert.equal(s.gold, 80); resetUp(s); assert.equal(s.gold, 200); assert.equal(s.up.can, 0);
  s.all = true; for (let i = 0; i < 5; i++) assert.ok(buy(s, 'guc')); assert.ok(!buy(s, 'guc')); resetUp(s); assert.equal(s.gold, 200);
  const old = load('{"gold":5,"up":{"can":2,"hayat":1}}'); resetUp(old); assert.equal(old.gold, 5 + 40 + 80 + 300); // eski kayıtta harcanan yazmaz
});

test('açılma zinciri', () => {
  const s = blank(); assert.ok(isOpen(s, 'simitci') && isOpen(s, 'balikci') && !isOpen(s, 'donerci') && isOpen(s, 'normal') && !isOpen(s, 'zor'));
  settle(s, { t: 181, won: false, diff: 'normal', gold: 10 }); assert.ok(isOpen(s, 'donerci') && !isOpen(s, 'cayci'));
  assert.deepEqual(settle(s, { t: 330, won: false, diff: 'normal', gold: 0, beaten: [K.boss] }).opened, ['cayci']); assert.deepEqual(settle(s, { t: 930, won: true, diff: 'normal', gold: 10 }).opened, ['zor', 'esenyurt']);
  assert.deepEqual(settle(s, { t: 330, won: true, diff: 'zor', gold: 10 }).opened, ['midyeci', 'kabus']);
  assert.deepEqual(settle(s, { t: 330, won: true, diff: 'kabus', gold: 100 }).opened, ['darbukaci']);
  assert.equal(s.gold, 10 + 10 + 15 + 220); assert.ok(buy(s, 'can')); assert.equal(s.up.can, 1);
  assert.ok(isOpen(s, 'esenyurt') && !isOpen(blank(), 'esenyurt') && isOpen(blank(), 'taksim'));
  assert.deepEqual(load(JSON.stringify({ seen: [K.cat, 999, 'x', K.cat] })).seen, [K.cat]); assert.deepEqual(load('{"seen":5}').seen, []); assert.ok(Object.values(BOSSES).flat().every(b => BOOK[b.k]));
  assert.deepEqual(load('{bozuk'), blank()); assert.equal(load('{"gold":-5,"up":{"can":99}}').up.can, 5);
});

test('online: kayıp ve sırası bozuk pakette misafir doğru dünyayı görür', () => {
  const s = new Sim([{ name: 'a', ch: 'simitci' }, { name: 'b', ch: 'balikci' }], 3), roster = s.players.map(p => ({ name: p.name, ch: p.ch, up: {} })), v = new RemoteView(roster, 1, 'normal', 'taksim', 7), still = newStill();
  for (const p of s.players) p.hp = p.max = 1e9;
  let now = 1000, n = 0, held = null, back = 0, was = 0, bytes = 0, worst = 0;
  const wire = [];
  for (let i = 0; i < 60 * 40; i++) {
    if (s.phase === 'level') for (const p of s.players) if (!p.picked) s.pick(p.id, 0);
    bot(s, s.players[0]); s.step(DT); s.fx.length = 0; now += 1000 / 60;
    if (i % 4 === 0) {
      const m = { r: 7, at: now, ...encode(s, 1, [], still) }; bytes = m.e.byteLength + m.add.byteLength; n++;
      wire.push([m, new Map(s.lists.flat().map(e => [e.id, [e.x, e.y, e.k]]))]);
      if (n % 11 === 5) continue; // kayboldu
      if (n % 7 === 3) { held = m; continue; } // sonrakinin arkasından gelir
      v.apply(m, now + 40); if (held) { v.apply(held, now + 40); held = null; }
    }
    v.advance(DT, now + 40); if (v.t < was - 1e-9) back++; was = v.t;
    if (v.cur && i > 60) { const [, real] = wire.find(([m]) => m === v.cur.m); for (const [id, e] of v.cur.ents) { const q = real.get(id); if (!q || q[2] !== e.k) { worst = 1e9; continue; } worst = Math.max(worst, Math.hypot(q[0] - e.x, q[1] - e.y)); } }
  }
  assert.equal(back, 0); assert.ok(worst < 1, 'sapma ' + worst); assert.ok(bytes > 0 && v.ents.size > 5);
  const q = v.queue.length; v.apply({ ...v.cur.m, at: now + 999, r: 6 }, now); assert.equal(v.queue.length, q); // önceki turun paketi
});

if (process.env.BALANCE) {
  const [c, diff, u] = process.env.BALANCE.split(':'), up = { can: +u, guc: +u, hiz: +u, goz: +u };
  for (let seed = 1; seed <= 3; seed++) {
    const s = run(c.split('+'), seed * 77, diff, up);
    console.log(process.env.BALANCE.padEnd(30), s.won ? 'KAZANDI' : 'kaybetti', (s.t | 0) + 's', 'lv', s.level, 'yenen', s.beaten.length, 'altın', s.gold, JSON.stringify(s.dmgBy));
  }
}
