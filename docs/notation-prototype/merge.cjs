// Haiku の出力（A 回・B 回）を統合して検査する。
//   node merge.cjs <runs のフォルダ> [出力.json]
// runs/ にある in-NN.json（入力）と out-A-NN.json / out-B-NN.json（出力）を読む。
// 各問題を検査（タグを外した文の一致・入れ子・節の V・最上位の S と V）し、A と B の構造（タグの種類と範囲）が一致するかを見る。
//   status: agree（A と B が一致）/ disagree（不一致）/ single（片方だけ有効）/ invalid（どちらも無効）/ missing（出力なし）
const fs = require('fs');
const path = require('path');
const { parse, strip, checkTree } = require('./check.cjs');
const { keys, same } = require('./compare.cjs');

function readJson(p) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } }

function validOne(q, tagged) {
  if (typeof tagged !== 'string') return null;
  let tree;
  try { tree = parse(tagged); } catch { return null; }
  if (strip(tagged) !== q.sentence) return null;
  const errors = [];
  checkTree(tree, String(q.id), errors);
  return errors.length ? null : tagged;
}

function main() {
  const dir = process.argv[2];
  const outPath = process.argv[3];
  const files = fs.readdirSync(dir).filter(f => /^in-\d+\.json$/.test(f)).sort();
  const results = [];
  const filesMissing = { A: [], B: [] };
  for (const f of files) {
    const n = f.match(/in-(\d+)/)[1];
    const input = readJson(path.join(dir, f)) || [];
    const run = {};
    for (const pass of ['A', 'B']) {
      const o = readJson(path.join(dir, `out-${pass}-${n}.json`));
      if (!o) filesMissing[pass].push(n);
      run[pass] = new Map((o || []).map(x => [x.id, x.tagged]));
    }
    for (const q of input) {
      const a = validOne(q, run.A.get(q.id));
      const b = validOne(q, run.B.get(q.id));
      let status;
      if (run.A.size === 0 && run.B.size === 0) status = 'missing';
      else if (a && b) status = same(keys(a, () => true), keys(b, () => true)) ? 'agree' : 'disagree';
      else if (a || b) status = 'single';
      else status = 'invalid';
      results.push({ id: q.id, sentence: q.sentence, status, A: a, B: b, tagged: status === 'agree' ? a : null });
    }
  }
  const count = {};
  results.forEach(r => { count[r.status] = (count[r.status] || 0) + 1; });
  console.log(`全 ${results.length} 問`, count);
  console.log('出力ファイルが無い番号 A:', filesMissing.A.join(',') || 'なし', ' B:', filesMissing.B.join(',') || 'なし');
  if (outPath) fs.writeFileSync(outPath, JSON.stringify(results, null, 1));
}

main();
