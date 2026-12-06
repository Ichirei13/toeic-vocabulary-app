// 英文法記号の注釈データの生成: docs/notation-prototype/results/final3.json → data/grammar_notation.js
// 使い方: node tools/build_grammar_notation.mjs [元のファイル.json] [--out <ファイル>]
// タグを外すと sentence に一致すること・タグが閉じていることを検査し、通らないものがあれば、ファイルを書かずに終了コード 1。
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SRC = path.join(ROOT, 'docs', 'notation-prototype', 'results', 'final3.json');
const DEFAULT_OUT = path.join(ROOT, 'data', 'grammar_notation.js');
const N = createRequire(import.meta.url)('../src/notation.js');

// 検査を通った注釈だけを { 問題ID: タグ付きの英文 } にする。通らないものは理由を problems に積む（tagged が null のものは黙って飛ばす）
export function buildNotationTable(final) {
  const table = {};
  const problems = [];
  for (const x of final) {
    if (!x || !x.tagged) continue;
    try { N.parseNotation(x.tagged); }
    catch (e) { problems.push(`${x.id}: ${e.message}`); continue; }
    if (N.stripNotation(x.tagged) !== x.sentence) { problems.push(`${x.id}: タグを外した文が sentence と違う`); continue; }
    table[String(x.id)] = x.tagged;
  }
  return { table, problems };
}

export function formatNotationFile(table) {
  const ids = Object.keys(table).sort((a, b) => Number(a) - Number(b));
  const body = ids.map(id => `${JSON.stringify(id)}:${JSON.stringify(table[id])}`).join(',\n');
  return '// tools/build_grammar_notation.mjs が作る。手で直さない（元: docs/notation-prototype/results/final3.json）\n'
    + '// 問題 ID → タグ付きの英文。解説の「英文法記号」ボタンを初めて押したときだけ読む（js/grammar-notation.js）。\n'
    + `const GRAMMAR_NOTATION = {\n${body}\n};\n`;
}

async function main() {
  const args = process.argv.slice(2);
  const outIdx = args.indexOf('--out');
  const out = outIdx >= 0 ? args[outIdx + 1] : DEFAULT_OUT;
  const src = args.filter((a, i) => !a.startsWith('--') && i !== outIdx + 1)[0] || DEFAULT_SRC;
  const { table, problems } = buildNotationTable(JSON.parse(await readFile(src, 'utf8')));
  if (problems.length) {
    console.error(`NG ${problems.length} 件（ファイルは書かない）`);
    problems.forEach(p => console.error(' - ' + p));
    process.exit(1);
  }
  await writeFile(out, formatNotationFile(table));
  console.log(`OK ${Object.keys(table).length} 文 → ${path.relative(ROOT, out)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
