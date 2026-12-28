// Odayı kuranın cihazı sunucudur. PeerJS yalnız tarayıcıları tanıştırır, oyun verisi doğrudan akar.
import { CHARS, DIFFS, MAPS, K, isBoss } from './sim.js';
import { cleanUp } from './meta.js';

const PREFIX = 'ketum-oyun-', ABC = 'ABCDEFGHJKMNPRSTUVYZ23456789';
export const MAX_PLAYERS = 4;
const V = 2; // ağ biçimi; değişince artar, eski sayfa açık kalan oyuncu uyarılır
const OLD = 'Oyun güncellenmiş. Odadaki herkes sayfayı yenilesin.';
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), n => ABC[n % ABC.length]).join('');
export const cleanCode = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const cleanName = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 12) || 'İsimsiz';
const cleanChar = c => (Object.hasOwn(CHARS, c) ? c : 'simitci');
const LOST = 'Bağlantı sunucusuna ulaşılamadı. İnternetini kontrol et. Claude önizlemesindeysen online orada çalışmaz.';
const makePeer = id => { if (!window.Peer || !window.RTCPeerConnection) throw new Error(LOST); return new window.Peer(id, window.PEER_OPTS ?? {}); };

// Konumlar için ikinci hat: kaybolan paket tekrar gönderilmez, arkasındakileri bekletmez. Olaylar ve oda mesajları PeerJS'in güvenilir hattında kalır.
function openFast(conn, on) {
  const c = conn.peerConnection.createDataChannel('hizli', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 });
  c.binaryType = 'arraybuffer'; c.onmessage = e => on(window.peerjs.util.unpack(e.data)); return c;
}
function sendFast(c, m) { if (c?.readyState === 'open' && c.bufferedAmount < 12000) c.send(window.peerjs.util.pack(m)); }

export class Host {
  constructor(me, on) { this.on = on; this.slots = [{ name: cleanName(me.name), ch: cleanChar(me.ch), up: cleanUp(me.up), conn: null }]; this.diff = me.diff; this.started = false; this.round = 0; }
  open(tries = 4) {
    return new Promise((ok, no) => {
      this.code = newCode(); this.peer = makePeer(PREFIX + this.code);
      this.peer.on('open', () => ok(this.code));
      this.peer.on('error', e => {
        if (e.type === 'unavailable-id' && tries) { this.peer.destroy(); this.open(tries - 1).then(ok, no); }
        else no(new Error(LOST)); // oda açıldıktan sonra gelirse etkisizdir, bağlı oyuncular kopmaz
      });
      this.peer.on('disconnected', () => { if (!this.closed && !this.peer.destroyed) setTimeout(() => !this.closed && this.peer.disconnected && !this.peer.destroyed && this.peer.reconnect(), 2000); });
      this.peer.on('connection', c => this.accept(c));
    });
  }
  accept(conn) {
    let slot = null;
    conn.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (!slot) {
        if (m.t !== 'hello') return;
        const why = m.v !== V ? OLD : this.started ? 'Tur başlamış. Bitince tekrar dene.' : this.slots.length >= MAX_PLAYERS ? 'Oda dolu, en fazla 4 kişi.' : '';
        if (why) { conn.send({ t: 'no', why }); setTimeout(() => conn.close(), 500); return; }
        slot = { name: cleanName(m.name), ch: cleanChar(m.ch), up: cleanUp(m.up), conn, seen: performance.now(), at: 0 };
        slot.fast = openFast(conn, q => {
          if (q?.t !== 'm' || !(q.at > slot.at)) return; // sırası geçmiş konum
          slot.at = q.at; slot.seen = performance.now(); if (this.started && slot.pid !== undefined) this.on.input(slot.pid, q);
        });
        this.slots.push(slot); this.lobby(); return;
      }
      slot.seen = performance.now();
      if (m.t === 'ch' && !this.started) { slot.ch = cleanChar(m.ch); this.lobby(); }
      else if (this.started && slot.pid !== undefined) this.on.input(slot.pid, m);
    });
    const gone = () => {
      const i = this.slots.indexOf(slot); if (i < 0) return;
      this.slots.splice(i, 1); if (this.started && slot.pid !== undefined) this.on.left(slot.pid); this.lobby();
    };
    conn.on('close', gone); conn.on('error', gone);
  }
  // Uygulaması kapanan telefon "close" göndermeyebilir.
  prune() { for (const s of [...this.slots]) if (s.conn && performance.now() - s.seen > 30000) s.conn.close(); }
  lobby() { if (this.started) return; const list = this.slots.map(({ name, ch }) => ({ name, ch })); this.slots.forEach((s, i) => s.conn?.open && s.conn.send({ t: 'lobby', v: V, list, you: i, diff: this.diff })); this.on.lobby(list, 0); }
  setChar(ch) { this.slots[0].ch = cleanChar(ch); this.lobby(); }
  setDiff(d) { this.diff = d; this.lobby(); }
  start(map) {
    this.started = true; this.round++;
    const roster = this.slots.map(({ name, ch, up }) => ({ name, ch, up }));
    this.slots.forEach((s, i) => { s.pid = i; s.still = newStill(); s.conn?.send({ t: 'start', r: this.round, roster, you: i, diff: this.diff, map }); });
    return roster;
  }
  backToLobby() { this.started = false; this.lobby(); }
  sendState(sim, fx) {
    const at = performance.now(), r = this.round;
    for (const s of this.slots) {
      if (!s.conn?.open || s.pid === undefined) continue;
      const near = nearFx(sim.players[s.pid], fx), sure = near.filter(f => !LOSSY.has(f[0]));
      if (sure.length && !(s.conn.dataChannel?.bufferedAmount > 60000)) s.conn.send({ t: 'f', r, at, fx: sure });
      if (s.fast.bufferedAmount < 12000) sendFast(s.fast, { r, at, ...encode(sim, s.pid, near.filter(f => LOSSY.has(f[0])).slice(-40), s.still) });
    }
  }
  close() { this.closed = true; this.peer?.destroy(); }
}

export class Client {
  constructor(me, on) { this.me = me; this.on = on; }
  join(code) {
    return new Promise((ok, no) => {
      this.peer = makePeer(undefined);
      const fail = m => { no(new Error(m)); this.close(); };
      const timer = setTimeout(() => fail('Odaya bağlanılamadı. Mobil internetteysen Wi-Fi ile dene.'), 15000);
      this.peer.on('error', e => { if (this.live) return; clearTimeout(timer); fail(e.type === 'peer-unavailable' ? 'Böyle bir oda yok. Kodu kontrol et.' : LOST); });
      this.peer.on('open', () => {
        this.conn = this.peer.connect(PREFIX + code, { reliable: true });
        this.conn.on('open', () => { this.fast = openFast(this.conn, m => this.on.s(m)); this.conn.send({ t: 'hello', v: V, ...this.me }); });
        this.conn.on('data', m => {
          if (m.t === 'no') { clearTimeout(timer); return fail(m.why); }
          if (m.t === 'lobby' && m.v !== V) { clearTimeout(timer); return fail(OLD); }
          if (!this.live) { this.live = true; clearTimeout(timer); this.beat = setInterval(() => this.send({ t: 'hi' }), 3000); ok(); }
          this.on[m.t]?.(m);
        });
        this.conn.on('close', () => { if (this.live && !this.closed) this.on.lost(); });
      });
    });
  }
  send(m) { if (this.conn?.open) this.conn.send(m); }
  quick(m) { sendFast(this.fast, { at: performance.now(), ...m }); }
  close() { this.closed = true; clearInterval(this.beat); this.peer?.destroy(); }
}

// --- anlık durum paketi: her alıcıya sadece ekranının çevresi gider ---
const SEE = 350, STRIDE = 8, FULL = 10, REPEAT = 3;
const STILL = new Set([K.gem, K.gem2, K.coin, K.chest, K.tea, K.mine, K.sauce, K.wall]); // yerinde duranlar
const LOSSY = new Set(['hit', 'kill']); // çoktur ve yalnız süstür, kaybolabilir
const r1 = n => Math.round(n * 10) / 10;
const seen = (p, x, y) => Math.abs(x - p.x) < SEE && Math.abs(y - p.y) < SEE;
const nearFx = (me, fx) => fx.filter(f => { const at = { hit: 1, kill: 1, splash: 2, boom: 1 }[f[0]]; return !at || seen(me, f[at], f[at + 1]); });
function write(list, ox, oy) {
  const buf = new ArrayBuffer(list.length * STRIDE), v = new DataView(buf);
  list.forEach((e, i) => { const o = i * STRIDE; v.setUint16(o, e.id); v.setUint8(o + 2, e.k); v.setUint8(o + 3, e.fl); v.setInt16(o + 4, Math.round((e.x - ox) * 4)); v.setInt16(o + 6, Math.round((e.y - oy) * 4)); });
  return buf;
}
function read(b, ox, oy, into) {
  const v = b instanceof ArrayBuffer ? new DataView(b) : new DataView(b.buffer, b.byteOffset, b.byteLength);
  for (let o = 0; o + STRIDE <= v.byteLength; o += STRIDE) into.set(v.getUint16(o), { k: v.getUint8(o + 2), fl: v.getUint8(o + 3), x: ox + v.getInt16(o + 4) / 4, y: oy + v.getInt16(o + 6) / 4 });
}
// Duran eşyaların hepsi FULL pakette bir gider. Arada yeni gelen ve kaybolan, kayba karşı REPEAT paket üst üste yazılır.
export const newStill = () => ({ n: 0, born: new Map(), dead: new Map() });
export function encode(sim, pid, fx, still) {
  const me = sim.players[pid], ox = Math.round(me.x), oy = Math.round(me.y), move = [], rest = [];
  for (const list of sim.lists) for (const e of list) if (isBoss(e.k) || e.k === K.chest || seen(me, e.x, e.y)) (STILL.has(e.k) && !e.to ? rest : move).push(e);
  const n = still.n++, full = n % FULL === 0, { born, dead } = still, now = new Set(rest.map(e => e.id));
  for (const id of born.keys()) if (!now.has(id)) { born.delete(id); dead.set(id, n); }
  for (const id of now) if (!born.has(id)) { born.set(id, n); dead.delete(id); }
  for (const [id, at] of dead) if (n - at >= REPEAT) dead.delete(id);
  const add = full ? rest : rest.filter(e => n - born.get(e.id) < REPEAT), del = [...dead.keys()];
  return {
    time: sim.t, ph: sim.phase, won: sim.won, lv: sim.level, xp: sim.xp, need: sim.need, kills: sim.kills, left: r1(sim.levelLeft),
    tram: { st: sim.tram.st, x: Math.round(sim.tram.x), y: sim.tram.y, dir: sim.tram.dir }, boss: sim.boss && { hp: sim.boss.hp, max: sim.boss.max, k: sim.boss.k }, gold: sim.gold, beaten: sim.beaten,
    pl: sim.players.map(p => ({ x: r1(p.x), y: r1(p.y), dx: p.dx, dy: p.dy, face: p.face, mv: p.mv, hp: p.hp, max: p.max, down: p.down, rev: r1(p.rev * 10) / 10, gone: p.gone, w: p.w, p: p.p, fu: p.fu, sn: p.sn, at: r1(p.at * 100) / 100, picked: p.picked, slow: r1(p.slow * 10) / 10, frozen: p.frozen, pull: p.pull })),
    offer: me.offer, fx, ox, oy, e: write(move, ox, oy), full, add: write(add, ox, oy), del,
  };
}

// İstemcinin gördüğü dünya. Sim ile aynı alan adlarını taşır, böylece çizim kodu ortaktır.
// Paketler DELAY kadar bekletilip sırayla oynatılır, böylece geç kalan paket ekranda takılma yapmaz.
// Paket tükenirse bekleme DELAY_MAX'a kadar uzar, internet düzelince yavaşça geri iner.
const DELAY = 120, DELAY_MAX = 220; // ms
export class RemoteView {
  constructor(roster, you, diff, map, round) {
    this.map = Object.hasOwn(MAPS, map) ? map : 'taksim'; this.round = round;
    this.diff = Object.hasOwn(DIFFS, diff) ? diff : 'normal'; this.gold = 0; this.beaten = [];
    this.me = you; this.t = 0; this.phase = 'play'; this.level = 1; this.xp = 0; this.need = 5; this.kills = 0; this.levelLeft = 0; this.won = false; this.boss = null;
    this.tram = { st: 0, x: 0, y: 0, dir: 1 }; this.fx = []; this.ents = new Map(); this.lists = [[]]; this.last = 0;
    this.queue = []; this.late = []; this.still = new Map(); this.at = 0; this.off = 0; this.delay = DELAY; this.cur = null; // cur: ekrandaki son paket
    this.players = roster.map((r, id) => ({ id, name: r.name, ch: r.ch, up: r.up, frozen: 0, slow: 0, pull: null, x: 0, y: 0, dx: 1, dy: 0, face: 1, hp: 1, max: 1, w: {}, p: {}, fu: 0, sn: 0, at: -9, down: false, rev: 0, gone: false, offer: null }));
  }
  // Güvenilir hattan gelen olaylar, ait oldukları anda oynar.
  events(m) { if (m.r === this.round) { this.late.push(m); if (this.late.length > 60) this.late.shift(); } }
  apply(m, now = performance.now()) {
    if (m.r !== this.round || !(m.at > this.at)) return;
    this.at = m.at;
    // İki cihazın saat farkı: en hızlı gelen paket belirler, yol kalıcı uzarsa yavaşça uyar.
    const d = now - m.at; this.off = !this.last || d < this.off ? d : this.off + (d - this.off) * 0.01;
    this.last = now / 1000;
    if (m.full) this.still = new Map(); for (const id of m.del) this.still.delete(id);
    read(m.add, m.ox, m.oy, this.still);
    const ents = new Map(this.still); read(m.e, m.ox, m.oy, ents);
    this.queue.push({ m, ents }); if (this.queue.length > 30) this.queue.shift(); // arka plandaki sekmede birikmesin
  }
  show(s) {
    const { m, ents } = s, first = !this.cur, next = new Map(); this.cur = s;
    this.phase = m.ph; this.won = m.won; this.level = m.lv; this.xp = m.xp; this.need = m.need; this.kills = m.kills; this.levelLeft = m.left; this.boss = m.boss; this.gold = m.gold; this.beaten = m.beaten;
    this.tram = { ...m.tram };
    m.pl.forEach((q, i) => {
      const p = this.players[i], { x, y, dx, dy, face, mv } = p;
      Object.assign(p, q);
      if (!first && i === this.me) Object.assign(p, { x, y }, q.down ? {} : { dx, dy, face, mv });
    });
    this.players[this.me].offer = m.offer;
    for (const [id, q] of ents) { const old = this.ents.get(id); next.set(id, Object.assign(old && near(old, q) ? old : { id }, q)); }
    this.ents = next; this.lists = [[...next.values()]]; this.fx.push(...m.fx);
  }
  advance(dt, now = performance.now()) {
    const dry = this.cur && !this.queue.length && now - this.off - this.delay > this.cur.m.at;
    this.delay = dry ? Math.min(DELAY_MAX, this.delay + dt * 1000) : Math.max(DELAY, this.delay - dt * 5);
    const at = now - this.off - this.delay;
    while (this.queue.length && (!this.cur || this.queue[0].m.at <= at)) this.show(this.queue.shift());
    this.late = this.late.filter(m => m.at > at || (this.fx.push(...m.fx), false));
    if (!this.cur) return;
    const a = this.cur, b = this.queue[0], past = Math.max(0, at - a.m.at), f = b ? Math.min(1, past / (b.m.at - a.m.at)) : 0, mix = (u, v) => u + (v - u) * f;
    this.t = b ? mix(a.m.time, b.m.time) : a.m.time + (this.phase === 'play' ? Math.min(past, 500) / 1000 : 0);
    for (const e of this.lists[0]) { const u = a.ents.get(e.id), v = b?.ents.get(e.id), go = v && near(u, v); e.x = go ? mix(u.x, v.x) : u.x; e.y = go ? mix(u.y, v.y) : u.y; }
    const k = 1 - Math.exp(-14 * dt);
    this.players.forEach((p, i) => {
      const u = a.m.pl[i], v = b?.m.pl[i] ?? u, x = mix(u.x, v.x), y = mix(u.y, v.y);
      if (i !== this.me) { p.x = x; p.y = y; } else if (p.down) { p.x += (x - p.x) * k; p.y += (y - p.y) * k; }
    });
    if (this.tram.st === 2 && b?.m.tram.st === 2) this.tram.x = mix(a.m.tram.x, b.m.tram.x);
  }
  get sauces() { return this.lists[0].filter(e => e.k === K.sauce); }
  get walls() { return this.lists[0].filter(e => e.k === K.wall); }
  get stale() { return this.last && performance.now() / 1000 - this.last > 2.5; }
}
const near = (a, b) => a.k === b.k && Math.hypot(a.x - b.x, a.y - b.y) < 120; // yoksa ışınlanmıştır ya da numarası yeniden kullanılmıştır
