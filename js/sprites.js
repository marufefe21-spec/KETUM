// Bütün pixel art burada kodla çizilir; resim dosyası yok.
export const INK = '#24152b';

class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
  s(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
  g(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x]; }
  r(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.s(x + i, y + j, c); return this; }
  rr(x, y, w, h, c) { return this.r(x + 1, y, w - 2, h, c).r(x, y + 1, w, h - 2, c); }
  e(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.s(x, y, c); return this; }
  p(c, ...a) { for (let i = 0; i < a.length; i += 2) this.s(a[i], a[i + 1], c); return this; }
  l(x0, y0, x1, y1, c, t = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) this.r(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), t, t, c); return this; }
  // Zaten boyalı piksellerin rengini değiştirir (gölge/ışık).
  tint(x, y, w, h, map) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const c = this.g(i, j); if (map[c]) this.s(i, j, map[c]); } return this; }
  ol(c = INK) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.g(x, y) && (this.g(x - 1, y) || this.g(x + 1, y) || this.g(x, y - 1) || this.g(x, y + 1))) add.push(x, y);
    return this.p(c, ...add);
  }
  cv(flash) {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
    const g = c.getContext('2d');
    this.d.forEach((v, i) => { if (v) { g.fillStyle = flash ? '#fff6e0' : v; g.fillRect(i % this.w, (i / this.w) | 0, 1, 1); } });
    return c;
  }
}

function person(o, f, atk) {
  const p = new Pix(36, 44), b = f % 2 ? 1 : 0, SK = o.skin || '#f0b48a', SD = o.skinD || '#cf8762';
  // bacaklar
  const L = [[12, 0], [14, 1], [12, 0], [10, 0]][f], R = [[19, 0], [17, 0], [19, 0], [21, 1]][f];
  for (const [x, up] of [L, R]) p.r(x, 36, 4, 4 - up, o.pants).r(x, 40 - up, 5, 2, o.shoe);
  // arka kol
  if (!atk) p.r(8, 29 - b, 3, 6, o.shirtD).r(8, 34 - b, 3, 2, SD);
  // gövde
  p.rr(10, 27 - b, 15, 10, o.shirt).r(10, 28 - b, 3, 8, o.shirtD).r(11, 35 - b, 13, 2, o.shirtD);
  o.body?.(p, b, atk);
  // kafa
  p.e(17.5, 19 - b, 9, 7.5, SK);
  p.r(9, 18 - b, 2, 5, SD).r(11, 24 - b, 11, 2, SD).r(8, 19 - b, 2, 3, SK).p(SD, 9, 20 - b);
  p.r(18, 18 - b, 2, 3, INK).r(23, 18 - b, 2, 3, INK).p('#fff', 18, 18 - b, 23, 18 - b);
  p.r(15, 22 - b, 2, 1, '#e98a78').r(25, 22 - b, 1, 1, '#e98a78');
  o.head?.(p, b, atk);
  // ön kol
  if (atk) { p.r(23, 27 - b, 7, 3, o.shirt).r(29, 27 - b, 3, 3, SK); o.held?.(p, 31, 27 - b, true); }
  else { p.r(24, 29 - b, 3, 5, o.shirt).r(24, 33 - b, 3, 3, SK); o.held?.(p, 26, 34 - b, false); }
  return p;
}
const stache = (p, b, c, y = 22) => p.r(18, y - b, 7, 2, c).p(c, 17, y + 1 - b, 25, y + 1 - b);

function drawSimit(p, cx, cy, r) {
  p.e(cx, cy, r, r, '#b9641f').e(cx - 0.4, cy - 0.6, r - 1, r - 1.2, '#e0913a');
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (((x - cx) / (r * 0.38)) ** 2 + ((y - cy) / (r * 0.38)) ** 2 <= 1) p.d[y * p.w + x] = null;
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2, q = r * (i % 2 ? 0.62 : 0.78); const x = Math.round(cx + Math.cos(a) * q), y = Math.round(cy + Math.sin(a) * q); if (p.g(x, y)) p.s(x, y, '#ffe9b0'); }
  return p;
}
const miniSimit = (p, x, y) => p.r(x, y, 7, 3, '#e0913a').r(x, y + 2, 7, 1, '#b9641f').p('#ffe9b0', x + 1, y, x + 4, y + 1, x + 6, y);

export const PEOPLE = {
  simitci: { color: '#ffb03b', shirt: '#f4ead8', shirtD: '#cdb9a6', pants: '#3d4a78', shoe: '#5b3526',
    body(p, b) { p.r(12, 27 - b, 3, 9, '#2f7fb8').r(21, 27 - b, 4, 9, '#2f7fb8').r(12, 34 - b, 3, 2, '#225e8c').r(21, 34 - b, 4, 2, '#225e8c'); },
    head(p, b) {
      stache(p, b, '#3b2320');
      p.r(9, 14 - b, 17, 3, '#7b4a35').e(17.5, 13 - b, 8.5, 3, '#93583c').r(22, 16 - b, 6, 1, '#5b3526');
      p.r(5, 9 - b, 26, 2, '#a8672f').r(5, 10 - b, 26, 1, '#7c4620');
      for (const x of [6, 14, 22]) miniSimit(p, x, 6 - b);
      for (const x of [10, 18]) miniSimit(p, x, 3 - b);
      miniSimit(p, 14, 0 + (1 - b));
    } },
  balikci: { color: '#ffe14d', shirt: '#ffd23e', shirtD: '#d99a1c', pants: '#2f7d6b', shoe: '#1f5a4f',
    body(p, b) { p.r(17, 27 - b, 2, 9, '#d99a1c').p('#fff3c2', 20, 29 - b, 20, 32 - b).r(12, 28 - b, 1, 7, '#ffe88a'); },
    head(p, b) {
      p.e(20, 24 - b, 6, 3.4, '#ece6e0').r(14, 21 - b, 3, 4, '#ece6e0').r(16, 26 - b, 8, 1, '#bcb2b4').r(20, 23 - b, 3, 1, '#9b4b44');
      p.e(17.5, 12 - b, 8, 5, '#ffd23e').r(6, 14 - b, 22, 3, '#ffd23e').r(6, 16 - b, 24, 1, '#d99a1c').r(12, 9 - b, 5, 1, '#ffe88a').r(10, 13 - b, 16, 1, '#d99a1c');
    },
    held(p, x, y, atk) { if (!atk) drawFish(p, x - 1, y - 1, true); } },
  donerci: { color: '#ff6b5e', shirt: '#fbf6ee', shirtD: '#cfc3c6', pants: '#3a3046', shoe: '#201826',
    body(p, b) { p.r(13, 30 - b, 11, 7, '#d8393f').r(13, 35 - b, 11, 2, '#a32536').r(15, 27 - b, 1, 3, '#d8393f').r(21, 27 - b, 1, 3, '#d8393f'); },
    head(p, b) {
      stache(p, b, '#1d1420'); p.p('#1d1420', 26, 21 - b, 16, 21 - b);
      p.r(18, 16 - b, 3, 1, '#1d1420').r(23, 16 - b, 3, 1, '#1d1420');
      p.r(10, 11 - b, 15, 4, '#fbf6ee').r(10, 14 - b, 15, 1, '#cfc3c6');
      p.e(12, 8 - b, 4.5, 4, '#fbf6ee').e(22, 8 - b, 4.5, 4, '#fbf6ee').e(17, 6 - b, 5.5, 4.5, '#ffffff').r(13, 10 - b, 1, 3, '#cfc3c6').r(19, 10 - b, 1, 3, '#cfc3c6');
    },
    held(p, x, y, atk) {
      if (atk) return p.r(x, y, 2, 3, '#6b3b27');
      p.r(x - 1, y, 3, 2, '#6b3b27').r(x + 2, y - 13, 3, 14, '#dfe8ef').r(x + 4, y - 12, 1, 13, '#8fa3b5').p('#fff', x + 2, y - 13);
    } },
  cayci: { color: '#ff7fb0', shirt: '#fbf6ee', shirtD: '#cfc3c6', pants: '#2c2540', shoe: '#201826',
    body(p, b) { p.r(11, 27 - b, 4, 9, '#b3264a').r(20, 27 - b, 5, 9, '#b3264a').r(11, 34 - b, 4, 2, '#7f1a3a').r(20, 34 - b, 5, 2, '#7f1a3a').r(16, 27 - b, 4, 2, '#24152b').p('#ffd23e', 21, 31 - b); },
    head(p, b) {
      p.r(9, 15 - b, 3, 6, '#7a6a72').r(12, 12 - b, 9, 1, '#ffd6b3').p('#fff', 14, 13 - b);
      stache(p, b, '#7a6a72'); p.r(18, 16 - b, 3, 1, '#7a6a72').r(23, 16 - b, 3, 1, '#7a6a72');
    },
    held(p, x, y, atk) {
      if (atk) return p.r(x, y - 2, 4, 6, '#c2cbd6');
      const t = y - 6;
      p.l(x + 2, t, x - 1, t + 7, '#aeb8c6').l(x + 2, t, x + 6, t + 7, '#aeb8c6').r(x - 2, t + 8, 10, 1, '#e6edf4').r(x - 2, t + 9, 10, 1, '#8794a8');
      for (const i of [0, 4]) p.r(x - 1 + i, t + 4, 3, 4, '#d8402a').r(x - 1 + i, t + 4, 3, 1, '#ffd9c2');
    } },
  midyeci: { color: '#5fd3c4', shirt: '#3f8fa0', shirtD: '#2a6a7d', pants: '#4a3a52', shoe: '#e9e2d8',
    body(p, b) { for (const y of [28, 31, 34]) p.r(10, y - b, 15, 1, '#fbf6ee'); p.r(8, 27 - b, 2, 3, '#d8393f'); },
    head(p, b) { p.r(17, 23 - b, 7, 1, '#fff').r(18, 24 - b, 5, 1, '#9b4b44'); p.e(17.5, 13 - b, 8.5, 4, '#d8393f').r(9, 14 - b, 17, 2, '#a32536').r(5, 14 - b, 4, 3, '#d8393f').r(4, 16 - b, 3, 4, '#a32536'); for (const x of [12, 17, 22]) p.r(x, 11 - b, 2, 2, '#fff'); },
    held(p, x, y, atk) { if (atk) return p.e(x + 1, y + 1, 2.5, 2, '#ffe14d'); p.e(x, y - 1, 8, 3, '#c2cbd6').r(x - 7, y, 15, 1, '#8794a8'); for (const i of [-5, -1, 3]) p.e(x + i + 1, y - 3, 2, 1.6, '#2b2f4d').p('#8f9bd0', x + i, y - 4).r(x + i, y - 3, 2, 1, '#ffb03b'); } },
  darbukaci: { color: '#c79bff', shirt: '#6b3fa0', shirtD: '#4b2b78', pants: '#24152b', shoe: '#8a5a42',
    body(p, b) { p.r(16, 27 - b, 4, 4, '#f0b48a').r(17, 30 - b, 2, 1, '#ffd23e').r(10, 35 - b, 15, 1, '#ffd23e'); },
    head(p, b) { p.e(16, 13 - b, 9, 5, '#24152b').r(7, 13 - b, 4, 9, '#24152b').r(9, 10 - b, 9, 1, '#5a3a72').r(24, 14 - b, 2, 3, '#24152b'); p.r(17, 17 - b, 4, 4, '#ff7fb0').r(22, 17 - b, 4, 4, '#ff7fb0').r(20, 18 - b, 3, 1, '#ff7fb0').p('#fff', 18, 18 - b, 23, 18 - b); stache(p, b, '#24152b'); },
    held(p, x, y, atk) { const d = atk ? -2 : 0; p.r(x - 4, y - 8 + d, 10, 3, '#fbf0dc').r(x - 4, y - 5 + d, 10, 4, '#e0913a').r(x - 2, y - 1 + d, 6, 4, '#b9641f').r(x - 3, y + 3 + d, 8, 2, '#e0913a').p('#ffe9b0', x - 2, y - 4 + d, x + 1, y - 4 + d, x + 4, y - 4 + d); } },
  tourist: { color: '#9fb', shirt: '#7fae8e', shirtD: '#57806f', pants: '#b39a76', shoe: '#e9e2d8', skin: '#e8a08c', skinD: '#bd6f68',
    body(p, b) { for (const [x, y] of [[13, 29], [18, 28], [22, 31], [15, 33], [20, 34]]) p.r(x, y - b, 2, 2, '#e8c867'); p.r(5, 27 - b, 5, 9, '#8d5b56').r(5, 27 - b, 5, 2, '#a8746a').r(16, 30 - b, 6, 4, '#3a3446').r(18, 31 - b, 2, 2, '#8fb7cf'); },
    head(p, b) { p.r(17, 18 - b, 4, 3, '#3a3446').r(22, 18 - b, 4, 3, '#3a3446').r(20, 18 - b, 3, 1, '#3a3446').p('#cfe6ef', 18, 18 - b, 23, 18 - b).r(19, 23 - b, 5, 2, '#fff'); p.e(17.5, 12 - b, 7, 4, '#d9c08c').r(7, 14 - b, 22, 2, '#d9c08c').r(7, 15 - b, 22, 1, '#a88c5e').r(11, 13 - b, 14, 1, '#8d5b56'); },
    held(p, x, y, atk) { p.l(x, y, x + 5, y - 15, '#c9c3cf').r(x + 3, y - 21, 5, 7, '#2f2a3c').r(x + 4, y - 20, 3, 5, '#a9dbe8'); } },
  luggage: { color: '#fb9', shirt: '#c9b27a', shirtD: '#9a8454', pants: '#5a6a86', shoe: '#e9e2d8', skin: '#f0b9a0', skinD: '#c98873',
    head(p, b) { p.r(18, 17 - b, 3, 1, INK).r(23, 17 - b, 3, 1, INK).r(19, 24 - b, 5, 1, '#9b4b44'); p.e(17, 13 - b, 9, 4, '#e8e2d2').r(9, 14 - b, 18, 2, '#e8e2d2').r(9, 15 - b, 18, 1, '#7fae8e').r(9, 16 - b, 3, 5, '#c98a4a'); },
    held(p) { p.r(28, 18, 2, 8, '#8794a8').r(24, 18, 6, 2, '#8794a8').rr(23, 24, 12, 16, '#b0506a').r(23, 28, 12, 1, '#7c3049').r(23, 35, 12, 1, '#7c3049').r(25, 30, 4, 3, '#e8d36a').r(31, 25, 2, 2, '#6fb6dc').r(24, 40, 3, 2, INK).r(31, 40, 3, 2, INK); } },
  scooter: { color: '#fb9', shirt: '#4a8f6a', shirtD: '#336a50', pants: '#3a3f5c', shoe: '#e9e2d8', skin: '#dfa483', skinD: '#b0735e',
    head(p, b) { p.e(17, 13 - b, 9.5, 6, '#e8763a').r(8, 14 - b, 18, 3, '#e8763a').r(8, 16 - b, 18, 1, '#a84a1f').r(12, 9 - b, 6, 1, '#ffb07a').r(17, 18 - b, 9, 3, '#2f2a3c').r(18, 18 - b, 3, 1, '#a9dbe8'); },
    held(p) { p.r(8, 41, 20, 2, '#3f3a52').r(28, 25, 2, 17, '#c2cbd6').r(25, 24, 7, 2, '#3f3a52').e(8, 42, 1.8, 1.8, '#8794a8').e(29, 42, 1.8, 1.8, '#8794a8').p('#ffe14d', 30, 27, 30, 28); } },
  balloon: { color: '#fb9', shirt: '#8a86b8', shirtD: '#625e90', pants: '#6a5a4a', shoe: '#3a2f45', skin: '#e2ac8a', skinD: '#b97f62',
    head(p, b) { stache(p, b, '#8a7a72'); p.r(10, 12 - b, 15, 3, '#5a5470').r(12, 9 - b, 11, 4, '#5a5470').r(12, 12 - b, 11, 1, '#e8a51c'); },
    held(p, x, y) { p.l(x, y, 28, 12, '#d8d0d6').l(x, y, 23, 8, '#d8d0d6').l(x, y, 32, 14, '#d8d0d6'); for (const [a, c, d, h] of [[21, 5, '#d8505a', '#ffb3bb'], [28, 4, '#e8c04a', '#fff3b0'], [32, 11, '#5fa8d8', '#d6edf4'], [26, 11, '#7fbf6a', '#d8f5c2']]) p.e(a, c, 3.4, 4, d).p(h, a - 1, c - 2); } },
  busker: { color: '#fb9', shirt: '#7a5a4a', shirtD: '#573d33', pants: '#4a5a7a', shoe: '#2f2a3c', skin: '#e8b08c', skinD: '#bd7f62',
    head(p, b) { p.e(16, 14 - b, 9, 5, '#a8643a').r(7, 14 - b, 5, 12, '#a8643a').r(18, 23 - b, 6, 3, '#a8643a').r(20, 24 - b, 3, 1, '#7a2f2f').r(8, 13 - b, 18, 2, '#d8505a'); },
    held(p) { p.l(20, 31, 33, 22, '#6b4436', 2).r(31, 20, 4, 4, '#3a2620').e(17, 33, 6, 4.6, '#d98f3f').e(15, 34, 2, 2, '#4a2a1a').l(14, 33, 30, 23, '#fff3c2').r(18, 30, 3, 3, '#e8b08c'); } },
  knife: { color: '#fb9', shirt: '#2b66b8', shirtD: '#1d4684', pants: '#24344f', shoe: '#fff', skin: '#e2ac8a', skinD: '#b97f62',
    body(p, b) { p.r(17, 27 - b, 1, 9, '#fff').r(10, 28 - b, 1, 8, '#fff').r(24, 28 - b, 1, 8, '#fff').l(12, 27 - b, 22, 34 - b, '#24152b').rr(18, 32 - b, 7, 4, '#3a3446').r(12, 37, 1, 3, '#fff').r(22, 37, 1, 3, '#fff'); },
    head(p, b) { p.r(17, 16 - b, 4, 1, INK).r(22, 15 - b, 4, 1, INK).r(19, 22 - b, 6, 1, '#5b3526').r(21, 24 - b, 4, 1, '#9b4b44'); p.r(9, 14 - b, 3, 5, '#3b2a24').rr(10, 7 - b, 15, 6, '#c92f35').r(10, 11 - b, 15, 2, '#8f1f33').r(23, 11 - b, 7, 2, '#c92f35').r(15, 8 - b, 4, 2, '#fff'); },
    held(p, x, y, atk) { if (atk) p.r(x, y, 3, 3, '#5b3526').r(x + 3, y, 2, 2, '#dfe8ef').l(x + 1, y - 1, x + 1, y - 7, '#dfe8ef', 2); else p.r(x, y - 1, 2, 3, '#5b3526').l(x, y - 9, x, y - 2, '#dfe8ef', 3).l(x + 2, y - 8, x + 2, y - 2, '#8fa3b5'); } },
  gunner: { color: '#fb9', shirt: '#2f2f3d', shirtD: '#1d1d29', pants: '#6b7080', shoe: '#e8a51c', skin: '#dfa483', skinD: '#b0735e',
    body(p, b) { for (const y of [29, 32]) p.r(10, y - b, 15, 1, '#4a4a5e'); p.r(15, 27 - b, 5, 9, '#fbf6ee').p('#ffd23e', 15, 27 - b, 16, 28 - b, 17, 29 - b, 18, 28 - b, 19, 27 - b); },
    head(p, b) { p.r(10, 13 - b, 15, 4, '#8a6a58').r(11, 9 - b, 15, 5, '#24152b').r(15, 7 - b, 11, 3, '#24152b').r(17, 17 - b, 10, 3, INK).r(18, 17 - b, 2, 1, '#8fb3cf').r(23, 17 - b, 2, 1, '#8fb3cf').r(20, 23 - b, 5, 1, '#9b4b44'); },
    held(p, x, y, atk) { const d = atk ? 0 : -2; p.r(x - 2, y - 2 + d, 7, 3, '#6d7488').r(x - 2, y - 2 + d, 7, 1, '#aeb8c6').r(x - 2, y + 1 + d, 2, 3, '#3a3446'); } },
  agent: { color: '#fb9', shirt: '#dff0f8', shirtD: '#a3c6d8', pants: '#3a3f5c', shoe: '#5b3526', skin: '#f0b48a', skinD: '#cf8762',
    body(p, b) { p.r(18, 27 - b, 3, 8, '#d8393f').r(18, 27 - b, 3, 2, '#a32536').r(12, 29 - b, 3, 3, '#ffd23e'); },
    head(p, b) { p.e(17, 13 - b, 9, 4, '#6b4436').r(9, 14 - b, 4, 5, '#6b4436').r(11, 11 - b, 10, 1, '#93583c').r(18, 22 - b, 7, 3, '#fff').r(18, 22 - b, 7, 1, '#9b4b44'); },
    held(p, x, y) { p.r(x + 1, y - 13, 2, 16, '#8a5a42').rr(x - 5, y - 24, 14, 12, '#ffd23e').r(x - 3, y - 21, 10, 2, '#c92f35').r(x - 3, y - 17, 7, 2, INK); } },
  passenger: { color: '#fb9', shirt: '#a85a7a', shirtD: '#7c3f5a', pants: '#4a5a7a', shoe: '#3a2f45', skin: '#efb795', skinD: '#c98463',
    head(p, b) { p.e(16.5, 13 - b, 9.5, 5, '#a9a3ad').r(8, 14 - b, 4, 6, '#a9a3ad').r(16, 17 - b, 5, 1, INK).r(22, 17 - b, 5, 1, INK).r(20, 23 - b, 4, 1, '#9b4b44'); },
    held(p, x, y) { p.r(x - 1, y, 1, 4, '#8794a8').r(x + 3, y, 1, 4, '#8794a8').rr(x - 3, y + 1, 9, 7, '#eef1f4').r(x - 1, y + 3, 5, 2, '#d8393f'); } },
  flyer: { color: '#fb9', shirt: '#a7708f', shirtD: '#7b4c70', pants: '#4c4763', shoe: '#d8d0d6', skin: '#dfa483', skinD: '#b0735e',
    body(p, b) { p.r(13, 28 - b, 10, 6, '#e8d36a').r(14, 30 - b, 8, 1, '#7b4c70').r(14, 32 - b, 6, 1, '#7b4c70'); },
    head(p, b) { p.r(19, 23 - b, 5, 2, '#7d2f3c').r(19, 23 - b, 5, 1, '#fff'); p.e(17.5, 13 - b, 8.5, 4, '#e8d36a').r(9, 14 - b, 17, 2, '#e8d36a').r(22, 15 - b, 8, 2, '#b89c3a').r(9, 16 - b, 3, 4, '#4a2f3c'); },
    held(p, x, y, atk) { p.r(x - 1, y - 4, 7, 8, '#f3efe6').r(x, y - 3, 5, 2, '#d8505a').r(x, y, 4, 1, '#a79fae').r(x, y + 2, 4, 1, '#a79fae').r(x + 1, y - 6, 6, 2, '#dcd5de'); } },
};

function drawFish(p, x, y, tail) {
  p.e(x + 5, y + 2, 5, 2.6, '#6fb6dc').r(x + 1, y + 3, 8, 2, '#d6edf4').r(x + 2, y, 6, 1, '#3d7fae').p(INK, x + 8, y + 2);
  if (tail) p.r(x - 2, y, 2, 2, '#3d7fae').r(x - 2, y + 3, 2, 2, '#3d7fae').r(x, y + 1, 1, 3, '#6fb6dc');
  return p;
}
function pigeon(f) {
  const p = new Pix(22, 20), y = f % 2;
  p.e(9.5, 11 + y, 6, 4.2, '#d3d9ec').r(5, 13 + y, 9, 2, '#f4f6fc').r(2, 9 + y, 4, 3, '#4c5274');
  p.e(15, 7 + y, 3, 3, '#7f8bc4').r(13, 9 + y, 5, 2, '#3fbf9a').p('#ff7a2e', 16, 6 + y).p(INK, 17, 6 + y).r(18, 7 + y, 2, 1, '#e0c9b0');
  const w = [[6, 1, 5, 8], [5, 7, 6, 4], [5, 10, 7, 4], [5, 7, 6, 4]][f];
  p.r(...w, '#aab3d2').r(w[0], w[1], w[2], 1, '#fff').r(w[0], w[1] + w[3] - 1, w[2] - 1, 1, '#4c5274');
  p.r(8, 16, 1, 2, '#ff6b4a').r(11, 16, 1, 2, '#ff6b4a');
  return p.ol();
}
function boss(f, mode) {
  const p = new Pix(92, 76), up = f % 2 === 0, y = up ? 2 : 0, dive = mode === 'dive';
  // arka kanat
  const wing = (x, dir, c, d, t) => {
    for (let i = 0; i < 30; i++) {
      const h = Math.max(3, 15 - i * 0.42), wy = dive ? 26 - i * 0.55 : up ? 30 - i * 0.85 : 34 + i * 0.35;
      p.r(x + dir * i, wy, 1, h, i > 21 ? t : c).r(x + dir * i, wy + h - 3, 1, 3, i > 21 ? t : d);
      if (i > 23 && i % 3 === 0) p.r(x + dir * i, wy + h - 2, 1, 1, '#fff');
    }
  };
  wing(54, 1, '#a9b2c4', '#7f889f', '#35304a');
  p.r(12, 42 + y, 12, 6, '#e8edf3').r(9, 44 + y, 6, 5, '#35304a'); // kuyruk
  p.e(38, 44 + y, 21, 13, '#fdfdfb').tint(16, 50 + y, 46, 10, { '#fdfdfb': '#ccd5e2' });
  p.e(60, 31 + y, 12, 11.5, '#fdfdfb').r(50, 34 + y, 10, 12, '#fdfdfb').tint(52, 39 + y, 14, 9, { '#fdfdfb': '#e0e7ef' });
  wing(40, -1, '#c5cddb', '#98a2b8', '#35304a');
  // göz, öfkeli kaş, gaga
  p.e(64, 28 + y, 3.4, 3.4, '#ffd23e').r(64, 27 + y, 3, 3, INK).l(58, 22 + y, 68, 26 + y, INK, 2);
  p.r(71, 29 + y, 13, 4, '#ff9d2e').r(82, 31 + y, 4, 5, '#ff9d2e').r(71, 34 + y, 10, 3, '#d86a1c').r(82, 35 + y, 3, 2, '#d8283a').r(71, 29 + y, 9, 1, '#ffc86b');
  p.r(32, 57 + y, 3, 8, '#ff9d2e').r(44, 57 + y, 3, 8, '#ff9d2e').r(31, 65, 8, 2, '#d86a1c').r(43, 65, 8, 2, '#d86a1c');
  const s = drawSimit(new Pix(20, 20), 9.5, 9.5, 8).ol();
  s.d.forEach((c, i) => c && p.s(68 + (i % 20), 33 + y + ((i / 20) | 0), c));
  return p.ol();
}

function burger(f, small, mode) {
  const z = small ? 0.36 : 1, W = Math.round(66 * z) + 4, H = Math.round(56 * z) + 4, p = new Pix(W, H), c = W / 2 - 0.5, u = v => Math.round(v * z) + 2, q = f % 2 && !small ? 2 : 0;
  p.e(c, u(17 + q), 30 * z, 17 * z, '#d9822f').r(0, u(20 + q), W, H, null);
  p.e(c - 4 * z, u(10 + q), 18 * z, 7 * z, '#f0a552');
  p.r(u(3), u(20 + q), Math.round(60 * z), Math.round(5 * z) + 1, '#c2331f').r(u(1), u(25), Math.round(64 * z), Math.round(9 * z), '#5b2b20').r(u(5), u(34), Math.round(56 * z), Math.round(5 * z) + 1, '#c2331f').rr(u(5), u(38), Math.round(56 * z), Math.round(11 * z), '#d9822f');
  if (small) return p.r(u(18), u(22), 3, 2, '#fff').r(u(38), u(22), 3, 2, '#fff').p(INK, u(22), u(24), u(42), u(24)).ol();
  for (const x of [6, 17, 30, 44, 55]) p.r(x + 2, 24 + q, 4, 5 + (x % 5) * 2, '#c2331f').r(x + 2, 24 + q, 1, 5, '#ff7a52');
  for (const [x, y] of [[20, 8], [30, 5], [40, 8], [48, 13], [14, 14]]) p.r(x, y + q, 3, 1, '#ffe9b0');
  for (const x of [21, 40]) p.e(x + 1, 20 + q, 5, 5, '#fff').r(x + 1, 19 + q, 4, 4, INK); p.l(14, 12 + q, 27, 16 + q, INK, 2).l(51, 12 + q, 39, 16 + q, INK, 2);
  p.r(20, 29, 28, 5, INK); for (let i = 0; i < 6; i++) p.r(22 + i * 4, 29, 2, 2, '#fff');
  if (mode !== 'jump') p.r(16, 51, 9, 5, '#d9822f').r(43, 51, 9, 5, '#d9822f');
  return p.ol();
}
// Boss insanlar: normalin iki katı boyda, aynı piksel boyutunda
function bigPerson(o, f, atk) {
  const p = new Pix(84, 92), b = f % 2 ? 2 : 0, K = o.skin, KD = o.skinD;
  p.r(30, 76, 8, 9 - b, o.pants).r(46, 74, 8, 9 + b, o.pants).r(29, 84 - b, 12, 4, o.shoe).r(45, 84, 12, 4, o.shoe);
  if (o.skirt) p.r(26, 60 - b, 32, 16, o.shirt).r(24, 68 - b, 36, 9, o.shirt).r(24, 74 - b, 36, 3, o.shirtD);
  p.rr(28, 50 - b, 28, 26, o.shirt).r(28, 52 - b, 6, 22, o.shirtD).r(22, 52 - b, 7, 14, o.shirtD).r(22, 65 - b, 7, 5, KD);
  o.body?.(p, b);
  p.e(42, 36 - b, 17, 15, K).r(25, 33 - b, 4, 11, KD).r(29, 47 - b, 22, 3, KD).e(26, 38 - b, 3, 4, K);
  p.r(43, 33 - b, 4, 6, INK).r(53, 33 - b, 4, 6, INK).r(43, 33 - b, 2, 2, '#fff').r(53, 33 - b, 2, 2, '#fff').r(38, 41 - b, 4, 2, '#e98a78').r(57, 41 - b, 2, 2, '#e98a78');
  o.head(p, b, atk);
  if (atk === 'phone') p.l(56, 56 - b, 62, 42 - b, o.shirt, 6).r(59, 34 - b, 6, 7, K);
  else if (atk) p.r(54, 48 - b, 14, 6, o.shirt).r(66, 47 - b, 5, 6, K); else p.r(54, 53 - b, 6, 11, o.shirt).r(54, 62 - b, 6, 5, K);
  o.held(p, atk ? 69 : 58, (atk ? 50 : 63) - b, atk);
  return p.ol();
}
const BIG = {
  builder: { shirt: '#f0ebe0', shirtD: '#c9bfae', pants: '#8a7352', shoe: '#5b3526', skin: '#e2a27c', skinD: '#b87755',
    body(p, b) { p.e(44, 66 - b, 15, 11, '#f0ebe0').r(29, 50 - b, 8, 25, '#e8763a').r(49, 50 - b, 8, 25, '#e8763a').r(29, 58 - b, 8, 3, '#fff3b0').r(49, 58 - b, 8, 3, '#fff3b0').r(30, 75 - b, 26, 3, '#5b3526').r(42, 75 - b, 5, 3, '#ffd23e'); },
    head(p, b) { p.e(42, 24 - b, 18, 11, '#ffd23e').r(23, 26 - b, 40, 4, '#ffd23e').r(23, 29 - b, 40, 2, '#c98a1c').r(38, 12 - b, 7, 13, '#ffe88a').r(43, 31 - b, 6, 2, INK).r(53, 31 - b, 6, 2, INK).r(43, 41 - b, 16, 4, '#6b4436').r(46, 45 - b, 10, 1, '#fff'); },
    held(p, x, y, atk) { if (atk) return p.l(x, y + 4, x + 8, y - 8, '#a8672f', 3).r(x + 5, y - 13, 9, 7, '#8794a8'); p.l(x - 6, y - 8, x + 10, y + 4, '#5fa8d8', 6).l(x - 5, y - 8, x + 11, y + 3, '#d6edf4', 1); } },
  tekel: { shirt: '#27324f', shirtD: '#1a2238', pants: '#222b45', shoe: '#1c1420', skin: '#dda07a', skinD: '#b0735a', // uydurma patron: lacivert takım, açık yaka, koca gözlük
    body(p, b) { p.r(37, 50 - b, 11, 25, '#eef2fb').r(35, 50 - b, 3, 16, '#3b4a72').r(47, 50 - b, 3, 16, '#3b4a72').r(40, 50 - b, 5, 6, '#dda07a').l(38, 51 - b, 42, 57 - b, '#ffd23e', 2).l(46, 51 - b, 42, 57 - b, '#ffd23e', 2).r(41, 57 - b, 4, 4, '#ffd23e').r(31, 56 - b, 4, 2, '#c92f35').r(22, 65 - b, 7, 2, '#eef2fb'); },
    head(p, b, atk) { p.e(40, 23 - b, 17, 8, '#1f1822').r(23, 22 - b, 6, 13, '#1f1822').r(34, 15 - b, 20, 4, '#3d3242').r(27, 40 - b, 5, 7, '#1f1822').e(46, 46 - b, 14, 5.5, '#1f1822').r(43, 40 - b, 15, 3, '#1f1822').r(46, 44 - b, 10, 3, '#fff').r(52, 44 - b, 2, 3, '#ffd23e'); p.r(40, 30 - b, 10, 8, INK).r(52, 30 - b, 9, 8, INK).r(30, 31 - b, 31, 2, INK).r(42, 31 - b, 3, 3, '#c98a4a').r(54, 31 - b, 3, 3, '#c98a4a'); if (atk === 'phone') p.rr(60, 26 - b, 7, 17, '#2f2a3c').r(65, 28 - b, 1, 12, '#8ff0a0').r(61, 23 - b, 2, 4, '#2f2a3c'); },
    held(p, x, y, atk) { if (atk && atk !== 'phone') p.r(x - 3, y - 2, 3, 6, '#ffd23e').r(x, y, 7, 3, '#dda07a'); else if (!atk) p.r(x - 4, y - 3, 6, 2, '#ffd23e'); } },
  selfie: { shirt: '#ff5f9e', shirtD: '#c23a78', pants: '#f0b48a', shoe: '#ffd23e', skin: '#f3b28e', skinD: '#cf8762', skirt: true,
    body(p, b) { for (const [x, y] of [[36, 56], [46, 60], [38, 67], [50, 70], [30, 71]]) p.e(x, y - b, 2, 2, '#fff'); p.r(36, 50 - b, 14, 3, '#ffd23e'); },
    head(p, b) { p.e(35, 24 - b, 15, 10, '#ffd97a').r(20, 24 - b, 10, 32, '#ffd97a').r(20, 46 - b, 10, 10, '#d9a23a').r(26, 18 - b, 14, 2, '#fff0b8'); p.r(41, 31 - b, 8, 8, '#7a2fa0').r(52, 31 - b, 7, 8, '#7a2fa0').r(48, 33 - b, 5, 2, '#7a2fa0').r(42, 32 - b, 2, 3, '#e6c2ff').r(53, 32 - b, 2, 3, '#e6c2ff'); p.r(46, 43 - b, 8, 3, '#d8283a').r(48, 43 - b, 5, 1, '#fff'); for (const x of [28, 36, 44]) p.r(x, 8 - b, 4, 7, '#ffd23e').p('#ff5f9e', x + 1, 10 - b); p.r(27, 14 - b, 22, 4, '#ffd23e'); },
    held(p, x, y, atk) { const h = atk ? 24 : 34; p.l(x, y, x + 6, y - h, '#e6edf4', 2).r(x + 1, y - h - 13, 11, 15, '#2f2a3c').r(x + 3, y - h - 11, 7, 10, atk ? '#ffffff' : '#a9dbe8'); } },
  ice: { shirt: '#c92f35', shirtD: '#8f1f33', pants: '#24152b', shoe: '#7c4620', skin: '#e2a27c', skinD: '#b87755',
    body(p, b) { p.r(38, 50 - b, 9, 26, '#fbf0dc').r(32, 50 - b, 6, 25, '#e8a51c').r(47, 50 - b, 6, 25, '#e8a51c'); for (const y of [54, 60, 66, 72]) p.r(34, y - b, 2, 2, '#8f1f33').r(49, y - b, 2, 2, '#8f1f33'); },
    head(p, b) { p.r(28, 10 - b, 26, 15, '#c92f35').r(28, 10 - b, 6, 15, '#8f1f33').r(26, 22 - b, 32, 4, '#e8a51c').r(30, 7 - b, 22, 3, '#c92f35').l(30, 8 - b, 21, 20 - b, INK, 2).r(19, 20 - b, 5, 9, INK); p.r(41, 41 - b, 19, 4, INK).r(38, 38 - b, 4, 4, INK).r(59, 38 - b, 4, 4, INK).r(42, 29 - b, 6, 2, INK).r(52, 29 - b, 6, 2, INK); },
    held(p, x, y, atk) { if (atk) return p.r(x, y - 1, 6, 3, '#c2cbd6'); p.l(x, y + 6, x + 8, y - 40, '#c2cbd6', 3).e(x + 9, y - 45, 7, 7, '#ff9fc4').e(x + 7, y - 48, 3, 3, '#ffd6e6').r(x + 4, y - 40, 11, 3, '#e6edf4'); } },
};
function thief(f) { // düşman martı: gri, öfkeli, kırmızı gözlü
  const p = new Pix(32, 26), y = f % 2 ? 1 : 0;
  p.e(13, 15 + y, 8, 4.6, '#c2c6d2').r(6, 18 + y, 14, 2, '#969bb0').r(2, 14 + y, 5, 3, '#35304a').e(22, 10 + y, 4, 4, '#d6d9e2').r(26, 10 + y, 5, 2, '#d8792a').r(29, 12 + y, 2, 2, '#d8792a').r(23, 9 + y, 2, 2, '#d8283a').l(21, 6 + y, 25, 8 + y, INK);
  if (f % 2) p.r(8, 14, 10, 5, '#8b90a6').r(6, 18, 6, 3, '#35304a'); else p.r(9, 4, 6, 11, '#8b90a6').r(7, 1, 5, 5, '#35304a');
  return p.r(12, 21, 1, 2, '#d8792a').r(16, 21, 1, 2, '#d8792a').ol();
}
function cat(f) {
  const p = new Pix(28, 22), O = '#c98a5a', D = '#96603a', s = [0, 2, 0, -2][f];
  p.e(11, 12, 7.5, 4, O).r(6, 9, 2, 6, D).r(10, 8, 2, 6, D).r(14, 9, 2, 5, D); p.l(4, 11, 1, 4 + (f % 2), O, 2);
  p.r(5 - s, 15, 2, 5, D).r(9 + s, 15, 2, 5, O).r(13 - s, 15, 2, 5, D).r(16 + s, 15, 2, 5, O);
  p.e(20, 9, 4.6, 4, O).r(16, 3, 3, 4, O).r(22, 3, 3, 4, O).p('#e8a0a0', 17, 4, 23, 4).r(19, 8, 2, 2, '#b8e06a').r(23, 8, 2, 2, '#b8e06a').p(INK, 20, 8, 24, 8).p('#e8a0a0', 22, 11);
  return p.ol();
}
function gull(f) {
  const p = new Pix(24, 20), y = f % 2 ? 1 : 0;
  p.e(10, 11 + y, 6, 3.6, '#fdfdfb').r(5, 13 + y, 10, 2, '#ccd5e2').e(16, 8 + y, 3, 3, '#fdfdfb').r(19, 8 + y, 3, 2, '#ff9d2e').p(INK, 17, 7 + y).r(12, 11 + y, 4, 2, '#2350b8').p('#fff', 14, 11 + y).r(2, 10 + y, 3, 2, '#35304a');
  if (f % 2) p.r(6, 10, 7, 4, '#c5cddb').r(5, 13, 4, 2, '#35304a'); else p.r(7, 3, 4, 8, '#c5cddb').r(6, 1, 3, 4, '#35304a');
  return p.ol();
}
export const die = (v, flash) => memo('die' + v + (flash ? 'F' : ''), () => {
  const p = new Pix(15, 15).rr(1, 1, 13, 13, '#fbf6ee').r(2, 12, 11, 1, '#cfc3c6'), at = { 1: [[6, 6]], 2: [[3, 3], [9, 9]], 3: [[3, 3], [6, 6], [9, 9]], 4: [[3, 3], [9, 3], [3, 9], [9, 9]], 5: [[3, 3], [9, 3], [6, 6], [3, 9], [9, 9]], 6: [[3, 3], [9, 3], [3, 6], [9, 6], [3, 9], [9, 9]] }[v] || [];
  for (const [x, y] of at) p.r(x, y, 2, 2, v === 1 || v === 6 ? '#d8283a' : INK);
  return p.ol().cv(flash);
});

function tram(ghost) {
  const p = new Pix(120, 62), [R, D, C, G] = ghost ? ['#3f7f86', '#24505f', '#b8f0d8', '#8dffcf'] : ['#c92f35', '#8f1f33', '#f6e6c4', '#ffd98a'];
  p.r(56, 0, 2, 8, '#4a3a52').r(44, 0, 26, 2, '#4a3a52');
  p.rr(8, 8, 104, 6, C).r(12, 13, 96, 2, '#cbb08a').rr(4, 15, 112, 34, R).r(4, 41, 112, 7, D).r(4, 34, 112, 2, C);
  for (let i = 0; i < 7; i++) p.rr(10 + i * 15, 18, 11, 14, G).r(11 + i * 15, 26, 9, 5, '#e8a85c').r(12 + i * 15, 19, 3, 5, '#fff3cf');
  for (const [i, c] of [[1, '#5a3a4c'], [2, '#3d4a68'], [4, '#6b3b3b'], [5, '#4a5a4a']]) p.e(15 + i * 15, 25, 2.6, 3, '#d99a78').r(12 + i * 15, 28, 7, 4, c).r(12 + i * 15, 21, 6, 2, INK);
  p.r(42, 37, 36, 4, C).r(45, 38, 30, 1, D).r(50, 40, 20, 1, D);
  p.r(0, 46, 120, 4, '#3a2f45').e(26, 52, 6, 6, '#554a63').e(94, 52, 6, 6, '#554a63').e(26, 52, 2, 2, '#a59bb3').e(94, 52, 2, 2, '#a59bb3');
  if (ghost) { // cam yerine göz, tampon yerine diş
    p.r(84, 16, 30, 17, D).e(92, 24, 6, 7, '#eafff4').e(106, 24, 6, 7, '#eafff4').r(94, 23, 4, 5, '#d8283a').r(107, 23, 4, 5, '#d8283a').l(84, 14, 97, 18, INK, 3).l(114, 14, 103, 18, INK, 3);
    p.r(72, 36, 44, 11, INK); for (let i = 0; i < 9; i++) p.r(73 + i * 5, 36, 3, 4, '#eafff4').r(75 + i * 5, 43, 3, 4, '#eafff4');
    for (const x of [12, 42]) p.l(x, 18, x + 8, 31, D, 1);
  }
  p.e(114, 38, 3, 3, '#fff3b0').e(5, 38, 3, 3, '#fff3b0');
  return p.ol();
}

function metrobus(left, mad) {
  const p = new Pix(150, 54), W = '#eef1f4', D = '#c2c8d2', T = '#1fa3a8';
  for (const [x, w] of [[3, 66], [79, 67]]) p.rr(x, 6, w, 38, W).r(x, 34, w, 9, T).r(x, 32, w, 2, D).r(x + 6, 3, w - 14, 4, D);
  p.r(69, 9, 10, 33, '#4a4f60'); for (let x = 70; x < 79; x += 3) p.r(x, 9, 1, 33, '#2f3444');
  for (const x of [8, 40, 84, 116]) p.r(x, 11, 14, 14, '#39506b').r(x + 1, 12, 4, 6, '#a9c9e0');
  for (const x of [25, 57, 101]) p.r(x, 11, 11, 31, '#2f3f56').r(x + 5, 11, 1, 31, W);
  for (const [x, c] of [[12, '#7a4a9c'], [44, '#c92f35'], [88, '#3f7f52'], [121, '#d99a1c']]) p.e(x + 4, 17, 2.6, 3, '#d99a78').r(x + 1, 20, 7, 5, c);
  if (mad) { p.r(108, 11, 38, 21, D).e(120, 20, 6, 7, '#fff').e(137, 20, 6, 7, '#fff').r(122, 19, 4, 6, '#d8283a').r(139, 19, 4, 6, '#d8283a').l(111, 9, 126, 15, INK, 3).l(146, 9, 132, 15, INK, 3).r(106, 33, 40, 9, INK); for (let x = 107; x < 145; x += 5) p.r(x, 33, 3, 4, '#fff').r(x + 2, 38, 3, 4, '#fff'); }
  else p.r(134, 10, 11, 17, '#39506b').r(136, 12, 3, 8, '#a9c9e0');
  sign(p, 111, 5, 'ESENYURT', left);
  p.r(0, 43, 150, 3, '#3a3f50'); for (const x of [18, 58, 96, 130]) p.e(x, 46, 6, 6, '#2b2f3d').e(x, 46, 2, 2, '#a5abba');
  p.r(144, 37, 3, 4, '#fff3b0').r(3, 37, 2, 4, '#d8283a'); return p.ol();
}
// 3x5 tabela harfleri
const ABC = { A: '25755', D: '65556', E: '74747', I: '22222', K: '55655', L: '44447', O: '75557', 2: '71747', M: '57755', N: '57775', R: '65655', S: '74717', T: '72222', U: '55557', Y: '55222' };
function word(p, x, y, s, c) { for (const ch of s) { if (ABC[ch]) [...ABC[ch]].forEach((v, j) => { for (let i = 0; i < 3; i++) if ((+v >> (2 - i)) & 1) p.s(x + i, y + j, c); }); x += 4; } return p; }
// Araç tabelası; araç sola dönünce resim aynalandığı için yazı baştan ters çizilir.
function sign(p, x, y, s, left) { const w = s.length * 4 - 1, t = word(new Pix(w, 5), 0, 0, s, '#ffb03b'); p.r(x - 1, y - 1, w + 2, 7, INK); for (let j = 0; j < 5; j++) for (let i = 0; i < w; i++) if (t.g(left ? w - 1 - i : i, j)) p.s(x + i, y + j, '#ffb03b'); return p; }
function minibus(left) { const p = new Pix(76, 48), Y = '#5fb0dc', D = '#3a7fa8'; p.rr(3, 4, 70, 35, Y).r(4, 30, 68, 7, D).r(4, 26, 68, 2, '#fff'); for (const x of [8, 22, 48]) p.r(x, 10, 11, 12, '#39506b').r(x + 1, 11, 3, 5, '#a9c9e0'); p.r(35, 9, 11, 28, '#39506b').r(40, 9, 1, 28, Y).r(62, 10, 10, 13, '#39506b'); sign(p, 25, 2, 'MEYDAN', left); p.r(70, 31, 3, 4, '#fff3b0').r(3, 31, 2, 4, '#d8283a'); for (const x of [17, 58]) p.e(x, 39, 6, 6, '#2b2f3d').e(x, 39, 2, 2, '#c2c8d2'); return p.ol(); }
function courier() { // motor üstünde kurye, arkasında sıcak çanta
  const p = new Pix(60, 52);
  p.r(12, 36, 34, 5, '#c92f35').r(18, 32, 18, 4, '#3a3446').l(44, 24, 49, 42, '#8794a8', 2).r(41, 22, 7, 2, '#3a3446').r(46, 28, 4, 4, '#fff3b0').r(30, 40, 9, 5, '#6d7488');
  for (const x of [12, 48]) p.e(x, 44, 6, 6, '#2b2f3d').e(x, 44, 2.4, 2.4, '#c2c8d2');
  p.rr(2, 14, 17, 18, '#e8763a').r(2, 14, 17, 3, '#ffb07a').r(6, 21, 9, 5, '#fff').r(8, 23, 5, 1, '#c92f35');
  p.r(26, 30, 10, 5, '#24344f').r(33, 33, 4, 8, '#24344f').r(33, 40, 7, 3, '#fff').rr(20, 18, 14, 14, '#e8763a').r(20, 24, 14, 2, '#fff3b0').l(31, 21, 41, 23, '#b5552a', 3);
  p.e(28, 10, 9, 8.5, '#eef1f4').r(19, 13, 10, 4, '#c2c8d2').r(27, 7, 10, 7, INK).r(29, 8, 4, 2, '#8fb3cf').r(20, 3, 12, 2, '#fff'); return p.ol();
}

function car(body, dark) {
  const p = new Pix(64, 34);
  p.rr(14, 3, 34, 14, dark).r(17, 6, 13, 9, '#39506b').r(33, 6, 12, 9, '#39506b').r(18, 7, 4, 4, '#a9c9e0').r(34, 7, 4, 4, '#a9c9e0');
  p.rr(2, 14, 60, 12, body).r(3, 22, 58, 3, dark).r(31, 15, 1, 9, dark).r(35, 17, 4, 1, dark).r(59, 16, 3, 4, '#fff3b0').r(2, 16, 3, 4, '#d8283a').r(1, 24, 62, 2, '#3a3f50');
  for (const x of [14, 49]) p.e(x, 26, 5, 5, '#2b2f3d').e(x, 26, 2, 2, '#c2c8d2');
  return p.ol();
}

const PROPS = {
  tower() { // balkonlu, çanak antenli apartman
    const p = new Pix(90, 164), B = '#d9b48a', S = '#b98f69';
    p.r(4, 8, 82, 154, B).r(78, 8, 8, 154, S).r(2, 5, 86, 5, '#8d7f86').r(12, 1, 14, 5, '#b9bdc8').r(40, 0, 2, 6, '#5a5f70').r(36, 1, 10, 1, '#5a5f70');
    for (let f = 0; f < 6; f++) {
      const y = 15 + f * 22;
      p.r(4, y + 18, 82, 2, S);
      for (const x of [9, 60]) p.r(x, y, 14, 13, '#efe6da').r(x + 1, y + 1, 12, 11, (f * 3 + x) % 4 ? '#3c4258' : '#ffd27a').r(x + 7, y + 1, 1, 11, '#efe6da');
      p.r(29, y - 1, 26, 15, '#3c4258').r(31, y + 1, 9, 12, f % 2 ? '#ffd27a' : '#566080').r(27, y + 9, 30, 9, f % 3 ? '#c9ccd4' : '#c96a4a').r(27, y + 9, 30, 1, '#fff');
      if (f % 2) for (const [i, c] of ['#d8393f', '#fff', '#3a7fc4', '#ffd23e'].entries()) p.r(29 + i * 7, y + 5, 5, 6, c);
      else p.e(52, y + 5, 4, 4, '#eef1f4').p('#8d93a3', 52, y + 5, 53, y + 6);
      if (f % 3 === 1) p.r(76, y + 4, 8, 6, '#eef1f4').r(78, y + 6, 4, 2, '#8d93a3');
    }
    p.r(6, 146, 34, 16, '#3a7f52').r(6, 142, 34, 5, '#d8393f').r(9, 150, 28, 9, '#ffe3a6').r(50, 146, 14, 16, '#4a4f60').r(52, 148, 10, 14, '#6d7488');
    return p.ol(); },
  skeleton() { // bitmeyen inşaat
    const p = new Pix(110, 142), C = '#a4a7b0', D = '#7d818d';
    for (let f = 0; f < 4; f++) { const y = 18 + f * 30; for (const x of [6, 36, 66, 96]) p.r(x, y, 7, 32, C).r(x + 5, y, 2, 32, D); p.r(2, y, 106, 6, C).r(2, y + 5, 106, 2, D); if (f > 1) p.r(43, y + 7, 23, 23, '#b5654a'); if (f > 1) for (let j = 0; j < 23; j += 4) p.r(43, y + 7 + j, 23, 1, '#d9a184').r(47 + (j % 8) * 2, y + 7 + j, 1, 4, '#d9a184'); }
    for (const x of [7, 11, 37, 41, 67, 71, 97, 101]) p.r(x, 4 + (x % 3) * 2, 1, 14, '#9a5a3a');
    p.r(74, 58, 21, 19, '#d8703a'); for (let i = 0; i < 21; i += 3) p.r(74 + i, 58, 1, 19, '#b5552a');
    p.e(52, 134, 13, 6, '#c9b08a').e(52, 132, 8, 4, '#dcc7a2'); return p.ol(); },
  sale() { const p = new Pix(62, 58); p.r(10, 30, 4, 26, '#5a5f70').r(48, 30, 4, 26, '#5a5f70').rr(2, 3, 58, 30, '#d8393f').r(4, 5, 54, 26, '#ffd23e'); word(p, 17, 9, 'SATILIK', INK); word(p, 21, 18, 'DAIRE', '#c92f35'); return p.r(8, 26, 46, 2, '#c92f35').ol(); },
  emlak() { const p = new Pix(58, 56); p.r(4, 14, 50, 40, '#e6e0d6').r(48, 14, 6, 40, '#bdb4aa').rr(1, 4, 56, 13, '#2350b8'); word(p, 19, 8, 'EMLAK', '#fff'); p.r(8, 21, 24, 20, '#39506b').r(36, 21, 11, 33, '#4a4f60').r(38, 24, 7, 14, '#a9c9e0'); for (let i = 0; i < 6; i++) p.r(10 + (i % 3) * 7, 23 + ((i / 3) | 0) * 9, 5, 6, ['#fff', '#ffd23e', '#fff', '#ff9a72', '#fff', '#8ff0a0'][i]); return p.r(4, 50, 32, 4, '#a89f96').ol(); },
  pole() { const p = new Pix(34, 84); p.r(15, 8, 3, 72, '#7b8090').r(12, 78, 9, 4, '#5a5f70').r(16, 6, 13, 2, '#7b8090').rr(23, 6, 9, 4, '#eaf6ff').r(5, 20, 23, 2, '#6b4436').r(6, 17, 2, 3, '#eef1f4').r(25, 17, 2, 3, '#eef1f4').r(11, 40, 11, 8, '#ffd23e').r(13, 42, 7, 1, INK).r(13, 45, 5, 1, INK); return p.ol(); },
  bin() { const p = new Pix(34, 28); p.rr(2, 6, 30, 16, '#3f8f5a').r(2, 4, 30, 4, '#2f6f45').r(6, 11, 2, 8, '#2f6f45').r(25, 11, 2, 8, '#2f6f45').rr(8, 1, 9, 5, '#2b2f3d').e(21, 3, 4, 2, '#eef1f4').e(7, 23, 2, 2, '#2b2f3d').e(26, 23, 2, 2, '#2b2f3d'); return p.ol(); },
  stop() { const p = new Pix(78, 50); p.rr(2, 3, 74, 7, '#1fa3a8').r(5, 10, 3, 37, '#5a5f70').r(70, 10, 3, 37, '#5a5f70').r(9, 13, 60, 20, '#8fb3cf').r(11, 15, 20, 7, '#cfe4f2').r(37, 13, 2, 20, '#5a5f70').r(12, 36, 50, 3, '#d99a1c').r(15, 39, 3, 7, '#5a5f70').r(56, 39, 3, 7, '#5a5f70'); word(p, 29, 4, 'DURAK', '#fff'); return p.ol(); },
  car: () => car('#eef1f4', '#b9bdc8'),
  car2: () => car('#b03a3a', '#7d2530'),
  blok() { const p = new Pix(44, 60), C = '#b9bdc8', D = '#8d93a3'; p.r(3, 5, 38, 53, C).r(34, 5, 7, 53, D).r(1, 3, 42, 4, D); for (let f = 0; f < 4; f++) for (const x of [6, 16, 25]) p.r(x, 10 + f * 12, 7, 8, (f + x) % 3 ? '#39506b' : '#ffd27a'); for (const x of [8, 20, 32]) p.r(x, 0, 1, 4, '#9a5a3a'); return p.ol(); },
  sapling() { const p = new Pix(26, 42); p.r(12, 20, 2, 20, '#6b4436').r(17, 14, 2, 26, '#a8672f').r(13, 24, 5, 1, '#eef1f4').e(12, 12, 8, 8, '#578a5c').e(10, 9, 4, 4, '#79ab68').p('#2f5648', 14, 15, 17, 11, 9, 16); return p.ol(); },
  lamp() { const p = new Pix(22, 64); p.r(10, 16, 2, 44, '#3f3350').r(8, 58, 6, 4, '#3f3350').r(4, 16, 14, 2, '#3f3350'); for (const x of [2, 14]) p.rr(x, 8, 6, 9, '#ffd98a').r(x + 1, 9, 2, 5, '#fff6d8').r(x, 7, 6, 2, '#3f3350'); return p.ol(); },
  tree() { const p = new Pix(48, 62); p.r(21, 40, 6, 20, '#6b4436').r(21, 40, 2, 20, '#8a5a42'); p.e(24, 24, 20, 17, '#3f6b52').e(20, 18, 14, 11, '#578a5c').e(31, 25, 9, 7, '#4a7a57'); for (let i = 0; i < 22; i++) p.p(i % 2 ? '#79ab68' : '#2f5648', 9 + ((i * 17) % 30), 10 + ((i * 11) % 26)); return p.ol(); },
  cart() { const p = new Pix(46, 52); p.r(3, 4, 40, 3, '#fbf6ee'); for (let i = 0; i < 5; i++) p.r(3 + i * 8, 4, 4, 7, '#d8393f').r(7 + i * 8, 4, 4, 7, '#fbf6ee'); p.r(5, 10, 2, 16, '#7c4620').r(39, 10, 2, 16, '#7c4620').rr(3, 26, 40, 16, '#d8393f').r(3, 37, 40, 4, '#a32536').r(7, 17, 32, 9, '#ffe3a6').r(14, 30, 18, 6, '#ffd98a'); for (const x of [8, 17, 26]) miniSimit(p, x + 2, 22); for (const x of [13, 22]) miniSimit(p, x + 2, 18); p.e(12, 45, 5, 5, '#5b4a66').e(34, 45, 5, 5, '#5b4a66').e(12, 45, 2, 2, '#c2b6cc').e(34, 45, 2, 2, '#c2b6cc'); return p.ol(); },
  bench() { const p = new Pix(38, 22); p.r(2, 3, 34, 3, '#a8672f').r(2, 7, 34, 3, '#93561f').r(2, 12, 34, 4, '#b8763a').r(4, 15, 3, 5, '#3f3350').r(31, 15, 3, 5, '#3f3350'); return p.ol(); },
  metro() { const p = new Pix(28, 56); p.r(12, 20, 4, 34, '#4a4560').rr(2, 2, 24, 20, '#d8393f').r(3, 20, 22, 1, '#a32536'); p.l(7, 17, 7, 6, '#fff', 2).l(8, 6, 13, 12, '#fff', 2).l(13, 12, 18, 6, '#fff', 2).l(19, 6, 19, 17, '#fff', 2); return p.ol(); },
  monument() { // Taksim Meydanı'ndaki kemerli anıtı andıran taş yapı
    const p = new Pix(68, 88); p.r(4, 78, 60, 7, '#8d8296').r(9, 72, 50, 7, '#a89cae').rr(14, 14, 40, 60, '#cdbfc4').r(14, 20, 6, 53, '#e4d8d6').r(48, 20, 6, 53, '#9f90a2').rr(18, 6, 32, 9, '#d8cbcd').e(34, 12, 10, 8, '#d8cbcd');
    p.e(34, 38, 10, 11, '#6d5f78').r(24, 38, 21, 34, '#6d5f78');
    for (const [x, h, c] of [[27, 20, '#4b6a63'], [32, 24, '#587c72'], [38, 19, '#41605b']]) p.r(x, 72 - h + 5, 5, h - 5, c).e(x + 2, 72 - h + 2, 2.4, 2.8, c);
    p.r(20, 74, 28, 2, '#e4d8d6'); return p.ol(); },
  kiosk() { const p = new Pix(52, 56); p.rr(3, 6, 46, 9, '#2f6f73').r(3, 13, 46, 3, '#1f5057').r(5, 16, 42, 36, '#3b8588').r(5, 46, 42, 6, '#1f5057').r(9, 20, 34, 15, '#ffe3a6').r(9, 35, 34, 3, '#f6e6c4'); for (let i = 0; i < 6; i++) p.r(11 + i * 5, 23, 4, 6, ['#d8505a', '#e8d36a', '#6fb6dc', '#fbf6ee', '#7fae8e', '#d98ab0'][i]); p.r(12, 9, 28, 3, '#ffe3a6'); return p.ol(); },
};

const ICON = {
  bullet: () => new Pix(9, 9).e(4, 4, 2.6, 2.6, '#ffb03b').r(3, 3, 2, 2, '#fff').ol(),
  simit: () => drawSimit(new Pix(18, 18), 8.5, 8.5, 7.4).ol(),
  simitBlade() { const p = new Pix(26, 26); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; p.l(12.5 + Math.cos(a) * 6, 12.5 + Math.sin(a) * 6, 12.5 + Math.cos(a + 0.35) * 11, 12.5 + Math.sin(a + 0.35) * 11, '#e6eef5', 2); } const s = drawSimit(new Pix(18, 18), 8.5, 8.5, 7.4); s.d.forEach((c, i) => c && p.s(4 + (i % 18), 4 + ((i / 18) | 0), c)); return p.ol(); },
  balik: () => drawFish(new Pix(16, 10), 4, 2, true).ol(),
  bicak: () => new Pix(24, 12).r(2, 4, 6, 3, '#6b3b27').r(8, 2, 13, 6, '#dfe8ef').r(8, 7, 13, 1, '#8fa3b5').r(9, 3, 11, 1, '#fff').ol(),
  cay: () => new Pix(16, 20).r(2, 16, 12, 2, '#e6edf4').r(5, 4, 6, 4, '#d8402a').r(6, 8, 4, 3, '#b52a20').r(4, 11, 8, 5, '#d8402a').r(4, 3, 8, 2, '#ffe0cc').p('#ff9a72', 6, 6, 6, 12, 6, 13).ol(),
  terlik: () => new Pix(22, 12).rr(2, 6, 18, 4, '#7a4a9c').rr(2, 5, 18, 3, '#b483d6').e(14, 5, 4.5, 3.5, '#ff7fb0').p('#fff', 13, 3).ol(),
  tursu: () => new Pix(14, 20).r(4, 1, 6, 3, '#d8393f').rr(2, 4, 10, 14, '#a8c94a').r(4, 7, 3, 8, '#6f9a35').r(8, 9, 2, 7, '#6f9a35').p('#e9f5b8', 3, 6, 3, 7, 3, 8).ol(),
  aci: () => new Pix(18, 18).l(4, 13, 12, 6, '#d8283a', 4).p('#ff8a72', 6, 13, 8, 11, 10, 9).l(14, 5, 15, 2, '#5b9a48', 2).p('#d8283a', 2, 15, 3, 16).ol(),
  kahve: () => new Pix(20, 16).rr(3, 3, 11, 9, '#fbf6ee').r(4, 3, 9, 2, '#5b3526').r(14, 5, 3, 4, '#fbf6ee').r(14, 6, 2, 2, null).r(1, 12, 16, 2, '#cfc3c6').r(5, 7, 7, 1, '#d8393f').ol(),
  nazar: () => new Pix(16, 16).e(7.5, 7.5, 6, 6, '#2350b8').e(7.5, 7.5, 4, 4, '#fff').e(7.5, 7.5, 2.6, 2.6, '#6fc3f0').r(7, 7, 2, 2, INK).p('#8fb0ff', 4, 3, 3, 4).ol(),
  ayran: () => new Pix(14, 18).r(2, 4, 10, 12, '#fbf6ee').r(2, 9, 10, 4, '#3a7fc4').r(3, 2, 8, 2, '#fff').ol(),
  zar: () => { const p = new Pix(24, 18).rr(1, 1, 12, 12, '#fbf6ee').rr(10, 5, 12, 12, '#fbf6ee'); for (const [x, y] of [[4, 4], [8, 8], [12, 7], [18, 7], [12, 10], [18, 10], [12, 13], [18, 13]]) p.r(x, y, 2, 2, x < 9 ? INK : '#d8283a'); return p.ol(); },
  midye: () => new Pix(18, 14).e(8.5, 7, 7, 5, '#2b2f4d').r(4, 3, 7, 1, '#8f9bd0').e(9, 8, 5, 2.6, '#ffb03b').r(7, 7, 4, 1, '#ffe9b0').ol(),
  marti: () => gull(0),
  darbuka: () => new Pix(18, 20).r(2, 2, 14, 3, '#fbf0dc').r(2, 5, 14, 5, '#e0913a').r(5, 10, 8, 5, '#b9641f').r(4, 15, 10, 3, '#e0913a').p('#ffe9b0', 4, 7, 8, 7, 12, 7).ol(),
  coin: () => new Pix(12, 12).e(5.5, 5.5, 4.5, 4.5, '#e8a51c').e(5, 5, 3, 3, '#ffd23e').r(5, 3, 1, 5, '#a8641c').p('#fff', 3, 3).ol('#5a2c10'),
  chest: () => new Pix(32, 26).rr(2, 3, 28, 10, '#a8672f').r(2, 12, 28, 11, '#8a5226').r(2, 12, 28, 2, '#5b3526').r(6, 3, 3, 20, '#ffd23e').r(23, 3, 3, 20, '#ffd23e').r(13, 10, 6, 7, '#ffd23e').r(15, 12, 2, 3, INK).r(9, 4, 14, 1, '#c98a4a').ol(),
  kalp: () => new Pix(16, 14).e(4.5, 5, 3.6, 3.6, '#d8283a').e(10.5, 5, 3.6, 3.6, '#d8283a').l(2, 7, 7, 12, '#d8283a', 2).l(12, 7, 7, 12, '#d8283a', 2).r(4, 6, 8, 4, '#d8283a').p('#ffb3bb', 4, 3, 3, 4).ol(),
  kilit: () => new Pix(14, 16).r(4, 1, 6, 2, '#c2cbd6').r(3, 2, 2, 6, '#c2cbd6').r(9, 2, 2, 6, '#c2cbd6').rr(1, 7, 12, 8, '#ffb03b').r(6, 9, 2, 4, INK).ol(),
  gem: () => new Pix(9, 9).e(4, 4, 3, 3, '#2f62d8').e(4, 4, 1.5, 1.5, '#fff').p('#4ab0ee', 4, 4).ol('#14204f'),
  gem2: () => new Pix(11, 11).e(5, 5, 4, 4, '#e8a51c').e(5, 5, 2.4, 2.4, '#fff').r(4, 4, 2, 2, '#d8283a').ol('#5a2c10'),
  guano: () => new Pix(11, 11).e(5, 5, 4, 4, '#f3f6ea').e(6, 6, 2, 2, '#a8b88a').ol('#5a3a5e'),
  bigfish() { const p = new Pix(84, 30); p.r(0, 14, 84, 2, '#c2cbd6').e(44, 14.5, 29, 11, '#6fb6dc').tint(14, 17, 62, 10, { '#6fb6dc': '#d6edf4' }).tint(14, 3, 62, 5, { '#6fb6dc': '#3d7fae' }); p.r(8, 4, 8, 8, '#3d7fae').r(8, 18, 8, 8, '#3d7fae').r(14, 10, 5, 10, '#6fb6dc').e(64, 11, 3, 3, '#fff').r(64, 10, 2, 3, INK).r(68, 17, 5, 1, INK).l(56, 7, 55, 21, '#3d7fae'); for (let i = 0; i < 4; i++) p.l(26 + i * 7, 9, 23 + i * 7, 19, '#a8542a', 2); return p.ol(); },
};

const cache = new Map();
const memo = (k, fn) => { let v = cache.get(k); if (!v) cache.set(k, (v = fn())); return v; };
const flip = c => { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; };

// name: karakter ya da düşman; frame 0-3; atk: vuruş duruşu; flash: beyaz vuruş hali
export const actor = (name, frame, left, flash, atk) => memo(`${name}${frame}${left ? 'L' : ''}${flash ? 'F' : ''}${atk || ''}`, () => {
  const p = name === 'pigeon' ? pigeon(frame) : name === 'boss' ? boss(frame, atk) : name === 'burger' || name === 'slider' ? burger(frame, name === 'slider', atk) : name === 'thief' ? thief(frame) : name === 'cat' ? cat(frame) : BIG[name] ? bigPerson(BIG[name], frame, atk) : name === 'ghost' ? tram(true) : name === 'metro' ? metrobus(left, true) : name === 'dolmus' ? minibus(left) : name === 'courier' ? courier() : person(PEOPLE[name], frame, atk).ol();
  const c = p.cv(flash);
  return left ? flip(c) : c;
});
// Konuşma balonu
export const bubble = s => memo('b' + s, () => { const w = s.length * 4 + 5, p = new Pix(w, 16).rr(1, 1, w - 2, 10, '#fff').r(5, 11, 4, 1, '#fff').r(5, 12, 2, 1, '#fff'); return word(p, 3, 4, s, INK).ol().cv(); });
export const icon = (k, flash) => memo('i' + k + (flash ? 'F' : ''), () => ICON[k]().cv(flash));
export const prop = k => memo('p' + k, () => PROPS[k]().cv());
export const tramSprite = (left, map) => memo('tram' + left + map, () => { const c = (map === 'esenyurt' ? metrobus(left) : tram()).cv(); return left ? flip(c) : c; });
export const PROP_NAMES = Object.keys(PROPS), ICON_NAMES = Object.keys(ICON);
