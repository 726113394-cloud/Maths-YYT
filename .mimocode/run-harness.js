/* 跑自测：node run-harness.js <目标html> <harness.js> [虚拟时间ms]
   做法：把 harness 注入页面副本 → 无头 Edge 打开（--virtual-time-budget 让定时器快点走完）
   → --dump-dom 拿回 #__out 的文本 → 只打 PASS/FAIL/INFO/JSERROR 行。 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const target = process.argv[2];
const harnessFile = process.argv[3];
const budget = Number(process.argv[4] || 6000);
if (!target || !harnessFile) {
  console.error('用法: node run-harness.js <目标html> <harness.js> [虚拟时间ms]');
  process.exit(2);
}

const src = fs.readFileSync(target, 'utf8');
const harness = fs.readFileSync(harnessFile, 'utf8');
const injected =
  '<div id="__out" style="white-space:pre-wrap;font-size:12px;padding:8px;background:#fff;color:#111"></div>\n' +
  '<script>\n' + harness + '\n</scr' + 'ipt>\n';
const at = src.lastIndexOf('</body>');
if (at < 0) throw new Error('找不到 </body>');
const outPath = path.join(process.env.TEMP, 'mimo_h_' + path.basename(harnessFile).replace(/\.js$/, '') + '.html');
fs.writeFileSync(outPath, src.slice(0, at) + injected + src.slice(at), 'utf8');

const profile = path.join(process.env.TEMP, 'hr_' + Date.now());
const r = spawnSync(EDGE, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--user-data-dir=' + profile,
  '--virtual-time-budget=' + budget,
  '--window-size=1920,950',
  '--dump-dom',
  'file:///' + outPath.replace(/\\/g, '/')
], { encoding: 'utf8', maxBuffer: 60 * 1024 * 1024 });

if (r.status !== 0 && !r.stdout) {
  console.error('浏览器跑不起来: ' + (r.stderr || '').slice(0, 400));
  process.exit(3);
}
const html = r.stdout || '';
const m = /<div id="__out"[^>]*>([\s\S]*?)<\/div>/.exec(html);
if (!m) {
  console.error('没找到 #__out —— 页面可能没跑完脚本');
  process.exit(4);
}
const text = m[1]
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ');
const lines = text.split('\n').filter(l => /^(PASS|FAIL|INFO|JSERROR)/.test(l.trim()));
const pass = lines.filter(l => l.startsWith('PASS')).length;
const fail = lines.filter(l => l.startsWith('FAIL') || l.startsWith('JSERROR')).length;
lines.forEach(l => console.log(l));
console.log('--- ' + path.basename(harnessFile) + ' : PASS ' + pass + ' / FAIL ' + fail);
process.exit(fail ? 1 : 0);
