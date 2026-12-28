import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, move, K, BOSS_AT, MAX_LV, CHAR_IDS } from '../js/sim.js';

const DT = 1 / 60;
// Basit bot: en yakın düşmanlardan kaçar, boncuklara gider.
function bot(s, p) {
  let ax = 0, ay = 0;
  for (const e of [...s.foes, ...s.shots.filter(b => b.k === K.guano)]) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, r = e.k === K.boss ? 110 : 52;
    if (d < r) { ax += (dx / d) * (r / d) ; ay += (dy / d) * (r / d); }
  }
  let g = null, gd = 1e9;
  for (const o of [...s.gems, ...s.teas]) { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < gd) { gd = d; g = o; } }
  if (g) { ax += ((g.x - p.x) / (gd || 1)) * 0.9; ay += ((g.y - p.y) / (gd || 1)) * 0.9; }
  move(p, ax, ay, DT, s.players);
}
export function run(chars, seed, max = 480) {
  const s = new Sim(chars.map((ch, i) => ({ name: 'p' + i, ch })), seed);
  const log = [];
  while (s.phase !== 'over' && s.t < max) {
    if (s.phase === 'level') { for (const p of s.live) if (!p.picked) s.pick(p.id, 0); continue; }
    for (const p of s.up) bot(s, p);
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
    if (s.boss && !bossT) bossT = s.t;
  }
  assert.ok(Math.abs(bossT - BOSS_AT) < 0.1);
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

if (process.env.BALANCE) {
  const sets = [...CHAR_IDS.map(c => [c]), ['simitci', 'balikci'], CHAR_IDS];
  for (const c of sets) for (let seed = 1; seed <= 4; seed++) {
    const s = run(c, seed * 77);
    console.log(c.join('+').padEnd(34), s.won ? 'KAZANDI' : 'kaybetti', (s.t | 0) + 's', 'lv', s.level, JSON.stringify(s.log));
  }
}
