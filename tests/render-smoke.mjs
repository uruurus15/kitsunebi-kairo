// 描画の煙テスト: ボットで回廊を進めながら、偽の canvas に描いて止まらないかを見る
import { installDom, fakeCanvas } from './fakecanvas.mjs';
installDom();
const { createRenderer } = await import('../src/render.js');
const { newRun, step } = await import('../src/sim.js');
const { makeBot } = await import('./bot.js');
function rng(seed) { let x = seed; return () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; }; }
let ng = 0;
for (let i = 0; i < 8; i++) {
  const R = createRenderer(fakeCanvas());
  const s = newRun({ hp: 4, atk: 4, cast: 1, dash: 1, revive: 2, start: 1 }, 500 + i * 37); const bot = makeBot(rng(i + 3));
  try {
    for (let f = 0; f < 60 * 60 * 12 && !s.over; f++) {
      const { inp, aim } = bot(s); step(s, inp, aim);
      if (s.pend) { R.draw(s); s.pend = null; }
      if (R.tick) R.tick(s);
      if (f % 7 === 0) R.draw(s);
    }
    R.draw(s);
  } catch (e) { ng++; console.log('NG render run', i, e.stack.split('\n').slice(0, 3).join(' / ')); }
}
console.log(ng ? `${ng} NG` : 'render OK');
if (ng) process.exitCode = 1;
