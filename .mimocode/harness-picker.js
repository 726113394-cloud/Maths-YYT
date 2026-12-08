/* 选择练习内容（板块 → 单元 → 形式）自测：
   老师 2026-12-09：单元选择要像英语那边一样通俗明确，别把按钮挤成一片；
   概念/应用/图形这些题型要能分开练。 */
var out = [];
var ok = function (n, c, x) { out.push((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' :: ' + x : '')); };
var info = function (s) { out.push('INFO ' + s); };
var q = function (s) { return document.querySelector(s); };
var qa = function (s) { return [].slice.call(document.querySelectorAll(s)); };
var errs = [];
window.addEventListener('error', function (e) { errs.push('JSERROR ' + e.message + ' @' + e.lineno); });

try {
  /* ---------- 1. 弹窗开合 ---------- */
  var panel = q('#unitPanel'), mask = q('#pickMask');
  ok('选择器默认是收起的', !panel.classList.contains('open'));
  q('#unitToggle').click();
  ok('点「选择单元」弹出选择器', panel.classList.contains('open'));
  ok('背后有遮罩', mask.classList.contains('on'));
  ok('打开时页面不跟着滚', document.body.classList.contains('pick-open'));
  ok('分三段：哪类题 / 哪几个单元 / 出题形式',
    qa('#unitPanel .pick-sec').length === 3, qa('#unitPanel .pick-sec').length);
  ok('有 6 个题型板块', qa('#blockChips [data-block]').length === 6, qa('#blockChips [data-block]').length);
  ok('板块名对得上',
    BLOCKS.map(function (b) { return b.name; }).join('/') ===
    qa('#blockChips [data-block] b').map(function (e) { return e.textContent.replace(/^\S+\s/, ''); }).join('/'),
    qa('#blockChips [data-block] b').map(function (e) { return e.textContent; }).join(' / '));

  /* ---------- 2. 板块计数与真实题库一致 ---------- */
  var total = problemTemplates.length;
  var sum = BLOCKS.reduce(function (a, b) {
    return a + problemTemplates.filter(function (t) { return blockOf(t) === b.key; }).length;
  }, 0);
  ok('六个板块加起来正好是全部模板', sum === total, sum + ' vs ' + total);
  var conceptCnt = problemTemplates.filter(function (t) { return blockOf(t) === 'concept'; }).length;
  ok('概念板块里有 67 类（49 条概念题 + 18 条概念型）', conceptCnt === 67, conceptCnt);
  ok('应用板块里没有纯计算（归一/进一法那类）',
    problemTemplates.filter(function (t) { return blockOf(t) === 'applied'; })
      .every(function (t) { return t.unit !== '概念'; }));

  /* ---------- 3. 只留「概念」板块 ---------- */
  q('#unitAll').click();                       /* 先全选单元 */
  var beforeUnits = selectedUnits.length;
  ['calc', 'applied', 'shape', 'stats', 'explore'].forEach(function (k) {
    var b = q('#blockChips [data-block="' + k + '"]');
    if (b && b.classList.contains('on')) b.click();
  });
  ok('只留概念板块', blockSel.length === 1 && blockSel[0] === 'concept', blockSel.join(','));
  ok('单元被自动换成「有题的」（不会剩一堆空单元）', selectedUnits.length > 0 && selectedUnits.length <= beforeUnits,
    selectedUnits.length + ' vs ' + beforeUnits);
  var pool = poolTemplates();
  ok('这时候出的题全是概念类',
    pool.length > 0 && pool.every(function (t) { return blockOf(t) === 'concept'; }),
    pool.length + ' 类，非概念的 ' + pool.filter(function (t) { return blockOf(t) !== 'concept'; }).length);
  ok('概念板块里包含 49 条概念专项', pool.filter(function (t) { return t.unit === '概念'; }).length === 49,
    pool.filter(function (t) { return t.unit === '概念'; }).length);
  ok('顶栏标签写上了题型', (q('#unitLabel').textContent || '').indexOf('概念') >= 0,
    q('#unitLabel').textContent);

  /* ---------- 4. 只留「计算」板块 ---------- */
  /* 先打开计算，再关掉概念：只剩一类时点它会按「至少留一类」挡住，顺序不能反 */
  q('#blockChips [data-block="calc"]').click();
  q('#blockChips [data-block="concept"]').click();
  ok('换成只留计算板块', blockSel.length === 1 && blockSel[0] === 'calc', blockSel.join(','));
  ok('计算板块里没有概念题',
    poolTemplates().every(function (t) { return blockOf(t) === 'calc'; }),
    poolTemplates().filter(function (t) { return blockOf(t) !== 'calc'; }).length + ' 条混进来');
  ok('计算板块里有口算/竖式/脱式这几类',
    poolTemplates().filter(function (t) {
      return /口算|竖式|脱式|简便|验算/.test(t.kp);
    }).length >= 4);

  /* ---------- 5. 单元题量跟着板块变 ---------- */
  var divChip = null;
  q('#ugrp [data-grp="core"]') && q('#ugrp [data-grp="core"]').click();
  divChip = q('#unitChips [data-unit="除法"]');
  var calcCnt = countByUnit('除法');
  /* 同样先开应用再关计算（只剩一类时点不掉） */
  q('#blockChips [data-block="applied"]').click();
  q('#blockChips [data-block="calc"]').click();
  var applyCnt = countByUnit('除法');
  ok('同一个单元的题量会随板块变（除法的计算题和应用题分开数）',
    calcCnt > 0 && applyCnt > 0 && calcCnt !== applyCnt,
    '计算 ' + calcCnt + ' 类 / 应用 ' + applyCnt + ' 类');

  /* ---------- 6. 全选回来 ---------- */
  BLOCKS.forEach(function (b) {
    var el = q('#blockChips [data-block="' + b.key + '"]');
    if (el && !el.classList.contains('on')) el.click();
  });
  ok('六个板块又全开了', blockSel.length === 6, blockSel.length);
  q('#unitAll').click();
  ok('全选单元后题库最大', poolTemplates().length === problemTemplates.filter(function (t) {
    return formPicked(t) && blockOn(blockOf(t));
  }).length, poolTemplates().length);

  /* ---------- 7. 四种关闭方式 ---------- */
  q('#unitClose').click();
  ok('✕ 能关', !panel.classList.contains('open') && !mask.classList.contains('on'));
  q('#unitToggle').click();
  q('#pickGo').click();
  ok('「选好了，开始练」能关', !panel.classList.contains('open'));
  q('#unitToggle').click();
  mask.click();
  ok('点遮罩能关', !panel.classList.contains('open'));
  q('#unitToggle').click();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  ok('按 Esc 能关', !panel.classList.contains('open'));
  ok('关闭后页面恢复滚动', !document.body.classList.contains('pick-open'));

  /* ---------- 8. 选择被记住 ---------- */
  q('#blockChips [data-block="shape"]').click();     /* 关掉图形 */
  ok('板块选择写进了 localStorage',
    (function () {
      try {
        var raw = localStorage.getItem('math4a.blocks');
        return !!raw && raw.indexOf('shape') < 0;
      } catch (e) { return false; }
    })());
  q('#blockChips [data-block="shape"]').click();     /* 还原，别影响别的用例 */
} catch (e) {
  out.push('FAIL 脚本异常 :: ' + (e && e.message) + ' @ ' + (e && e.stack ? e.stack.split('\n')[1] : ''));
}
if (errs.length) out.push.apply(out, errs);
document.getElementById('__out').textContent = out.join('\n');
