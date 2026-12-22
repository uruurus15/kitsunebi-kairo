// data.js — 敵・ボス・お守り・エリア・祠の強化（数値）

export const ENEMIES = {
  wisp:     { name: 'ひとだま', hp: 22, r: 6, speed: 0.75, dmg: 6, cost: 1, ai: 'chase', gold: 1 },
  boar:     { name: 'いのしし霊', hp: 42, r: 8, speed: 0.55, dmg: 10, cost: 2, ai: 'charge', gold: 2 },
  kasa:     { name: 'からかさ', hp: 30, r: 7, speed: 0.6, dmg: 7, cost: 2, ai: 'shooter', gold: 2 },
  lantern:  { name: '石灯籠', hp: 62, r: 9, speed: 0, dmg: 7, cost: 2, ai: 'turret', gold: 2, heavy: true },
  samurai:  { name: '影武者', hp: 58, r: 8, speed: 0.9, dmg: 12, cost: 3, ai: 'sword', gold: 3 },
  bomber:   { name: '爆ぜ玉', hp: 18, r: 6, speed: 1.35, dmg: 14, cost: 1.5, ai: 'bomber', gold: 1 },
  kama:     { name: '鎌鼬', hp: 30, r: 6, speed: 1.05, dmg: 11, cost: 2, ai: 'dasher', gold: 2 },
  wari:     { name: '分かれ火', hp: 44, r: 8, speed: 0.6, dmg: 8, cost: 2.5, ai: 'chase', gold: 2, split: 'wisp' },
  nuri:     { name: '塗壁', hp: 120, r: 11, speed: 0.4, dmg: 12, cost: 3.5, ai: 'wall', gold: 4, heavy: true, wall: true }, // 術の傷は NURI_CAST 倍。近いと体当たりで押し返す
  wanyudo:  { name: '輪入道', hp: 40, r: 8, speed: 1.0, dmg: 11, cost: 2.5, ai: 'wheel', gold: 2 },
  rokuro:   { name: 'ろくろ首', hp: 50, r: 8, speed: 0.5, dmg: 10, cost: 2.5, ai: 'neck', gold: 3 },
  kagebun:  { name: '影分身', hp: 34, r: 10, speed: 0.75, dmg: 9, cost: 0, ai: 'decoy', gold: 0 },
  summoner: { name: '呼び子', hp: 46, r: 7, speed: 0.55, dmg: 6, cost: 3, ai: 'summoner', gold: 3 },
};

export const BOSSES = {
  tengu: { name: '大天狗', sub: '竹林の参道の主', hp: 520, r: 13, dmg: 10 },
  gama: { name: '大ガマ', sub: '竹林の沼の主', hp: 760, r: 15, dmg: 13 },
  gasha: { name: 'がしゃ髑髏', sub: '夜の墓所の主', hp: 1000, r: 22, dmg: 14, heavy: true },
  kage: { name: '影法師', sub: '墓所の影に棲むもの', hp: 1150, r: 11, dmg: 14 },
  priest: { name: '宵闇の宮司', sub: '本殿の奥にいるもの', hp: 1350, r: 10, dmg: 12 },
  yoko: { name: '月下の妖狐', sub: '奥の院に棲むもの', hp: 2600, r: 12, dmg: 17 },
};

export const AREAS = [
  { name: '竹林の参道', theme: 'bamboo', enemies: ['wisp', 'boar', 'kasa', 'lantern', 'bomber'], boss: 'tengu', alt: 'gama', budget: [5, 7, 8, 10, 11], hpMul: 1, dmgMul: 1 },
  { name: '夜の墓所', theme: 'grave', enemies: ['wisp', 'boar', 'kasa', 'samurai', 'bomber', 'summoner', 'kama', 'wari', 'rokuro', 'wanyudo'], boss: 'gasha', alt: 'kage', budget: [9, 11, 12, 14, 15], hpMul: 1.5, dmgMul: 1.3 },
  { name: '宵闇の本殿', theme: 'shrine', enemies: ['samurai', 'bomber', 'summoner', 'lantern', 'kasa', 'boar', 'wisp', 'kama', 'wari', 'rokuro', 'wanyudo', 'nuri'], boss: 'priest', budget: [13, 15, 16, 18, 20], hpMul: 2.1, dmgMul: 1.6 },
  { name: '奥の院', theme: 'moon', deep: true, enemies: ['kama', 'samurai', 'bomber', 'summoner', 'kasa', 'boar', 'wisp', 'lantern', 'wari', 'rokuro', 'wanyudo', 'nuri'], boss: 'yoko', budget: [19, 21, 23, 25, 27], hpMul: 3.4, dmgMul: 2.4 },
];
export const BASE_AREAS = 3; // ここまでで踏破。奥の院は選んだ人だけ
export const ROOMS_PER_AREA = 7; // 0..4 戦闘, 5 店, 6 ボス

export const SPIRITS = {
  onibi: { name: '鬼火', elem: 'fire', color: '#ff8a3a', word: '燃やす火' },
  raicho: { name: '雷鳥', elem: 'thunder', color: '#ffe066', word: '飛び移る雷' },
  yuki: { name: '雪女', elem: 'frost', color: '#9fe8ff', word: '凍える冷気' },
  koma: { name: '狛犬', elem: 'guard', color: '#e8c890', word: '守りと力' },
  tsuki: { name: '月兎', elem: 'moon', color: '#d8c8ff', word: '満ちる月' },
  kamaitachi: { name: '鎌鼬', elem: 'wind', color: '#a8f0c8', word: '吹き抜ける風' },
};
export const SLOT_NAME = { atk: '攻撃', sp: '大技', dash: 'ダッシュ', cast: '術', pas: '加護', duo: '組み合わせ' };
// 組み合わせのお守り: 2つの精霊のお守りを両方持っていると、そのどちらかのお守りの選択肢に出ることがある
export const DUOS = {
  steam: { name: '湯けむり', elems: ['fire', 'frost'], text: '燃えていて凍えてもいる敵に、ダメージ 1.5倍' },
  raijin: { name: '雷神の盾', elems: ['thunder', 'guard'], text: '攻撃を受けると、まわりに雷が走る（40ダメージ）' },
  kagari: { name: '月の篝火', elems: ['fire', 'moon'], text: '燃えている敵を倒すと、体力が 2 回復' },
  itekaminari: { name: '凍て雷', elems: ['frost', 'thunder'], text: '凍えている敵への雷のダメージ 1.6倍' },
  kaenbo: { name: '火炎旋風', elems: ['wind', 'fire'], text: '燃えている敵への風のダメージ 2倍' },
  fubuki: { name: '吹雪', elems: ['wind', 'frost'], text: '風が当たった敵を凍えさせる' },
  fuurai: { name: '風雷', elems: ['wind', 'thunder'], text: '風が当たると、雷が近くの敵 1 体に飛ぶ（10ダメージ）' },
  kazamori: { name: '風の守り', elems: ['wind', 'guard'], text: 'ダッシュすると、まわりの敵の弾を吹き飛ばす' },
  tsukimamori: { name: '月の守り', elems: ['moon', 'guard'], text: '部屋を片づけるたびに、攻撃を1回防ぐ守りがつく' },
};
export const DUO_P = 0.4;
export const RARITY = [{ name: '並', k: 1, color: '#d8d0c0' }, { name: '上', k: 1.5, color: '#7fd0ff' }, { name: '極', k: 2, color: '#ffcf5a' }];

// お守りの説明（k は等級の倍率）
export function boonText(spirit, slot, k) {
  const e = SPIRITS[spirit].elem;
  const n = v => Math.round(v * k);
  const T = {
    fire: {
      atk: `攻撃が敵を燃やす（3秒間、毎秒 ${n(4)} の火傷）`,
      sp: `大技が燃え広がる（火傷 毎秒 ${n(6)}、大技 +20%）`,
      dash: `ダッシュの跡に火が残る（踏んだ敵に火傷 毎秒 ${n(5)}）`,
      cast: `術が爆ぜて周りを燃やす（爆発 ${n(16)} ＋火傷）`,
      pas: `燃えている敵へのダメージ +${n(25)}%`,
    },
    thunder: {
      atk: `攻撃の雷が近くの敵 ${1 + Math.floor(k)} 体に飛ぶ（${n(6)} ダメージ）`,
      sp: `大技で雷が落ちる（周りの敵に ${n(18)}）`,
      dash: `ダッシュの始めに雷撃（周りの敵に ${n(14)}）`,
      cast: `術が当たると雷が ${2 + Math.floor(k)} 体に飛ぶ（${n(12)}）`,
      pas: `攻撃と大技が ${n(12)}% 速くなる`,
    },
    frost: {
      atk: `攻撃で敵を凍えさせる（2秒 遅くなる・受けるダメージ +${n(15)}%）`,
      sp: `大技で冷気が広がる（凍えさせ、大技 +${n(15)}%）`,
      dash: `ダッシュの終わりに冷気（周りを凍えさせ ${n(8)} ダメージ）`,
      cast: `術が氷の爆発になる（${n(20)} ＋凍え）`,
      pas: `受けるダメージ -${n(12)}%`,
    },
    guard: {
      atk: `攻撃 +${n(30)}%、敵を強く押し返す`,
      sp: `大技 +${n(45)}%`,
      dash: `ダッシュ後、1回だけ攻撃を防ぐ盾をまとう`,
      cast: `術が大きくなり +${n(50)}%`,
      pas: `最大体力 +${n(15)}（すぐに回復）`,
    },
    moon: {
      atk: `攻撃 +${n(20)}%、とどめを刺すと体力 +${n(3)}`,
      sp: `大技 +${n(20)}%、当たった敵1体ごとに体力 +${n(1)}（5体まで）`,
      dash: `ダッシュのあと1.5秒、与えるダメージ +${n(30)}%`,
      cast: `術が敵を貫いて飛ぶ（術 +${n(20)}%）`,
      pas: `部屋を祓うたびに体力 +${n(8)}`,
    },
    wind: {
      atk: `3段目の攻撃で風の刃が飛ぶ（${n(14)} ダメージ、敵を貫く）`,
      sp: `大技の輪が広がり、敵を吹き飛ばす（大技 +${n(10)}%）`,
      dash: `ダッシュで触れた敵を切り裂く（${n(12)} ダメージ）`,
      cast: `術が 3 方向に分かれて飛ぶ（1発 ${n(55)}%）`,
      pas: `動きが ${n(10)}% 速く、ダッシュの回復も速くなる`,
    },
  };
  return T[e][slot];
}

export const META = [
  { id: 'hp', name: '体力の注連縄', desc: '最大体力 +10', costs: [20, 40, 70, 110] },
  { id: 'atk', name: '研ぎ石の鈴', desc: '与えるダメージ +8%', costs: [25, 50, 90, 140] },
  { id: 'cast', name: '狐火の壺', desc: '術の弾 +1', costs: [60] },
  { id: 'dash', name: '風切りの羽', desc: 'ダッシュ回数 +1', costs: [80] },
  { id: 'revive', name: '身代わり人形', desc: '倒れたとき一度だけ起き上がる', costs: [60, 150] },
  { id: 'start', name: '旅立ちのお守り', desc: '最初にお守りを1つ選べる', costs: [100] },
];

// 誓い: 妖を強くするかわりに、持ち帰る鈴が増える
export const VOWS = [
  { id: 'tough', name: '堅き妖の誓い', desc: '妖の体力 +35%', bonus: 0.3 },
  { id: 'fierce', name: '荒ぶる妖の誓い', desc: '妖の攻撃 +40%', bonus: 0.3 },
  { id: 'swift', name: '疾き妖の誓い', desc: '妖の動きと弾が 20% 速い', bonus: 0.25 },
];
export const vowMul = vows => 1 + VOWS.reduce((a, v) => a + (vows && vows[v.id] ? v.bonus : 0), 0);

export const REWARD_NAME = { boon: 'お守り', gold: '銭', heal: '回復の団子', stone: '力の石', bells: '鈴', tsuzura: '葛籠（開けるまで中身はわからない）' };
