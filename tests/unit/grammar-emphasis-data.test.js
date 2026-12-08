// data/grammar_emphasis.js（問題 ID → 太字にする語句）の契約と、生成の道具（tools/build_grammar_emphasis.mjs・tools/emphasis_batches.mjs）の検査。
// 生成物なので手では直さない。本文（data/grammar.js の exp）を直して語句が一致しなくなったら、このテストが落ちる:
//   node tools/build_grammar_emphasis.mjs --prune で、一致しない語句を取り除いて作り直す。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const E = require('../../src/emphasis.js');

const ROOT = path.resolve(__dirname, '..', '..');
function load(file, name) {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', file), 'utf8') + `\n;this.__v = ${name};`, ctx);
  return JSON.parse(JSON.stringify(ctx.__v));
}
const TABLE = load('grammar_emphasis.js', 'GRAMMAR_EMPHASIS');
const RAW = load('grammar.js', 'RAW_GRAMMAR');
const BY_ID = new Map(RAW.map(q => [q.id, q]));
// 全問の生成が済んだら、生成の失敗を見逃さないよう、ここを実際の件数に近い値へ上げる
const MIN_ENTRIES = 1900;

test('件数が極端に減っていない（生成の失敗を見逃さない）', () => {
  assert.ok(Object.keys(TABLE).length >= MIN_ENTRIES, `件数 ${Object.keys(TABLE).length}`);
});

test('すべての ID が、再掲（dup）でない実在の問題で、語句が基準を満たし本文に一致する', () => {
  for (const [id, phrases] of Object.entries(TABLE)) {
    const ex = BY_ID.get(Number(id));
    assert.ok(ex, `${id}: その ID の問題がない`);
    assert.ok(!ex.dup, `${id}: 再掲の問題には付けない`);
    assert.deepEqual(E.validateEmphasis(ex.exp, phrases), [], `${id}`);
    assert.ok(phrases.length >= 1, `${id}: 語句が 0 個のものは表に入れない`);
  }
});

test('buildEmphasisTable: 検査を通ったものだけ表に入れ、通らないものは理由を返す', async () => {
  const { buildEmphasisTable } = await import('../../tools/build_grammar_emphasis.mjs');
  const byId = new Map([
    [1, { id: 1, exp: '前置詞なので during が正解です。\n和訳: …' }],
    [2, { id: 2, exp: 'abc', dup: 1 }],
  ]);
  const r = buildEmphasisTable([
    { id: 1, phrases: ['前置詞なので during が正解'] },
    { id: 2, phrases: ['abcdef'] },
    { id: 3, phrases: ['存在しない'] },
    { id: 1, phrases: ['前置詞なので'] },
    { id: 4, phrases: [] },
  ], byId);
  assert.deepEqual(r.table, { 1: ['前置詞なので during が正解'] });
  assert.equal(r.problems.length, 4);
  assert.match(r.problems[0], /^2:.*再掲/);
  assert.match(r.problems[1], /^3:/);
  assert.match(r.problems[2], /^1:.*2 回/);
});

test('pruneEntries: 一致しない語句だけ取り除く', async () => {
  const { pruneEntries } = await import('../../tools/build_grammar_emphasis.mjs');
  const byId = new Map([[1, { id: 1, exp: '前置詞なので during が正解です。' }]]);
  const r = pruneEntries([{ id: 1, phrases: ['前置詞なので', '消えた語句です'] }, { id: 9, phrases: ['x'] }], byId);
  assert.deepEqual(r.entries, [{ id: 1, phrases: ['前置詞なので'] }]);
  assert.deepEqual(r.changed, [1]);
});

test('splitBatches / mergeResults: 済みと再掲を除いて分け、検査を通った結果だけ足す', async () => {
  const { splitBatches, mergeResults } = await import('../../tools/emphasis_batches.mjs');
  const raw = [1, 2, 3, 4, 5].map(id => ({ id, exp: `解説 ${id} 本文の文章です` }));
  raw.push({ id: 6, exp: 'dup', dup: 1 });
  const batches = splitBatches(raw, new Set([2]), 2);
  assert.deepEqual(batches.map(b => b.map(x => x.id)), [[1, 3], [4, 5]]);
  const byId = new Map(raw.map(q => [q.id, q]));
  const m = mergeResults([{ id: 2, phrases: ['解説 2 本文'] }], [
    { id: 1, phrases: ['解説 1 本文'] },
    { id: 3, phrases: ['ない語句です'] },
  ], byId);
  assert.deepEqual(m.merged.map(x => x.id), [1, 2]);
  assert.equal(m.added, 1);
  assert.equal(m.rejected.length, 1);
});
