// A・B が一致した文と、Sonnet が裁定した文を合わせて、最終の注釈データを作る。
//   node final.cjs <runs のフォルダ> <出力.json>
// 出力: [{id, sentence, tagged, source}]。tagged が null のものは未解決（要確認）。
//   source: agree（A と B が一致）/ A, B, new（Sonnet が選んだ・付け直した）/ unresolved
const fs = require('fs');
const path = require('path');
const { parse, strip, checkTree } = require('./check.cjs');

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
  const dir = process.argv[2];
  const outPath = process.argv[3];
  const merged = readJson(path.join(dir, 'all-result.json'));
  const adj = new Map();
  for (const f of fs.readdirSync(dir).filter(f => /^adj-out-\d+\.json$/.test(f))) {
    for (const x of readJson(path.join(dir, f)) || []) adj.set(x.id, x);
  }
  const out = [];
  const count = {};
  for (const m of merged) {
    let tagged = null, source = 'unresolved', note = '';
    if (m.status === 'agree') { tagged = m.tagged; source = 'agree'; }
    else {
      const a = adj.get(m.id);
      if (a && valid(m.sentence, a.tagged)) { tagged = a.tagged; source = a.pick === 'A' || a.pick === 'B' ? a.pick : 'new'; note = a.note || ''; }
    }
    count[source] = (count[source] || 0) + 1;
    out.push({ id: m.id, sentence: m.sentence, tagged, source, ...(note ? { note } : {}) });
  }
  console.log(`全 ${out.length} 文`, count);
  console.log(`注釈あり ${out.filter(x => x.tagged).length} 文 / 未解決 ${out.filter(x => !x.tagged).length} 文`);
  console.log('裁定の出力が読めた数:', adj.size);
  if (outPath) fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
}

main();
