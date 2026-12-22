// title.js — タイトルの絵: 山道をのぼる千本鳥居。奥ほど明るく、青い狐火がただよう
import { VW, VH } from './core.js';
import { SS, mk, noise, cells, relief, h2, smooth, clamp01, css, mix, lite, dark, glow, puff, poly, rr, oval, body, stroke, flame, vignette } from './art.js';
import { paperLantern, stalk, leaves } from './scene.js';
import { drawMiko } from './actors.js';

const VX = 168, VY = 128, H = 104;
let base = null, vig = null;
const curve = z => VX + Math.sin((z - 1) * 0.42) * 26 * (1 - 1 / z) + 30 * (1 - 1 / z) * (1 - 1 / z), rise = z => VY - 20 * (1 - 1 / z);
const px = (u, z) => curve(z) + u / z, py = (v, z) => rise(z) + v / z;

function gate(g, z, i) {
  const far = clamp01((z - 1) / 8), lit = clamp01(0.16 + far * 0.95), col = mix(mix('#4e0c10', '#e8421c', lit), '#ffc468', Math.pow(far, 2.4) * 0.8), W = 178, T = -196, x0 = px(-W, z), x1 = px(W, z), b = py(H, z), t = py(T, z), w = 21 / z;
  for (const s of [-1, 1]) { const x = s < 0 ? x0 : x1, q = g.createLinearGradient(x - w, 0, x + w, 0), a = s < 0 ? 1 : 0; q.addColorStop(a, lite(col, 0.35 * lit + 0.1)); q.addColorStop(0.5, css(col)); q.addColorStop(1 - a, dark(col, 0.72)); poly(g, [x - w * 0.9, t, x + w * 0.9, t, x + w * 1.06, b, x - w * 1.06, b]); g.fillStyle = q; g.fill(); stroke(g, dark(col, 0.85), 0.9 / z + 0.15); rr(g, x - w * 1.3, b - 22 / z, w * 2.6, 24 / z, 2 / z); g.fillStyle = css(mix('#0e0a12', '#6a4030', far)); g.fill();
    if (z < 3.4) { g.save(); g.translate(x, py(-30, z)); g.fillStyle = css('#1c0608', 0.75); for (let k = 0; k < 4; k++) { const yy = k * 26 / z; g.fillRect(-5 / z, yy, 10 / z, 1.8 / z); g.fillRect(-0.9 / z, yy - 6 / z, 1.8 / z, 16 / z); g.fillRect(-4 / z, yy + 8 / z, 8 / z, 1.6 / z); } g.restore(); } }
  const beam = (y, h, ov, c) => { poly(g, [x0 - ov / z, py(y - 6, z), curve(z), py(y, z), x1 + ov / z, py(y - 6, z), x1 + ov / z, py(y - 6 + h, z), curve(z), py(y + h, z), x0 - ov / z, py(y - 6 + h, z)]); const q = g.createLinearGradient(0, py(y - 6, z), 0, py(y + h, z)); q.addColorStop(0, dark(c, 0.5)); q.addColorStop(0.7, css(c)); q.addColorStop(1, lite(c, 0.32 * lit)); g.fillStyle = q; g.fill(); stroke(g, dark(c, 0.85), 0.9 / z + 0.15); };
  beam(T + 44, 20, 26, col); beam(T, 24, 52, col); beam(T - 12, 13, 60, mix('#140a12', '#a04828', far)); rr(g, curve(z) - 11 / z, py(T + 20, z), 22 / z, 26 / z, 1 / z); g.fillStyle = css(mix('#1c0c0c', '#c07838', far)); g.fill(); stroke(g, css('#f0c060', 0.7), 1.5 / z);
  void i;
}
function bake() {
  const m = mk(VW, VH), g = m.g; const q = g.createLinearGradient(0, 0, 0, VH); q.addColorStop(0, '#0a0a1e'); q.addColorStop(0.5, '#2a1430'); q.addColorStop(1, '#0a0610'); g.fillStyle = q; g.fillRect(0, 0, VW, VH);
  const fx = curve(11), fy = rise(11); glow(g, fx, fy, 200, '#ff8a3a', 0.95); glow(g, fx, fy, 80, '#ffe6a8', 1);
  for (let i = 0; i < 90; i++) { const x = h2(i, 1, 71) * VW, d = clamp01(Math.abs(x - fx) / 200); if (d < 0.12) continue; stalk(g, x, 0, VH * 0.74, 2 + h2(i, 2, 71) * 4 * d + 1, mix('#8a4a2c', '#142a26', smooth(0.05, 0.6, d)), i); } glow(g, fx, fy, 130, '#ffb050', 0.55);
  // 石段と参道
  const P = 512, tn = noise(P, 8, 4, 5), tc = cells(P, 9, 9, 6, 0.4), hh = new Float32Array(P * P); for (let i = 0; i < hh.length; i++) hh[i] = smooth(0, 0.12, tc.gap[i]) * 1.6 + tn[i] * 1.2; const tex = relief(P, hh, (i, v, l) => mix([18, 12, 26], [150, 116, 124], clamp01(l * 0.75 * (0.4 + 0.6 * smooth(0, 0.1, tc.gap[i])) + (tn[i] - 0.5) * 0.2)), { depth: 1.3 });
  const w = m.c.width, h = m.c.height, im = g.getImageData(0, 0, w, h), d = im.data; for (let yy = Math.floor(rise(12) * SS); yy < h; yy++) { const ly = yy / SS; let z = 1; for (let k = 0; k < 7; k++) z = H / Math.max(2, ly - rise(z)); z = Math.max(0.7, Math.min(12, z)); const cx = curve(z), st = (z * 3.2) % 1, edge = st > 0.86 ? 1.55 : st < 0.1 ? 0.5 : 1, far = clamp01((z - 1) / 8); for (let x = 0; x < w; x++) { const u = (x / SS - cx) * z, au = Math.abs(u); if (au > 420) continue; const on = 1 - smooth(150, 176, au), tx = ((u * 1.7 + 2048) | 0) % P, ty = ((z * 130) | 0) % P, ti = (ty * P + tx) * 3, o = (yy * w + x) * 4, lm = (0.5 + far * 1.7) * edge * (1 - au / 330 * 0.45); const gd = 0.35 + tn[ty * P + tx] * 0.5; for (let c = 0; c < 3; c++) { const a = tex[ti + c] * lm + [90, 34, 6][c] * far * 1.3, b = [30, 40, 30][c] * gd * (0.7 + far * 2.2) + [80, 26, 4][c] * far; d[o + c] = a * on + b * (1 - on); } } } g.putImageData(im, 0, 0);
  const zs = []; for (let z = 11; z > 1.02; z *= 0.845) zs.push(z); zs.push(0.94); zs.forEach((z, i) => { gate(g, z, i); if (z > 1.4) { glow(g, curve(z), rise(z) + 20 / z, 210 / z, mix('#ffb860', '#ff5a24', 1 - clamp01((z - 1) / 7)), 0.22); } if (i % 3 === 1 && z < 6) for (const s of [-1, 1]) paperLantern(g, px(s * 134, z), py(-86, z), 4.4 / z, '#ff9a40'); });
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = 1 + h2(i, 4, 71) * 2.4, x = px(s * (196 + h2(i, 5, 71) * 60), z), y = py(H + 4, z); g.strokeStyle = css(mix('#1c3a24', '#6a4a24', (z - 1) / 3)); g.lineWidth = 2 / z; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + k * 5 / z, y - 26 / z, x + k * 13 / z, y - (30 + h2(i, k + 9, 71) * 16) / z); g.stroke(); } }
  for (let i = 0; i < 16; i++) leaves(g, 300 + h2(i, 6, 71) * 190, h2(i, 7, 71) * 26 - 8, 6, 22, '#16302a', i);
  // 右側（品書きの下地）は夜に沈める
  const r = g.createLinearGradient(262, 0, 372, 0); r.addColorStop(0, 'rgba(8,4,14,0)'); r.addColorStop(1, 'rgba(8,4,14,0.86)'); g.fillStyle = r; g.fillRect(262, 0, VW, VH); return m;
}
export function drawTitle(ctx, f, dim) {
  base = base || bake(); vig = vig || vignette(VW, VH, '#04020a', 0.7); ctx.setTransform(SS, 0, 0, SS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(base.c, 0, 0, VW, VH);
  const fx = curve(11), fy = rise(11); ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, fx, fy, 74 + Math.sin(f * 0.03) * 5, '#ffc870', 0.34); for (let i = 0; i < 5; i++) { const x = ((i * 90 + f * (0.12 + i * 0.03)) % 420) - 40; puff(ctx, x, 236 + (i % 2) * 12, 90, '#c86a48', 0.13, i % 3, 26); } ctx.restore();
  const fire = (i) => { const a = f * (0.006 + i * 0.0007) + i * 1.9, z = 1.5 + (i % 4) * 0.75, x = px(Math.sin(a) * 118, z), y = py(-26 + Math.cos(a * 1.7 + i) * 46, z), s = 15 / z; ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, s * 3.6, '#3a90ff', 0.62); glow(ctx, x, py(H, z), s * 2.6, '#3a80ff', 0.24, s * 0.7); ctx.restore(); flame(ctx, x, y + s * 0.6, s * 0.95, s * 1.7 + Math.sin(f * 0.13 + i) * 1.4, f + i * 17, ['#2a6cf0', '#7cc8ff', '#ffffff']); };
  for (let i = 0; i < 8; i++) if (i % 4 > 1) fire(i);
  // 主人公のうしろ姿（参道をのぼる）
  const mz = 1.86, mx = curve(mz) - 6, my = py(H, mz) - 8; ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, mx, my - 8, 58, '#ff9a4a', 0.4); ctx.restore(); ctx.save(); ctx.translate(mx, my); ctx.scale(3.3, 3.3); ctx.save(); ctx.globalAlpha = 0.6; oval(ctx, 0, 6.4, 7, 2.2); ctx.fillStyle = '#0a0410'; ctx.fill(); ctx.restore(); drawMiko(ctx, { x: 0, y: 0, face: -Math.PI / 2 + Math.sin(f * 0.008) * 0.12, moving: true, dashT: 0, hurtT: 0 }, null, f * 0.36); ctx.restore();
  for (let i = 0; i < 8; i++) if (i % 4 <= 1) fire(i);
  for (let i = 0; i < 26; i++) { const t = (f * (0.0016 + h2(i, 1, 81) * 0.002) + h2(i, 2, 81)) % 1, x = h2(i, 3, 81) * 340 + Math.sin(f * 0.012 + i) * 12, y = 270 - t * 280; ctx.fillStyle = `rgba(255,${170 + h2(i, 4, 81) * 70 | 0},110,${Math.sin(t * Math.PI) * 0.85})`; oval(ctx, x, y, 0.5 + h2(i, 5, 81) * 0.9); ctx.fill(); }
  ctx.drawImage(vig.c, 0, 0, VW, VH); if (dim) { ctx.fillStyle = 'rgba(8,3,12,0.35)'; ctx.fillRect(0, 0, VW, VH); }
}
