// data/grammar_notation.js（問題 ID → タグ付きの英文）の契約。生成物なので手では直さない。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const N = require('../../src/notation.js');
const { complete } = require('../../docs/notation-prototype/extract-all.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
function load(file, name) {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', file), 'utf8') + `\n;this.__v = ${name};`, ctx);
  return JSON.parse(JSON.stringify(ctx.__v));
}
const TABLE = load('grammar_notation.js', 'GRAMMAR_NOTATION');
const RAW = load('grammar.js', 'RAW_GRAMMAR');
const BY_ID = new Map(RAW.map(q => [q.id, q]));

test('buildNotationTable: 検査を通ったものだけ表に入れ、通らないものは理由を返す', async () => {
  const { buildNotationTable } = await import('../../tools/build_grammar_notation.mjs');
  const r = buildNotationTable([
    { id: 1, sentence: 'He ran.', tagged: '<S>He</S> <V>ran</V>.' },
    { id: 2, sentence: 'He ran.', tagged: '<S>He</S> <V>walked</V>.' },
    { id: 3, sentence: 'He ran.', tagged: '<S>He</V> ran.' },
    { id: 4, sentence: 'He ran.', tagged: null },
  ]);
  assert.deepStrictEqual(r.table, { 1: '<S>He</S> <V>ran</V>.' });
  assert.equal(r.problems.length, 2);
  assert.match(r.problems[0], /^2:/);
  assert.match(r.problems[1], /^3:/);
});

test('注釈の件数が極端に減っていない（生成の失敗を見逃さない）', () => {
  assert.ok(Object.keys(TABLE).length >= 1700, `件数 ${Object.keys(TABLE).length}`);
});

test('すべての ID が、再掲（dup）でない実在の問題で、タグを外すと完成文に一致する', () => {
  for (const [id, tagged] of Object.entries(TABLE)) {
    const q = BY_ID.get(Number(id));
    assert.ok(q, `${id}: 問題がない`);
    assert.ok(!q.dup, `${id}: 再掲の問題には付けない（残す方の ID に付ける）`);
    assert.equal(N.stripNotation(tagged), complete(q), `${id}: 完成文と違う（問題の英文を直したなら、docs/notation-prototype/results/final3.json の sentence と tagged も直してから生成し直す。CLAUDE.md の「英文法記号」の項を参照）`);
  }
});

test('すべての注釈が解析でき、3 段階とも描画できる', () => {
  for (const [id, tagged] of Object.entries(TABLE)) {
    for (const stage of [1, 2, 3]) {
      assert.doesNotThrow(() => N.renderNotation(tagged, stage), `${id} 段階${stage}`);
    }
  }
});

test('生成物が元データ（final3.json）と一致している（直したら tools/build_grammar_notation.mjs を流し直す）', async (t) => {
  const src = path.join(ROOT, 'docs', 'notation-prototype', 'results', 'final3.json');
  if (!fs.existsSync(src)) return t.skip('final3.json が無い');
  const { buildNotationTable } = await import('../../tools/build_grammar_notation.mjs');
  const { table, problems } = buildNotationTable(JSON.parse(fs.readFileSync(src, 'utf8')));
  assert.deepStrictEqual(problems, []);
  assert.deepStrictEqual(TABLE, table);
});
