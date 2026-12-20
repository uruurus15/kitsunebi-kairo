// core.js — 定数・数学・当たり判定（DOM 非依存）
export const VW = 480, VH = 270;
// 部屋の内側（壁の内側）
export const RX0 = 24, RX1 = 456, RY0 = 40, RY1 = 254;
export const K = { L: 1, R: 2, U: 4, D: 8, ATK: 16, SP: 32, DASH: 64, CAST: 128, USE: 256 };

export function rnd(s) {
  let t = (s.seed += 0x6D2B79F5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function rint(s, a, b) { return a + Math.floor(rnd(s) * (b - a + 1)); }
export function pick(s, arr) { return arr[Math.floor(rnd(s) * arr.length)]; }
export function shuffle(s, arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const angTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
export function angDiff(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }

// 円と矩形の押し出し
export function pushOutRect(e, r) {
  const nx = clamp(e.x, r.x, r.x + r.w), ny = clamp(e.y, r.y, r.y + r.h);
  const dx = e.x - nx, dy = e.y - ny, d2 = dx * dx + dy * dy;
  if (d2 >= e.r * e.r) return false;
  if (d2 > 0.0001) { const d = Math.sqrt(d2), k = (e.r - d) / d; e.x += dx * k; e.y += dy * k; }
  else { // 中心が中に入った: 一番近い辺へ
    const l = e.x - r.x, rr = r.x + r.w - e.x, t = e.y - r.y, b = r.y + r.h - e.y, m = Math.min(l, rr, t, b);
    if (m === l) e.x = r.x - e.r; else if (m === rr) e.x = r.x + r.w + e.r; else if (m === t) e.y = r.y - e.r; else e.y = r.y + r.h + e.r;
  }
  return true;
}
export function circleRect(x, y, r, R) {
  const nx = clamp(x, R.x, R.x + R.w), ny = clamp(y, R.y, R.y + R.h);
  return (x - nx) ** 2 + (y - ny) ** 2 < r * r;
}
export function collideRoom(s, e) {
  let hit = false;
  if (e.x < RX0 + e.r) { e.x = RX0 + e.r; hit = true; }
  if (e.x > RX1 - e.r) { e.x = RX1 - e.r; hit = true; }
  if (e.y < RY0 + e.r) { e.y = RY0 + e.r; hit = true; }
  if (e.y > RY1 - e.r) { e.y = RY1 - e.r; hit = true; }
  for (const o of s.room.obs) if (pushOutRect(e, o)) hit = true;
  return hit;
}
export function blocked(s, x, y, r = 2) {
  if (x < RX0 + r || x > RX1 - r || y < RY0 + r || y > RY1 - r) return true;
  for (const o of s.room.obs) if (o.solid !== false && circleRect(x, y, r, o)) return true;
  return false;
}
// 線分の見通し
export function sight(s, a, b) {
  const n = Math.ceil(dist(a, b) / 8);
  for (let i = 1; i < n; i++) { const t = i / n; if (blocked(s, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 1)) return false; }
  return true;
}

export function fx(s, t, o = {}) { o.t = t; s.fx.push(o); }
export function snd(s, n, v) { s.fx.push({ t: 'snd', n, v }); }
