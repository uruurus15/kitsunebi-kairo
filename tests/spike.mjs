// spike.mjs — 針の床: 3部屋目からの戦いの部屋に1〜2枚。針が立つと上の主人公に傷（ダッシュ中は平気）、浮かない妖に大きな傷、浮く妖・ボスは平気
import { newRun, step, SPK_P, SPK_UP, spkPhase, spkDmg, spkEDmg } from '../src/sim.js';
import { makeBot } from './bot.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
function rng(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
let rooms = 0, spikes = 0, early = 0, eHits = 0, pHurt = 0, sample = null;
for (let i = 0; i < 6; i++) {
  const s = newRun({ hp: 2, atk: 2, cast: 1, revive: 1 }, 555 + i * 7919); const bot = makeBot(rng(i + 5)); let last = null;
  for (let f = 0; f < 60 * 60 * 8 && !s.over; f++) {
    step(s, ...Object.values(bot(s)));
    if (s.room !== last) { last = s.room; if (s.room.kind === 'combat') { const n = s.spikes.length; rooms++; spikes += n; if (s.roomNo < 2 && n) early++; if (s.roomNo >= 2 && (n < 1 || n > 2)) NG('針の床の数 ' + n); if (n && !sample) sample = { seed: 555 + i * 7919, f }; } }
  }
  eHits += s.spkHits || 0; pHurt += s.spkHurt || 0;
}
if (early) NG('2部屋目までに針の床 ' + early);
if (!eHits) NG('妖に当たらない');
// 決まった場面: 針の床の上に主人公と妖を置いて、立つ瞬間まで進める
{
  let s = null;
  for (let i = 0; i < 6 && !s; i++) {
    const t = newRun({ hp: 2, atk: 2, cast: 1, revive: 1 }, 555 + i * 7919); const bot = makeBot(rng(i + 5));
    for (let f = 0; f < 60 * 60 * 8 && !t.over; f++) { step(t, ...Object.values(bot(t))); if (t.room.kind === 'combat' && t.spikes.length && t.room.t > 40) { s = t; break; } }
  }
  if (!s) NG('針の床のある部屋に着かない');
  else {
    const o = s.spikes[0], p = s.p;
    const hp0 = 999; p.hp = p.maxHp = hp0; p.inv = 0; p.dashT = 0;
    const foot = s.enemies.find(e => !e.dead && !e.isBoss && ['boar', 'kasa', 'samurai', 'kama', 'rokuro', 'summoner', 'bomber'].includes(e.id));
    const fl = s.enemies.find(e => !e.dead && e.id === 'wisp');
    for (let k = 0; k < 400 && spkPhase(s, o) !== SPK_UP - 1; k++) { step(s, 0, 0, 0, 0, 0, 0); p.hp = hp0; p.inv = 0; }
    p.x = o.x; p.y = o.y; p.inv = 0; p.dashT = 0; p.kx = p.ky = 0;
    const eh = foot ? (foot.x = o.x + 6, foot.y = o.y - 4, foot.stun = 99, foot.spawnT = 0, foot.hp = 999, foot.hp) : 0;
    const wh = fl ? (fl.x = o.x - 6, fl.y = o.y + 4, fl.spawnT = 0, fl.hp = 999, fl.hp) : 0;
    s.bullets = []; s.warns = [];
    step(s, 0, 0, 0, 0, 0, 0);
    if (p.hp !== hp0 - spkDmg(s)) NG(`主人公の傷 ${hp0 - p.hp}（${spkDmg(s)} のはず）`);
    if (foot && !(foot.hp < eh)) NG('歩く妖に当たらない');
    if (fl && fl.hp !== wh) NG('ひとだまに当たった');
  }
}
console.log(bad ? `spike ${bad} NG` : `spike OK（部屋 ${rooms}・針の床 ${spikes}・妖に ${eHits}・主人公に ${pHurt}）`);
if (bad) process.exitCode = 1;
