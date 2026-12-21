// audio.js — 効果音（WebAudio で前もって合成。音程が滑る音は使わない）
const SR = 44100;
let ctx = null, master = null, bufs = {}, on = true, vol = 0.55;
const last = {};

try { const sv = JSON.parse(localStorage.getItem('kitsunebi.audio') || 'null'); if (sv) { on = sv.on; vol = sv.vol ?? vol; } } catch (e) { /* 無視 */ }

function save() { try { localStorage.setItem('kitsunebi.audio', JSON.stringify({ on, vol })); } catch (e) { /* 無視 */ } }

// ---- 合成の道具 ----
function rng(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1; }; }
function mk(sec) { return new Float32Array(Math.floor(sec * SR)); }
function noise(d, seed = 1, amp = 1) { const r = rng(seed); for (let i = 0; i < d.length; i++) d[i] += r() * amp; return d; }
function env(d, a, dcy, curve = 3) { // a/dcy は秒
  const A = a * SR, n = d.length;
  for (let i = 0; i < n; i++) { const e = i < A ? i / A : Math.pow(Math.max(0, 1 - (i - A) / (dcy * SR)), curve); d[i] *= e; }
  return d;
}
function lp(d, fc) { const k = 1 - Math.exp(-2 * Math.PI * fc / SR); let y = 0; for (let i = 0; i < d.length; i++) { y += (d[i] - y) * k; d[i] = y; } return d; }
function hp(d, fc) { const k = Math.exp(-2 * Math.PI * fc / SR); let y = 0, x0 = 0; for (let i = 0; i < d.length; i++) { const x = d[i]; y = k * (y + x - x0); x0 = x; d[i] = y; } return d; }
function bp(d, f, q) { // 双二次の帯域通過
  const w = 2 * Math.PI * f / SR, al = Math.sin(w) / (2 * q), a0 = 1 + al;
  const b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; }
  return d;
}
function sine(d, f, amp, start = 0, decay = 0.2, ph = 0) { // 減衰するサイン（音程は一定）
  const s0 = Math.floor(start * SR);
  for (let i = s0; i < d.length; i++) { const t = (i - s0) / SR; d[i] += Math.sin(2 * Math.PI * f * t + ph) * amp * Math.exp(-t / decay) * Math.min(1, t * 2000); }
  return d;
}
function ring(d, f, parts, amp, start = 0, decay = 0.3) { // 金属・木の響き（倍音は非整数）
  for (const [m, a, dk] of parts) sine(d, f * m, amp * a, start, decay * dk);
  return d;
}
function norm(d, peak) { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / m; return taper(d); }
function taper(d) { const n = Math.min(400, d.length >> 2); for (let i = 0; i < n; i++) { d[d.length - 1 - i] *= i / n; } return d; }
function mix(...arrs) { const n = Math.max(...arrs.map(a => a.length)); const o = new Float32Array(n); for (const a of arrs) for (let i = 0; i < a.length; i++) o[i] += a[i]; return o; }

const BELL = [[1, 1, 1], [2.76, 0.45, 0.55], [5.4, 0.25, 0.3], [8.93, 0.12, 0.18]];
const METAL = [[1, 1, 1], [2.32, 0.7, 0.6], [4.25, 0.5, 0.4], [6.63, 0.3, 0.25]];
const WOOD = [[1, 1, 1], [2.57, 0.4, 0.4], [4.9, 0.15, 0.2]];
const GLASS = [[1, 1, 1], [2.1, 0.6, 0.6], [3.6, 0.4, 0.4], [5.3, 0.2, 0.3]];

const MAKE = {
  elite: () => norm(mix(ring(mk(1.4), 880, BELL, 0.5, 0, 0.45), ring(mk(1.4), 1320, BELL, 0.45, 0.06, 0.45), ring(mk(1.4), 1760, BELL, 0.4, 0.12, 0.5), env(hp(noise(mk(0.4), 77), 3000), 0.002, 0.3)), 0.3),
  spike: () => norm(mix(env(bp(noise(mk(0.14), 93), 4200, 0.9), 0.001, 0.07, 2), env(bp(noise(mk(0.14), 94), 1500, 0.6), 0.001, 0.05, 2)), 0.22), // 針がせり上がる: 短い金属のこすれ
  slash: () => norm(env(bp(noise(mk(0.16), 6), 2600, 0.7), 0.012, 0.13, 2), 0.4),
  slash3: () => norm(mix(env(bp(noise(mk(0.22), 40), 2000, 0.6), 0.015, 0.18, 2), env(bp(noise(mk(0.22), 41), 3600, 0.9), 0.02, 0.12, 2)), 0.46),
  spin: () => { const d = bp(noise(mk(0.3), 42), 1400, 0.5); for (let i = 0; i < d.length; i++) d[i] *= Math.sin(Math.PI * i / d.length) * (0.7 + 0.3 * Math.sin(i / SR * 2 * Math.PI * 28)); return norm(d, 0.42); },
  hit: () => norm(mix(sine(mk(0.14), 120, 1, 0, 0.05), env(bp(noise(mk(0.05), 7), 2000, 0.6), 0.001, 0.035), sine(mk(0.14), 70, 0.6, 0, 0.07)), 0.55),
  bosshit: () => norm(mix(sine(mk(0.25), 70, 1, 0, 0.09), env(lp(noise(mk(0.12), 8), 1800), 0.001, 0.08), ring(mk(0.25), 420, METAL, 0.18, 0, 0.12)), 0.6),
  mikiri: () => norm(mix(ring(mk(0.7), 2093, BELL, 0.6, 0, 0.25), ring(mk(0.7), 3136, GLASS, 0.35, 0.015, 0.18), env(hp(noise(mk(0.08), 81), 4000), 0.001, 0.04)), 0.3), // 見切り: 澄んだ鈴
  clang: () => norm(mix(ring(mk(0.4), 1150, METAL, 1, 0, 0.18), env(hp(noise(mk(0.04), 9), 3000), 0.001, 0.02)), 0.4),
  hurt: () => norm(mix(sine(mk(0.25), 90, 1, 0, 0.08), env(lp(noise(mk(0.2), 10), 1200), 0.002, 0.15), sine(mk(0.25), 133, 0.5, 0, 0.06)), 0.7),
  kill: () => norm(mix(env(lp(noise(mk(0.2), 11), 2500), 0.002, 0.14), sine(mk(0.2), 160, 0.7, 0, 0.05)), 0.45),
  dash: () => norm(env(bp(noise(mk(0.15), 14), 1500, 0.6), 0.005, 0.12, 2), 0.36),
  cast: () => norm(mix(env(bp(noise(mk(0.25), 38), 1200, 0.7), 0.004, 0.18, 2), ring(mk(0.3), 660, BELL, 0.35, 0, 0.12)), 0.38),
  ammo: () => norm(ring(mk(0.2), 1760, GLASS, 1, 0, 0.06), 0.14),
  zap: () => { const d = env(hp(noise(mk(0.22), 43), 2500), 0.001, 0.18, 1.5); for (let i = 0; i < d.length; i++) d[i] *= (Math.floor(i / 300) % 3 ? 1 : 0.2); return norm(d, 0.36); },
  frost: () => norm(mix(ring(mk(0.5), 2200, GLASS, 0.5, 0, 0.14), ring(mk(0.5), 3100, GLASS, 0.4, 0.03, 0.1), env(hp(noise(mk(0.25), 30), 4000), 0.002, 0.15)), 0.32),
  boom: () => norm(mix(sine(mk(0.6), 52, 1, 0, 0.18), env(lp(noise(mk(0.5), 44), 1100), 0.002, 0.4, 2)), 0.7),
  door: () => norm(mix(ring(mk(1.2), 659, BELL, 0.5, 0, 0.5), ring(mk(1.2), 988, BELL, 0.4, 0.1, 0.5)), 0.3),
  spawn: () => { const d = bp(noise(mk(0.5), 45), 500, 0.8); for (let i = 0; i < d.length; i++) d[i] *= Math.pow(i / d.length, 1.4) * (1 - i / d.length) * 4; return norm(d, 0.3); },
  clear: () => norm(mix(ring(mk(1.4), 784, BELL, 0.6, 0, 0.5), ring(mk(1.4), 1047, BELL, 0.5, 0.1, 0.5), ring(mk(1.4), 1319, BELL, 0.4, 0.2, 0.6)), 0.36),
  orb: () => norm(mix(ring(mk(0.8), 1175, BELL, 0.5, 0, 0.3), ring(mk(0.8), 1568, GLASS, 0.4, 0.06, 0.3)), 0.32),
  boon: () => norm(mix(ring(mk(1.6), 1047, BELL, 0.6, 0, 0.6), ring(mk(1.6), 1319, BELL, 0.5, 0.1, 0.6), ring(mk(1.6), 1568, BELL, 0.5, 0.2, 0.7), ring(mk(1.6), 2093, BELL, 0.3, 0.3, 0.6)), 0.4),
  buy: () => norm(mix(ring(mk(0.5), 1318, METAL, 0.4, 0, 0.12), ring(mk(0.5), 1760, METAL, 0.3, 0.07, 0.12), ring(mk(0.5), 2093, METAL, 0.3, 0.14, 0.16)), 0.3),
  no: () => norm(ring(mk(0.15), 300, WOOD, 1, 0, 0.05), 0.3),
  coin: () => norm(mix(ring(mk(0.25), 2637, METAL, 0.6, 0, 0.06), ring(mk(0.25), 3520, METAL, 0.4, 0.04, 0.06)), 0.14),
  jar: () => norm(mix(env(bp(noise(mk(0.2), 13), 2800, 0.9), 0.001, 0.07), ring(mk(0.3), 1480, GLASS, 0.35, 0, 0.05), ring(mk(0.3), 2210, GLASS, 0.25, 0.02, 0.04)), 0.3), // 壺が割れる
  heal: () => norm(mix(ring(mk(0.6), 880, BELL, 0.6, 0, 0.3), ring(mk(0.6), 1320, BELL, 0.4, 0.05, 0.3)), 0.32),
  bell: () => norm(mix(ring(mk(1.0), 1568, BELL, 0.6, 0, 0.35), ring(mk(1.0), 1568 * 1.5, BELL, 0.3, 0.12, 0.35)), 0.32),
  rush: () => norm(env(bp(noise(mk(0.35), 21), 700, 0.6), 0.03, 0.3, 2), 0.36),
  shoot: () => norm(env(bp(noise(mk(0.1), 46), 1600, 0.9), 0.003, 0.08), 0.24),
  wind: () => norm(env(bp(noise(mk(0.7), 47), 600, 0.4), 0.15, 0.5, 1.5), 0.36),
  slam: () => norm(mix(sine(mk(0.5), 48, 1, 0, 0.16), env(lp(noise(mk(0.4), 29), 900), 0.002, 0.3), sine(mk(0.5), 72, 0.5, 0, 0.12)), 0.72),
  bone: () => norm(mix(ring(mk(0.18), 900, WOOD, 0.8, 0, 0.05), ring(mk(0.18), 1300, WOOD, 0.5, 0.03, 0.04)), 0.32),
  beam: () => { const d = mix(env(bp(noise(mk(0.5), 33), 1800, 0.5), 0.005, 0.4, 1.2), sine(mk(0.5), 220, 0.4, 0, 0.25), sine(mk(0.5), 330, 0.3, 0, 0.25)); return norm(d, 0.45); },
  fade: () => { const d = bp(noise(mk(0.35), 32), 600, 0.5); for (let i = 0; i < d.length; i++) d[i] *= Math.pow(i / d.length, 2); return norm(d, 0.25); },
  summon: () => { const d = mix(sine(mk(0.6), 110, 0.8, 0, 0.35), sine(mk(0.6), 165, 0.5, 0, 0.35)); for (let i = 0; i < d.length; i++) d[i] *= 0.6 + 0.4 * Math.sin(i / SR * 2 * Math.PI * 9); return norm(d, 0.33); },
  fuse: () => { const d = env(hp(noise(mk(0.6), 48), 3000), 0.01, 0.6, 0.5); for (let i = 0; i < d.length; i++) d[i] *= 0.5 + 0.5 * Math.sin(i / SR * 2 * Math.PI * 30); return norm(d, 0.2); },
  revive: () => norm(mix(ring(mk(1.8), 523, BELL, 0.6, 0, 0.7), ring(mk(1.8), 784, BELL, 0.5, 0.12, 0.7), ring(mk(1.8), 1047, BELL, 0.5, 0.24, 0.8)), 0.42),
  win: () => norm(mix(ring(mk(2.4), 523, BELL, 0.5, 0, 0.9), ring(mk(2.4), 659, BELL, 0.5, 0.15, 0.9), ring(mk(2.4), 784, BELL, 0.5, 0.3, 0.9), ring(mk(2.4), 1047, BELL, 0.5, 0.45, 1)), 0.45),
  step: () => norm(mix(sine(mk(0.12), 95, 1, 0, 0.04), env(lp(noise(mk(0.1), 5), 900), 0.002, 0.05)), 0.3),
  roar: () => { const a = bp(noise(mk(1.4), 26), 320, 0.7), b = bp(noise(mk(1.4), 27), 760, 1.2); const d = mix(a, b); for (let i = 0; i < d.length; i++) d[i] *= (0.65 + 0.35 * Math.sin(i / SR * 2 * Math.PI * 19)); env(d, 0.15, 1.2, 1.4); return norm(lp(d, 1400), 0.55); },
  die: () => norm(mix(ring(mk(1.4), 98, BELL, 1, 0, 0.7), env(lp(noise(mk(0.5), 36), 500), 0.01, 0.4)), 0.55),
  bossdie: () => norm(mix(env(lp(noise(mk(2), 37), 700), 0.005, 1.6, 1.3), sine(mk(2), 45, 1, 0, 0.5), ring(mk(2), 131, BELL, 0.4, 0.1, 1)), 0.8),
  click: () => norm(ring(mk(0.08), 1400, WOOD, 1, 0, 0.03), 0.22),
  ok: () => norm(mix(ring(mk(0.5), 784, BELL, 0.6, 0, 0.2), ring(mk(0.5), 1175, BELL, 0.5, 0.06, 0.25)), 0.32),
};

function build() {
  for (const k in MAKE) {
    const d = MAKE[k]();
    const b = ctx.createBuffer(1, d.length, SR);
    b.getChannelData(0).set(d);
    bufs[k] = b;
  }
}

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = on ? vol : 0; master.connect(ctx.destination);
    build();
  } catch (e) { ctx = null; }
}

export function play(n, v = 1) {
  if (!ctx || !on || !bufs[n]) return;
  const now = ctx.currentTime;
  if (last[n] && now - last[n] < 0.035) return; // 同じ音の連打は間引く
  last[n] = now;
  const src = ctx.createBufferSource(); src.buffer = bufs[n];
  src.playbackRate.value = 0.96 + Math.random() * 0.08;
  const g = ctx.createGain(); g.gain.value = v;
  src.connect(g); g.connect(master); src.start();
}

export function isOn() { return on; }
export function setOn(v) { on = v; if (master) master.gain.value = on ? vol : 0; save(); }
export function getVol() { return vol; }
export function setVol(v) { vol = v; if (master) master.gain.value = on ? vol : 0; save(); }
export const _make = MAKE; export const _SR = SR;
