// 解説の太字（H1）の全問生成を、バッチに分けて回すための道具。
//   node tools/emphasis_batches.mjs split <出力フォルダ> [--size 55]
//     まだ太字データのない問題（再掲 dup は除く）を、[{ id, exp }] のバッチ in-NN.json に分けて書く。
//   node tools/emphasis_batches.mjs merge <結果フォルダ>
//     out-NN.json（[{ id, phrases }]）を検査し、通った問題だけ docs/emphasis/results/emphasis.json に足す。
//     落ちた問題は一覧にして出し、終了コード 1（そのバッチだけ作り直す）。
// 基準: docs/emphasis/annotate-prompt.md
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRawGrammar, checkEntry } from './build_grammar_emphasis.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EMPHASIS_JSON = path.join(ROOT, 'docs', 'emphasis', 'results', 'emphasis.json');

async function readEntries() {
  try { return JSON.parse(await readFile(EMPHASIS_JSON, 'utf8')); } catch (e) { return []; }
}

export function splitBatches(raw, doneIds, size) {
  const todo = raw.filter(q => !q.dup && q.exp && !doneIds.has(q.id)).map(q => ({ id: q.id, exp: q.exp }));
  const batches = [];
  for (let i = 0; i < todo.length; i += size) batches.push(todo.slice(i, i + size));
  return batches;
}

export function mergeResults(existing, results, byId) {
  const map = new Map(existing.map(x => [x.id, x]));
  const rejected = [];
  let added = 0;
  for (const x of results) {
    const bad = checkEntry(x, byId);
    if (bad.length) { rejected.push(`${x && x.id}: ${bad.join(' / ')}`); continue; }
    if (!map.has(x.id)) added++;
    map.set(x.id, { id: x.id, phrases: x.phrases });
  }
  const merged = [...map.values()].sort((a, b) => a.id - b.id);
  return { merged, rejected, added };
}

async function main() {
  const [cmd, dir, ...rest] = process.argv.slice(2);
  if (!dir || !['split', 'merge'].includes(cmd)) {
    console.error('使い方: node tools/emphasis_batches.mjs split <出力フォルダ> [--size 55] | merge <結果フォルダ>');
    process.exit(2);
  }
  const raw = await loadRawGrammar();
  if (cmd === 'split') {
    const si = rest.indexOf('--size');
    const size = si >= 0 ? Number(rest[si + 1]) : 55;
    const done = new Set((await readEntries()).map(x => x.id));
    const batches = splitBatches(raw, done, size);
    await mkdir(dir, { recursive: true });
    for (let i = 0; i < batches.length; i++) {
      await writeFile(path.join(dir, `in-${String(i + 1).padStart(2, '0')}.json`), JSON.stringify(batches[i]) + '\n');
    }
    console.log(`${batches.reduce((n, b) => n + b.length, 0)} 問を ${batches.length} バッチに分けた（済み ${done.size} 問は除く）→ ${dir}`);
    return;
  }
  const byId = new Map(raw.map(q => [q.id, q]));
  const files = (await readdir(dir)).filter(f => /^out-\d+\.json$/.test(f)).sort();
  let results = [];
  for (const f of files) {
    try { results = results.concat(JSON.parse(await readFile(path.join(dir, f), 'utf8'))); }
    catch (e) { console.error(`読めない: ${f}（${e.message}）`); process.exitCode = 1; }
  }
  const { merged, rejected, added } = mergeResults(await readEntries(), results, byId);
  await writeFile(EMPHASIS_JSON, JSON.stringify(merged, null, 1) + '\n');
  console.log(`結果 ${results.length} 件 → 新しく ${added} 問を足し、合計 ${merged.length} 問（${files.length} ファイル）`);
  if (rejected.length) {
    console.error(`NG ${rejected.length} 件（足していない。該当バッチを作り直す）`);
    rejected.slice(0, 60).forEach(p => console.error(' - ' + p));
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
