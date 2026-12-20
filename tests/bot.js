// 検証用のボット（プレイヤーの代わりに入力を作る）
import { K, chooseBoon, buy } from '../src/sim.js';
import { circleRect, angDiff, blocked } from '../src/core.js';

// 12px の格子で幅優先探索して、次に向かう点を返す
function nextWaypoint(s, tx, ty) {
  const G = 12, W = 40, H = 23, p = s.p;
  const cell = (x, y) => [Math.floor(x / G), Math.floor(y / G)];
  const [sx, sy] = cell(p.x, p.y), [gx, gy] = cell(tx, ty);
  const free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !blocked(s, x * G + 6, y * G + 6, 7);
  const prev = new Map(); const key = (x, y) => y * W + x;
  const q = [[sx, sy]]; prev.set(key(sx, sy), -1);
  let found = false;
  while (q.length) {
    const [x, y] = q.shift();
    if (x === gx && y === gy) { found = true; break; }
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (prev.has(k)) continue;
      if (!(nx === gx && ny === gy) && !free(nx, ny)) continue;
      if (dx && dy && (!free(x + dx, y) || !free(x, y + dy))) continue;
      prev.set(k, key(x, y)); q.push([nx, ny]);
    }
  }
  if (!found) return { x: tx, y: ty };
  let k = key(gx, gy), path = [];
  while (k !== -1) { path.push(k); k = prev.get(k); }
  path.reverse();
  const n = path[Math.min(2, path.length - 1)];
  if (path.length <= 2) return { x: tx, y: ty };
  return { x: (n % W) * G + 6, y: Math.floor(n / W) * G + 6 };
}

function inWarn(w, x, y, pad = 8) {
  if (w.kind === 'circle') return Math.hypot(x - w.x, y - w.y) < w.r + pad;
  if (w.kind === 'rect') return circleRect(x, y, pad, w);
  if (w.kind === 'line') { const dx = w.x2 - w.x1, dy = w.y2 - w.y1, l2 = dx * dx + dy * dy; const t = Math.max(0, Math.min(1, ((x - w.x1) * dx + (y - w.y1) * dy) / l2)); return Math.hypot(x - (w.x1 + dx * t), y - (w.y1 + dy * t)) < w.w / 2 + pad; }
  if (w.kind === 'arc') { const d = Math.hypot(x - w.x, y - w.y); return d < w.r + pad && Math.abs(angDiff(w.ang, Math.atan2(y - w.y, x - w.x))) < w.half + 0.3; }
  return false;
}

export function makeBot(rand) {
  const m = { stuck: 0, lx: 0, ly: 0, push: 0, pang: 0, door: null, roomRef: null, f: 0 };
  return function bot(s) {
    m.f++;
    const p = s.p;
    if (s.pend) { if (s.pend.kind === 'boon') chooseBoon(s, Math.floor(rand() * s.pend.opts.length)); return { inp: 0, aim: null }; }
    if (m.roomRef !== s.room) { m.roomRef = s.room; m.door = null; m.bought = false; }
    let tx = null, ty = null, inp = 0, aim = null, flee = false;
    const enemies = s.enemies.filter(e => !e.dead && e.spawnT <= 0 && !(e.alpha < 0.5));
    let vx = 0, vy = 0;
    // 危険から離れる
    for (const w of s.warns) if (w.dmg > 0 && inWarn(w, p.x, p.y)) {
      flee = true;
      let cx, cy;
      if (w.kind === 'line') { const dx = w.x2 - w.x1, dy = w.y2 - w.y1; const n = Math.hypot(dx, dy); const side = ((p.x - w.x1) * -dy + (p.y - w.y1) * dx) > 0 ? 1 : -1; vx += -dy / n * side * 2; vy += dx / n * side * 2; continue; }
      if (w.kind === 'rect') { cx = w.x + w.w / 2; cy = w.y + w.h / 2; vx += Math.sign(p.x - cx) * 2; continue; }
      cx = w.x; cy = w.y;
      const a = Math.atan2(p.y - cy, p.x - cx); vx += Math.cos(a) * 2; vy += Math.sin(a) * 2;
    }
    let danger = 0;
    for (const q of s.bullets) {
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < 46) { const a = Math.atan2(p.y - q.y, p.x - q.x); vx += Math.cos(a) * (46 - d) / 30; vy += Math.sin(a) * (46 - d) / 30; if (d < 20) danger++; }
    }
    if (enemies.length) {
      let e = null, bd = 1e9;
      for (const o of enemies) { const d = Math.hypot(o.x - p.x, o.y - p.y) - o.r; if (d < bd) { bd = d; e = o; } }
      aim = Math.atan2(e.y - p.y, e.x - p.x);
      const want = e.id === 'bomber' && e.state === 'fuse' ? 60 : e.isBoss && e.id === 'gasha' ? 28 : 20;
      if (!flee) {
        if (bd > want) { const w = nextWaypoint(s, e.x, e.y); const a = Math.atan2(w.y - p.y, w.x - p.x); vx += Math.cos(a); vy += Math.sin(a); }
        else if (bd < want - 10) { vx -= Math.cos(aim); vy -= Math.sin(aim); }
      }
      if (bd < 30) inp |= K.ATK;
      const near = enemies.filter(o => Math.hypot(o.x - p.x, o.y - p.y) - o.r < 36).length;
      if (near >= 2 && p.spCd === 0) inp |= K.SP;
      if (p.castN > 0 && bd > 50 && m.f % 25 === 0) inp |= K.CAST;
      if ((danger > 0 || (flee && m.f % 4 === 0)) && p.dashN > 0) inp |= K.DASH;
    } else {
      const reward = s.picks.find(k => k.kind !== 'coin');
      if (reward) { tx = reward.x; ty = reward.y; }
      else if (s.room.kind === 'shop' && !m.bought) {
        const want = s.room.shop.filter(it => !it.sold && it.price <= s.gold && (it.item !== 'heal' || p.hp < p.maxHp * 0.7));
        const it = want.sort((a, b) => b.price - a.price)[0];
        if (it) { tx = it.x; ty = it.y; if (Math.hypot(p.x - it.x, p.y - it.y) < 16) buy(s, it); }
        else m.bought = true;
      } else if (s.room.open && s.room.rewardTaken && s.room.doors.length) {
        if (!m.door) m.door = s.room.doors[Math.floor(rand() * s.room.doors.length)];
        tx = m.door.x; ty = 20;
      }
      if (tx !== null) { const w = nextWaypoint(s, tx, Math.max(ty, 46)); if (ty < 46) { if (Math.abs(p.x - tx) < 8 && p.y < 60) w.y = 20; } const a = Math.atan2(w.y - p.y, w.x - p.x); vx += Math.cos(a); vy += Math.sin(a); }
    }
    // 詰まり対策
    if (Math.hypot(p.x - m.lx, p.y - m.ly) < 0.3 && (vx || vy)) m.stuck++; else m.stuck = 0;
    m.lx = p.x; m.ly = p.y;
    if (m.stuck > 20) { m.push = 30; m.pang = Math.atan2(vy, vx) + (rand() < 0.5 ? 1.6 : -1.6); m.stuck = 0; }
    if (m.push > 0) { m.push--; vx = Math.cos(m.pang); vy = Math.sin(m.pang); }
    const n = Math.hypot(vx, vy);
    if (n > 0.2) {
      const a = Math.atan2(vy, vx);
      const cx = Math.cos(a), cy = Math.sin(a);
      if (cx > 0.38) inp |= K.R; if (cx < -0.38) inp |= K.L; if (cy > 0.38) inp |= K.D; if (cy < -0.38) inp |= K.U;
    }
    return { inp, aim };
  };
}
