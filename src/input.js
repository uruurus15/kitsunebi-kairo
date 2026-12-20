// input.js — キーボード・マウス（狙い）・ゲームパッドをビット列にまとめる
import { K } from './core.js';

const KEYMAP = {
  ArrowLeft: K.L, ArrowRight: K.R, ArrowUp: K.U, ArrowDown: K.D,
  KeyA: K.L, KeyD: K.R, KeyW: K.U, KeyS: K.D,
  KeyJ: K.ATK, KeyZ: K.ATK,
  KeyK: K.SP, KeyX: K.SP,
  Space: K.DASH, ShiftLeft: K.DASH, ShiftRight: K.DASH,
  KeyL: K.CAST, KeyQ: K.CAST, KeyC: K.CAST,
  KeyE: K.USE, KeyF: K.USE,
};
const held = new Set();
const KEY_AIM_CODES = new Set(['KeyJ', 'KeyK', 'KeyL', 'KeyZ', 'KeyX', 'KeyC']);
const tapped = new Set(); // 次の読み取りまでに押して離したキーも1回は届ける
let mouseBits = 0, padPrev = 0;
let mouse = null; // {x,y} 内部解像度の座標
let mouseActive = false, lastMouseMove = 0;
let padAim = null;
const listeners = [];

export function onKey(fn) { listeners.push(fn); }
function emit(code, e) { for (const fn of listeners) fn(code, e); }

window.addEventListener('keydown', e => {
  if (e.repeat) { if (KEYMAP[e.code] !== undefined || e.code === 'Escape') e.preventDefault(); return; }
  held.add(e.code); tapped.add(e.code);
  if (KEY_AIM_CODES.has(e.code)) mouseActive = false; // キーボードの攻撃キー → 進む方向に狙う
  emit(e.code, e);
  if (KEYMAP[e.code] !== undefined || e.code === 'Escape' || e.code === 'Enter') e.preventDefault();
});
window.addEventListener('keyup', e => { held.delete(e.code); });
window.addEventListener('blur', () => { held.clear(); mouseBits = 0; });

export function bindMouse(canvas, VW, VH) {
  const pos = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * VW, y: (e.clientY - r.top) / r.height * VH }; };
  canvas.addEventListener('mousemove', e => {
    const q = pos(e);
    // ほんの少しの揺れや画面切り替えの合成イベントでは切り替えない
    if (mouse && Math.hypot(q.x - mouse.x, q.y - mouse.y) > 3) mouseActive = true;
    mouse = q; lastMouseMove = performance.now();
  });
  canvas.addEventListener('mousedown', e => {
    mouse = pos(e); mouseActive = true;
    if (e.button === 0) mouseBits |= K.ATK;
    if (e.button === 2) mouseBits |= K.SP;
    emit('Mouse' + e.button, e);
  });
  window.addEventListener('mouseup', e => { if (e.button === 0) mouseBits &= ~K.ATK; if (e.button === 2) mouseBits &= ~K.SP; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('mouseleave', () => { mouseActive = false; });
}

export function readInput() {
  let b = 0;
  for (const c of held) if (KEYMAP[c] !== undefined) b |= KEYMAP[c];
  for (const c of tapped) if (KEYMAP[c] !== undefined) b |= KEYMAP[c];
  tapped.clear();
  return b | mouseBits | pollPad();
}

// 狙う向き: パッドの右スティック → マウス（最後に使ったのがマウスのとき）→ なし（移動方向）
export function readAim(px, py) {
  if (padAim !== null) return padAim;
  if (mouseActive && mouse) return Math.atan2(mouse.y - py, mouse.x - px);
  return null;
}
export function setMouseAim(v) { mouseActive = v; }

// ゲームパッド: 左スティック移動、右スティック狙い、X=攻撃 Y=大技 A/RB=ダッシュ B/LB=術 RT=使う START=ポーズ
function pollPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let b = 0; padAim = null;
  for (const p of pads) {
    if (!p || p.mapping !== 'standard') continue; // マイク付きスピーカーなどがパッドとして見えることがある
    const bt = i => p.buttons[i] && p.buttons[i].pressed;
    const ax = p.axes || [];
    if (bt(14) || ax[0] < -0.35) b |= K.L;
    if (bt(15) || ax[0] > 0.35) b |= K.R;
    if (bt(12) || ax[1] < -0.35) b |= K.U;
    if (bt(13) || ax[1] > 0.35) b |= K.D;
    if (bt(2)) b |= K.ATK;
    if (bt(3)) b |= K.SP;
    if (bt(0) || bt(5)) b |= K.DASH;
    if (bt(1) || bt(4)) b |= K.CAST;
    if (bt(7) || bt(6)) b |= K.USE;
    if (Math.hypot(ax[2] || 0, ax[3] || 0) > 0.45) padAim = Math.atan2(ax[3], ax[2]);
    if (bt(9) && !(padPrev & 0x1000)) emit('Pause', null);
    b |= bt(9) ? 0x1000 : 0;
  }
  const pressed = b & ~padPrev;
  if (pressed & K.U) emit('PadUp', null);
  if (pressed & K.D) emit('PadDown', null);
  if (pressed & K.L) emit('PadLeft', null);
  if (pressed & K.R) emit('PadRight', null);
  if (pressed & (K.DASH | K.ATK)) emit('PadOk', null);
  if (pressed & K.CAST) emit('PadBack', null);
  padPrev = b;
  return b & 0xfff;
}
