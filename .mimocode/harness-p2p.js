/* 局域网对战（P2P）自测：
   1) 决定论 —— 同一个「单元 + 种子」两次生成必须完全一样（两端才算得出同一套题）
   2) 判分正确 —— 每题选项里的正确项必须真的是对的
   3) 出题不能污染全局随机（出完 pkRng 要还原）
   4) 界面流程 —— 打开面板 / 选单元 / 开局 / 一路答题 / 到结果页 / 收到消息不崩
   答题要等 430ms / 1000ms 的翻页延时，所以后半段用 async + await，
   靠 --virtual-time-budget 让定时器在虚拟时间里快速走完。 */
var out = [];
var ok = function (name, cond, extra) {
  out.push((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' :: ' + extra : ''));
};
var info = function (s) { out.push('INFO ' + s); };
var q = function (s) { return document.querySelector(s); };
var errs = [];
window.addEventListener('error', function (e) {
  errs.push('JSERROR ' + e.message + ' @' + e.filename + ':' + e.lineno);
});
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

/* 两台设备只要「题型顺序一致」即可 —— 老师明确说过数值不用一样。
   所以这里比对的是题型序列（tpl.kp），题干/数值允许不同。 */
var typeOf = function (qs) {
  return qs.map(function (x) { return x.tpl.kp; }).join('#');
};
var stemOf = function (qs) {
  return qs.map(function (x) { return String(x.problem.text); }).join('#');
};

function finish() {
  if (errs.length) out.push.apply(out, errs);
  document.getElementById('__out').textContent = out.join('\n');
}

try {
  /* ---------- 1. 题型顺序两端一致（数值不要求一致） ---------- */
  var bad = [], numSame = 0, numTotal = 0;
  UNITS.forEach(function (u) {
    [1, 7, 42, 99991, 123456789].forEach(function (seed) {
      var a = p2pBuildQuestions(u.key, seed, 10);
      var b = p2pBuildQuestions(u.key, seed, 10);
      if (!a || !b) { bad.push(u.key + ' seed ' + seed + ' 出不了题'); return; }
      if (a.length !== b.length) { bad.push(u.key + ' seed ' + seed + ' 题数不同'); return; }
      if (typeOf(a) !== typeOf(b)) {
        bad.push(u.key + ' seed ' + seed + ' 题型顺序不一致：' + typeOf(a) + ' / ' + typeOf(b));
      }
      /* 同一个种子也该各自摇各自的数值 —— 统计一下有多少题恰好撞上 */
      for (var i = 0; i < a.length; i++) {
        numTotal++;
        if (String(a[i].problem.text) === String(b[i].problem.text)) numSame++;
      }
    });
  });
  ok('同一个「单元 + 种子」两端题型顺序一致（' + UNITS.length + ' 个单元 × 5 个种子）',
    bad.length === 0, bad.slice(0, 3).join(' ｜ '));
  info('同一题型下数值相同的有 ' + numSame + ' / ' + numTotal +
    ' 题（数值本来就是各算各的，撞上是巧合）');

  var diff = [];
  ['除法', '图形', '平均数'].forEach(function (uk) {
    var set = {};
    for (var s = 1; s <= 8; s++) set[typeOf(p2pBuildQuestions(uk, s * 7777, 10))] = 1;
    var n = Object.keys(set).length;
    if (n < 7) diff.push(uk + ' 只出了 ' + n + ' 套不同的题型顺序');
  });
  ok('不同种子排出的题型顺序不同', diff.length === 0, diff.join(' ｜ '));

  /* 混合全部也要稳定 */
  var mixA = p2pBuildQuestions('*', 4242, 10), mixB = p2pBuildQuestions('*', 4242, 10);
  ok('「混合全部」两端题型顺序也一致', !!mixA && !!mixB && typeOf(mixA) === typeOf(mixB));

  /* 同一个题型里不该出现两遍（题库够 10 个模板时） */
  var dupType = [];
  ['除法', '探索', '平均数', '几何'].forEach(function (uk) {
    var qs = p2pBuildQuestions(uk, 20260101, 10);
    if (!qs) return;
    var seen = {}, d = '';
    qs.forEach(function (x) { if (seen[x.tpl.kp]) d = x.tpl.kp; seen[x.tpl.kp] = 1; });
    if (d) dupType.push(uk + ' 重复出了「' + d + '」');
  });
  ok('一局里同一个题型不重复（题库够用时）', dupType.length === 0, dupType.join(' ｜ '));

  /* ---------- 2. 判分正确 ---------- */
  var judgeBad = [];
  var seedList = [3, 88, 2024, 555555, 987654321];
  UNITS.forEach(function (u) {
    seedList.forEach(function (seed) {
      var qs = p2pBuildQuestions(u.key, seed, 10);
      if (!qs) return;
      qs.forEach(function (item) {
        var made = buildPkOptions(item.problem);
        var n = made.options.length;
        /* 「比大小」只有 > < = 三个，别的必须是四个 */
        if (n !== 4 && !(n === 3 && made.options.every(function (o) {
          return o === '>' || o === '<' || o === '=';
        }))) {
          judgeBad.push(u.key + ' ' + item.tpl.kp + ' 选项数 ' + n);
          return;
        }
        var seen = {}, dup = '';
        made.options.forEach(function (o) { if (seen[o]) dup = o; seen[o] = 1; });
        if (dup) judgeBad.push(u.key + ' ' + item.tpl.kp + ' 选项重复：' + dup);
        if (!(made.answer >= 0 && made.answer < n)) {
          judgeBad.push(u.key + ' ' + item.tpl.kp + ' 正确项下标越界');
          return;
        }
        var key = made.options[made.answer];
        if (item.problem.noAnswer && item.problem.steps.length === 1) {
          var s0 = item.problem.steps[0];
          if (key !== s0.options[s0.answer]) {
            judgeBad.push(u.key + ' ' + item.tpl.kp + ' 正确项对不上：' + key + ' vs ' + s0.options[s0.answer]);
          }
        } else if (key !== String(item.problem.answer)) {
          judgeBad.push(u.key + ' ' + item.tpl.kp + ' 正确项不是答案：' + key + ' vs ' + item.problem.answer);
        }
      });
    });
  });
  ok('每题的正确选项真的就是正确答案', judgeBad.length === 0, judgeBad.slice(0, 3).join(' ｜ '));

  /* ---------- 3. 出完题要及时把全局随机还回去 ---------- */
  var prev = pkRng;
  p2pBuildQuestions('除法', 5150, 10);
  ok('出完题 pkRng 已还原（不污染平时的随机）', pkRng === prev, String(pkRng));

  /* ---------- 4. 界面 ---------- */
  q('#p2pBtn').click();
  ok('点 ⚔️ 打开对战面板', !!q('#p2pMask') && q('#p2pMask').classList.contains('on'));
  ok('一打开是配对页', q('#p2pMask').dataset.phase === 'lobby');
  ok('配对页有那句「口令为什么像乱码」的大实话',
    (q('.p2p-tip') && q('.p2p-tip').textContent.indexOf('乱码') >= 0));
  var chips = document.querySelectorAll('#p2pUnits .p2p-unit');
  ok('选单元按钮 = 单元数 + 混合全部', chips.length === UNITS.length + 1, chips.length);

  p2p.themId = '对手甲';
  p2p.phase = 'pick';
  p2pRender();
  ok('进入选项目页', q('#p2pMask').dataset.phase === 'pick');
  ok('没选单元时「开始对战」是灰的', q('#p2pStartBtn').disabled === true);
  q('#p2pUnits .p2p-unit[data-unit="除法"]').click();
  ok('选了单元就能开始', q('#p2pStartBtn').disabled === false);
} catch (e) {
  out.push('FAIL 前半段异常 :: ' + (e && e.message));
}

/* ---------- 5. 答题流程（异步：要等翻页延时） ---------- */
(async function () {
  try {
    p2pBegin('除法', 20260101, false);
    ok('开局进入对战页', q('#p2pMask').dataset.phase === 'play');
    ok('题目有 10 道', p2p.qs.length === 10, p2p.qs.length);
    ok('题干渲染出来了', (q('#p2pStem').textContent || '').length > 4);
    var nOpt = document.querySelectorAll('#p2pOpts .p2p-opt').length;
    ok('选项渲染了（3 或 4 个）', nOpt === 4 || nOpt === 3, nOpt);
    ok('顶部两侧都有进度', !!q('#p2pMeCnt') && !!q('#p2pThemCnt'));

    var guard = 0;
    while (p2p && p2p.phase === 'play' && guard++ < 40) {
      var cur = p2p.qs[p2p.idx];
      if (!cur) break;
      var btn = document.querySelector('#p2pOpts .p2p-opt[data-i="' + cur.answer + '"]');
      if (!btn || btn.disabled) break;
      btn.click();
      await sleep(1100);
    }
    ok('一路点对能走到结果页', p2p && p2p.phase === 'result', p2p ? p2p.phase : 'null');
    /* 血条对战：每答对一题打对手 20 点血，100 点血 → 第 5 题就把对手打倒，提前收官 */
    ok('自己一直没挨打，血是满的', p2p && p2p.hp === PK_HP_MAX, p2p ? p2p.hp : 'null');
    ok('对手被打倒（血量归零）', p2p && p2p.themHp === 0, p2p ? p2p.themHp : 'null');
    ok('打倒是第 5 题发生的（提前结束，不答满 10 题）', p2p && p2p.right === 5, p2p ? p2p.right : 'null');
    ok('结果页直接判「把对手打倒」', (q('#p2pResultLine').textContent || '').indexOf('打倒') >= 0,
      q('#p2pResultLine').textContent);
    ok('结果页显示双方血量', q('#p2pResultMe').textContent === '100' &&
      q('#p2pResultThem').textContent === '0',
      q('#p2pResultMe').textContent + ' / ' + q('#p2pResultThem').textContent);

    /* ---------- 第二条剧本：谁也没打倒谁，题答完了比血量 ---------- */
    p2pBegin('除法', 20260102, false);
    for (var k = 0; k < 2; k++) {
      var c2 = p2p.qs[p2p.idx];
      var b2 = document.querySelector('#p2pOpts .p2p-opt[data-i="' + c2.answer + '"]');
      if (b2) b2.click();
      await sleep(1100);
    }
    var thpNow = p2p ? p2p.themHp : -1;
    ok('答对 2 题把对手打到 60 血', thpNow === PK_HP_MAX - 2 * PK_HIT, thpNow);
    /* 我挨一下（对手答对），血量 80 */
    onP2pMsg({ t: 'p', i: 3, ok: true, hp: PK_HP_MAX });
    ok('对手答对一次，我掉 ' + PK_HIT + ' 血', p2p && p2p.hp === PK_HP_MAX - PK_HIT, p2p ? p2p.hp : 'null');
    ok('挨打时我方血条闪了提示', (q('#p2pMeFlash').textContent || '').indexOf('被击中') >= 0,
      q('#p2pMeFlash').textContent);
    /* 直接把题走完（跳过剩下的作答），再让对手报 done */
    p2p.idx = p2p.qs.length;
    p2pFinish();
    onP2pMsg({ t: 'done', hp: PK_HP_MAX, r: 3 });
    var line2 = q('#p2pResultLine').textContent || '';
    ok('两边都活着时按血量判胜负', line2.indexOf('你赢了') === 0, line2);
    ok('结果页血量正确（我 80 / 对手 60）',
      q('#p2pResultMe').textContent === '80' && q('#p2pResultThem').textContent === '60',
      q('#p2pResultMe').textContent + ' / ' + q('#p2pResultThem').textContent);
    ok('对手答对题数也同步过来了', p2p && p2p.themRight === 3, p2p ? p2p.themRight : 'null');

    /* 对局中收到各种消息都不能崩 */
    ['hi', 'sel', 'p', 'bye'].forEach(function (t) {
      try { onP2pMsg({ t: t, id: 'x', unit: '除法', i: 1, hp: 50, ok: true }); }
      catch (e) { errs.push('JSERROR onP2pMsg(' + t + ') ' + e.message); }
    });
    onP2pMsg({ t: 'pick', unit: '图形', seed: 8888 });
    ok('收到 pick 能跟着开局', q('#p2pMask').dataset.phase === 'play');
    ok('跟着开的局也是 10 题', p2p.qs.length === 10, p2p.qs.length);
    ok('新开一局血是满的', p2p.hp === PK_HP_MAX && p2p.themHp === PK_HP_MAX,
      p2p.hp + ' / ' + p2p.themHp);

    q('#p2pExitBtn').click();
    ok('退出后浮层关掉', !q('#p2pMask').classList.contains('on'));
  } catch (e) {
    out.push('FAIL 后半段异常 :: ' + (e && e.message) + ' @ ' + (e && e.stack ? e.stack.split('\n')[1] : ''));
  }
  finish();
})();
