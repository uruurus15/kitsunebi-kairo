// scene.js — 部屋の床・壁・置き物・鳥居。床は画素ごとに凹凸へ光を当てて焼く（テーマごとに一度だけ）
import { VW, VH, RX0, RX1, RY0, RY1 } from './core.js';
import { SS, mk, put, noise, cells, relief, h2, smooth, clamp01, rgb, css, mix, lite, dark, glow, puff, shadow, blob, poly, rr, oval, body, ball, stroke, flame } from './art.js';

const N = 768, RW = RX1 - RX0, RH = RY1 - RY0;
const texMemo = {};
function floorTex(name) {
  if (texMemo[name]) return texMemo[name];
  const n1 = noise(N, 6, 3, 5), n2 = noise(N, 60, 9, 3), n3 = noise(N, 3, 15, 4), n4 = name === 'moon' ? noise(N, 5, 27, 2) : null, h = new Float32Array(N * N);
  let px;
  if (name === 'bamboo') { // 苔の地面に、ひび割れた敷石の道
    const c = cells(N, 13, 17, 5, 0.85);
    for (let i = 0; i < h.length; i++) h[i] = smooth(0.02, 0.2, c.gap[i]) * 1.5 + c.id[i] * 0.35 + n1[i] * 0.9 + n2[i] * 0.4;
    px = relief(N, h, (i, v, l) => { const seam = smooth(0.03, 0.17, c.gap[i] + (n2[i] - 0.5) * 0.1), t = clamp01(0.1 + l * 0.7 + (c.id[i] - 0.5) * 0.25 + (n1[i] - 0.5) * 0.35); const st = mix([44, 52, 50], [150, 152, 132], t), ms = mix([22, 40, 22], [92, 134, 58], clamp01(l * 0.65 + n2[i] * 0.35 - 0.05)); return mix(ms, st, seam * (1 - smooth(0.6, 0.74, n1[i]) * 0.8)); }, { depth: 1.3 });
  } else if (name === 'grave') { // 目のそろわない石畳
    const c = cells(N, 12, 12, 8, 0.42);
    for (let i = 0; i < h.length; i++) h[i] = smooth(0.01, 0.12, c.gap[i]) * 1.6 + c.id[i] * 0.55 + n1[i] * 0.9 + n2[i] * 0.5;
    px = relief(N, h, (i, v, l) => { const seam = smooth(0.0, 0.11, c.gap[i]), t = clamp01(l * 0.72 + (c.id[i] - 0.5) * 0.3 + (n3[i] - 0.5) * 0.4); const st = mix([30, 34, 50], [128, 134, 158], t), ms = mix([18, 26, 26], [70, 92, 72], l); return mix(ms, st, seam * (1 - smooth(0.58, 0.72, n3[i]) * 0.55)); }, { depth: 1.3 });
  } else if (name === 'moon') { // 雪がまだらに積もった石畳
    const c = cells(N, 10, 13, 12, 0.5);
    for (let i = 0; i < h.length; i++) { const sn = smooth(0.46, 0.6, n4[i] + (n2[i] - 0.5) * 0.08); h[i] = (smooth(0.01, 0.13, c.gap[i]) * 1.5 + c.id[i] * 0.4) * (1 - sn) + sn * (2 + n1[i] * 2.4) + n2[i] * 0.3; }
    px = relief(N, h, (i, v, l) => { const sn = smooth(0.47, 0.545, n4[i] + (n2[i] - 0.5) * 0.09) * 0.94, seam = smooth(0, 0.11, c.gap[i]); const st = mix([24, 32, 62], [106, 124, 172], clamp01(l * 0.75 + (c.id[i] - 0.5) * 0.25) * (0.45 + 0.55 * seam)), w = mix([70, 92, 158], [198, 212, 242], clamp01(l * 1.05 - 0.05)); return mix(st, w, sn); }, { depth: 1.2 });
  } else { // みがいた板の間
    const W = 72;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = Math.floor(x / W) , u = x - p * W, i = y * N + x, off = Math.floor(h2(p % (N / W | 0), 1, 3) * N), yy = (y + off) % N, j = Math.floor(yy / 384), v2 = yy - j * 384, e = Math.min(u, W - u, v2, 384 - v2), g = n2[((y >> 4) % N) * N + (x * 3 + p * 77) % N], k = n1[((y >> 2) % N) * N + (x * 2 + p * 131) % N]; h[i] = smooth(0, 3, e) * 1.4 + g * 0.55 + k * 0.5; }
    px = relief(N, h, (i, v, l) => { const x = i % N, y = i / N | 0, p = Math.floor(x / W), u = x - p * W, off = Math.floor(h2(p % (N / W | 0), 1, 3) * N), yy = (y + off) % N, j = Math.floor(yy / 384), v2 = yy - j * 384, e = Math.min(u, W - u, v2, 384 - v2), tone = h2(p, j, 9), g = n2[((y >> 4) % N) * N + (x * 3 + p * 77) % N], k = n1[((y >> 2) % N) * N + (x * 2 + p * 131) % N]; const c = mix([58, 22, 14], [196, 104, 62], clamp01(l * 0.55 + (tone - 0.5) * 0.28 + (g - 0.5) * 0.55 + (k - 0.5) * 0.5 + 0.08)); return mix([20, 8, 8], c, smooth(-1, 2.6, e)); }, { depth: 1.1 });
  }
  return (texMemo[name] = px);
}
const LIT = { bamboo: { hi: '#e8ffc0', sh: '#0b1a12', src: [0.5, 0.35] }, grave: { hi: '#b8ccff', sh: '#0a0a1c', src: [0.5, 0.4] }, moon: { hi: '#e4eeff', sh: '#080e2a', src: [0.72, 0.1] }, shrine: { hi: '#ffdca0', sh: '#1a0408', src: [0.5, 0.2] } };

const floorMemo = {};
export function getFloor(name) {
  if (floorMemo[name]) return floorMemo[name];
  const m = mk(VW, VH), g = m.g, tex = floorTex(name), w = m.c.width, hh = m.c.height, im = g.createImageData(w, hh), d = im.data, nz = noise(N, 5, 44, 4), L = LIT[name], hi = rgb(L.hi), sh = rgb(L.sh);
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
    const lx = x / SS, ly = y / SS, ti = ((y % N) * N + x % N) * 3, o = (y * w + x) * 4;
    // まん中ほど明るく、壁ぎわは暗く。ところどころに光のたまり
    const ex = Math.min(lx - RX0, RX1 - lx), ey = Math.min(ly - RY0, RY1 - ly), wall = smooth(-6, 34, Math.min(ex, ey)), q = Math.hypot((lx / VW - L.src[0]) * 1.1, ly / VH - L.src[1] - 0.12), k = clamp01(1.05 - q * 0.95) * (0.42 + 0.58 * wall), pool = smooth(0.52, 0.72, nz[(((y * 0.9) | 0) % N) * N + (((x * 0.8) | 0) % N)]) * 0.16 * wall;
    for (let c = 0; c < 3; c++) { let v = tex[ti + c] * (0.42 + 0.72 * k); v += (sh[c] - v) * (1 - k) * 0.42; v += (hi[c] - v) * (pool + Math.max(0, k - 0.7) * 0.22); d[o + c] = v; } d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  ({ bamboo: wallBamboo, grave: wallGrave, moon: wallMoon, shrine: wallShrine })[name](g);
  return (floorMemo[name] = m);
}
function edgeShade(g, c, a = 0.75) { // 壁の足もとの影
  let q = g.createLinearGradient(0, RY0, 0, RY0 + 20); q.addColorStop(0, css(c, a)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(0, RY0, VW, 20);
  q = g.createLinearGradient(0, RY1 + 4, 0, RY1 - 12); q.addColorStop(0, css(c, a)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(0, RY1 - 12, VW, 40);
  q = g.createLinearGradient(RX0 - 2, 0, RX0 + 14, 0); q.addColorStop(0, css(c, a)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(0, RY0, RX0 + 14, RH + 30);
  q = g.createLinearGradient(RX1 + 2, 0, RX1 - 14, 0); q.addColorStop(0, css(c, a)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(RX1 - 14, RY0, 60, RH + 30);
}
export function stalk(g, x, y0, y1, w, c, seed) { // 竹一本（節と照り）
  const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, dark(c, 0.35)); gr.addColorStop(0.3, lite(c, 0.38)); gr.addColorStop(0.55, css(c)); gr.addColorStop(1, dark(c, 0.62)); g.fillStyle = gr; g.fillRect(x - w / 2, y0, w, y1 - y0);
  for (let y = y1 - 4 - h2(seed, 1) * 8; y > y0; y -= 9 + w * 1.4 + h2(seed, 2) * 4) { rr(g, x - w / 2 - 0.35, y - 0.6, w + 0.7, 1.3, 0.5); g.fillStyle = lite(c, 0.5); g.fill(); g.fillStyle = dark(c, 0.6); g.fillRect(x - w / 2, y + 0.7, w, 0.5); }
}
export function leaves(g, x, y, n, L, c, seed) { for (let i = 0; i < n; i++) { const a = Math.PI * (0.12 + 0.76 * h2(seed, i, 1)) + (h2(seed, i, 2) - 0.5) * 0.5, l = L * (0.6 + 0.6 * h2(seed, i, 3)); g.save(); g.translate(x + (h2(seed, i, 4) - 0.5) * L * 0.7, y + (h2(seed, i, 5) - 0.5) * 2); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.35, -l * 0.13, l, 0); g.quadraticCurveTo(l * 0.35, l * 0.13, 0, 0); g.fillStyle = i % 3 === 0 ? lite(c, 0.25) : i % 3 === 1 ? css(c) : dark(c, 0.28); g.fill(); g.restore(); } }
function wallBamboo(g) {
  edgeShade(g, '#07120b', 0.8); const q = g.createLinearGradient(0, 0, 0, RY0); q.addColorStop(0, '#3c6a4c'); q.addColorStop(1, '#0d2016'); g.fillStyle = q; g.fillRect(0, 0, VW, RY0 - 1); glow(g, 240, 6, 190, '#d8ffb0', 0.5, 40);
  for (let i = 0; i < 120; i++) { const x = h2(i, 1, 21) * VW; stalk(g, x, 0, RY0 - 1, 1.6 + h2(i, 2, 21), mix('#28503a', '#5c8a58', h2(i, 3, 21) * 0.6), i); }
  for (let i = 0; i < 74; i++) { const x = (i + h2(i, 4, 21) * 0.9) / 74 * VW; stalk(g, x, 0, RY0 + h2(i, 6, 21) * 2.5, 2.8 + h2(i, 5, 21) * 1.8, mix('#3f7a34', '#8cb850', h2(i, 7, 21)), i + 50); }
  for (let i = 0; i < 64; i++) leaves(g, h2(i, 8, 21) * VW, -1 + h2(i, 9, 21) * 9, 5, 11, mix('#2c6030', '#7ab048', h2(i, 10, 21)), i);
  for (const sd of [0, 1]) for (let i = 0; i < 46; i++) { const y = RY0 + i / 46 * (VH - RY0) + 6, x = sd ? RX1 + 3 + h2(i, 11, sd) * 19 : RX0 - 3 - h2(i, 11, sd) * 19; stalk(g, x, y - 34, y + 6, 3.2 + h2(i, 12, sd), mix('#326a30', '#7cae48', h2(i, 13, sd)), i + 90); if (i % 2) leaves(g, x, y - 32, 4, 9, '#5c9a40', i + 200); }
  for (let i = 0; i < 90; i++) { const x = h2(i, 14, 21) * VW, y = RY1 + 1 + h2(i, 15, 21) * 13; g.strokeStyle = css(mix('#2a5428', '#86b84c', h2(i, 16, 21))); g.lineWidth = 0.9; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x, y + 5); g.quadraticCurveTo(x + k * 1.2, y - 2, x + k * 3, y - 6 - h2(i, k + 5, 21) * 4); g.stroke(); } }
  for (let i = 0; i < 70; i++) { const x = RX0 + h2(i, 17, 21) * RW, y = RY0 + 8 + h2(i, 18, 21) * (RH - 14); g.save(); g.translate(x, y); g.rotate(h2(i, 19, 21) * 6.3); g.beginPath(); g.moveTo(-3, 0); g.quadraticCurveTo(0, -1.2, 3, 0); g.quadraticCurveTo(0, 1.2, -3, 0); g.fillStyle = css(mix('#a8944a', '#6c9a48', h2(i, 20, 21)), 0.85); g.fill(); g.restore(); }
}
export function tomb(g, x, y, w, h, seed, c = '#8a90a4') { // 墓石
  rr(g, x - w * 0.72, y - 3.2, w * 1.44, 3.6, 0.7); body(g, dark(c, 0.18), y - 3.2, y, { lw: 0.5 }); const t = (h2(seed, 3) - 0.5) * 0.08; g.save(); g.translate(x, y - 3); g.rotate(t); rr(g, -w / 2, -h, w, h, w * 0.18); body(g, c, -h, 0, { hi: 0.35, lo: 0.5, lw: 0.6 }); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(-w / 2 + 0.7, -h + 1, w * 0.22, h - 2); g.beginPath(); for (let k = 0; k < 4; k++) { const yy = -h * (0.82 - k * 0.19); g.moveTo(-w * 0.12, yy); g.lineTo(w * 0.2, yy + 0.3); g.moveTo(w * 0.04, yy - 1); g.lineTo(w * 0.04, yy + 1.6); } stroke(g, 'rgba(24,26,44,0.65)', 0.55); g.fillStyle = 'rgba(104,136,92,0.6)'; for (let k = 0; k < 5; k++) { oval(g, (h2(seed, k, 5) - 0.5) * w, -h2(seed, k, 6) * h * 0.4, 1.3, 0.8); g.fill(); } g.restore();
}
export function lily(g, x, y, s = 1) { g.strokeStyle = '#3a6a3a'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 6 * s); g.stroke(); for (let k = 0; k < 9; k++) { const a = -Math.PI * (0.02 + k / 8 * 0.96), r = 3.3 * s; g.beginPath(); g.moveTo(x, y - 6 * s); g.quadraticCurveTo(x + Math.cos(a) * r * 1.1, y - 6 * s + Math.sin(a) * r * 0.5, x + Math.cos(a) * r, y - 6 * s + Math.sin(a) * r - 1); g.strokeStyle = k % 2 ? '#ff5a4a' : '#d02830'; g.lineWidth = 0.6; g.stroke(); } }
function wallGrave(g) {
  edgeShade(g, '#05050f', 0.8); const q = g.createLinearGradient(0, 0, 0, RY0); q.addColorStop(0, '#1c2348'); q.addColorStop(1, '#3a4468'); g.fillStyle = q; g.fillRect(0, 0, VW, RY0 - 1); glow(g, 92, 4, 80, '#c8d8ff', 0.6, 46); oval(g, 92, 8, 8); g.fillStyle = '#eef3ff'; g.fill();
  for (let i = 0; i < 16; i++) { const x = (i + h2(i, 1, 31)) / 16 * VW; g.beginPath(); g.moveTo(x, RY0); g.lineTo(x + 1, 18); g.strokeStyle = '#10142a'; g.lineWidth = 2.4; g.stroke(); for (let k = 0; k < 7; k++) { const y = 32 - k * 4.4, d = k % 2 ? 1 : -1, L = 8 + h2(i, k, 32) * 12; g.beginPath(); g.moveTo(x + 0.5, y); g.quadraticCurveTo(x + d * L * 0.5, y - 4, x + d * L, y - 9 - h2(i, k, 33) * 6); g.lineWidth = 1; g.stroke(); } }
  for (let i = 0; i < 9; i++) puff(g, h2(i, 2, 31) * VW, 30, 40, '#8898c8', 0.35, i % 3, 14);
  for (let i = 0; i < 26; i++) tomb(g, (i + 0.5 + (h2(i, 3, 31) - 0.5) * 0.4) / 26 * VW, RY0 - 4, 7.5, 13 + h2(i, 4, 31) * 9, i, '#5c6484'); for (let i = 0; i < 17; i++) tomb(g, (i + 0.5 + (h2(i, 5, 31) - 0.5) * 0.3) / 17 * VW, RY0 + 1, 11, 16 + h2(i, 6, 31) * 8, i + 40, '#8890aa');
  for (const sd of [0, 1]) for (let i = 0; i < 9; i++) tomb(g, sd ? RX1 + 12 : RX0 - 12, RY0 + 27 + i * 25, 12, 15 + h2(i, 7, sd) * 8, i + 80 + sd * 20, '#7a829e');
  for (let i = 0; i < 26; i++) { const x = (i + h2(i, 9, 31)) / 26 * VW; blob(g, [x - 11, VH + 4, x - 9, RY1 + 5, x - 2, RY1 + 1 + h2(i, 10, 31) * 3, x + 6, RY1 + 3, x + 12, VH + 4]); body(g, '#4a506c', RY1, VH + 4, { lw: 0.5 }); }
  for (let i = 0; i < 46; i++) { const s = i % 4; lily(g, s === 0 ? RX0 + 1 + h2(i, 11, 31) * 10 : s === 1 ? RX1 - 1 - h2(i, 11, 31) * 10 : RX0 + h2(i, 11, 31) * RW, s < 2 ? RY0 + 16 + h2(i, 12, 31) * (RH - 20) : s === 2 ? RY0 + 9 : RY1 + 3, 1 + h2(i, 13, 31) * 0.4); }
}
function wallMoon(g) {
  edgeShade(g, '#0a1030', 0.6); const q = g.createLinearGradient(0, 0, 0, RY0); q.addColorStop(0, '#0c1238'); q.addColorStop(1, '#33488c'); g.fillStyle = q; g.fillRect(0, 0, VW, RY0 - 1); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(230,240,255,${0.3 + h2(i, 1, 41) * 0.7})`; oval(g, h2(i, 2, 41) * VW, h2(i, 3, 41) * 26, 0.35 + h2(i, 4, 41) * 0.4); g.fill(); }
  glow(g, 392, 12, 130, '#b8d0ff', 0.75, 70); oval(g, 392, 14, 21); const mg = g.createRadialGradient(386, 8, 2, 392, 14, 22); mg.addColorStop(0, '#ffffff'); mg.addColorStop(1, '#cddcff'); g.fillStyle = mg; g.fill(); g.fillStyle = 'rgba(150,172,226,0.4)'; for (const [x, y, r] of [[384, 10, 4], [397, 18, 5], [399, 7, 2.6], [386, 22, 2.4]]) { oval(g, x, y, r, r * 0.8); g.fill(); }
  for (const [amp, base, c, sn] of [[16, 33, '#2a3c78', 0.55], [11, 39, '#1a2856', 0.8]]) { const pt = i => base - Math.abs(h2(i, base, 42) - 0.2) * amp - (i % 2) * 5; g.beginPath(); g.moveTo(0, RY0); for (let i = 0; i <= 26; i++) g.lineTo(i / 26 * VW, pt(i)); g.lineTo(VW, RY0); g.closePath(); g.fillStyle = c; g.fill(); for (let i = 1; i < 26; i++) if (pt(i) < pt(i - 1) && pt(i) < pt(i + 1)) { const x = i / 26 * VW, y = pt(i); poly(g, [x, y, x + 9, y + 5.5, x + 4, y + 4, x + 1, y + 7, x - 3, y + 4, x - 8, y + 5.5]); g.fillStyle = `rgba(228,238,255,${sn})`; g.fill(); } }
  for (let i = 0; i < 30; i++) { const x = (i + h2(i, 5, 41)) / 30 * VW, h = 11 + h2(i, 6, 41) * 12; if (Math.abs(x - 392) < 26) continue; pine(g, x, RY0 + 1, h, i); }
  for (const sd of [0, 1]) for (let i = 0; i < 12; i++) pine(g, sd ? RX1 + 8 + h2(i, 7, sd) * 10 : RX0 - 8 - h2(i, 7, sd) * 10, RY0 + 22 + i * 20, 22 + h2(i, 8, sd) * 8, i + 60);
  for (const [y, dir] of [[RY0 + 1, 1], [RY1 + 2, -1]]) { const p = [-10, y + dir * -8]; for (let i = 0; i <= 24; i++) p.push(i / 24 * VW, y + dir * (h2(i, y | 0, 43) * 5 - 1)); p.push(VW + 10, y + dir * -8); if (dir < 0) p.push(VW + 10, VH + 9, -10, VH + 9); blob(g, p); const s2 = g.createLinearGradient(0, y - 6, 0, y + 8); s2.addColorStop(0, '#ffffff'); s2.addColorStop(1, '#a4bae8'); g.fillStyle = s2; g.fill(); }
}
function pine(g, x, y, h, seed) { g.fillStyle = '#1c1c34'; g.fillRect(x - 0.8, y - h * 0.3, 1.6, h * 0.3); for (let k = 0; k < 4; k++) { const yy = y - h * (0.12 + k * 0.21), w = h * (0.32 - k * 0.062); poly(g, [x - w, yy, x, yy - h * 0.34, x + w, yy, x + w * 0.4, yy - 0.8, x, yy + 0.4, x - w * 0.5, yy - 0.8]); g.fillStyle = css(mix('#142448', '#2c4676', h2(seed, k, 3))); g.fill(); poly(g, [x - w * 0.86, yy - 0.8, x, yy - h * 0.34, x + w * 0.5, yy - h * 0.14, x + w * 0.15, yy - h * 0.13, x - w * 0.2, yy - h * 0.06]); g.fillStyle = 'rgba(232,241,255,0.9)'; g.fill(); } }
export function paperLantern(g, x, y, s, c = '#ff9c48', on = 1) { glow(g, x, y, 24 * s, c, 0.75 * on); g.beginPath(); g.moveTo(x, y - 9 * s); g.lineTo(x, y - 5.6 * s); stroke(g, '#1a0c0a', 0.6); oval(g, x, y, 4.6 * s, 5.4 * s); const gr = g.createRadialGradient(x, y + 1, 0.5, x, y, 5.6 * s); gr.addColorStop(0, '#fff6d0'); gr.addColorStop(0.55, css(c)); gr.addColorStop(1, dark(c, 0.45)); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(110,30,14,0.5)'; g.lineWidth = 0.35; for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(x, y + k * 1.8 * s, 4.6 * s * Math.sqrt(1 - (k * 0.34) ** 2), 0.7 * s, 0, 0, Math.PI); g.stroke(); } for (const d of [-1, 1]) { rr(g, x - 2.2 * s, y + d * 5.2 * s - 0.7 * s, 4.4 * s, 1.5 * s, 0.4); g.fillStyle = '#1c0e10'; g.fill(); } }
function wallShrine(g) {
  edgeShade(g, '#120206', 0.8); g.fillStyle = '#200a0c'; g.fillRect(0, 0, VW, RY0);
  for (let i = 0; i < 12; i++) { const x = i * 40 + 6, w = 28; const q = g.createLinearGradient(0, 4, 0, 36); q.addColorStop(0, '#ffe6b0'); q.addColorStop(1, '#e09a58'); g.fillStyle = q; g.fillRect(x, 5, w, 31); g.strokeStyle = '#3a1810'; g.lineWidth = 0.8; g.strokeRect(x, 5, w, 31); g.beginPath(); for (let k = 1; k < 5; k++) { g.moveTo(x + w * k / 5, 5); g.lineTo(x + w * k / 5, 36); } for (const y of [12, 20, 28]) { g.moveTo(x, y); g.lineTo(x + w, y); } stroke(g, '#5a2818', 0.6); }
  rr(g, -4, -3, VW + 8, 8, 0.5); body(g, '#b8321e', -3, 5, { lw: 0.8 }); g.fillStyle = '#e8b850'; g.fillRect(0, 4.2, VW, 0.9); rr(g, -4, 35, VW + 8, 5.4, 0.5); body(g, '#5a2016', 35, 40, { lw: 0.7 });
  for (let i = 0; i <= 12; i++) { const x = i * 40; const q = g.createLinearGradient(x - 4.4, 0, x + 4.4, 0); q.addColorStop(0, '#7a1a12'); q.addColorStop(0.3, '#f0603c'); q.addColorStop(0.55, '#c8381e'); q.addColorStop(1, '#58100c'); g.fillStyle = q; g.fillRect(x - 4.4, 0, 8.8, RY0 + 1); g.fillStyle = '#e8b850'; g.fillRect(x - 4.8, 32.4, 9.6, 2.4); g.fillRect(x - 4.8, 6, 9.6, 1.6); g.fillStyle = '#20100e'; g.fillRect(x - 5, 37.6, 10, 3.8); }
  g.beginPath(); g.moveTo(0, 7); for (let i = 0; i < 6; i++) g.quadraticCurveTo(i * 80 + 40, 19, i * 80 + 80, 7); stroke(g, '#6a5230', 3.2); g.beginPath(); g.moveTo(0, 6.6); for (let i = 0; i < 6; i++) g.quadraticCurveTo(i * 80 + 40, 18.6, i * 80 + 80, 6.6); stroke(g, '#dcc48c', 1.9);
  for (let i = 0; i < 12; i++) { const x = i * 40 + 20, y = 12.6; poly(g, [x - 1.6, y, x + 1.6, y, x + 1.6, y + 3.4, x + 3.6, y + 3.4, x + 3.6, y + 7, x + 1.8, y + 10.4, x + 0.2, y + 7, x + 0.2, y + 3.8, x - 1.6, y + 3.8]); g.fillStyle = '#fffdf6'; g.fill(); }
  for (let i = 0; i < 6; i++) paperLantern(g, i * 80 + 40 + 20, 24, 0.95);
  for (const sd of [0, 1]) { const x = sd ? RX1 + 1 : -1; rr(g, x, RY0 - 2, 24, VH, 0.5); const q = g.createLinearGradient(x, 0, x + 24, 0); q.addColorStop(0, sd ? '#7a2216' : '#30100e'); q.addColorStop(1, sd ? '#30100e' : '#7a2216'); g.fillStyle = q; g.fill(); for (let i = 0; i < 6; i++) { const y = RY0 + 18 + i * 40, px = sd ? RX1 + 7 : RX0 - 7; g.fillStyle = '#e8b850'; g.fillRect(px - 5.4, y - 11, 10.8, 1.4); const q2 = g.createLinearGradient(px - 4.6, 0, px + 4.6, 0); q2.addColorStop(0, '#7a1a12'); q2.addColorStop(0.32, '#ee5c38'); q2.addColorStop(1, '#58100c'); g.fillStyle = q2; g.fillRect(px - 4.6, y - 10, 9.2, 26); g.fillStyle = '#20100e'; g.fillRect(px - 5.4, y + 14, 10.8, 3.4); if (i % 2) paperLantern(g, px + (sd ? -9 : 9), y - 1, 0.7); } }
  rr(g, -4, RY1 + 1, VW + 8, 20, 0.5); body(g, '#8a2618', RY1, VH, { hi: 0.4, lw: 0.8 }); g.fillStyle = '#e8b850'; g.fillRect(0, RY1 + 3.4, VW, 0.9); for (let i = 0; i < 25; i++) { ball(g, i * 20, RY1 + 1, 1.5, '#e8b850', { lw: 0.4 }); }
}

// ---------- 置き物（当たり判定の四角にのる） ----------
const obsMemo = new WeakMap();
export function drawObstacle(g, o, theme) {
  let m = obsMemo.get(o); const px = 10, py = 26;
  if (!m) { m = mk(o.w + px * 2, o.h + py + 10); m.g.translate(px, py); ({ bamboo: obBamboo, grave: obGrave, moon: obMoon, shrine: obShrine })[theme](m.g, o, Math.round(o.x * 3 + o.y)); obsMemo.set(o, m); }
  put(g, m, o.x - px, o.y - py);
}
function obBamboo(g, o, sd) {
  const { w, h } = o; shadow(g, w / 2, h - 1, w * 0.62, h * 0.42, 0.45); const n = Math.max(3, Math.round(w * h / 34)), L = []; for (let i = 0; i < n; i++) L.push([2.4 + h2(sd, i, 1) * (w - 4.8), 4 + h2(sd, i, 2) * (h - 6)]); L.sort((a, b) => a[1] - b[1]);
  rr(g, -0.4, h * 0.18, w + 0.8, h * 0.82, 3); g.fillStyle = '#1c2c18'; g.fill();
  for (const [x, y] of L) { const i = Math.round(x * 9), t = 15 + h2(sd, i, 3) * 9; stalk(g, x, y - t, y, 3.3, mix('#4a8a38', '#a0c858', h2(sd, i, 4)), i); oval(g, x, y - t, 1.65, 0.8); g.fillStyle = '#dce8a0'; g.fill(); stroke(g, '#3c6028', 0.4); if (h2(sd, i, 5) > 0.5) leaves(g, x, y - t * 0.7, 3, 8, '#69a845', i); }
  for (let x = 0; x < w; x += 5.4) { const q = 2.8 + h2(sd, x | 0, 6) * 1.2; blob(g, [x - 0.5, h, x, h - q, x + 3, h - q - 1, x + 5.8, h - q * 0.6, x + 5.6, h + 0.6]); body(g, '#8c9084', h - 5, h, { lw: 0.5 }); }
}
function obGrave(g, o, sd) {
  const { w, h } = o; shadow(g, w / 2, h - 1, w * 0.6, h * 0.42, 0.45); rr(g, 0, Math.min(3, h * 0.2), w, h - Math.min(3, h * 0.2), 1.2); body(g, '#6a7088', 0, h, { hi: 0.25, lo: 0.5, lw: 0.7 }); rr(g, 0.8, Math.min(3, h * 0.2) + 0.6, w - 1.6, Math.max(2, h * 0.6), 1); g.fillStyle = 'rgba(190,200,230,0.16)'; g.fill(); g.beginPath(); for (let x = 12; x < w - 3; x += 13) { g.moveTo(x, h * 0.72); g.lineTo(x, h); } g.moveTo(0, h * 0.72); g.lineTo(w, h * 0.72); stroke(g, 'rgba(20,20,40,0.55)', 0.6);
  const rows = Math.max(1, Math.round(h / 24)); for (let r = 0; r < rows; r++) { const n = Math.max(1, Math.round(w / 15)); for (let i = 0; i < n; i++) tomb(g, (i + 0.5) * w / n, (r + 0.75) * h / rows, Math.min(11, w / n * 0.7), 14 + h2(sd, i + r * 9, 2) * 6, sd + i + r * 11, '#949cb6'); } if (sd % 2) lily(g, w - 2, h + 1, 1.2); lily(g, 1, h + 1);
}
function obMoon(g, o, sd) { // 雪をかぶった岩を積む
  const { w, h } = o; shadow(g, w / 2, h - 1, w * 0.64, Math.min(12, h * 0.42), 0.4); const nx = Math.max(1, Math.round(w / 17)), ny = Math.max(1, Math.round(h / 17)), bw = w / nx, bh = h / ny;
  rr(g, 0, 2, w, h - 2, 4); g.fillStyle = '#2c3a68'; g.fill();
  for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) {
    const k = r * 9 + c, x = c * bw, y = (r + 1) * bh, H = bh * 0.72 + 9 + h2(sd, k, 1) * 6, lean = (h2(sd, k, 2) - 0.5) * 3, tp = x + bw / 2 + lean;
    poly(g, [x - 0.8, y - 1, x - 1.2, y - H * 0.55, x + bw * 0.2, y - H * 0.88, tp, y - H, x + bw * 0.84, y - H * 0.86, x + bw + 1.2, y - H * 0.5, x + bw + 0.8, y - 1, x + bw * 0.5, y + 0.6]); body(g, mix('#5468a4', '#7488c0', h2(sd, k, 3)), y - H, y, { hi: 0.2, lo: 0.55, lw: 0.8 });
    poly(g, [tp, y - H * 0.62, x + bw + 1, y - H * 0.5, x + bw + 0.8, y - 1, x + bw * 0.56, y + 0.4]); g.fillStyle = 'rgba(16,24,70,0.32)'; g.fill(); g.beginPath(); g.moveTo(x + bw * 0.3, y - H * 0.5); g.lineTo(x + bw * 0.42, y - H * 0.28); g.lineTo(x + bw * 0.34, y - 2); stroke(g, 'rgba(14,20,56,0.4)', 0.6);
    blob(g, [x - 1.8, y - H * 0.5, x - 0.6, y - H * 0.78, x + bw * 0.22, y - H * 0.98, tp, y - H - 2.4, x + bw * 0.8, y - H * 0.96, x + bw + 1.4, y - H * 0.72, x + bw + 1.8, y - H * 0.46, x + bw * 0.86, y - H * 0.6, x + bw * 0.66, y - H * 0.42, x + bw * 0.46, y - H * 0.64, x + bw * 0.24, y - H * 0.44]); const q = g.createLinearGradient(0, y - H - 2, 0, y - H * 0.42); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#a4bcf0'); g.fillStyle = q; g.fill(); stroke(g, 'rgba(80,100,170,0.8)', 0.5);
  }
}
function obShrine(g, o, sd) {
  const { w, h } = o, up = 9; shadow(g, w / 2, h - 1, w * 0.6, h * 0.42, 0.5); rr(g, 0, h * 0.35, w, h * 0.65, 0.8); body(g, '#6a1812', h * 0.3, h, { hi: 0.25, lo: 0.6, lw: 0.7 }); for (let x = 3; x < w - 2; x += 8) { rr(g, x, h * 0.35 + 3, 5.4, Math.max(2, h * 0.65 - 6), 0.7); g.fillStyle = 'rgba(20,4,6,0.5)'; g.fill(); }
  rr(g, -1.6, -up, w + 3.2, h * 0.35 + up + 1, 1.4); body(g, '#d2401f', -up, h * 0.36, { hi: 0.42, lo: 0.25, lw: 0.8 }); rr(g, 1, -up + 2, w - 2, h * 0.35 + up - 4, 1); stroke(g, '#f0c460', 0.7); g.fillStyle = '#e8b850'; g.fillRect(-1.6, h * 0.35, w + 3.2, 1.4); for (const x of [-0.4, w - 2]) { rr(g, x, h * 0.35 - 2, 2.6, 5, 0.5); body(g, '#f0c460', h * 0.3, h * 0.35 + 3, { lw: 0.4 }); }
  const n = Math.max(1, Math.round(w / 22)); for (let i = 0; i < n; i++) { const x = (i + 0.5) * w / n, y = (h * 0.35 - up) / 2 + 1; if ((i + sd) % 2) { ball(g, x, y - 3, 3, '#f4ecd8', { lw: 0.5 }); rr(g, x - 1.2, y - 8, 2.4, 3.4, 0.6); body(g, '#f4ecd8', y - 8, y - 4, { lw: 0.4 }); g.strokeStyle = '#4a8a44'; g.lineWidth = 0.8; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + k * 1.8, y - 14 + Math.abs(k)); g.stroke(); } } else { rr(g, x - 1.1, y - 6, 2.2, 6.4, 0.4); g.fillStyle = '#fff8e8'; g.fill(); glow(g, x, y - 8, 15, '#ffb050', 0.8); flame(g, x, y - 5.6, 3, 5.6, 9); } }
}

// ---------- 鳥居 ----------
export function drawTorii(g, X, d, open, f) {
  const base = RY0 + 1, c = d.trial ? '#8a40d0' : d.horde ? '#e05a20' : '#d8381f', w = 17;
  if (d.horde || d.trial) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, X, base - 18, 46, d.trial ? '#b060ff' : '#ff7a30', 0.55 + 0.2 * Math.sin(f * 0.13)); g.restore(); for (let i = 0; i < 5; i++) { const a = f * 0.04 + i * 1.2566, x = X + Math.cos(a) * 25, y = base - 18 + Math.sin(a) * 17; flame(g, x, y + 4, 4.6, 7.5, f + i * 9, d.trial ? ['#7a30e0', '#c890ff', '#ffffff'] : undefined); } }
  // くぐる先
  const q = g.createLinearGradient(0, base - 34, 0, base); if (open) { q.addColorStop(0, '#fff4d0'); q.addColorStop(0.6, '#ffc870'); q.addColorStop(1, 'rgba(255,176,80,0.55)'); } else { q.addColorStop(0, '#07050c'); q.addColorStop(1, '#1a1420'); } g.fillStyle = q; g.fillRect(X - 11, base - 33, 22, 33);
  if (open) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, X, base - 14, 42, '#ffc060', 0.6 + 0.12 * Math.sin(f * 0.1)); const r2 = g.createLinearGradient(0, base, 0, base + 46); r2.addColorStop(0, 'rgba(255,206,120,0.5)'); r2.addColorStop(1, 'rgba(255,206,120,0)'); g.fillStyle = r2; poly(g, [X - 11, base, X + 11, base, X + 25, base + 46, X - 25, base + 46]); g.fill(); g.restore(); }
  for (const s of [-1, 1]) { const x = X + s * 13; const gr = g.createLinearGradient(x - 2.6, 0, x + 2.6, 0); gr.addColorStop(0, dark(c, 0.25)); gr.addColorStop(0.32, lite(c, 0.42)); gr.addColorStop(0.6, css(c)); gr.addColorStop(1, dark(c, 0.62)); poly(g, [x - 2 - s * 0.4, base - 35, x + 2 - s * 0.4, base - 35, x + 2.6 + s * 0.6, base, x - 2.6 + s * 0.6, base]); g.fillStyle = gr; g.fill(); stroke(g, '#240806', 0.5); rr(g, x - 3.6 + s * 0.6, base - 4, 7.2, 5, 1); body(g, '#2c2630', base - 4, base + 1, { lw: 0.5 }); }
  rr(g, X - w - 1, base - 29.6, w * 2 + 2, 3.4, 0.6); body(g, c, base - 30, base - 26, { lw: 0.6 }); rr(g, X - 3, base - 34.4, 6, 8, 0.6); body(g, '#2a1a1c', base - 34, base - 27, { lw: 0.5 }); g.fillStyle = '#f0c460'; g.fillRect(X - 2.1, base - 33.4, 4.2, 6); g.fillStyle = '#5a2010'; g.fillRect(X - 0.5, base - 32.4, 1, 4);
  g.beginPath(); g.moveTo(X - w - 7, base - 41); g.quadraticCurveTo(X, base - 36.6, X + w + 7, base - 41); g.lineTo(X + w + 5.4, base - 35.4); g.quadraticCurveTo(X, base - 32.4, X - w - 5.4, base - 35.4); g.closePath(); body(g, c, base - 41, base - 33, { hi: 0.35, lw: 0.7 }); g.beginPath(); g.moveTo(X - w - 8, base - 42.6); g.quadraticCurveTo(X, base - 38.6, X + w + 8, base - 42.6); g.lineTo(X + w + 7, base - 40); g.quadraticCurveTo(X, base - 36, X - w - 7, base - 40); g.closePath(); body(g, '#2c1a22', base - 43, base - 37, { hi: 0.3, lw: 0.6 });
  if (!open) { g.beginPath(); g.moveTo(X - 12, base - 24); g.quadraticCurveTo(X, base - 17.4, X + 12, base - 24); stroke(g, '#5a4426', 3.2); g.beginPath(); g.moveTo(X - 12, base - 24.2); g.quadraticCurveTo(X, base - 17.6, X + 12, base - 24.2); stroke(g, '#e4cc92', 2); for (const k of [-6.4, 0, 6.4]) { const y = base - 20.6 - Math.abs(k) * 0.16, sw = Math.sin(f * 0.06 + k) * 0.5; poly(g, [X + k - 1.3, y, X + k + 1.3, y, X + k + 1.3 + sw, y + 3, X + k + 2.8 + sw, y + 3, X + k + 2 + sw, y + 8.4, X + k + 0.2 + sw, y + 6, X + k + 0.2, y + 3.4, X + k - 1.3, y + 3.4]); g.fillStyle = '#fffdf6'; g.fill(); } }
}

// ---------- 旅の店 ----------（飾りだけ。当たり判定はない）
export function drawShopMat(g) { // 品の下に敷く藍の敷物
  shadow(g, 270, 160, 170, 5, 0.4); rr(g, 116, 116, 308, 44, 1.6); body(g, '#2c3a66', 116, 160, { hi: 0.16, lo: 0.3, lw: 0.9 });
  g.save(); g.clip(); g.strokeStyle = 'rgba(190,210,255,0.13)'; g.lineWidth = 0.7; for (let y = 0; y < 6; y++) for (let x = 0; x < 27; x++) for (const r of [6, 4, 2]) { g.beginPath(); g.arc(116 + x * 12 + (y % 2) * 6, 122 + y * 8, r, Math.PI, 0); g.stroke(); } g.restore();
  rr(g, 119, 119, 302, 38, 1); stroke(g, 'rgba(232,196,112,0.75)', 0.8); for (const x of [116, 424]) for (let i = 0; i < 12; i++) { const s = x < 200 ? -1 : 1, y = 118.4 + i * 3.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * 4, y + 0.5); stroke(g, '#d8b060', 0.8); }
}
export function drawShopKeeper(g, x, y, f) { // 赤い野点傘の下に、たぬきの店主
  const b = Math.sin(f * 0.05) * 0.5, blink = f % 170 < 7; glow(g, x + 8, y - 14, 54, '#ffb860', 0.34); shadow(g, x, y + 9, 21, 5.4, 0.55);
  rr(g, x - 21, y - 54, 2.2, 62, 0.8); body(g, '#7a4a2a', y - 54, y + 8, { lw: 0.5 });
  rr(g, x - 15, y + 1, 30, 7.6, 1); body(g, '#8c5430', y + 1, y + 9, { hi: 0.35, lw: 0.7 }); rr(g, x - 14, y - 0.6, 28, 3, 0.8); body(g, '#c8302a', y - 1, y + 3, { lw: 0.5 });
  g.beginPath(); g.moveTo(x + 8, y - 1); g.bezierCurveTo(x + 20, y - 1, x + 23, y - 10, x + 17, y - 15); g.bezierCurveTo(x + 11, y - 15, x + 9, y - 8, x + 6, y - 5); g.closePath(); body(g, '#8a5c38', y - 15, y, { lw: 0.7 }); g.save(); g.clip(); g.fillStyle = 'rgba(50,26,14,0.75)'; for (const q of [0, 5.4]) g.fillRect(x + 6, y - 13.6 + q, 18, 2.4); g.restore();
  oval(g, x, y - 7 + b * 0.4, 10.4, 9); body(g, '#8a5c38', y - 16, y + 2, { lw: 0.8 }); oval(g, x, y - 5.6 + b * 0.4, 7, 6.8); body(g, '#f0dcb4', y - 12, y + 1, { lo: 0.18, line: 0.4, lw: 0.4 });
  poly(g, [x - 10, y - 12, x - 3, y - 14, x + 0.4, y - 5, x - 1, y + 1, x - 9.6, y + 0.6]); body(g, '#2f4e86', y - 14, y + 1, { lw: 0.6 }); poly(g, [x + 10, y - 12, x + 3, y - 14, x - 0.4, y - 5, x + 1, y + 1, x + 9.6, y + 0.6]); body(g, '#365a98', y - 14, y + 1, { lw: 0.6 });
  for (const q of [-1, 1]) { ball(g, x + q * 6.8, y - 27.4 + b, 3, '#7a4e2e', { lw: 0.7 }); ball(g, x + q * 6.8, y - 27 + b, 1.5, '#3a2014', { lw: 0.2 }); }
  oval(g, x, y - 20.4 + b, 10, 8.4); body(g, '#96643c', y - 29, y - 12, { lw: 0.8 }); for (const q of [-1, 1]) { blob(g, [x + q * 1.6, y - 21 + b, x + q * 4.6, y - 24 + b, x + q * 8.6, y - 20.6 + b, x + q * 6.8, y - 17.4 + b, x + q * 3, y - 18.4 + b]); g.fillStyle = '#4a2a1a'; g.fill(); if (blink) { g.beginPath(); g.moveTo(x + q * 3, y - 20.6 + b); g.lineTo(x + q * 5.8, y - 20.6 + b); stroke(g, '#fff4dc', 0.7); } else { oval(g, x + q * 4.4, y - 20.8 + b, 1.7, 1.9); g.fillStyle = '#fffaf0'; g.fill(); oval(g, x + q * 4.2 + 0.5, y - 20.6 + b, 0.95, 1.2); g.fillStyle = '#1c1014'; g.fill(); } }
  oval(g, x, y - 16.6 + b, 4, 2.9); body(g, '#f4e2c0', y - 20, y - 13, { lo: 0.14, line: 0.35, lw: 0.4 }); oval(g, x, y - 18 + b, 1.5, 1); g.fillStyle = '#24140e'; g.fill(); g.beginPath(); g.moveTo(x - 1.8, y - 15.8 + b); g.quadraticCurveTo(x, y - 14.4 + b, x + 1.8, y - 15.8 + b); stroke(g, '#5a3020', 0.6);
  poly(g, [x - 10.4, y - 24.6 + b, x, y - 28.4 + b, x + 10.4, y - 24.6 + b, x + 9.8, y - 22.8 + b, x, y - 26 + b, x - 9.8, y - 22.8 + b]); body(g, '#f8f2e2', y - 28, y - 22, { lw: 0.5 }); oval(g, x, y - 26.8 + b, 1.2); g.fillStyle = '#d0342c'; g.fill();
  // 傘
  const cy = y - 50; g.beginPath(); g.moveTo(x - 46, cy + 8); g.quadraticCurveTo(x - 34, cy - 10, x - 16, cy - 12); g.quadraticCurveTo(x + 8, cy - 10, x + 22, cy + 8); for (let i = 0; i < 7; i++) { const x1 = x + 22 - (i + 1) * 9.714; g.quadraticCurveTo(x1 + 4.86, cy + 5, x1, cy + 8); } g.closePath(); body(g, '#cc2f2a', cy - 12, cy + 8, { hi: 0.35, lo: 0.35, lw: 0.9 });
  g.beginPath(); for (let i = 1; i < 7; i++) { g.moveTo(x - 14, cy - 12); g.quadraticCurveTo(x - 14 + (i - 3.5) * 5.6, cy - 5, x + 22 - i * 9.714, cy + 7.8); } stroke(g, 'rgba(90,10,14,0.55)', 0.5); oval(g, x - 14, cy - 12.6, 2.4, 1.5); body(g, '#e8c060', cy - 14, cy - 11, { lw: 0.4 }); paperLantern(g, x + 15, cy + 18 + Math.sin(f * 0.04) * 0.4, 0.9);
}
