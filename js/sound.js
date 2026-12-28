// Bütün sesler tarayıcıda üretilir, ses dosyası yok.
let ac = null, out, sfxBus, musicBus, noiseBuf, muted = false, playing = null, step = 0, nextAt = 0, timer = 0, comboAt = 0, combo = 0;
const last = {};

export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); out = ac.createDynamicsCompressor(); out.connect(ac.destination);
    sfxBus = ac.createGain(); musicBus = ac.createGain(); sfxBus.gain.value = 0.5; musicBus.gain.value = 0.16; sfxBus.connect(out); musicBus.connect(out);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(tickMusic, 60);
  }
  if (ac.state !== 'running' && !muted) ac.resume().catch(() => {});
}
export function setMuted(m) { muted = m; if (ac) m ? ac.suspend() : ac.resume(); }
addEventListener('visibilitychange', () => { if (ac && !muted) document.hidden ? ac.suspend() : ac.resume(); });

function env(g, at, vol, dur) { g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); }
function tone(f0, f1, dur, vol = 0.3, type = 'square', delay = 0, bus = sfxBus) {
  const t = Math.max(ac.currentTime, delay > 1 ? delay : ac.currentTime + delay), o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); env(g, t, vol, dur); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
function noise(freq, dur, vol = 0.3, type = 'bandpass', delay = 0, bus = sfxBus, f1 = freq) {
  const t = Math.max(ac.currentTime, delay > 1 ? delay : ac.currentTime + delay), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, vol, dur); s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 0.5, dur + 0.02);
}
const notes = (list, gap, dur, vol = 0.22, type = 'square') => list.forEach((f, i) => tone(f, f, dur, vol, type, i * gap));

// [en sık aralık sn, ses]
const SFX = {
  simit: [0.05, () => { noise(2600, 0.05, 0.35); tone(320, 180, 0.06, 0.14, 'triangle'); }],
  balik: [0.05, () => { noise(900, 0.09, 0.5, 'lowpass'); tone(420, 90, 0.1, 0.22, 'sine'); }],
  bicak: [0.05, () => { noise(5200, 0.06, 0.28, 'highpass'); tone(1500, 500, 0.05, 0.08, 'sawtooth'); }],
  slash: [0.08, () => noise(1200, 0.16, 0.35, 'bandpass', 0, sfxBus, 5200)],
  cay: [0.1, () => noise(6000, 0.25, 0.16, 'highpass')],
  zar: [0.04, () => { tone(900, 500, 0.04, 0.2, 'triangle'); tone(1250, 800, 0.03, 0.15, 'triangle', 0.035); }],
  marti: [0.09, () => { tone(1500, 900, 0.09, 0.09, 'sawtooth'); }],
  midye: [0.05, () => {}], balon: [0.05, () => {}], pop: [0.05, () => { noise(3000, 0.05, 0.5); tone(700, 200, 0.06, 0.2); }],
  block: [0.06, () => tone(1900, 1700, 0.05, 0.12, 'triangle')], tram: [0.05, () => tone(140, 50, 0.15, 0.4)],
  boom: [0.06, () => { noise(700, 0.28, 0.6, 'lowpass', 0, sfxBus, 90); tone(150, 38, 0.25, 0.5, 'sine'); }],
  beat: [0.1, () => { tone(190, 62, 0.22, 0.6, 'sine'); noise(300, 0.05, 0.3, 'lowpass'); }],
  tek: [0.1, () => { tone(620, 380, 0.05, 0.25, 'triangle'); noise(3500, 0.04, 0.2); }],
  kill: [0.05, () => tone(260, 70, 0.1, 0.13)],
  gem: [0.035, () => { const n = ac.currentTime; combo = n - comboAt < 0.6 ? Math.min(combo + 1, 14) : 0; comboAt = n; const f = 620 * 2 ** (combo / 12); tone(f, f * 1.02, 0.07, 0.1, 'triangle'); }],
  coin: [0.05, () => notes([988, 1319], 0.06, 0.12, 0.13)],
  level: [0.2, () => notes([523, 659, 784, 1047, 1319], 0.07, 0.18, 0.18)],
  chest: [0.2, () => notes([392, 523, 659, 784, 659, 784, 1047], 0.09, 0.2, 0.2)],
  fuse: [0.2, () => { notes([440, 554, 659, 880], 0.05, 0.25, 0.2, 'sawtooth'); noise(1500, 0.4, 0.2, 'bandpass', 0, sfxBus, 6000); }],
  ouch: [0.1, () => { tone(220, 80, 0.18, 0.35, 'sawtooth'); noise(500, 0.1, 0.4, 'lowpass'); }],
  heal: [0.1, () => notes([660, 880], 0.07, 0.15, 0.14, 'sine')],
  revive: [0.2, () => notes([392, 587, 784], 0.1, 0.25, 0.2, 'triangle')],
  down: [0.2, () => tone(400, 60, 0.7, 0.3, 'sawtooth')],
  bell: [0.2, () => { for (const d of [0, 0.22, 0.44]) { tone(1865, 1850, 0.3, 0.2, 'triangle', d); tone(2489, 2480, 0.2, 0.1, 'sine', d); } }],
  boss: [0.5, () => { tone(110, 55, 1, 0.45, 'sawtooth'); tone(116, 52, 1, 0.35, 'sawtooth'); noise(200, 0.8, 0.4, 'lowpass'); }],
  screech: [0.3, () => { tone(1100, 1900, 0.18, 0.2, 'sawtooth'); tone(1900, 900, 0.4, 0.22, 'sawtooth', 0.18); }],
  horn: [0.4, () => { for (const d of [0, 0.2]) { tone(392, 388, 0.16, 0.2, 'sawtooth', d); tone(494, 490, 0.16, 0.16, 'square', d); } }],
  shot: [0.07, () => { noise(1800, 0.09, 0.5, 'lowpass', 0, sfxBus, 300); tone(500, 90, 0.07, 0.25); }],
  phone: [0.5, () => { for (const d of [0, 0.09, 0.18, 0.5, 0.59, 0.68]) tone(1319, 1568, 0.07, 0.16, 'square', d); }],
  build: [0.3, () => { for (const d of [0, 0.1, 0.2, 0.3]) { noise(300, 0.12, 0.6, 'lowpass', d); tone(110, 50, 0.1, 0.4, 'sine', d); } }],
  flash: [0.2, () => { tone(2400, 5200, 0.18, 0.12, 'sine'); noise(5000, 0.12, 0.5, 'highpass', 0.12); }],
  slam: [0.2, () => { tone(120, 28, 0.45, 0.8, 'sine'); noise(400, 0.35, 0.7, 'lowpass', 0, sfxBus, 60); }],
  hook: [0.2, () => { tone(300, 1400, 0.15, 0.2); notes([1760, 2093], 0.08, 0.1, 0.1, 'triangle'); }],
  duses: [0.2, () => notes([784, 988, 1175, 1568], 0.05, 0.12, 0.2)],
  splash: [0.1, () => { noise(1800, 0.2, 0.3, 'lowpass', 0, sfxBus, 400); }],
  ui: [0.03, () => tone(520, 700, 0.05, 0.14)],
  win: [1, () => notes([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.13, 0.35, 0.22)],
  lose: [1, () => notes([392, 370, 311, 233], 0.22, 0.4, 0.24, 'sawtooth')],
};
export function play(k) {
  if (!ac || muted || ac.state !== 'running' || !SFX[k]) return;
  const [gap, fn] = SFX[k]; if (ac.currentTime - (last[k] ?? -9) < gap) return; last[k] = ac.currentTime; fn();
}

// Müzik: düyek ritmi üstünde hicaz ezgi. 'menu' sakin, 'run' hareketli, 'boss' daha hızlı.
export function music(name) { if (playing !== name) { playing = name; step = 0; nextAt = 0; } }
const HZ = n => 146.83 * 2 ** ([0, 1, 4, 5, 7, 8, 10, 12, 13, 16, 17, 19][n] / 12);
const LEAD = {
  menu: '4.3.2.1.0...1.2.3...4.5.4.3.2...1...0.......',
  run: '7.878.7.5.4.3.4.5.4.3.2.1.2.3.2.1.0...0.1.2.3.4.5.4.3.4.5.7.8.7.5.4.3.2.1.2.1.0.0.0...',
  boss: '0010421000104210554321004433210078787754545432321010',
}, BASS = { menu: '0...0...3...0...', run: '0.0.0.0.3.3.0.0.1.1.0.0.3.1.0.0.', boss: '00000000111111110000000033331111' };
const DRUM = 'dt.td.t.', BPM = { menu: 92, run: 126, boss: 152 };
function tickMusic() {
  if (!playing || muted || ac.state !== 'running') return;
  if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.05;
  while (nextAt < ac.currentTime + 0.16) {
    const d = 30 / BPM[playing], L = LEAD[playing], B = BASS[playing], n = L[step % L.length], b = B[step % B.length], r = DRUM[step % 8], t = nextAt;
    // Ezgi dört turda bir susar, kulak dinlenir.
    if (n !== '.' && (playing !== 'run' || (step / L.length | 0) % 4 !== 3)) { tone(HZ(+n) * 2, HZ(+n) * 2, d * 1.6, 0.3, 'square', t, musicBus); }
    if (b !== '.') tone(HZ(+b) / 2, HZ(+b) / 2, d * 1.4, 0.7, 'triangle', t, musicBus);
    if (r === 'd') tone(150, 55, 0.16, 1, 'sine', t, musicBus); else if (r === 't') noise(3200, 0.045, playing === 'menu' ? 0.3 : 0.6, 'bandpass', t, musicBus);
    nextAt += d; step++;
  }
}
