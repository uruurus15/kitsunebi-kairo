// wheel.mjs — 輪入道: 斜めに転がって壁ではね返り、部屋から出ない。WHEEL_EVERY ごとに唸って（WHEEL_REV）主人公めがけて突っ込む
import { newRun, step, spawnEnemy, WHEEL_EVERY, WHEEL_REV } from '../src/sim.js';
import { RX0, RX1, RY0, RY1 } from '../src/core.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
const s = newRun({}, 9191);
for (let i = 0; i < 20; i++) step(s, 0, 0);
s.enemies = []; s.bullets = []; s.room.waves = []; s.room.wave = 0; s.room.obs = [];
const e = spawnEnemy(s, 'wanyudo', { x: 120, y: 100 }, 0);
const p = s.p; p.hp = p.maxHp = 9999;
let flips = 0, lastWa = null, revs = 0, rushes = 0, out = 0, closest = 1e9, prev = 'idle', rushStartD = 0, rushEndD = 0;
for (let f = 0; f < 60 * 20; f++) {
  p.x = 360; p.y = 200; p.inv = 999;
  step(s, 0, 0);
  if (e.dead) { NG('倒れた'); break; }
  if (e.x < RX0 + e.r - 0.5 || e.x > RX1 - e.r + 0.5 || e.y < RY0 + e.r - 0.5 || e.y > RY1 - e.r + 0.5) out++;
  if (e.state === 'idle' && lastWa != null && e.wa !== lastWa && prev === 'idle') flips++;
  if (e.state === 'rev' && prev !== 'rev') revs++;
  if (e.state === 'rush' && prev !== 'rush') { rushes++; rushStartD = Math.hypot(e.x - p.x, e.y - p.y); }
  if (e.state !== 'rush' && prev === 'rush') rushEndD = Math.min(rushEndD || 1e9, Math.hypot(e.x - p.x, e.y - p.y));
  lastWa = e.wa; prev = e.state;
}
if (out) NG('部屋の外に出た ' + out);
if (flips < 2) NG('はね返らない ' + flips);
if (revs < 2) NG('唸らない ' + revs);
if (rushes < 2) NG('突っ込まない ' + rushes);
console.log(bad ? `wheel ${bad} NG` : `wheel OK（はね返り ${flips}・突進 ${rushes}）`);
if (bad) process.exitCode = 1;
