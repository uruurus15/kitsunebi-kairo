// render.js — 見下ろしの手続き描画
import { VW, VH, RX0, RX1, RY0, RY1 } from './core.js';
import { SPIRITS, BOSSES } from './data.js';
import { SS, snap, clamp01, smooth, h2, mk, css, lite, dark, mix, glow, puff, shadow, blob, poly, rr, oval, body, ball, stroke, flame, vignette } from './art.js';
import { drawTitle } from './title.js';
import { getFloor, drawObstacle, drawTorii, drawShopMat, drawShopKeeper } from './scene.js';
import { ELEM_COL, crescent, drawMiko, drawFoe, spiritPic, rewardIcon, coin } from './actors.js';

const TH = {
  bamboo: { dark: 0.16, tint: '10,26,20', glow: [255, 220, 150], beam: '#e4ffb0', fog: '#a8d8a0' },
  grave: { dark: 0.3, tint: '8,8,28', glow: [170, 200, 255], beam: '#a8c0ff', fog: '#8c9cd8' },
  moon: { dark: 0.24, tint: '8,12,40', glow: [190, 210, 255], beam: '#dce8ff', fog: '#b8ccff' },
  shrine: { dark: 0.24, tint: '26,6,10', glow: [255, 190, 120], beam: '#ffd890', fog: '#ff9860' },
};
function rgba(c, a) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
const ENEMY_COL = { wari: '#b89aff', wisp: '#7ad0ff', boar: '#7a5a8a', kasa: '#d84a4a', lantern: '#9a9aa4', samurai: '#565e8c', bomber: '#ff8a4a', summoner: '#8a60c0', kama: '#8ad8b4', nuri: '#cac4b4', wanyudo: '#ff9a40', rokuro: '#c06090' };
const SERIF = '"Yu Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif';

export function createRenderer(canvas) {
  canvas.width = VW * SS; canvas.height = VH * SS;
  const ctx = canvas.getContext('2d'); ctx.imageSmoothingQuality = 'high';
  const LS = 0.5, light = document.createElement('canvas'); light.width = VW * LS; light.height = VH * LS;
  const lctx = light.getContext('2d');
  const vig = vignette(VW, VH, '#04020a', 0.6);
  let floor = null, floorFor = null;
  const parts = [];
  let mikiriF = 0; // 見切りの字
  let rfT = 0, rfX = 0, rfY = 0, rfBig = false; // 部屋の最後の一体を倒したときの朱印
  let finT = 0, finX = 0, finY = 0; // ボスを倒したときの「討ち取った」と白い光
  let frame = 0;
  let th = TH.bamboo;

  function resetRoom(s) { floor = getFloor(s.room.theme); floorFor = s.room; th = TH[s.room.theme]; parts.length = 0; }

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
    if (s.shake > 0) { ox = snap((Math.random() - 0.5) * s.shake * 0.6); oy = snap((Math.random() - 0.5) * s.shake * 0.6); }
    ctx.setTransform(SS, 0, 0, SS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.translate(ox, oy);
    ctx.drawImage(floor.c, 0, 0, VW, VH);
    drawAir(s, 0);
    drawDoors(s);
    if (s.room.kind === 'shop') drawShopMat(ctx, frame);
    for (const z of s.zones) drawZone(z);
    for (const w of s.warns) drawWarn(w);
    for (const o of s.spikes || []) drawSpikes(o, s);
    // 影
    for (const e of s.enemies) if (!e.dead && e.spawnT <= 0) shadow(ctx, e.x, e.y + e.r * 0.85, (e.r + 3) * (e.z ? Math.max(0.6, 1 - e.z / 160) : 1), (e.r + 3) * 0.42, 0.5);
    shadow(ctx, s.p.x, s.p.y + 6, 8, 3.2, 0.5);
    // 奥から順に
    const list = [];
    for (const o of s.room.obs) list.push({ y: o.y + o.h, f: () => drawObs(o, s) });
    for (const it of s.room.shop) list.push({ y: it.y + 6, f: () => drawShopItem(it, s) });
    if (s.room.kind === 'shop') list.push({ y: 126, f: () => drawShopKeeper(ctx, 86, 122, frame) });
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
    drawAir(s, 1); ctx.drawImage(vig.c, 0, 0, VW, VH);
    // 数字
    ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (const n of s.nums) { const pop = n.t < 6 ? 1.5 - n.t / 12 : 1, big = n.c && n.c !== '#fff' && n.c !== '#ffffff'; ctx.globalAlpha = Math.min(1, (40 - n.t) / 14); label(n.v, n.x, n.y - Math.min(12, n.t * 0.7), (big ? 10.5 : 9.5) * pop, n.c); }
    ctx.globalAlpha = 1;
    if (mikiriF > 0) {
      if (mikiriF > 34) { ctx.fillStyle = 'rgba(160,215,255,' + ((mikiriF - 34) / 6 * 0.16).toFixed(3) + ')'; ctx.fillRect(0, 0, 480, 270); }
      const a = Math.min(1, mikiriF / 12), up = (40 - mikiriF) * 0.35;
      ctx.globalAlpha = a; ctx.textAlign = 'center'; label('見切り', s.p.x, s.p.y - 24 - up, 13, '#dff4ff', '#0a2a60');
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
        const W = rfBig ? 26 : 21; glow(ctx, 0, 0, W * 1.3, '#ff5030', 0.5);
        const pt = []; for (let i = 0; i < 24; i++) { const q = i / 24 * 4, sd = Math.floor(q), u = q - sd, j = (h2(i, 3, 7) - 0.5) * 0.9, H = W / 2 + j; pt.push(...(sd === 0 ? [-W / 2 + u * W, -H] : sd === 1 ? [H, -W / 2 + u * W] : sd === 2 ? [W / 2 - u * W, H] : [-H, W / 2 - u * W])); }
        poly(ctx, pt); ctx.fillStyle = '#c4201c'; ctx.fill(); rr(ctx, -W / 2 + 1.8, -W / 2 + 1.8, W - 3.6, W - 3.6, 1); stroke(ctx, '#ffeae0', 0.9);
        ctx.fillStyle = '#fff6f0'; ctx.font = `bold ${rfBig ? 18 : 14.5}px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('祓', 0, 0.8);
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
        const bg = ctx.createLinearGradient(0, 0, 480, 0); bg.addColorStop(0, 'rgba(10,4,12,0)'); bg.addColorStop(0.25, 'rgba(10,4,12,0.82)'); bg.addColorStop(0.75, 'rgba(10,4,12,0.82)'); bg.addColorStop(1, 'rgba(10,4,12,0)'); ctx.fillStyle = bg; ctx.fillRect(0, 132 - 23 * k, 480, 46 * k);
        const ln = ctx.createLinearGradient(60, 0, 420, 0); ln.addColorStop(0, 'rgba(240,190,90,0)'); ln.addColorStop(0.5, 'rgba(255,222,140,1)'); ln.addColorStop(1, 'rgba(240,190,90,0)'); ctx.fillStyle = ln; ctx.fillRect(60, 132 - 23 * k, 360, 0.8); ctx.fillRect(60, 132 + 23 * k, 360, 0.8);
        ctx.textAlign = 'center'; glow(ctx, 240, 132, 110, '#ff7a30', 0.35, 30); label('討ち取った', 240, 143, 31 + (1 - k) * 16, '#ffe6b0', '#5a1408');
        ctx.globalAlpha = 1;
      }
    }
    if (hud) drawHud(s);
  }

  // 文字: 明朝の太字に濃い縁
  function label(t, x, y, px, col, edge = '#14060c') { ctx.font = `bold ${px.toFixed(1)}px ${SERIF}`; ctx.lineJoin = 'round'; ctx.strokeStyle = edge; ctx.lineWidth = Math.max(1.8, px * 0.24); ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); }
  // 空気: 上から差す光の帯（0）と、手前を流れるもや（1）
  function drawAir(s, front) {
    ctx.save(); if (!front) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = 40 + i * 98 + Math.sin(frame * 0.004 + i * 2) * 14, a = 0.09 + 0.05 * Math.sin(frame * 0.011 + i * 1.7), g = ctx.createLinearGradient(0, RY0, 0, RY1 - 20); g.addColorStop(0, css(th.beam, a)); g.addColorStop(1, css(th.beam, 0)); ctx.fillStyle = g; poly(ctx, [x, RY0, x + 26, RY0, x - 12, RY1, x - 66, RY1]); ctx.fill(); } }
    else { for (let i = 0; i < 6; i++) { const x = ((i * 113 + frame * (0.1 + i * 0.02)) % 640) - 80; puff(ctx, x, VH - 4 - (i % 3) * 7, 74, th.fog, 0.13, i % 3, 24); puff(ctx, 480 - x, RY0 + 4 + (i % 2) * 6, 70, th.fog, 0.1, (i + 1) % 3, 16); } }
    ctx.restore();
  }
  function drawDoors(s) {
    const r = s.room;
    const doors = r.doors.length ? r.doors : (r.kind === 'boss' ? [] : r.kind === 'combat' && s.roomNo < 4 ? [{ x: 168 }, { x: 312 }] : [{ x: 240 }]);
    for (const d of doors) {
      const X = d.x, open = r.open && r.rewardTaken;
      drawTorii(ctx, X, d, open, frame);
      if (d.reward || d.kind === 'shop' || d.kind === 'boss' || d.kind === 'home') { if (!open) ctx.globalAlpha = 0.72; rewardIcon(ctx, X, RY0 - 12, d, frame, 8.4); ctx.globalAlpha = 1; }
      ctx.textAlign = 'center';
      if (d.horde) label('百鬼', X, RY0 + 11, 9, '#ffd8b0', '#6a1a04');
      if (d.trial) label('試し', X, RY0 + 11, 9, '#f4e0ff', '#3a0a60');
      if (d.kind === 'home' || d.deep) label(d.deep ? '奥の院へ' : '帰る（踏破）', X, RY0 + 11, 9, d.deep ? '#d8e6ff' : '#ffeec0');
      ctx.textAlign = 'left';
    }
  }
  function drawObs(o, s) { drawObstacle(ctx, o, s.room.theme); }

  function drawShopItem(it, s) {
    const X = it.x, Y = it.y, ok = s.gold >= it.price; shadow(ctx, X, Y + 9, 17, 5, 0.5);
    for (const q of [-1, 1]) { rr(ctx, X + q * 9.5 - 1.4, Y + 4, 2.8, 6.4, 0.6); body(ctx, '#6a3820', Y + 4, Y + 10, { lw: 0.5 }); }
    rr(ctx, X - 13, Y + 0.6, 26, 5, 1); body(ctx, '#a8663a', Y, Y + 6, { hi: 0.35, lw: 0.7 }); poly(ctx, [X - 9, Y - 0.8, X + 9, Y - 0.8, X + 11, Y + 3, X + 8, Y + 6.8, X + 5, Y + 3.4, X, Y + 7.4, X - 5, Y + 3.4, X - 8, Y + 6.8, X - 11, Y + 3]); body(ctx, '#c8302a', Y - 1, Y + 7, { lw: 0.5 });
    if (!it.sold) glow(ctx, X, Y - 7, 20, '#ffd890', 0.5);
    const price = () => { ctx.textAlign = 'center'; label(it.price + '銭', X, Y + 19, 8.4, ok ? '#ffe694' : '#b89a80'); };
    if (it.item === 'kuji' && it.last && s.f - it.lastF < 150) { // 引いた札が浮かぶ
      const t = s.f - it.lastF, a = t < 110 ? 1 : 1 - (t - 110) / 40, yy = Y - 28 - Math.min(14, t * 0.5); ctx.globalAlpha = Math.max(0, a); if (it.last === '大吉') glow(ctx, X, yy + 2, 34, '#ffd040', 0.8);
      rr(ctx, X - 9, yy - 15, 18, 34, 1); body(ctx, '#fffaec', yy - 15, yy + 19, { lo: 0.12, line: 0.6, lw: 0.6 }); rr(ctx, X - 7.6, yy - 13.6, 15.2, 31.2, 0.6); stroke(ctx, '#d0382a', 0.7); ctx.fillStyle = '#d0382a'; ctx.fillRect(X - 7.6, yy - 13.6, 15.2, 3.4);
      ctx.fillStyle = it.last === '大吉' ? '#d83020' : it.last === '凶' ? '#3a3a6a' : '#2a2220'; ctx.font = 'bold 11px ' + SERIF; ctx.textAlign = 'center'; [...it.last].forEach((ch, i, arr) => ctx.fillText(ch, X, yy + 6 + i * 11.4 - (arr.length - 1) * 4.6)); ctx.globalAlpha = 1;
    }
    if (it.sold) return;
    const bob = Math.sin(frame * 0.08 + X) * 1.4;
    if (it.item === 'kuji') { // おみくじの箱（六角の木箱と赤い帯、上に棒）
      const y = Y - 8 + bob; for (const q of [-2, 0.4, 2.4]) { ctx.beginPath(); ctx.moveTo(X + q * 0.6, y - 6); ctx.lineTo(X + q * 1.6, y - 14 - (q > 0 ? 1.4 : 0)); stroke(ctx, '#5a3a1c', 1.8); ctx.beginPath(); ctx.moveTo(X + q * 0.6, y - 6); ctx.lineTo(X + q * 1.6, y - 14 - (q > 0 ? 1.4 : 0)); stroke(ctx, '#f0dcae', 1); }
      poly(ctx, [X - 7, y - 6, X - 3.4, y - 8.6, X + 3.4, y - 8.6, X + 7, y - 6, X + 7, y + 7, X + 3.4, y + 9, X - 3.4, y + 9, X - 7, y + 7]); body(ctx, '#b8783c', y - 9, y + 9, { lw: 0.7 }); poly(ctx, [X - 3.4, y - 3.6, X + 3.4, y - 3.6, X + 3.4, y + 9, X - 3.4, y + 9]); ctx.fillStyle = 'rgba(255,226,170,0.28)'; ctx.fill(); poly(ctx, [X - 7, y - 6, X - 3.4, y - 3.6, X + 3.4, y - 3.6, X + 7, y - 6, X + 3.4, y - 8.6, X - 3.4, y - 8.6]); body(ctx, '#8a5226', y - 9, y - 3, { lw: 0.5 }); oval(ctx, X, y - 6.2, 2, 1); ctx.fillStyle = '#1c0e08'; ctx.fill(); rr(ctx, X - 4, y - 1, 8, 8, 0.6); body(ctx, '#d0382a', y - 1, y + 7, { lw: 0.4 }); ctx.fillStyle = '#fff0d0'; ctx.font = 'bold 7px ' + SERIF; ctx.textAlign = 'center'; ctx.fillText('籤', X, y + 5.6); price(); return;
    }
    rewardIcon(ctx, X, Y - 8 + bob, { reward: it.item, spirit: it.spirit }, frame, 9); price();
  }

  function drawPick(k, s) {
    const bob = Math.sin((frame + k.x) * 0.1) * 1.5; shadow(ctx, k.x, k.y + 5, k.kind === 'coin' ? 3 : 7, k.kind === 'coin' ? 1.2 : 2.6, 0.45);
    if (k.kind === 'coin') { glow(ctx, k.x, k.y, 7, '#ffd050', 0.45); coin(ctx, k.x, k.y, 3.1, frame + k.x * 3); return; }
    if (!k.small) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const c = k.kind === 'boon' && SPIRITS[k.spirit] ? SPIRITS[k.spirit].color : '#ffd890', g = ctx.createLinearGradient(0, k.y - 54, 0, k.y + 4); g.addColorStop(0, css(c, 0)); g.addColorStop(1, css(c, 0.5)); ctx.fillStyle = g; poly(ctx, [k.x - 9, k.y - 54, k.x + 9, k.y - 54, k.x + 6, k.y + 4, k.x - 6, k.y + 4]); ctx.fill(); glow(ctx, k.x, k.y - 4, 26 + Math.sin(frame * 0.1) * 3, c, 0.7); ctx.restore(); for (let i = 0; i < 4; i++) { const t = (frame * 0.012 + i / 4) % 1; ctx.fillStyle = css(lite(c, 0.6), 1 - t); oval(ctx, k.x + Math.sin(i * 2.4 + frame * 0.03) * 9, k.y + 4 - t * 34, 0.8 * (1 - t) + 0.3); ctx.fill(); } }
    rewardIcon(ctx, k.x, k.y - 5 + bob, { reward: k.kind, spirit: k.spirit }, frame, k.small ? 6 : 9.4);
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
    const X = snap(p.x), Y = snap(p.y);
    drawMiko(ctx, p, s, frame);
    if (p.shield) { const k = 0.6 + 0.3 * Math.sin(frame * 0.2); ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, X, Y - 4, 17, '#ffd890', 0.35 * k); oval(ctx, X, Y - 4, 13.4); stroke(ctx, `rgba(255,226,160,${k})`, 1); for (let i = 0; i < 6; i++) { const a = frame * 0.02 + i * 1.047; poly(ctx, [X + Math.cos(a) * 11.8, Y - 4 + Math.sin(a) * 11.8, X + Math.cos(a + 0.1) * 13.4, Y - 4 + Math.sin(a + 0.1) * 13.4, X + Math.cos(a) * 15, Y - 4 + Math.sin(a) * 15, X + Math.cos(a - 0.1) * 13.4, Y - 4 + Math.sin(a - 0.1) * 13.4]); ctx.fillStyle = `rgba(255,240,200,${k})`; ctx.fill(); } ctx.restore(); }
    // 斬撃
    if (p.atkT > 0) {
      const el = p.atkLen - p.atkT, k = el / p.atkLen, big = p.combo === 3, R = big ? 34 : 28, half = big ? 1.25 : 1.05, b = s.boons.atk, col = b ? ELEM_COL[SPIRITS[b.spirit].elem] : '#ffa850', dir = p.combo === 2 ? -1 : 1, g = Math.min(1, el / 5), a0 = p.atkAng - half * dir, a1 = a0 + 2 * half * dir * g, al = Math.max(0, 1 - k * 1.05), cy = Y - 3;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, X + Math.cos(p.atkAng) * R * 0.6, cy + Math.sin(p.atkAng) * R * 0.6, R * 0.95, col, 0.5 * al); ctx.globalCompositeOperation = 'source-over';
      crescent(ctx, X, cy, R + 1, a0, a1, big ? 19 : 14, al * 0.42, col); crescent(ctx, X, cy, R, a0, a1, big ? 12 : 9, al * 0.85, lite(col, 0.35)); crescent(ctx, X, cy, R - 0.6, a0 + (a1 - a0) * 0.12, a1, big ? 6 : 4.2, al, '#ffffff');
      for (let i = 0; i < 5; i++) { const a = a1 - dir * i * 0.17, r = R + 1 + h2(i, p.combo, el) * 6; ctx.fillStyle = css(lite(col, 0.5), al); oval(ctx, X + Math.cos(a) * r, cy + Math.sin(a) * r, 1.1 - i * 0.14); ctx.fill(); } ctx.restore();
    }
    if (p.spT > 0) {
      const k = (16 - p.spT) / 16, b = s.boons.sp, col = b ? ELEM_COL[SPIRITS[b.spirit].elem] : '#ffa850', r = 14 + k * 26;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, X, Y - 2, r * 1.2, col, 0.55 * (1 - k)); ctx.globalCompositeOperation = 'source-over'; for (let i = 0; i < 3; i++) { const a = k * 5 + i * 2.094; crescent(ctx, X, Y - 2, r, a, a + 1.9, 11, (1 - k) * 0.8, lite(col, 0.25)); crescent(ctx, X, Y - 2, r - 0.6, a + 0.3, a + 1.9, 4.5, 1 - k, '#ffffff'); } ctx.restore();
    }
  }

  // ---------- 敵 ----------
  // 針の床: 鉄の板に穴。きらめき → 針が立つ（立つ瞬間は少し高く）
  function drawSpikes(o, s) {
    const H = 15, x0 = o.x - H, y0 = o.y - H, ph = (s.room.t + o.ph) % 200, warn = ph >= 110 && ph < 150, up = ph >= 150, k = up ? Math.min(1, (ph - 150) / 4) : 0, rise = up && ph < 158 ? 1 : 0;
    rr(ctx, x0 - 1.2, y0 - 1.2, H * 2 + 2.4, H * 2 + 2.4, 2); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill(); rr(ctx, x0, y0, H * 2, H * 2, 1.6); body(ctx, '#5c5668', y0, y0 + H * 2, { hi: 0.18, lo: 0.35, lw: 0.8 }); rr(ctx, x0 + 1.6, y0 + 1.6, H * 2 - 3.2, H * 2 - 3.2, 1); stroke(ctx, 'rgba(190,184,210,0.3)', 0.6);
    for (const [a, b] of [[2.4, 2.4], [27.6, 2.4], [2.4, 27.6], [27.6, 27.6]]) ball(ctx, x0 + a, y0 + b, 1, '#a8a0b8', { lw: 0.3 });
    if (warn) { rr(ctx, x0, y0, H * 2, H * 2, 1.6); ctx.fillStyle = `rgba(255,96,60,${0.2 + 0.18 * Math.sin(ph * 0.5)})`; ctx.fill(); stroke(ctx, '#ff7a50', 0.8); }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const hx = x0 + 4.4 + c * 7.1, hy = y0 + 6 + r * 7; oval(ctx, hx, hy, 2, 1.2); ctx.fillStyle = '#120e18'; ctx.fill(); if (warn && ((r * 4 + c + (ph >> 2)) % 5 === 0)) glow(ctx, hx, hy, 4, '#fff0c0', 1); if (up) { const h = (8 + rise * 3) * k; poly(ctx, [hx - 1.7, hy, hx, hy - h, hx + 1.7, hy]); ctx.fillStyle = '#747c98'; ctx.fill(); poly(ctx, [hx - 1.7, hy, hx, hy - h, hx - 0.1, hy]); ctx.fillStyle = '#f4f8ff'; ctx.fill(); poly(ctx, [hx - 1.7, hy, hx, hy - h, hx + 1.7, hy]); stroke(ctx, '#1c1828', 0.35); } }
  }
  function drawJar(o) {
    const x = o.x, y = o.y, fl = Math.sin(frame * 0.25 + x) * 0.5 + 0.5; shadow(ctx, x, y + 6, 10, 3.4, 0.5);
    if (o.toro) { // 石灯籠: 火が入ると窓がともり、まわりがほのかに明るい
      const c = '#949aac'; poly(ctx, [x - 7.4, y + 7, x - 5.4, y + 2.4, x + 5.4, y + 2.4, x + 7.4, y + 7]); body(ctx, c, y + 2, y + 7, { lw: 0.6 }); rr(ctx, x - 2.4, y - 5, 4.8, 8, 0.8); body(ctx, c, y - 5, y + 3, { lw: 0.55 }); rr(ctx, x - 6, y - 7, 12, 2.6, 0.8); body(ctx, c, y - 7, y - 4, { lw: 0.5 }); rr(ctx, x - 4.8, y - 14, 9.6, 7.4, 0.8); body(ctx, dark(c, 0.12), y - 14, y - 7, { lw: 0.55 }); rr(ctx, x - 3, y - 12.8, 6, 5, 0.6); ctx.fillStyle = o.lit ? '#ffcf70' : '#1c1a28'; ctx.fill(); if (o.lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y - 9, 38, '#ffa040', 0.6 + fl * 0.12); ctx.restore(); flame(ctx, x, y - 8, 4, 5.4, frame + x); }
      ctx.beginPath(); ctx.moveTo(x - 9.6, y - 13); ctx.quadraticCurveTo(x - 4, y - 15, x - 1.6, y - 19.6); ctx.lineTo(x + 1.6, y - 19.6); ctx.quadraticCurveTo(x + 4, y - 15, x + 9.6, y - 13); ctx.quadraticCurveTo(x, y - 11.2, x - 9.6, y - 13); ctx.closePath(); body(ctx, c, y - 20, y - 12, { hi: 0.4, lw: 0.65 }); ball(ctx, x, y - 20.4, 1.6, c, { lw: 0.4 }); ctx.fillStyle = 'rgba(100,146,90,0.6)'; oval(ctx, x - 5, y - 14, 2.6, 0.8, 0.25); ctx.fill(); return;
    }
    const cs = o.fire ? '#d4381c' : ['#b8683a', '#5470b0', '#8c9050'][o.v] || '#b8683a'; if (o.fire) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y - 4, 22, '#ff7a28', 0.5 + fl * 0.2); ctx.restore(); }
    ctx.beginPath(); ctx.moveTo(x - 3.4, y - 7); ctx.bezierCurveTo(x - 8.4, y - 5, x - 8.6, y + 2, x - 4.2, y + 6.6); ctx.lineTo(x + 4.2, y + 6.6); ctx.bezierCurveTo(x + 8.6, y + 2, x + 8.4, y - 5, x + 3.4, y - 7); ctx.closePath(); body(ctx, cs, y - 7, y + 7, { hi: 0.4, lo: 0.5, lw: 0.75 }); ctx.save(); ctx.clip();
    if (!o.fire) { if (o.v === 0) { blob(ctx, [x - 9, y - 7, x + 9, y - 7, x + 8, y - 1.6, x + 5, y - 2.6, x + 3.4, y + 1.6, x + 1, y - 2, x - 2, y - 1, x - 4, y + 2.6, x - 6, y - 1.6, x - 8.6, y - 1]); ctx.fillStyle = 'rgba(64,26,14,0.75)'; ctx.fill(); } else if (o.v === 1) { ctx.beginPath(); for (let i = -1; i < 3; i++) { ctx.moveTo(x - 5 + i * 5 + 2.6, y + 0.6); ctx.arc(x - 5 + i * 5, y + 0.6, 2.6, 0, Math.PI, true); ctx.moveTo(x - 5 + i * 5 + 1.3, y + 0.6); ctx.arc(x - 5 + i * 5, y + 0.6, 1.3, 0, Math.PI, true); } stroke(ctx, '#e8f0ff', 0.7); ctx.fillStyle = '#e8f0ff'; ctx.fillRect(x - 9, y + 1.8, 18, 0.7); ctx.fillRect(x - 9, y - 4, 18, 0.6); } else { ctx.fillStyle = 'rgba(50,46,16,0.5)'; for (const q of [-2, 0.6, 3.2]) ctx.fillRect(x - 9, y + q, 18, 0.8); } }
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; oval(ctx, x - 3.6, y - 1.6, 1.2, 3.2, 0.25); ctx.fill(); ctx.restore(); rr(ctx, x - 4.4, y - 9.4, 8.8, 2.8, 1.2); body(ctx, cs, y - 9.4, y - 6.6, { lw: 0.6 }); oval(ctx, x, y - 8.8, 3.2, 0.8); ctx.fillStyle = '#180a0a'; ctx.fill();
    if (o.fire) { rr(ctx, x - 3.6, y - 3.4, 7.2, 7.4, 0.6); ctx.fillStyle = '#fff4dc'; ctx.fill(); stroke(ctx, '#5a1008', 0.4); ctx.fillStyle = '#c02a14'; ctx.font = 'bold 6.6px ' + SERIF; ctx.textAlign = 'center'; ctx.fillText('火', x, y + 2.8); ctx.textAlign = 'left'; flame(ctx, x, y - 8.4, 5, 8 + fl * 2, frame + x); }
  }
  function drawEnemy(e, s) {
    const X = snap(e.x), Y = snap(e.y);
    if (e.spawnT > 0) { // 現れる前: 紫の陣と、渦を巻いて集まる光
      const k = 1 - e.spawnT / 50, r = e.r + 8; ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, X, Y, r * 1.7, '#8a40ff', 0.35 + 0.5 * k); ctx.translate(X, Y + 2); ctx.scale(1, 0.62); ctx.rotate(frame * 0.05); oval(ctx, 0, 0, r); stroke(ctx, `rgba(216,150,255,${0.4 + 0.6 * k})`, 1.1); oval(ctx, 0, 0, r * 0.72); stroke(ctx, `rgba(216,150,255,${0.3 + 0.4 * k})`, 0.6); for (let i = 0; i < 5; i++) { const a = i * 1.2566; ctx[i ? 'lineTo' : 'moveTo'](0, 0); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a + 2.513) * r, Math.sin(a + 2.513) * r); stroke(ctx, `rgba(236,190,255,${0.25 + 0.5 * k})`, 0.7); } ctx.restore(); for (let i = 0; i < 6; i++) { const a = i * 1.047 + k * 5, q = (1 - k) * 26 + 3; ctx.fillStyle = `rgba(236,200,255,${k})`; oval(ctx, X + Math.cos(a) * q, Y - k * 6 + Math.sin(a) * q * 0.6, 0.9); ctx.fill(); } return;
    }
    if (e.dead && !e.isBoss) return;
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
    if (e.elite) { ctx.save(); ctx.translate(X, Y); ctx.scale(1.14, 1.14); ctx.translate(-X, -Y); drawFoe(ctx, e, s, frame, P); ctx.restore(); } else drawFoe(ctx, e, s, frame, P);
    // 状態の印
    if (e.burn > 0 && frame % 4 === 0) P({ x: X + (Math.random() - 0.5) * e.r * 2, y: Y - e.r, vy: -0.6, life: 14, color: '#ff8a3a', size: 2, add: true, drag: 1 });
    if (e.frost > 0) { glow(ctx, X, Y, e.r + 9, '#a0e4ff', 0.55); for (let i = 0; i < 5; i++) { const a = i * 1.257 + e.uid, x = X + Math.cos(a) * (e.r + 1), y = Y + 3 + Math.sin(a) * (e.r * 0.6), h = 5 + h2(i, e.uid) * 4; poly(ctx, [x - 1.7, y, x - 0.4, y - h, x + 1.7, y]); body(ctx, '#bcecff', y - h, y, { hi: 0.7, lw: 0.4, line: 0.5 }); } }
    // 体力
    if (!e.isBoss && (e.hp < e.maxHp || e.elite)) { const w = e.elite ? 30 : 19, y = Y - e.r - (e.elite ? 20 : 17), k = Math.max(0, e.hp) / e.maxHp; rr(ctx, X - w / 2 - 0.9, y - 0.9, w + 1.8, 4, 1.8); ctx.fillStyle = 'rgba(16,6,12,0.85)'; ctx.fill(); if (k > 0) { rr(ctx, X - w / 2, y, Math.max(1.4, w * k), 2.2, 1); ctx.fillStyle = e.elite ? '#ffc93c' : '#ff5a48'; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(X - w / 2 + 0.6, y + 0.3, Math.max(0, w * k - 1.2), 0.6); } if (e.elite) { poly(ctx, [X - 4.4, y - 2, X - 5.2, y - 7, X - 2.2, y - 4.6, X, y - 8.4, X + 2.2, y - 4.6, X + 5.2, y - 7, X + 4.4, y - 2]); body(ctx, '#ffd040', y - 8, y - 2, { hi: 0.7, lw: 0.6 }); } }
    ctx.restore();
  }

  function drawShot(q) {
    const col = q.el ? ELEM_COL[q.el] : '#ff9a40', a = q.vx || q.vy ? Math.atan2(q.vy, q.vx) : q.ang || 0;
    if (q.blade) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, q.x, q.y, 17, '#a0ffd0', 0.6); ctx.restore(); crescent(ctx, q.x - Math.cos(q.ang) * 6, q.y - Math.sin(q.ang) * 6, 12, q.ang - 1.35, q.ang + 1.35, 9, 0.7, '#90ecc0'); crescent(ctx, q.x - Math.cos(q.ang) * 6, q.y - Math.sin(q.ang) * 6, 11.4, q.ang - 1.2, q.ang + 1.2, 4.6, 1, '#ffffff'); P({ x: q.x, y: q.y, life: 8, color: col, size: 1.5, add: true }); return; }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, q.x, q.y, q.r * 4.6, col, 0.7); ctx.restore(); ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(a - Math.PI / 2 + Math.PI); flame(ctx, 0, q.r * 1.3, q.r * 2.8, q.r * 5.2, frame * 1.6 + q.x, [dark(col, 0.1), lite(col, 0.45), '#ffffff']); ctx.restore();
    P({ x: q.x, y: q.y, life: 10, color: col, size: 2, add: true });
  }
  function drawBullet(q) {
    const x = q.x, y = q.y, r = q.r;
    if (q.kind === 'gust') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, r * 1.6, '#a0e8ff', 0.4); ctx.restore(); for (let i = 0; i < 4; i++) { const a = frame * 0.3 + i * 1.57; crescent(ctx, x, y, r - (i % 2) * 2.6, a, a + 2, r * 0.45, 0.75, i % 2 ? '#ffffff' : '#b8ecff'); } return; }
    if (q.kind === 'feather') { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(q.vy, q.vx)); glow(ctx, 0, 0, 9, '#c8d8ff', 0.6); ctx.beginPath(); ctx.moveTo(6.4, 0); ctx.quadraticCurveTo(0, -3.4, -6, -1.4); ctx.lineTo(-4.6, 0); ctx.lineTo(-6, 1.4); ctx.quadraticCurveTo(0, 3.4, 6.4, 0); ctx.closePath(); body(ctx, '#f4f6ff', -3, 3, { lo: 0.25, line: 0.7, lw: 0.6 }); ctx.beginPath(); ctx.moveTo(-6.6, 0); ctx.lineTo(4.6, 0); stroke(ctx, '#5a6490', 0.5); ctx.restore(); return; }
    if (q.kind === 'bubble') { const w = Math.sin(frame * 0.2 + x * 0.1) * 0.5; glow(ctx, x, y, r * 2, '#90e070', 0.4); oval(ctx, x, y, r + 1 + w, r + 1 - w); const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 0.4, x, y, r + 1); g.addColorStop(0, 'rgba(236,255,200,0.55)'); g.addColorStop(0.7, 'rgba(130,210,90,0.5)'); g.addColorStop(1, 'rgba(60,140,50,0.95)'); ctx.fillStyle = g; ctx.fill(); stroke(ctx, '#2a5a20', 0.5); ctx.fillStyle = '#ffffff'; oval(ctx, x - r * 0.4, y - r * 0.45, r * 0.28, r * 0.18, -0.6); ctx.fill(); return; }
    const col = q.kind === 'dark' ? '#9a48ff' : q.kind === 'fox' ? '#38a4ff' : q.kind === 'ring' ? '#ff9a30' : '#ff4a4a';
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, r * 3.4, col, 0.75); ctx.restore();
    if (q.kind === 'fox' || q.kind === 'dark') { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(q.vy || 0, q.vx || 0.01) + Math.PI / 2 + Math.PI); ctx.rotate(Math.PI); flame(ctx, 0, r * 1.2, r * 2.6, r * 4.6, frame * 1.4 + x, [dark(col, 0.25), lite(col, 0.35), '#ffffff']); ctx.restore(); return; }
    oval(ctx, x, y, r + 1.2); ctx.fillStyle = dark(col, 0.4); ctx.fill(); oval(ctx, x, y, r + 0.4); const g = ctx.createRadialGradient(x, y, 0, x, y, r + 0.4); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, lite(col, 0.55)); g.addColorStop(1, css(col)); ctx.fillStyle = g; ctx.fill();
  }
  function drawZone(z) {
    const k = Math.min(1, z.t / 30); ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, z.x, z.y, z.r * 1.5, '#ff6a20', 0.6 * k); ctx.restore(); for (let i = 0; i < 4; i++) { const a = h2(i, z.x | 0) * 6.28, q = z.r * 0.6 * h2(i, z.y | 0); flame(ctx, z.x + Math.cos(a) * q, z.y + 2 + Math.sin(a) * q * 0.6, 4.6 * k, (7 + h2(i, 3) * 4) * k, frame + i * 11 + z.x); }
    if (frame % 6 === 0) P({ x: z.x + (Math.random() - 0.5) * 10, y: z.y, vy: -0.5, life: 12, color: '#ff9a40', size: 1, add: true, drag: 1 });
  }
  // 危ない場所の印: 朱の地に、外から満ちてくる光（形と大きさは当たり判定どおり）
  function drawWarn(w) {
    const k = 1 - w.t / w.t0, pul = 0.5 + 0.5 * Math.sin(frame * 0.5), col = w.dmg > 0 ? [255, 64, 40] : [255, 255, 255], fillK = (x, y, r) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, 0.06)); g.addColorStop(0.75, rgba(col, 0.2 + 0.08 * pul)); g.addColorStop(1, rgba(col, 0.42 + 0.12 * pul)); return g; };
    const edge = () => { ctx.strokeStyle = rgba(col, 0.35); ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = w.dmg > 0 ? `rgba(255,210,170,${0.7 + 0.3 * pul})` : 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.8; ctx.stroke(); };
    if (w.kind === 'circle') { oval(ctx, w.x, w.y, w.r); ctx.fillStyle = fillK(w.x, w.y, w.r); ctx.fill(); edge(); oval(ctx, w.x, w.y, w.r * k); ctx.fillStyle = rgba(col, 0.26); ctx.fill(); ctx.strokeStyle = rgba([255, 230, 200], 0.6); ctx.lineWidth = 0.6; ctx.stroke(); }
    else if (w.kind === 'rect') { ctx.beginPath(); ctx.rect(w.x, w.y, w.w, w.h); ctx.fillStyle = rgba(col, 0.17 + 0.08 * pul); ctx.fill(); ctx.save(); ctx.clip(); ctx.strokeStyle = rgba(col, 0.2); ctx.lineWidth = 3; ctx.beginPath(); for (let x = w.x - w.h - 14 + (frame * 0.4) % 14; x < w.x + w.w; x += 14) { ctx.moveTo(x, w.y + w.h); ctx.lineTo(x + w.h, w.y); } ctx.stroke(); ctx.fillStyle = rgba(col, 0.2); ctx.fillRect(w.x, w.y, w.w * k, w.h); ctx.restore(); ctx.beginPath(); ctx.rect(w.x, w.y, w.w, w.h); edge(); }
    else if (w.kind === 'line') { const a = Math.atan2(w.y2 - w.y1, w.x2 - w.x1), L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1); ctx.save(); ctx.translate(w.x1, w.y1); ctx.rotate(a); const h = w.w / 2, g = ctx.createLinearGradient(0, -h, 0, h); g.addColorStop(0, rgba(col, 0.45)); g.addColorStop(0.5, rgba(col, 0.12)); g.addColorStop(1, rgba(col, 0.45)); ctx.fillStyle = g; ctx.fillRect(0, -h, L, h * 2); ctx.fillStyle = rgba(col, 0.32); ctx.fillRect(0, -h * k, L, h * 2 * k); ctx.fillStyle = 'rgba(255,214,180,0.8)'; ctx.fillRect(0, -h - 0.3, L, 0.6); ctx.fillRect(0, h - 0.3, L, 0.6); ctx.restore(); }
    else if (w.kind === 'arc') { const wedge = r => { ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.arc(w.x, w.y, r, w.ang - w.half, w.ang + w.half); ctx.closePath(); }; wedge(w.r); ctx.fillStyle = fillK(w.x, w.y, w.r); ctx.fill(); edge(); wedge(w.r * k); ctx.fillStyle = rgba(col, 0.26); ctx.fill(); }
  }
  function drawPart(q, s) {
    const a = clamp01(1 - q.t / q.life);
    if (q.kind === 'ghost') { glow(ctx, q.x, q.y - 4, 13, '#ff8a30', a * 0.55); ctx.save(); ctx.globalAlpha = a * 0.6; flame(ctx, q.x, q.y + 5, 9, 19, frame + q.x, ['#ff7a28', '#ffc070', '#fff0d0']); ctx.restore(); return; }
    if (q.kind === 'line') { const mx = (q.x + q.x2) / 2 + (Math.random() - 0.5) * 12, my = (q.y + q.y2) / 2 + (Math.random() - 0.5) * 12; ctx.globalAlpha = a; for (const [w, c] of [[5, css(q.color, 0.3)], [2, q.color], [0.8, '#ffffff']]) { ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(mx, my); ctx.lineTo(q.x2, q.y2); stroke(ctx, c, w); } ctx.globalAlpha = 1; return; }
    if (q.kind === 'beam') { ctx.globalAlpha = a; for (const [w, al] of [[1.5, 0.35], [1, 0.8], [0.35, 1]]) { ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x2, q.y2); ctx.strokeStyle = w < 0.5 && q.color[0] === '#' ? '#ffffff' : q.color; ctx.globalAlpha = a * al; ctx.lineWidth = q.w * w * (0.4 + 0.6 * a); ctx.stroke(); } ctx.globalAlpha = 1; return; }
    if (q.kind === 'rectFlash') { ctx.fillStyle = `rgba(255,220,180,${a * 0.65})`; ctx.fillRect(q.x, q.y, q.w, q.h); return; }
    if (q.kind === 'arcFlash') { const g = ctx.createRadialGradient(q.x, q.y, q.r * 0.2, q.x, q.y, q.r); g.addColorStop(0, 'rgba(255,240,230,0)'); g.addColorStop(1, `rgba(255,240,220,${a * 0.9})`); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.arc(q.x, q.y, q.r, q.ang - q.half, q.ang + q.half); ctx.closePath(); ctx.fill(); return; }
    if (q.ring) { const r = Math.max(0.1, q.size + q.t * (q.grow || 1)); ctx.globalAlpha = a * 0.35; ctx.strokeStyle = q.color; ctx.lineWidth = 6 * a + 1; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 6.28); ctx.stroke(); ctx.globalAlpha = a; ctx.lineWidth = 0.6 + 1.6 * a; ctx.stroke(); ctx.globalAlpha = 1; return; }
    if (q.leaf) { ctx.save(); ctx.globalAlpha = Math.min(1, a * 4) * 0.9; ctx.translate(q.x + Math.sin(q.t * 0.04) * 6, q.y); ctx.rotate(q.t * 0.05 + q.life); ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(q.t * 0.07))); ctx.beginPath(); ctx.moveTo(-3.2, 0); ctx.quadraticCurveTo(0, -1.6, 3.2, 0); ctx.quadraticCurveTo(0, 1.6, -3.2, 0); ctx.fillStyle = '#a4cc60'; ctx.fill(); ctx.restore(); return; }
    const r = Math.max(0.2, Math.abs(q.size) * 0.62 * (0.35 + 0.65 * a)); if (q.add) glow(ctx, q.x, q.y, r * 4, q.color, a * 0.8); ctx.globalAlpha = Math.min(1, a * 1.6); ctx.fillStyle = q.add ? lite(q.color, 0.5) : q.color; oval(ctx, q.x, q.y, r); ctx.fill(); ctx.globalAlpha = 1;
  }

  // ---------- 明かり ----------
  function drawLight(s) {
    lctx.setTransform(LS, 0, 0, LS, 0, 0); lctx.globalCompositeOperation = 'source-over'; lctx.clearRect(0, 0, VW, VH);
    lctx.fillStyle = `rgba(${th.tint},${th.dark})`; lctx.fillRect(0, 0, VW, VH); lctx.globalCompositeOperation = 'destination-out';
    const L = (x, y, r, a = 1) => glow(lctx, x, y, r, '#000000', a);
    L(s.p.x, s.p.y - 4, 130, 1);
    for (const e of s.enemies) if (!e.dead && (e.id === 'wisp' || e.id === 'wari' || e.id === 'wanyudo' || e.id === 'lantern' || e.isBoss)) L(e.x, e.y - 4, e.isBoss ? 80 : 46, 0.9);
    for (const o of s.props || []) if (!o.dead && (o.lit || o.fire)) L(o.x, o.y - 6, o.lit ? 70 : 34, 0.9);
    for (const q of s.bullets) L(q.x, q.y, 20, 0.7);
    for (const q of s.shots) L(q.x, q.y, 44, 0.9);
    for (const k of s.picks) if (k.kind !== 'coin') L(k.x, k.y, 52, 0.9);
    if (s.room.open) for (const d of s.room.doors) L(d.x, RY0 - 10, 70, 1);
    ctx.drawImage(light, 0, 0, VW, VH);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, s.p.x, s.p.y - 4, 62, rgba(th.glow, 1), 0.16); ctx.restore();
  }

  function drawHud(s) {
    const p = s.p;
    // 連討の数（3から。残り時間の細い帯つき）
    const since = s.timeF - (s.lastKillF ?? -9999);
    if (s.chain >= 3 && since <= 150) {
      const k = 1 - since / 150, pop = Math.max(0, 1 - since / 10), x = 470, y = 58, col = s.chain >= 20 ? '#ff7a50' : s.chain >= 10 ? '#ffd040' : '#fff0c8'; ctx.globalAlpha = Math.min(1, k * 3); glow(ctx, x - 24, y - 6, 34, col, 0.28 + pop * 0.4, 20); ctx.textAlign = 'right';
      label(String(s.chain), x - 21, y, 20 + pop * 8 + Math.min(7, s.chain / 5), col, '#3a0a08'); label('連討', x, y, 9.5, col, '#3a0a08');
      rr(ctx, x - 48, y + 4, 48, 2.2, 1); ctx.fillStyle = 'rgba(10,4,8,0.7)'; ctx.fill(); if (k > 0.02) { rr(ctx, x - 48 * k, y + 4, 48 * k, 2.2, 1); ctx.fillStyle = col; ctx.fill(); } ctx.globalAlpha = 1; ctx.textAlign = 'left';
    }
    // 体力: 狐面の印と、朱の帯
    const k = Math.max(0, p.hp) / p.maxHp, low = k < 0.3; hpSeen = hpSeen < k ? k : hpSeen + (k - hpSeen) * 0.06;
    rr(ctx, 20, 8.4, 112, 10.6, 3); ctx.fillStyle = 'rgba(12,4,10,0.82)'; ctx.fill(); stroke(ctx, '#d8a850', 0.8); ctx.save(); rr(ctx, 22, 10.2, 108, 7, 1.8); ctx.clip(); ctx.fillStyle = '#34101a'; ctx.fillRect(22, 10, 108, 8); ctx.fillStyle = '#ffd8b0'; ctx.fillRect(22, 10, 108 * hpSeen, 8);
    const hg = ctx.createLinearGradient(0, 10, 0, 17.4); if (low) { hg.addColorStop(0, frame % 24 < 12 ? '#ff9a80' : '#ff6048'); hg.addColorStop(1, '#a80c18'); } else { hg.addColorStop(0, '#ff9a58'); hg.addColorStop(0.5, '#f04c2c'); hg.addColorStop(1, '#a81c1c'); } ctx.fillStyle = hg; ctx.fillRect(22, 10, 108 * k, 8); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(22, 10.8, 108 * k, 1.1); ctx.restore();
    ctx.textAlign = 'right'; label(`${p.hp} / ${p.maxHp}`, 128, 16.6, 7.4, '#fff8ec'); ctx.textAlign = 'left';
    if (low) glow(ctx, 14, 14, 20, '#ff3020', 0.4 + 0.3 * Math.sin(frame * 0.2)); foxMask(14, 14);
    // ダッシュ・術・よみがえり
    for (let i = 0; i < p.dashMax; i++) { const x = 26 + i * 11, on = i < p.dashN; if (on) glow(ctx, x + 3, 23.6, 7, '#70d8ff', 0.5); poly(ctx, [x + 1.6, 21.2, x + 9, 21.2, x + 7, 25.8, x - 0.4, 25.8]); ctx.fillStyle = on ? '#8ce8ff' : 'rgba(20,24,40,0.85)'; ctx.fill(); stroke(ctx, on ? '#eafcff' : '#4a5a70', 0.5); }
    for (let i = 0; i < p.castMax; i++) { const x = 28 + i * 10, on = i < p.castN; if (on) { glow(ctx, x, 32, 9, '#ff9030', 0.7); flame(ctx, x, 36, 5.6, 8.6, frame + i * 9); } else { oval(ctx, x, 33, 2.4); ctx.fillStyle = 'rgba(20,10,10,0.8)'; ctx.fill(); stroke(ctx, '#6a4430', 0.6); } }
    if (p.revive) for (let i = 0; i < p.revive; i++) { const x = 30 + p.castMax * 10 + i * 8; rr(ctx, x - 2.4, 28.6, 5, 7.6, 0.6); body(ctx, '#fff4d8', 28, 36, { lo: 0.2, lw: 0.5 }); ctx.fillStyle = '#d83020'; oval(ctx, x + 0.1, 32.2, 1.3); ctx.fill(); }
    // ボス
    const b = s.boss;
    if (b && !b.dead && s.room.kind === 'boss' && b.spawnT <= 0) {
      const w = 236, x = (VW - w) / 2, y = VH - 11, q = Math.max(0, b.hp) / b.maxHp, c = b.phase === 3 ? (frame % 20 < 10 ? '#ff2a24' : '#ff7a3a') : b.phase === 2 ? '#ff6a38' : '#f0c04c'; bossSeen = bossSeen < q ? q : bossSeen + (q - bossSeen) * 0.05;
      poly(ctx, [x - 9, y + 2.4, x - 2, y - 2.6, x + w + 2, y - 2.6, x + w + 9, y + 2.4, x + w + 2, y + 7.4, x - 2, y + 7.4]); ctx.fillStyle = 'rgba(12,4,10,0.86)'; ctx.fill(); stroke(ctx, '#d8a850', 0.8); ctx.fillStyle = '#34101a'; ctx.fillRect(x, y, w, 4.8); ctx.fillStyle = '#ffe8c8'; ctx.fillRect(x, y, w * bossSeen, 4.8); const g = ctx.createLinearGradient(0, y, 0, y + 4.8); g.addColorStop(0, lite(c, 0.4)); g.addColorStop(1, dark(c, 0.3)); ctx.fillStyle = g; ctx.fillRect(x, y, w * q, 4.8); if (BOSSES[b.id]) { ctx.textAlign = 'left'; label(BOSSES[b.id].name, x + w + 13, y + 6, 10, '#ffeecb', '#2a0610'); }
    }
  }
  let hpSeen = 1, bossSeen = 1;
  function foxMask(x, y) { // 狐面
    ctx.save(); ctx.translate(x, y); for (const q of [-1, 1]) { ctx.beginPath(); ctx.moveTo(q * 1.4, -4); ctx.lineTo(q * 6.4, -10.4); ctx.lineTo(q * 7, -1.6); ctx.closePath(); body(ctx, '#fffaf0', -10, -2, { lw: 0.8 }); poly(ctx, [q * 3.4, -4.6, q * 5.8, -8, q * 6, -3]); ctx.fillStyle = '#d83424'; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-7.4, -2.4); ctx.bezierCurveTo(-7, -6.6, 7, -6.6, 7.4, -2.4); ctx.bezierCurveTo(7.6, 2.6, 3, 4.6, 0, 8.6); ctx.bezierCurveTo(-3, 4.6, -7.6, 2.6, -7.4, -2.4); ctx.closePath(); body(ctx, '#fffaf0', -6, 9, { lo: 0.18, lw: 0.9 }); for (const q of [-1, 1]) { ctx.beginPath(); ctx.moveTo(q * 1.6, 0.6); ctx.quadraticCurveTo(q * 3.6, -2.8, q * 6, -2); ctx.quadraticCurveTo(q * 4.4, 0.8, q * 1.6, 0.6); ctx.fillStyle = '#d83424'; ctx.fill(); ctx.beginPath(); ctx.moveTo(q * 2.4, 0); ctx.quadraticCurveTo(q * 3.8, -1.8, q * 5.2, -1.6); stroke(ctx, '#1c0c10', 0.8); ctx.beginPath(); ctx.moveTo(q * 3, 3); ctx.lineTo(q * 5.4, 2.4); stroke(ctx, '#d83424', 0.7); } oval(ctx, 0, -3.8, 0.9, 1.5); ctx.fillStyle = '#d83424'; ctx.fill(); oval(ctx, 0, 6.4, 0.9, 0.7); ctx.fillStyle = '#1c0c10'; ctx.fill(); ctx.restore();
  }

  // 画面（HTML）で使う絵: 精霊の丸い絵
  const picMemo = {};
  function spiritImg(id) { if (!picMemo[id]) { const m = mk(40, 40, 4); spiritPic(m.g, id, 20, 20, 17); picMemo[id] = m.c.toDataURL(); } return picMemo[id]; }
  let titleF = 0;
  return { draw, tick, onFx, resetRoom, spiritImg, title: dim => drawTitle(ctx, titleF++, dim) };
}
