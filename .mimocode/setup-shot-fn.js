/* 截图：功能面板打开 */
(function () {
  var all = document.getElementById('emptyAll');
  if (all) all.click();
  setTimeout(function () {
    var b = document.getElementById('fnToggle');
    if (b) b.click();
  }, 300);
})();
