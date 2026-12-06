// 解説との突き合わせ（Haiku）の結果を集計し、解説に合わせて直した最終データを作る。
//   node chk-merge.cjs <runs のフォルダ> <final.json> <出力 final2.json> [突き合わせ結果.json]
// 解説は正しいものとして扱うので、verdict が conflict で、fixed が検査を通るものは、tagged を fixed に置き換える。
//   source は 'explanation'（解説に合わせて直した）に変える。元の注釈は prev に残す。
const fs = require('fs');
const path = require('path');
const { parse, strip, checkTree } = require('./check.cjs');
const { keys, same } = require('./compare.cjs');

function readJson(p) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } }

function valid(sentence, tagged) {
  if (typeof tagged !== 'string') return false;
  let tree;
  try { tree = parse(tagged); } catch { return false; }
  if (strip(tagged) !== sentence) return false;
  const errors = [];
  checkTree(tree, '', errors);
  return errors.length === 0;
}

function main() {
  const [, , dir, finalPath, outPath, chkOutPath] = process.argv;
  const final = readJson(finalPath);
  const byId = new Map(final.map(x => [x.id, x]));
  const chk = [];
  for (const f of fs.readdirSync(dir).filter(f => /^chk-out-\d+\.json$/.test(f)).sort()) {
    const n = f.match(/(\d+)/)[1];
    const inp = readJson(path.join(dir, `chk-in-${n}.json`)) || [];
    const out = new Map((readJson(path.join(dir, f)) || []).map(x => [x.id, x]));
    for (const q of inp) {
      const o = out.get(q.id);
      chk.push({ id: q.id, sentence: q.sentence, tagged: q.tagged, exp: q.exp, ...(o || { verdict: 'missing' }) });
    }
  }
  const count = {};
  chk.forEach(c => { count[c.verdict] = (count[c.verdict] || 0) + 1; });
  console.log(`突き合わせ ${chk.length} 問`, count);

  let applied = 0, rejected = 0, noChange = 0;
  const next = final.map(x => ({ ...x }));
  const idx = new Map(next.map(x => [x.id, x]));
  for (const c of chk) {
    if (c.verdict !== 'conflict') continue;
    if (!c.fixed || !valid(c.sentence, c.fixed)) { rejected++; c.fixedValid = false; continue; }
    if (same(keys(c.fixed, () => true), keys(c.tagged, () => true))) { noChange++; c.fixedValid = true; c.noChange = true; continue; }
    const t = idx.get(c.id);
    t.prev = t.tagged; t.prevSource = t.source; t.tagged = c.fixed; t.source = 'explanation';
    c.fixedValid = true; applied++;
  }
  console.log(`conflict のうち: 反映 ${applied} / 注釈が変わらない ${noChange} / fixed が検査を通らず見送り ${rejected}`);
  if (outPath) fs.writeFileSync(outPath, JSON.stringify(next, null, 1));
  if (chkOutPath) fs.writeFileSync(chkOutPath, JSON.stringify(chk, null, 1));
}

main();
