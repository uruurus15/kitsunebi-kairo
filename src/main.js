// main.js — 画面の切り替え・ループ・保存
import { VW, VH } from './core.js';
import { newRun, step, chooseBoon, summary, AREAS, ROOMS_PER_AREA } from './sim.js';
import { ACH, checkAch } from './ach.js';
import { SPIRITS, SLOT_NAME, RARITY, BOSSES, META, REWARD_NAME, boonText, VOWS, vowMul, DUOS } from './data.js';
import { createRenderer } from './render.js';
import { readInput, readAim, onKey, bindMouse } from './input.js';
import * as audio from './audio.js';
import { VERSION } from './version.js';

const $ = id => document.getElementById(id);
const wrap = $('wrap'), canvas = $('game');
const R = createRenderer(canvas);
bindMouse(canvas, VW, VH);

let s = null, mode = 'title', acc = 0, lastT = 0, slowT = 0; // slowT: ボスを倒したあとのゆっくり（秒。画面の速さによらない）
let save = loadSave();
let lastBanner = null, lastBoss = null, boonSel = 0, boonShown = null, finished = false;
let autoBot = null; // 検証用（window.__kb.bot に関数を入れると自動で動く）

function loadSave() {
  const def = { bells: 0, lv: {}, runs: 0, wins: 0, best: null, vows: {} };
  try { return Object.assign(def, JSON.parse(localStorage.getItem('kitsunebi.save') || '{}')); } catch (e) { return def; }
}
function writeSave() { try { localStorage.setItem('kitsunebi.save', JSON.stringify(save)); } catch (e) { /* 無視 */ } }

// ---------- 画面の大きさ ----------
function fit() {
  const sc = Math.min(window.innerWidth / VW, window.innerHeight / VH);
  const k = sc >= 2 ? Math.floor(sc * 4) / 4 : sc;
  wrap.style.width = Math.floor(VW * k) + 'px'; wrap.style.height = Math.floor(VH * k) + 'px';
  wrap.style.setProperty('--k', k);
}
window.addEventListener('resize', fit); fit();

// ---------- 画面 ----------
const screens = ['title', 'shrine', 'howto', 'pause', 'result', 'ach'];
// 実績
let achQ = [], achBusy = false;
function achieve(c) {
  const got = checkAch(save, c);
  if (!got.length) return;
  writeSave();
  achQ.push(...got); if (!achBusy) popAch();
}
function popAch() {
  const a = achQ.shift(); if (!a) { achBusy = false; return; }
  achBusy = true;
  const el = $('achpop'); el.innerHTML = `<small>実績</small><b>${a.name}</b><i>${a.desc}</i>`;
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  audio.play('boon');
  setTimeout(popAch, 2600);
}
function buildAch() {
  const box = $('ach-list'); box.innerHTML = '';
  const have = save.ach || {};
  for (const a of ACH) {
    const d = document.createElement('div'); d.className = 'achrow' + (have[a.id] ? ' got' : '');
    d.innerHTML = `<b>${have[a.id] ? '★' : '☆'} ${a.name}</b><span>${a.desc}</span>`;
    box.appendChild(d);
  }
  $('ach-count').textContent = `${ACH.filter(a => have[a.id]).length} / ${ACH.length}`;
}
let shownAt = 0;
function show(name) {
  if (name !== mode) shownAt = performance.now();
  mode = name;
  for (const n of screens) $('scr-' + n).classList.toggle('on', n === name);
  $('hud').classList.toggle('on', name === 'play' || name === 'pause');
  if (name !== 'play') $('boon').classList.remove('on');
  const first = document.querySelector('#scr-' + name + ' button');
  if (first) first.focus({ preventScroll: true });
}
function click(id, fn) { $(id).addEventListener('click', () => { if (performance.now() - shownAt < 450) return; audio.unlock(); audio.play('click'); fn(); }); }

click('b-start', () => startRun());
click('b-shrine', () => openShrine('title'));
click('b-howto', () => show('howto'));
click('b-ach', () => { buildAch(); show('ach'); });
click('b-ach-back', () => show('title'));
if (checkAch(save).length) writeSave();
click('b-how-back', () => show('title'));
click('b-shrine-back', () => show(shrineFrom === 'result' ? 'result' : 'title'));
click('b-resume', () => show('play'));
click('b-giveup', () => { if (s && !s.over) { s.over = 'quit'; } show('play'); });
click('b-pause', () => { if (mode === 'play') show('pause'); });
click('b-again', () => startRun());
click('b-res-shrine', () => openShrine('result'));
click('b-res-title', () => show('title'));
for (const id of ['b-sound', 'b-sound2']) click(id, () => { audio.setOn(!audio.isOn()); soundLabel(); });
function soundLabel() { for (const id of ['b-sound', 'b-sound2']) $(id).textContent = '音：' + (audio.isOn() ? 'あり' : 'なし'); }
soundLabel();
$('ver').textContent = 'v' + VERSION;

function updateTitle() {
  const b = save.best;
  $('title-info').innerHTML = `手持ちの鈴 <b>${save.bells}</b>` + (save.runs ? `　挑戦 ${save.runs} 回・踏破 ${save.wins} 回` : '') + (vowMul(save.vows) > 1 ? `<br>誓い ${VOWS.filter(v => save.vows[v.id]).length} つ（鈴 ×${vowMul(save.vows).toFixed(2)}）` : '') + (b ? `<br>いちばん奥：${b.deepWin ? '奥の院を踏破' + (save.deepWins > 1 ? `（${save.deepWins}回）` : '') : b.win && b.area < 3 ? '本殿を踏破' : AREAS[b.area].name + ' ' + (b.roomNo + 1) + '部屋目'}` : '');
}

// ---------- 祠（ずっと残る強化） ----------
let shrineFrom = 'title';
function openShrine(from) { shrineFrom = from; renderShrine(); show('shrine'); }
function renderShrine() {
  $('shrine-bells').textContent = save.bells;
  const box = $('shrine-list'); box.innerHTML = '';
  for (const m of META) {
    const lv = save.lv[m.id] || 0, max = m.costs.length, cost = m.costs[lv];
    const row = document.createElement('div'); row.className = 'up';
    const dots = Array.from({ length: max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
    row.innerHTML = `<div class="nm">${m.name}<span class="dots">${dots}</span></div><div class="ds">${m.desc}</div>`;
    const b = document.createElement('button');
    if (lv >= max) { b.textContent = 'おさめ済み'; b.disabled = true; }
    else { b.textContent = `鈴 ${cost}`; b.disabled = save.bells < cost; }
    b.addEventListener('click', () => {
      audio.unlock();
      if (lv >= max || save.bells < cost) { audio.play('no'); return; }
      save.bells -= cost; save.lv[m.id] = lv + 1; writeSave(); audio.play('boon'); renderShrine(); achieve({});
      const btns = $('shrine-list').querySelectorAll('button'); const i = META.indexOf(m); if (btns[i]) btns[i].focus({ preventScroll: true });
    });
    row.appendChild(b); box.appendChild(row);
  }
  // 誓い
  const vb = $('vow-list'); vb.innerHTML = '';
  for (const v of VOWS) {
    const on = !!save.vows[v.id];
    const row = document.createElement('div'); row.className = 'up vow' + (on ? ' on' : '');
    row.innerHTML = `<div class="nm">${v.name}</div><div class="ds">${v.desc}・持ち帰る鈴 +${Math.round(v.bonus * 100)}%</div>`;
    const b = document.createElement('button'); b.textContent = on ? '誓っている' : '誓う';
    b.addEventListener('click', () => { audio.unlock(); save.vows[v.id] = !on; writeSave(); audio.play(on ? 'door' : 'boon'); renderShrine(); });
    row.appendChild(b); vb.appendChild(row);
  }
  $('vow-mul').textContent = '鈴 ×' + vowMul(save.vows).toFixed(2);
}

// ---------- 挑戦 ----------
function startRun() {
  audio.unlock();
  s = newRun(Object.assign({}, save.lv, { vows: save.vows }), (Date.now() ^ (Math.random() * 1e9)) >>> 0);
  lastBanner = null; lastBoss = null; boonShown = null; finished = false; acc = 0; slowT = 0;
  R.resetRoom(s);
  show('play');
  window.__kb.s = s;
}

function endRun() {
  finished = true;
  const sm = summary(s);
  save.runs++; if (s.over === 'win') save.wins++;
  const vm = vowMul(s.vows), vowBonus = Math.round(s.bells * (vm - 1));
  save.bells += s.bells + vowBonus; save.bellsTotal = (save.bellsTotal || 0) + s.bells + vowBonus;
  const score = b => b.deepWin ? 200 : b.win && b.area < 3 ? 99 : b.area >= 3 ? 100 + b.roomNo : b.area * 10 + b.roomNo;
  if (s.deepWin) save.deepWins = (save.deepWins || 0) + 1;
  const cur = { area: s.area, roomNo: s.roomNo, win: s.over === 'win', deepWin: !!s.deepWin };
  const deep = score(cur), prev = save.best ? score(save.best) : -1;
  let rec = false;
  if (deep > prev) { save.best = cur; rec = true; }
  writeSave();
  achieve({ area: s.area, win: s.over === 'win', kills: sm.kills, time: sm.time, duo: s.duo, boonLog: s.boonLog, vows: Object.values(s.vows || {}).filter(Boolean).length });
  const where = s.deepWin ? '奥の院の奥まで' : s.over === 'win' ? '本殿の奥まで（帰還）' : `${AREAS[s.area].name}・${s.room.kind === 'boss' ? 'ボスの間' : s.room.kind === 'shop' ? '店' : (s.roomNo + 1) + '部屋目'}`;
  const m = Math.floor(sm.time / 60), sec = Math.floor(sm.time % 60);
  $('res-body').innerHTML = `
    <div class="rtitle">${s.deepWin ? '奥の院を抜けた！' : s.over === 'win' ? '回廊を抜けた！' : s.over === 'quit' ? '引き返した' : '力尽きた…'}</div>
    <table>
      <tr><th>たどり着いた所</th><td>${where}</td></tr>
      <tr><th>くぐった部屋</th><td>${sm.rooms}</td></tr>
      <tr><th>倒した妖</th><td>${sm.kills}${sm.bestChain >= 3 ? `　<span class="dim">いちばんの連討 ${sm.bestChain}</span>` : ''}</td></tr>
      <tr><th>お守り</th><td>${sm.boons} 個</td></tr>
      <tr><th>かかった時間</th><td>${m}分${String(sec).padStart(2, '0')}秒</td></tr>
    </table>
    <div class="reward">鈴 <b>+${s.bells + vowBonus}</b>${vowBonus ? `（うち誓いの上乗せ +${vowBonus}）` : ''}（手持ち ${save.bells}）<br><small>鈴は祠に納めると、ずっと強くなれます</small></div>
    ${rec ? '<div class="newrec">いちばん奥まで進んだ！</div>' : ''}`;
  setTimeout(() => { if (finished && mode === 'play') show('result'); }, s.over === 'win' ? 1600 : 1100);
}

// ---------- お守りを選ぶ ----------
let boonAt = 0;
function showBoon() {
  const pend = s.pend;
  boonAt = performance.now();
  boonShown = pend; boonSel = 0;
  const sp = SPIRITS[pend.spirit];
  $('boon-title').innerHTML = `<img src="${R.spiritImg(pend.spirit)}" alt=""><span style="color:${sp.color}">${sp.name}</span>のお守り <small>— ${sp.word}</small>`;
  const box = $('boon-cards'); box.innerHTML = '';
  pend.opts.forEach((o, i) => {
    const rar = RARITY[o.rar];
    const cur = o.slot !== 'pas' && o.slot !== 'duo' && s.boons[o.slot];
    const duo = o.slot === 'duo' ? DUOS[o.duo] : null;
    const c = document.createElement('button'); c.className = 'card' + (duo ? ' duo' : ''); c.style.setProperty('--c', sp.color); c.style.setProperty('--r', rar.color);
    c.innerHTML = `<div class="key">${i + 1}</div><img class="sp" src="${R.spiritImg(pend.spirit)}" alt=""><div class="slot">${SLOT_NAME[o.slot]}</div><div class="rar">${duo ? duo.name : rar.name}</div>
      <div class="txt">${duo ? duo.text + '<br><small>（' + duo.elems.map(x => Object.values(SPIRITS).find(p => p.elem === x).name).join('＋') + '）</small>' : boonText(o.spirit, o.slot, rar.k)}</div>
      ${cur ? `<div class="cur">今：${SPIRITS[cur.spirit].name}の${SLOT_NAME[o.slot]}（${RARITY[cur.rar].name}）と入れ替え</div>` : o.slot === 'pas' ? '<div class="cur">加護は重ねがけできる</div>' : ''}`;
    c.addEventListener('click', () => pickBoon(i));
    c.addEventListener('mouseenter', () => { boonSel = i; markBoon(); });
    box.appendChild(c);
  });
  markBoon();
  $('boon').classList.add('on');
}
function markBoon() { [...$('boon-cards').children].forEach((c, i) => c.classList.toggle('sel', i === boonSel)); }
function pickBoon(i, force) {
  if (!s || !s.pend) return;
  if (!force && (boonShown !== s.pend || performance.now() - boonAt < 450)) return; // 連打のまま選んでしまわないように
  chooseBoon(s, i);
  for (const e of s.fx) handleFx(e);
  s.fx = [];
  $('boon').classList.remove('on'); boonShown = null;
}

// ---------- キー ----------
onKey((code, e) => {
  audio.unlock();
  if (mode === 'play' && s && s.pend) {
    if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') { pickBoon(+code.slice(5) - 1); return; }
    if (code === 'ArrowLeft' || code === 'KeyA' || code === 'PadLeft') { boonSel = (boonSel + 2) % 3; markBoon(); audio.play('click'); return; }
    if (code === 'ArrowRight' || code === 'KeyD' || code === 'PadRight') { boonSel = (boonSel + 1) % 3; markBoon(); audio.play('click'); return; }
    if (code === 'Enter' || code === 'KeyJ' || code === 'KeyZ' || code === 'PadOk') { pickBoon(boonSel); return; }
    return;
  }
  if (code === 'Escape' || code === 'Pause') {
    if (mode === 'play' && s && !s.over) show('pause');
    else if (mode === 'pause') show('play');
    else if (mode === 'howto') show('title');
    else if (mode === 'shrine') show(shrineFrom === 'result' ? 'result' : 'title');
    return;
  }
  if (mode !== 'play') {
    // メニューを矢印・パッドで動かす
    const scr = document.querySelector('.scr.on'); if (!scr) return;
    const btns = [...scr.querySelectorAll('button:not([disabled])')];
    const i = btns.indexOf(document.activeElement);
    if (code === 'ArrowDown' || code === 'PadDown' || code === 'ArrowRight' || code === 'PadRight') { (btns[(i + 1) % btns.length] || btns[0]).focus(); e && e.preventDefault(); }
    if (code === 'ArrowUp' || code === 'PadUp' || code === 'ArrowLeft' || code === 'PadLeft') { (btns[(i - 1 + btns.length) % btns.length] || btns[0]).focus(); e && e.preventDefault(); }
    if (code === 'PadOk' && document.activeElement && btns.includes(document.activeElement)) document.activeElement.click();
    if (code === 'PadBack') { const b = scr.querySelector('[data-back]'); if (b) b.click(); }
  }
});

// ---------- 演出 ----------
let msgT = 0;
function toast(t) { const m = $('msg'); m.textContent = t; m.classList.add('on'); msgT = 110; }
function banner(small, big) {
  const b = $('banner'); b.innerHTML = `<small>${small}</small><b>${big}</b>`;
  b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
}
function handleFx(e) {
  if (e.t === 'snd') { audio.play(e.n, e.v); return; }
  if (e.t === 'toast') { toast(e.text); return; }
  if (e.t === 'bossdie') slowT = 1.25;
  if (e.t === 'roomFin') slowT = Math.max(slowT, 0.5);
  R.onFx(s, e);
}

function hudUpdate() {
  const r = s.room;
  const label = r.kind === 'boss' ? 'ボスの間' : r.kind === 'shop' ? '店' : `${s.roomNo + 1} / ${ROOMS_PER_AREA}`;
  $('hud-area').textContent = `${AREAS[s.area].name}　${label}`;
  $('hud-gold').textContent = s.gold;
  $('hud-bells').textContent = s.bells;
  // お守り
  let html = '';
  for (const slot of ['atk', 'sp', 'dash', 'cast']) {
    const b = s.boons[slot];
    html += b ? `<span class="chip" style="--c:${SPIRITS[b.spirit].color};background-image:url(${R.spiritImg(b.spirit)})" title="${SPIRITS[b.spirit].name}の${SLOT_NAME[slot]}">${SLOT_NAME[slot][0]}${b.rar ? '<i>' + RARITY[b.rar].name + '</i>' : ''}</span>` : `<span class="chip off">${SLOT_NAME[slot][0]}</span>`;
  }
  for (const [el, v] of Object.entries(s.pas)) if (v) { const sp = Object.values(SPIRITS).find(x => x.elem === el); html += `<span class="chip pas" style="--c:${sp.color};background-image:url(${R.spiritImg(Object.keys(SPIRITS).find(k => SPIRITS[k] === sp))})" title="${sp.name}の加護">護<i>${v}</i></span>`; }
  if (s.p.stones) html += `<span class="chip stone" title="力の石">石<i>${s.p.stones}</i></span>`;
  for (const id of Object.keys(s.duo || {})) html += `<span class="chip duo" title="${DUOS[id].name}：${DUOS[id].text}">組</span>`;
  if (html !== hudUpdate.last) { $('hud-boons').innerHTML = html; hudUpdate.last = html; }
  // 店の案内
  let hint = '';
  if (r.kind === 'shop') {
    for (const it of r.shop) {
      if (it.sold || Math.hypot(s.p.x - it.x, s.p.y - it.y) > 20) continue;
      const nm = it.item === 'heal' ? '回復の団子（体力を半分回復）' : it.item === 'stone' ? '力の石（与えるダメージ +10%）' : it.item === 'hpUp' ? '長寿の札（最大体力 +12）' : it.item === 'kuji' ? `おみくじ（大吉ならお守り、凶なら……。あと ${3 - it.n} 回）` : `${SPIRITS[it.spirit].name}のお守り（3つから選ぶ）`;
      hint = `<b>E</b> または <b>攻撃</b>で買う：${nm}　${it.price}銭`;
    }
  } else if (r.open && r.rewardTaken && s.roomNo === 0 && s.area === 0 && r.t < 60 * 30) hint = '鳥居をくぐると次の部屋へ。上の印がその部屋のごほうび';
  else if (s.area === 0 && s.roomNo === 0 && !r.cleared && r.t < 60 * 8) hint = '<b>J</b>/左クリックで攻撃　<b>K</b>/右クリックで大技　<b>Space</b>でダッシュ　<b>L</b>で術';
  if (hint !== hudUpdate.hint) { $('hint').innerHTML = hint; $('hint').classList.toggle('on', !!hint); hudUpdate.hint = hint; }
}

// ---------- ループ ----------
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (t - lastT) / 1000 || 0); lastT = t;
  if (mode === 'play' && s) {
    if (!s.pend) {
      acc += slowT > 0 ? dt * (slowT > 0.75 ? 0.2 : 0.2 + (0.75 - slowT) / 0.75 * 0.8) : dt;
      if (slowT > 0) slowT = Math.max(0, slowT - dt);
      while (acc >= 1 / 60) {
        acc -= 1 / 60;
        let inp = readInput(), aim = readAim(s.p.x, s.p.y);
        if (autoBot) { const o = autoBot(s); inp = o.input; aim = o.aim; }
        step(s, inp, aim);
        for (const e of s.fx) handleFx(e);
        R.tick(s);
        if (s.pend) { acc = 0; break; }
      }
    } else { readInput(); acc = 0; }
    if (s.pend && boonShown !== s.pend) showBoon();
    if (s.banner && s.banner !== lastBanner) {
      lastBanner = s.banner;
      const b = s.banner;
      if (b.kind === 'shop') banner(b.area, '旅の店');
      else if (b.kind === 'boss') banner(b.area, '主の間');
      else banner(b.area, `${b.room + 1}の間`);
    }
    if (s.boss && s.boss !== lastBoss && s.boss.spawnT <= 0) { lastBoss = s.boss; const B = BOSSES[s.boss.id]; banner(B.sub, B.name); }
    if (s.over && !finished) endRun();
    R.draw(s);
    hudUpdate();
  } else if (mode === 'pause' && s) {
    readInput();
    R.draw(s);
  } else {
    readInput();
    if (mode === 'result' && s) R.draw(s);
    else R.title(mode !== 'title');
  }
  if (msgT > 0 && --msgT === 0) $('msg').classList.remove('on');
}

updateTitle();
show('title');
const _show = show;
window.__kb = { get s() { return s; }, set s(v) { s = v; }, set bot(f) { autoBot = f; }, pickBoon: i => pickBoon(i, true), startRun, show: _show, save: () => save, version: VERSION, frame: t => frame(t), fx: e => handleFx(e) };
// タイトルに戻るたびに表示を更新
for (const id of ['b-res-title', 'b-how-back', 'b-shrine-back']) $(id).addEventListener('click', updateTitle);
requestAnimationFrame(frame);
