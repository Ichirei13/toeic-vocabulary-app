// data/grammar_concepts.js（絞り込みの「文法テーマ」が起動時に引く、問題 ID → 概念の表）の契約。
// 生成物なので、手では直さない。グラフ（data/grammar_graph.js）と問題（data/grammar.js）から独立に突き合わせる。
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const GF = require('../../src/graph-force.js');
const GR = require('../../src/graph-report.js');

const ROOT = path.resolve(__dirname, '..', '..');
function load(file, name) {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', file), 'utf8') + `\n;this.__v = ${name};`, ctx);
  return JSON.parse(JSON.stringify(ctx.__v));
}
const C = load('grammar_concepts.js', 'GRAMMAR_CONCEPTS');
const G = load('grammar_graph.js', 'GRAMMAR_GRAPH');
const RAW = load('grammar.js', 'RAW_GRAMMAR');

test('概念の名前は 16 個で、文法軸の既定の並び（GRAMMAR_CONCEPT_ORDER）と同じ。短い名前はレーダーと同じ', () => {
  assert.deepStrictEqual(C.names.map(n => 'con:' + n), GF.GRAMMAR_CONCEPT_ORDER);
  assert.deepStrictEqual(C.short, C.names.map(n => GR.shortConceptLabel(n)));
});

test('再掲（dup）を除く全問に概念が 1 つあり、余計な ID は無い', () => {
  const ids = RAW.filter(q => !q.dup).map(q => String(q.id)).sort();
  assert.deepStrictEqual(Object.keys(C.of).sort(), ids);
  for (const v of Object.values(C.of)) assert.ok(Number.isInteger(v) && v >= 0 && v < C.names.length);
});

test('グラフの概念ノードの配下の問題と、一致している（グラフを作り直したら同時に作り直す）', () => {
  C.names.forEach((name, idx) => {
    const node = G.id.indexOf('con:' + name);
    assert.ok(node >= 0, name);
    const fromGraph = [];
    for (let k = G.memberStart[node]; k < G.memberStart[node + 1]; k++) fromGraph.push(G.qids[G.members[k]]);
    const fromFile = Object.keys(C.of).filter(id => C.of[id] === idx).map(Number);
    assert.deepStrictEqual(fromFile.sort((a, b) => a - b), fromGraph.sort((a, b) => a - b), name);
  });
});
