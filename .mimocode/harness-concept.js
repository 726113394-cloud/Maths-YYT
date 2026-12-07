/* 概念·固定意义 板块自测：
   1) 单元面板里有「概念专项」分组和「概念 · 固定意义」单元，题量 49
   2) 默认是选择题形态；切到填空形态后同一道题变成「空 + 词卡」
   3) 填空形态点词卡：词先落进空里，再判对错；点错可以再点
   4) 形态开关只在这一单元被选中时露面，并且被记住
   5) 概念题不受「大题形式」勾选影响（只勾填空·解决问题也照样出） */
var out = [];
var ok = function (n, c, x) { out.push((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' :: ' + x : '')); };
var info = function (s) { out.push('INFO ' + s); };
var q = function (s) { return document.querySelector(s); };
var qa = function (s) { return [].slice.call(document.querySelectorAll(s)); };
var errs = [];
window.addEventListener('error', function (e) { errs.push('JSERROR ' + e.message + ' @' + e.lineno); });
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

function pickUnit() {
  var grp = q('#ugrp [data-grp="concept"]');
  if (grp) grp.click();
  var chip = q('#unitChips [data-unit="概念"]');
  if (chip) chip.click();
  return !!chip;
}
function curStep() {
  var cur = questions[current];
  return cur && { p: cur.problem, s: cur.state, step: cur.problem.steps[0] };
}

(async function () {
  try {
    /* ---------- 1. 分组与单元 ---------- */
    var grpNames = qa('#ugrp [data-grp]').map(function (b) { return b.textContent; });
    ok('单元面板有「概念专项」这一组', qa('#ugrp [data-grp="concept"]').length === 1, grpNames.join(' / '));
    q('#ugrp [data-grp="concept"]').click();
    var chip = q('#unitChips [data-unit="概念"]');
    ok('有「概念 · 固定意义」这个单元', !!chip, chip ? chip.textContent.trim().slice(0, 24) : '');
    var cnt = countByUnit('概念');
    ok('概念题库有 49 道', cnt === 49, cnt);
    ok('每条概念都算一个独立模板（去重能管住）',
      problemTemplates.filter(function (t) { return t.unit === '概念'; }).length === 49);

    /* ---------- 2. 选中就有题 ---------- */
    ok('选中概念单元', pickUnit());
    ok('形态开关只在这时候露面', q('#shapeRow').style.display !== 'none');
    ok('形态开关默认是选择题', q('#shapeChips [data-shape="choice"]').classList.contains('on'));
    var st = curStep();
    ok('出了一道概念题', !!st && !!st.step, st ? st.p.steps.length : 0);
    ok('概念题只有一步', st && st.p.steps.length === 1);
    ok('题干里有一个空位（选择题形态显示成括号）',
      (st.p.steps[0].q.match(/（　　）/g) || []).length === 1, st.p.steps[0].q.slice(0, 26));
    ok('四个选项互不相同', new Set(st.step.options).size === 4, st.step.options.join(' / '));
    ok('正确选项在里面', st.step.options.indexOf(st.step.word) >= 0);
    ok('选择题形态不出现空格子', qa('.concept-slot').length === 0);
    ok('选择题形态有 A/B/C/D', qa('#steps .opt .opt-key').length === 4);

    /* ---------- 3. 切到填空形态：同一道题换画法 ---------- */
    var before = st.step.q;
    q('#shapeChips [data-shape="blank"]').click();
    await sleep(120);
    var st2 = curStep();
    ok('换形态不换题（题干还是同一句）', st2.step.q === before, st2.step.q === before);
    ok('填空形态出现可填的空', qa('.concept-slot').length === 1);
    ok('填空形态的选项变成词卡（没有 A/B/C/D）',
      qa('#steps .opt.word').length === 4 && qa('#steps .opt .opt-key').length === 0);
    ok('词卡里还是那四个词',
      new Set(qa('#steps .opt.word .opt-text').map(function (e) { return e.textContent; })).size === 4);
    ok('给了一行操作提示', !!q('.concept-tip'));

    /* ---------- 4. 点错一次，再点对 ---------- */
    var ansIdx = st2.step.answer;
    var wrongIdx = (ansIdx + 1) % 4;
    curStep().step;
    q('#steps .opt.word[data-opt="' + wrongIdx + '"]').click();
    ok('点词卡先把词落进空里',
      (q('.concept-slot') || {}).textContent === st2.step.options[wrongIdx],
      (q('.concept-slot') || {}).textContent);
    await sleep(400);
    var st3 = curStep();
    ok('填错不通过，还能再填', st3 && st3.s.stepIdx === 0);
    ok('填错的词卡有标记', qa('#steps .opt.word.wrong').length === 1);
    q('#steps .opt.word[data-opt="' + ansIdx + '"]').click();
    await sleep(400);
    var st4 = curStep();
    ok('填对后这一步就过了', st4 && st4.s.stepIdx === 1);
    ok('讲解写出来了', (q('#steps') || {}).textContent.indexOf('记住') >= 0 ||
      qa('#steps .done-strip').length === 1);

    /* ---------- 5. 记住选择 ---------- */
    ok('形态被存进 localStorage',
      (function () { try { return localStorage.getItem('math4a.conceptShape') === '"blank"'; } catch (e) { return false; } })());

    /* ---------- 6. 换回选择题形态（换一题再看，上一题已经做完了） ---------- */
    q('#changeBtn').click();
    await sleep(200);
    ok('换一题后是新题、还没作答',
      curStep() && curStep().s.stepIdx === 0 && qa('#steps .opt').length === 4);
    q('#shapeChips [data-shape="choice"]').click();
    await sleep(120);
    ok('切回选择题形态', qa('.concept-slot').length === 0 && qa('#steps .opt .opt-key').length > 0,
      'slot=' + qa('.concept-slot').length + ' key=' + qa('#steps .opt .opt-key').length);

    /* ---------- 7. 不受「大题形式」勾选影响 ---------- */
    formSel = ['base'];
    buildSession();
    renderAll();
    ok('只勾「填空·解决问题」时概念题照样出',
      poolTemplates().filter(function (t) { return t.unit === '概念'; }).length === 49,
      poolTemplates().filter(function (t) { return t.unit === '概念'; }).length);
    formSel = ['base', 'choice', 'judge'];
    buildSession();
    renderAll();

    /* ---------- 8. 不选概念单元时开关收起 ---------- */
    q('#unitChips [data-unit="概念"]').click();      /* 再点一次 = 取消选中 */
    await sleep(120);
    ok('取消选概念单元后开关收起', q('#shapeRow').style.display === 'none',
      q('#shapeRow').style.display);
    q('#ugrp [data-grp="core"]').click();
    await sleep(80);
    ok('切回课本单元分组正常', qa('#unitChips [data-unit]').length > 0);
  } catch (e) {
    out.push('FAIL 脚本异常 :: ' + (e && e.message) + ' @ ' + (e && e.stack ? e.stack.split('\n')[1] : ''));
  }
  if (errs.length) out.push.apply(out, errs);
  document.getElementById('__out').textContent = out.join('\n');
})();
