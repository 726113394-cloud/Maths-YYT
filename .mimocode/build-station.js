/* 把两个模块整份内联进站台。可重复运行：只替换 <template> 里的内容。
   站台 7.0.2 起是六个年级合在一个 index.html 里：模板带年级后缀（tpl-math4a / tpl-vert4a）。
   这里只同步四年级上册（数学思维闯关.html / 竖式练习台.html），其余年级模板原样留在 index.html 里。 */
const fs = require('fs');
const path = require('path');

/* 目录跟着脚本走：项目文件夹搬过家，写死绝对路径会直接读不到文件 */
const DIR = path.join(__dirname, '..');
const STATION = path.join(DIR, 'index.html');   /* 站台就是站点入口 */
const MAP = [
  ['tpl-math4a', path.join(DIR, '数学思维闯关.html')],
  ['tpl-vert4a', path.join(DIR, '竖式练习台.html')]
];

let shell = fs.readFileSync(STATION, 'utf8');

MAP.forEach(function (pair) {
  const id = pair[0];
  const file = pair[1];
  const body = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').trim();

  if (/<\/template/i.test(body)) throw new Error(file + ' 里出现了 </template>，不能内联');

  const open = '<template id="' + id + '">';
  const a = shell.indexOf(open);
  if (a < 0) throw new Error('站台里找不到 ' + open);
  const b = shell.indexOf('</template>', a + open.length);
  if (b < 0) throw new Error(id + ' 没有对应的 </template>');

  shell = shell.slice(0, a + open.length) + body + shell.slice(b);
  console.log('INLINE ' + id + '  ' + (body.length / 1024).toFixed(0) + ' KB');
});

fs.writeFileSync(STATION, shell, 'utf8');
console.log('WROTE ' + STATION + '  (' + (fs.statSync(STATION).size / 1024).toFixed(0) + ' KB)');
