/* 截图：停在对战页（假装已连上、已开局），答对一题让进度条动起来 */
(function () {
  selectedUnits = ['除法'];
  syncUnitUI();
  document.getElementById('p2pBtn').click();
  p2p.themId = '五年级1号';
  p2p.phase = 'pick';
  p2pRender();
  p2pBegin('除法', 777001, false);
  /* 自己先答两题、对手也在答 */
  p2p.themScore = 10;
  p2p.themAnswers = 1;
  var cur = p2p.qs[p2p.idx];
  p2pAnswer(cur.answer);
  setTimeout(function () {
    if (!p2p || p2p.done) return;
    p2p.idx++;
    p2pRenderQ();
    var c2 = p2p.qs[p2p.idx];
    if (c2) p2pAnswer(c2.answer);
  }, 500);
})();
