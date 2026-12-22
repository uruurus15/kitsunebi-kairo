// render.js — 見下ろしの手続き描画
import { VW, VH, RX0, RX1, RY0, RY1 } from './core.js';
import { SPIRITS } from './data.js';

const TH = {
  bamboo: { floor: '#4a5a3a', floor2: '#55663f', line: '#3c4a30', wall: '#1d2a18', wall2: '#2c3d22', obs: '#3f6a2a', obs2: '#6a9a3a', dark: 0.22, glow: [255, 220, 150] },
  grave: { floor: '#3e4048', floor2: '#474a54', line: '#33353c', wall: '#16171c', wall2: '#24262e', obs: '#6a6c78', obs2: '#9a9caa', dark: 0.45, glow: [170, 200, 255] },
  moon: { floor: '#353c54', floor2: '#3d4560', line: '#2a3046', wall: '#0a0c16', wall2: '#1a2034', obs: '#5a6480', obs2: '#dce4f4', dark: 0.42, glow: [190, 210, 255] },
  shrine: { floor: '#5a2a22', floor2: '#682f26', line: '#46201a', wall: '#1a0c0a', wall2: '#3a1410', obs: '#8a2a20', obs2: '#c8483a', dark: 0.34, glow: [255, 190, 120] },
};
function hash(x, y, k = 0) { let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function rgba(c, a) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
const ELEM_COL = { fire: '#ff8a3a', thunder: '#ffe066', frost: '#9fe8ff', guard: '#e8c890', moon: '#d8c8ff', wind: '#a8f0c8' };
const ENEMY_COL = { wari: '#b89aff', wisp: '#7ad0ff', boar: '#7a5a8a', kasa: '#c84a4a', lantern: '#8a8a90', samurai: '#3a3a4a', bomber: '#3a3a3a', summoner: '#6a4a8a' };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const light = document.createElement('canvas'); light.width = VW; light.height = VH;
  const lctx = light.getContext('2d');
  let floor = null, floorFor = null;
  const parts = [];
  let mikiriF = 0; // 見切りの字
  let rfT = 0, rfX = 0, rfY = 0, rfBig = false; // 部屋の最後の一体を倒したときの朱印
  let finT = 0, finX = 0, finY = 0; // ボスを倒したときの「討ち取った」と白い光
  let frame = 0;
  let th = TH.bamboo;

  function makeFloor(s) {
    const c = document.createElement('canvas'); c.width = VW; c.height = VH;
    const g = c.getContext('2d');
    const t = TH[s.room.theme];
    g.fillStyle = t.wall; g.fillRect(0, 0, VW, VH);
    // 床
    g.fillStyle = t.floor; g.fillRect(RX0, RY0, RX1 - RX0, RY1 - RY0);
    if (s.room.theme === 'bamboo') {
      for (let y = RY0; y < RY1; y += 12) for (let x = RX0 + ((y / 12) % 2) * 8; x < RX1; x += 16) { g.fillStyle = hash(x, y) > 0.5 ? t.floor2 : t.floor; g.fillRect(x + 1, y + 1, 14, 10); }
      for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(120,160,80,0.35)'; g.fillRect(RX0 + hash(i, 1) * (RX1 - RX0), RY0 + hash(i, 2) * (RY1 - RY0), 2, 1); }
    } else if (s.room.theme === 'grave') {
      for (let y = RY0; y < RY1; y += 16) for (let x = RX0; x < RX1; x += 16) { g.fillStyle = hash(x, y) > 0.6 ? t.floor2 : t.floor; g.fillRect(x, y, 16, 16); g.fillStyle = t.line; g.fillRect(x, y, 16, 1); g.fillRect(x, y, 1, 16); }
      for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(80,100,70,0.4)'; g.fillRect(RX0 + hash(i, 3) * (RX1 - RX0), RY0 + hash(i, 4) * (RY1 - RY0), 3, 2); }
    } else if (s.room.theme === 'moon') {
      for (let y = RY0; y < RY1; y += 20) for (let x = RX0 + ((y / 20) % 2) * 12; x < RX1; x += 24) { g.fillStyle = hash(x, y) > 0.5 ? t.floor2 : t.floor; g.fillRect(x + 1, y + 1, 22, 18); }
      for (let i = 0; i < 90; i++) { g.fillStyle = hash(i, 7) > 0.5 ? 'rgba(230,240,255,0.5)' : 'rgba(200,215,240,0.3)'; g.fillRect(RX0 + hash(i, 5) * (RX1 - RX0), RY0 + hash(i, 6) * (RY1 - RY0), 2, 1); }
    } else {
      for (let x = RX0; x < RX1; x += 24) { g.fillStyle = (x / 24) % 2 ? t.floor2 : t.floor; g.fillRect(x, RY0, 24, RY1 - RY0); g.fillStyle = t.line; g.fillRect(x, RY0, 1, RY1 - RY0); }
      for (let y = RY0; y < RY1; y += 3) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(RX0, y, RX1 - RX0, 1); }
    }
    // 壁の飾り
    g.fillStyle = t.wall2;
    g.fillRect(RX0 - 6, RY0 - 6, RX1 - RX0 + 12, 6); g.fillRect(RX0 - 6, RY1, RX1 - RX0 + 12, 6);
    g.fillRect(RX0 - 6, RY0, 6, RY1 - RY0); g.fillRect(RX1, RY0, 6, RY1 - RY0);
    if (s.room.theme === 'bamboo') {
      for (let x = 2; x < VW; x += 7) { const h = 20 + hash(x, 9) * 14; g.fillStyle = hash(x, 8) > 0.5 ? '#3f6a2a' : '#5a8a3a'; g.fillRect(x, 0, 3, h); g.fillStyle = '#2a4a1a'; for (let y = 6; y < h; y += 9) g.fillRect(x, y, 3, 1); }
      for (let y = RY0; y < VH; y += 7) for (const x of [4, 12, VW - 16, VW - 8]) { g.fillStyle = hash(x, y) > 0.5 ? '#3f6a2a' : '#4f7a32'; g.fillRect(x, y, 3, 7); }
    } else if (s.room.theme === 'grave') {
      for (let x = 6; x < VW; x += 26) { g.fillStyle = '#4a4c56'; g.fillRect(x, 10, 12, 18); g.fillStyle = '#5c5e6a'; g.fillRect(x, 10, 12, 3); }
    } else if (s.room.theme === 'moon') {
      const mg = g.createRadialGradient(400, 2, 4, 400, 2, 40); mg.addColorStop(0, 'rgba(240,245,255,0.95)'); mg.addColorStop(0.35, 'rgba(220,230,255,0.6)'); mg.addColorStop(1, 'rgba(180,200,255,0)');
      g.fillStyle = mg; g.fillRect(360, 0, 80, RY0 - 6);
      for (let x = 4; x < VW; x += 30) { if (x > 370 && x < 430) continue; const h = 14 + hash(x, 4) * 12; g.fillStyle = '#141a2c'; g.beginPath(); g.moveTo(x, RY0 - 6); g.lineTo(x + 7, RY0 - 6 - h); g.lineTo(x + 14, RY0 - 6); g.fill(); g.fillStyle = 'rgba(220,230,250,0.7)'; g.fillRect(x + 6, RY0 - 6 - h, 2, 2); }
    } else {
      for (let x = 10; x < VW; x += 40) { g.fillStyle = '#a02a20'; g.fillRect(x, 0, 8, RY0 - 6); g.fillStyle = '#c84030'; g.fillRect(x, 0, 2, RY0 - 6); }
      g.fillStyle = '#e8dcc0'; for (let x = 18; x < VW - 30; x += 40) g.fillRect(x + 4, 6, 24, 20);
      g.fillStyle = '#c8b890'; for (let x = 18; x < VW - 30; x += 40) { g.fillRect(x + 15, 6, 1, 20); g.fillRect(x + 4, 15, 24, 1); }
    }
    return c;
  }

  function resetRoom(s) { floor = makeFloor(s); floorFor = s.room; th = TH[s.room.theme]; parts.length = 0; }

  // ---------- 粒 ----------
  function P(o) { parts.push(Object.assign({ vx: 0, vy: 0, life: 24, t: 0, size: 2, color: '#fff', add: false, drag: 0.92 }, o)); }
  function burst(x, y, n, color, sp = 2, life = 22, size = 2, add = false) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (0.3 + Math.random()); P({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.6 + Math.random() * 0.6), color, size, add }); } }
  function onFxSpike(e) {
    if (e.t === 'spikeUp') { for (let i = 0; i < 6; i++) P({ x: e.x + (Math.random() - 0.5) * 28, y: e.y + (Math.random() - 0.5) * 28, vx: (Math.random() - 0.5) * 0.6, vy: -0.6 - Math.random() * 0.6, life: 16, color: 'rgba(200,190,180,0.7)', size: 1.5 }); }
    else if (e.t === 'spikeHit') { for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28; P({ x: e.x, y: e.y, vx: Math.cos(a) * 1.8, vy: Math.sin(a) * 1.8 - 0.8, life: 20, color: i % 2 ? '#e8e8f0' : '#ff7060', size: 2 }); } }
  }
  function onFx(s, e) {
    if (e.t === 'nuriBlock') { for (let i = 0; i < 5; i++) P({ x: e.x + (Math.random() - 0.5) * 16, y: e.y - 6 + (Math.random() - 0.5) * 12, vx: (Math.random() - 0.5) * 1.6, vy: -0.6 - Math.random(), life: 16, color: '#e8e4d8', size: 1 }); return; }
    if (e.t === 'nuriSlam') { P({ x: e.x, y: e.y + 6, life: 18, ring: true, size: 10, color: 'rgba(220,210,190,0.8)' }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; P({ x: e.x + Math.cos(a) * 10, y: e.y + 6 + Math.sin(a) * 6, vx: Math.cos(a) * 1.4, vy: Math.sin(a) * 0.8 - 0.3, life: 24, color: 'rgba(200,190,170,0.8)', size: 2 }); } return; }
    if (e.t === 'wheelRev') { P({ x: e.x + (Math.random() - 0.5) * 12, y: e.y + 7, vx: (Math.random() - 0.5) * 1.2, vy: -0.4, life: 14, color: 'rgba(200,180,150,0.7)', size: 2 }); return; }
    if (e.t === 'wheelTrail') { P({ x: e.x + (Math.random() - 0.5) * 6, y: e.y + (Math.random() - 0.5) * 6, vy: -0.5, life: 18, color: Math.random() < 0.5 ? '#ff9a40' : '#ffd070', size: 2, add: true }); return; }
    if (e.t === 'spikeUp' || e.t === 'spikeHit') { onFxSpike(e); return; }
    const p = s.p;
    switch (e.t) {
      case 'after': P({ x: e.x, y: e.y, life: 12, kind: 'ghost', face: p.face }); break;
      case 'hit': burst(e.x, e.y, 5, '#fff', 2.2, 12, 2); P({ x: e.x, y: e.y, ring: true, life: 8, size: 3, color: '#fff' }); break;
      case 'split': burst(e.x, e.y, 16, '#b89aff', 2.4, 24, 2, true); P({ x: e.x, y: e.y, life: 16, ring: true, size: 5, color: '#d8c8ff', add: true }); break;
      case 'jar': {
        if (e.fire) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; P({ x: e.x, y: e.y - 3, vx: Math.cos(a) * 2.6, vy: Math.sin(a) * 2.6, life: 24, color: i % 2 ? '#ffd060' : '#ff6a2a', size: 2, add: true }); }
        for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + Math.random() * 0.5; P({ x: e.x, y: e.y - 3, vx: Math.cos(a) * (1 + Math.random() * 1.4), vy: Math.sin(a) * (1 + Math.random()) - 1.4, g: 0.12, life: 26, color: i % 3 ? '#a8603a' : '#e0b088', size: 2 }); }
        burst(e.x, e.y - 3, 5, 'rgba(220,200,170,0.6)', 0.8, 16, -0.02, 2);
        break;
      }
      case 'die': burst(e.x, e.y, 14, ENEMY_COL[e.id] || '#fff', 2, 26, 2); burst(e.x, e.y, 6, '#ffe0a0', 1.4, 18, 2, true); P({ x: e.x, y: e.y, life: 12, ring: true, size: 4, color: '#fff2c8', add: true }); break;
      case 'eliteDie': burst(e.x, e.y, 40, '#ffd860', 3.2, 40, 2, true); burst(e.x, e.y, 16, '#ffffff', 2, 24, 2, true); P({ x: e.x, y: e.y, life: 26, ring: true, size: 8, color: '#ffe080', add: true }); P({ x: e.x, y: e.y, life: 36, ring: true, size: 4, color: '#fff6d0', add: true }); break;
      case 'kuji': burst(e.x, e.y - 8, e.res === '大吉' ? 26 : 12, e.res === '大吉' ? '#ffd040' : e.res === '凶' ? '#7a6a8a' : '#f0e0c0', e.res === '大吉' ? 2.6 : 1.6, 24, 2, e.res === '大吉'); if (e.res === '大吉') s.shake = Math.max(s.shake || 0, 6); break;
      case 'toroLit': burst(e.x, e.y - 10, 14, '#ffc060', 1.8, 24, 2, true); P({ x: e.x, y: e.y - 10, ring: true, life: 18, size: 6, color: '#ffd080', grow: 1.6 }); break;
      case 'toroBolt': P({ kind: 'line', x: e.x1, y: e.y1, x2: e.x2, y2: e.y2, life: 12, color: '#ffb050' }); P({ kind: 'line', x: e.x1, y: e.y1 + 1, x2: e.x2, y2: e.y2 + 1, life: 8, color: '#fff0c0' }); burst(e.x2, e.y2, 8, '#ffa040', 1.8, 16, 2, true); break;
      case 'tsuzura': burst(e.x, e.y, 18, '#c89a50', 2.4, 26, 2); burst(e.x, e.y, 8, '#fff0c0', 1.6, 20, 2, true); break;
      case 'roomFin': rfT = 1; rfX = e.x; rfY = e.y; rfBig = e.horde || e.trial; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; P({ x: e.x, y: e.y, vx: Math.cos(a) * 1.8, vy: Math.sin(a) * 1.8, life: 34, size: 2, color: i % 2 ? '#ffd0a0' : '#ffffff', add: true, drag: 0.92 }); } break;
      case 'bossdie': finT = 1; finX = e.x; finY = e.y; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; P({ x: e.x, y: e.y, vx: Math.cos(a) * 0.6, vy: Math.sin(a) * 0.6, life: 70, size: 2, color: '#ffe0a0', add: true, drag: 0.99 }); } for (let i = 0; i < 4; i++) burst(e.x, e.y, 20, i % 2 ? '#ffe0a0' : '#fff', 3.5, 50, 3, true); P({ x: e.x, y: e.y, ring: true, life: 40, size: 10, color: '#fff' }); break;
      case 'chain': burst(e.x, e.y, 14, '#ffd040', 2.4, 30, 2, true); P({ x: e.x, y: e.y, ring: true, life: 24, size: 6, color: '#ffe070' }); s.nums.push({ x: e.x, y: e.y - 16, v: `${e.n}連討 銭+${e.g}`, t: 0, c: '#ffd040' }); break;
      case 'hurt': burst(e.x, e.y, 10, '#ff6070', 2.2, 20); break;
      case 'spin': if (e.big) P({ x: e.x, y: e.y, ring: true, life: 16, size: 40, color: '#d8ffe8', grow: 1.4 }); P({ x: e.x, y: e.y, ring: true, life: 12, size: 26, color: e.el ? ELEM_COL[e.el] : '#ffd090', grow: 1.2 }); burst(e.x, e.y, 12, e.el ? ELEM_COL[e.el] : '#ffd090', 3, 14, 2, true); break;
      case 'bolt': for (let i = 0; i < 6; i++) P({ x: e.x + (Math.random() - 0.5) * 6, y: e.y - i * 8, life: 10, color: '#fff6a0', size: 2, add: true }); burst(e.x, e.y, 6, '#ffe066', 2, 12, 2, true); break;
      case 'chain': P({ kind: 'line', x: e.x1, y: e.y1, x2: e.x2, y2: e.y2, life: 10, color: '#ffe066' }); break;
      case 'zapRing': P({ x: e.x, y: e.y, ring: true, life: 10, size: 20, color: '#ffe066', grow: 2 }); break;
      case 'gustClear': P({ x: e.x, y: e.y, ring: true, life: 14, size: 10, color: '#a8f0c8', grow: 3.4 }); for (let i = 0; i < 10; i++) { const a = i * 0.628; P({ x: e.x + Math.cos(a) * 20, y: e.y + Math.sin(a) * 20, vx: Math.cos(a) * 2.6, vy: Math.sin(a) * 2.6, life: 14, color: '#e8fff0', size: 2 }); } break;
      case 'nova': P({ x: e.x, y: e.y, ring: true, life: 14, size: 18, color: '#9fe8ff', grow: 2 }); burst(e.x, e.y, 14, '#dff8ff', 2.4, 18, 2, true); break;
      case 'mikiri': {
        P({ x: e.x, y: e.y, ring: true, life: 18, size: 6, color: '#e8f6ff', grow: 2.6 }); P({ x: e.x, y: e.y, ring: true, life: 24, size: 10, color: '#8fd8ff', grow: 1.6 });
        for (let i = 0; i < 12; i++) { const a = i * 0.5236; P({ x: e.x + Math.cos(a) * 6, y: e.y + Math.sin(a) * 6, vx: Math.cos(a) * 2.2, vy: Math.sin(a) * 2.2, life: 16, color: i % 2 ? '#ffffff' : '#9fe0ff', size: 2 }); }
        mikiriF = 40; break;
      }
      case 'mikiriHit': for (let i = 0; i < 5; i++) P({ x: e.x + (Math.random() - 0.5) * 8, y: e.y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 2, life: 14, color: '#bfeaff', size: 2 }); break;
      case 'shield': P({ x: e.x, y: e.y, ring: true, life: 14, size: 10, color: '#e8c890', grow: 1.5 }); break;
      case 'windCut': for (let i = 0; i < 6; i++) { const a = e.ang + Math.PI / 2 + (i - 2.5) * 0.25; P({ x: e.x, y: e.y, vx: Math.cos(a) * 2.2, vy: Math.sin(a) * 2.2, life: 12, color: i % 2 ? '#e8fff0' : '#a8f0c8', size: 1.5, add: true }); } P({ x: e.x, y: e.y, ring: true, life: 8, size: 6, color: '#d8ffe8', grow: 1.6 }); break;
      case 'castPop': burst(e.x, e.y, 8, e.el ? ELEM_COL[e.el] : '#ffb060', 2, 16, 2, true); break;
      case 'moonHeal': { for (let i = 0; i < 5; i++) { const k = i / 5; P({ x: e.x + (e.x2 - e.x) * k, y: e.y + (e.y2 - e.y) * k, vx: 0, vy: -0.3, life: 18 + i * 3, color: '#b8ffc8', size: 1, add: true, drag: 1 }); } break; }
      case 'moonUp': P({ x: e.x, y: e.y, ring: true, life: 18, size: 6, color: '#d8c8ff', grow: 1.2 }); break;
      case 'blast': P({ x: e.x, y: e.y, ring: true, life: 16, size: (e.r || 30) * 0.5, color: e.el === 'frost' ? '#9fe8ff' : e.el === 'bomb' ? '#ffb070' : '#ff8a3a', grow: 1.6 }); burst(e.x, e.y, 16, e.el === 'frost' ? '#dff8ff' : '#ffb060', 3, 22, 3, true); break;
      case 'pop': burst(e.x, e.y, 4, '#ddd', 1.4, 10, 2); break;
      case 'revive': burst(e.x, e.y, 30, '#fff0c0', 3, 40, 2, true); break;
      case 'clear': for (let i = 0; i < 30; i++) P({ x: RX0 + Math.random() * (RX1 - RX0), y: RY1, vx: 0, vy: -0.5 - Math.random(), life: 80, color: rgba(th.glow, 0.8), size: 1, add: true, drag: 1 }); break;
      case 'neck': burst(e.x, e.y, 8, '#f0d0e0', 1.6, 18, 2); break;
      case 'dash': { const n = 10; for (let i = 0; i <= n; i++) { const k = i / n; P({ x: e.x1 + (e.x2 - e.x1) * k, y: e.y1 + (e.y2 - e.y1) * k, vx: (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.5) * 0.8, life: 14 + i, color: i % 2 ? '#d8fff0' : '#8ad8b8', size: 1, add: true }); } P({ kind: 'beam', x: e.x1, y: e.y1, x2: e.x2, y2: e.y2, w: 4, life: 10, color: '#e8fff4' }); break; }
      case 'warnHit': { const w = e.w; if (w.kind === 'circle') burst(w.x, w.y, 10, '#ffd0b0', 2.4, 16, 2); else if (w.kind === 'line') P({ kind: 'beam', x: w.x1, y: w.y1, x2: w.x2, y2: w.y2, w: w.w, life: 14, color: w.dmg ? '#e8d0ff' : 'rgba(0,0,0,0)' }); else if (w.kind === 'rect') P({ kind: 'rectFlash', x: w.x, y: w.y, w: w.w, h: w.h, life: 12 }); else if (w.kind === 'arc') P({ kind: 'arcFlash', x: w.x, y: w.y, r: w.r, ang: w.ang, half: w.half, life: 10 }); break; }
      case 'swing': break;
    }
  }
  function tick(s) {
    frame++;
    if (finT > 0 && ++finT > 150) finT = 0;
    if (rfT > 0 && ++rfT > 70) rfT = 0;
    if (mikiriF > 0) mikiriF--;
    for (const q of parts) { q.t++; q.x += q.vx; q.y += q.vy; q.vx *= q.drag; q.vy *= q.drag; }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t >= parts[i].life) parts.splice(i, 1);
    // 環境の粒
    if (frame % 8 === 0 && parts.length < 200 && s.room) {
      const x = RX0 + Math.random() * (RX1 - RX0), y = RY0 + Math.random() * (RY1 - RY0);
      if (s.room.theme === 'bamboo') P({ x, y: RY0, vx: 0.3, vy: 0.4, life: 300, color: 'rgba(150,190,90,0.6)', size: 2, drag: 1, leaf: true });
      else if (s.room.theme === 'grave') P({ x, y, vx: 0, vy: -0.1, life: 160, color: 'rgba(150,200,255,0.5)', size: 1, add: true, drag: 1 });
      else if (s.room.theme === 'moon') P({ x, y: RY0, vx: 0.15, vy: 0.35, life: 320, color: 'rgba(235,242,255,0.8)', size: 1, drag: 1 });
      else P({ x, y: RY1, vx: (Math.random() - 0.5) * 0.2, vy: -0.4, life: 220, color: 'rgba(255,170,90,0.7)', size: 1, add: true, drag: 1 });
    }
  }

  // ---------- 描画 ----------
  function draw(s, hud = true) {
    if (!s.room) return;
    if (floorFor !== s.room) resetRoom(s);
    let ox = 0, oy = 0;
    if (s.shake > 0) { ox = Math.round((Math.random() - 0.5) * s.shake * 0.6); oy = Math.round((Math.random() - 0.5) * s.shake * 0.6); }
    ctx.save(); ctx.translate(ox, oy);
    ctx.drawImage(floor, 0, 0);
    drawDoors(s);
    for (const z of s.zones) drawZone(z);
    for (const w of s.warns) drawWarn(w);
    for (const o of s.spikes || []) drawSpikes(o, s);
    // 影
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (const e of s.enemies) if (!e.dead && e.spawnT <= 0) { ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.8, e.r, e.r * 0.4, 0, 0, 6.28); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(s.p.x, s.p.y + 5, 6, 2.5, 0, 0, 6.28); ctx.fill();
    // 奥から順に
    const list = [];
    for (const o of s.room.obs) list.push({ y: o.y + o.h, f: () => drawObs(o, s) });
    for (const it of s.room.shop) list.push({ y: it.y + 6, f: () => drawShopItem(it, s) });
    for (const k of s.picks) list.push({ y: k.y, f: () => drawPick(k, s) });
    for (const o of s.props || []) if (!o.dead) list.push({ y: o.y, f: () => drawJar(o) });
    for (const e of s.enemies) list.push({ y: e.y, f: () => drawEnemy(e, s) });
    list.push({ y: s.p.y, f: () => drawPlayer(s) });
    list.sort((a, b) => a.y - b.y);
    for (const it of list) it.f();
    for (const q of s.shots) drawShot(q);
    for (const q of s.bullets) drawBullet(q);
    for (const q of parts) if (!q.add) drawPart(q, s);
    ctx.restore();
    drawLight(s);
    ctx.save(); ctx.translate(ox, oy); ctx.globalCompositeOperation = 'lighter';
    drawWisps(s);
    for (const q of parts) if (q.add) drawPart(q, s);
    ctx.restore();
    // 数字
    ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center';
    for (const n of s.nums) { ctx.globalAlpha = 1 - n.t / 40; ctx.fillStyle = '#000'; ctx.fillText(n.v, n.x + 1, n.y - n.t * 0.4 + 1); ctx.fillStyle = n.c; ctx.fillText(n.v, n.x, n.y - n.t * 0.4); }
    ctx.globalAlpha = 1;
    if (mikiriF > 0) {
      if (mikiriF > 34) { ctx.fillStyle = 'rgba(160,215,255,' + ((mikiriF - 34) / 6 * 0.16).toFixed(3) + ')'; ctx.fillRect(0, 0, 480, 270); }
      const a = Math.min(1, mikiriF / 12), up = (40 - mikiriF) * 0.35;
      ctx.globalAlpha = a; ctx.font = 'bold 11px serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#0a1830'; ctx.fillText('見切り', s.p.x + 1, s.p.y - 22 - up + 1); ctx.fillStyle = '#dff4ff'; ctx.fillText('見切り', s.p.x, s.p.y - 22 - up);
      ctx.globalAlpha = 1;
    }
    if (rfT > 0) {
      // 光の輪が2つ広がり、朱印「祓」がぽんと押される
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const [d, c] of [[0, '255,220,170'], [8, '255,255,255']]) { const k = (rfT - d) / 30; if (k > 0 && k < 1) { ctx.strokeStyle = `rgba(${c},${(1 - k) * 0.7})`; ctx.lineWidth = 3 * (1 - k) + 0.5; ctx.beginPath(); ctx.arc(rfX, rfY, 6 + k * (rfBig ? 90 : 60), 0, 6.28); ctx.stroke(); } }
      ctx.restore();
      if (rfT > 4) {
        const t = rfT - 4, sc = t < 6 ? 1.8 - t / 6 * 0.8 : 1, a = t > 44 ? Math.max(0, 1 - (t - 44) / 20) : Math.min(1, t / 3);
        const sx = Math.max(24, Math.min(456, rfX)), sy = Math.max(24, Math.min(246, rfY - 20));
        ctx.save(); ctx.globalAlpha = a; ctx.translate(sx, sy); ctx.rotate(-0.08); ctx.scale(sc, sc);
        const W = rfBig ? 22 : 18;
        ctx.fillStyle = 'rgba(40,0,0,0.35)'; ctx.fillRect(-W / 2 + 1.5, -W / 2 + 1.5, W, W);
        ctx.fillStyle = '#c8282a'; ctx.fillRect(-W / 2, -W / 2, W, W);
        ctx.strokeStyle = '#ffe8e0'; ctx.lineWidth = 1; ctx.strokeRect(-W / 2 + 2, -W / 2 + 2, W - 4, W - 4);
        ctx.fillStyle = '#fff4ee'; ctx.font = `bold ${rfBig ? 15 : 12}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('祓', 0, 1);
        ctx.textBaseline = 'alphabetic'; ctx.restore();
      }
    }
    if (finT > 0) {
      // 白い光（はじめの数フレーム）と、倒した所からの光の筋、「討ち取った」
      if (finT < 14) { ctx.fillStyle = `rgba(255,250,235,${(1 - finT / 14) * 0.7})`; ctx.fillRect(0, 0, 480, 270); }
      if (finT < 60) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(finX, finY); ctx.rotate(finT * 0.01);
        const al = (1 - finT / 60) * 0.35;
        for (let i = 0; i < 10; i++) { ctx.rotate(6.28 / 10); ctx.fillStyle = `rgba(255,220,150,${al})`; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(300, -10); ctx.lineTo(300, 10); ctx.closePath(); ctx.fill(); }
        ctx.restore();
      }
      if (finT > 10) {
        const k = Math.min(1, (finT - 10) / 12), out = finT > 120 ? (finT - 120) / 30 : 0;
        ctx.globalAlpha = Math.max(0, 1 - out);
        ctx.fillStyle = 'rgba(10,6,20,0.55)'; ctx.fillRect(0, 112, 480, 40 * k);
        ctx.font = `bold ${Math.round(26 + (1 - k) * 14)}px serif`; ctx.textAlign = 'center';
        ctx.fillStyle = '#000'; ctx.fillText('討ち取った', 242, 142);
        ctx.fillStyle = '#ffe0a0'; ctx.fillText('討ち取った', 240, 140);
        ctx.globalAlpha = 1;
      }
    }
    if (hud) drawHud(s);
  }

  function drawDoors(s) {
    const r = s.room;
    const doors = r.doors.length ? r.doors : (r.kind === 'boss' ? [] : r.kind === 'combat' && s.roomNo < 4 ? [{ x: 168 }, { x: 312 }] : [{ x: 240 }]);
    for (const d of doors) {
      const X = d.x, open = r.open && r.rewardTaken;
      // 鳥居
      if (d.horde) { const k = 0.3 + 0.25 * Math.sin(frame * 0.18); ctx.fillStyle = `rgba(255,130,60,${k})`; ctx.beginPath(); ctx.ellipse(X, RY0 - 16, 28, 25, 0, 0, 6.28); ctx.fill(); for (let i = 0; i < 4; i++) { const a = frame * 0.05 + i * 1.57; ctx.fillStyle = 'rgba(255,190,120,0.8)'; ctx.beginPath(); ctx.arc(X + Math.cos(a) * 22, RY0 - 16 + Math.sin(a) * 18, 2, 0, 6.28); ctx.fill(); } }
      if (d.trial) { const k = 0.35 + 0.25 * Math.sin(frame * 0.12); ctx.fillStyle = `rgba(200,120,255,${k})`; ctx.beginPath(); ctx.ellipse(X, RY0 - 16, 26, 24, 0, 0, 6.28); ctx.fill(); }
      ctx.fillStyle = d.trial ? '#3a1450' : '#7a1a14'; ctx.fillRect(X - 16, RY0 - 34, 32, 4);
      ctx.fillStyle = d.trial ? '#8a40c8' : '#c83a2a'; ctx.fillRect(X - 18, RY0 - 38, 36, 4); ctx.fillRect(X - 13, RY0 - 34, 3, 34); ctx.fillRect(X + 10, RY0 - 34, 3, 34);
      ctx.fillStyle = open ? `rgba(255,220,150,${0.35 + 0.2 * Math.sin(frame * 0.1)})` : 'rgba(0,0,0,0.6)';
      ctx.fillRect(X - 10, RY0 - 30, 20, 30);
      if (!open) { ctx.fillStyle = '#d8c8a0'; ctx.fillRect(X - 10, RY0 - 20, 20, 2); for (let i = 0; i < 3; i++) ctx.fillRect(X - 7 + i * 6, RY0 - 18, 2, 5); }
      // ごほうびの印
      if (d.reward || d.kind === 'shop' || d.kind === 'boss') drawRewardIcon(X, RY0 - 13, d, open);
      if (d.horde) { ctx.fillStyle = '#ffd8b0'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('百鬼', X, RY0 + 9); ctx.textAlign = 'left'; }
      if (d.trial) { ctx.fillStyle = '#f0d8ff'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('試し', X, RY0 + 9); ctx.textAlign = 'left'; }
      if (d.kind === 'home' || d.deep) {
        ctx.fillStyle = d.deep ? '#c8dcff' : '#ffe8b0'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(d.deep ? '奥の院へ' : '帰る（踏破）', X, RY0 + 9); ctx.textAlign = 'left';
        if (d.kind === 'home') { ctx.globalAlpha = open ? 1 : 0.55; ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.arc(X, RY0 - 13, 7, 0, 6.28); ctx.fill(); ctx.fillStyle = '#ffd070'; ctx.fillRect(X - 3, RY0 - 15, 6, 5); ctx.fillStyle = '#7a3a1a'; ctx.fillRect(X - 3, RY0 - 17, 6, 2); ctx.fillRect(X - 3, RY0 - 10, 6, 1); ctx.globalAlpha = 1; }
      }
    }
  }
  function drawRewardIcon(X, Y, d, open) {
    ctx.globalAlpha = open ? 1 : 0.55;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.arc(X, Y, 7, 0, 6.28); ctx.fill();
    const k = d.kind === 'shop' ? 'shop' : d.kind === 'boss' ? 'boss' : d.reward;
    if (k === 'boon') { ctx.fillStyle = SPIRITS[d.spirit].color; ctx.beginPath(); ctx.arc(X, Y, 5, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(X - 1, Y - 3, 2, 2); }
    else if (k === 'gold') { ctx.fillStyle = '#e8c050'; ctx.beginPath(); ctx.arc(X, Y, 5, 0, 6.28); ctx.fill(); ctx.fillStyle = '#7a5a10'; ctx.fillRect(X - 1, Y - 1, 2, 2); }
    else if (k === 'heal') { ctx.fillStyle = '#f0e0e8'; ctx.beginPath(); ctx.arc(X - 2, Y, 2.5, 0, 6.28); ctx.arc(X + 2, Y, 2.5, 0, 6.28); ctx.fill(); ctx.fillStyle = '#7ac070'; ctx.fillRect(X - 5, Y - 1, 10, 1); }
    else if (k === 'hpUp') { ctx.fillStyle = '#f0e8d0'; ctx.fillRect(X - 3, Y - 5, 6, 10); ctx.fillStyle = '#c8302a'; ctx.fillRect(X - 1, Y - 3, 2, 6); ctx.fillRect(X - 2, Y - 1, 4, 1); }
    else if (k === 'stone') { ctx.fillStyle = '#c070ff'; ctx.beginPath(); ctx.moveTo(X, Y - 5); ctx.lineTo(X + 4, Y); ctx.lineTo(X, Y + 5); ctx.lineTo(X - 4, Y); ctx.fill(); }
    else if (k === 'tsuzura') { ctx.fillStyle = '#a8783a'; ctx.fillRect(X - 5, Y - 3, 10, 7); ctx.fillStyle = '#c89a50'; ctx.fillRect(X - 5, Y - 5, 10, 3); ctx.fillStyle = '#6a4a20'; for (let i = -3; i <= 3; i += 3) ctx.fillRect(X + i, Y - 3, 1, 7); ctx.fillRect(X - 5, Y, 10, 1); ctx.fillStyle = '#d83a2a'; ctx.fillRect(X - 1, Y - 5, 2, 9); }
    else if (k === 'bells') { ctx.fillStyle = '#ffd860'; ctx.beginPath(); ctx.arc(X, Y, 4, Math.PI, 0); ctx.fill(); ctx.fillRect(X - 4, Y, 8, 2); }
    else if (k === 'shop') { ctx.fillStyle = '#e8c050'; ctx.fillRect(X - 4, Y - 4, 8, 8); ctx.fillStyle = '#7a5a10'; ctx.fillRect(X - 1, Y - 1, 2, 2); }
    else if (k === 'boss') { ctx.fillStyle = '#ff5050'; ctx.beginPath(); ctx.arc(X, Y, 4, 0, 6.28); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(X - 2, Y - 1, 1, 2); ctx.fillRect(X + 1, Y - 1, 1, 2); }
    ctx.globalAlpha = 1;
  }

  function drawObs(o, s) {
    const t = s.room.theme;
    if (t === 'bamboo') {
      ctx.fillStyle = '#2a3a1e'; ctx.fillRect(o.x, o.y, o.w, o.h);
      for (let x = o.x + 1; x < o.x + o.w - 2; x += 5) for (let y = o.y; y < o.y + o.h; y += 6) {
        const h = hash(x, y, 3);
        ctx.fillStyle = h > 0.5 ? '#5a8a3a' : '#4a7a30'; ctx.beginPath(); ctx.arc(x + 2.5, y + 3, 2.5, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#8aba5a'; ctx.fillRect(x + 1, y + 1, 1, 1);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(o.x, o.y + o.h - 2, o.w, 2);
    } else if (t === 'grave') {
      ctx.fillStyle = '#4a4c56'; ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#6a6c78'; ctx.fillRect(o.x, o.y, o.w, Math.min(6, o.h));
      ctx.fillStyle = '#7e808c'; ctx.fillRect(o.x, o.y, o.w, 1);
      ctx.fillStyle = 'rgba(90,120,80,0.5)'; for (let i = 0; i < o.w * o.h / 60; i++) ctx.fillRect(o.x + hash(i, o.x) * o.w, o.y + hash(i, o.y) * o.h, 2, 2);
    } else if (t === 'moon') {
      ctx.fillStyle = '#3a4260'; ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#4a5476'; for (let i = 0; i < o.w * o.h / 50; i++) ctx.fillRect(o.x + hash(i, o.x) * (o.w - 3), o.y + 5 + hash(i, o.y) * (o.h - 7), 3, 2);
      ctx.fillStyle = '#dce4f4'; ctx.fillRect(o.x, o.y, o.w, Math.min(4, o.h)); ctx.fillStyle = '#ffffff'; ctx.fillRect(o.x + 1, o.y, o.w - 2, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(o.x, o.y + o.h - 2, o.w, 2);
    } else {
      ctx.fillStyle = '#5a1a14'; ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#a82a20'; ctx.fillRect(o.x, o.y, o.w, Math.min(5, o.h));
      ctx.fillStyle = '#e0b040'; ctx.fillRect(o.x, o.y + Math.min(5, o.h), o.w, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(o.x, o.y + o.h - 2, o.w, 2);
    }
  }

  function drawShopItem(it, s) {
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(it.x - 10, it.y + 2, 20, 6);
    ctx.fillStyle = '#7a5032'; ctx.fillRect(it.x - 10, it.y + 2, 20, 2);
    if (it.item === 'kuji' && it.last && s.f - it.lastF < 150) { // 引いた札が浮かぶ
      const t = s.f - it.lastF, a = t < 110 ? 1 : 1 - (t - 110) / 40, yy = it.y - 26 - Math.min(14, t * 0.5);
      ctx.globalAlpha = a; ctx.fillStyle = '#fbf6ea'; ctx.fillRect(it.x - 8, yy - 13, 16, 30); ctx.fillStyle = '#c83a2a'; ctx.fillRect(it.x - 8, yy - 13, 16, 3);
      ctx.fillStyle = it.last === '大吉' ? '#d83020' : it.last === '凶' ? '#3a3a5a' : '#2a2220'; ctx.font = 'bold 9px serif'; ctx.textAlign = 'center';
      [...it.last].forEach((ch, i, arr) => ctx.fillText(ch, it.x, yy - 1 + i * 11 - (arr.length - 1) * 2));
      ctx.globalAlpha = 1;
    }
    if (it.sold) return;
    if (it.item === 'kuji') { // おみくじの箱（六角の木箱と赤い帯、上に棒）
      const bob = Math.sin(frame * 0.08 + it.x) * 1.5, X = it.x, Y = Math.round(it.y - 7 + bob);
      ctx.fillStyle = '#d8c8a8'; ctx.fillRect(X - 1, Y - 12, 2, 6);
      ctx.fillStyle = '#8a5a2e'; ctx.fillRect(X - 6, Y - 7, 12, 14); ctx.fillStyle = '#a8703a'; ctx.fillRect(X - 6, Y - 7, 4, 14);
      ctx.fillStyle = '#c83a2a'; ctx.fillRect(X - 6, Y - 2, 12, 3); ctx.fillStyle = '#fff0d0'; ctx.font = 'bold 6px serif'; ctx.textAlign = 'center'; ctx.fillText('籤', X, Y + 6);
      ctx.font = '7px sans-serif'; ctx.fillStyle = s.gold >= it.price ? '#ffe08a' : '#a08a70'; ctx.fillText(it.price + '銭', it.x, it.y + 17);
      return;
    }
    const bob = Math.sin(frame * 0.08 + it.x) * 1.5;
    drawRewardIcon(it.x, it.y - 6 + bob, it.item === 'hpUp' ? { reward: 'hpUp' } : it.item === 'boon' ? { reward: 'boon', spirit: it.spirit } : { reward: it.item }, true);
    ctx.font = '7px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = s.gold >= it.price ? '#ffe08a' : '#a08a70'; ctx.fillText(it.price + '銭', it.x, it.y + 17);
  }

  function drawPick(k, s) {
    const bob = Math.sin((frame + k.x) * 0.1) * 1.5;
    if (k.kind === 'coin') { ctx.fillStyle = '#e8c050'; ctx.fillRect(Math.round(k.x) - 2, Math.round(k.y) - 2, 4, 4); ctx.fillStyle = '#fff0a0'; ctx.fillRect(Math.round(k.x) - 1, Math.round(k.y) - 2, 1, 1); return; }
    ctx.fillStyle = 'rgba(255,230,170,0.15)'; ctx.beginPath(); ctx.arc(k.x, k.y, 12 + Math.sin(frame * 0.1) * 2, 0, 6.28); ctx.fill();
    drawRewardIcon(k.x, k.y - 4 + bob, { reward: k.kind, spirit: k.spirit }, true);
  }

  // ---------- 狐の巫女 ----------
  // 加護をくれた精霊が小さな光になって主人公のまわりを回る（加護が多い精霊ほど大きく明るい）
  const wispTrail = {};
  function drawWisps(s) {
    if (!s.boonLog || !s.boonLog.length || s.over) return;
    const cnt = {};
    for (const b of s.boonLog) if (SPIRITS[b.spirit]) cnt[b.spirit] = (cnt[b.spirit] || 0) + 1;
    const ids = Object.keys(cnt), n = ids.length, p = s.p;
    ids.forEach((id, i) => {
      const a = frame * 0.035 + i / n * Math.PI * 2, rr = 15 + Math.sin(frame * 0.05 + i) * 2;
      const x = p.x + Math.cos(a) * rr, y = p.y - 4 + Math.sin(a) * rr * 0.55 + Math.sin(frame * 0.09 + i * 2) * 1.5;
      const tr = wispTrail[id] || (wispTrail[id] = []); tr.push([x, y]); if (tr.length > 7) tr.shift();
      const col = SPIRITS[id].color, k = Math.min(1, 0.6 + cnt[id] * 0.12), sz = 2.2 + Math.min(2.4, cnt[id] * 0.45);
      ctx.fillStyle = col;
      tr.forEach(([tx, ty], j) => { ctx.globalAlpha = (j + 1) / tr.length * 0.55 * k; ctx.beginPath(); ctx.arc(tx, ty, sz * (0.4 + j / tr.length * 0.5), 0, 6.28); ctx.fill(); });
      const g = ctx.createRadialGradient(x, y, 0, x, y, sz * 4); g.addColorStop(0, col); g.addColorStop(0.4, col + '88'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.9 * k; ctx.fillStyle = g; ctx.fillRect(x - sz * 4, y - sz * 4, sz * 8, sz * 8);
      ctx.globalAlpha = k; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, sz * 0.8, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, sz * 0.4, 0, 6.28); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  function drawPlayer(s) {
    const p = s.p;
    if (p.mikiri > 0) { // 見切りのあいだ: 足もとに青白い光の輪と、のぼる光
      const k = Math.min(1, p.mikiri / 40), X0 = Math.round(p.x), Y0 = Math.round(p.y);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(150,220,255,' + (0.55 * k).toFixed(3) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(X0, Y0 + 5, 11 + Math.sin(frame * 0.3), 4, 0, 0, 6.283); ctx.stroke();
      ctx.fillStyle = 'rgba(190,235,255,' + (0.7 * k).toFixed(3) + ')'; for (let i = 0; i < 3; i++) { const ph = (frame * 0.9 + i * 13) % 22; ctx.fillRect(X0 - 8 + i * 7, Y0 + 3 - ph, 1, 3); }
      ctx.restore();
    }
    if (p.inv > 0 && p.dashT === 0 && Math.floor(p.inv / 3) % 2 === 0 && p.hurtT === 0 && p.inv < 50) { /* 点滅 */ if (frame % 2) return; }
    const X = Math.round(p.x), Y = Math.round(p.y), f = p.face;
    const right = Math.cos(f) >= 0;
    const bob = p.moving ? Math.round(Math.sin(frame * 0.4)) : 0;
    // 尾
    const ta = f + Math.PI + Math.sin(frame * 0.15) * 0.4;
    ctx.fillStyle = '#e8822a'; ctx.beginPath(); ctx.ellipse(X + Math.cos(ta) * 7, Y + 1 + Math.sin(ta) * 4, 5, 3, ta, 0, 6.28); ctx.fill();
    ctx.fillStyle = '#fff4e0'; ctx.beginPath(); ctx.arc(X + Math.cos(ta) * 10, Y + 1 + Math.sin(ta) * 5.5, 2, 0, 6.28); ctx.fill();
    // 体（巫女装束）
    ctx.fillStyle = '#c8302a'; ctx.fillRect(X - 4, Y - 1 + bob, 8, 6);
    ctx.fillStyle = '#f4efe6'; ctx.fillRect(X - 4, Y - 4 + bob, 8, 4);
    // 頭
    ctx.fillStyle = '#f0a050'; ctx.beginPath(); ctx.arc(X, Y - 7 + bob, 4.5, 0, 6.28); ctx.fill();
    // 耳
    ctx.beginPath(); ctx.moveTo(X - 4, Y - 9 + bob); ctx.lineTo(X - 3, Y - 15 + bob); ctx.lineTo(X - 0.5, Y - 10 + bob); ctx.fill();
    ctx.beginPath(); ctx.moveTo(X + 4, Y - 9 + bob); ctx.lineTo(X + 3, Y - 15 + bob); ctx.lineTo(X + 0.5, Y - 10 + bob); ctx.fill();
    ctx.fillStyle = '#5a2a10'; ctx.fillRect(X - 3, Y - 13 + bob, 1, 2); ctx.fillRect(X + 2, Y - 13 + bob, 1, 2);
    // 顔（向いている側に目）
    const fy = Math.sin(f) > 0.3;
    if (fy || Math.abs(Math.cos(f)) > 0.3) {
      ctx.fillStyle = '#fff4e0'; ctx.fillRect(X - 2 + (right ? 1 : -1), Y - 6 + bob, 4, 2);
      ctx.fillStyle = '#2a1a10'; ctx.fillRect(X - 2 + (right ? 2 : -1), Y - 8 + bob, 1, 2); ctx.fillRect(X + 1 + (right ? 1 : -1), Y - 8 + bob, 1, 2);
    }
    // 鈴の杖
    const sx = X + Math.cos(f) * 7, sy = Y - 2 + Math.sin(f) * 5 + bob;
    ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y + bob); ctx.lineTo(sx, sy); ctx.stroke();
    ctx.fillStyle = '#ffd860'; ctx.beginPath(); ctx.arc(sx, sy, 2, 0, 6.28); ctx.fill();
    if (p.shield) { ctx.strokeStyle = `rgba(232,200,144,${0.5 + 0.3 * Math.sin(frame * 0.2)})`; ctx.beginPath(); ctx.arc(X, Y - 3, 11, 0, 6.28); ctx.stroke(); }
    // 斬撃
    if (p.atkT > 0) {
      const el = p.atkLen - p.atkT, k = el / p.atkLen;
      const R = p.combo === 3 ? 34 : 28, half = p.combo === 3 ? 1.25 : 1.05;
      const b = s.boons.atk, col = b ? ELEM_COL[SPIRITS[b.spirit].elem] : '#ffd090';
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k * 1.1);
      ctx.strokeStyle = col; ctx.lineWidth = p.combo === 3 ? 4 : 3;
      const dir = p.combo === 2 ? -1 : 1;
      const a0 = p.atkAng - half * dir, a1 = p.atkAng - half * dir + 2 * half * dir * Math.min(1, el / 6);
      ctx.beginPath(); ctx.arc(X, Y - 3, R * 0.8, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    }
    if (p.spT > 0) {
      const k = (16 - p.spT) / 16;
      const b = s.boons.sp, col = b ? ELEM_COL[SPIRITS[b.spirit].elem] : '#ffd090';
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(X, Y - 2, 12 + k * 26, 0, 6.28); ctx.stroke(); ctx.restore();
    }
  }

  // ---------- 敵 ----------
  // 針の床: 鉄の板に穴。きらめき → 針が立つ（立つ瞬間は少し高く）
  function drawSpikes(o, s) {
    const H = 15, x0 = Math.round(o.x - H), y0 = Math.round(o.y - H), ph = (s.room.t + o.ph) % 200;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x0 - 1, y0 - 1, H * 2 + 2, H * 2 + 2);
    ctx.fillStyle = '#4a4650'; ctx.fillRect(x0, y0, H * 2, H * 2);
    ctx.fillStyle = '#5a5662'; ctx.fillRect(x0, y0, H * 2, 1); ctx.fillRect(x0, y0, 1, H * 2);
    const warn = ph >= 110 && ph < 150, up = ph >= 150, k = up ? Math.min(1, (ph - 150) / 4) : 0, rise = up && ph < 158 ? 1 : 0;
    if (warn) { ctx.fillStyle = `rgba(255,120,90,${0.12 + 0.12 * Math.sin(ph * 0.5)})`; ctx.fillRect(x0, y0, H * 2, H * 2); }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const hx = x0 + 4 + c * 7.3, hy = y0 + 5 + r * 7.3;
      ctx.fillStyle = '#26232a'; ctx.fillRect(Math.round(hx) - 1, Math.round(hy), 3, 2);
      if (warn && ((r * 4 + c + (ph >> 2)) % 5 === 0)) { ctx.fillStyle = '#fff4e0'; ctx.fillRect(Math.round(hx), Math.round(hy) - 1, 1, 1); }
      if (up) { const h = Math.round((6 + rise * 2) * k); ctx.fillStyle = '#c8ccd8'; ctx.beginPath(); ctx.moveTo(hx - 1.5, hy + 1); ctx.lineTo(hx + 0.5, hy + 1 - h); ctx.lineTo(hx + 2.5, hy + 1); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(hx), Math.round(hy + 1 - h), 1, 1); }
    }
  }
  function drawJar(o) {
    if (o.toro) { // 石灯籠: 火が入ると窓がともり、まわりがほのかに明るい
      const x = Math.round(o.x), y = Math.round(o.y), fl = Math.sin(frame * 0.25 + o.x) * 0.5 + 0.5;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y + 6, 9, 3, 0, 0, 6.28); ctx.fill();
      if (o.lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y - 8, 2, x, y - 8, 34); g.addColorStop(0, 'rgba(255,190,90,' + (0.28 + fl * 0.08).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 8, 34, 0, 6.28); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = '#6a6a72'; ctx.fillRect(x - 6, y + 2, 12, 4); ctx.fillRect(x - 2, y - 4, 4, 7); // 台と竿
      ctx.fillStyle = '#8a8a94'; ctx.fillRect(x - 5, y - 6, 10, 2); // 中台
      ctx.fillStyle = '#7a7a84'; ctx.fillRect(x - 4, y - 13, 8, 7); // 火袋
      ctx.fillStyle = o.lit ? (fl > 0.5 ? '#ffd070' : '#ffb050') : '#2a2a32'; ctx.fillRect(x - 2, y - 11, 4, 4); // 窓
      ctx.fillStyle = '#9a9aa4'; ctx.beginPath(); ctx.moveTo(x - 8, y - 13); ctx.lineTo(x, y - 18); ctx.lineTo(x + 8, y - 13); ctx.closePath(); ctx.fill(); // 笠
      ctx.fillStyle = '#9a9aa4'; ctx.fillRect(x - 1, y - 20, 2, 2); // 宝珠
      return;
    }
    if (o.fire) { // 火の壺: 朱塗りに白い「火」、口から小さな火がちらつく
      const x = Math.round(o.x), y = Math.round(o.y), fl = Math.sin(frame * 0.3 + o.x) * 0.5 + 0.5;
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(x, y + 5, 7, 2.5, 0, 0, 6.28); ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,120,40,' + (0.12 + fl * 0.1) + ')'; ctx.beginPath(); ctx.arc(x, y - 2, 12, 0, 6.28); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#7a1a10'; ctx.beginPath(); ctx.ellipse(x, y, 6.5, 6, 0, 0, 6.28); ctx.fill();
      ctx.fillStyle = '#c8301c'; ctx.beginPath(); ctx.ellipse(x - 0.5, y - 0.5, 5.5, 5, 0, 0, 6.28); ctx.fill();
      ctx.fillStyle = '#7a1a10'; ctx.fillRect(x - 3, y - 8, 6, 3); ctx.fillStyle = '#c8301c'; ctx.fillRect(x - 4, y - 9, 8, 2);
      ctx.fillStyle = '#fff2d8'; ctx.fillRect(x - 1, y - 4, 1, 5); ctx.fillRect(x - 3, y - 2, 1, 2); ctx.fillRect(x + 1, y - 2, 1, 2); ctx.fillRect(x - 3, y + 1, 6, 1); // 火の字
      ctx.fillStyle = fl > 0.5 ? '#ffd060' : '#ff8030'; ctx.fillRect(x - 1, y - 11 - Math.round(fl * 2), 2, 2 + Math.round(fl * 2));
      return;
    }
    const x = Math.round(o.x), y = Math.round(o.y), C = [['#8a4a2a', '#b86a3a', '#e0a070'], ['#3a4a6a', '#5a6a9a', '#a0b0d8'], ['#5a5a3a', '#7a7a4a', '#c0c088']][o.v];
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(x, y + 5, 7, 2.5, 0, 0, 6.28); ctx.fill();
    ctx.fillStyle = C[0]; ctx.beginPath(); ctx.ellipse(x, y, 6.5, 6, 0, 0, 6.28); ctx.fill();
    ctx.fillStyle = C[1]; ctx.beginPath(); ctx.ellipse(x - 0.5, y - 0.5, 5.5, 5, 0, 0, 6.28); ctx.fill();
    ctx.fillStyle = C[0]; ctx.fillRect(x - 3, y - 8, 6, 3); ctx.fillStyle = C[1]; ctx.fillRect(x - 4, y - 9, 8, 2); // 口
    ctx.fillStyle = C[2]; ctx.fillRect(x - 3, y - 3, 2, 3); // 照り
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 5, y + 1, 10, 1); // 帯
  }
  function drawEnemy(e, s) {
    const X = Math.round(e.x), Y = Math.round(e.y);
    if (e.spawnT > 0) {
      const k = 1 - e.spawnT / 50;
      ctx.strokeStyle = `rgba(200,120,255,${0.3 + 0.5 * k})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(X, Y, e.r + 6 - k * 6, 0, 6.28); ctx.stroke();
      ctx.fillStyle = `rgba(120,60,200,${0.2 * k})`; ctx.beginPath(); ctx.arc(X, Y, e.r, 0, 6.28); ctx.fill();
      return;
    }
    if (e.dead && !e.isBoss) return;
    const white = e.flash > 0 && e.flash % 3 < 2;
    const C = c => (white ? '#fff' : c);
    if (e.elite) { // 金色の気
      const pul = 0.5 + 0.5 * Math.sin(frame * 0.15 + e.uid);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createRadialGradient(X, Y, 2, X, Y, e.r + 12); gr.addColorStop(0, `rgba(255,210,90,${0.35 + 0.2 * pul})`); gr.addColorStop(1, 'rgba(255,190,60,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(X, Y, e.r + 12, 0, 6.28); ctx.fill();
      ctx.restore();
      if (frame % 5 === 0) P({ x: X + (Math.random() - 0.5) * e.r * 2, y: Y + e.r * 0.5, vx: 0, vy: -0.6 - Math.random() * 0.5, life: 30, color: '#ffd860', size: 1, add: true, drag: 1 });
    }
    if (e.isBoss && e.phase === 3 && !e.dead) { const k = 0.25 + 0.15 * Math.sin(frame * 0.25); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(X, Y, 2, X, Y, e.r * 2.2); g.addColorStop(0, `rgba(255,60,30,${k})`); g.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, Y, e.r * 2.2, 0, 6.28); ctx.fill(); ctx.restore(); if (frame % 3 === 0) P({ x: X + (Math.random() - 0.5) * e.r * 2, y: Y + e.r * 0.3, vx: 0, vy: -1 - Math.random(), life: 24, color: '#ff5030', size: 1.5, add: true, drag: 1 }); }
    ctx.save();
    if (e.alpha !== undefined) ctx.globalAlpha = Math.max(0, e.alpha);
    if (e.isBoss && e.dead) { ctx.globalAlpha = Math.max(0, 1 - (s.room.deadT || 0) / 80); }
    const face = Math.atan2(s.p.y - e.y, s.p.x - e.x), right = Math.cos(face) >= 0;
    switch (e.id) {
      case 'wisp': {
        const r = 5 + Math.sin(frame * 0.2 + e.uid) * 0.7;
        ctx.fillStyle = C('rgba(90,170,255,0.5)'); ctx.beginPath(); ctx.moveTo(X - 4, Y); ctx.quadraticCurveTo(X - Math.cos(face) * 12, Y - 8 - Math.sin(frame * 0.3) * 2, X + 4, Y); ctx.fill();
        ctx.fillStyle = C('#9ad8ff'); ctx.beginPath(); ctx.arc(X, Y, r, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(X - 2, Y - 2, 2, 2);
        break;
      }
      case 'wari': { // 分かれ火: ふたつの火がくっついた大きな火
        const w = Math.sin(frame * 0.15 + e.uid) * 1.2;
        ctx.fillStyle = C('rgba(150,110,255,0.45)'); ctx.beginPath(); ctx.moveTo(X - 7, Y + 2); ctx.quadraticCurveTo(X, Y - 20 - w * 2, X + 7, Y + 2); ctx.fill();
        ctx.fillStyle = C('#b89aff'); ctx.beginPath(); ctx.arc(X - 3 - w * 0.5, Y, 5.5, 0, 6.28); ctx.arc(X + 3 + w * 0.5, Y, 5.5, 0, 6.28); ctx.fill();
        ctx.fillStyle = C('#e8dcff'); ctx.fillRect(X - 5, Y - 2, 2, 2); ctx.fillRect(X + 3, Y - 2, 2, 2);
        ctx.strokeStyle = 'rgba(80,40,160,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y - 5); ctx.lineTo(X, Y + 5); ctx.stroke();
        break;
      }
      case 'boar': {
        const aim = e.state === 'aim';
        if (aim) { ctx.strokeStyle = `rgba(255,80,80,${0.3 + 0.3 * Math.sin(frame * 0.5)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(e.ang) * 120, Y + Math.sin(e.ang) * 120); ctx.stroke(); }
        ctx.fillStyle = C('#5a3a6a'); ctx.beginPath(); ctx.ellipse(X, Y, 9, 7, 0, 0, 6.28); ctx.fill();
        ctx.fillStyle = C('#7a5a8a'); ctx.beginPath(); ctx.ellipse(X + (right ? 6 : -6), Y - 1, 5, 4, 0, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#f0e8d8'; ctx.fillRect(X + (right ? 9 : -11), Y + 1, 2, 3);
        ctx.fillStyle = aim ? '#ff4040' : '#ffd060'; ctx.fillRect(X + (right ? 7 : -8), Y - 3, 1, 1);
        break;
      }
      case 'kasa': {
        const hop = Math.abs(Math.sin(frame * 0.15 + e.uid)) * 3;
        ctx.fillStyle = C('#3a2a20'); ctx.fillRect(X - 1, Y - hop, 2, 7);
        ctx.fillStyle = C(e.state === 'aim' ? '#ff6a5a' : '#c84a4a'); ctx.beginPath(); ctx.moveTo(X - 9, Y - 3 - hop); ctx.lineTo(X, Y - 12 - hop); ctx.lineTo(X + 9, Y - 3 - hop); ctx.fill();
        ctx.fillStyle = C('#e8d8c0'); ctx.fillRect(X - 9, Y - 4 - hop, 18, 1);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X, Y - 7 - hop, 2.2, 0, 6.28); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(X - 1 + (right ? 1 : 0), Y - 8 - hop, 1, 2);
        break;
      }
      case 'lantern': {
        ctx.fillStyle = C('#6a6a72'); ctx.fillRect(X - 6, Y + 2, 12, 5); ctx.fillRect(X - 2, Y - 4, 4, 7);
        ctx.fillStyle = C('#8a8a92'); ctx.fillRect(X - 7, Y - 12, 14, 8); ctx.beginPath(); ctx.moveTo(X - 9, Y - 12); ctx.lineTo(X, Y - 18); ctx.lineTo(X + 9, Y - 12); ctx.fill();
        const glow = e.state === 'aim' ? '#ffe0a0' : '#ff9a40';
        ctx.fillStyle = glow; ctx.fillRect(X - 3, Y - 10, 6, 4);
        break;
      }
      case 'samurai': {
        ctx.fillStyle = C('#2a2a36'); ctx.beginPath(); ctx.arc(X, Y - 2, 7, 0, 6.28); ctx.fill();
        ctx.fillStyle = C('#4a4a5a'); ctx.fillRect(X - 6, Y - 10, 12, 4);
        ctx.fillStyle = '#ff5050'; ctx.fillRect(X - 3 + (right ? 2 : -1), Y - 5, 2, 1);
        const sa = e.state === 'wind' ? (e.ang - 1.4) : face + 0.6;
        ctx.strokeStyle = '#d8dce8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X, Y - 2); ctx.lineTo(X + Math.cos(sa) * 14, Y - 2 + Math.sin(sa) * 14); ctx.stroke();
        break;
      }
      case 'bomber': {
        const fuse = e.state === 'fuse';
        const sc = fuse ? 1 + 0.15 * Math.sin(frame * 0.8) : 1;
        ctx.fillStyle = C(fuse && frame % 6 < 3 ? '#ff6040' : '#3a3a42'); ctx.beginPath(); ctx.arc(X, Y, 6 * sc, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#6a6a72'; ctx.fillRect(X - 2, Y - 4, 2, 2);
        ctx.fillStyle = '#ffcc40'; ctx.fillRect(X + 2, Y - 9 + (frame % 4 < 2 ? 0 : 1), 2, 2);
        ctx.strokeStyle = '#8a6a4a'; ctx.beginPath(); ctx.moveTo(X + 1, Y - 6); ctx.lineTo(X + 3, Y - 8); ctx.stroke();
        break;
      }
      case 'kama': {
        const aim = e.state === 'aim', rest = e.state === 'rest';
        const bob = aim ? 0 : Math.sin(frame * 0.4 + e.uid) * 1.2;
        ctx.fillStyle = C(aim ? '#a8d8c0' : '#6a9a88'); ctx.beginPath(); ctx.ellipse(X, Y + bob, 7, 4.5, 0, 0, 6.28); ctx.fill();
        ctx.fillStyle = C('#8ab8a8'); ctx.beginPath(); ctx.arc(X + (right ? 6 : -6), Y - 2 + bob, 3.5, 0, 6.28); ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = C('#5a8a78'); ctx.beginPath(); ctx.moveTo(X + (right ? -6 : 6), Y + bob); ctx.quadraticCurveTo(X + (right ? -14 : 14), Y - 6 + bob, X + (right ? -10 : 10), Y - 10 + bob); ctx.stroke();
        ctx.fillStyle = aim ? '#ff5050' : '#fff'; ctx.fillRect(X + (right ? 7 : -8), Y - 3 + bob, 1, 1);
        const sa = (aim ? e.ang : face) + (right ? -0.9 : 0.9);
        ctx.strokeStyle = aim ? '#ffffff' : '#c8d0d8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X + Math.cos(sa) * 6, Y + Math.sin(sa) * 6 + bob, 5, sa - 1.2, sa + 1.2); ctx.stroke();
        if (aim && frame % 3 === 0) P({ x: X + (Math.random() - 0.5) * 10, y: Y + 4, vx: (Math.random() - 0.5) * 0.6, vy: -0.3, life: 16, color: '#c8f0e0', size: 1 });
        break;
      }
      case 'nuri': { // 塗壁: 灰色のしっくいの大きな壁に小さな目と短い足。体当たりの前はのけぞる
        const lean = e.state === 'lean' ? Math.min(1, e.t / 30) : 0, back = lean * 3, wob = Math.sin(frame * 0.12 + e.uid) * 0.6;
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(X - 11, Y + 9, 22, 3);
        ctx.fillStyle = C('#4a4640'); const st = Math.floor(frame / 10) % 2; ctx.fillRect(X - 8, Y + 7 + (st ? 1 : 0), 4, 3); ctx.fillRect(X + 4, Y + 7 + (st ? 0 : 1), 4, 3);
        ctx.save(); ctx.translate(X, Y + 8); ctx.rotate(-lean * 0.18 * (e.x < s.p.x ? 1 : -1)); ctx.translate(0, -back);
        ctx.fillStyle = C('#a8a49a'); ctx.fillRect(-11, -24 + wob, 22, 24);
        ctx.fillStyle = C('#c8c4b8'); ctx.fillRect(-10, -23 + wob, 20, 3);
        ctx.fillStyle = 'rgba(80,70,60,0.35)'; ctx.fillRect(-11, -10 + wob, 22, 1); ctx.fillRect(-4, -18 + wob, 1, 8); ctx.fillRect(5, -9 + wob, 1, 9); ctx.fillRect(-8, -5 + wob, 6, 1);
        ctx.fillStyle = '#1a1612'; ctx.fillRect(-6, -17 + wob, 3, 2); ctx.fillRect(3, -17 + wob, 3, 2);
        if (lean > 0.5) { ctx.fillStyle = '#ff5030'; ctx.fillRect(-5, -17 + wob, 1, 1); ctx.fillRect(4, -17 + wob, 1, 1); }
        ctx.fillStyle = '#3a3028'; ctx.fillRect(-3, -12 + wob, 6, lean > 0.5 ? 2 : 1);
        ctx.restore();
        break;
      }
      case 'wanyudo': { // 輪入道: 炎をまとった牛車の輪。真ん中に怒った顔。唸ると炎が大きくなる
        const rev = e.state === 'rev', rush = e.state === 'rush', R = 8, ro = e.rot || 0;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const fl = rev ? 1.6 : rush ? 1.3 : 1;
        for (let i = 0; i < 8; i++) { const q = ro * 0.5 + i * 0.785, rr = R + 2 + Math.sin(frame * 0.4 + i) * 1.5 * fl; ctx.fillStyle = i % 2 ? 'rgba(255,140,40,0.55)' : 'rgba(255,210,90,0.5)'; ctx.beginPath(); ctx.arc(X + Math.cos(q) * rr, Y + Math.sin(q) * rr - 1, 2.2 * fl, 0, 6.28); ctx.fill(); }
        ctx.restore();
        ctx.strokeStyle = C('#5a3a22'); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(X, Y, R - 1, 0, 6.28); ctx.stroke();
        ctx.strokeStyle = C('#8a5a32'); ctx.lineWidth = 1; for (let i = 0; i < 6; i++) { const q = ro + i * 1.047; ctx.beginPath(); ctx.moveTo(X + Math.cos(q) * 3.5, Y + Math.sin(q) * 3.5); ctx.lineTo(X + Math.cos(q) * (R - 1), Y + Math.sin(q) * (R - 1)); ctx.stroke(); }
        ctx.fillStyle = C('#e8c8a0'); ctx.beginPath(); ctx.arc(X, Y, 3.8, 0, 6.28); ctx.fill();
        ctx.fillStyle = rev || rush ? '#ff3020' : '#3a1a10'; ctx.fillRect(X - 2, Y - 1, 1, 1); ctx.fillRect(X + 1, Y - 1, 1, 1);
        ctx.fillStyle = '#3a1a10'; ctx.fillRect(X - 1, Y + 1, 3, 1); ctx.fillRect(X - 3, Y - 3, 2, 1); ctx.fillRect(X + 2, Y - 3, 2, 1);
        if (rev) { const k = e.t / 40; ctx.strokeStyle = `rgba(255,90,60,${0.3 + 0.5 * k})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(e.ang) * (20 + 50 * k), Y + Math.sin(e.ang) * (20 + 50 * k)); ctx.stroke(); }
        break;
      }
      case 'rokuro': { // 着物の体。首を伸ばしているあいだは首と頭が線の先へ
        const aim = e.state === 'aim', out = e.state === 'neck';
        const k = out ? Math.min(1, e.t / 4) * (e.t > 30 ? (40 - e.t) / 10 : 1) : 0;
        const hx = X + ((e.tx || X) - X) * k, hy = Y - 7 + ((e.ty || Y) - (Y - 7)) * k;
        ctx.fillStyle = C('#5a2a4a'); ctx.beginPath(); ctx.moveTo(X - 7, Y + 7); ctx.lineTo(X - 4, Y - 4); ctx.lineTo(X + 4, Y - 4); ctx.lineTo(X + 7, Y + 7); ctx.fill();
        ctx.fillStyle = C('#d8b8c8'); ctx.fillRect(X - 4, Y - 4, 8, 2);
        if (k > 0) { ctx.strokeStyle = C('#efe2d8'); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X, Y - 5); ctx.quadraticCurveTo((X + hx) / 2 + Math.sin(frame * 0.5) * 4, (Y + hy) / 2 - 6, hx, hy); ctx.stroke(); }
        ctx.fillStyle = C('#f2e8e0'); ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#1a1018'; ctx.beginPath(); ctx.arc(hx, hy - 2, 4.8, Math.PI, 0); ctx.fill(); ctx.fillRect(hx - 5, hy - 2, 2, 6);
        ctx.fillStyle = aim || out ? '#ff4050' : '#2a1a20'; ctx.fillRect(hx - 2 + (right ? 1 : 0), hy, 1, 1); ctx.fillRect(hx + 1 + (right ? 1 : 0), hy, 1, 1);
        if (out) { ctx.fillStyle = '#c02030'; ctx.fillRect(hx - 1, hy + 2, 3, 1); }
        if (aim && frame % 4 === 0) P({ x: X + (Math.random() - 0.5) * 8, y: Y - 8, vx: 0, vy: -0.4, life: 14, color: '#f0c8d8', size: 1 });
        break;
      }
      case 'summoner': {
        ctx.fillStyle = C('#4a3a6a'); ctx.beginPath(); ctx.moveTo(X - 6, Y + 6); ctx.lineTo(X, Y - 8); ctx.lineTo(X + 6, Y + 6); ctx.fill();
        ctx.fillStyle = C('#e8e0d0'); ctx.beginPath(); ctx.arc(X, Y - 8, 3.5, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#000'; ctx.fillRect(X - 2, Y - 9, 1, 1); ctx.fillRect(X + 1, Y - 9, 1, 1);
        ctx.fillStyle = '#ffd860'; ctx.beginPath(); ctx.arc(X + 6, Y - 2 + Math.sin(frame * 0.3) * 1.5, 2, 0, 6.28); ctx.fill();
        break;
      }
      case 'tengu': {
        const w = Math.sin(frame * 0.25) * 4;
        ctx.fillStyle = C('#2a2a32'); ctx.beginPath(); ctx.moveTo(X - 6, Y - 2); ctx.lineTo(X - 24, Y - 12 - w); ctx.lineTo(X - 16, Y + 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(X + 6, Y - 2); ctx.lineTo(X + 24, Y - 12 - w); ctx.lineTo(X + 16, Y + 4); ctx.fill();
        ctx.fillStyle = C('#e8e0d0'); ctx.fillRect(X - 7, Y - 2, 14, 12);
        ctx.fillStyle = C('#c8302a'); ctx.beginPath(); ctx.arc(X, Y - 8, 7, 0, 6.28); ctx.fill();
        ctx.fillStyle = C('#d83a30'); ctx.fillRect(X + (right ? 2 : -10), Y - 8, 8, 3);
        ctx.fillStyle = '#fff'; ctx.fillRect(X - 4, Y - 12, 8, 2); ctx.fillStyle = '#000'; ctx.fillRect(X - 3, Y - 11, 2, 1); ctx.fillRect(X + 1, Y - 11, 2, 1);
        ctx.fillStyle = C('#1a1a20'); ctx.fillRect(X - 3, Y - 17, 6, 3);
        if (e.state === 'swoopAim') { ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(X, Y - 4, 16 + Math.sin(frame * 0.6) * 2, 0, 6.28); ctx.stroke(); }
        break;
      }
      case 'kage': case 'kagebun': { // 影法師（本物は手に小さな灯りを持つ）
        const real = e.id === 'kage', sway = Math.sin(frame * 0.08 + e.uid) * 1.5, rage = real && e.phase === 3;
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(X, Y + 11, 10, 3.5, 0, 0, 6.28); ctx.fill();
        ctx.fillStyle = C(rage ? '#2a1020' : '#141420'); ctx.beginPath(); ctx.moveTo(X - 9, Y + 11); ctx.quadraticCurveTo(X - 7 + sway, Y - 4, X, Y - 9); ctx.quadraticCurveTo(X + 7 + sway, Y - 4, X + 9, Y + 11); ctx.fill();
        ctx.fillStyle = C('#2a2a3a'); ctx.beginPath(); ctx.moveTo(X - 12, Y - 8); ctx.lineTo(X, Y - 16); ctx.lineTo(X + 12, Y - 8); ctx.closePath(); ctx.fill(); // 笠
        ctx.fillStyle = C('#3a3a4c'); ctx.fillRect(X - 12, Y - 9, 24, 1.5);
        ctx.fillStyle = rage ? '#ff4040' : '#e8e0ff'; ctx.fillRect(X - 3 + (right ? 1 : 0), Y - 6, 2, 1); ctx.fillRect(X + 1 + (right ? 1 : 0), Y - 6, 2, 1);
        if (real) { const lx = X + (right ? 10 : -10), ly = Y + 2 + sway * 0.5, fl = 0.7 + Math.sin(frame * 0.3) * 0.3;
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,170,80,' + (0.25 * fl).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(lx, ly, 9, 0, 6.28); ctx.fill(); ctx.restore();
          ctx.fillStyle = '#d8b070'; ctx.fillRect(lx - 2, ly - 3, 4, 5); ctx.fillStyle = '#ffd890'; ctx.fillRect(lx - 1, ly - 2, 2, 3); }
        else if (frame % 6 === 0) P({ x: X + (Math.random() - 0.5) * 12, y: Y + 6, vx: 0, vy: -0.4, life: 20, color: '#303048', size: 2 });
        break;
      }
      case 'gama': { // 大ガマ
        const z = e.z || 0, Yz = Y - z;
        if (z > 1) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(X, Y + 10, 16 - z * 0.15, 5, 0, 0, 6.28); ctx.fill(); }
        const pulse = Math.sin(frame * 0.12) * 1.2, rage = e.phase === 3;
        ctx.fillStyle = C(rage ? '#6a7a2a' : '#5a8a3a'); ctx.beginPath(); ctx.ellipse(X, Yz + 2, 17 + pulse * 0.3, 12, 0, 0, 6.28); ctx.fill();
        ctx.fillStyle = C('#d8d0a0'); ctx.beginPath(); ctx.ellipse(X, Yz + 6, 11, 6 + pulse * 0.5, 0, 0, 6.28); ctx.fill();
        ctx.fillStyle = C('#3a6a2a'); for (const [dx, dy] of [[-9, -3], [7, -5], [-3, 2], [11, 1]]) { ctx.beginPath(); ctx.arc(X + dx, Yz + dy, 1.6, 0, 6.28); ctx.fill(); }
        ctx.fillStyle = C('#4a7a2a'); ctx.fillRect(X - 19, Yz + 8, 7, 4); ctx.fillRect(X + 12, Yz + 8, 7, 4);
        ctx.fillStyle = C('#e8e070'); ctx.beginPath(); ctx.arc(X - 7, Yz - 9, 4, 0, 6.28); ctx.arc(X + 7, Yz - 9, 4, 0, 6.28); ctx.fill();
        ctx.fillStyle = rage ? '#ff3020' : '#1a1a10'; ctx.fillRect(X - 8, Yz - 10, 2, 3); ctx.fillRect(X + 6, Yz - 10, 2, 3);
        ctx.strokeStyle = C('#2a3a1a'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X - 9, Yz - 1); ctx.quadraticCurveTo(X, Yz + 2, X + 9, Yz - 1); ctx.stroke();
        if (e.state === 'tongueAim' && e.t > 24) { // 舌
          for (const ang of [e.ang, e.ang2]) { if (ang == null) continue; const L = 190 * Math.min(1, (e.t - 24) / 4); ctx.strokeStyle = '#e86a7a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X, Yz); ctx.lineTo(X + Math.cos(ang) * L, Yz + Math.sin(ang) * L); ctx.stroke(); ctx.fillStyle = '#ff8a9a'; ctx.beginPath(); ctx.arc(X + Math.cos(ang) * L, Yz + Math.sin(ang) * L, 4, 0, 6.28); ctx.fill(); }
        }
        break;
      }
      case 'gasha': {
        ctx.fillStyle = C('#d8d4c8'); ctx.beginPath(); ctx.arc(X, Y - 10, 16, 0, 6.28); ctx.fill();
        ctx.fillStyle = C('#bab6aa'); ctx.fillRect(X - 10, Y + 2, 20, 10);
        ctx.fillStyle = '#1a1014'; ctx.beginPath(); ctx.arc(X - 6, Y - 12, 4.5, 0, 6.28); ctx.arc(X + 6, Y - 12, 4.5, 0, 6.28); ctx.fill();
        ctx.fillStyle = e.phase >= 2 ? '#ff4040' : '#7ad0ff'; ctx.fillRect(X - 7, Y - 13, 2, 2); ctx.fillRect(X + 5, Y - 13, 2, 2);
        ctx.fillStyle = '#1a1014'; ctx.fillRect(X - 1, Y - 6, 2, 3);
        ctx.fillStyle = C('#e8e4d8'); for (let i = -2; i <= 2; i++) ctx.fillRect(X + i * 4 - 1, Y + 2, 2, 4);
        // 腕
        ctx.fillStyle = C('#d8d4c8'); const sw = Math.sin(frame * 0.05) * 4;
        ctx.fillRect(X - 26, Y - 2 + sw, 12, 4); ctx.fillRect(X + 14, Y - 2 - sw, 12, 4);
        ctx.fillRect(X - 30, Y - 6 + sw, 5, 10); ctx.fillRect(X + 25, Y - 6 - sw, 5, 10);
        break;
      }
      case 'yoko': {
        const nt = e.phase === 3 ? 9 : e.phase === 2 ? 6 : 3;
        const dir = right ? 1 : -1, bx = X - dir * 6, by = Y + 2;
        for (let i = 0; i < nt; i++) { // 尾: 背中側に扇のように広がる
          const k = nt > 1 ? i / (nt - 1) : 0.5, ang = -Math.PI / 2 - dir * (0.25 + k * 1.15) + Math.sin(frame * 0.06 + i * 1.3) * 0.07, L = 19;
          const tx = bx + Math.cos(ang) * L, ty = by + Math.sin(ang) * L, cx2 = bx + Math.cos(ang - dir * 0.5) * L * 0.55, cy2 = by + Math.sin(ang - dir * 0.5) * L * 0.55;
          ctx.strokeStyle = C('#d8deef'); ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(cx2, cy2, tx, ty); ctx.stroke();
          ctx.strokeStyle = C('#f4f6fc'); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(cx2, cy2, tx, ty); ctx.stroke(); ctx.lineCap = 'butt';
          ctx.fillStyle = '#9ad8ff'; ctx.beginPath(); ctx.arc(tx, ty, 2.2, 0, 6.28); ctx.fill();
        }
        ctx.fillStyle = C('#f4f6fc'); ctx.beginPath(); ctx.ellipse(X, Y + 2, 9, 7, 0, 0, 6.28); ctx.fill();
        ctx.beginPath(); ctx.ellipse(X + (right ? 4 : -4), Y - 7, 6, 5, 0, 0, 6.28); ctx.fill();
        const hx = X + (right ? 4 : -4);
        ctx.beginPath(); ctx.moveTo(hx - 5, Y - 9); ctx.lineTo(hx - 3, Y - 17); ctx.lineTo(hx, Y - 10); ctx.fill();
        ctx.beginPath(); ctx.moveTo(hx + 5, Y - 9); ctx.lineTo(hx + 3, Y - 17); ctx.lineTo(hx, Y - 10); ctx.fill();
        ctx.fillStyle = '#c8302a'; ctx.fillRect(hx - 4, Y - 6, 2, 1); ctx.fillRect(hx + 2, Y - 6, 2, 1); ctx.fillRect(hx - 1, Y - 11, 2, 2);
        ctx.fillStyle = e.phase >= 2 ? '#ff5050' : '#5ad0ff'; ctx.fillRect(hx - 3, Y - 8, 2, 1); ctx.fillRect(hx + 1, Y - 8, 2, 1);
        if (e.state === 'pounce') { ctx.strokeStyle = 'rgba(160,220,255,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(X, Y, 15 + Math.sin(frame * 0.5) * 2, 0, 6.28); ctx.stroke(); }
        break;
      }
      case 'priest': {
        ctx.fillStyle = C('#1a1424'); ctx.beginPath(); ctx.moveTo(X - 9, Y + 8); ctx.lineTo(X - 5, Y - 8); ctx.lineTo(X + 5, Y - 8); ctx.lineTo(X + 9, Y + 8); ctx.fill();
        ctx.fillStyle = C('#e8e0d0'); ctx.beginPath(); ctx.ellipse(X, Y - 12, 5, 6, 0, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#c8302a'; ctx.fillRect(X - 3, Y - 13, 2, 1); ctx.fillRect(X + 1, Y - 13, 2, 1); ctx.fillRect(X - 1, Y - 9, 2, 1);
        ctx.fillStyle = C('#3a2a4a'); ctx.fillRect(X - 5, Y - 19, 10, 3);
        ctx.strokeStyle = '#c8a860'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X + 8, Y + 8); ctx.lineTo(X + 8, Y - 18); ctx.stroke();
        ctx.fillStyle = '#f0f0f0'; for (let i = 0; i < 3; i++) ctx.fillRect(X + 7 + (i % 2), Y - 18 + i * 3, 3, 2);
        break;
      }
    }
    // 状態の印
    if (e.burn > 0 && frame % 4 === 0) P({ x: X + (Math.random() - 0.5) * e.r * 2, y: Y - e.r, vy: -0.6, life: 14, color: '#ff8a3a', size: 2, add: true, drag: 1 });
    if (e.frost > 0) { ctx.strokeStyle = 'rgba(160,230,255,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(X, Y, e.r + 2, 0, 6.28); ctx.stroke(); }
    // 体力
    if (!e.isBoss && (e.hp < e.maxHp || e.elite)) { const w = e.elite ? 26 : 16; ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(X - w / 2, Y - e.r - 14, w, 2); ctx.fillStyle = e.elite ? '#ffd040' : '#ff6050'; ctx.fillRect(X - w / 2, Y - e.r - 14, Math.round(w * Math.max(0, e.hp) / e.maxHp), 2); if (e.elite) { ctx.fillStyle = '#ffd860'; ctx.fillRect(X - 3, Y - e.r - 20, 7, 2); ctx.fillRect(X - 3, Y - e.r - 22, 1, 2); ctx.fillRect(X, Y - e.r - 23, 1, 3); ctx.fillRect(X + 3, Y - e.r - 22, 1, 2); } }
    ctx.restore();
  }

  function drawShot(q) {
    const col = q.el ? ELEM_COL[q.el] : '#ffb060';
    if (q.blade) { // 風の刃: 三日月
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.ang);
      ctx.fillStyle = 'rgba(200,255,220,0.9)'; ctx.beginPath(); ctx.arc(-3, 0, 9, -1.2, 1.2); ctx.arc(-7, 0, 8, 1.1, -1.1, true); ctx.fill();
      ctx.restore(); P({ x: q.x, y: q.y, life: 8, color: col, size: 1.5, add: true }); return;
    }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.28); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * 0.45, 0, 6.28); ctx.fill();
    P({ x: q.x, y: q.y, life: 10, color: col, size: 2, add: true });
  }
  function drawBullet(q) {
    const col = q.kind === 'bubble' ? 'rgba(150,220,120,0.85)' : q.kind === 'feather' ? '#f0f0f0' : q.kind === 'gust' ? 'rgba(200,240,255,0.7)' : q.kind === 'dark' ? '#b070ff' : q.kind === 'fox' ? '#70c8ff' : q.kind === 'ring' ? '#ffb060' : '#ff7070';
    if (q.kind === 'gust') { ctx.strokeStyle = col; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(q.x, q.y, q.r - i * 3, frame * 0.3 + i, frame * 0.3 + i + 4); ctx.stroke(); } return; }
    if (q.kind === 'feather') { const a = Math.atan2(q.vy, q.vx); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(q.x - Math.cos(a) * 4, q.y - Math.sin(a) * 4); ctx.lineTo(q.x + Math.cos(a) * 3, q.y + Math.sin(a) * 3); ctx.stroke(); return; }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(q.x, q.y, q.r + 1, 0, 6.28); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * 0.5, 0, 6.28); ctx.fill();
  }
  function drawZone(z) {
    ctx.fillStyle = `rgba(255,120,40,${0.25 * Math.min(1, z.t / 30)})`; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.28); ctx.fill();
    if (frame % 6 === 0) P({ x: z.x + (Math.random() - 0.5) * 10, y: z.y, vy: -0.5, life: 12, color: '#ff9a40', size: 1, add: true, drag: 1 });
  }
  function drawWarn(w) {
    const k = 1 - w.t / w.t0, a = 0.18 + 0.12 * Math.sin(frame * 0.5);
    const col = w.dmg > 0 ? [255, 70, 60] : [255, 255, 255];
    ctx.fillStyle = rgba(col, a); ctx.strokeStyle = rgba(col, 0.7); ctx.lineWidth = 1;
    if (w.kind === 'circle') { ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, 6.28); ctx.fill(); ctx.stroke(); ctx.fillStyle = rgba(col, 0.25); ctx.beginPath(); ctx.arc(w.x, w.y, w.r * k, 0, 6.28); ctx.fill(); }
    else if (w.kind === 'rect') { ctx.fillRect(w.x, w.y, w.w, w.h); ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1); ctx.fillStyle = rgba(col, 0.2); ctx.fillRect(w.x, w.y, w.w * k, w.h); }
    else if (w.kind === 'line') { ctx.save(); ctx.strokeStyle = rgba(col, a + 0.1); ctx.lineWidth = w.w * (0.3 + 0.7 * k); ctx.beginPath(); ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2); ctx.stroke(); ctx.restore(); }
    else if (w.kind === 'arc') { ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.arc(w.x, w.y, w.r, w.ang - w.half, w.ang + w.half); ctx.closePath(); ctx.fill(); ctx.fillStyle = rgba(col, 0.25); ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.arc(w.x, w.y, w.r * k, w.ang - w.half, w.ang + w.half); ctx.closePath(); ctx.fill(); }
  }
  function drawPart(q, s) {
    const a = 1 - q.t / q.life;
    if (q.kind === 'ghost') { ctx.globalAlpha = a * 0.5; ctx.fillStyle = '#ffb060'; ctx.beginPath(); ctx.arc(q.x, q.y - 4, 6, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; return; }
    if (q.kind === 'line') { ctx.globalAlpha = a; ctx.strokeStyle = q.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(q.x, q.y); const mx = (q.x + q.x2) / 2 + (Math.random() - 0.5) * 10, my = (q.y + q.y2) / 2 + (Math.random() - 0.5) * 10; ctx.lineTo(mx, my); ctx.lineTo(q.x2, q.y2); ctx.stroke(); ctx.globalAlpha = 1; return; }
    if (q.kind === 'beam') { ctx.globalAlpha = a; ctx.strokeStyle = q.color; ctx.lineWidth = q.w; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x2, q.y2); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = q.w * 0.3; ctx.stroke(); ctx.globalAlpha = 1; return; }
    if (q.kind === 'rectFlash') { ctx.fillStyle = `rgba(255,230,210,${a * 0.5})`; ctx.fillRect(q.x, q.y, q.w, q.h); return; }
    if (q.kind === 'arcFlash') { ctx.fillStyle = `rgba(255,240,230,${a * 0.6})`; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.arc(q.x, q.y, q.r, q.ang - q.half, q.ang + q.half); ctx.closePath(); ctx.fill(); return; }
    if (q.ring) { ctx.globalAlpha = a; ctx.strokeStyle = q.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, q.size + q.t * (q.grow || 1), 0, 6.28); ctx.stroke(); ctx.globalAlpha = 1; return; }
    ctx.globalAlpha = q.leaf ? 0.8 : a; ctx.fillStyle = q.color; ctx.fillRect(Math.round(q.x), Math.round(q.y), q.size, q.leaf ? 1 : q.size); ctx.globalAlpha = 1;
  }

  // ---------- 明かり ----------
  function drawLight(s) {
    const dark = th.dark;
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, VW, VH);
    lctx.fillStyle = `rgba(6,4,14,${dark})`; lctx.fillRect(0, 0, VW, VH);
    lctx.globalCompositeOperation = 'destination-out';
    const L = (x, y, r, a = 1) => { const g = lctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); lctx.fillStyle = g; lctx.fillRect(x - r, y - r, r * 2, r * 2); };
    L(s.p.x, s.p.y - 4, 110, 0.95);
    for (const e of s.enemies) if (!e.dead && (e.id === 'wisp' || e.id === 'lantern')) L(e.x, e.y - 4, 40, 0.8);
    for (const q of s.bullets) L(q.x, q.y, 18, 0.6);
    for (const q of s.shots) L(q.x, q.y, 40, 0.9);
    for (const k of s.picks) if (k.kind !== 'coin') L(k.x, k.y, 46, 0.8);
    if (s.room.open) for (const d of s.room.doors) L(d.x, RY0 - 14, 50, 0.9);
    ctx.drawImage(light, 0, 0);
  }

  function drawHud(s) {
    const p = s.p;
    // 連討の数（3から。残り時間の細い帯つき）
    const since = s.timeF - (s.lastKillF ?? -9999);
    if (s.chain >= 3 && since <= 150) {
      const k = 1 - since / 150, pop = Math.max(0, 1 - since / 10), x = 470, y = 52;
      ctx.textAlign = 'right'; ctx.globalAlpha = Math.min(1, k * 3);
      ctx.font = `bold ${Math.round(16 + pop * 6 + Math.min(6, s.chain / 5))}px serif`;
      const col = s.chain >= 20 ? '#ff7a50' : s.chain >= 10 ? '#ffd040' : '#fff0c8';
      ctx.fillStyle = '#000'; ctx.fillText(String(s.chain), x - 23, y + 1);
      ctx.fillStyle = col; ctx.fillText(String(s.chain), x - 24, y);
      ctx.font = 'bold 8px sans-serif'; ctx.fillStyle = '#000'; ctx.fillText('連討', x + 1, y + 1); ctx.fillStyle = col; ctx.fillText('連討', x, y);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - 44, y + 4, 44, 2); ctx.fillStyle = col; ctx.fillRect(x - 44 * k, y + 4, 44 * k, 2);
      ctx.globalAlpha = 1; ctx.textAlign = 'left';
    }
    // 体力
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(6, 6, 104, 10);
    ctx.fillStyle = '#5a1a1a'; ctx.fillRect(8, 8, 100, 6);
    ctx.fillStyle = p.hp / p.maxHp < 0.3 ? '#ff4040' : '#e8503a'; ctx.fillRect(8, 8, Math.round(100 * Math.max(0, p.hp) / p.maxHp), 6);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(8, 8, Math.round(100 * Math.max(0, p.hp) / p.maxHp), 1);
    ctx.font = '7px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText(`${p.hp}/${p.maxHp}`, 112, 14);
    // ダッシュ・術
    for (let i = 0; i < p.dashMax; i++) { ctx.fillStyle = i < p.dashN ? '#9fe8ff' : '#2a3a44'; ctx.fillRect(8 + i * 8, 19, 6, 3); }
    for (let i = 0; i < p.castMax; i++) { ctx.fillStyle = i < p.castN ? '#ffb060' : '#4a3020'; ctx.beginPath(); ctx.arc(11 + i * 8, 28, 2.5, 0, 6.28); ctx.fill(); }
    if (p.revive) for (let i = 0; i < p.revive; i++) { ctx.fillStyle = '#f0e0c0'; ctx.fillRect(40 + i * 6, 25, 4, 5); }
    // ボス
    const b = s.boss;
    if (b && !b.dead && s.room.kind === 'boss' && b.spawnT <= 0) {
      const w = 220, x = (VW - w) / 2, y = VH - 9;
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(x - 2, y - 2, w + 4, 7);
      ctx.fillStyle = '#3a1010'; ctx.fillRect(x, y, w, 3);
      ctx.fillStyle = b.phase === 3 ? (frame % 20 < 10 ? '#ff2020' : '#ff8040') : b.phase === 2 ? '#ff6040' : '#e8c050'; ctx.fillRect(x, y, Math.round(w * Math.max(0, b.hp) / b.maxHp), 3);
    }
  }

  return { draw, tick, onFx, resetRoom };
}
