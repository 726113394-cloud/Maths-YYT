/* 真两页 P2P 验收：起一个本地静态服务，开两个真实页面，
   走完「建房 → 加入 → 回执 → 双方连上 → 开局 → 两边同时答题 → 结果互为镜像」。
   跑法（这台机器没有全局 playwright，用 npx 缓存里的）：
     $env:NODE_PATH='C:\Users\Administrator\AppData\Local\npm-cache\_npx\a5b920f00216d246\node_modules'
     node .mimocode\test-p2p-live.js
*/
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const PROJ = 'D:\\Desktop\\项目文件夹\\数学思维闯关';
const FILE = path.join(PROJ, '数学思维闯关.html');
const PORT = 8899 + Math.floor(Math.random() * 60);

const results = [];
let fails = 0;
function ok(name, cond, extra) {
  results.push((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' :: ' + extra : ''));
  if (!cond) fails++;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const html = fs.readFileSync(FILE);
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise(r => server.listen(PORT, '127.0.0.1', r));
  const URL = 'http://127.0.0.1:' + PORT + '/pk.html';
  results.push('INFO 服务 ' + URL);

  const browser = await chromium.launch({
    /* npx 缓存里的 playwright 要 chromium-1232，而这台机器装的是 1248，
       所以直接指定系统 Edge（同一套 Chromium 内核），省得再下一个浏览器 */
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    args: ['--no-first-run']
  });
  const ctx = await browser.newContext();
  const A = await ctx.newPage();
  const B = await ctx.newPage();
  const errors = [];
  [['A', A], ['B', B]].forEach(([tag, pg]) => {
    pg.on('pageerror', e => errors.push(tag + ' pageerror: ' + e.message));
    pg.on('console', m => {
      if (m.type() === 'error' && m.text().indexOf('favicon') < 0) errors.push(tag + ' console: ' + m.text());
    });
  });

  try {
    await A.goto(URL, { waitUntil: 'load' });
    await B.goto(URL, { waitUntil: 'load' });
    ok('两个页面都打开了', true);

    /* ---------- 1. 建房 / 加入 / 回执 ---------- */
    await A.click('#p2pBtn');
    await A.click('#p2pHost');
    await A.waitForFunction(() => document.querySelector('#p2pOffer').value.length > 60, null, { timeout: 20000 });
    const offer = (await A.inputValue('#p2pOffer')).trim();
    ok('邀请口令生成了，长度 60~300', offer.length > 60 && offer.length < 300, offer.length);

    await B.click('#p2pBtn');
    await B.click('#p2pJoin');
    await B.fill('#p2pOfferIn', offer);
    await B.click('#p2pMakeReply');
    await B.waitForFunction(() => document.querySelector('#p2pReply').value.length > 60, null, { timeout: 20000 });
    const reply = (await B.inputValue('#p2pReply')).trim();
    ok('回执口令生成了，长度 60~300', reply.length > 60 && reply.length < 300, reply.length);

    await A.fill('#p2pAnswer', reply);
    await A.click('#p2pConnect');

    /* ---------- 2. 双方连上 ---------- */
    await A.waitForFunction(() => document.querySelector('#p2pMask').dataset.phase === 'pick', null, { timeout: 30000 });
    await B.waitForFunction(() => document.querySelector('#p2pMask').dataset.phase === 'pick', null, { timeout: 30000 });
    ok('两个页面都进入选项目页', true);
    const nameA = await A.textContent('#p2pThemName');
    const nameB = await B.textContent('#p2pThemName');
    ok('A 看到了对方的 ID', !!(nameA || '').trim(), nameA);
    ok('B 看到了对方的 ID', !!(nameB || '').trim(), nameB);

    /* ---------- 3. 选项目实时同步 ---------- */
    await A.click('#p2pUnits .p2p-unit[data-unit="除法"]');
    await B.waitForFunction(() => document.querySelector('#p2pThemSel').classList.contains('on'), null, { timeout: 8000 });
    const selText = await B.textContent('#p2pThemSel');
    ok('B 实时看到「对手选了：除法」', selText.indexOf('除法') >= 0, selText);

    /* ---------- 4. 开局：两端题目必须一致 ---------- */
    await A.click('#p2pStartBtn');
    await B.waitForFunction(() => document.querySelector('#p2pMask').dataset.phase === 'play', null, { timeout: 20000 });
    await A.waitForFunction(() => document.querySelector('#p2pMask').dataset.phase === 'play', null, { timeout: 20000 });
    ok('两个页面都进入对战页', true);

    /* 两端只要求「题型顺序一致」，数值各算各的（老师口径：同类型即可） */
    const kindA = await A.evaluate(() => p2p.qs[0].tpl.kp);
    const kindB = await B.evaluate(() => p2p.qs[0].tpl.kp);
    ok('第 1 题两端题型一致', kindA === kindB, kindA + ' / ' + kindB);
    const totalA = await A.evaluate(() => p2p.qs.length);
    const totalB = await B.evaluate(() => p2p.qs.length);
    ok('两端题量一致', totalA === totalB && totalA > 0, totalA + ' / ' + totalB);

    /* 整局题型顺序都要一致 */
    const typesA = await A.evaluate(() => p2p.qs.map(x => x.tpl.kp).join('|'));
    const typesB = await B.evaluate(() => p2p.qs.map(x => x.tpl.kp).join('|'));
    ok('10 道题两端题型顺序一致', typesA === typesB, typesA.slice(0, 40) + ' / ' + typesB.slice(0, 40));

    /* ---------- 5. A 答对一题：B 要掉血、看到进度、被击中的提示 ---------- */
    const ansA0 = await A.evaluate(() => p2p.qs[p2p.idx].answer);
    await A.click('#p2pOpts .p2p-opt[data-i="' + ansA0 + '"]');
    await B.waitForFunction(() => document.querySelector('#p2pThemCnt').textContent.trim().indexOf('1 /') === 0,
      null, { timeout: 8000 });
    const cntB = await B.textContent('#p2pThemCnt');
    ok('B 那边看到对手进度变成 1 / N', cntB.trim().indexOf('1 /') === 0, cntB);
    const hpB = (await B.textContent('#p2pMeHp')).trim();
    ok('B 被攻击掉 20 点血（100 → 80）', hpB === '80', hpB);
    const flashB = await B.evaluate(() => document.querySelector('#p2pMeFlash').className);
    ok('B 那边闪了一下「被击中」', /p2p-flash on bad/.test(flashB), flashB);
    const hurtTxt = await B.textContent('#p2pMeFlash');
    ok('提示写的是掉多少血', hurtTxt.indexOf('被击中') >= 0, hurtTxt);
    const hpA0 = (await A.textContent('#p2pThemHp')).trim();
    ok('A 这边看到对手掉到 80 血', hpA0 === '80', hpA0);

    /* ---------- 6. 两边把剩下的题都答完 ---------- */
    async function finishAll(pg) {
      for (let guard = 0; guard < 60; guard++) {
        const phase = await pg.evaluate(() => p2p && p2p.phase);
        if (phase !== 'play') break;
        const idx = await pg.evaluate(() => p2p.qs[p2p.idx].answer);
        const n = await pg.evaluate(() => document.querySelectorAll('#p2pOpts .p2p-opt').length);
        if (!(idx >= 0 && idx < n)) break;
        await pg.click('#p2pOpts .p2p-opt[data-i="' + idx + '"]');
        await sleep(1100);
      }
    }
    await finishAll(A);
    await finishAll(B);

    await A.waitForFunction(() => p2p && p2p.phase === 'result', null, { timeout: 15000 });
    await B.waitForFunction(() => p2p && p2p.phase === 'result', null, { timeout: 15000 });
    ok('两边都到了结果页', true);

    await sleep(600);
    const aMe = (await A.textContent('#p2pResultMe')).trim();
    const bThem = (await B.textContent('#p2pResultThem')).trim();
    ok('A 的「我」血量 = B 的「对手」血量', aMe === bThem && aMe !== '', aMe + ' / ' + bThem);
    const bMe = (await B.textContent('#p2pResultMe')).trim();
    const aThem = (await A.textContent('#p2pResultThem')).trim();
    ok('B 的「我」血量 = A 的「对手」血量', bMe === aThem && bMe !== '', bMe + ' / ' + aThem);
    const lineA = await A.textContent('#p2pResultLine');
    ok('结果页给出胜负结论', /赢|打平|倒下|血多/.test(lineA), lineA);
    results.push('INFO A 结果：' + lineA);
    results.push('INFO B 结果：' + (await B.textContent('#p2pResultLine')));

    /* ---------- 7. 再来一局 ---------- */
    await A.click('#p2pAgainBtn');
    await A.waitForFunction(() => p2p && p2p.phase === 'play', null, { timeout: 15000 });
    await B.waitForFunction(() => p2p && p2p.phase === 'play', null, { timeout: 15000 });
    ok('「再来一局」两边都重开了', true);
    const seedA = await A.evaluate(() => p2p.seed);
    const seedB = await B.evaluate(() => p2p.seed);
    ok('重开用的是同一个种子', seedA === seedB, seedA + ' / ' + seedB);

    /* ---------- 8. 断开要通知到对面 ---------- */
    await B.evaluate(() => p2pClose());
    await A.waitForFunction(() => document.querySelector('#p2pToast, #toast') ? true : true, null, { timeout: 3000 });
    await sleep(900);
    const closed = await A.evaluate(() => p2p && p2p.done === true);
    ok('B 关掉后 A 这边对局被判为结束', closed === true, String(closed));
  } catch (e) {
    results.push('FAIL 异常 :: ' + e.message);
    fails++;
  }

  ok('全程没有 pageerror / console error', errors.length === 0, errors.slice(0, 3).join(' ｜ '));

  await browser.close();
  server.close();
  console.log(results.join('\n'));
  console.log('\n合计 ' + (results.filter(r => r.indexOf('PASS') === 0).length) + ' 项通过，' + fails + ' 项失败');
  process.exit(fails ? 1 : 0);
})();
