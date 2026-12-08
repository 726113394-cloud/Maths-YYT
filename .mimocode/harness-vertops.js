/* 竖式四则运算自测（竖式练习台）：
   1) 四种运算都在、档位跟着运算换
   2) 加减乘的数字对不对（生成 300 题按位核对，不靠肉眼）
   3) 每一步的选项里一定含正确答案、四个选项互不相同
   4) 一步步点对能把整道竖式填完，结论与验算文案对得上
   5) 除法那条老路没被破坏 */
var out = [];
var ok = function (n, c, x) { out.push((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' :: ' + x : '')); };
var info = function (s) { out.push('INFO ' + s); };
var q = function (s) { return document.querySelector(s); };
var qa = function (s) { return [].slice.call(document.querySelectorAll(s)); };
var errs = [];
window.addEventListener('error', function (e) { errs.push('JSERROR ' + e.message + ' @' + e.lineno); });

try {
  /* ---------- 1. 四种运算与档位 ---------- */
  ok('有四种运算', VERT_OPS.length === 4, VERT_OPS.map(o => o.name).join('/'));
  ok('每种运算都有自己的档位',
    VERT_OPS.every(o => o.levels && o.levels.length >= 3),
    VERT_OPS.map(o => o.name + ':' + o.levels.length).join(' '));
  vertRenderLevels();
  ok('运算按钮渲染出来了', qa('#vLevels .v-op').length === 4, qa('#vLevels .v-op').length);
  ok('档位按钮跟着当前运算走',
    qa('#vLevels .v-lv').length === vertOpDef().levels.length,
    qa('#vLevels .v-lv').length);

  /* ---------- 2. 加减乘的数值与格子 ---------- */
  var bad = [];
  VERT_OPS.filter(o => o.key !== 'div').forEach(function (op) {
    op.levels.forEach(function (lv) {
      for (var i = 0; i < 25; i++) {
        var p = vertMakeCol(op.key, lv.key);
        var want = op.key === 'add' ? p.top + p.bottom
          : op.key === 'sub' ? p.top - p.bottom
          : p.top * p.bottom;
        if (String(want) !== String(p.ans)) bad.push(op.key + lv.key + ': ' + p.top + ',' + p.bottom);
        /* 答案行的每一位都要有一步，且步里的数字拼起来就是答案 */
        var plan = vertColPlan(p);
        var ansLine = plan.lines[plan.lines.length - 1];
        var digits = p.slots.filter(function (sl) { return sl.cells[0].r === ansLine.r; })
          .map(function (sl) { return sl.ans; }).reverse().join('');
        if (digits !== String(p.ans)) bad.push('位对不上 ' + op.key + ': ' + digits + ' vs ' + p.ans);
        /* 减法不能出负数 */
        if (op.key === 'sub' && p.top < p.bottom) bad.push('减法出负数: ' + p.top + '-' + p.bottom);
      }
    });
  });
  ok('加减乘 300 题数值全对、答案位一个不差', bad.length === 0, bad.slice(0, 3).join(' | '));

  /* ---------- 3. 选项质量 ---------- */
  var optBad = [];
  VERT_OPS.filter(o => o.key !== 'div').forEach(function (op) {
    var p = vertMakeCol(op.key, op.levels[0].key);
    p.slots.forEach(function (sl) {
      if (new Set(sl.opts.map(String)).size !== sl.opts.length) optBad.push(op.key + ' 重复选项');
      if (sl.opts.indexOf(sl.ans) < 0) optBad.push(op.key + ' 选项里没有正确答案');
      if (sl.opts.length !== 4) optBad.push(op.key + ' 选项不是 4 个: ' + sl.opts.length);
    });
  });
  ok('每一步 4 个选项互不相同、必含正确答案', optBad.length === 0, optBad.slice(0, 3).join(' | '));

  /* ---------- 4. 一题点到底（走真实答题入口） ---------- */
  var solvedAll = true, detail = [];
  [['add', 1], ['add', 3], ['sub', 2], ['mul', 1], ['mul', 3]].forEach(function (pair) {
    vertOp = pair[0];
    vertLevel = pair[1];
    LS.set('vertOp', vertOp); LS.set('vertLevel', vertLevel);
    vertRenderLevels();
    vertNewQuestion();
    var p = vertQ;
    var guard = 0;
    while (!p.st.solved && guard++ < 40) {
      var sl = p.slots[p.st.idx];
      if (!sl) break;
      var at = sl.opts.findIndex(function (t) { return String(t) === String(sl.ans); });
      if (at < 0) { solvedAll = false; detail.push(pair[0] + ' 找不到正确项'); break; }
      vertAnswer(at);
    }
    if (!p.st.solved) { solvedAll = false; detail.push(pair.join('/') + ' 没做完'); }
    else {
      /* 结论行要写着这道题的结果 */
      var txt = (q('#vDone') || {}).textContent || '';
      if (txt.indexOf(String(p.ans)) < 0) { solvedAll = false; detail.push(pair.join('/') + ' 结论没写答案'); }
      if (txt.indexOf('验算') < 0) { solvedAll = false; detail.push(pair.join('/') + ' 没有验算行'); }
    }
  });
  ok('加减乘各档都能一路填完，结论与验算都对', solvedAll, detail.slice(0, 3).join(' | '));

  /* 竖式格子真的画出来了（不是空壳） */
  vertOp = 'mul'; vertLevel = 3; LS.set('vertOp', 'mul'); LS.set('vertLevel', 3);
  vertRenderLevels(); vertNewQuestion();
  var cells = qa('#vGrid .vs-cell').length;
  ok('乘法竖式的格子画出来了', cells >= 8, cells + ' 格');
  ok('两位数的乘法有两个分步积', (vertQ.partials || []).length === 2, (vertQ.partials || []).length);
  ok('列式用了放大档（vs-col）', q('#vGrid').classList.contains('vs-col'));

  /* ---------- 5. 除法那条老路没坏 ---------- */
  vertOp = 'div'; vertLevel = 2;
  LS.set('vertOp', 'div'); LS.set('vertLevel', 2);
  vertRenderLevels(); vertNewQuestion();
  ok('除法还能出题', !!vertQ && vertQ.op === 'div' && vertQ.model && vertQ.slots.length > 0,
    vertQ ? vertQ.slots.length : 0);
  ok('除法竖式仍是竖式（有试商的步）',
    vertQ.slots.some(function (s) { return s.kind === 'quo'; }));
  ok('除法不用 vs-col（格子按原来大小）', !q('#vGrid').classList.contains('vs-col'));
  ok('底部口诀跟着运算换', (q('#vFoot') || {}).textContent.indexOf('试商') >= 0,
    (q('#vFoot') || {}).textContent);
} catch (e) {
  out.push('FAIL 脚本异常 :: ' + (e && e.message) + ' @ ' + (e && e.stack ? e.stack.split('\n')[1] : ''));
}
if (errs.length) out.push.apply(out, errs);
document.getElementById('__out').textContent = out.join('\n');
