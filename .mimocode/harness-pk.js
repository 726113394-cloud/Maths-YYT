/* 大屏对战（每人一卡版）自测 —— 2026-12-09 从「过关墙的 PK」同步过来的模型：
   · 每张卡里是自己的题、自己的 10 秒，学生只答自己那道
   · 各答各的：一个人答完本题不结束，等每个人都答完（倒下的算答完）才收官
   · 收官时：答对的人打所有没答对的人 −20，自己吸血 +8（封顶满血）；全错谁都不掉血
   · 只剩一个人站着 → 出结果；题数不限
   同时验证：4 张卡一屏放得下、不倒滚动条 */
var out = [];
var ok = function (n, c, x) { out.push((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' :: ' + x : '')); };
var info = function (s) { out.push('INFO ' + s); };
var q = function (s) { return document.querySelector(s); };
var qa = function (s) { return [].slice.call(document.querySelectorAll(s)); };
var errs = [];
window.addEventListener('error', function (e) { errs.push('JSERROR ' + e.message + ' @' + e.lineno); });
var hpAll = function () { return pkPlayers.map(function (p) { return p.hp; }).join('/'); };

/* 跳过 3-2-1：按真实开局那条路把状态摆好（含每张卡自己的计时） */
function forceLive() {
  if (!pkRace) return false;
  pkRace.live = true;
  pkRace.startedAt = Date.now();
  pkRace.endsAt = pkRace.startedAt + 86400000;
  pkRace.padEnds = pkPlayers.map(function () { return Date.now() + PK_PAD_LIMIT * 1000; });
  pkSetKeysEnabled(true);
  return true;
}
function answerRight(i) { pkAnswer(i, pkRace.optsArr[i].answer); }
function answerWrong(i) { pkAnswer(i, (pkRace.optsArr[i].answer + 1) % pkRace.optsArr[i].options.length); }

try {
  selectedUnits = ['除法'];
  formSel = ['base', 'choice', 'judge'];
  syncUnitUI();
  setPkMode(true);
  while (pkPlayers.length < 4) pkPlayers.push(pkNewPlayer());
  buildPkPads();
  pkResetStats();
  pkStartRound();

  /* ---------- 1. 每人一卡 ---------- */
  ok('进 PK 就是「每人一卡」模式', pkRace.percard === true, pkRace.percard);
  ok('四张卡都出来了', qa('#pkPads .pk-pad').length === 4, qa('#pkPads .pk-pad').length);
  ok('每张卡里有自己的题干', qa('#pkPads .pk-pad-q').length === 4, qa('#pkPads .pk-pad-q').length);
  var texts = qa('#pkPads .pk-pad-q').map(function (e) { return e.textContent.trim(); });
  ok('四道题不是同一道（各出各的）', new Set(texts).size >= 3, new Set(texts).size);
  ok('每张卡里四个答案按钮', qa('#pkPads .pk-pad').every(function (p) { return p.querySelectorAll('.pk-key').length === 4; }));
  ok('卡里的答案不带 A/B/C/D 字母角标（直接写选项文字）',
    qa('#pkPads .pk-key .opt-key').length === 0,
    qa('#pkPads .pk-key .opt-key').length + ' 个字母角标');
  ok('共享题干卡已经收起', !q('.card.problem') || getComputedStyle(q('.card.problem')).display === 'none');
  ok('每人一张卡、各有各的计时', qa('#pkPads .pk-pad-timer').length === 4);
  ok('计时初始是 ' + PK_PAD_LIMIT + ' 秒',
    (q('#pkPadTimer0').textContent || '').indexOf(String(PK_PAD_LIMIT)) >= 0, q('#pkPadTimer0').textContent);

  /* ---------- 2. 一屏放得下 ---------- */
  /* 自测那个输出框本身会把页面撑高，量布局时先藏起来 */
  var outEl = document.getElementById('__out');
  if (outEl) outEl.style.display = 'none';
  var vh = window.innerHeight;
  var pads = qa('#pkPads .pk-pad').map(function (p) { return p.getBoundingClientRect(); });
  ok('四张卡横向一排（同一行）',
    pads.every(function (r) { return Math.abs(r.top - pads[0].top) < 2; }),
    pads.map(function (r) { return Math.round(r.top); }).join(','));
  ok('最右边的卡没被挤出屏幕', pads[3].right <= window.innerWidth - 4, Math.round(pads[3].right));
  ok('整页没有竖向滚动', document.documentElement.scrollHeight <= vh + 2,
    document.documentElement.scrollHeight + ' vs ' + vh);
  ok('卡里的按键都在屏内', pads.every(function (r) { return r.bottom <= vh; }),
    Math.round(Math.max.apply(null, pads.map(function (r) { return r.bottom; }))) + ' vs ' + vh);
  ok('顶栏还有「结算」按钮', !!q('#pkEnd'));
  if (outEl) outEl.style.display = '';

  /* ---------- 3. 各答各的：一个人答完不结束 ---------- */
  forceLive();
  var hp0 = hpAll();
  answerRight(0);
  ok('一个人答完本题还不收官', pkRace.resolved === false);
  ok('别人还能答', qa('.pk-key[data-p="1"]').some(function (b) { return !b.disabled; }));
  ok('答过的那张卡计时变成 ✓', (q('#pkPadTimer0').textContent || '') === '✓', q('#pkPadTimer0').textContent);
  ok('此时谁都不掉血', hpAll() === hp0, hpAll());

  /* ---------- 4. 都答完才收官：答对的打没答对的 + 吸血 ---------- */
  pkPlayers[0].hp = 70;                    /* 出手的人不满血，才测得到吸血 */
  answerWrong(1);
  answerWrong(2);
  answerWrong(3);
  ok('四个人都答完 → 收官', pkRace.resolved === true);
  ok('没答对的三人各掉 ' + PK_HIT, pkPlayers[2].hp === PK_HP_MAX - PK_HIT &&
    pkPlayers[3].hp === PK_HP_MAX - PK_HIT, hpAll());
  ok('答对的人吸血 +' + PK_DRAIN + '（70 → 78）', pkPlayers[0].hp === 70 + PK_DRAIN, pkPlayers[0].hp);
  ok('受伤的人也不会漏掉扣血', pkPlayers[1].hp === PK_HP_MAX - PK_HIT, pkPlayers[1].hp);
  ok('吸血记进了统计', pkPlayers[0].drained === PK_DRAIN, pkPlayers[0].drained);
  ok('打出的伤害记进了统计', pkPlayers[0].dealt === PK_HIT * 3, pkPlayers[0].dealt);
  ok('答过的人计时标成 ✓ / ✗',
    q('#pkPadTimer0').textContent === '✓' && q('#pkPadTimer1').textContent === '✗',
    q('#pkPadTimer0').textContent + '/' + q('#pkPadTimer1').textContent);
  ok('收官后自动推进已经启动（不用点下一题）', pkAutoOn === true, pkAutoOn);

  /* ---------- 5. 全答错：谁都不掉血 ---------- */
  pkNextRound();
  forceLive();
  var snap = hpAll();
  answerWrong(0); answerWrong(1); answerWrong(2); answerWrong(3);
  ok('全答错也收官', pkRace.resolved === true);
  ok('全答错谁都不掉血', hpAll() === snap, hpAll() + ' vs ' + snap);

  /* ---------- 6. 卡自己的超时：算答完，也不掉血 ---------- */
  pkNextRound();
  forceLive();
  snap = hpAll();
  pkRace.padEnds = pkPlayers.map(function () { return Date.now() - 1; });
  pkTick();
  ok('超时的那张卡记成「答完」', pkRace.done.every(function (d) { return !!d; }),
    pkRace.done.map(function (d) { return d ? (d.timeout ? 'T' : 'A') : '-'; }).join(''));
  ok('超时也算作答，谁都不掉血', hpAll() === snap, hpAll() + ' vs ' + snap);
  ok('超时的计时显示「超时」', (q('#pkPadTimer0').textContent || '') === '超时', q('#pkPadTimer0').textContent);

  /* ---------- 7. 倒下的人：按键禁用、算答完 ---------- */
  pkNextRound();
  forceLive();
  pkPlayers[1].hp = 0;
  renderPkStatus();
  pkResetPads();
  pkSetKeysEnabled(true);
  ok('倒下的人按键禁用了',
    qa('.pk-key[data-p="1"]').every(function (b) { return b.disabled; }));
  ok('站着的人还能按', qa('.pk-key[data-p="0"]').some(function (b) { return !b.disabled; }));
  snap = hpAll();
  answerRight(0);
  answerWrong(2);
  answerWrong(3);
  ok('倒下的人不用作答也能收官', pkRace.resolved === true);
  ok('倒下的人不会再挨打', pkPlayers[1].hp === 0, pkPlayers[1].hp);

  /* ---------- 8. 打到只剩一个人 → 结算弹窗 ---------- */
  pkResetStats();
  buildPkPads();
  pkStartRound();
  var guard = 0;
  while (pkPlayers.filter(function (p) { return p.hp > 0; }).length > 1 && guard++ < 20) {
    forceLive();
    answerRight(0);
    for (var i = 1; i < pkPlayers.length; i++) {
      if (pkPlayers[i].hp > 0) answerWrong(i);
    }
    if (pkPlayers.filter(function (p) { return p.hp > 0; }).length > 1) pkNextRound();
  }
  ok('一直被打的人血会扣完',
    pkPlayers[1].hp === 0 && pkPlayers[2].hp === 0 && pkPlayers[3].hp === 0, hpAll());
  ok('只剩一个人站着 → 自动分胜负', pkOver === true);
  ok('倒下的人格子加 down 标记', q('#pkPad1').classList.contains('down'));
  ok('总题数超过 5 题也能一直打下去', pkRound >= 5, '已打 ' + pkRound + ' 题');
  openPkResult();
  var modal = (q('#pkModalCard') || {}).textContent || '';
  ok('结算弹窗写明获胜者', modal.indexOf('获胜') >= 0, modal.slice(0, 24));
  ok('结算里有剩余血量与吸血统计', modal.indexOf('剩 ') >= 0 && modal.indexOf('吸血') >= 0);
  q('#pkExit').click();
  ok('退出后回到单人练习', pkMode === false);

  /* ---------- 9. 本题进行中也能加人 ---------- */
  setPkMode(true);
  while (pkPlayers.length > 2) pkPlayers.pop();
  buildPkPads();
  pkResetStats();
  pkStartRound();
  forceLive();
  var addBtn = q('#pkAddPlayer');
  ok('作答中「添加玩家」仍可点', !!addBtn && addBtn.disabled === false);
  if (addBtn) addBtn.click();
  ok('加人后立刻多出一张卡', qa('#pkPads .pk-pad').length === 3, qa('#pkPads .pk-pad').length);
  ok('新卡里也有题（每人一卡）', qa('#pkPads .pk-pad-q').length === 3);
  pkAutoStop();
} catch (e) {
  out.push('FAIL 脚本异常 :: ' + (e && e.message) + ' @ ' + (e && e.stack ? e.stack.split('\n')[1] : ''));
}

if (errs.length) out.push.apply(out, errs);
document.getElementById('__out').textContent = out.join('\n');
