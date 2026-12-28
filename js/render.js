import { actor, icon, prop, tramSprite, PEOPLE, INK } from './sprites.js';
import { K, TILE, simitRadius, simitAngle, donerAngle } from './sim.js';

const KIND = { [K.pigeon]: 'pigeon', [K.tourist]: 'tourist', [K.flyer]: 'flyer', [K.boss]: 'boss' };
const ITEM = { [K.gem]: 'gem', [K.gem2]: 'gem2', [K.tea]: 'cay', [K.guano]: 'guano', [K.fish]: 'balik' };
const PROPS = [['monument', 430, 175], ['tree', 70, 108], ['tree', 138, 84], ['tree', 205, 126], ['bench', 122, 168], ['bench', 545, 205], ['metro', 575, 110], ['cart', 335, 400], ['kiosk', 215, 445],
  ['lamp', 30, 262], ['lamp', 262, 262], ['lamp', 500, 262], ['lamp', 120, 385], ['lamp', 440, 385], ['tree', 590, 440], ['tree', 40, 470]];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rnd = (a, b) => a + Math.random() * (b - a);
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

function makeGround() {
  const c = canvas(TILE.w, TILE.h), g = c.getContext('2d');
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const stones = ['#6d6179', '#685c74', '#71657c', '#665a73', '#6b5f77'];
  g.fillStyle = '#5b5068'; g.fillRect(0, 0, TILE.w, TILE.h);
  for (let y = 0; y < TILE.h; y += 8) for (let x = -8; x < TILE.w; x += 16) {
    const ox = x + (y / 8 % 2) * 8; g.fillStyle = stones[(r() * 5) | 0];
    g.fillRect(ox, y, 15, 7); if (ox < 0) g.fillRect(ox + TILE.w, y, 15, 7);
  }
  // İstiklal'in açık renk şeritleri
  g.fillStyle = '#857893';
  for (let y = 236; y <= 356; y += 120) for (let x = 0; x < TILE.w; x += 8) g.fillRect(x, y, 7, 7);
  for (let x = 0; x < TILE.w; x += 80) for (let y = 360; y < TILE.h + 232; y += 8) g.fillRect(x, y % TILE.h, 7, 7);
  // meydan halkası
  for (let y = 60; y < 232; y++) for (let x = 300; x < 560; x++) {
    const d = Math.hypot(x - 430, (y - 160) * 1.7);
    if ((d > 108 && d < 118) || (d > 72 && d < 76)) { g.fillStyle = d > 100 ? '#8d8099' : '#7b6e88'; g.fillRect(x, y, 1, 1); }
  }
  // Gezi köşesi
  g.fillStyle = '#9a8ca4'; g.fillRect(20, 24, 226, 122); g.fillStyle = '#4e4560'; g.fillRect(20, 146, 226, 2);
  g.fillStyle = '#4d7257'; g.fillRect(24, 28, 218, 114);
  for (let i = 0; i < 420; i++) { g.fillStyle = ['#578060', '#456a53', '#638d62'][i % 3]; g.fillRect(24 + r() * 215, 28 + r() * 111, i % 4 ? 2 : 1, 2); }
  for (let i = 0; i < 26; i++) { g.fillStyle = ['#f0a0a8', '#ffe39a', '#fff'][i % 3]; g.fillRect(30 + r() * 205, 34 + r() * 100, 2, 2); }
  // tramvay yolu
  const R = TILE.rail;
  g.fillStyle = '#51475f'; g.fillRect(0, R - 6, TILE.w, 34);
  g.fillStyle = '#5b5069'; for (let x = 0; x < TILE.w; x += 20) g.fillRect(x, R - 4, 10, 30);
  for (const y of [R + 2, R + 18]) { g.fillStyle = '#2f2740'; g.fillRect(0, y, TILE.w, 4); g.fillStyle = '#c0b6cc'; g.fillRect(0, y, TILE.w, 1); g.fillStyle = '#8b8099'; g.fillRect(0, y + 1, TILE.w, 1); }
  // rögar, çatlak, simit kırığı
  for (const [x, y] of [[300, 440], [600, 60]]) { g.fillStyle = '#463c54'; g.fillRect(x, y, 14, 14); g.fillStyle = '#6a5f78'; for (let i = 2; i < 13; i += 3) g.fillRect(x + 2, y + i, 10, 1); }
  // lamba ışığı
  for (const [n, x, y] of PROPS) if (n === 'lamp') for (const [rad, a] of [[62, .07], [44, .08], [26, .1]]) {
    g.fillStyle = `rgba(255,200,110,${a})`;
    for (let j = -rad; j <= rad; j += 2) { const w = Math.sqrt(rad * rad - j * j) & ~1; g.fillRect(x - w, y - 4 + (j >> 1), w * 2, 1); }
  }
  return c;
}

// Piksel piksel boyanan efekt kareleri
function paint(size, fn) {
  const c = canvas(size, size), g = c.getContext('2d'), im = g.createImageData(size, size), m = size / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const v = fn(x + 0.5 - m, y + 0.5 - m, x, y);
    if (v) { const i = (y * size + x) * 4; im.data[i] = v >> 16; im.data[i + 1] = (v >> 8) & 255; im.data[i + 2] = v & 255; im.data[i + 3] = 255; }
  }
  g.putImageData(im, 0, 0); return c;
}
const cache = new Map(), memo = (k, f) => cache.get(k) || (cache.set(k, f()), cache.get(k));
const STAR = { simit: 0xffb03b, balik: 0x6fd0f5, bicak: 0xff6b5e, cay: 0xff9a72, tram: 0xffd23e };
const star = (src, f, big) => memo(`*${src}${f}${big}`, () => paint(big ? 52 : 34, (x, y) => {
  const R = (big ? 1.5 : 1) * [7, 13, 16, 16][f], a = Math.atan2(y, x), d = Math.hypot(x, y);
  const spike = R * (0.42 + 0.58 * Math.abs(Math.cos(a * 2 + 0.5)) ** 3);
  if (d > spike) return 0;
  if (f === 0) return 0xffffff;
  if (f === 1) return d < spike * 0.62 ? 0xffffff : STAR[src];
  return d > spike * (f === 2 ? 0.55 : 0.82) ? STAR[src] : 0;
}));
const SLASH_F = 6;
const slash = (R, dir, f) => memo(`/${R}${dir}${f}`, () => paint(R * 2 + 6, (x, y, px, py) => {
  let a = Math.atan2(y, x) - (dir / 24) * Math.PI * 2; a = Math.atan2(Math.sin(a), Math.cos(a));
  const head = -1.35 + 2.7 * Math.min(1, (f + 1.6) / 4), tail = -1.35 + 2.7 * Math.max(0, (f - 1.5) / 4.2);
  if (a > head || a < tail) return 0;
  const k = (a - tail) / (head - tail || 1), d = Math.hypot(x, y), th = R * 0.44 * Math.sin(Math.min(1, k * 1.1) * 2.3) * (f > 3 ? 0.6 : 1);
  const u = (R - d) / (th || 1);
  if (u < 0 || u > 1) return 0;
  if (k < 0.3 && (px + py) % 2) return 0;
  return u < 0.3 ? 0xffffff : u < 0.62 ? 0xffe3b0 : u < 0.85 ? 0xff9d5e : 0xe0483f;
}));
const ROWS = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71122', '75757', '75717'];
const digit = (d, col) => memo('#' + d + col, () => {
  const c = canvas(5, 7), g = c.getContext('2d'), on = [];
  for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (d === '+' ? (y === 2 || (x === 1 && y > 0 && y < 4)) : d === '!' ? x === 1 && y !== 3 : (+ROWS[d][y] >> (2 - x)) & 1) on.push([x + 1, y + 1]);
  g.fillStyle = INK; for (const [x, y] of on) g.fillRect(x - 1, y - 1, 3, 3);
  g.fillStyle = col; for (const [x, y] of on) g.fillRect(x, y, 1, 1);
  return c;
});

export class Renderer {
  constructor(cv) {
    this.cv = cv; this.g = cv.getContext('2d', { alpha: false });
    this.ground = null; this.reset(); this.resize();
    addEventListener('resize', () => this.resize());
  }
  reset() { this.parts = []; this.nums = []; this.anims = []; this.shake = 0; this.cam = null; this.clock = 0; }
  resize() {
    const d = devicePixelRatio || 1, W = Math.max(1, innerWidth * d), H = Math.max(1, innerHeight * d);
    this.scale = Math.max(1, Math.round(Math.sqrt((W * H) / 130000)));
    this.w = this.cv.width = Math.ceil(W / this.scale); this.h = this.cv.height = Math.ceil(H / this.scale);
    this.cv.style.width = (this.w * this.scale) / d + 'px'; this.cv.style.height = (this.h * this.scale) / d + 'px';
    this.css = this.scale / d;
    this.g.imageSmoothingEnabled = false;
  }
  jolt(n) { if (!calm.matches) this.shake = Math.min(7, Math.max(this.shake, n)); }

  // --- olayları animasyona çevirir ---
  fx(list, view, me) {
    const P = id => view.players[id];
    for (const [type, ...a] of list) {
      if (type === 'hit') {
        const [x, y, dmg, src, big, k] = a, h = k === K.boss ? 26 : k === K.pigeon ? 6 : 14;
        if (this.anims.length < 90) this.anims.push({ t: 'star', src, big, x: x + rnd(-3, 3), y: y - h, life: 0.2, max: 0.2 });
        if (this.nums.length < 70) this.nums.push({ s: String(dmg), x: x + rnd(-5, 5), y: y - h - 10, vy: -70, life: 0.6, col: big ? '#ffd23e' : '#ffffff', z: big ? 2 : 1 });
        const n = big ? 9 : 4;
        if (src === 'cay') this.burst(x, y - h, n, { col: ['#fff', '#ffe0cc', '#e9d3dc'], sp: 26, g: -60, life: 0.5, z: 3 });
        else if (src === 'balik') this.burst(x, y - h, n, { col: ['#d6edf4', '#6fd0f5', '#fff'], sp: 95, g: 260, life: 0.35, z: 2 });
        else if (src === 'simit') this.burst(x, y - h, n, { col: ['#e0913a', '#ffe9b0', '#b9641f'], sp: 80, g: 260, life: 0.4, z: 2 });
        else this.burst(x, y - h, n + 1, { col: ['#fff', '#ffe3b0', '#ff6b5e'], sp: 130, g: 120, life: 0.28, z: 2 });
        if (big) this.jolt(2);
      } else if (type === 'kill') {
        const [x, y, k, ang, face] = a;
        this.anims.push({ t: 'body', k, face, ang, x, y, life: 0.42, max: 0.42, spin: rnd(3, 6) * (Math.cos(ang) < 0 ? -1 : 1) });
        if (k === K.pigeon) this.burst(x, y - 6, 7, { col: ['#a9acc0', '#666985', '#fff'], sp: 60, g: 30, life: 0.8, z: 2, flut: 1 });
        else if (k === K.flyer) this.burst(x, y - 16, 9, { col: ['#f3efe6', '#fff', '#d8505a'], sp: 80, g: 45, life: 1, z: 4, flut: 1 });
        else if (k === K.tourist) this.burst(x, y - 16, 8, { col: ['#e8c867', '#7fae8e', '#d9c08c', '#a9dbe8'], sp: 90, g: 200, life: 0.55, z: 3 });
        else { this.burst(x, y - 24, 60, { col: ['#fff', '#c5cddb', '#35304a', '#e0913a'], sp: 170, g: 40, life: 1.6, z: 3, flut: 1 }); this.jolt(7); }
      } else if (type === 'slash') {
        const [id, ang, R] = a, p = P(id); if (!p) continue;
        this.anims.push({ t: 'slash', p, ang, R, life: 0.22, max: 0.22 });
        if (id === me) this.jolt(1.2);
      } else if (type === 'splash') {
        const [id, x, y, r] = a, p = P(id);
        if (p) this.anims.push({ t: 'pour', x0: p.x, y0: p.y - 14, x, y, life: 0.12, max: 0.12 });
        this.anims.push({ t: 'pool', x, y, r, life: 0.55, max: 0.55 });
        this.burst(x, y - 4, 12, { col: ['#d8402a', '#ff9a72', '#fff'], sp: 90, g: 220, life: 0.4, z: 2 });
        this.burst(x, y - 8, 7, { col: ['#fff', '#eadfe6'], sp: 16, g: -45, life: 0.9, z: 4 });
      } else if (type === 'ouch') {
        const p = P(a[0]); if (!p) continue;
        p.ouch = this.clock; this.nums.push({ s: String(a[1]), x: p.x, y: p.y - 38, vy: -60, life: 0.7, col: '#ff6b5e', z: 1 });
        this.burst(p.x, p.y - 14, 6, { col: ['#ff6b5e', '#fff'], sp: 80, g: 200, life: 0.35, z: 2 });
        if (a[0] === me) this.jolt(4);
      } else if (type === 'heal' || type === 'revive') {
        const p = P(a[0]); if (!p) continue;
        if (a[1]) this.nums.push({ s: '+' + a[1], x: p.x, y: p.y - 38, vy: -45, life: 0.9, col: '#8ff0a0', z: 1 });
        this.burst(p.x, p.y - 12, 14, { col: ['#8ff0a0', '#fff', '#ffd98a'], sp: 40, g: -70, life: 0.7, z: 2 });
      } else if (type === 'fuse') {
        const p = P(a[0]); if (!p) continue;
        this.anims.push({ t: 'ring', p, life: 0.5, max: 0.5 });
        this.burst(p.x, p.y - 12, 26, { col: ['#ffd23e', '#fff', '#ff6b5e', '#6fd0f5'], sp: 140, g: 0, life: 0.6, z: 3 }); this.jolt(3);
      } else if (type === 'level') for (const p of view.players) if (!p.gone) this.anims.push({ t: 'ring', p, life: 0.6, max: 0.6 });
      else if (type === 'screech') this.jolt(5);
    }
  }
  burst(x, y, n, o) {
    for (let i = 0; i < n && this.parts.length < 500; i++) {
      const a = rnd(0, 6.28), s = rnd(0.3, 1) * o.sp;
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.8, g: o.g, life: o.life * rnd(0.6, 1), max: o.life, col: o.col[(Math.random() * o.col.length) | 0], z: o.z, flut: o.flut ? rnd(0, 6) : 0 });
    }
  }

  // --- kare ---
  draw(view, me, dt) {
    const g = this.g, { w, h } = this, my = view.players[me], t = view.t;
    this.clock += dt;
    const focus = my;
    this.cam ??= { x: focus.x, y: focus.y };
    const k = 1 - Math.exp(-12 * dt); this.cam.x += (focus.x - this.cam.x) * k; this.cam.y += (focus.y - this.cam.y) * k;
    this.shake = Math.max(0, this.shake - dt * 18);
    const cx = Math.round(this.cam.x - w / 2 + rnd(-1, 1) * this.shake), cy = Math.round(this.cam.y - 10 - h / 2 + rnd(-1, 1) * this.shake);
    g.setTransform(1, 0, 0, 1, 0, 0);
    this.ground ??= makeGround();
    const tx0 = Math.floor(cx / TILE.w), ty0 = Math.floor(cy / TILE.h), jobs = [];
    for (let ty = ty0; ty * TILE.h < cy + h + 90; ty++) for (let tx = tx0 - 1; tx * TILE.w < cx + w + 40; tx++) {
      const ox = tx * TILE.w - cx, oy = ty * TILE.h - cy;
      g.drawImage(this.ground, ox, oy);
      for (const [n, px, py] of PROPS) {
        const im = prop(n), x = ox + px - (im.width >> 1), y = oy + py - im.height;
        if (x > w || x + im.width < 0 || y > h || y + im.height < 0) continue;
        const wx = px + tx * TILE.w, wy = py + ty * TILE.h;
        const hides = Math.abs(my.x - wx) < im.width / 2 + 6 && my.y < wy && my.y > wy - im.height;
        jobs.push([wy, () => { this.shadow(px + ox, py + oy - 1, im.width * 0.4); if (hides) g.globalAlpha = 0.45; g.drawImage(im, x, y); g.globalAlpha = 1; }]);
      }
    }
    const see = (o, m = 50) => o.x > cx - m && o.x < cx + w + m && o.y > cy - m && o.y < cy + h + m;

    // yerdeki şeyler
    const T = view.tram;
    if (T.st === 1 && (this.clock * 6 | 0) % 2) { g.fillStyle = 'rgba(255,90,70,.45)'; for (let x = -((cx % 16) + 16) % 16; x < w; x += 16) g.fillRect(x, T.y - 6 - cy, 9, 34); }
    for (const a of this.anims) if (a.t === 'pool') {
      const f = a.life / a.max, r = a.r * Math.min(1, (1 - f) * 5 + 0.3);
      g.globalAlpha = f > 0.35 ? 0.85 : f * 2.4; this.disc(a.x - cx, a.y - cy, r, '#8f2a20'); this.disc(a.x - cx, a.y - cy, r - 2, '#d8402a'); this.disc(a.x - cx - r * 0.2, a.y - cy - 1, r * 0.55, '#ff8a5e'); g.globalAlpha = 1;
    }
    for (const list of view.lists) for (const e of list) {
      if (!see(e)) continue;
      const x = Math.round(e.x - cx), y = Math.round(e.y - cy);
      if (KIND[e.k]) jobs.push([e.y + (e.k === K.boss ? 60 : 0), () => this.foe(e, x, y, t)]);
      else if (e.k === K.fish) jobs.push([e.y + 8, () => { this.shadow(x, y + 10, 5); this.spin(icon('balik'), x, y, (e.fl / 32) * Math.PI * 2 + Math.sin(t * 30 + e.id) * 0.25); }]);
      else {
        const im = icon(ITEM[e.k]), bob = e.k === K.guano ? 0 : Math.round(Math.sin(this.clock * 4 + e.id) * 1.4);
        this.shadow(x, y + 1, im.width * 0.3);
        g.drawImage(im, x - (im.width >> 1), y - im.height + 2 + bob);
        if (e.k === K.tea && (this.clock * 3 + e.id | 0) % 3 === 0 && Math.random() < 0.15) this.burst(e.x, e.y - 18, 1, { col: ['#fff'], sp: 5, g: -30, life: 0.8, z: 2 });
      }
    }
    for (const p of view.players) if (!p.gone) jobs.push([p.y, () => this.player(p, Math.round(p.x - cx), Math.round(p.y - cy), t, me)]);
    if (T.st === 2) jobs.push([T.y + 24, () => {
      const im = tramSprite(T.dir < 0), x = Math.round(T.x - cx - im.width / 2), y = Math.round(T.y + 26 - cy - im.height + Math.sin(this.clock * 40));
      this.shadow(x + 60, y + im.height - 2, 58); g.drawImage(im, x, y);
      if (see(T, 90)) { this.jolt(1.5); this.burst(T.x - T.dir * 50, T.y + 20, 1, { col: ['#ffd23e', '#fff'], sp: 60, g: 120, life: 0.3, z: 2 }); }
    }]);
    jobs.sort((a, b) => a[0] - b[0]);
    for (const j of jobs) j[1]();

    this.effects(dt, cx, cy);
    this.markers(view, me, cx, cy);
  }

  disc(x, y, r, c) { const g = this.g; g.fillStyle = c; for (let j = -r / 2; j <= r / 2; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - 4 * j * j))); g.fillRect(Math.round(x - w), Math.round(y + j), w * 2, 1); } }
  shadow(x, y, r) { this.g.globalAlpha = 0.32; this.disc(x, y, r, '#1c1024'); this.g.globalAlpha = 1; }
  spin(im, x, y, a, sx = 1, sy = 1) { const g = this.g; g.save(); g.translate(x, y); g.rotate(a); g.scale(sx, sy); g.drawImage(im, -im.width / 2, -im.height / 2); g.restore(); }

  foe(e, x, y, t) {
    const g = this.g, name = KIND[e.k], hurt = e.fl & 2, left = e.fl & 1, boss = e.k === K.boss;
    const fr = boss ? (t * (e.fl & 8 ? 14 : 5) | 0) % 2 : name === 'pigeon' ? (t * 14 + e.id | 0) % 4 : (t * (name === 'flyer' ? 9 : 6) + e.id | 0) % 4;
    const im = actor(name, fr, left, hurt, boss && e.fl & 8 ? 'dive' : '');
    const fly = name === 'pigeon' ? 3 + Math.round(Math.sin(t * 7 + e.id) * 2) : boss ? 10 : 0;
    this.shadow(x, y, boss ? 26 : name === 'pigeon' ? 6 : 9);
    if (boss && e.fl & 4) x += Math.round(Math.sin(t * 60) * 2); // dalıştan önce titrer
    const sx = hurt ? (boss ? 1.05 : 1.22) : 1, sy = hurt ? (boss ? 0.95 : 0.8) : 1, W = Math.round(im.width * sx), H = Math.round(im.height * sy);
    g.drawImage(im, x - (W >> 1), y - fly - H + 2, W, H);
    if (boss && e.fl & 4) g.drawImage(digit('!', '#ff6b5e'), x - 5, y - 96, 15, 21);
  }

  player(p, x, y, t, me) {
    const g = this.g, col = PEOPLE[p.ch].color, left = p.face < 0;
    if (p.down) {
      this.shadow(x, y, 14); this.spin(actor(p.ch, 0, left), x, y - 8, left ? -1.57 : 1.57);
      const w = 26; g.fillStyle = INK; g.fillRect(x - 14, y - 32, w + 2, 6); g.fillStyle = '#8ff0a0'; g.fillRect(x - 13, y - 31, Math.round(w * p.rev), 4);
      return;
    }
    const since = t - p.at, atk = since >= 0 && since < 0.18, ouch = this.clock - (p.ouch ?? -9);
    const fr = p.mv ? (t * 9 | 0) % 4 : 0, breathe = !p.mv && Math.sin(this.clock * 3 + p.id) > 0.3 ? 1 : 0;
    const im = actor(p.ch, fr, left, ouch < 0.09, atk ? 1 : 0), lunge = atk ? Math.round(Math.sin((since / 0.18) * Math.PI) * 3) * (left ? -1 : 1) : 0;
    const ring = (front) => { // simitler: arkadakiler oyuncunun arkasında kalır
      if (!p.sn) return;
      const R = simitRadius(p), s = icon(p.fu & 4 ? 'simitBlade' : 'simit');
      for (let i = 0; i < p.sn; i++) {
        const a = simitAngle(t, p, i); if (Math.sin(a) > 0 !== front) continue;
        for (let q = 2; q >= 1; q--) { g.globalAlpha = 0.16 * (3 - q); this.spin(s, x + Math.cos(a - q * 0.16) * R, y - 6 + Math.sin(a - q * 0.16) * R, 0); }
        g.globalAlpha = 1; this.spin(s, Math.round(x + Math.cos(a) * R), Math.round(y - 6 + Math.sin(a) * R), p.fu & 4 ? t * 14 : ((t * 5 | 0) % 4) * 1.57);
      }
    };
    ring(false);
    this.shadow(x, y, 10); this.disc(x, y, 12, col + '55');
    if (!(ouch < 0.5 && ouch > 0.09 && (this.clock * 20 | 0) % 2)) g.drawImage(im, x - 18 + lunge, y - 42 + breathe, im.width, im.height - breathe);
    if (p.fu & 2) { const a = donerAngle(t, p); this.spin(icon('bigfish'), x + Math.cos(a) * 44, y - 6 + Math.sin(a) * 44, a, 1, Math.cos(a) < 0 ? -1 : 1); }
    ring(true);
    const w = 22; g.fillStyle = INK; g.fillRect(x - 12, y + 4, w + 2, 5); g.fillStyle = '#6b2b3c'; g.fillRect(x - 11, y + 5, w, 3);
    g.fillStyle = p.hp / p.max > 0.35 ? (p.id === me ? '#7be08c' : col) : '#ff5b4e'; g.fillRect(x - 11, y + 5, Math.ceil(w * Math.max(0, p.hp / p.max)), 3);
  }

  effects(dt, cx, cy) {
    const g = this.g;
    this.anims = this.anims.filter(a => {
      const f = 1 - a.life / a.max, x = Math.round(a.x - cx), y = Math.round(a.y - cy);
      if (a.t === 'star') { const s = star(a.src, Math.min(3, (f * 4) | 0), a.big); g.drawImage(s, x - (s.width >> 1), y - (s.height >> 1)); }
      else if (a.t === 'slash') {
        const n = Math.min(SLASH_F - 1, (f * SLASH_F) | 0), s = slash(a.R, ((Math.round((a.ang / (Math.PI * 2)) * 24) % 24) + 24) % 24, n), px = Math.round(a.p.x - cx), py = Math.round(a.p.y - 6 - cy);
        g.drawImage(s, px - (s.width >> 1), py - (s.height >> 1));
        if (n < 4) { const h = a.ang - 1.35 + 2.7 * Math.min(1, (n + 1.6) / 4); this.spin(icon('bicak'), px + Math.cos(h) * a.R * 0.62, py + Math.sin(h) * a.R * 0.62, h, 1.4, 1.4); }
      } else if (a.t === 'body') { // beyaz çak, sonra savrul
        const d = f * 58, im = actor(KIND[a.k], 0, a.face < 0, f < 0.3), hop = Math.sin(f * Math.PI) * 16;
        if (a.k !== K.boss) { if (f < 0.75 || (f * 40 | 0) % 2) this.spin(im, x + Math.cos(a.ang) * d, y + Math.sin(a.ang) * d * 0.7 - im.height / 2 - hop, f * a.spin, 1 - f * 0.3, 1 - f * 0.3); }
      } else if (a.t === 'pour') { g.fillStyle = '#ff9a72'; for (let i = 0; i < 9; i++) { const u = Math.min(1, f + i * 0.07); g.fillRect(Math.round(a.x0 + (a.x - a.x0) * u - cx), Math.round(a.y0 + (a.y - a.y0) * u - Math.sin(u * 3.14) * 22 - cy), 3, 3); } }
      else if (a.t === 'ring') { g.strokeStyle = f < 0.5 ? '#fff' : '#ffd23e'; g.lineWidth = Math.max(1, 5 * (1 - f)); g.beginPath(); g.ellipse(a.p.x - cx, a.p.y - 6 - cy, 10 + f * 60, 6 + f * 42, 0, 0, 7); g.stroke(); }
      return (a.life -= dt) > 0;
    });
    this.parts = this.parts.filter(p => {
      p.vy += p.g * dt; const drag = p.flut ? Math.exp(-3 * dt) : 1; p.vx *= drag; if (p.flut) p.vy = Math.min(p.vy, 22);
      p.x += (p.vx + (p.flut ? Math.sin(p.life * 9 + p.flut) * 26 : 0)) * dt; p.y += p.vy * dt;
      const z = p.life < p.max * 0.3 ? Math.max(1, p.z - 1) : p.z; g.fillStyle = p.col; g.fillRect(Math.round(p.x - cx), Math.round(p.y - cy), z, p.flut && (p.life * 8 | 0) % 2 ? Math.max(1, z >> 1) : z);
      return (p.life -= dt) > 0;
    });
    this.nums = this.nums.filter(n => {
      n.y += n.vy * dt; n.vy *= Math.exp(-7 * dt);
      const z = n.z * (n.life > 0.52 && n.z > 1 ? 1.5 : 1), W = 4 * z; let x = Math.round(n.x - cx - (n.s.length * W) / 2);
      if (n.life < 0.15) g.globalAlpha = 0.5;
      for (const c of n.s) { g.drawImage(digit(c, n.col), x, Math.round(n.y - cy), 5 * z, 7 * z); x += W; }
      g.globalAlpha = 1;
      return (n.life -= dt) > 0;
    });
  }

  // ekran dışındaki arkadaş ve martı için kenar oku
  markers(view, me, cx, cy) {
    const { g, w, h } = this, all = view.players.filter(p => p.id !== me && !p.gone).map(p => [p, p.down ? '#ff5b4e' : PEOPLE[p.ch].color]);
    for (const l of view.lists) for (const e of l) if (e.k === K.boss) all.push([e, '#ffffff']);
    for (const [o, col] of all) {
      const x = o.x - cx, y = o.y - 14 - cy; if (x > 0 && x < w && y > 0 && y < h) continue;
      const a = Math.atan2(y - h / 2, x - w / 2), s = Math.min((w / 2 - 14) / Math.abs(Math.cos(a) || 1e-6), (h / 2 - 30) / Math.abs(Math.sin(a) || 1e-6));
      g.save(); g.translate(Math.round(w / 2 + Math.cos(a) * s), Math.round(h / 2 + Math.sin(a) * s)); g.rotate(a);
      for (const [c, r] of [[INK, 9], [col, 6]]) { g.fillStyle = c; g.beginPath(); g.moveTo(r, 0); g.lineTo(-r, -r); g.lineTo(-r + 3, 0); g.lineTo(-r, r); g.fill(); }
      g.restore();
    }
  }

  // --- menünün arkasındaki akşamüstü Taksim ---
  menu(dt, streetCss) {
    this.clock += dt;
    const { g, w, h } = this, t = this.clock, sy = Math.round(streetCss / this.css);
    if (this.sky?.key !== w + '/' + sy) this.sky = Object.assign(makeSky(w, h, sy), { key: w + '/' + sy });
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.sky, 0, 0);
    if (calm.matches) return;
    for (let i = 0; i < 5; i++) { const x = ((t * (14 + i * 3) + i * 137) % (w + 80)) - 40, y = 26 + i * 17 + Math.sin(t + i) * 6; g.drawImage(actor('pigeon', (t * 10 + i | 0) % 4, false), Math.round(x), Math.round(y)); }
    const c = t % 16, im = tramSprite(false); // arada bir tramvay geçer
    if (c < 8) g.drawImage(im, Math.round(-130 + (c / 8) * (w + 260)), sy - 62 + (t * 20 | 0) % 2);
  }
}

function makeSky(w, h, sy) {
  const c = canvas(w, h), g = c.getContext('2d'); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const bands = ['#3a2350', '#54295a', '#782f5e', '#a33b58', '#cf5450', '#ec7a4b', '#f8a657', '#fdcd7a'], bh = sy / bands.length;
  bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, Math.floor(i * bh), w, Math.ceil(bh) + 1); if (i) for (let x = 0; x < w; x += 2) { g.fillRect(x, Math.floor(i * bh) - 2, 1, 1); g.fillRect(x + 1, Math.floor(i * bh) - 1, 1, 1); } });
  g.fillStyle = '#fff0b8'; const sx = w * 0.68, sr = 30; for (let j = -sr; j <= sr; j++) { const q = Math.sqrt(sr * sr - j * j) | 0; g.fillRect((sx - q) | 0, (sy * 0.62 + j) | 0, q * 2, 1); }
  // uzak siluet ve Galata Kulesi
  g.fillStyle = '#8b3a5c'; for (let x = 0; x < w; x += 18) g.fillRect(x, sy - 58 - ((r() * 34) | 0), 19, 100);
  const G = (w * 0.68) | 0; g.fillStyle = '#6d2f57'; g.fillRect(G - 11, sy - 128, 22, 128); g.fillRect(G - 14, sy - 132, 28, 7); g.fillRect(G - 11, sy - 142, 22, 10); for (let i = 0; i < 24; i++) g.fillRect(G - 12 + (i >> 1), sy - 142 - i, 24 - (i & ~1), 1);
  g.fillStyle = '#ffd98a'; for (let i = 0; i < 4; i++) g.fillRect(G - 8 + i * 5, sy - 139, 2, 5);
  // İstiklal binaları
  const cols = [['#5a3a5e', '#4a2f52'], ['#74445a', '#5c3550'], ['#4b3a66', '#3d2f57'], ['#80504f', '#663e4b']];
  for (let x = -6, i = 0; x < w; i++) {
    const bw = 40 + ((r() * 4) | 0) * 8, H = 62 + ((r() * 5) | 0) * 9, y = sy - H, [a, b] = cols[(r() * 4) | 0];
    if (x + bw > G - 22 && x < G + 22) { x += bw; continue; }
    g.fillStyle = a; g.fillRect(x, y, bw, H); g.fillStyle = b; g.fillRect(x + bw - 5, y, 5, H); g.fillRect(x - 2, y, bw + 4, 3); g.fillStyle = '#c98a72'; g.fillRect(x - 2, y - 1, bw + 4, 1);
    for (let yy = y + 9; yy < sy - 28; yy += 16) for (let xx = x + 6; xx < x + bw - 9; xx += 11) { const on = r() < 0.55; g.fillStyle = b; g.fillRect(xx - 1, yy - 1, 7, 11); g.fillStyle = on ? '#ffd27a' : '#2f2140'; g.fillRect(xx, yy, 5, 8); if (on) { g.fillStyle = '#fff1c0'; g.fillRect(xx, yy, 2, 3); } }
    g.fillStyle = ['#c92f35', '#2f6f73', '#e0913a', '#7a4a9c'][i % 4]; g.fillRect(x + 3, sy - 24, bw - 8, 6); g.fillStyle = '#ffe3a6'; g.fillRect(x + 6, sy - 17, bw - 14, 15);
    x += bw;
  }
  // sokak
  g.fillStyle = '#51475f'; g.fillRect(0, sy - 4, w, h); g.fillStyle = '#c0b6cc'; g.fillRect(0, sy - 2, w, 1);
  for (let y = sy + 3; y < h; y += 7) for (let x = -8; x < w; x += 16) { g.fillStyle = ['#6d6179', '#685c74', '#71657c'][(r() * 3) | 0]; g.fillRect(x + ((y - sy - 3) / 7 % 2) * 8, y, 15, 6); }
  for (let x = 24; x < w; x += 150) g.drawImage(prop('lamp'), x, sy - 62);
  return c;
}
