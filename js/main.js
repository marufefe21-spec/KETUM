import { Sim, move, BOOK, MAPS, DIFFS, CHARS, CHAR_IDS, ITEMS, FUSIONS, FUSE_LV, MAX_LV, slotsOf, K, isBoss } from './sim.js';
import { Renderer, KIND, mapPic } from './render.js';
import { Host, Client, RemoteView, cleanCode, MAX_PLAYERS } from './net.js';
import { actor, icon, PEOPLE } from './sprites.js';
import { UNLOCKS, UPGRADES, isOpen, isSeen, price, buy, resetUp, load, settle } from './meta.js';
import { unlock, setMuted, play, music } from './sound.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get(k) { try { return localStorage.getItem('ketum-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('ketum-' + k, v); } catch { /* gizli sekme */ } } };
// Sprite'ı DOM'a kopyalar
function pic(src, z) { const c = el('canvas', { width: src.width, height: src.height }); c.getContext('2d').drawImage(src, 0, 0); c.style.width = src.width * z + 'px'; return c; }

const R = new Renderer($('game'));
const save = load(store.get('save'));
const keep = () => store.set('save', JSON.stringify(save));
let ch = CHAR_IDS.includes(store.get('ch')) && isOpen(save, store.get('ch')) ? store.get('ch') : 'simitci', sel = ch; // sel kilitli biri de olabilir
let diff = Object.hasOwn(DIFFS, store.get('diff') || '') && isOpen(save, store.get('diff')) ? store.get('diff') : 'normal';
let map = 'taksim';
let mode = 'menu'; // menu | solo | host | client
let view = null, sim = null, me = 0, net = null, paused = false, ended = false;

// --- menü ---
const cast = CHAR_IDS.map(id => {
  const cv = el('canvas', { width: 36, height: 44 }), b = el('button', { type: 'button', onclick: () => { choose(id); if (!isOpen(save, id)) shake(b); } }, cv, el('span', { textContent: CHARS[id].name }));
  b.setAttribute('aria-label', CHARS[id].name);
  b.setAttribute('role', 'radio'); $('cast').append(b); return { id, b, g: cv.getContext('2d') };
});
$('cast').addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault();
  choose(CHAR_IDS[(CHAR_IDS.indexOf(sel) + d + CHAR_IDS.length) % CHAR_IDS.length]); cast.find(c => c.id === sel).b.focus();
});
function choose(id) {
  sel = id; const open = isOpen(save, id);
  if (open) { ch = id; store.set('ch', id); }
  for (const c of cast) { c.b.setAttribute('aria-checked', c.id === id); c.b.tabIndex = c.id === id ? 0 : -1; c.b.classList.toggle('locked', !isOpen(save, c.id)); }
  $('who-name').textContent = CHARS[id].name + ':'; $('who-text').textContent = open ? CHARS[id].text : 'Kilitli. ' + UNLOCKS[id].text;
  $('play').disabled = !open; if (!open) return;
  if (net instanceof Host) net.setChar(id); else if (net) net.send({ t: 'ch', ch: id });
}
// Kilitliye basınca sallanır.
const shake = b => { if (!matchMedia('(prefers-reduced-motion:reduce)').matches) b.animate({ transform: ['translateX(-6px)', 'translateX(6px)', 'translateX(-4px)', 'translateX(4px)', 'none'] }, 260); };
const wipe = () => { const w = $('wipe'); w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); };
function drawDiff() {
  $('diff').replaceChildren(...Object.entries(DIFFS).map(([id, d]) => {
    const open = isOpen(save, id), b = el('button', { type: 'button', textContent: d.name, title: open ? '' : UNLOCKS[id].text, onclick: () => {
      if (!open) { shake(b); $('diff-msg').textContent = `${d.name} kilitli. ${UNLOCKS[id].text}`; return; }
      diff = id; store.set('diff', id); $('diff-msg').textContent = ''; if (net instanceof Host) net.setDiff(id); drawDiff();
    } });
    if (!open) b.prepend(pic(icon('kilit'), 1)); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', id === diff); return b;
  }));
}
function drawShop() {
  $('purse').replaceChildren(pic(icon('coin'), 2), save.all ? 'Sınırsız' : String(save.gold));
  $('reset-up').textContent = 'Güçleri sıfırla'; $('reset-up').disabled = !Object.values(save.up).some(Boolean);
  $('goods').replaceChildren(...Object.entries(UPGRADES).map(([k, u], i) => {
    const l = save.up[k], full = l >= u.max, b = el('button', { type: 'button', disabled: full || (!save.all && save.gold < price(save, k)), onclick: () => { if (buy(save, k)) { keep(); play('coin'); drawShop(); $('goods').children[i].classList.add('bought'); $('goods').children[i].focus({ preventScroll: true }); } } },
      pic(icon(u.icon), 2), el('b', { textContent: u.name }), el('span', { textContent: u.text }), el('small', {}, ...Array.from({ length: u.max }, (_, i) => el('i', { className: i < l ? 'f' : '' }))), el('em', { textContent: full ? 'Tamam' : price(save, k) + ' altın' }));
    return b;
  }));
  $('open-all').checked = save.all;
}
// İlk basış sorar, ikincisi sıfırlar.
$('reset-up').onclick = e => {
  const ask = save.spent ? `Emin misin? ${save.spent} altın geri gelir` : 'Emin misin?';
  if (e.target.textContent !== ask) { e.target.textContent = ask; return; }
  resetUp(save); keep(); play('coin'); drawShop();
};
$('open-all').onchange = e => { save.all = e.target.checked; keep(); if (!isOpen(save, ch)) ch = 'simitci'; if (!isOpen(save, diff)) diff = 'normal'; choose(isOpen(save, sel) ? sel : ch); drawDiff(); drawShop(); };
function tab(name) {
  $('who').hidden = $('diff-row').hidden = name === 'shop'; if (name === 'shop') drawShop();
  for (const t of ['solo', 'online', 'shop']) { $(t).hidden = t !== name; $('tab-' + t).setAttribute('aria-selected', t === name); } }
$('tab-solo').onclick = () => { leaveRoom(); tab('solo'); };
$('tab-online').onclick = () => tab('online');
$('tab-shop').onclick = () => { leaveRoom(); tab('shop'); };
$('play').onclick = () => pickMap(startSolo);

// Harita seçimi: tek kişide Oyna, odada Başlat buraya gelir.
function pickMap(go) {
  $('map-msg').textContent = '';
  $('map-list').replaceChildren(...Object.entries(MAPS).map(([id, m]) => {
    const open = isOpen(save, id), b = el('button', { type: 'button', className: open ? '' : 'locked', onclick: () => {
      if (!open) { shake(b); $('map-msg').textContent = `${m.name} kilitli. ${UNLOCKS[id].text}`; return; }
      map = id; $('maps').close(); go();
    } }, mapPic(id), el('b', { textContent: m.name }), el('span', { textContent: open ? m.text : UNLOCKS[id].text }));
    if (!open) b.querySelector('b').prepend(pic(icon('kilit'), 1.5)); return b;
  }));
  $('maps').showModal();
}

// Düşman kitabı
$('open-book').onclick = () => {
  const all = Object.keys(BOOK).map(Number).sort((a, b) => isBoss(a) - isBoss(b)); // bosslar sonda
  const count = l => `${l.filter(k => isSeen(save, k)).length} / ${l.length}`;
  $('book-count').textContent = count(all);
  const page = k => {
    const seen = isSeen(save, k);
    return el('li', { className: seen ? '' : 'locked' }, el('div', {}, pic(actor(KIND[k], 0, false), 2)), el('b', { textContent: seen ? BOOK[k].name : '???' }), el('span', { textContent: seen ? BOOK[k].text : 'Oyunda karşılaşınca açılır.' }));
  };
  $('book-list').replaceChildren(...Object.entries(MAPS).flatMap(([id, m]) => { const l = all.filter(k => (BOOK[k].map || 'taksim') === id); return [el('li', { className: 'where' }, el('h3', { textContent: m.name }), count(l)), ...l.map(page)]; }));
  $('book').showModal(); $('book').scrollTop = 0;
};
for (const id of ['maps', 'book']) $(id + '-close').onclick = () => $(id).close();
// Ekrana giren düşmanı kitaba yazar.
function meet() {
  const p = view.players[me], n = save.seen.length;
  for (const l of view.lists) for (const e of l) if (BOOK[e.k] && !save.seen.includes(e.k) && Math.abs(e.x - p.x) < R.w / 2 && Math.abs(e.y - p.y) < R.h / 2) save.seen.push(e.k);
  if (save.seen.length > n) keep();
}

function drawCast(t) {
  for (const c of cast) {
    const on = c.id === sel, beat = on && t % 2.4 < 0.25;
    c.g.clearRect(0, 0, 36, 44); c.g.drawImage(actor(c.id, on ? (t * 6 | 0) % 4 : 0, false, false, beat ? 1 : 0), 0, 0);
  }
}

// --- online oda ---
$('nick').value = store.get('nick') || '';
const profile = () => { const name = $('nick').value.trim(); store.set('nick', name); return { name: name || CHARS[ch].name, ch, up: save.up, diff }; };
const say = m => { $('net-msg').textContent = m || ''; };
function busy(b) { for (const x of $('entry').querySelectorAll('button,input')) x.disabled = b; }
function showRoom(list, you, code, d) {
  $('diff-row').hidden = !(net instanceof Host); $('room-diff').textContent = net instanceof Host ? '' : 'Zorluk: ' + (DIFFS[d]?.name || 'Normal');
  $('entry').hidden = true; $('room').hidden = false; $('room-code').textContent = code;
  $('slots').replaceChildren(...Array.from({ length: MAX_PLAYERS }, (_, i) => list[i]
    ? el('li', {}, pic(actor(list[i].ch, 0, false), 1.6), el('span', { textContent: list[i].name + (i === you ? ' (sen)' : '') }))
    : el('li', { className: 'empty', textContent: 'Boş' })));
  const host = net instanceof Host; $('start').disabled = !host; $('start').textContent = host ? 'Başlat' : 'Kurucu başlatacak';
}
function leaveRoom(msg) { net?.close(); net = null; $('entry').hidden = false; $('room').hidden = true; $('diff-row').hidden = !$('shop').hidden; busy(false); say(msg); }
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
    lobby: m => { if (mode === 'client') toMenu(); say(''); showRoom(m.list, m.you, code, m.diff); },
    start: m => { view = new RemoteView(m.roster, m.you, m.diff, m.map); me = m.you; begin('client'); },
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
$('start').onclick = () => pickMap(() => { const roster = net.start(map); sim = view = new Sim(roster, undefined, net.diff, map); me = 0; begin('host'); });

const lastIn = new Map();
function remoteInput(pid, m) {
  if (!sim) return;
  if (m.t === 'm') { const now = performance.now(), dt = (now - (lastIn.get(pid) ?? now - 50)) / 1000; lastIn.set(pid, now); sim.remoteMove(pid, m.x, m.y, m.dx, m.dy, m.mv, m.f, dt); }
  else if (m.t === 'p' && m.lv === sim.level && Number.isInteger(m.i)) sim.pick(pid, m.i);
}

// --- tur ---
function startSolo() { leaveRoom(); sim = view = new Sim([{ name: CHARS[ch].name, ch, up: save.up }], undefined, diff, map); me = 0; begin('solo'); }
function begin(m) {
  mode = m; paused = ended = settled = false; R.reset(); pending = []; keys.clear(); stick = null; gearKey = teamKey = '';
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  $('menu').hidden = true; $('hud').hidden = false; wipe(); document.activeElement?.blur();
  setTicker(m === 'host');
  banner(MAPS[view.map].name + (view.diff === 'normal' ? '' : ', ' + DIFFS[view.diff].name)); music('run');
}
let settled = true;
// Turun altınını ve açılanları bir kere kaydeder; yarıda çıkınca da geçerli.
function bank() {
  if (settled) return { earned: 0, opened: [] }; settled = true;
  const r = settle(save, view); keep(); return r;
}
function toMenu() {
  if (view) bank(); choose(sel); drawDiff(); music('menu');
  mode = 'menu'; sim = view = null; setTicker(false);
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  $('menu').hidden = false; $('hud').hidden = true; wipe();
}
function finish() {
  ended = true; const { earned, opened } = bank(); music(null); play(view.won ? 'win' : 'lose'); if ($('cards').open) $('cards').close(); if ($('paused').open) $('paused').close();
  setTimeout(() => {
    if (mode === 'menu' || !ended) return;
    $('end-title').textContent = MAPS[view.map].name + (view.won ? ' senin!' : ' seni yuttu');
    $('end-text').textContent = view.won ? MAPS[view.map].win : view.boss ? `${BOOK[view.boss.k].name} günü kazandı.` : 'Kalabalık çok geldi.';
    $('opened').replaceChildren(...opened.map(id => el('li', {}, CHARS[id] ? pic(actor(id, 0, false), 1.5) : pic(icon('kilit'), 2), el('span', { textContent: `${(CHARS[id] || DIFFS[id] || MAPS[id]).name} açıldı!` }))));
    $('stats').replaceChildren(...[['Süre', time(view.t)], ['Seviye', view.level], ['Düşman', view.kills], ['Altın', '+' + earned]].map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }))));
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
const setMute = m => { store.set('mute', m ? '1' : ''); setMuted(m); for (const b of document.querySelectorAll('.mute')) b.textContent = m ? 'Ses kapalı' : 'Ses açık'; };
for (const b of document.querySelectorAll('.mute')) b.onclick = () => setMute(!store.get('mute'));
setMute(!!store.get('mute'));
for (const t of ['pointerdown', 'keydown']) addEventListener(t, unlock, true);
addEventListener('click', e => { if (e.target.closest('button')) play('ui'); });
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
    if (canMove && view.last) move(mine, ix, iy, dt, view); else mine.mv = false;
    view.advance(dt);
    if ((sinceSend += dt) > 0.05) { sinceSend = 0; net.send({ t: 'm', x: mine.x, y: mine.y, dx: mine.dx, dy: mine.dy, mv: mine.mv, f: mine.face }); }
  } else {
    acc += dt;
    while (acc >= 1 / 60) { acc -= 1 / 60; if (sim.phase === 'play' && !mine.down) move(mine, ix, iy, 1 / 60, sim); sim.step(1 / 60); }
  }
  const fx = view.fx.splice(0);
  if (!document.hidden) { R.fx(fx, view, me); notices(fx); sounds(fx); }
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
    if (type === 'boss') { banner(BOOK[a].name + '!'); music('boss'); }
    else if (type === 'chest' && a === me) banner(b.length ? 'Sandık: ' + b.map(k => ITEMS[k].name).join(', ') : 'Sandık: 20 altın');
    else if (type === 'bell') banner(MAPS[view.map].ride + ' geliyor!');
    else if (type === 'wave') banner({ [K.pigeon]: 'Güvercin sürüsü!', [K.tourist]: 'Turist kafilesi!', [K.flyer]: 'Broşürcüler!', [K.cat]: 'Kediler!', [K.luggage]: 'Valizliler!', [K.balloon]: 'Baloncular!', [K.scooter]: 'Scooter çetesi!', [K.knife]: 'Kekolar geldi!', [K.gunner]: 'Silahlı kekolar!', [K.agent]: 'Emlakçılar!', [K.courier]: 'Kurye filosu!', [K.passenger]: 'Metrobüs boşaldı!' }[a]);
    else if (type === 'fuse') banner(FUSIONS.find(f => f.bit === b).name + '!');
    else if (type === 'down' && view.players.length > 1) banner(a === me ? 'Düştün, arkadaşını bekle' : view.players[a].name + ' düştü, kaldır!');
    else if (type === 'ouch' && a === me) { const o = $('ouch'); o.classList.remove('go'); void o.offsetWidth; o.classList.add('go'); }
  }
}
function sounds(fx) {
  for (const [type, a, b, c, src] of fx) {
    if (type === 'hit') play(src); else if (type === 'beat') { play('beat'); if (c) play('tek'); }
    else if (type === 'chest' || type === 'gem' || type === 'coin' ? a === me : type !== 'ouch' || a === me) play(type);
    if (type === 'ouch' && a === me && !store.get('mute')) navigator.vibrate?.(35);
    if (type === 'kill' && view.beaten.length && !view.boss && !ended) music('run');
  }
}
let gearKey = '', teamKey = '', cardsFor = 0, metAt = 0;
function hud() {
  if (performance.now() - metAt > 250) { metAt = performance.now(); meet(); }
  const v = view, p = v.players[me];
  $('xp').firstChild.style.width = Math.min(100, (v.xp / v.need) * 100) + '%'; $('lv').textContent = 'Seviye ' + v.level;
  $('clock').textContent = time(v.t); $('kills').textContent = v.stale ? 'Bağlantı bekleniyor…' : `${v.kills} düşman, ${v.gold} altın`;
  $('boss').hidden = !v.boss; if (v.boss) $('boss').firstElementChild.textContent = BOOK[v.boss.k].name; if (v.boss) $('boss').querySelector('i').style.width = Math.max(0, (v.boss.hp / v.boss.max) * 100) + '%';
  const gk = JSON.stringify([p.w, p.p, p.fu]);
  if (gk !== gearKey) {
    gearKey = gk; const lit = new Set(FUSIONS.filter(f => p.fu & f.bit).flatMap(f => [f.a, f.b]));
    $('gear').replaceChildren(...[...Object.entries(p.w), ...Object.entries(p.p)].map(([k, l]) => el('div', { title: ITEMS[k].name, className: lit.has(k) ? 'on' : '' }, pic(icon(k), 1.5), el('small', {}, ...Array.from({ length: MAX_LV }, (_, i) => el('i', { className: i < l ? 'f' : '' }))))),
      ...Array.from({ length: Math.max(0, slotsOf(p) - Object.keys(p.w).length) }, () => el('div', { title: 'Boş silah yuvası', className: 'bos' })));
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
choose(ch); drawDiff(); music('menu');
const invited = cleanCode(new URLSearchParams(location.search).get('oda') || '');
if (invited) { tab('online'); $('code').value = invited; say('Karakterini seç, sonra Katıl’a bas.'); }
document.fonts?.ready.then(() => requestAnimationFrame(frame));
// Tarayıcı testleri ve hata ayıklama için
window.ketum = { get sim() { return sim; }, get view() { return view; }, get mode() { return mode; } };
