// neck.mjs — ろくろ首: 間合いをとって予兆の線を出し、首を伸ばして噛みつく。墓所から先にだけ出る
import { newRun, step, spawnEnemy, AREAS } from '../src/sim.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
if (AREAS[0].enemies.includes('rokuro')) NG('竹林にろくろ首が出る');
if (!AREAS[1].enemies.includes('rokuro')) NG('墓所にろくろ首が出ない');
const s = newRun({}, 5);
for (let i = 0; i < 3; i++) step(s, 0, 0);
s.enemies = []; s.room.waves = []; s.warns = [];
const p = s.p; p.inv = 0;
spawnEnemy(s, 'rokuro', { x: p.x + 90, y: p.y }, 1);
const e = s.enemies[s.enemies.length - 1], hp0 = p.hp;
let aimed = false, necked = false, hitAt = -1;
for (let i = 0; i < 500; i++) {
  step(s, 0, 0);
  if (e.state === 'aim') aimed = true;
  if (e.state === 'neck') necked = true;
  if (p.hp < hp0 && hitAt < 0) hitAt = i;
  if (necked && hitAt >= 0) break;
}
if (!aimed) NG('予兆を出さない');
if (!necked) NG('首を伸ばさない');
if (hitAt < 0) NG('立ち止まっていても噛まれない');
if (Math.hypot(e.x - p.x, e.y - p.y) < 40) NG('間合いをとらない');
console.log(bad ? `neck ${bad} NG` : `neck OK（${hitAt} フレームで噛まれた）`);
if (bad) process.exitCode = 1;
