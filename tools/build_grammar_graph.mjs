// 文法グラフの生成: アプリの問題 + Vault（概念・Trap・問題ノート）→ data/grammar_graph.js
// 使い方: node tools/build_grammar_graph.mjs <Vault のパス> [--keep-single-rules] [--out <ファイル>] [--concepts-out <ファイル>]
//        data/grammar_graph.js と一緒に、絞り込み用の小さな表 data/grammar_concepts.js（問題 ID → 概念）も作る。
//        （Vault は環境変数 VAULT_DIR でも指定可）
// 既定では、問題が 1 つだけのルールはノードにせず問題を章に直接つなぐ。--keep-single-rules で全ルールをノードにする。
// 未対応の問題が 1 問でもある、またはリンク先の概念・Trap が Vault にない場合は、ファイルを書かずに終了コード 1。
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadVault } from './lib/vault.mjs';
import { matchQuestions } from './lib/match.mjs';
import { buildModel } from './lib/model.mjs';
import { encodeGraph, encodeConcepts } from './lib/encode.mjs';
import { loadRawGrammar } from './check_mapping.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_OUT = path.join(ROOT, 'data', 'grammar_graph.js');
const DEFAULT_CONCEPTS_OUT = path.join(ROOT, 'data', 'grammar_concepts.js');
const requireCjs = createRequire(import.meta.url);

// question_analysis.json の 1 問分析結果を matched.byApp へ反映する（主概念・副概念・Trap・解法タイプ・着眼点）。
export function applyQuestionAnalysis(byApp, data) {
  const qRaw = data && data.questions;
  const records = Array.isArray(data)
    ? data
    : Array.isArray(qRaw)
      ? qRaw
      : (qRaw && typeof qRaw === 'object' ? Object.values(qRaw) : []);
  let applied = 0;
  for (const rec of records) {
    if (!rec || !Number.isInteger(rec.app_id)) continue;
    let entry = byApp.get(rec.app_id);
    if (!entry) { entry = { practiceId: rec.vault_practice_id ?? rec.app_id, conceptIds: [], trapIds: [] }; byApp.set(rec.app_id, entry); }
    const primary = typeof rec.primary_concept === 'string' ? rec.primary_concept.trim() : '';
    entry.primaryConceptId = primary;
    entry.secondaryConceptIds = Array.isArray(rec.secondary_concepts)
      ? rec.secondary_concepts.map(s => String(s).trim()).filter(s => s && s !== primary)
      : [];
    if (Array.isArray(rec.traps)) entry.trapIds = rec.traps.map(s => String(s).trim()).filter(Boolean);
    entry.solveType = typeof rec.solve_type === 'string' ? rec.solve_type.trim() : '';
    entry.point = typeof rec.point === 'string' ? rec.point.trim() : '';
    applied++;
  }
  return applied;
}

// Vault の app_question_map.json（アプリの id → ノードの id。tools/vault_sync/app_question_map.py が作る）を読む。
// 無ければ null（従来どおり ID・本文・並び順で対応づける）
export async function loadAppQuestionMap(vaultDir) {
  try {
    const data = JSON.parse(await readFile(path.join(vaultDir, 'app_question_map.json'), 'utf8'));
    return new Map(Object.entries(data.questions || {}).map(([id, e]) => [Number(id), e.vault_id]));
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}

// モデルを作り、書き出してはいけない問題を集める（座標・ファイル出力はしない）。
export function assemble(app, vault, matched, options = {}) {
  const model = buildModel(
    { app, byApp: matched.byApp, concepts: vault.concepts, traps: vault.traps },
    { collapseSingleRuleQuestions: options.collapseSingleRuleQuestions !== false });
  const problems = [];
  if (matched.unmatched.length) problems.push(`Vault に対応のない問題が ${matched.unmatched.length} 問: ${matched.unmatched.join(', ')}`);
  if (model.dangling.length) problems.push(`リンク先が Vault にない概念・Trap が ${model.dangling.length} 件: ${model.dangling.join(', ')}`);
  return { model, problems };
}

function parseArgs(argv) {
  const opts = { vaultDir: process.env.VAULT_DIR, collapseSingleRuleQuestions: true, out: DEFAULT_OUT, conceptsOut: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--keep-single-rules') opts.collapseSingleRuleQuestions = false;
    else if (a === '--out') {
      const v = argv[++i];
      if (!v || v.startsWith('--')) throw new Error('--out にはファイル名が要ります');
      opts.out = path.resolve(v);
    }
    else if (a === '--concepts-out') {
      const v = argv[++i];
      if (!v || v.startsWith('--')) throw new Error('--concepts-out にはファイル名が要ります');
      opts.conceptsOut = path.resolve(v);
    }
    else if (a.startsWith('--')) throw new Error('知らないオプション: ' + a);
    else opts.vaultDir = a;
  }
  // 概念の表の出力先: 指定がなければ、既定の出力のときは data/、--out を変えたときはその隣（試作で data/ を汚さない）
  if (!opts.conceptsOut) opts.conceptsOut = opts.out === DEFAULT_OUT ? DEFAULT_CONCEPTS_OUT : path.join(path.dirname(opts.out), 'grammar_concepts.js');
  return opts;
}

async function main() {
  let opts;
  try { opts = parseArgs(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(2); }
  if (!opts.vaultDir) {
    console.error('使い方: node tools/build_grammar_graph.mjs <Vault のパス> [--keep-single-rules] [--out <ファイル>] [--concepts-out <ファイル>]（または環境変数 VAULT_DIR）');
    process.exit(2);
  }
  const { layout } = await import('./lib/layout.mjs'); // d3-force が要るので、使うときだけ読む

  // 本の復習テストの再掲（dup 付き）は出題しないので、グラフにも入れない（残す方の問題だけを置く）
  const app = (await loadRawGrammar()).filter(q => !q.dup);
  const vault = await loadVault(opts.vaultDir);
  const matched = matchQuestions(app, vault.questions, await loadAppQuestionMap(opts.vaultDir));
  const analysisPath = path.join(opts.vaultDir, 'question_analysis.json');
  try {
    const rawAnalysis = JSON.parse(await readFile(analysisPath, 'utf8'));
    const nApplied = applyQuestionAnalysis(matched.byApp, rawAnalysis);
    console.log(`question_analysis.json を反映: ${nApplied} 問`);
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  const { model, problems } = assemble(app, vault, matched, opts);

  if (problems.length) {
    console.error('生成を中止します（ファイルは書きません）:');
    for (const p of problems) console.error('  - ' + p);
    process.exit(1);
  }

  const { x, y } = layout(model);
  const src = encodeGraph(model, x, y);
  await writeFile(opts.out, src);
  const conceptsSrc = encodeConcepts(model, {
    order: requireCjs('../src/graph-force.js').GRAMMAR_CONCEPT_ORDER,
    shortOf: requireCjs('../src/graph-report.js').shortConceptLabel,
  });
  await writeFile(opts.conceptsOut, conceptsSrc);

  const count = k => model.kind.filter(v => v === model.kinds.indexOf(k)).length;
  const bytes = Buffer.byteLength(src);
  console.log(`ノード ${model.id.length}（${model.kinds.map(k => `${k} ${count(k)}`).join(' / ')}）・エッジ ${model.edges.length}`);
  console.log(`ルール層: ${opts.collapseSingleRuleQuestions ? '1 問だけのルールは作らず問題を章に直接つなぐ（既定）' : '全ルールをノードにする（--keep-single-rules）'}`);
  console.log(`Vault と未対応の問題: ${matched.unmatched.length} 問`);
  console.log(`概念リンクのない問題: ${model.unmatchedQids.length} 問` + (model.unmatchedQids.length ? `（id: ${model.unmatchedQids.join(', ')}）` : ''));
  console.log(`出力: ${opts.out}  ${bytes} バイト（gzip 後 ${gzipSync(src).length} バイト）`);
  console.log(`出力: ${opts.conceptsOut}  ${Buffer.byteLength(conceptsSrc)} バイト`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
