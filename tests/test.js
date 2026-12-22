// node tests/test.js [runs] — ボットで周回して、詰まり・例外・進み具合を調べる
import { newRun, step, summary, AREAS } from '../src/sim.js';
import { makeBot } from './bot.js';

const N = +process.argv[2] || 40;
let ng = 0;
const NG = (...a) => { ng++; console.log('NG', ...a); };
function rng(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }

const METAS = {
  '強化なし': {},
  '強化そこそこ': { hp: 2, atk: 2, cast: 1, revive: 1 },
  '強化いっぱい': { hp: 4, atk: 4, cast: 1, dash: 1, revive: 2, start: 1 },
  '強化いっぱい・誓い3つ': { hp: 4, atk: 4, cast: 1, dash: 1, revive: 2, start: 1, vows: { tough: true, fierce: true, swift: true } },
};
for (const [label, meta] of Object.entries(METAS)) {
  let wins = 0, deepIn = 0, deepWins = 0, roomsSum = 0, areaReach = [0, 0, 0, 0], bossDeaths = 0, timeSum = 0, bells = 0;
  const deathAt = {};
  for (let i = 0; i < N; i++) {
    const s = newRun(meta, 1000 + i * 7919);
    const bot = makeBot(rng(i + 1));
    let roomStart = 0, lastRoom = null;
    try {
      for (let f = 0; f < 60 * 60 * 40 && !s.over; f++) {
        const { inp, aim } = bot(s);
        step(s, inp, aim);
        if (s.room.kind === 'boss' && s.room.cleared && !(s.boss && s.boss.dead)) { NG(label, 'run', i, 'ボスが生きたまま部屋が片づいた', s.area); break; }
        if (s.room !== lastRoom) { lastRoom = s.room; roomStart = f; }
        if (f - roomStart > 60 * 60 * 3) { NG(label, 'run', i, '部屋で3分詰まった', s.area, s.roomNo, s.room.kind, 'enemies', s.enemies.filter(e => !e.dead).map(e => e.id + '@' + Math.round(e.x) + ',' + Math.round(e.y)).join(' '), 'cleared', s.room.cleared, 'open', s.room.open, 'taken', s.room.rewardTaken, 'picks', s.picks.map(k => k.kind).join(','), 'p', Math.round(s.p.x), Math.round(s.p.y)); break; }
        if (!Number.isFinite(s.p.x) || !Number.isFinite(s.p.y)) { NG('NaN'); break; }
        for (const e of s.enemies) if (!Number.isFinite(e.x) || !Number.isFinite(e.hp)) { NG('enemy NaN', e.id); break; }
      }
    } catch (e) { NG(label, 'exception', e.stack); }
    const sm = summary(s);
    if (s.over === 'win' && !s.deep) wins++;
    if (s.deep) { deepIn++; if (s.deepWin) deepWins++; }
    roomsSum += sm.rooms; timeSum += sm.time; bells += sm.bells;
    areaReach[s.area]++;
    if (s.over === 'dead') { const key = `${s.area + 1}-${s.roomNo + 1}${s.room.kind === 'boss' ? '(主)' : ''}`; deathAt[key] = (deathAt[key] || 0) + 1; if (s.room.kind === 'boss') bossDeaths++; }
  }
  console.log(`${label}: 踏破 ${wins + deepIn}/${N}（奥の院へ ${deepIn}・抜けた ${deepWins}）  平均部屋 ${(roomsSum / N).toFixed(1)}  平均時間 ${(timeSum / N / 60).toFixed(1)}分  平均鈴 ${(bells / N).toFixed(1)}  到達エリア ${areaReach.join('/')}  ボスで倒れた ${bossDeaths}`);
  console.log('   倒れた場所', Object.entries(deathAt).sort().map(([k, v]) => `${k}:${v}`).join(' '));
}
console.log(ng ? `\n${ng} NG` : '\nall OK');
await import('./jar.mjs'); // 壺
await import('./neck.mjs'); // ろくろ首
await import('./kage.mjs'); // 影法師
await import('./toro.mjs'); // 石灯籠
await import('./mikiri.mjs'); // 見切り
await import('./spike.mjs'); // 針の床
await import('./wheel.mjs'); // 輪入道
await import('./nuri.mjs'); // 塗壁
await import('./render-smoke.mjs'); // 描画が止まらないか（偽の canvas）
process.exit(ng || process.exitCode ? 1 : 0);
