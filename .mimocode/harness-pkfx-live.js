/* PKFX 引擎接进大屏对战的验收：
   1) 引擎在、API 齐
   2) 一人答对 → 引擎真的出手（特效层有内容、随机到了四件武器之一）
   3) 被打的人：血条抖闪（.pkfx-hit）、掉血数字
   4) 倒下的那一格震颤（.pkfx-dying）+ 灰化
   5) 吸血：出手的人血条亮绿（.pkfx-gain），飘 +8
   6) 进 PK 时血条充能（.pkfx-bar 外壳 + 宽度过渡）
   7) 🔊 静音开关联动（PKFX.mute 存在且点了不炸） */
var out = [];
var ok = function (n, c, x) { out.push((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' :: ' + x : '')); };
var info = function (s) { out.push('INFO ' + s); };
var q = function (s) { return document.querySelector(s); };
var qa = function (s) { return [].slice.call(document.querySelectorAll(s)); };
var errs = [];
window.addEventListener('error', function (e) { errs.push('JSERROR ' + e.message + ' @' + e.lineno); });
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

function forceLive() {
  if (!pkRace) return;
  pkRace.live = true;
  pkRace.startedAt = Date.now();
  pkRace.endsAt = Date.now() + 86400000;
  pkRace.padEnds = pkPlayers.map(function () { return Date.now() + 10000; });
  pkSetKeysEnabled(true);
}

(async function () {
  try {
    document.documentElement.dataset.perf = 'high';
    document.documentElement.dataset.motion = 'on';

    /* ---------- 1. 引擎 ---------- */
    ok('模块里装了 PKFX 引擎', !!window.PKFX);
    var api = ['strike', 'bar', 'heal', 'death', 'charge', 'setNote', 'mute'];
    var missing = api.filter(function (k) { return typeof (window.PKFX || {})[k] !== 'function'; });
    ok('引擎 API 齐全（含 mute）', missing.length === 0, '缺 ' + (missing.join(',') || '无'));

    /* ---------- 2. 开局：血条外壳 + 充能 ---------- */
    selectedUnits = ['除法'];
    formSel = ['base', 'choice', 'judge'];
    syncUnitUI();
    setPkMode(true);
    while (pkPlayers.length < 4) pkPlayers.push(pkNewPlayer());
    buildPkPads();
    pkResetStats();
    pkStartRound();
    pkAutoStop();
    await sleep(120);
    ok('血条外壳带 pkfx-bar（引擎的动画挂在这个类上）',
      qa('#pkPads .pk-hp-track.pkfx-bar').length === pkPlayers.length,
      qa('#pkPads .pk-hp-track.pkfx-bar').length);
    ok('血条里是 <i> 填充（charge/heal 要求）',
      qa('#pkPads .pk-hp-track > i.pk-hp-fill').length === pkPlayers.length);
    ok('开局没留下残影（充能只改宽度）',
      parseFloat(q('#pkHpFill0').style.width) >= 99, q('#pkHpFill0').style.width);

    /* ---------- 3. 打一轮：引擎出手 ---------- */
    forceLive();
    /* 每人一卡：四个人各答自己那道 —— 1 号答对（出手），0/2/3 号答错（挨打） */
    pkPlayers[0].hp = 20;        /* 只差一点就倒下，用来测 death */
    pkPlayers[2].hp = 64;
    pkPlayers[1].hp = 70;        /* 出手的人不满血 → 才会吸血 */
    renderPkBar();
    renderPkStatus();
    pkAnswer(1, pkRace.optsArr[1].answer);          /* 1 号答对 */
    pkAnswer(0, (pkRace.optsArr[0].answer + 1) % pkRace.optsArr[0].options.length);
    pkAnswer(2, (pkRace.optsArr[2].answer + 1) % pkRace.optsArr[2].options.length);
    pkAnswer(3, (pkRace.optsArr[3].answer + 1) % pkRace.optsArr[3].options.length);
    /* 引擎是攒一波再播（静默 260ms 才收尾），等它真的出手再断言 */
    await sleep(420);
    ok('出错的是「引擎动了」，不再是老的 pkv',
      !!q('#pkfxFx') && qa('#pkfxFx .pkfx-sword, #pkfxFx [class^="pkfx-"]').length > 0,
      q('#pkfxFx') ? q('#pkfxFx').children.length + ' 个节点' : '没有 #pkfxFx');
    /* 血条抖闪/亮绿/倒地震颤都是「立刻挂上、半秒就撤」的类，先抢着断言 */
    ok('被打的人血条在抖闪（pkfx-hit）',
      qa('#pkPads .pk-hp-track.pkfx-hit').length >= 1,
      qa('#pkPads .pk-hp-track.pkfx-hit').length);
    ok('吸血的人血条亮绿（pkfx-gain）',
      qa('#pkPads .pk-hp-track.pkfx-gain').length === 1,
      qa('#pkPads .pk-hp-track.pkfx-gain').length);
    ok('血被打空的那一格在震颤（pkfx-dying）',
      qa('#pkPads .pk-pad.pkfx-dying').length === 1,
      qa('#pkPads .pk-pad.pkfx-dying').length);
    ok('倒下的格子也灰掉了', q('#pkPad0').classList.contains('down'));

    /* 回血飘字活得只有 1 秒，先在这一刻记下来，别等后面再查 */
    var earlyFx = (q('#pkfxFx') || {}).textContent || '';
    /* 真正「出手」是攒一波再播的（静默 260ms、最后一个受害者错开 270ms），所以要再等等 */
    await sleep(760);
    var w = window.PKFX.__lastWeapon;
    ok('随机到了一件武器（剑/法杖/箭/枪）',
      ['sword', 'staff', 'bow', 'gun'].indexOf(w) >= 0, w);
    /* 掉血数字是在「命中」那一刻才飘出来的，比挥砍晚一点，等它出现 */
    var fxText = '';
    for (var ti = 0; ti < 14; ti++) {
      fxText = (q('#pkfxFx') || {}).textContent || '';
      if (/[-−–]20/.test(fxText)) break;
      await sleep(120);
    }
    ok('被打的人的掉血数字出现在特效层里', /[-−–]20/.test(fxText), JSON.stringify(fxText.slice(0, 24)));
    ok('吸血数字 +8 也由引擎飘', earlyFx.indexOf('+8') >= 0 || fxText.indexOf('+8') >= 0,
      JSON.stringify((earlyFx + ' | ' + fxText).slice(0, 30)));

    /* ---------- 4. 特效会自己收干净 ---------- */
    await sleep(4200);
    ok('特效层过一会儿自己清空',
      !q('#pkfxFx') || q('#pkfxFx').children.length === 0,
      q('#pkfxFx') ? q('#pkfxFx').children.length : 0);
    ok('抖闪/震颤类名也撤掉了',
      qa('.pkfx-hit').length === 0 && qa('.pkfx-dying').length === 0,
      qa('.pkfx-hit').length + '/' + qa('.pkfx-dying').length);

    /* ---------- 5. 静音联动 ---------- */
    var before = window.PKFX.mute;
    var threw = false;
    try {
      q('#p2pExitBtn') && 0;
      var sb = q('#soundToggle');
      sb.click();                 /* 关音效 */
      sb.click();                 /* 再打开 */
    } catch (e) { threw = true; }
    ok('点 🔊 开关不会炸（PKFX.mute 跟着切换）', !threw);
    ok('关音效时也不会把血条动画弄没', qa('.pkfx-bar').length === pkPlayers.length);
    pkAutoStop();
    setPkMode(false);
  } catch (e) {
    out.push('FAIL 脚本异常 :: ' + (e && e.message) + ' @ ' + (e && e.stack ? e.stack.split('\n')[1] : ''));
  }
  if (errs.length) out.push.apply(out, errs);
  document.getElementById('__out').textContent = out.join('\n');
})();
