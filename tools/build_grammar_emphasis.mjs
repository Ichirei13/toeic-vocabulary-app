// 解説の太字（H1）のデータの生成: docs/emphasis/results/emphasis.json → data/grammar_emphasis.js
// 使い方: node tools/build_grammar_emphasis.mjs [--prune] [--src 元.json] [--out 出力.js]
//   元のファイルは [{ "id": 問題ID, "phrases": ["本文に現れる語句", ...] }, ...]。
//   検査（src/emphasis.js の validateEmphasis）を通らないものがあれば、ファイルを書かずに終了コード 1。
//   --prune: 通らない語句（本文を直して一致しなくなったものなど）を元のファイルから取り除いたうえで、作り直す。
// 手順の全体と太字の付け方の基準: docs/emphasis/annotate-prompt.md
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SRC = path.join(ROOT, 'docs', 'emphasis', 'results', 'emphasis.json');
const DEFAULT_OUT = path.join(ROOT, 'data', 'grammar_emphasis.js');
const E = createRequire(import.meta.url)('../src/emphasis.js');

export async function loadRawGrammar(file = path.join(ROOT, 'data', 'grammar.js')) {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext((await readFile(file, 'utf8')) + '\n;this.__RAW = RAW_GRAMMAR;', ctx, { filename: file });
  return JSON.parse(JSON.stringify(ctx.__RAW));
}

// 1 件ぶんの検査。問題がなければ空の配列
export function checkEntry(entry, byId) {
  if (!entry || !Number.isInteger(entry.id)) return ['id が整数ではない'];
  const ex = byId.get(entry.id);
  if (!ex) return ['その ID の問題がない'];
  if (ex.dup) return [`再掲の問題には付けない（残す方の ${ex.dup} に付ける）`];
  return E.validateEmphasis(ex.exp, entry.phrases);
}

// 検査を通った語句だけを { 問題ID: [語句] } にする。通らないものは理由を problems に積む。語句が 0 個のものは表に入れない
export function buildEmphasisTable(entries, byId) {
  const table = {};
  const problems = [];
  const seen = new Set();
  for (const x of entries) {
    const bad = checkEntry(x, byId);
    if (bad.length) { problems.push(`${x && x.id}: ${bad.join(' / ')}`); continue; }
    if (seen.has(x.id)) { problems.push(`${x.id}: 同じ ID が 2 回ある`); continue; }
    seen.add(x.id);
    if (x.phrases.length) table[String(x.id)] = x.phrases;
  }
  return { table, problems };
}

// 通らない語句を取り除いた元データを返す（--prune 用）。ID が無効・再掲のものは丸ごと外す
export function pruneEntries(entries, byId) {
  const out = [];
  const kept = [];
  for (const x of entries) {
    const ex = x && byId.get(x.id);
    if (!ex || ex.dup || !Array.isArray(x.phrases)) continue;
    const phrases = x.phrases.filter(p => E.validateEmphasis(ex.exp, [p]).length === 0);
    const ok = E.validateEmphasis(ex.exp, phrases).length === 0 ? phrases : phrases.slice(0, 1);
    out.push({ id: x.id, phrases: ok });
    if (ok.length !== x.phrases.length) kept.push(x.id);
  }
  return { entries: out, changed: kept };
}

export function formatEmphasisFile(table) {
  const ids = Object.keys(table).sort((a, b) => Number(a) - Number(b));
  const body = ids.map(id => `${JSON.stringify(id)}:${JSON.stringify(table[id])}`).join(',\n');
  return '// tools/build_grammar_emphasis.mjs が作る。手で直さない（元: docs/emphasis/results/emphasis.json）\n'
    + '// 問題 ID → 解説で太字にする語句（本文に現れる文字列。最初の一致を太字にする）。ドリルを始めるときに遅延で読む（js/grammar-emphasis.js）。\n'
    + `const GRAMMAR_EMPHASIS = {\n${body}\n};\n`;
}

async function main() {
  const args = process.argv.slice(2);
  const val = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
  const src = val('--src') || DEFAULT_SRC;
  const out = val('--out') || DEFAULT_OUT;
  const byId = new Map((await loadRawGrammar()).map(q => [q.id, q]));
  let entries = JSON.parse(await readFile(src, 'utf8'));
  if (args.includes('--prune')) {
    const r = pruneEntries(entries, byId);
    entries = r.entries;
    await writeFile(src, JSON.stringify(entries, null, 1) + '\n');
    console.log(`prune: ${r.changed.length} 件の語句を取り除いた${r.changed.length ? '（ID: ' + r.changed.join(', ') + '）' : ''}`);
  }
  const { table, problems } = buildEmphasisTable(entries, byId);
  if (problems.length) {
    console.error(`NG ${problems.length} 件（ファイルは書かない）`);
    problems.forEach(p => console.error(' - ' + p));
    process.exit(1);
  }
  await writeFile(out, formatEmphasisFile(table));
  console.log(`OK ${Object.keys(table).length} 問 → ${path.relative(ROOT, out)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
