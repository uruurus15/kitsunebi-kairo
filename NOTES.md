# NOTES（作業メモ）

- 公開: https://uruurus15.github.io/kitsunebi-kairo/ （repo uruurus15/kitsunebi-kairo、main / ルート）
- 版の更新: `node tools/bump.mjs 2026.12.20b`（version.js と index.html の ?v= / import map）
- テスト: `node tests/test.js 20` … ボット（tests/bot.js）で 強化なし/そこそこ/いっぱい を各N回。
  詰まり3分・NaN・例外・「ボスが生きたまま部屋が片づいた」を NG にする。
- 2026.12.20a の目安（30回）: 強化なし 踏破 3/30（多くは1面の主で倒れる）、そこそこ 25/30、いっぱい 30/30。
- ブラウザ確認: Workspace/.claude/launch.json の "kitsunebi"（8782）。ペインが隠れていると rAF が止まるので、
  `window.__kb` と tests/bot.js を import して sim.step を JS で早送りし、スクショだけ撮る。
  `window.__kb.bot = s => ({input, aim})` を入れると本物のループの入力を差し替えられる。
- 直した罠: enterRoom で s.boss を消さないと、次の主の間で前の主の「倒れた」を拾って戦わずに片づいていた。
- 画面切り替え直後 450ms はボタンのクリックを無視（Space 押しっぱなしで倒れると「もう一度」が押されるため）。
- 2026.12.20c: 金色の妖（戦闘部屋にひとりまで、確率 10%+エリア×5%、体力 2.3 倍・攻撃 1.15 倍・速さ 1.1 倍、銭 4 倍+2・鈴 +2・小さい団子 15%）。半径は変えない（壁際の灯籠が届かなくなりボットが詰まった）。撃破の光の輪。
