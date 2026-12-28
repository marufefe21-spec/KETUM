// Odayı kuranın cihazı sunucudur. PeerJS yalnız tarayıcıları tanıştırır, oyun verisi doğrudan akar.
import { CHARS, DIFFS, MAPS, K, isBoss } from './sim.js';
import { cleanUp } from './meta.js';

const PREFIX = 'ketum-oyun-', ABC = 'ABCDEFGHJKMNPRSTUVYZ23456789';
export const MAX_PLAYERS = 4;
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), n => ABC[n % ABC.length]).join('');
export const cleanCode = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const cleanName = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 12) || 'İsimsiz';
const cleanChar = c => (Object.hasOwn(CHARS, c) ? c : 'simitci');
const LOST = 'Bağlantı sunucusuna ulaşılamadı. İnternetini kontrol et. Claude önizlemesindeysen online orada çalışmaz.';
const makePeer = id => { if (!window.Peer || !window.RTCPeerConnection) throw new Error(LOST); return new window.Peer(id, window.PEER_OPTS ?? {}); };

export class Host {
  constructor(me, on) { this.on = on; this.slots = [{ name: cleanName(me.name), ch: cleanChar(me.ch), up: cleanUp(me.up), conn: null }]; this.diff = me.diff; this.started = false; }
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
        const why = this.started ? 'Tur başlamış. Bitince tekrar dene.' : this.slots.length >= MAX_PLAYERS ? 'Oda dolu, en fazla 4 kişi.' : '';
        if (why) { conn.send({ t: 'no', why }); setTimeout(() => conn.close(), 500); return; }
        slot = { name: cleanName(m.name), ch: cleanChar(m.ch), up: cleanUp(m.up), conn, seen: performance.now() };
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
  lobby() { if (this.started) return; const list = this.slots.map(({ name, ch }) => ({ name, ch })); this.slots.forEach((s, i) => s.conn?.open && s.conn.send({ t: 'lobby', list, you: i, diff: this.diff })); this.on.lobby(list, 0); }
  setChar(ch) { this.slots[0].ch = cleanChar(ch); this.lobby(); }
  setDiff(d) { this.diff = d; this.lobby(); }
  start(map) {
    this.started = true;
    const roster = this.slots.map(({ name, ch, up }) => ({ name, ch, up }));
    this.slots.forEach((s, i) => { s.pid = i; s.conn?.send({ t: 'start', roster, you: i, diff: this.diff, map }); });
    return roster;
  }
  backToLobby() { this.started = false; this.lobby(); }
  sendState(sim, fx) {
    for (const s of this.slots) if (s.conn?.open && s.pid !== undefined && !((s.conn.dataChannel?.bufferedAmount || 0) > 60000)) s.conn.send(encode(sim, s.pid, fx));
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
        this.conn.on('open', () => this.conn.send({ t: 'hello', ...this.me }));
        this.conn.on('data', m => {
          if (m.t === 'no') { clearTimeout(timer); return fail(m.why); }
          if (!this.live) { this.live = true; clearTimeout(timer); this.beat = setInterval(() => this.send({ t: 'hi' }), 3000); ok(); }
          this.on[m.t]?.(m);
        });
        this.conn.on('close', () => { if (this.live && !this.closed) this.on.lost(); });
      });
    });
  }
  send(m) { if (this.conn?.open) this.conn.send(m); }
  close() { this.closed = true; clearInterval(this.beat); this.peer?.destroy(); }
}

// --- anlık durum paketi: her alıcıya sadece ekranının çevresi gider ---
const SEE = 350, STRIDE = 8;
const r1 = n => Math.round(n * 10) / 10;
export function encode(sim, pid, fx) {
  const me = sim.players[pid], ox = Math.round(me.x), oy = Math.round(me.y), out = [];
  for (const list of sim.lists) for (const e of list) if (isBoss(e.k) || e.k === K.chest || (Math.abs(e.x - ox) < SEE && Math.abs(e.y - oy) < SEE)) out.push(e);
  const buf = new ArrayBuffer(out.length * STRIDE), v = new DataView(buf);
  out.forEach((e, i) => { const o = i * STRIDE; v.setUint16(o, e.id); v.setUint8(o + 2, e.k); v.setUint8(o + 3, e.fl); v.setInt16(o + 4, Math.round((e.x - ox) * 4)); v.setInt16(o + 6, Math.round((e.y - oy) * 4)); });
  const far = f => { const at = { hit: 1, kill: 1, splash: 2, boom: 1 }[f[0]]; return at && (Math.abs(f[at] - ox) > SEE || Math.abs(f[at + 1] - oy) > SEE); };
  const near = fx.filter(f => !far(f)), key = near.filter(f => f[0] !== 'hit'), hits = near.filter(f => f[0] === 'hit').slice(-30);
  return {
    t: 's', time: r1(sim.t * 100) / 100, ph: sim.phase, won: sim.won, lv: sim.level, xp: sim.xp, need: sim.need, kills: sim.kills, left: r1(sim.levelLeft),
    tram: { st: sim.tram.st, x: Math.round(sim.tram.x), y: sim.tram.y, dir: sim.tram.dir }, boss: sim.boss && { hp: sim.boss.hp, max: sim.boss.max, k: sim.boss.k }, gold: sim.gold, beaten: sim.beaten,
    pl: sim.players.map(p => ({ x: r1(p.x), y: r1(p.y), dx: p.dx, dy: p.dy, face: p.face, mv: p.mv, hp: p.hp, max: p.max, down: p.down, rev: r1(p.rev * 10) / 10, gone: p.gone, w: p.w, p: p.p, fu: p.fu, sn: p.sn, at: r1(p.at * 100) / 100, picked: p.picked, slow: r1(p.slow * 10) / 10, frozen: p.frozen, pull: p.pull })),
    offer: me.offer, fx: [...key, ...hits], ox, oy, e: buf,
  };
}

// İstemcinin gördüğü dünya. Sim ile aynı alan adlarını taşır, böylece çizim kodu ortaktır.
export class RemoteView {
  constructor(roster, you, diff, map) {
    this.map = Object.hasOwn(MAPS, map) ? map : 'taksim';
    this.diff = Object.hasOwn(DIFFS, diff) ? diff : 'normal'; this.gold = 0; this.beaten = [];
    this.me = you; this.t = 0; this.phase = 'play'; this.level = 1; this.xp = 0; this.need = 5; this.kills = 0; this.levelLeft = 0; this.won = false; this.boss = null;
    this.tram = { st: 0, x: 0, y: 0, dir: 1 }; this.fx = []; this.ents = new Map(); this.lists = [[]]; this.last = 0; this.gap = 0.07;
    this.players = roster.map((r, id) => ({ id, name: r.name, ch: r.ch, up: r.up, frozen: 0, slow: 0, pull: null, x: 0, y: 0, dx: 1, dy: 0, face: 1, hp: 1, max: 1, w: {}, p: {}, fu: 0, sn: 0, at: -9, down: false, rev: 0, gone: false, offer: null }));
  }
  apply(m) {
    const now = performance.now() / 1000, first = !this.last;
    if (!first) this.gap += (Math.min(0.25, now - this.last) - this.gap) * 0.1;
    this.last = now; this.srvT = m.time; if (first || Math.abs(this.t - m.time) > 0.5) this.t = m.time;
    this.phase = m.ph; this.won = m.won; this.level = m.lv; this.xp = m.xp; this.need = m.need; this.kills = m.kills; this.levelLeft = m.left; this.boss = m.boss; this.gold = m.gold; this.beaten = m.beaten;
    if (this.tram.st !== m.tram.st) this.tram = { ...m.tram }; Object.assign(this.tram, { tx: m.tram.x, y: m.tram.y, dir: m.tram.dir });
    m.pl.forEach((s, i) => {
      const p = this.players[i], keep = { x: p.x, y: p.y, dx: p.dx, dy: p.dy, face: p.face, mv: p.mv };
      Object.assign(p, s, { tx: s.x, ty: s.y });
      if (!first) { p.x = keep.x; p.y = keep.y; if (i === this.me && !s.down) Object.assign(p, keep); }
    });
    this.players[this.me].offer = m.offer;
    const raw = m.e instanceof ArrayBuffer ? new DataView(m.e) : new DataView(m.e.buffer, m.e.byteOffset, m.e.byteLength), next = new Map();
    for (let o = 0; o + STRIDE <= raw.byteLength; o += STRIDE) {
      const id = raw.getUint16(o), k = raw.getUint8(o + 2), x = m.ox + raw.getInt16(o + 4) / 4, y = m.oy + raw.getInt16(o + 6) / 4, old = this.ents.get(id);
      const e = old && old.k === k && Math.hypot(old.x - x, old.y - y) < 120 ? old : { id, k, x, y };
      e.fl = raw.getUint8(o + 3); e.sx = e.x; e.sy = e.y; e.tx = x; e.ty = y; next.set(id, e);
    }
    this.ents = next; this.lists = [[...next.values()]]; this.fx.push(...m.fx);
  }
  advance(dt) {
    if (this.phase === 'play') { this.t += dt; this.t += (this.srvT + (performance.now() / 1000 - this.last) - this.t) * Math.min(1, dt * 4); }
    const a = Math.min(1.2, (performance.now() / 1000 - this.last) / this.gap);
    for (const e of this.lists[0]) { e.x = e.sx + (e.tx - e.sx) * a; e.y = e.sy + (e.ty - e.sy) * a; }
    const k = 1 - Math.exp(-14 * dt);
    for (const p of this.players) if (p.id !== this.me || p.down) { p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; }
    if (this.tram.st === 2) { this.tram.x += this.tram.dir * 380 * dt; this.tram.x += (this.tram.tx + this.tram.dir * 15 - this.tram.x) * Math.min(1, dt * 5); }
  }
  get sauces() { return this.lists[0].filter(e => e.k === K.sauce); }
  get walls() { return this.lists[0].filter(e => e.k === K.wall); }
  get stale() { return this.last && performance.now() / 1000 - this.last > 2.5; }
}
