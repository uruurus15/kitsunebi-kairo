// toro.mjs — 石灯籠: 2部屋目からの戦いの部屋に1〜2基。火が入ると近くの妖へ狐火を飛ばす。割れずに残る
import { newRun, step } from '../src/sim.js';
import { makeBot } from './bot.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
function rng(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
let rooms = 0, toros = 0, lit = 0, hits = 0, firstRoom = 0;
for (let i = 0; i < 6; i++) {
  const s = newRun({ hp: 2, atk: 2, cast: 1, revive: 1 }, 777 + i * 7919); const bot = makeBot(rng(i + 3)); let last = null;
  for (let f = 0; f < 60 * 60 * 8 && !s.over; f++) {
    step(s, ...Object.values(bot(s)));
    if (s.room !== last) { last = s.room; if (s.room.kind === 'combat') { const n = s.props.filter(o => o.toro).length; rooms++; toros += n; if (s.roomNo === 0 && n) firstRoom++; if (s.roomNo >= 1 && (n < 1 || n > 2)) NG('灯籠の数 ' + n); } }
    if (s.props && s.props.some(o => o.toro && o.dead)) NG('灯籠が割れた');
  }
  lit += s.toros || 0; hits += s.toroHits || 0;
}
if (firstRoom) NG('1部屋目に灯籠がある');
if (!lit) NG('火が入らない');
if (lit && !hits) NG('狐火を飛ばさない');
console.log(bad ? `toro ${bad} NG` : `toro OK（部屋 ${rooms}・灯籠 ${toros}・火が入った ${lit}・狐火 ${hits}）`);
if (bad) process.exitCode = 1;
