// 確認ページ（review.html）用のデータ review-data.js を作る。
//   node docs/notation-prototype/build-review-data.cjs
// 入力: results/final3.json（注釈）、results/check-with-explanation.json と results/check3/（解説との突き合わせ）、data/grammar.js
// 出力: review-data.js（生成物。手で直さない）
const fs = require('fs');
const path = require('path');
const { loadData } = require('./extract-all.cjs');

const BOOK = { kin: '金の文法', sekai: '世界一', polaris2: 'ポラリス2', polaris3: 'ポラリス3', toplevel: 'トップレベル', tokkou: '世界一 特別講座' };

function readJson(p) { return JSON.parse(fs.readFileSync(path.join(__dirname, p), 'utf8')); }

// 出どころを 1 つの印にまとめる。強さの順: explanation（解説に合わせて直した）> checked（解説と合っていると確かめた）> re（再注釈）> adjudicated（Sonnet が裁定）> agree（A・B が一致）
function origin(x, checked) {
  if (!x.tagged) return 'none';
  if (checked.get(x.id) === 'conflict' || x.source === 'explanation') return 'explanation';
  if (checked.get(x.id) === 'consistent') return 'checked';
  if (/^re-/.test(x.source)) return 're';
  if (x.source === 'agree') return 'agree';
  return 'adjudicated';
}

function main() {
  const data = new Map(loadData().map(x => [x.id, x]));
  const final = readJson('results/final3.json');
  const checked = new Map();
  for (const c of readJson('results/check-with-explanation.json')) checked.set(c.id, c.verdict);
  const dir = path.join(__dirname, 'results/check3');
  for (const f of fs.readdirSync(dir).filter(f => /^chk-out-\d+\.json$/.test(f))) {
    for (const c of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) checked.set(c.id, c.verdict);
  }
  const out = [];
  for (const x of final) {
    if (!x.tagged) continue;
    const d = data.get(x.id);
    if (!d) continue;
    const o = origin(x, checked);
    out.push({
      id: x.id,
      book: BOOK[d.b] || d.b,
      chapter: d.ch_title || '',
      theme: d.th_title || '',
      tagged: x.tagged,
      origin: o,
      changed: x.prev2 ? 1 : 0, // 再注釈で変わった
      verdict: checked.get(x.id) || '', // 解説との突き合わせの結果（consistent / conflict / unclear / no-claim）
      exp: d.exp || '',
    });
  }
  const count = {};
  out.forEach(x => { count[x.origin] = (count[x.origin] || 0) + 1; });
  console.log(`${out.length} 文`, count);
  fs.writeFileSync(path.join(__dirname, 'review-data.js'), '// build-review-data.cjs が作る。手で直さない\nconst REVIEW = ' + JSON.stringify(out) + ';\n');
}

main();
