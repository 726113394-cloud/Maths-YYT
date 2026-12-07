/* 截图：竖式对战 4 人横排（玩家1 已填完一道，打掉别人 20 血） */
(function () {
  vPkToggle();
  document.querySelector('.vp-cnt[data-n="4"]').click();
  /* 玩家1 把手上这道填完 → 打其他三人各 20 */
  var pl = vPk.players[0];
  var guard = 0;
  while (guard++ < 40) {
    var s = pl.p.slots[pl.st.idx];
    if (!s) break;
    vPkAnswer(0, s.opts.indexOf(s.ans));
    if (pl.done > 0) break;
  }
  /* 玩家2 填错一步，看起来像正在进行 */
  var p2 = vPk.players[1];
  var s2 = p2.p.slots[p2.st.idx];
  vPkAnswer(1, (s2.opts.indexOf(s2.ans) + 1) % s2.opts.length);
  /* 玩家3 也填对两格，进度不一 */
  var p3 = vPk.players[2];
  for (var k = 0; k < 2; k++) {
    var s3 = p3.p.slots[p3.st.idx];
    if (!s3) break;
    vPkAnswer(2, s3.opts.indexOf(s3.ans));
  }
  window.scrollTo(0, 0);
})();
