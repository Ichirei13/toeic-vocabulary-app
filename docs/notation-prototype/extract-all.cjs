// 全問から「完成文」（空所に答えを入れ、正誤は直した文）を取り出す。
//   node extract-all.cjs <出力.json>      … [{id, sentence}]。取り出せなかった問題は件数と理由を表示
const fs = require('fs');
const path = require('path');

function loadData() {
  const s = fs.readFileSync(path.join(__dirname, '../../data/grammar.js'), 'utf8');
  const i = s.indexOf('[');
  const j = s.indexOf('\n];', i);
  return eval(s.slice(i, j + 2));
}

const BLANK = /-{3,}|\(\s*\)|（\s*）|\[\s*(-{3,})?\s*\]/;
const hasLatin = l => /[A-Za-z]{3,}/.test(l);
const hasJa = l => /[぀-ヿ一-鿿]/.test(l);

function clean(s) { return s.replace(/^[AB]:\s*/, '').replace(/\s+/g, ' ').replace(/\s+([,.?!;:])/g, '$1').trim(); }

// 問題文から、空所を含む英文の行を取り出す（指示文・日本語訳の行は除く）
function blankLine(q) {
  const lines = q.split('\n').map(l => l.trim()).filter(Boolean);
  const withBlank = lines.filter(l => BLANK.test(l) && hasLatin(l));
  return withBlank.length ? withBlank[withBlank.length - 1] : null;
}

function complete(x) {
  const t = x.type || 'choice';
  if (t === 'choice' && x.fix) {
    // 正誤: 下線部の記号 Ⓐ<u>...</u> を外し、誤りの箇所を fix に置き換える
    const parts = [...x.q.matchAll(/[Ⓐ-Ⓕ]<u>(.*?)<\/u>/g)].map(m => m[1]);
    const fixText = String(x.fix).replace(/\s*[（(].*?[)）]/g, '').trim();
    let n = 0;
    const s = x.q.split('\n').pop().replace(/[Ⓐ-Ⓕ]<u>(.*?)<\/u>/g, (m, p1) => (n++ === x.a ? fixText : p1));
    if (!parts.length || x.a >= parts.length) return null;
    return clean(s.replace(/<\/?u>/g, ''));
  }
  if (t === 'choice') {
    const l = blankLine(x.q);
    if (!l || !x.c || x.c[x.a] === undefined) return null;
    return clean(l.replace(BLANK, x.c[x.a]));
  }
  if (t === 'order') {
    const l = blankLine(x.q);
    if (!l || !Array.isArray(x.ans)) return null;
    return clean(l.replace(BLANK, x.ans.join(' ')));
  }
  if (t === 'input') {
    const l = blankLine(x.q);
    const ans = Array.isArray(x.ans) ? x.ans[0] : x.ans;
    if (!l || ans == null) return null;
    return clean(l.replace(BLANK, String(ans)));
  }
  return null;
}

// 残った記号（空所・下線・日本語）が入っていれば、完成文として怪しい
function suspicious(s) {
  if (!s) return '作れない';
  if (BLANK.test(s)) return '空所が残る';
  if (/[Ⓐ-Ⓕ]|<u>/.test(s)) return '下線記号が残る';
  if (hasJa(s)) return '日本語が混じる';
  if (!/[.?!]["”’']?$/.test(s)) return '文末が文でない';
  if ((s.match(/[A-Za-z]+/g) || []).length < 3) return '語数が少ない';
  return null;
}

function main() {
  const data = loadData().filter(x => !x.dup);
  const out = [];
  const skipped = {};
  const skippedIds = {};
  for (const x of data) {
    const s = complete(x);
    const why = suspicious(s);
    if (why) { skipped[why] = (skipped[why] || 0) + 1; (skippedIds[why] = skippedIds[why] || []).push(x.id); continue; }
    out.push({ id: x.id, sentence: s });
  }
  console.log(`出題 ${data.length} 問 → 完成文 ${out.length} 件`);
  console.log('取り出せなかった問題:', skipped);
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  if (process.env.SHOW) for (const [why, ids] of Object.entries(skippedIds)) console.log(why, ids.slice(0, 8).join(','));
}

if (require.main === module) main();
module.exports = { complete, suspicious, loadData };
