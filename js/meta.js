// Turlar arası kalıcı kayıt: altın, güçler, açılan karakter ve zorluklar.
import { DIFFS, BOOK, K } from './sim.js';

// Neyin nasıl açıldığı sadece burada. Kayıtta rekorlar durur, o yüzden koşul değişince eski kayıt da uyar.
const best = (s, d) => s.best[d] || 0, wins = (s, d) => s.wins[d] || 0;
export const UNLOCKS = {
  donerci: { text: '3 dakika hayatta kal.', ok: s => Object.values(s.best).some(t => t >= 180) },
  cayci: { text: 'Dev Martı’yı yen.', ok: s => s.marti > 0 },
  zor: { text: '15 dakikayı bitir, Hortlak Tramvay’ı yen.', ok: s => Object.values(s.wins).some(n => n > 0) },
  esenyurt: { text: 'Taksim’de 15 dakikayı bitir.', ok: s => Object.values(s.wins).some(n => n > 0) }, // Esenyurt'ta kazanmak için de önce burası açılır
  midyeci: { text: 'Zor’da kazan.', ok: s => wins(s, 'zor') + wins(s, 'kabus') > 0 },
  kabus: { text: 'Zor’da kazan.', ok: s => wins(s, 'zor') + wins(s, 'kabus') > 0 },
  darbukaci: { text: 'Kâbus’ta kazan.', ok: s => wins(s, 'kabus') > 0 },
};
export const isOpen = (s, id) => s.all || !UNLOCKS[id] || UNLOCKS[id].ok(s);
export const isSeen = (s, k) => s.all || s.seen.includes(k);

export const UPGRADES = {
  yuva: { name: 'Silah yuvası', icon: 'bicak', text: 'Turda 1 silah daha taşırsın. Başta 3 yuvan var.', max: 3, cost: 80 },
  can: { name: 'Anne yemeği', icon: 'ayran', text: '+15 can', max: 5, cost: 40 },
  guc: { name: 'Bilek gücü', icon: 'aci', text: '+%10 hasar', max: 5, cost: 40 },
  hiz: { name: 'Kondisyon', icon: 'terlik', text: '+%4 hız', max: 5, cost: 40 },
  goz: { name: 'Keskin göz', icon: 'nazar', text: '+%15 toplama alanı', max: 5, cost: 30 },
  pazar: { name: 'Pazarlık', icon: 'coin', text: '+%10 altın', max: 5, cost: 30 },
  hayat: { name: 'İkinci hayat', icon: 'kalp', text: 'Turda bir kere kalkarsın', max: 1, cost: 300 },
};
export const price = (s, k) => UPGRADES[k].cost * ((s.up[k] || 0) + 1);

const int = (n, max) => Math.min(max, Math.max(0, Math.floor(Number(n)) || 0));
export const cleanUp = up => Object.fromEntries(Object.entries(UPGRADES).map(([k, u]) => [k, int(up?.[k], u.max)]));
const paid = up => Object.entries(up).reduce((a, [k, l]) => a + (UPGRADES[k].cost * l * (l + 1)) / 2, 0);
export const blank = () => ({ gold: 0, spent: 0, up: cleanUp(), best: {}, wins: {}, marti: 0, seen: [], all: false });
export function load(json) {
  const s = blank(); let o;
  try { o = JSON.parse(json); } catch { return s; }
  if (!o || typeof o !== 'object') return s;
  s.gold = int(o.gold, 1e7); s.up = cleanUp(o.up); s.spent = int(o.spent ?? paid(s.up), 1e7); s.marti = int(o.marti, 1e5); s.all = o.all === true;
  if (Array.isArray(o.seen)) s.seen = Object.keys(BOOK).map(Number).filter(k => o.seen.includes(k));
  for (const d of Object.keys(DIFFS)) { if (o.best?.[d]) s.best[d] = int(o.best[d], 1e5); if (o.wins?.[d]) s.wins[d] = int(o.wins[d], 1e5); }
  return s;
}
// Tur sonucunu kayda işler; kazanılan altını ve yeni açılanları döner.
export function settle(s, { t, won, diff, gold, beaten = [] }) {
  const before = Object.keys(UNLOCKS).filter(id => isOpen(s, id));
  const earned = Math.round(gold * DIFFS[diff].gold * (1 + 0.1 * s.up.pazar));
  s.gold += earned; s.best[diff] = Math.max(best(s, diff), Math.floor(t)); if (beaten.includes(K.boss)) s.marti++; if (won) s.wins[diff] = wins(s, diff) + 1;
  return { earned, opened: Object.keys(UNLOCKS).filter(id => isOpen(s, id) && !before.includes(id)) };
}
export function buy(s, k) {
  const c = price(s, k); if (s.up[k] >= UPGRADES[k].max || (!s.all && s.gold < c)) return false;
  if (!s.all) { s.gold -= c; s.spent += c; } // denemede altın sınırsız
  s.up[k]++; return true;
}
// Güçleri sıfırlar, gerçekten harcanan altını geri verir.
export function resetUp(s) { s.gold += s.spent; s.spent = 0; s.up = cleanUp(); }
