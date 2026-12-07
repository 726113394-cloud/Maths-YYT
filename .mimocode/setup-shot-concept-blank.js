/* 截图：概念题 · 填空题形态（点词卡填空） */
(function () {
  var g = document.querySelector('#ugrp [data-grp="concept"]');
  if (g) g.click();
  setTimeout(function () {
    var c = document.querySelector('#unitChips [data-unit="概念"]');
    if (c) c.click();
    setTimeout(function () {
      conceptShape = 'blank';
      saveConceptShape();
      renderShapeChips();
      render();
      var u = document.getElementById('unitToggle');
      if (u) u.click();
    }, 200);
  }, 100);
})();
