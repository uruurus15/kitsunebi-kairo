// nuri.mjs — 塗壁: 術の傷は NURI_CAST 倍、斬りはふつう。近いとのけぞって（予兆の輪）から体当たりで、滑るように押し返す
import { newRun, step, spawnEnemy, NURI_CAST, K } from '../src/sim.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
function setup() { const s = newRun({}, 5151); for (let i = 0; i < 20; i++) step(s, 0, 0); s.enemies = []; s.bullets = []; s.room.waves = []; s.room.wave = 0; s.room.obs = []; s.props = []; return s; }
function loss(id, how) { // 術の弾ひとつ／斬りひとつで減る体力
  const s = setup(), p = s.p; p.inv = 999;
  const e = spawnEnemy(s, id, { x: p.x + 16, y: p.y }, 0); e.hp = e.maxHp = 9999; e.t = 0;
  if (how === 'cast') { s.shots.push({ x: e.x, y: e.y, vx: 0, vy: 0, r: 4, dmg: 80, life: 3 }); step(s, 0, 0); }
  else { step(s, K.ATK, 0); for (let i = 0; i < 14; i++) step(s, 0, 0); }
  return 9999 - e.hp;
}
const cn = loss('nuri', 'cast'), cs = loss('samurai', 'cast'), an = loss('nuri', 'atk'), as = loss('samurai', 'atk');
if (!(cs > 0) || Math.abs(cn / cs - NURI_CAST) > 0.05) NG(`術の傷 ${cn} / ${cs}`);
if (!(as > 0) || an !== as) NG(`斬りの傷 ${an} / ${as}`);
let far = 0, jump = 0;
{ const s = setup(), p = s.p; p.hp = p.maxHp = 9999; p.x = 240; p.y = 150;
  const e = spawnEnemy(s, 'nuri', { x: 270, y: 150 }, 0); e.t = 100;
  let leaned = false; const x0 = p.x;
  for (let i = 0; i < 80; i++) { const x = p.x; step(s, 0, 0); if (e.state === 'lean') leaned = true; jump = Math.max(jump, Math.abs(p.x - x)); far = Math.max(far, x0 - p.x); }
  if (!leaned) NG('のけぞらない');
  if (far < 15) NG('押し返さない ' + far);
  if (jump > 6) NG('とびすぎ ' + jump);
}
console.log(bad ? `nuri ${bad} NG` : `nuri OK（術 ${cs}→${cn}・斬り ${an}・押し返し ${far.toFixed(0)}px）`);
if (bad) process.exitCode = 1;
