// Oyun kuralları. DOM bilmez: tarayıcıda odayı kuranın cihazında, testte Node'da çalışır.

export const BOSS_AT = 300;
export const LEVEL_WAIT = 10;
export const MAX_LV = 5;
export const TILE = { w: 640, h: 480, rail: 300 };
const MAX_ENEMIES = 220, MAX_GEMS = 160, LEASH = 250, FUSE_DIST = 95, REVIVE_DIST = 26, REVIVE_TIME = 3;

export const CHARS = {
  simitci: { name: 'Simitçi', w: 'simit', hp: 100, text: 'Simitler etrafında döner, yaklaşana çarpar.' },
  balikci: { name: 'Balıkçı', w: 'balik', hp: 95, text: 'En yakındaki düşmana uzaktan balık fırlatır.' },
  donerci: { name: 'Dönerci', w: 'bicak', hp: 120, text: 'Baktığı yöne geniş ve sert keser.' },
  cayci: { name: 'Çaycı', w: 'cay', hp: 100, text: 'Kaynar su sıçratır, bıraktığı çay takımı iyileştirir.' },
};
export const CHAR_IDS = Object.keys(CHARS);

export const ITEMS = {
  simit: { name: 'Simit', weapon: true, first: 'Etrafında dönen 2 simit.', up: ['+1 simit', 'Daha sert, daha geniş', '+1 simit', '+1 simit'] },
  balik: { name: 'Balık', weapon: true, first: 'En yakına balık fırlatır.', up: ['+1 balık', 'Balık delip geçer', '+1 balık', '+1 balık, daha çok deler'] },
  bicak: { name: 'Döner bıçağı', weapon: true, first: 'Baktığın yöne geniş keser.', up: ['Daha sert', 'Arkanı da keser', 'Daha uzun bıçak', 'Çok daha sert'] },
  cay: { name: 'Tavşan kanı çay', weapon: true, first: 'Kaynar su ve iyileştiren çay.', up: ['Daha geniş sıçrar', 'Çay daha çok iyileştirir', 'Daha sert haşlar', 'Daha sık çay'] },
  terlik: { name: 'Anne terliği', text: '%10 daha hızlı koşarsın.' },
  tursu: { name: 'Turşu suyu', text: '+20 can, biraz da iyileştirir.' },
  aci: { name: 'Acı sos', text: 'Her silah %15 daha sert vurur.' },
  kahve: { name: 'Türk kahvesi', text: 'Silahlar %8 daha sık çalışır.' },
  nazar: { name: 'Nazar boncuğu', text: 'Boncukları daha uzaktan çekersin.' },
  ayran: { name: 'Ayran', text: 'Hemen 40 can.' },
};
const WEAPONS = ['simit', 'balik', 'bicak', 'cay'];
const PASSIVES = ['terlik', 'tursu', 'aci', 'kahve', 'nazar'];

// Birleşme: iki silah da FUSE_LV olunca. Aynı kişide de olur, yan yana duran iki kişide de.
export const FUSE_LV = 3;
export const FUSIONS = [
  { bit: 1, name: 'Balık ekmek', a: 'simit', b: 'balik' },
  { bit: 2, name: 'Balık döner', a: 'bicak', b: 'balik' },
  { bit: 4, name: 'Bıçaklı simit çemberi', a: 'simit', b: 'bicak' },
];

// Ağda ve çizimde ortak kullanılan varlık türleri.
export const K = { pigeon: 1, tourist: 2, flyer: 3, boss: 4, fish: 10, guano: 11, gem: 20, gem2: 21, tea: 22 };
const FOES = {
  [K.pigeon]: { hp: 6, sp: 50, dmg: 5, r: 6, xp: 1 },
  [K.tourist]: { hp: 24, sp: 30, dmg: 9, r: 9, xp: 3 },
  [K.flyer]: { hp: 14, sp: 64, dmg: 7, r: 8, xp: 2 },
  [K.boss]: { hp: 3200, sp: 48, dmg: 18, r: 24, xp: 0 },
};

const lv = (arr, l) => arr[l - 1];
export const simitRadius = p => (34 + 4 * p.w.simit) * (p.fu & 4 ? 1.3 : 1);
export const simitAngle = (t, p, i) => t * 3.2 + p.id * 0.8 + (i * Math.PI * 2) / p.sn;
export const donerAngle = (t, p) => t * 3 + p.id;
export const DONER_LEN = 78;
export const speedOf = p => 78 * (1 + 0.1 * (p.p.terlik || 0));

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Yürüme: her oyuncu kendi cihazında çağırır, böylece gecikme hissedilmez.
export function move(p, dx, dy, dt, players) {
  const len = Math.hypot(dx, dy);
  p.mv = len > 0.15;
  if (!p.mv) return;
  if (len > 1) { dx /= len; dy /= len; }
  p.x += dx * speedOf(p) * dt;
  p.y += dy * speedOf(p) * dt;
  p.dx = dx / Math.min(len, 1) || 0; p.dy = dy / Math.min(len, 1) || 0;
  if (Math.abs(dx) > 0.1) p.face = dx < 0 ? -1 : 1;
  const team = players.filter(o => o.id !== p.id && !o.gone);
  if (!team.length) return;
  const cx = team.reduce((s, o) => s + o.x, 0) / team.length, cy = team.reduce((s, o) => s + o.y, 0) / team.length;
  const d = Math.hypot(p.x - cx, p.y - cy);
  if (d > LEASH) { p.x = cx + ((p.x - cx) / d) * LEASH; p.y = cy + ((p.y - cy) / d) * LEASH; }
}

export class Sim {
  constructor(roster, seed = Math.random() * 1e9) {
    this.rnd = rng(seed | 0);
    this.t = 0; this.phase = 'play'; this.won = false;
    this.level = 1; this.xp = 0; this.kills = 0; this.levelLeft = 0;
    this.foes = []; this.shots = []; this.gems = []; this.teas = []; this.fx = [];
    this.nextId = 1; this.spawn = 1; this.wave = 1; this.boss = null;
    this.tram = { st: 0, x: 0, y: 0, dir: 1, at: 25 };
    this.players = roster.map((r, i) => ({
      id: i, name: r.name, ch: r.ch, x: (i - (roster.length - 1) / 2) * 30, y: 30, dx: 1, dy: 0, face: 1, mv: false,
      hp: CHARS[r.ch].hp, max: CHARS[r.ch].hp, down: false, rev: 0, gone: false,
      w: { [CHARS[r.ch].w]: 1 }, p: {}, cd: {}, fu: 0, sn: 0, stolen: 0, safe: 0, at: -9, offer: null, picked: false,
    }));
    this.solo = roster.length === 1;
  }

  get need() { return Math.round((5 + (this.level - 1) * 6) * (1 + 0.5 * (this.players.length - 1))); }
  get live() { return this.players.filter(p => !p.gone); }
  get up() { return this.players.filter(p => !p.gone && !p.down); }
  id() { return (this.nextId = (this.nextId % 65535) + 1); }

  step(dt) {
    if (this.phase === 'over') return;
    if (this.phase === 'level') {
      if (!this.solo && (this.levelLeft -= dt) <= 0) for (const p of this.live) if (!p.picked) this.pick(p.id, (this.rnd() * p.offer.length) | 0);
      return;
    }
    this.t += dt;
    this.spawnFoes(dt);
    this.stepTram(dt);
    this.buildGrid();
    this.stepFoes(dt);
    this.updateFusions();
    for (const p of this.up) this.fire(p, dt);
    this.stepShots(dt);
    this.stepPickups(dt);
    this.stepDowned(dt);
    this.foes = this.foes.filter(e => e.hp > 0);
    if (this.phase === 'play' && this.xp >= this.need) this.levelUp();
  }

  // --- düşmanlar ---
  spawnFoes(dt) {
    const up = this.up;
    if (!up.length) return;
    const crowd = 1 + 0.6 * (this.live.length - 1), m = this.t / 60;
    this.spawn -= dt * (1.1 + m * 1.15) * crowd * (this.boss ? 0.45 : 1);
    while (this.spawn <= 0) {
      this.spawn += 1;
      const r = this.rnd();
      this.addFoe(m > 1.2 && r < 0.2 + m * 0.03 ? K.flyer : m > 0.5 && r < 0.55 ? K.tourist : K.pigeon);
    }
    // Dakika başlarında toplu dalga.
    if (this.t > this.wave * 60 && this.wave < 5) {
      const kind = [K.pigeon, K.tourist, K.flyer, K.pigeon][this.wave - 1], n = Math.round([22, 18, 16, 40][this.wave - 1] * crowd);
      for (let i = 0; i < n; i++) this.addFoe(kind, (i / n) * Math.PI * 2);
      this.fx.push(['wave', kind]);
      this.wave++;
    }
    if (!this.boss && this.t >= BOSS_AT) {
      this.boss = this.addFoe(K.boss);
      this.boss.max = this.boss.hp = Math.round(FOES[K.boss].hp * (0.5 + 0.5 * this.live.length));
      Object.assign(this.boss, { mode: 'chase', mt: 3, n: 0 });
      this.fx.push(['boss']);
    }
  }

  addFoe(k, ang = this.rnd() * Math.PI * 2) {
    if (k !== K.boss && this.foes.length >= MAX_ENEMIES) return;
    const p = this.up[(this.rnd() * this.up.length) | 0], d = 320 + this.rnd() * 30, f = FOES[k];
    const hp = f.hp * (1 + this.t / 130);
    const e = { id: this.id(), k, x: p.x + Math.cos(ang) * d, y: p.y + Math.sin(ang) * d, hp, max: hp, r: f.r, kx: 0, ky: 0, hurt: -9, stun: 0, face: 1, fl: 0, cd: {} };
    this.foes.push(e);
    return e;
  }

  buildGrid() {
    this.grid = new Map();
    for (const e of this.foes) {
      const key = ((e.x >> 5) << 16) ^ ((e.y >> 5) & 0xffff), c = this.grid.get(key);
      c ? c.push(e) : this.grid.set(key, [e]);
    }
  }
  // Yarıçaptaki düşmanlar. Izgara adım başında kurulur, o yüzden payı 32 piksel geniş tutar.
  near(x, y, r, fn) {
    const R = r + 32;
    for (let gx = (x - R) >> 5; gx <= (x + R) >> 5; gx++) for (let gy = (y - R) >> 5; gy <= (y + R) >> 5; gy++) {
      const c = this.grid.get((gx << 16) ^ (gy & 0xffff));
      if (c) for (const e of c) if (e.hp > 0 && (e.x - x) ** 2 + (e.y - y) ** 2 < (r + e.r) ** 2) fn(e);
    }
  }
  nearest(x, y, max, skip) {
    let best = null, bd = max * max;
    for (const e of this.foes) {
      if (e.hp <= 0 || skip?.has(e)) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  stepFoes(dt) {
    const up = this.up;
    for (const e of this.foes) {
      const f = FOES[e.k];
      let tgt = null, td = Infinity;
      for (const p of up) { const d = Math.hypot(p.x - e.x, p.y - e.y); if (d < td) { td = d; tgt = p; } }
      if (!tgt) break;
      if (td > 470 && e.k !== K.boss) { // geride kalan önden yeniden gelir
        const a = Math.atan2(tgt.dy, tgt.dx) + (this.rnd() - 0.5) * 2;
        e.x = tgt.x + Math.cos(a) * 330; e.y = tgt.y + Math.sin(a) * 330; continue;
      }
      const nx = (tgt.x - e.x) / (td || 1), ny = (tgt.y - e.y) / (td || 1);
      if (e.k === K.boss) this.stepBoss(e, tgt, nx, ny, td, dt);
      else if (this.t > e.stun) {
        const w = e.k === K.pigeon ? Math.sin(this.t * 4 + e.id) * 0.5 : 0; // güvercin yalpalar
        e.x += (nx - ny * w) * f.sp * dt; e.y += (ny + nx * w) * f.sp * dt;
      }
      if (Math.abs(nx) > 0.15 && e.mode !== 'dive') e.face = nx < 0 ? -1 : 1;
      e.x += e.kx * dt; e.y += e.ky * dt;
      const drag = Math.exp(-9 * dt); e.kx *= drag; e.ky *= drag;
      if (e.k !== K.boss) this.near(e.x, e.y, e.r * 0.4, o => {
        if (o.id <= e.id || o.k === K.boss) return;
        const dx = o.x - e.x || 0.1, dy = o.y - e.y, d = Math.hypot(dx, dy) || 1, push = ((e.r + o.r) * 0.75 - d) * 0.25;
        if (push > 0) { e.x -= (dx / d) * push; e.y -= (dy / d) * push; o.x += (dx / d) * push; o.y += (dy / d) * push; }
      });
      if (td < e.r + 6) this.hurt(tgt, f.dmg * (e.mode === 'dive' ? 1.4 : 1), e);
      e.fl = (e.face < 0 ? 1 : 0) | (this.t - e.hurt < 0.1 ? 2 : 0) | (e.mode === 'aim' ? 4 : 0) | (e.mode === 'dive' ? 8 : 0);
    }
  }

  stepBoss(e, tgt, nx, ny, td, dt) {
    e.mt -= dt;
    const slow = this.t < e.stun ? 0.4 : 1;
    if (e.mode === 'chase') {
      e.x += nx * FOES[K.boss].sp * slow * dt; e.y += ny * FOES[K.boss].sp * slow * dt;
      if (td > 420) { e.x += nx * 160 * dt; e.y += ny * 160 * dt; }
      if (e.mt <= 0) {
        if (++e.n % 3 === 0) {
          for (let i = 0; i < 6; i++) this.addFoe(K.pigeon);
          for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; this.shoot(K.guano, e.x, e.y, a, 85, 3.5, 10, null); }
          this.fx.push(['screech', e.x, e.y]);
          e.mt = 2.4;
        } else { e.mode = 'aim'; e.mt = 0.75; }
      }
    } else if (e.mode === 'aim') {
      if (e.mt <= 0) { e.mode = 'dive'; e.mt = 0.75; e.vx = nx * 330; e.vy = ny * 330; e.face = nx < 0 ? -1 : 1; }
    } else {
      e.x += e.vx * dt; e.y += e.vy * dt;
      if (e.mt <= 0) { e.mode = 'chase'; e.mt = 2.2; }
    }
  }

  hit(e, dmg, ang, knock, src, owner) {
    if (e.hp <= 0) return;
    if (owner) dmg *= 1 + 0.15 * (owner.p.aci || 0);
    const big = this.rnd() < 0.1;
    if (big) dmg *= 2;
    dmg = Math.max(1, Math.round(dmg));
    e.hp -= dmg; e.hurt = this.t; e.stun = this.t + 0.14;
    if (e.k !== K.boss) { e.kx = Math.cos(ang) * knock; e.ky = Math.sin(ang) * knock; }
    this.fx.push(['hit', e.x | 0, e.y | 0, dmg, src, big ? 1 : 0, e.k]);
    if (e.hp > 0) return;
    this.kills++;
    this.fx.push(['kill', e.x | 0, e.y | 0, e.k, +ang.toFixed(2), e.face]);
    if (e.k === K.boss) { this.phase = 'over'; this.won = true; return; }
    this.dropGem(e.x, e.y, FOES[e.k].xp);
  }

  hurt(p, dmg, e) {
    if (this.t < p.safe || p.down) return;
    p.safe = this.t + 0.55;
    p.hp -= dmg;
    if (e?.k === K.boss && p.w.simit) p.stolen = this.t + 5; // Dev Martı bir simidi kapar
    this.fx.push(['ouch', p.id, Math.round(dmg)]);
    if (p.hp > 0) return;
    p.hp = 0; p.down = true; p.rev = 0; p.mv = false;
    this.fx.push(['down', p.id]);
    this.checkLost();
  }
  checkLost() { if (this.phase !== 'over' && !this.up.length) { this.phase = 'over'; this.won = false; } }

  stepDowned(dt) {
    for (const p of this.live) {
      if (!p.down) continue;
      const help = this.up.filter(o => Math.hypot(o.x - p.x, o.y - p.y) < REVIVE_DIST).length;
      p.rev = help ? p.rev + (dt / REVIVE_TIME) * help : Math.max(0, p.rev - dt / 6);
      if (p.rev >= 1) { p.down = false; p.hp = p.max / 2; p.rev = 0; p.safe = this.t + 2; this.fx.push(['revive', p.id]); }
    }
  }

  // --- silahlar ---
  updateFusions() {
    const up = this.up;
    for (const p of this.players) {
      const was = p.fu;
      p.fu = 0;
      if (p.down || p.gone) continue;
      for (const f of FUSIONS) {
        if ((p.w[f.a] || 0) < FUSE_LV) continue;
        if (up.some(o => (o.w[f.b] || 0) >= FUSE_LV && Math.hypot(o.x - p.x, o.y - p.y) < FUSE_DIST)) {
          p.fu |= f.bit;
          if (!(was & f.bit) && !((p.seen ??= {})[f.bit] > this.t)) { this.fx.push(['fuse', p.id, f.bit]); }
          p.seen = { ...p.seen, [f.bit]: this.t + 20 };
        }
      }
    }
  }

  ready(p, key, cd, dt) {
    p.cd[key] = (p.cd[key] ?? 0.3) - dt;
    if (p.cd[key] > 0) return false;
    p.cd[key] = cd * 0.92 ** (p.p.kahve || 0);
    return true;
  }

  fire(p, dt) {
    const w = p.w;
    p.sn = 0;
    if (w.simit) {
      const l = w.simit, blades = p.fu & 4, R = simitRadius(p);
      p.sn = lv([2, 3, 3, 4, 5], l) - (this.t < p.stolen ? 1 : 0);
      const spit = p.fu & 1 && this.ready(p, 'ekmek', 1.3, dt);
      for (let i = 0; i < p.sn; i++) {
        const a = simitAngle(this.t, p, i), x = p.x + Math.cos(a) * R, y = p.y - 6 + Math.sin(a) * R;
        this.near(x, y, blades ? 12 : 8, e => this.tick(e, 's' + p.id, 0.4, () =>
          this.hit(e, lv([6, 7, 10, 12, 14], l) * (blades ? 1.8 : 1), Math.atan2(e.y - p.y, e.x - p.x), 130, blades ? 'bicak' : 'simit', p)));
        if (spit) this.shoot(K.fish, x, y, a, 200, 0.8, 12, p, 1);
      }
    }
    if (w.balik) {
      const l = w.balik;
      const tgt = this.nearest(p.x, p.y, 230);
      if (tgt && this.ready(p, 'balik', 1.05, dt)) {
        const used = new Set();
        for (let i = 0; i < lv([1, 2, 2, 3, 4], l); i++) {
          const e = this.nearest(p.x, p.y, 230, used) || tgt; used.add(e);
          const a = Math.atan2(e.y - (p.y - 8), e.x - p.x) + (e === tgt && i ? (this.rnd() - 0.5) * 0.7 : 0);
          this.shoot(K.fish, p.x, p.y - 8, a, 215, 1.2, lv([12, 13, 16, 18, 22], l), p, lv([1, 1, 2, 2, 3], l));
        }
        this.swing(p, tgt.x - p.x);
      }
    }
    if (w.bicak && this.ready(p, 'bicak', 0.95, dt)) {
      const l = w.bicak, R = 46 + 4 * l + (l >= 4 ? 10 : 0), base = Math.atan2(p.dy, p.dx);
      for (const a of l >= 3 ? [base, base + Math.PI] : [base]) {
        this.fx.push(['slash', p.id, +a.toFixed(2), R]);
        this.near(p.x, p.y - 6, R, e => {
          const d = Math.atan2(e.y - (p.y - 6), e.x - p.x);
          if (Math.cos(d - a) > 0.35 || Math.hypot(e.x - p.x, e.y - p.y) < 14) this.hit(e, lv([18, 23, 27, 33, 42], l), d, 210, 'bicak', p);
        });
      }
      this.swing(p, 0);
    }
    if (p.fu & 2) {
      const a = donerAngle(this.t, p), ux = Math.cos(a), uy = Math.sin(a);
      this.near(p.x, p.y - 6, DONER_LEN, e => {
        const ex = e.x - p.x, ey = e.y - (p.y - 6), along = ex * ux + ey * uy;
        if (along > 0 && Math.abs(ex * uy - ey * ux) < 13 + e.r) this.tick(e, 'd' + p.id, 0.5, () => this.hit(e, 30, a + 1.2, 260, 'balik', p));
      });
    }
    if (w.cay) {
      const l = w.cay, e = this.nearest(p.x, p.y, 140);
      if (e && this.ready(p, 'cay', 1.35, dt)) {
        const r = 24 + (l >= 2 ? 8 : 0) + l * 2, x = e.x, y = e.y;
        this.fx.push(['splash', p.id, x | 0, y | 0, r]);
        this.near(x, y, r, o => this.hit(o, lv([11, 13, 15, 21, 25], l), Math.atan2(o.y - y, o.x - x), 90, 'cay', p));
        this.swing(p, x - p.x);
      }
      if (this.teas.length < 6 && this.ready(p, 'demlik', l >= 5 ? 6 : 9, dt)) {
        const a = this.rnd() * 6.28;
        this.teas.push({ id: this.id(), k: K.tea, x: p.x + Math.cos(a) * 34, y: p.y + Math.sin(a) * 34, heal: l >= 3 ? 22 : 14, end: this.t + 20, fl: 0 });
      }
    }
  }
  swing(p, dx) { p.at = this.t; if (!p.mv && dx) p.face = dx < 0 ? -1 : 1; }
  tick(e, key, every, fn) { if (!(e.cd[key] > this.t)) { e.cd[key] = this.t + every; fn(); } }

  shoot(k, x, y, a, sp, life, dmg, owner, pierce = 1) {
    if (this.shots.length < 120) this.shots.push({ id: this.id(), k, x, y, a, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, end: this.t + life, dmg, owner, pierce, seen: new Set(), fl: 0 });
  }
  stepShots(dt) {
    this.shots = this.shots.filter(s => {
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.fl = Math.round((((s.a / (Math.PI * 2)) % 1) + 1) * 32) % 32;
      if (s.k === K.guano) {
        for (const p of this.up) if (Math.hypot(p.x - s.x, p.y - 6 - s.y) < 10) { this.hurt(p, s.dmg); return false; }
      } else this.near(s.x, s.y, 5, e => {
        if (s.pierce <= 0 || s.seen.has(e)) return;
        s.seen.add(e); s.pierce--;
        this.hit(e, s.dmg, s.a, 170, 'balik', s.owner);
      });
      return s.pierce > 0 && this.t < s.end;
    });
  }

  stepTram(dt) {
    const T = this.tram;
    if (T.st === 0) {
      if (this.t < T.at || !this.up.length) return;
      const p = this.up[(this.rnd() * this.up.length) | 0];
      T.y = Math.round((p.y - TILE.rail) / TILE.h) * TILE.h + TILE.rail;
      T.dir = this.rnd() < 0.5 ? -1 : 1; T.x = p.x - T.dir * 620; T.st = 1; T.at = this.t + 2;
      this.fx.push(['bell']);
    } else if (T.st === 1) { if (this.t >= T.at) { T.st = 2; T.at = this.t + 3.4; } } else {
      T.x += T.dir * 380 * dt;
      for (const e of this.foes) if (Math.abs(e.x - T.x) < 54 && Math.abs(e.y - T.y) < 22)
        this.tick(e, 'tram', 1, () => this.hit(e, 150, T.dir > 0 ? -0.6 : Math.PI + 0.6, 420, 'tram'));
      if (this.t >= T.at) { T.st = 0; T.at = this.t + 32; }
    }
  }

  // --- toplama, seviye ---
  dropGem(x, y, v) {
    if (this.gems.length >= MAX_GEMS) { const g = this.gems[(this.rnd() * this.gems.length) | 0]; g.v += v; g.k = K.gem2; return; }
    this.gems.push({ id: this.id(), k: v > 1 ? K.gem2 : K.gem, x, y, v, to: null, sp: 0, fl: 0 });
  }
  stepPickups(dt) {
    const up = this.up;
    this.gems = this.gems.filter(g => {
      if (!g.to || g.to.down || g.to.gone) {
        g.to = up.find(p => Math.hypot(p.x - g.x, p.y - g.y) < 36 + 16 * (p.p.nazar || 0)) || null;
        g.sp = -60;
      }
      if (!g.to) return true;
      const dx = g.to.x - g.x, dy = g.to.y - 6 - g.y, d = Math.hypot(dx, dy) || 1;
      g.sp += 620 * dt; g.x += (dx / d) * g.sp * dt; g.y += (dy / d) * g.sp * dt;
      if (d > 9) return true;
      this.xp += g.v; return false;
    });
    this.teas = this.teas.filter(c => {
      const p = up.find(o => o.hp < o.max && Math.hypot(o.x - c.x, o.y - c.y) < 16);
      if (p) { const h = Math.min(c.heal, p.max - p.hp); p.hp += h; this.fx.push(['heal', p.id, Math.round(h)]); }
      return !p && this.t < c.end;
    });
  }

  levelUp() {
    this.xp -= this.need; this.level++;
    this.phase = 'level'; this.levelLeft = LEVEL_WAIT;
    for (const p of this.live) { p.offer = this.makeOffer(p); p.picked = false; }
    this.fx.push(['level']);
  }
  makeOffer(p) {
    const draw = (from, n) => { const out = []; from = [...from]; while (out.length < n && from.length) out.push(from.splice((this.rnd() * from.length) | 0, 1)[0]); return out; };
    const ws = WEAPONS.filter(k => (p.w[k] || 0) < MAX_LV), ps = PASSIVES.filter(k => (p.p[k] || 0) < MAX_LV);
    const first = draw(ws, 1);
    const rest = draw([...ws, ...ps].filter(k => !first.includes(k)), 3 - first.length);
    const offer = [...first, ...rest];
    return offer.length ? offer : ['ayran'];
  }
  pick(pid, i) {
    const p = this.players[pid], k = p?.offer?.[i];
    if (this.phase !== 'level' || !k || p.picked) return false;
    p.picked = true;
    if (ITEMS[k].weapon) p.w[k] = (p.w[k] || 0) + 1;
    else if (k === 'ayran') p.hp = p.down ? 0 : Math.min(p.max, p.hp + 40);
    else {
      p.p[k] = (p.p[k] || 0) + 1;
      if (k === 'tursu') { p.max += 20; if (!p.down) p.hp += 20; }
    }
    this.resumeIfPicked();
    return true;
  }
  resumeIfPicked() {
    if (this.phase === 'level' && this.live.every(p => p.picked)) {
      this.phase = 'play';
      for (const p of this.players) { p.offer = null; p.safe = Math.max(p.safe, this.t + 0.8); }
    }
  }

  // Ağdan gelen konum: sayı değilse atılır, hız sınırını aşan adım kısaltılır.
  remoteMove(pid, x, y, dx, dy, mv, face, dt) {
    const p = this.players[pid];
    if (![x, y, dx, dy].every(Number.isFinite) || p.down || this.phase !== 'play') return;
    const d = Math.hypot(x - p.x, y - p.y), max = speedOf(p) * Math.min(dt, 1) * 1.5 + 14, k = d > max ? max / d : 1;
    p.x += (x - p.x) * k; p.y += (y - p.y) * k;
    const l = Math.hypot(dx, dy); if (l > 0.01) { p.dx = dx / l; p.dy = dy / l; }
    p.mv = !!mv; if (mv) p.face = face < 0 ? -1 : 1;
  }
  leave(pid) { const p = this.players[pid]; if (!p || p.gone) return; p.gone = true; this.checkLost(); this.resumeIfPicked(); }
}
