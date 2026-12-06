// 注釈（gold.json）の機械検査と、試作ページ用データ（pilot-data.js）の生成。
//   node docs/notation-prototype/check.cjs          … 検査して pilot-data.js を作る
// 検査: タグを外すと完成文に一致 / 入れ子が閉じている / 要素の中に要素を直接入れない /
//       節に V がある / 最上位に V がある（命令文があるので S は必須にしない）
const fs = require('fs');
const path = require('path');

const ELEMENTS = new Set(['S', 'V', 'O', 'C']);
const CLAUSES = new Set(['noun', 'adj', 'adv']);

function loadData() {
  const s = fs.readFileSync(path.join(__dirname, '../../data/grammar.js'), 'utf8');
  const i = s.indexOf('[');
  const j = s.indexOf('\n];', i);
  return eval(s.slice(i, j + 2));
}

// 問題から完成文を作る。作れないもの（記述・正誤）は null（gold の strip 結果との照合は飛ばす）
function completeSentence(x) {
  const t = x.type || 'choice';
  const blank = /-{3,}|\(\s*\)|\[\s*(-{3,})?\s*\]/;
  if (t === 'choice' && !x.fix) {
    const q = x.q.split('\n').slice(1).join(' ') || x.q;
    return q.replace(/\(\s*\)|-{3,}/, x.c[x.a]).replace(/\s+/g, ' ').trim();
  }
  if (t === 'order') {
    const l = x.q.split('\n').filter(l => blank.test(l)).pop();
    return l.replace(/\[\s*(-{3,})?\s*\]|-{3,}/, x.ans.join(' ')).replace(/\s+/g, ' ').trim();
  }
  return null;
}

// タグ付き文を木にする。{tag, children} / 文字列
function parse(tagged) {
  const root = { tag: 'root', children: [] };
  const stack = [root];
  const re = /<(\/?)([A-Za-z]+)>|([^<]+)/g;
  let m;
  while ((m = re.exec(tagged))) {
    if (m[3] !== undefined) { stack[stack.length - 1].children.push(m[3]); continue; }
    const closing = m[1] === '/';
    const tag = m[2];
    if (!ELEMENTS.has(tag) && !CLAUSES.has(tag)) throw new Error(`未知のタグ <${tag}>`);
    if (!closing) {
      const parent = stack[stack.length - 1];
      if (ELEMENTS.has(tag) && ELEMENTS.has(parent.tag)) throw new Error(`要素 <${parent.tag}> の中に要素 <${tag}> を直接入れた`);
      const node = { tag, children: [] };
      parent.children.push(node);
      stack.push(node);
    } else {
      const top = stack.pop();
      if (top.tag !== tag) throw new Error(`閉じタグが合わない: <${top.tag}> を </${tag}> で閉じた`);
    }
  }
  if (stack.length !== 1) throw new Error(`閉じていないタグ <${stack[stack.length - 1].tag}>`);
  return root;
}

function strip(tagged) { return tagged.replace(/<\/?[A-Za-z]+>/g, ''); }

// 直下の要素（節の中は見ない）にある要素タグを数える。節は境界
function directElements(node) {
  const out = [];
  (function walk(n) {
    for (const c of n.children) {
      if (typeof c === 'string') continue;
      if (ELEMENTS.has(c.tag)) { out.push(c.tag); walk(c); } // 要素の中の節は境界で止まる
      else if (CLAUSES.has(c.tag)) { /* 節の中は別の層 */ }
    }
  })(node);
  return out;
}

function checkTree(node, where, errors) {
  const layer = directElements(node);
  if (node.tag === 'root') {
    // 命令文（Please be aware ... など）には S がないので、S は必須にしない
    if (!layer.includes('V')) errors.push(`${where}: 最上位に V がない`);
  } else if (CLAUSES.has(node.tag)) {
    if (!layer.includes('V')) errors.push(`${where}: <${node.tag}> の中に V がない`);
  }
  (function walk(n) {
    for (const c of n.children) {
      if (typeof c === 'string') continue;
      if (CLAUSES.has(c.tag)) checkTree(c, where, errors);
      else walk(c);
    }
  })(node);
}

function main() {
  const gold = JSON.parse(fs.readFileSync(path.join(__dirname, 'gold.json'), 'utf8'));
  const data = loadData();
  const byId = new Map(data.map(x => [x.id, x]));
  const errors = [];
  const out = [];
  for (const g of gold) {
    const x = byId.get(g.id);
    if (!x) { errors.push(`${g.id}: 問題が無い`); continue; }
    let tree;
    try { tree = parse(g.tagged); } catch (e) { errors.push(`${g.id}: ${e.message}`); continue; }
    const plain = strip(g.tagged);
    const expect = completeSentence(x);
    if (expect !== null) {
      // 完成文に 2 文以上含む問題・対話は、gold 側が一部だけを切り出すことがあるので「含む」で見る
      if (plain.replace(/\s+/g, ' ') !== expect && !expect.includes(plain.replace(/\s+/g, ' '))) {
        errors.push(`${g.id}: タグを外した文が完成文と違う\n   gold:   ${plain}\n   完成文: ${expect}`);
      }
    }
    checkTree(tree, String(g.id), errors);
    out.push({ id: g.id, type: x.type || (x.fix ? 'fix' : 'choice'), book: x.b, chapter: x.ch_title, theme: x.th_title || '', tagged: g.tagged });
  }
  const dup = gold.map(g => g.id).filter((id, i, a) => a.indexOf(id) !== i);
  if (dup.length) errors.push(`ID の重複: ${dup.join(', ')}`);
  if (errors.length) {
    console.log(`NG ${errors.length} 件`);
    errors.forEach(e => console.log(' - ' + e));
    process.exit(1);
  }
  fs.writeFileSync(path.join(__dirname, 'pilot-data.js'), '// check.cjs が gold.json から作る。手で直さない\nconst PILOT = ' + JSON.stringify(out, null, 1) + ';\n');
  console.log(`OK ${out.length} 問（pilot-data.js を作った）`);
}

if (require.main === module) main();
module.exports = { parse, strip, completeSentence, checkTree };
