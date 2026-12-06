// 注釈の突き合わせ。
//   node compare.cjs <基準.json> <出力A.json> [出力B.json]
// 基準・出力は [{id, tagged}]。タグを外した文の中の位置（空白を除いた範囲）で、タグごとの範囲を比べる。
const fs = require('fs');
const { parse } = require('./check.cjs');

const ELEMENTS = new Set(['S', 'V', 'O', 'C']);

function spans(tagged) {
  const tree = parse(tagged);
  const out = [];
  let pos = 0;
  let plain = '';
  (function walk(n) {
    for (const c of n.children) {
      if (typeof c === 'string') { pos += c.length; plain += c; continue; }
      const start = pos;
      walk(c);
      out.push({ tag: c.tag, start, end: pos });
    }
  })(tree);
  // 範囲の端の空白を落とす
  return out.map(s => {
    let { start, end } = s;
    while (start < end && /\s/.test(plain[start])) start++;
    while (end > start && /\s/.test(plain[end - 1])) end--;
    return { tag: s.tag, start, end };
  });
}

const key = s => `${s.tag}:${s.start}-${s.end}`;
const keys = (tagged, filter) => spans(tagged).filter(s => filter(s.tag)).map(key).sort();
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

function f1(goldKeys, outKeys) {
  const g = new Map(); goldKeys.forEach(k => g.set(k, (g.get(k) || 0) + 1));
  let tp = 0;
  outKeys.forEach(k => { if (g.get(k) > 0) { tp++; g.set(k, g.get(k) - 1); } });
  return { tp, p: outKeys.length, r: goldKeys.length };
}

function load(p) { return new Map(JSON.parse(fs.readFileSync(p, 'utf8')).map(x => [x.id, x.tagged])); }

function evaluate(gold, run, label, verbose) {
  const filters = {
    節: t => !ELEMENTS.has(t),
    要素: t => ELEMENTS.has(t),
    全部: () => true,
  };
  const res = {};
  for (const [name, f] of Object.entries(filters)) res[name] = { exact: 0, tp: 0, p: 0, r: 0 };
  const diffs = [];
  for (const [id, g] of gold) {
    const o = run.get(id);
    if (o === undefined) continue;
    for (const [name, f] of Object.entries(filters)) {
      const gk = keys(g, f), ok = keys(o, f);
      if (same(gk, ok)) res[name].exact++;
      const m = f1(gk, ok);
      res[name].tp += m.tp; res[name].p += m.p; res[name].r += m.r;
    }
    if (!same(keys(g, () => true), keys(o, () => true))) diffs.push(id);
  }
  console.log(`\n== ${label}（${gold.size} 問）`);
  for (const [name, m] of Object.entries(res)) {
    const prec = m.tp / m.p, rec = m.tp / m.r;
    console.log(`${name}: 問題ごとに完全一致 ${m.exact}/${gold.size}（${(m.exact / gold.size * 100).toFixed(0)}%） / タグ単位 適合率 ${(prec * 100).toFixed(1)}% 再現率 ${(rec * 100).toFixed(1)}%`);
  }
  if (verbose) {
    console.log(`全部が完全一致しない問題: ${diffs.length} 問`);
    for (const id of diffs) console.log(`\n#${id}\n  基準: ${gold.get(id)}\n  出力: ${run.get(id)}`);
  }
  return diffs;
}

if (require.main === module) {
  const [, , goldP, aP, bP] = process.argv;
  const gold = load(goldP);
  const A = load(aP);
  const dA = evaluate(gold, A, 'A と基準', !bP || process.env.VERBOSE === '1');
  if (bP) {
    const B = load(bP);
    evaluate(gold, B, 'B と基準', process.env.VERBOSE === '1');
    // 二重生成: A と B が（全部）一致した問題のうち、基準とも一致する割合
    let agree = 0, agreeRight = 0, disagree = 0, disagreeA = 0;
    for (const [id, g] of gold) {
      const a = keys(A.get(id), () => true), b = keys(B.get(id), () => true), gk = keys(g, () => true);
      if (same(a, b)) { agree++; if (same(a, gk)) agreeRight++; }
      else { disagree++; if (same(a, gk) || same(b, gk)) disagreeA++; }
    }
    console.log(`\n== 二重生成（A と B）`);
    console.log(`A と B が一致: ${agree}/${gold.size} 問。そのうち基準とも一致: ${agreeRight} 問（${agree ? (agreeRight / agree * 100).toFixed(0) : '-'}%）`);
    console.log(`A と B が不一致: ${disagree} 問。そのうちどちらかが基準と一致: ${disagreeA} 問`);
  }
}
module.exports = { spans, keys, same };
