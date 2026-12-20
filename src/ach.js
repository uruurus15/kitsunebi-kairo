// ach.js — 実績（save.ach に、取った時刻を残す）。c は一回の挑戦の結果（なければ記録だけで調べる）
import { META, SPIRITS } from './data.js';
const elems = c => new Set((c.boonLog || []).map(b => SPIRITS[b.spirit] && SPIRITS[b.spirit].elem)).size;
export const ACH = [
  { id: 'boss1', name: '竹林を越えて', desc: '最初のボスを倒す', test: (sv, c) => !!(c.area >= 1 || (sv.best && (sv.best.area >= 1 || sv.best.win))) },
  { id: 'win', name: '回廊を抜けた', desc: '本殿のボスを倒して回廊を抜ける', test: sv => (sv.wins || 0) > 0 },
  { id: 'deep', name: '月下の勝利', desc: '奥の院を抜ける', test: sv => (sv.deepWins || 0) > 0 },
  { id: 'deep3', name: '奥の院の常連', desc: '奥の院を 3 回抜ける', test: sv => (sv.deepWins || 0) >= 3 },
  { id: 'kills', name: '百鬼払い', desc: '一度の挑戦で妖を 150 体倒す', test: (sv, c) => (c.kills || 0) >= 150 },
  { id: 'duo', name: '精霊のなかよし', desc: '組み合わせのお守りをもらう', test: (sv, c) => !!(c.duo && Object.keys(c.duo).length) },
  { id: 'elems', name: '四つの縁', desc: '一度の挑戦で 4 つの精霊からお守りをもらう', test: (sv, c) => elems(c) >= 4 },
  { id: 'fast', name: '風のように', desc: '6 分以内に回廊を抜ける', test: (sv, c) => !!(c.win && c.time <= 360) },
  { id: 'vow', name: '誓いを立てて', desc: '誓いを立てて回廊を抜ける', test: (sv, c) => !!(c.win && c.vows >= 1) },
  { id: 'vow3', name: '三つの誓い', desc: '誓いを 3 つ立てて回廊を抜ける', test: (sv, c) => !!(c.win && c.vows >= 3) },
  { id: 'bells', name: '鈴の音', desc: '鈴を合わせて 1000 個持ち帰る', test: sv => (sv.bellsTotal || 0) >= 1000 },
  { id: 'shrine', name: '祠の守り手', desc: '祠の強化をすべて最後まで上げる', test: sv => META.every(m => ((sv.lv || {})[m.id] || 0) >= m.costs.length) },
];
export function checkAch(sv, c = {}) {
  sv.ach = sv.ach || {};
  const got = [];
  for (const a of ACH) if (!sv.ach[a.id] && a.test(sv, c)) { sv.ach[a.id] = Date.now(); got.push(a); }
  return got;
}
