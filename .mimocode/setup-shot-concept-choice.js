/* 截图：概念题 · 选择题形态 */
(function () {
  var g = document.querySelector('#ugrp [data-grp="concept"]');
  if (g) g.click();
  setTimeout(function () {
    var c = document.querySelector('#unitChips [data-unit="概念"]');
    if (c) c.click();
    setTimeout(function () {
      var u = document.getElementById('unitToggle');
      if (u) u.click();
    }, 200);
  }, 100);
})();
