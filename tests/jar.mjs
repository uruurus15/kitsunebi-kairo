// jar.mjs — 壺: 戦いの部屋に2〜4個、壁や柱に重ならない、斬ると割れて中身が出る
import { newRun, step } from '../src/sim.js';
import { K, blocked } from '../src/core.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
let rooms = 0, jars = 0, broke = 0;
for (let seed = 1; seed <= 30; seed++) {
  const s = newRun({}, seed);
  for (let i = 0; i < 3; i++) step(s, 0, 0);
  if (s.room.kind !== 'combat') continue;
  rooms++;
  const n = s.props.length; jars += n;
  if (n < 2 || n > 4) NG(`seed ${seed} 壺の数 ${n}`);
  for (const o of s.props) if (blocked(s, o.x, o.y, o.r)) NG(`seed ${seed} 壺が柱に重なる`);
  // いちばん近い壺の左に立って、右を向いて斬る
  const o = s.props[0], p = s.p;
  p.x = o.x - 16; p.y = o.y; s.enemies = []; s.room.waves = [];
  const gold0 = s.gold, hp0 = s.p.hp; s.p.hp = Math.max(1, s.p.hp - 20); const hpLow = s.p.hp;
  for (let i = 0; i < 30 && !o.dead; i++) step(s, i % 2 ? 0 : K.ATK, 0);
  if (!o.dead) { NG(`seed ${seed} 斬っても割れない`); continue; }
  broke++;
  const coinOut = s.gold > gold0 || s.picks.some(k => k.kind === 'coin'), healOut = s.p.hp > hpLow || s.picks.some(k => k.kind === 'heal');
  if ((o.drop === 'coin' && !coinOut) || (o.drop === 'heal' && !healOut)) NG(`seed ${seed} 中身が出ない`);
}
if (rooms < 10) NG('戦いの部屋が少ない ' + rooms);
console.log(bad ? `jar ${bad} NG` : `jar OK（部屋 ${rooms}・壺 ${jars}・割った ${broke}）`);
if (bad) process.exitCode = 1;
