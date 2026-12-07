/* 量页面：node cdp-measure.js <url> <w> <h> <setup.js> <expr.js>
   在真实视口里跑 setup，再 eval expr，把返回值打成 JSON。
   用来确认「一屏到底放不放得下」，别靠肉眼看截图猜。 */
const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawn } = require('child_process');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

function arg(i, dflt) { return process.argv[i] !== undefined ? process.argv[i] : dflt; }
const url = arg(2);
const W = Number(arg(3, 1920));
const H = Number(arg(4, 950));
const setupFile = arg(5, null);
const exprFile = arg(6, null);
const MOBILE = process.env.MEASURE_MOBILE === '1';
const PORT = 9800 + Math.floor(Math.random() * 500);

if (!url || !exprFile) { console.error('用法: node cdp-measure.js <url> <w> <h> <setup.js> <expr.js>'); process.exit(1); }

const sleep = ms => new Promise(r => setTimeout(r, ms));

function getJSON(pathname) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: '127.0.0.1', port: PORT, path: pathname }, res => {
      let b = '';
      res.on('data', c => b += c);
      res.on('end', () => { try { resolve(JSON.parse(b)); } catch (e) { reject(e); } });
    });
    req.on('error', reject);
    req.setTimeout(4000, () => req.destroy(new Error('timeout')));
  });
}

(async () => {
  const profile = path.join(process.env.TEMP, 'cdpm_' + PORT);
  const child = spawn(EDGE, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=' + PORT,
    '--user-data-dir=' + profile,
    'about:blank'
  ], { stdio: 'ignore' });

  let list = null;
  for (let i = 0; i < 60 && !list; i++) {
    await sleep(200);
    try { list = await getJSON('/json/list'); } catch (e) {}
  }
  if (!list || !list.length) { child.kill(); throw new Error('连不上调试端口'); }

  const page = list.find(t => t.type === 'page') || list[0];
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.addEventListener('message', ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    } else if (msg.method) events.push(msg.method);
  });
  const send = (method, params) => new Promise((resolve, reject) => {
    const myId = ++id;
    pending.set(myId, { resolve, reject });
    ws.send(JSON.stringify({ id: myId, method, params: params || {} }));
  });

  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve);
    ws.addEventListener('error', reject);
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: W, height: H, deviceScaleFactor: 1, mobile: MOBILE
  });

  await send('Page.navigate', { url });
  for (let i = 0; i < 100 && events.indexOf('Page.loadEventFired') < 0; i++) await sleep(100);
  await sleep(800);

  const run = async (file) => {
    const code = fs.readFileSync(file, 'utf8');
    const r = await send('Runtime.evaluate', {
      expression: code, awaitPromise: false, returnByValue: true
    });
    if (r.exceptionDetails) throw new Error('eval 抛错: ' + JSON.stringify(r.exceptionDetails.exception && r.exceptionDetails.exception.description));
    return r.result.value;
  };

  if (setupFile && fs.existsSync(setupFile)) {
    try { await run(setupFile); } catch (e) { console.error('setup 失败: ' + e.message); }
    await sleep(700);
  }

  const val = await run(exprFile);
  console.log(JSON.stringify(val, null, 2));

  ws.close();
  child.kill();
  await sleep(200);
  process.exit(0);
})().catch(e => { console.error('ERR ' + e.message); process.exit(1); });
