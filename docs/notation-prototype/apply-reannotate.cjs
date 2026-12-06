// 再注釈の結果（final.cjs の出力）を、現行の最終データに反映する。
//   node apply-reannotate.cjs <現行 final2.json> <再注釈の final.json> <出力 final3.json>
// 注釈が変わった文だけ置き換える。元の注釈は prev2 に残し、source は 're-<元の出どころ>' にする。
const fs = require('fs');
const { keys, same } = require('./compare.cjs');
const [, , curPath, newPath, outPath] = process.argv;
const cur = JSON.parse(fs.readFileSync(curPath, 'utf8'));
const neu = new Map(JSON.parse(fs.readFileSync(newPath, 'utf8')).filter(x => x.tagged).map(x => [x.id, x]));
let changed = 0, same_ = 0;
const out = cur.map(x => {
  const n = neu.get(x.id);
  if (!n) return x;
  if (same(keys(n.tagged, () => true), keys(x.tagged, () => true))) { same_++; return x; }
  changed++;
  return { ...x, prev2: x.tagged, prev2Source: x.source, tagged: n.tagged, source: 're-' + n.source };
});
console.log(`再注釈 ${neu.size} 文: 変わった ${changed} / 同じ ${same_}`);
fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
