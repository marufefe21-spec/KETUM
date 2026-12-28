// Oyun kuralları. DOM bilmez: tarayıcıda odayı kuranın cihazında, testte Node'da çalışır.

export const LEVEL_WAIT = 10;
export const MAX_LV = 5;
export const slotsOf = p => 3 + (p.up?.yuva || 0); // silah yuvası, fazlası dükkândan
// Tur temposu: dakika başında SURGE saniye baskın, kalanı sakin. Baskında gelen daha dayanıklıdır.
const SURGE = 20, SURGE_HP = 1.35, SURGE_RATE = 2.2, CALM_RATE = 0.45;
// Düşman ilk dakikalarda yumuşak vurur, sonra dükkân güçleri olmadan dayanılmaz hale gelir.
const foeDmg = t => 0.37 + t / 950, foeHp = t => 1 + t / 125 + (t / 520) ** 2;
export const TILE = { w: 640, h: 480, rail: 300 };
const MAX_ENEMIES = 220, MAX_GEMS = 160, LEASH = 250, FUSE_DIST = 95, REVIVE_DIST = 26, REVIVE_TIME = 3;

export const DIFFS = {
  normal: { name: 'Normal', hp: 1, dmg: 1, spawn: 1, gold: 1 },
  zor: { name: 'Zor', hp: 1.5, dmg: 1.4, spawn: 1.2, gold: 1.5 },
  kabus: { name: 'Kâbus', hp: 2.2, dmg: 1.8, spawn: 1.4, gold: 2.2 },
};

export const MAPS = {
  taksim: { name: 'Taksim', text: 'Meydan, İstiklal ve raydan çıkmayan tramvay.', ride: 'Tramvay', win: 'Hortlak Tramvay hurdaya çıktı.' },
  esenyurt: { name: 'Esenyurt', text: 'Bitmeyen inşaatlar, satılık daireler ve metrobüs yolu.', ride: 'Metrobüs', win: 'Tekel Basan’ın telefonu bir daha çalmadı.' },
};

export const CHARS = {
  simitci: { name: 'Simitçi', w: 'simit', hp: 100, text: 'Simitler etrafında döner, yaklaşana çarpar.' },
  balikci: { name: 'Balıkçı', w: 'balik', hp: 95, text: 'En yakındaki düşmana uzaktan balık fırlatır.' },
  donerci: { name: 'Dönerci', w: 'bicak', hp: 120, text: 'Baktığı yöne geniş ve sert keser.' },
  cayci: { name: 'Çaycı', w: 'cay', hp: 100, text: 'Kaynar su sıçratır, bıraktığı çay takımı iyileştirir.' },
  midyeci: { name: 'Midyeci', w: 'midye', hp: 100, text: 'Yere midye dizer, basan düşman patlar.' },
  darbukaci: { name: 'Darbukacı', w: 'darbuka', hp: 110, text: 'Ritim tutar, dalga düşmanı geri iter.' },
};
export const CHAR_IDS = Object.keys(CHARS);

export const ITEMS = {
  simit: { name: 'Simit', weapon: true, first: 'Etrafında dönen 2 simit.', up: ['+1 simit', 'Daha sert, daha geniş', '+1 simit', '+1 simit'] },
  balik: { name: 'Balık', weapon: true, first: 'En yakına balık fırlatır.', up: ['+1 balık', 'Balık delip geçer', '+1 balık', '+1 balık, daha çok deler'] },
  bicak: { name: 'Döner bıçağı', weapon: true, first: 'Baktığın yöne geniş keser.', up: ['Daha sert', 'Arkanı da keser', 'Daha uzun bıçak', 'Çok daha sert'] },
  cay: { name: 'Tavşan kanı çay', weapon: true, first: 'Kaynar su ve iyileştiren çay.', up: ['Daha geniş sıçrar', 'Çay daha çok iyileştirir', 'Daha sert haşlar', 'Daha sık çay'] },
  zar: { name: 'Tavla zarı', weapon: true, first: 'Düşmandan düşmana seker, 6-6 patlar.', up: ['+2 sekme', 'Daha sert', 'Hileli zar: 6-6 daha sık', '+1 zar'] },
  midye: { name: 'Midye', weapon: true, first: 'Yere patlayan midye dizer.', up: ['Daha büyük patlar', 'Daha sık', 'Daha sert', 'İkişer ikişer dizer'] },
  marti: { name: 'Martı sürüsü', weapon: true, first: 'Senin için dalan bir martı.', up: ['+1 martı', 'Daha sert gagalar', '+1 martı', '+1 martı'] },
  darbuka: { name: 'Darbuka', weapon: true, first: 'Dalga yayar, düşmanı iter.', up: ['Daha geniş dalga', 'Dörtte bir güm: çift hasar', 'Daha hızlı ritim', 'Daha geniş, daha sert'] },
  terlik: { name: 'Anne terliği', text: '%10 daha hızlı koşarsın.' },
  tursu: { name: 'Turşu suyu', text: '+20 can, biraz da iyileştirir.' },
  aci: { name: 'Acı sos', text: 'Her silah %15 daha sert vurur.' },
  kahve: { name: 'Türk kahvesi', text: 'Silahlar %8 daha sık çalışır.' },
  nazar: { name: 'Nazar boncuğu', text: 'Boncukları daha uzaktan çekersin.' },
  ayran: { name: 'Ayran', text: 'Hemen 40 can.' },
};
const WEAPONS = ['simit', 'balik', 'bicak', 'cay', 'zar', 'midye', 'marti', 'darbuka'];
const PASSIVES = ['terlik', 'tursu', 'aci', 'kahve', 'nazar'];

// Birleşme: iki silah da FUSE_LV olunca. Aynı kişide de olur, yan yana duran iki kişide de.
export const FUSE_LV = 3;
export const FUSIONS = [
  { bit: 1, name: 'Balık ekmek', a: 'simit', b: 'balik' },
  { bit: 2, name: 'Balık döner', a: 'bicak', b: 'balik' },
  { bit: 4, name: 'Bıçaklı simit çemberi', a: 'simit', b: 'bicak' },
  { bit: 8, name: 'Balık bombardımanı', a: 'marti', b: 'balik' },
];

// Ağda ve çizimde ortak kullanılan varlık türleri.
export const K = { pigeon: 1, tourist: 2, flyer: 3, boss: 4, burger: 5, selfie: 6, ice: 7, ghost: 8, slider: 9, fish: 10, guano: 11, die: 12, gull: 13, gem: 20, gem2: 21, tea: 22, mine: 23, coin: 24, chest: 25, sauce: 26, thief: 30, luggage: 31, cat: 32, scooter: 33, balloon: 34, busker: 35, builder: 40, metro: 41, tekel: 42, knife: 50, gunner: 51, agent: 52, courier: 53, dolmus: 54, passenger: 55, bullet: 60, wall: 61 };
export const isBoss = k => (k >= K.boss && k <= K.ghost) || (k >= K.builder && k <= K.tekel);
// Sonuncusu turu bitirir.
export const BOSSES = {
  taksim: [
    { at: 180, k: K.burger },
    { at: 300, k: K.boss },
    { at: 480, k: K.selfie },
    { at: 660, k: K.ice },
    { at: 900, k: K.ghost },
  ],
  esenyurt: [{ at: 240, k: K.builder }, { at: 540, k: K.metro }, { at: 900, k: K.tekel }],
};
const FOES = {
  [K.pigeon]: { hp: 6, sp: 56, dmg: 5, r: 6, xp: 1 },
  [K.tourist]: { hp: 24, sp: 36, dmg: 9, r: 9, xp: 3 },
  [K.flyer]: { hp: 14, sp: 70, dmg: 7, r: 8, xp: 2 },
  [K.thief]: { hp: 10, sp: 62, dmg: 6, r: 8, xp: 2 },
  [K.luggage]: { hp: 34, sp: 30, dmg: 11, r: 11, xp: 5 },
  [K.cat]: { hp: 1, sp: 96, dmg: 4, r: 6, xp: 1 },
  [K.scooter]: { hp: 22, sp: 58, dmg: 13, r: 10, xp: 4 },
  [K.balloon]: { hp: 18, sp: 36, dmg: 7, r: 9, xp: 3 },
  [K.busker]: { hp: 26, sp: 42, dmg: 5, r: 9, xp: 5 },
  [K.slider]: { hp: 16, sp: 58, dmg: 7, r: 8, xp: 2 },
  [K.burger]: { hp: 520, sp: 34, dmg: 16, r: 22, xp: 0 },
  [K.boss]: { hp: 620, sp: 46, dmg: 13, r: 24, xp: 0 },
  [K.selfie]: { hp: 1500, sp: 44, dmg: 16, r: 18, xp: 0 },
  [K.ice]: { hp: 2100, sp: 46, dmg: 24, r: 18, xp: 0 },
  [K.ghost]: { hp: 1450, sp: 40, dmg: 28, r: 31, xp: 0 },
  [K.knife]: { hp: 11, sp: 50, dmg: 8, r: 8, xp: 2 },
  [K.gunner]: { hp: 20, sp: 44, dmg: 6, r: 8, xp: 4 },
  [K.agent]: { hp: 20, sp: 58, dmg: 5, r: 8, xp: 3 },
  [K.courier]: { hp: 18, sp: 60, dmg: 9, r: 11, xp: 4 },
  [K.dolmus]: { hp: 90, sp: 34, dmg: 15, r: 20, xp: 12 },
  [K.passenger]: { hp: 16, sp: 40, dmg: 6, r: 8, xp: 2 },
  [K.builder]: { hp: 800, sp: 46, dmg: 16, r: 18, xp: 0 },
  [K.metro]: { hp: 1700, sp: 170, dmg: 22, r: 30, xp: 0 },
  [K.tekel]: { hp: 1600, sp: 44, dmg: 22, r: 18, xp: 0 },
};

// Kim ne zaman gelmeye başlar (sn) ve ne sıklıkta. Kediler sürü halinde gelir.
const SPAWNS = {
  taksim: [[K.pigeon, 0, 10], [K.tourist, 30, 7], [K.thief, 50, 1.4], [K.flyer, 75, 5], [K.cat, 90, 0.7], [K.luggage, 300, 2.2], [K.scooter, 320, 1.8], [K.balloon, 480, 2], [K.busker, 500, 0.8]],
  esenyurt: [[K.pigeon, 0, 7], [K.knife, 0, 5], [K.cat, 80, 0.6], [K.agent, 60, 2.2], [K.courier, 110, 1.3], [K.dolmus, 170, 0.35], [K.passenger, 240, 3], [K.gunner, 270, 2]],
};
const CAP = { [K.busker]: 3, [K.dolmus]: 3, [K.gunner]: 11, [K.courier]: 6 }; // aynı anda en çok
const WAVES = {
  taksim: [[K.pigeon, 26], [K.tourist, 20], [K.flyer, 22], [K.pigeon, 40], [K.tourist, 30], [K.cat, 24], [K.luggage, 16], [K.flyer, 34], [K.balloon, 18], [K.scooter, 12], [K.tourist, 44], [K.cat, 40], [K.luggage, 26], [K.flyer, 46]],
  esenyurt: [[K.pigeon, 26], [K.knife, 18], [K.agent, 14], [K.pigeon, 44], [K.knife, 30], [K.cat, 30], [K.courier, 6], [K.passenger, 34], [K.gunner, 9], [K.knife, 44], [K.agent, 26], [K.passenger, 46], [K.gunner, 13], [K.knife, 56]],
};

// Düşman kitabı: görünce açılan sayfalar.
export const BOOK = {
  [K.pigeon]: { name: 'Güvercin', text: 'Tek başına zayıftır ama hiç tek gelmez.' },
  [K.tourist]: { name: 'Turist', text: 'Yavaş yürür, kafile olunca yolu kapatır.' },
  [K.flyer]: { name: 'Broşürcü', text: 'Hızlı koşar, broşür vermeden bırakmaz.' },
  [K.thief]: { name: 'Martı', text: 'Yerdeki boncuğu kapıp kaçar. Vurursan geri düşürür.' },
  [K.cat]: { name: 'Sokak kedisi', text: 'Sürüyle ve çok hızlı gelir. Tek vuruşta küsüp gider.' },
  [K.luggage]: { name: 'Valizli turist', text: 'Valizi önden gelen vuruşu keser. Arkasına dolan.' },
  [K.scooter]: { name: 'Scooterlı', text: 'Ünlem çıkınca dümdüz üstüne sürer. Yana kaç, sersemler.' },
  [K.balloon]: { name: 'Baloncu', text: 'Yenilince balonları patlar, çevresindekileri savurur.' },
  [K.busker]: { name: 'Sokak müzisyeni', text: 'Şarkısı yakınındaki düşmanları hızlandırır. Önce onu sustur.' },
  [K.slider]: { name: 'Mini hamburger', text: 'Dev Islak Hamburger yenilince etrafa saçılır.' },
  [K.burger]: { name: 'Dev Islak Hamburger', text: 'Zıplayıp düştüğü yeri ezer. Bıraktığı sosta kayarsın.' },
  [K.boss]: { name: 'Dev Martı', text: 'Titreyince üstüne dalar. Çığlık atınca güvercin çağırır.' },
  [K.selfie]: { name: 'Selfie Kraliçesi', text: 'Flaşı patlarken ona bakan donar. Ünlem çıkınca sırtını dön.' },
  [K.ice]: { name: 'Dondurmacı Usta', text: 'Uzun kepçesiyle seni yanına çeker. Ünlem çıkınca yana kaç.' },
  [K.ghost]: { name: 'Hortlak Tramvay', text: 'Üstüne sürer, yolcu indirir. Canı yarıya inince hızlanır.' },
  [K.knife]: { name: 'Bıçaklı keko', text: 'Dibine gelince birden atılır. Yaklaşmadan indir.', map: 'esenyurt' },
  [K.gunner]: { name: 'Silahlı keko', text: 'Uzakta durur, ünlem çıkınca tek el sıkar. Yana kaç.', map: 'esenyurt' },
  [K.agent]: { name: 'Emlakçı', text: '“Son 2 daire” diye peşine takılır. Yapışınca yavaşlarsın.', map: 'esenyurt' },
  [K.courier]: { name: 'Moto kurye', text: 'Dümdüz geçer, arkasında kaygan sos bırakır.', map: 'esenyurt' },
  [K.dolmus]: { name: 'Dolmuş', text: 'Korna çalıp üstüne dalar. Durunca iki kat hasar yer ama yolcu indirir.', map: 'esenyurt' },
  [K.passenger]: { name: 'Yolcu', text: 'Dolmuştan ve metrobüsten iner, eve varmak ister.', map: 'esenyurt' },
  [K.builder]: { name: 'Müteahhit', text: 'Etrafına bina diker, sonra üstüne koşar. Boş bırakılan yerden çık.', map: 'esenyurt' },
  [K.metro]: { name: 'Çılgın Metrobüs', text: 'Boydan boya geçer. Durakta kapıları açılınca iki kat hasar yer.', map: 'esenyurt' },
  [K.tekel]: { name: 'Tekel Basan', text: 'Telefonu kulağına götürünce silahlı kekolar gelir. Konuşurken yüklen.', map: 'esenyurt' },
};

const lv = (arr, l) => arr[l - 1];
export const simitRadius = p => (34 + 4 * p.w.simit) * (p.fu & 4 ? 1.3 : 1);
export const simitAngle = (t, p, i) => t * 3.2 + p.id * 0.8 + (i * Math.PI * 2) / p.sn;
export const donerAngle = (t, p) => t * 3 + p.id;
export const DONER_LEN = 78;
const WALL_R = 24; // Müteahhit'in diktiği binanın içinden geçilmez
export const speedOf = p => 78 * (1 + 0.1 * (p.p.terlik || 0) + 0.04 * (p.up?.hiz || 0));

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Yürüme: her oyuncu kendi cihazında çağırır, böylece gecikme hissedilmez.
// v: Sim ya da RemoteView. Donma, kepçeyle çekilme ve sosta kayma da burada işler.
export function move(p, dx, dy, dt, v) {
  if (v.t < p.frozen) { p.mv = false; return; }
  let sp = speedOf(p) * (v.t < p.slow ? 0.6 : 1);
  if (p.pull && v.t < p.pull.end) {
    dx = p.pull.x - p.x; dy = p.pull.y - p.y; const d = Math.hypot(dx, dy);
    if (d > 20) { p.x += (dx / d) * 250 * dt; p.y += (dy / d) * 250 * dt; }
    p.mv = false; return;
  }
  for (const s of v.sauces) if (Math.hypot(s.x - p.x, (s.y - p.y) * 1.6) < 30) { dx = p.dx; dy = p.dy; sp *= 1.35; break; }
  const len = Math.hypot(dx, dy);
  p.mv = len > 0.15;
  if (!p.mv) return;
  if (len > 1) { dx /= len; dy /= len; }
  p.x += dx * sp * dt; p.y += dy * sp * dt;
  for (const w of v.walls) { const wx = p.x - w.x, wy = p.y - w.y, d = Math.hypot(wx, wy) || 1; if (d < WALL_R) { p.x = w.x + (wx / d) * WALL_R; p.y = w.y + (wy / d) * WALL_R; } }
  const l = Math.hypot(dx, dy); p.dx = dx / l; p.dy = dy / l;
  if (Math.abs(dx) > 0.1) p.face = dx < 0 ? -1 : 1;
  const team = v.players.filter(o => o.id !== p.id && !o.gone);
  if (!team.length) return;
  const cx = team.reduce((s, o) => s + o.x, 0) / team.length, cy = team.reduce((s, o) => s + o.y, 0) / team.length;
  const d = Math.hypot(p.x - cx, p.y - cy);
  if (d > LEASH) { p.x = cx + ((p.x - cx) / d) * LEASH; p.y = cy + ((p.y - cy) / d) * LEASH; }
}

export class Sim {
  constructor(roster, seed = Math.random() * 1e9, diff = 'normal', map = 'taksim') {
    this.map = map;
    this.diff = diff; this.D = DIFFS[diff]; this.gold = 0; this.bossN = 0; this.beaten = []; this.sauces = []; this.walls = [];
    this.rnd = rng(seed | 0);
    this.t = 0; this.phase = 'play'; this.won = false;
    this.level = 1; this.xp = 0; this.kills = 0; this.levelLeft = 0;
    this.foes = []; this.shots = []; this.gems = []; this.teas = []; this.fx = []; this.mines = []; this.gulls = []; this.loot = [];
    this.nextId = 1; this.spawn = 1; this.wave = 1; this.boss = null;
    this.tram = { st: 0, x: 0, y: 0, dir: 1, at: 25 };
    this.players = roster.map((r, i) => ({
      id: i, name: r.name, ch: r.ch, x: (i - (roster.length - 1) / 2) * 30, y: 30, dx: 1, dy: 0, face: 1, mv: false,
      up: r.up || {}, lives: r.up?.hayat || 0, beat: 0,
      hp: CHARS[r.ch].hp + 15 * (r.up?.can || 0), max: CHARS[r.ch].hp + 15 * (r.up?.can || 0), down: false, rev: 0, gone: false,
      w: { [CHARS[r.ch].w]: 1 }, p: {}, cd: {}, fu: 0, sn: 0, stolen: 0, safe: 0, frozen: 0, slow: 0, pull: null, at: -9, offer: null, picked: false,
    }));
    this.solo = roster.length === 1;
  }

  // XP barı ve düşman sayısı kişi sayısıyla aynı oranda büyür, yoksa takım tek kişiden yavaş seviye atlar.
  get need() { const l = this.level - 1; return Math.round((5 + l * 6 + Math.max(0, l - 15) * 14) * this.live.length); }
  // Çizilen ve ağdan giden her şey
  get lists() { return [this.sauces, this.walls, this.gems, this.teas, this.mines, this.loot, this.foes, this.shots, this.gulls]; }
  get live() { return this.players.filter(p => !p.gone); }
  get up() { return this.players.filter(p => !p.gone && !p.down); }
  get surge() { return !this.boss && this.t > 60 && this.t % 60 < SURGE; }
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
    this.sauces = this.sauces.filter(c => this.t < c.end); this.walls = this.walls.filter(c => this.t < c.end);
    this.stepMines();
    this.stepGulls(dt);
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
    const crowd = this.live.length, m = this.t / 60;
    this.spawn -= dt * (1.3 + Math.min(m, 10) * 1.15) * crowd * this.D.spawn * (this.boss ? 0.5 : this.surge ? SURGE_RATE : this.t < 60 ? 1 : CALM_RATE);
    while (this.spawn <= 0) {
      this.spawn += 1;
      const pool = SPAWNS[this.map].filter(s => this.t >= s[1] && this.room(s[0]));
      let r = this.rnd() * pool.reduce((a, s) => a + s[2], 0);
      const k = pool.find(s => (r -= s[2]) < 0)?.[0] ?? K.pigeon;
      if (k === K.cat) { const a = this.rnd() * 6.28; for (let i = 0; i < 5; i++) this.addFoe(k, a + i * 0.06); } else this.addFoe(k);
    }
    // Dakika başlarında toplu dalga. Boss dakikası bossa kalır.
    if (this.t > this.wave * 60 && BOSSES[this.map].some(b => b.at === this.wave * 60)) this.wave++;
    else if (this.t > this.wave * 60) {
      const [kind, base] = WAVES[this.map][(this.wave - 1) % WAVES[this.map].length], n = Math.round(base * crowd);
      for (let i = 0; i < n; i++) this.addFoe(kind, (i / n) * Math.PI * 2);
      this.fx.push(['wave', kind]);
      this.wave++;
    }
    const b = BOSSES[this.map][this.bossN];
    if (b && this.t >= b.at) {
      this.bossN++;
      const e = this.boss = this.addFoe(b.k);
      e.max = e.hp = Math.round(e.hp * (0.5 + 0.5 * this.live.length));
      Object.assign(e, { mode: 'chase', mt: 2.5, n: 0, bag: 0 });
      this.fx.push(['boss', b.k]);
    }
  }

  room(k) { return !CAP[k] || this.foes.filter(e => e.k === k).length < CAP[k]; }
  addFoe(k, ang = this.rnd() * Math.PI * 2) {
    if (!isBoss(k) && this.foes.length >= MAX_ENEMIES + 30 * (this.live.length - 1)) return;
    const p = this.up[(this.rnd() * this.up.length) | 0], d = 320 + this.rnd() * 30, f = FOES[k];
    const hp = k === K.cat ? 1 : f.hp * foeHp(this.t) * this.D.hp * (this.surge ? SURGE_HP : 1);
    const e = { id: this.id(), k, x: p.x + Math.cos(ang) * d, y: p.y + Math.sin(ang) * d, hp, max: hp, r: f.r, kx: 0, ky: 0, hurt: -9, stun: 0, face: 1, fl: 0, cd: {}, mode: 'chase', mt: 1.5 + this.rnd() * 2, bag: 0, fast: 0, ax: -Math.cos(ang), ay: -Math.sin(ang) };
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
      if (td > 470 && !isBoss(e.k)) {
        if (e.bag) { e.hp = 0; continue; } // çaldığı boncukla kaçtı // geride kalan önden yeniden gelir
        const a = Math.atan2(tgt.dy, tgt.dx) + (this.rnd() - 0.5) * 2;
        e.x = tgt.x + Math.cos(a) * 330; e.y = tgt.y + Math.sin(a) * 330; continue;
      }
      const nx = (tgt.x - e.x) / (td || 1), ny = (tgt.y - e.y) / (td || 1);
      if (isBoss(e.k)) this.stepBoss(e, tgt, nx, ny, td, dt);
      else if (this.t > e.stun || e.k === K.dolmus) {
        const w = e.k === K.pigeon ? Math.sin(this.t * 4 + e.id) * 0.5 : 0; // güvercin yalpalar
        const v = f.sp * (1 + Math.min(0.3, this.t / 2400)) * (this.t < e.fast ? 1.45 : 1) * dt;
        if (e.k < K.thief) { e.x += (nx - ny * w) * v; e.y += (ny + nx * w) * v; } else this.stepOdd(e, tgt, nx, ny, td, v, dt);
      }
      if (Math.abs(nx) > 0.15 && e.mode !== 'dive') e.face = nx < 0 ? -1 : 1;
      e.x += e.kx * dt; e.y += e.ky * dt;
      const drag = Math.exp(-9 * dt); e.kx *= drag; e.ky *= drag;
      if (!isBoss(e.k)) this.near(e.x, e.y, e.r * 0.4, o => {
        if (o.id <= e.id || isBoss(o.k)) return;
        const dx = o.x - e.x || 0.1, dy = o.y - e.y, d = Math.hypot(dx, dy) || 1, push = ((e.r + o.r) * 0.75 - d) * 0.25;
        if (push > 0) { e.x -= (dx / d) * push; e.y -= (dy / d) * push; o.x += (dx / d) * push; o.y += (dy / d) * push; }
      });
      if (td < e.r + 6 && e.mode !== 'jump') this.hurt(tgt, f.dmg * (e.mode === 'dive' ? 1.4 : 1), e);
      e.fl = (e.face < 0 ? 1 : 0) | (this.t - e.hurt < 0.1 ? 2 : 0) | (e.mode === 'aim' ? 4 : 0) | (e.mode === 'dive' ? 8 : 0) | (e.mode === 'jump' ? 16 : 0) | (e.mode === 'dizzy' || (e.k === K.thief && e.bag) ? 32 : 0) | (e.call ? 64 : 0);
    }
  }

  // Kendine has davranan düşmanlar. v: bu adımda gidebileceği yol.
  stepOdd(e, tgt, nx, ny, td, v, dt) {
    const go = (x, y, k = 1) => { e.x += x * v * k; e.y += y * v * k; };
    e.mt -= dt;
    if (e.k === K.thief) { // süzülür, dalıp boncuk çalar, kaçar
      if (e.bag) return go(-nx, -ny, 1.5);
      if (e.mode === 'chase') {
        const off = (td - 130) / 60; go(-ny + nx * off, nx + ny * off, 0.8);
        if (e.mt <= 0) { e.mode = 'dive'; e.mt = 2; e.prey = this.gems.filter(g => !g.to && Math.hypot(g.x - e.x, g.y - e.y) < 220)[0] || null; }
        return;
      }
      const q = e.prey && this.gems.includes(e.prey) ? e.prey : tgt, d = Math.hypot(q.x - e.x, q.y - e.y) || 1;
      go((q.x - e.x) / d, (q.y - e.y) / d, 2.9);
      if (q !== tgt && d < 9) { e.bag = q.v; this.gems.splice(this.gems.indexOf(q), 1); }
      if (e.mt <= 0 || (q === tgt && d < 14)) { e.mode = 'chase'; e.mt = 2.5; }
    } else if (e.k === K.luggage) { // yavaş döner, arkasına dolanılır
      const a = Math.atan2(e.ay, e.ax), want = Math.atan2(ny, nx), diff = Math.atan2(Math.sin(want - a), Math.cos(want - a)), n = a + Math.sign(diff) * Math.min(Math.abs(diff), 0.9 * dt);
      e.ax = Math.cos(n); e.ay = Math.sin(n); go(e.ax, e.ay);
    } else if (e.k === K.scooter) {
      if (e.mode === 'chase') { if (td > 150) go(nx, ny); if (e.mt <= 0 && td < 210) { e.mode = 'aim'; e.mt = 0.8; e.ax = nx; e.ay = ny; } }
      else if (e.mode === 'aim') { if (e.mt <= 0) { e.mode = 'dive'; e.mt = 1.1; e.face = e.ax < 0 ? -1 : 1; } }
      else if (e.mode === 'dive') { go(e.ax, e.ay, 4.6); if (e.mt <= 0) { e.mode = 'dizzy'; e.mt = 1.8; } }
      else if (e.mt <= 0) { e.mode = 'chase'; e.mt = 1; }
    } else if (e.k === K.busker) {
      const k = td > 180 ? 1 : td < 130 ? -0.8 : 0; go(nx, ny, k);
      if (e.mt <= 0) { e.mt = 0.5; this.near(e.x, e.y, 110, o => { if (o.k !== K.busker && !isBoss(o.k)) o.fast = this.t + 0.7; }); }
    } else if (e.k === K.knife) { // dibe gelince atılır
      if (e.mode === 'dive') { go(e.ax, e.ay, 3); if (e.mt <= 0) { e.mode = 'chase'; e.mt = 2; } }
      else { go(nx, ny); if (e.mt <= 0 && td < 62) { e.mode = 'dive'; e.mt = 0.32; e.ax = nx; e.ay = ny; } }
    } else if (e.k === K.gunner) {
      if (e.mode === 'aim') { if (e.mt <= 0) { this.shoot(K.bullet, e.x + nx * 12, e.y - 4, Math.atan2(ny, nx), 135, 2, 7, null); this.fx.push(['shot']); e.mode = 'chase'; e.mt = 2.8 + this.rnd(); } }
      else { go(nx, ny, td > 165 ? 1 : td < 110 ? -0.8 : 0); if (e.mt <= 0 && td < 200) { e.mode = 'aim'; e.mt = 0.7; } }
    } else if (e.k === K.agent) {
      go(nx, ny); if (td < 26) tgt.slow = this.t + 0.4;
      if (e.mt <= 0 && td < 150) { e.mt = 5; this.fx.push(['say', e.x | 0, e.y | 0, 'SON 2 DAIRE']); }
    } else if (e.k === K.courier) {
      if (e.mode === 'chase') { if (td > 170) go(nx, ny); if (e.mt <= 0 && td < 260) { e.mode = 'aim'; e.mt = 0.6; } }
      else if (e.mode === 'aim') { if (e.mt <= 0) { e.mode = 'dive'; e.mt = 1.9; e.ax = nx; e.ay = ny; e.n = 0; } }
      else { go(e.ax, e.ay, 4); if (e.n < 3 && e.mt < 1.5 - e.n * 0.4) { e.n++; this.sauces.push({ id: this.id(), k: K.sauce, x: e.x, y: e.y, end: this.t + 4, fl: 0 }); } if (e.mt <= 0) { e.mode = 'chase'; e.mt = 1.6; } }
    } else if (e.k === K.dolmus) {
      if (e.mode === 'chase') { go(nx, ny); if (e.mt <= 0 && td < 260) { e.mode = 'aim'; e.mt = 0.9; e.ax = nx; e.ay = ny; this.fx.push(['horn']); } }
      else if (e.mode === 'aim') { if (e.mt <= 0) { e.mode = 'dive'; e.mt = 1.3; e.face = e.ax < 0 ? -1 : 1; } }
      else if (e.mode === 'dive') { go(e.ax, e.ay, 7); if (e.mt <= 0) { e.mode = 'dizzy'; e.mt = 1.8; this.drop(e, K.passenger, 4); } }
      else if (e.mt <= 0) { e.mode = 'chase'; e.mt = 2.5; }
    } else { const w = e.k === K.cat ? Math.sin(this.t * 6 + e.id) * 0.8 : 0; go(nx - ny * w, ny + nx * w); }
  }

  // Araçtan inen yolcular kapının önünde belirir.
  drop(e, k, n) { for (let i = 0; i < n; i++) { const f = this.addFoe(k); if (f) { f.x = e.x + (i - (n - 1) / 2) * 18; f.y = e.y + 24; } } }

  stepBoss(e, tgt, nx, ny, td, dt) {
    e.mt -= dt;
    if (e.k === K.metro) return this.stepMetro(e, tgt, dt);
    const end = e.mt <= 0, go = v => { e.x += nx * v * dt; e.y += ny * v * dt; }, to = (mode, mt) => { e.mode = mode; e.mt = mt; };
    const rush = (v, mt) => { to('dive', mt); e.vx = nx * v; e.vy = ny * v; e.face = nx < 0 ? -1 : 1; };
    if (e.mode === 'chase') {
      go(FOES[e.k].sp * (this.t < e.stun ? 0.5 : 1) * (e.k === K.selfie && td < 80 ? -0.6 : 1) + (td > 420 ? 160 : 0));
      if (!end) return;
      e.n++;
      if (e.k === K.boss && e.n % 3 === 0) {
        for (let i = 0; i < 6; i++) this.addFoe(K.pigeon);
        this.ring(e, 12); this.fx.push(['screech', e.x, e.y]); e.mt = 2.2;
      } else to('aim', e.k === K.selfie ? 0.95 : 0.7);
      if (e.k === K.tekel && e.n % 3 === 1) { e.call = 1; e.mt = 1.5; this.fx.push(['phone', e.x | 0, e.y | 0]); }
      e.ax = nx; e.ay = ny;
    } else if (e.mode === 'aim') {
      if (!end) return;
      if (e.k === K.boss) rush(340, 0.75);
      else if (e.k === K.burger) { to('jump', 0.85); const d = Math.min(td, 230); e.vx = (nx * d) / 0.85; e.vy = (ny * d) / 0.85; }
      else if (e.k === K.selfie) {
        this.fx.push(['flash', e.x | 0, e.y | 0]);
        // Flaşa sırtını dönen donmaz.
        for (const p of this.up) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < 170 && (p.dx * (e.x - p.x) + p.dy * (e.y - p.y)) / d > -0.1) { this.hurt(p, 8); p.frozen = this.t + 1; this.fx.push(['freeze', p.id]); } }
        if (e.n % 2 === 0) for (let i = 0; i < 9; i++) this.addFoe(K.tourist, (i / 9) * Math.PI * 2);
        to('chase', 2.6);
      } else if (e.k === K.ice) {
        const L = 210; this.fx.push(['hook', e.x | 0, e.y | 0, Math.round(e.x + e.ax * L), Math.round(e.y + e.ay * L)]);
        for (const p of this.up) { const ex = p.x - e.x, ey = p.y - e.y, along = ex * e.ax + ey * e.ay; if (along > 0 && along < L && Math.abs(ex * e.ay - ey * e.ax) < 17) p.pull = { x: e.x, y: e.y + 4, end: this.t + 0.8 }; }
        // Yerdeki boncukları da kapar, yenilince geri verir.
        let left = 14; this.gems = this.gems.filter(g => { if (left && Math.hypot(g.x - e.x, g.y - e.y) < 170) { left--; e.bag += g.v; return false; } return true; });
        to('chase', 2.3);
      } else if (e.k === K.builder && e.n % 2) { // etrafına bina diker, bir yanı açık kalır
        const a0 = this.rnd() * 6.28, n = 11, R = 80;
        for (let i = 0; i < n - 3; i++) { const a = a0 + (i / n) * Math.PI * 2; this.walls.push({ id: this.id(), k: K.wall, x: tgt.x + Math.cos(a) * R, y: tgt.y + Math.sin(a) * R, end: this.t + 5, fl: 0 }); }
        this.fx.push(['build', tgt.x | 0, tgt.y | 0]); to('chase', 1.2);
      } else if (e.k === K.builder) rush(310, 0.8);
      else if (e.k === K.tekel && e.call) {
        const rage = e.hp < e.max / 2; e.call = 0;
        for (let i = 0, n = rage ? 9 : 6; i < n; i++) if (this.foes.filter(f => f.k === K.gunner).length < 20) this.addFoe(K.gunner, (i / n) * Math.PI * 2);
        for (let i = 0; i < 5; i++) this.addFoe(K.knife);
        to('chase', 2.4);
      } else if (e.k === K.tekel) {
        if (e.n % 3 === 2) rush(330, 0.8); else { this.ring(e, 14, K.bullet); this.fx.push(['shot']); to('chase', 1.8); }
      } else { // hortlak tramvay
        for (let i = 0; i < 4; i++) { const f = this.addFoe(i % 2 ? K.tourist : K.flyer); if (f) { f.x = e.x + (i - 1.5) * 24; f.y = e.y + 26; } }
        if (e.hp < e.max / 2) this.ring(e, 14);
        rush(e.hp < e.max / 2 ? 370 : 310, 1.1);
      }
    } else {
      e.x += e.vx * dt; e.y += e.vy * dt;
      if (!end) return;
      if (e.mode === 'jump') {
        this.fx.push(['slam', e.x | 0, e.y | 0]);
        for (const p of this.up) if (Math.hypot(p.x - e.x, p.y - e.y) < 46) this.hurt(p, 20, e);
        this.sauces.push({ id: this.id(), k: K.sauce, x: e.x, y: e.y, end: this.t + 9, fl: 0 });
      }
      to('chase', e.k === K.ghost ? 1.3 : 2);
    }
  }
  // Metrobüs yandan hizalanır, boydan boya geçer, durakta kapı açar.
  stepMetro(e, tgt, dt) {
    const end = e.mt <= 0, to = (mode, mt) => { e.mode = mode; e.mt = mt; };
    if (e.mode === 'chase') {
      const side = e.side ||= 1, dx = tgt.x - side * 240 - e.x, dy = tgt.y - e.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d / dt, FOES[e.k].sp + (d > 400 ? 200 : 0));
      e.x += (dx / d) * v * dt; e.y += (dy / d) * v * dt;
      if (end && d < 60) { to('aim', 0.8); this.fx.push(['horn']); }
    } else if (e.mode === 'aim') { if (end) to('dive', 1.35); }
    else if (e.mode === 'dive') {
      e.face = e.side; e.x += e.side * (e.hp < e.max / 2 ? 430 : 360) * dt;
      if (end) { to('dizzy', 1.6); this.drop(e, K.passenger, 6); this.drop(e, K.knife, 3); }
    } else if (end) { e.side = e.x > tgt.x ? -1 : 1; to('chase', 1); }
  }
  ring(e, n, k = K.guano) { for (let i = 0; i < n; i++) this.shoot(k, e.x, e.y, (i / n) * Math.PI * 2 + e.n, 88, 3.5, 11, null); }

  hit(e, dmg, ang, knock, src, owner) {
    if (e.hp <= 0) return;
    if (owner) dmg *= 1 + 0.15 * (owner.p.aci || 0) + 0.1 * (owner.up.guc || 0);
    // Valiz önden gelen darbeyi keser; sersemlemiş scooterlı iki kat yer.
    const block = e.k === K.luggage && src !== 'tram' && Math.cos(ang) * e.ax + Math.sin(ang) * e.ay < -0.35;
    if (block) { dmg *= 0.2; knock *= 0.3; this.fx.push(['block', e.x | 0, e.y | 0]); }
    if (e.k === K.dolmus) knock *= 0.1;
    if (e.mode === 'dizzy') dmg *= 2;
    const big = !block && this.rnd() < 0.1;
    if (big) dmg *= 2;
    dmg = Math.max(1, Math.round(dmg));
    e.hp -= dmg; e.hurt = this.t; e.stun = this.t + 0.14;
    if (!isBoss(e.k)) { e.kx = Math.cos(ang) * knock; e.ky = Math.sin(ang) * knock; }
    this.fx.push(['hit', e.x | 0, e.y | 0, dmg, src, big ? 1 : 0, e.k]);
    if (e.hp > 0) return;
    this.kills++;
    this.fx.push(['kill', e.x | 0, e.y | 0, e.k, +ang.toFixed(2), e.face]);
    if (isBoss(e.k)) {
      this.beaten.push(e.k); this.gold += 15;
      if (e.k === BOSSES[this.map].at(-1).k) { this.gold += 60; this.phase = 'over'; this.won = true; return; }
      if (this.boss === e) this.boss = this.foes.find(o => o !== e && o.hp > 0 && isBoss(o.k)) || null;
      this.loot.push({ id: this.id(), k: K.chest, x: e.x, y: e.y, fl: 0 });
      if (e.k === K.burger) for (let i = 0; i < 7; i++) { const f = this.addFoe(K.slider); if (f) { const a = i * 0.9; f.x = e.x + Math.cos(a) * 24; f.y = e.y + Math.sin(a) * 24; f.kx = Math.cos(a) * 320; f.ky = Math.sin(a) * 320; } }
      if (e.bag) this.dropGem(e.x + 14, e.y, e.bag);
      return;
    }
    if (this.rnd() < 0.05 / this.live.length && this.loot.length < 60) this.loot.push({ id: this.id(), k: K.coin, x: e.x + 8, y: e.y, fl: 0 });
    this.dropGem(e.x, e.y, FOES[e.k].xp + e.bag);
    if (e.k === K.balloon) { // balonlar etrafındakileri savurur
      this.fx.push(['pop', e.x | 0, e.y | 0]);
      this.near(e.x, e.y, 80, o => { if (isBoss(o.k) || o === e) return; const a = Math.atan2(o.y - e.y, o.x - e.x); this.hit(o, 14, a, 460, 'balon', owner); o.stun = this.t + 0.5; });
    }
  }

  hurt(p, dmg, e) {
    if (this.t < p.safe || p.down) return;
    p.safe = this.t + 0.55;
    dmg *= this.D.dmg * foeDmg(this.t); p.hp -= dmg;
    if (e?.k === K.boss && p.w.simit) p.stolen = this.t + 5; // Dev Martı bir simidi kapar
    this.fx.push(['ouch', p.id, Math.round(dmg)]);
    if (p.hp > 0) return;
    if (p.lives > 0) { p.lives--; p.hp = p.max / 2; p.safe = this.t + 3; this.fx.push(['revive', p.id]); return; }
    p.hp = 0; p.down = true; p.pull = null; p.rev = 0; p.mv = false;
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
    this.fireNew(p, dt);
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
  fireNew(p, dt) {
    const w = p.w;
    if (w.zar) {
      const l = w.zar, tgt = this.nearest(p.x, p.y, 220);
      if (tgt && this.ready(p, 'zar', 1.35, dt)) {
        const lucky = this.rnd() < (l >= 4 ? 1 / 6 : 1 / 14), die = () => 1 + ((this.rnd() * 6) | 0), a = Math.atan2(tgt.y - p.y + 8, tgt.x - p.x);
        for (let i = 0; i < (l >= 5 ? 3 : 2); i++) {
          const v = lucky ? 6 : die();
          const s = this.shoot(K.die, p.x, p.y - 8, a + (i - 0.5) * 0.3, 230, 2.2, (l >= 3 ? 11 : 8) * (0.6 + v * 0.13), p, l >= 2 ? 5 : 3);
          if (s) { s.v = v; s.boom = lucky; }
        }
        if (lucky) this.fx.push(['duses', p.id]);
        this.swing(p, tgt.x - p.x);
      }
    }
    if (w.midye) {
      const l = w.midye;
      if (this.ready(p, 'midye', l >= 3 ? 1.1 : 1.5, dt)) for (let i = 0; i < (l >= 5 ? 2 : 1); i++) {
        const a = this.rnd() * 6.28, d = 8 + this.rnd() * 26, mine = this.mines.filter(m => m.owner === p);
        if (mine.length >= 14) mine[0].end = 0;
        this.mines.push({ id: this.id(), k: K.mine, x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, dmg: l >= 4 ? 34 : 21, r: l >= 2 ? 40 : 30, owner: p, on: this.t + 0.25, end: this.t + 14, fl: 0 });
      }
    }
    if (w.darbuka) {
      const l = w.darbuka;
      if (this.ready(p, 'darbuka', l >= 4 ? 1.15 : 1.45, dt)) {
        const big = l >= 3 && ++p.beat % 4 === 0, r = (54 + (l >= 2 ? 12 : 0) + (l >= 5 ? 14 : 0)) * (big ? 1.25 : 1);
        this.fx.push(['beat', p.id, Math.round(r), big ? 1 : 0]);
        this.near(p.x, p.y - 6, r, e => this.hit(e, lv([9, 11, 14, 17, 23], l) * (big ? 2 : 1), Math.atan2(e.y - p.y, e.x - p.x), 300, 'darbuka', p));
        this.swing(p, 0);
      }
    }
    const n = w.marti ? lv([1, 2, 2, 3, 4], w.marti) : 0, own = this.gulls.filter(g => g.owner === p);
    for (let i = own.length; i < n; i++) this.gulls.push({ id: this.id(), k: K.gull, x: p.x, y: p.y - 30, owner: p, n: i, tgt: null, rest: i * 0.3, fl: 0 });
  }
  boom(x, y, r, dmg, src, owner) {
    this.fx.push(['boom', x | 0, y | 0, r]);
    this.near(x, y, r, e => this.hit(e, dmg, Math.atan2(e.y - y, e.x - x), 200, src, owner));
  }
  stepMines() {
    this.mines = this.mines.filter(m => {
      if (m.owner.gone || this.t > m.end) return false;
      if (this.t < m.on) return true;
      let hot = false; this.near(m.x, m.y, 9, () => { hot = true; });
      if (hot) this.boom(m.x, m.y, m.r, m.dmg, 'midye', m.owner);
      return !hot;
    });
  }
  // Martı: sahibinin üstünde döner, hedef seçip dalar, vurunca geri döner.
  stepGulls(dt) {
    this.gulls = this.gulls.filter(g => !g.owner.gone);
    for (const g of this.gulls) {
      const p = g.owner, l = p.w.marti;
      if (g.tgt && (g.tgt.hp <= 0 || p.down || Math.hypot(g.tgt.x - p.x, g.tgt.y - p.y) > 260)) g.tgt = null;
      if (!g.tgt && !p.down && (g.rest -= dt) <= 0) {
        g.tgt = this.nearest(p.x, p.y, 210, new Set(this.gulls.map(o => o.tgt))) || this.nearest(p.x, p.y, 210);
      }
      const a = this.t * 1.6 + g.n * 1.57, tx = g.tgt ? g.tgt.x : p.x + Math.cos(a) * 30, ty = g.tgt ? g.tgt.y - 6 : p.y - 34 + Math.sin(a) * 12;
      const dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d / dt, g.tgt ? 230 : 60 + d * 3);
      g.x += (dx / d) * v * dt; g.y += (dy / d) * v * dt;
      if (Math.abs(dx) > 2) g.fl = (dx < 0 ? 1 : 0) | (g.tgt ? 8 : 0);
      if (g.tgt && d < g.tgt.r + 6) {
        this.hit(g.tgt, lv([12, 14, 19, 22, 26], l), Math.atan2(dy, dx), 150, 'marti', p);
        if (p.fu & 8) this.boom(g.x | 0, g.y | 0, 34, 18, 'balik', p);
        g.tgt = null; g.rest = 0.45 * 0.92 ** (p.p.kahve || 0);
      }
    }
  }
  swing(p, dx) { p.at = this.t; if (!p.mv && dx) p.face = dx < 0 ? -1 : 1; }
  tick(e, key, every, fn) { if (!(e.cd[key] > this.t)) { e.cd[key] = this.t + every; fn(); } }

  shoot(k, x, y, a, sp, life, dmg, owner, pierce = 1) {
    if (this.shots.length >= 120) return null;
    const s = { id: this.id(), k, x, y, a, sp, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, end: this.t + life, dmg, owner, pierce, seen: new Set(), fl: 0 };
    this.shots.push(s); return s;
  }
  stepShots(dt) {
    this.shots = this.shots.filter(s => {
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.fl = s.k === K.die ? s.v : Math.round((((s.a / (Math.PI * 2)) % 1) + 1) * 32) % 32;
      if (s.k === K.guano || s.k === K.bullet) {
        for (const p of this.up) if (Math.hypot(p.x - s.x, p.y - 6 - s.y) < 10) { this.hurt(p, s.dmg); return false; }
      } else this.near(s.x, s.y, 5, e => {
        if (s.pierce <= 0 || s.seen.has(e)) return;
        s.seen.add(e); s.pierce--;
        this.hit(e, s.dmg, s.a, 170, s.k === K.die ? 'zar' : 'balik', s.owner);
        if (s.k !== K.die) return;
        if (s.boom) { s.boom = false; this.boom(s.x, s.y, 58, 45, 'zar', s.owner); }
        const n = this.nearest(s.x, s.y, 130, s.seen);
        if (!n) { s.pierce = 0; return; }
        s.a = Math.atan2(n.y - s.y, n.x - s.x); s.vx = Math.cos(s.a) * s.sp; s.vy = Math.sin(s.a) * s.sp;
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
        g.to = up.find(p => Math.hypot(p.x - g.x, p.y - g.y) < (36 + 16 * (p.p.nazar || 0)) * (1 + 0.15 * (p.up.goz || 0))) || null;
        g.sp = -60;
      }
      if (!g.to) return true;
      const dx = g.to.x - g.x, dy = g.to.y - 6 - g.y, d = Math.hypot(dx, dy) || 1;
      g.sp += 620 * dt; g.x += (dx / d) * g.sp * dt; g.y += (dy / d) * g.sp * dt;
      if (d > 9) return true;
      this.xp += g.v; this.fx.push(['gem', g.to.id]); return false;
    });
    this.loot = this.loot.filter(c => {
      const p = up.find(o => Math.hypot(o.x - c.x, o.y - c.y) < (c.k === K.chest ? 20 : 26));
      if (!p) return true;
      if (c.k === K.coin) { this.gold++; this.fx.push(['coin', p.id]); } else this.openChest(p);
      return false;
    });
    this.teas = this.teas.filter(c => {
      const p = up.find(o => o.hp < o.max && Math.hypot(o.x - c.x, o.y - c.y) < 16);
      if (p) { const h = Math.min(c.heal, p.max - p.hp); p.hp += h; this.fx.push(['heal', p.id, Math.round(h)]); }
      return !p && this.t < c.end;
    });
  }

  // Sandık herkese elindeki bir şeyi yükseltir, bazen üç kere.
  openChest(p) {
    this.gold += 20;
    const n = this.rnd() < 0.2 ? 3 : 1;
    for (const o of this.live) {
      const got = [];
      for (let i = 0; i < n; i++) {
        const can = [...Object.keys(o.w).filter(k => o.w[k] < MAX_LV), ...Object.keys(o.p).filter(k => o.p[k] < MAX_LV)];
        if (!can.length) break;
        const k = can[(this.rnd() * can.length) | 0]; this.grant(o, k); got.push(k);
      }
      this.fx.push(['chest', o.id, got, p.id]);
    }
  }
  grant(p, k) {
    if (ITEMS[k].weapon) p.w[k] = (p.w[k] || 0) + 1;
    else if (k === 'ayran') p.hp = p.down ? 0 : Math.min(p.max, p.hp + 40);
    else {
      p.p[k] = (p.p[k] || 0) + 1;
      if (k === 'tursu') { p.max += 20; if (!p.down) p.hp += 20; }
    }
  }

  levelUp() {
    this.xp -= this.need; this.level++;
    this.phase = 'level'; this.levelLeft = LEVEL_WAIT;
    for (const p of this.live) { p.offer = this.makeOffer(p); p.picked = false; }
    this.fx.push(['level']);
  }
  makeOffer(p) {
    const draw = (from, n) => { const out = []; from = [...from]; while (out.length < n && from.length) out.push(from.splice((this.rnd() * from.length) | 0, 1)[0]); return out; };
    const ws = WEAPONS.filter(k => (p.w[k] || (Object.keys(p.w).length < slotsOf(p) ? 0 : MAX_LV)) < MAX_LV), ps = PASSIVES.filter(k => (p.p[k] || 0) < MAX_LV);
    const first = draw(ws, 1);
    const rest = draw([...ws, ...ps].filter(k => !first.includes(k)), 3 - first.length);
    const offer = [...first, ...rest];
    return offer.length ? offer : ['ayran'];
  }
  pick(pid, i) {
    const p = this.players[pid], k = p?.offer?.[i];
    if (this.phase !== 'level' || !k || p.picked) return false;
    p.picked = true;
    this.grant(p, k);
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
