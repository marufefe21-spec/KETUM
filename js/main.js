import { Sim, move, CHARS, CHAR_IDS, ITEMS, FUSIONS, FUSE_LV, MAX_LV, K } from './sim.js';
import { Renderer } from './render.js';
import { Host, Client, RemoteView, cleanCode, MAX_PLAYERS } from './net.js';
import { actor, icon, PEOPLE } from './sprites.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get(k) { try { return localStorage.getItem('ketum-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('ketum-' + k, v); } catch { /* gizli sekme */ } } };
// Sprite'ı DOM'a kopyalar
function pic(src, z) { const c = el('canvas', { width: src.width, height: src.height }); c.getContext('2d').drawImage(src, 0, 0); c.style.width = src.width * z + 'px'; return c; }

const R = new Renderer($('game'));
let ch = CHAR_IDS.includes(store.get('ch')) ? store.get('ch') : 'simitci';
let mode = 'menu'; // menu | solo | host | client
let view = null, sim = null, me = 0, net = null, paused = false, ended = false;

// --- menü ---
const cast = CHAR_IDS.map(id => {
  const cv = el('canvas', { width: 36, height: 44 }), b = el('button', { type: 'button', onclick: () => choose(id) }, cv, el('span', { textContent: CHARS[id].name }));
  b.setAttribute('role', 'radio'); $('cast').append(b); return { id, b, g: cv.getContext('2d') };
});
$('cast').addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault();
  choose(CHAR_IDS[(CHAR_IDS.indexOf(ch) + d + 4) % 4]); cast.find(c => c.id === ch).b.focus();
});
function choose(id) {
  ch = id; store.set('ch', id);
  for (const c of cast) { c.b.setAttribute('aria-checked', c.id === id); c.b.tabIndex = c.id === id ? 0 : -1; }
  $('who-name').textContent = CHARS[id].name + ':'; $('who-text').textContent = CHARS[id].text;
  if (net instanceof Host) net.setChar(id); else if (net) net.send({ t: 'ch', ch: id });
}
function tab(name) { for (const t of ['solo', 'online']) { $(t).hidden = t !== name; $('tab-' + t).setAttribute('aria-selected', t === name); } }
$('tab-solo').onclick = () => { leaveRoom(); tab('solo'); };
$('tab-online').onclick = () => tab('online');
$('play').onclick = startSolo;

function drawCast(t) {
  for (const c of cast) {
    const on = c.id === ch, beat = on && t % 2.4 < 0.25;
    c.g.clearRect(0, 0, 36, 44); c.g.drawImage(actor(c.id, on ? (t * 6 | 0) % 4 : 0, false, false, beat ? 1 : 0), 0, 0);
  }
}

// --- online oda ---
$('nick').value = store.get('nick') || '';
const profile = () => { const name = $('nick').value.trim(); store.set('nick', name); return { name: name || CHARS[ch].name, ch }; };
const say = m => { $('net-msg').textContent = m || ''; };
function busy(b) { for (const x of $('entry').querySelectorAll('button,input')) x.disabled = b; }
function showRoom(list, you, code) {
  $('entry').hidden = true; $('room').hidden = false; $('room-code').textContent = code;
  $('slots').replaceChildren(...Array.from({ length: MAX_PLAYERS }, (_, i) => list[i]
    ? el('li', {}, pic(actor(list[i].ch, 0, false), 1.6), el('span', { textContent: list[i].name + (i === you ? ' (sen)' : '') }))
    : el('li', { className: 'empty', textContent: 'Boş' })));
  const host = net instanceof Host; $('start').disabled = !host; $('start').textContent = host ? 'Başlat' : 'Kurucu başlatacak';
}
function leaveRoom(msg) { net?.close(); net = null; $('entry').hidden = false; $('room').hidden = true; busy(false); say(msg); }
$('leave').onclick = () => leaveRoom();
$('create').onclick = async () => {
  busy(true); say('Oda açılıyor…');
  const h = net = new Host(profile(), {
    lobby: (list, you) => { if (mode === 'menu') showRoom(list, you, h.code); },
    input: remoteInput, left: pid => sim?.leave(pid),
  });
  try { await h.open(); if (net !== h) return h.close(); say(''); h.lobby(); } catch (e) { if (net === h) leaveRoom(e.message); }
};
$('join').onsubmit = async e => {
  e.preventDefault(); const code = $('code').value = cleanCode($('code').value);
  if (code.length !== 5) return say('Oda kodu 5 harf.');
  busy(true); say('Odaya bağlanıyor…');
  const c = net = new Client(profile(), {
    lobby: m => { if (mode === 'client') toMenu(); say(''); showRoom(m.list, m.you, code); },
    start: m => { view = new RemoteView(m.roster, m.you); me = m.you; begin('client'); },
    s: m => { if (mode === 'client') view.apply(m); },
    lost: () => { toMenu(); tab('online'); leaveRoom('Odayı kuran çıktı ya da bağlantı koptu.'); },
  });
  try { await c.join(code); if (net !== c) c.close(); } catch (err) { if (net === c) leaveRoom(err.message); }
};
$('copy').onclick = async () => {
  const url = `${location.origin}${location.pathname}?oda=${net.code || cleanCode($('code').value)}`;
  try { await navigator.clipboard.writeText(url); $('copy').textContent = 'Kopyalandı'; } catch { say(url); }
  setTimeout(() => { $('copy').textContent = 'Linki kopyala'; }, 1500);
};
$('start').onclick = () => { const roster = net.start(); sim = view = new Sim(roster); bindLists(); me = 0; begin('host'); };

const lastIn = new Map();
function remoteInput(pid, m) {
  if (!sim) return;
  if (m.t === 'm') { const now = performance.now(), dt = (now - (lastIn.get(pid) ?? now - 50)) / 1000; lastIn.set(pid, now); sim.remoteMove(pid, m.x, m.y, m.dx, m.dy, m.mv, m.f, dt); }
  else if (m.t === 'p' && m.lv === sim.level && Number.isInteger(m.i)) sim.pick(pid, m.i);
}

// --- tur ---
function startSolo() { leaveRoom(); sim = view = new Sim([{ name: CHARS[ch].name, ch }]); bindLists(); me = 0; begin('solo'); }
function bindLists() { Object.defineProperty(sim, 'lists', { get() { return [this.gems, this.teas, this.foes, this.shots]; } }); }
function begin(m) {
  mode = m; paused = ended = false; R.reset(); pending = []; keys.clear(); stick = null; gearKey = teamKey = '';
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  $('menu').hidden = true; $('hud').hidden = false; document.activeElement?.blur();
  setTicker(m === 'host');
  banner('Taksim');
}
function toMenu() {
  mode = 'menu'; sim = view = null; setTicker(false);
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  $('menu').hidden = false; $('hud').hidden = true;
}
function finish() {
  ended = true; if ($('cards').open) $('cards').close(); if ($('paused').open) $('paused').close();
  setTimeout(() => {
    if (mode === 'menu' || !ended) return;
    $('end-title').textContent = view.won ? 'Dev Martı düştü!' : 'Taksim seni yuttu';
    $('end-text').textContent = view.won ? 'Çaldığı simitler halka dağıtıldı.' : view.t < 300 ? 'Dev Martı’yı göremeden yere serildin.' : 'Martı simidini alıp gitti.';
    $('stats').replaceChildren(...[['Süre', time(view.t)], ['Seviye', view.level], ['Düşman', view.kills]].map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }))));
    $('again').textContent = mode === 'solo' ? 'Tekrar oyna' : mode === 'host' ? 'Odaya dön' : 'Kurucu bekleniyor'; $('again').disabled = mode === 'client';
    $('end').showModal();
  }, view.won ? 1800 : 900);
}
$('again').onclick = () => { if (mode === 'solo') startSolo(); else { toMenu(); tab('online'); net.backToLobby(); } };
$('to-menu').onclick = $('quit').onclick = () => { toMenu(); leaveRoom(); };
const time = t => `${(t / 60) | 0}:${String((t % 60) | 0).padStart(2, '0')}`;

function togglePause() {
  if (mode === 'menu' || ended || view.phase !== 'play') return;
  if ($('paused').open) return $('paused').close();
  paused = mode === 'solo';
  $('paused-title').textContent = paused ? 'Durdu' : 'Oyun devam ediyor'; $('paused').showModal();
}
$('pause').onclick = togglePause; $('resume').onclick = () => $('paused').close();
$('paused').addEventListener('close', () => { paused = false; });
for (const id of ['cards', 'end']) $(id).addEventListener('cancel', e => e.preventDefault());

// --- kontrol ---
const keys = new Set(), DIR = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
let stick = null;
addEventListener('keydown', e => {
  if (mode === 'menu') return;
  if (DIR[e.code] && !document.querySelector('dialog[open]')) { keys.add(e.code); e.preventDefault(); }
  if ((e.code === 'Escape' || e.code === 'KeyP') && !$('paused').open) { e.preventDefault(); togglePause(); }
  if ($('cards').open && /^(Digit|Numpad)[1-3]$/.test(e.code)) $('offer').children[+e.code.slice(-1) - 1]?.click();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (mode === 'solo') togglePauseOn(); });
function togglePauseOn() { if (!$('paused').open) togglePause(); }
const cv = $('game');
cv.addEventListener('pointerdown', e => { if (mode === 'menu' || stick) return; try { cv.setPointerCapture(e.pointerId); } catch { /* parmak kalkmış */ } stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; });
cv.addEventListener('pointermove', e => {
  if (stick?.id !== e.pointerId) return;
  let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy), M = 46;
  if (d > M) { stick.x += dx * (1 - M / d); stick.y += dy * (1 - M / d); dx *= M / d; dy *= M / d; }
  stick.dx = dx / M; stick.dy = dy / M;
});
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { if (stick?.id === e.pointerId) stick = null; });
function input() {
  let x = 0, y = 0; for (const k of keys) { x += DIR[k][0]; y += DIR[k][1]; }
  if (stick) { const d = Math.hypot(stick.dx, stick.dy); if (d > 0.2) { x = stick.dx / d; y = stick.dy / d; } }
  return [x, y];
}

// --- döngü ---
let last = performance.now(), acc = 0, pending = [], sinceSend = 0, ticker = null;
// Arka plandaki sekmede çizim durur; odayı kuranın simülasyonu Worker saatiyle sürer.
function setTicker(on) {
  if (on === !!ticker) return;
  if (!on) { ticker.terminate(); ticker = null; return; }
  const url = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'])); ticker = new Worker(url); ticker.onmessage = () => { if (document.hidden) advance(); };
}
function advance() {
  const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (mode === 'menu' || paused) return dt;
  if (ended) { broadcast(dt); return dt; }
  const mine = view.players[me], [ix, iy] = input();
  const canMove = view.phase === 'play' && !mine.down && !mine.gone;
  if (mode === 'client') {
    if (canMove && view.last) move(mine, ix, iy, dt, view.players); else mine.mv = false;
    view.advance(dt);
    if ((sinceSend += dt) > 0.05) { sinceSend = 0; net.send({ t: 'm', x: mine.x, y: mine.y, dx: mine.dx, dy: mine.dy, mv: mine.mv, f: mine.face }); }
  } else {
    acc += dt;
    while (acc >= 1 / 60) { acc -= 1 / 60; if (sim.phase === 'play' && !mine.down) move(mine, ix, iy, 1 / 60, sim.players); sim.step(1 / 60); }
  }
  const fx = view.fx.splice(0);
  if (!document.hidden) { R.fx(fx, view, me); notices(fx); }
  if (mode === 'host') pending.push(...fx);
  broadcast(dt);
  if (view.phase === 'over') finish();
  return dt;
}
function broadcast(dt) {
  if (mode !== 'host' || (sinceSend += dt) < 0.066) return;
  sinceSend = 0; net.sendState(sim, pending); pending = []; net.prune();
}
function frame() {
  const dt = advance();
  if (mode === 'menu') { drawCast(performance.now() / 1000); R.menu(dt, $('cast').getBoundingClientRect().top + 42 * parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--k'))); }
  else { R.draw(view, me, paused ? 0 : dt); hud(); }
  requestAnimationFrame(frame);
}

// --- ekran bilgisi ---
let bannerTimer;
function banner(text) { const b = $('banner'); b.textContent = text; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.remove('go'), 2300); }
function notices(fx) {
  for (const [type, a, b] of fx) {
    if (type === 'boss') banner('Dev Martı geldi!');
    else if (type === 'bell') banner('Tramvay geliyor!');
    else if (type === 'wave') banner({ [K.pigeon]: 'Güvercin sürüsü!', [K.tourist]: 'Turist kafilesi!', [K.flyer]: 'Broşürcüler!' }[a]);
    else if (type === 'fuse') banner(FUSIONS.find(f => f.bit === b).name + '!');
    else if (type === 'down' && view.players.length > 1) banner(a === me ? 'Düştün, arkadaşını bekle' : view.players[a].name + ' düştü, kaldır!');
    else if (type === 'ouch' && a === me) { const o = $('ouch'); o.classList.remove('go'); void o.offsetWidth; o.classList.add('go'); }
  }
}
let gearKey = '', teamKey = '', cardsFor = 0;
function hud() {
  const v = view, p = v.players[me];
  $('xp').firstChild.style.width = Math.min(100, (v.xp / v.need) * 100) + '%'; $('lv').textContent = 'Seviye ' + v.level;
  $('clock').textContent = time(v.t); $('kills').textContent = v.stale ? 'Bağlantı bekleniyor…' : v.kills + ' düşman';
  $('boss').hidden = !v.boss; if (v.boss) $('boss').querySelector('i').style.width = Math.max(0, (v.boss.hp / v.boss.max) * 100) + '%';
  const gk = JSON.stringify([p.w, p.p, p.fu]);
  if (gk !== gearKey) {
    gearKey = gk; const lit = new Set(FUSIONS.filter(f => p.fu & f.bit).flatMap(f => [f.a, f.b]));
    $('gear').replaceChildren(...[...Object.entries(p.w), ...Object.entries(p.p)].map(([k, l]) => el('div', { title: ITEMS[k].name, className: lit.has(k) ? 'on' : '' }, pic(icon(k), 1.5), el('small', {}, ...Array.from({ length: MAX_LV }, (_, i) => el('i', { className: i < l ? 'f' : '' }))))));
  }
  const tk = v.players.length > 1 ? JSON.stringify(v.players.map(o => [o.gone, o.down, Math.ceil((o.hp / o.max) * 20)])) : '';
  if (tk !== teamKey) {
    teamKey = tk;
    $('team').replaceChildren(...(tk ? v.players : []).filter(o => !o.gone).map(o => { const i = el('i'); i.style.cssText = `width:${(o.hp / o.max) * 100}%;background:${PEOPLE[o.ch].color}`; return el('div', {}, el('span', { textContent: o.name + (o.down ? ' düştü' : '') }), el('u', {}, i)); }));
  }
  cards(v, p);
}
function cards(v, p) {
  const d = $('cards');
  if (v.phase !== 'level' || !p.offer) { if (d.open) d.close(); cardsFor = 0; return; }
  if (cardsFor !== v.level) {
    cardsFor = v.level; if ($('paused').open) $('paused').close(); keys.clear(); stick = null;
    $('offer').replaceChildren(...p.offer.map((k, i) => {
      const it = ITEMS[k], l = it.weapon ? p.w[k] || 0 : p.p[k] || 0;
      const b = el('button', { type: 'button', onclick: () => pick(i) }, el('span', { className: 'pic' }, pic(icon(k), 3)), el('b', { textContent: it.name }),
        el('em', { textContent: k === 'ayran' ? 'Mola' : l ? `Seviye ${l + 1}` : 'Yeni' + (it.weapon ? ' silah' : '') }), el('p', { textContent: (it.weapon ? (l ? it.up[l - 1] : it.first) : it.text) + fuseHint(k, l, p) }));
      return b;
    }));
    d.showModal(); d.focus();
  }
  const wait = v.players.filter(o => !o.gone && !o.picked).length;
  $('cards-sub').textContent = v.players.length === 1 ? 'Birini seç.' : p.picked ? `${wait} kişi seçiyor, ${Math.ceil(v.levelLeft)} sn` : `Birini seç, ${Math.ceil(v.levelLeft)} sn`;
}
// Bu kart bir birleşmeyi açıyorsa söyler
function fuseHint(k, l, p) {
  if (!ITEMS[k].weapon || l + 1 > FUSE_LV) return '';
  const f = FUSIONS.find(f => (f.a === k || f.b === k) && view.players.some(o => !o.gone && o.w[f.a === k ? f.b : f.a]));
  if (!f) return ''; const other = ITEMS[f.a === k ? f.b : f.a].name;
  return ` ${other} ile ikisi de seviye ${FUSE_LV} olunca: ${f.name}.`;
}
function pick(i) {
  const p = view.players[me]; if (p.picked) return;
  if (mode === 'client') { net.send({ t: 'p', i, lv: view.level }); p.picked = true; } else sim.pick(me, i);
  $('offer').children[i]?.classList.add('got');
}

addEventListener('pagehide', () => net?.close()); // sekme kapanınca karşı taraf beklemesin
choose(ch);
const invited = cleanCode(new URLSearchParams(location.search).get('oda') || '');
if (invited) { tab('online'); $('code').value = invited; say('Karakterini seç, sonra Katıl’a bas.'); }
document.fonts?.ready.then(() => requestAnimationFrame(frame));
// Tarayıcı testleri ve hata ayıklama için
window.ketum = { get sim() { return sim; }, get view() { return view; }, get mode() { return mode; } };
