// mikiri.mjs — 見切り: ダッシュの最中に弾をかわすと MIKIRI_T のあいだ斬りの傷が MIKIRI_K 倍。ダッシュ1回につき1度。ふつうに当たれば傷を受けて見切りにならない
import { newRun, step, spawnEnemy, hurtPlayer, MIKIRI_T, MIKIRI_K, K } from '../src/sim.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
function setup() {
  const s = newRun({}, 4242);
  for (let i = 0; i < 20; i++) step(s, 0, 0);
  s.enemies = []; s.bullets = []; s.room.waves = []; s.room.wave = 0;
  return s;
}
{ // ダッシュの最中に弾が当たる → 見切り、体力は減らない
  const s = setup(), p = s.p, hp = p.hp;
  step(s, K.DASH, 0); // ダッシュ開始
  s.bullets.push({ x: p.x, y: p.y, vx: 0, vy: 0, r: 3, dmg: 7, life: 30, kind: 'orb' });
  s.bullets.push({ x: p.x + 2, y: p.y, vx: 0, vy: 0, r: 3, dmg: 7, life: 30, kind: 'orb' });
  step(s, 0, 0);
  while (s.hitstop > 0 || p.dashT > 0) step(s, 0, 0);
  if (s.mikiris !== 1) NG('見切りの回数 ' + s.mikiris);
  if (!(p.mikiri > MIKIRI_T - 12)) NG('見切りの時間 ' + p.mikiri);
  if (p.hp !== hp) NG('見切りで傷を受けた');
  // 斬りの傷が増える: 同じ妖を見切りあり／なしで斬りくらべる
  const e = spawnEnemy(s, 'lantern', { x: p.x + 14, y: p.y }, 0); e.hp = e.maxHp = 9999; e.spawnT = 0;
  const hit = () => { const h0 = e.hp; p.face = 0; for (let i = 0; i < 20; i++) step(s, i === 0 ? K.ATK : 0, 0); return h0 - e.hp; };
  const withMk = hit(); p.mikiri = 0; const noMk = hit();
  if (!(withMk > noMk * (MIKIRI_K - 0.15))) NG(`傷が増えない ${withMk} / ${noMk}`);
}
{ // ダッシュしていなければ ふつうに当たる
  const s = setup(), p = s.p, hp = p.hp;
  p.inv = 0; hurtPlayer(s, 7, p.x, p.y, true);
  if (s.mikiris) NG('ダッシュしていないのに見切り');
  if (p.hp >= hp) NG('傷を受けない');
}
console.log(bad ? `mikiri ${bad} NG` : `mikiri OK（${MIKIRI_T} フレーム・×${MIKIRI_K}）`);
if (bad) process.exitCode = 1;
