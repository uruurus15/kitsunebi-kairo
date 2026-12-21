// kage.mjs — 夜の墓所のもうひとりの主「影法師」: ボットで がしゃ髑髏 と比べて、勝てる割合が極端に違わないか
import { newRun, step } from '../src/sim.js';
import { makeBot } from './bot.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
function rng(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
const N = +process.argv[2] || 24;
function trial(alt) {
  let met = 0, won = 0, seen = new Set(), dmgTaken = 0, decoys = 0;
  for (let i = 0; i < N; i++) {
    const s = newRun({ hp: 2, atk: 2, cast: 1, revive: 1 }, 5000 + i * 7919); s.alts = { 1: alt };
    const bot = makeBot(rng(i + 11)); let inBoss = false, hp0 = 0;
    for (let f = 0; f < 60 * 60 * 30 && !s.over; f++) {
      const { inp, aim } = bot(s); step(s, inp, aim);
      if (s.area === 1 && s.room.kind === 'boss' && s.boss && !inBoss) { inBoss = true; met++; hp0 = s.p.hp; seen.add(s.boss.id); }
      if (inBoss && s.enemies.some(e => e.id === 'kagebun' && !e.dead)) decoys++;
      if (inBoss && s.boss && s.boss.dead) { won++; dmgTaken += Math.max(0, hp0 - s.p.hp); break; }
      if (s.area > 1) break;
    }
  }
  return { met, won, seen: [...seen], avgDmg: won ? Math.round(dmgTaken / won) : 0, decoys };
}
const k = trial(true), g = trial(false);
console.log(`影法師 ${k.won}/${k.met}（平均被ダメージ ${k.avgDmg}）・がしゃ髑髏 ${g.won}/${g.met}（${g.avgDmg}）`);
if (!k.seen.includes('kage') || k.seen.length !== 1) NG('影法師が出ない ' + k.seen);
if (!g.seen.includes('gasha')) NG('がしゃ髑髏が出ない');
if (k.met >= 6 && k.won / k.met < 0.4) NG('影法師が強すぎる');
if (!k.decoys) NG('影分身を出さない');
console.log(bad ? `kage ${bad} NG` : 'kage OK');
if (bad) process.exitCode = 1;
