const test = require('node:test');
const assert = require('node:assert');
const T = require('../../src/today-review.js');

const due = (...pairs) => pairs.map(([key, d]) => ({ key, due: d }));
const keysOf = (plan, kind) => (plan.blocks.find(b => b.kind === kind) || { keys: [] }).keys;
const range = (from, n) => Array.from({ length: n }, (_, i) => from + i);

test('planSize: 目標 − 今日答えた数。目標が 0・達成済み・不正な値のときは 30 問', () => {
  assert.strictEqual(T.planSize(10, 7), 3);
  assert.strictEqual(T.planSize(20, 0), 20);
  assert.strictEqual(T.planSize(10, 10), 30);
  assert.strictEqual(T.planSize(10, 25), 30);
  assert.strictEqual(T.planSize(0, 0), 30);
  assert.strictEqual(T.planSize(0, 12), 30);
  assert.strictEqual(T.planSize(undefined, 0), 30);
  assert.strictEqual(T.planSize('10', 0), 30);
  assert.strictEqual(T.planSize(10, -5), 10, '負の回答数は 0 として扱う');
});

test('splitCounts: 30 問なら 単語 12・文法 9・復習 9。端数は復習で吸収する', () => {
  assert.deepStrictEqual(T.splitCounts(30), { vocab: 12, grammar: 9, review: 9 });
  assert.deepStrictEqual(T.splitCounts(10), { vocab: 4, grammar: 3, review: 3 });
  assert.deepStrictEqual(T.splitCounts(3), { vocab: 1, grammar: 1, review: 1 });
  assert.deepStrictEqual(T.splitCounts(5), { vocab: 2, grammar: 2, review: 1 });
  for (let n = 1; n <= 200; n++) {
    const c = T.splitCounts(n);
    assert.strictEqual(c.vocab + c.grammar + c.review, n);
    assert.ok(c.review >= 0);
  }
});

test('buildTodayPlan: 候補が十分にあれば、単語 12（復習 + 続き）・文法 9 の 2 ブロックになる', () => {
  const plan = T.buildTodayPlan({
    goal: 0, answeredToday: 0,
    vocab: { due: due([100, 5], [101, 9], [102, 1]), next: range(200, 50) },
    grammar: { due: due([900, 2], [901, 3]), next: range(1000, 50) },
  });
  assert.strictEqual(plan.total, 30);
  assert.deepStrictEqual(plan.blocks.map(b => b.kind), ['vocab', 'grammar'], '単語 → 文法の順');
  assert.strictEqual(keysOf(plan, 'vocab').length + keysOf(plan, 'grammar').length, 30);
  assert.strictEqual(plan.counts.review, 5, '要復習は 5 件だけ（上限 9 に届かない）');
  // 復習 5 件が先、続きが後
  assert.deepStrictEqual(keysOf(plan, 'vocab').slice(0, 3), [102, 100, 101], '単語の復習は期限の古い順');
  assert.deepStrictEqual(keysOf(plan, 'grammar').slice(0, 2), [900, 901]);
});

test('buildTodayPlan: 復習が足りない分は、続きで 4:3 に埋めて、合計は目標のまま', () => {
  const plan = T.buildTodayPlan({
    goal: 0, answeredToday: 0,
    vocab: { due: [], next: range(200, 50) },
    grammar: { due: [], next: range(1000, 50) },
  });
  // 復習 9 問ぶんが続きに回る: 単語 +5、文法 +4
  assert.strictEqual(keysOf(plan, 'vocab').length, 17);
  assert.strictEqual(keysOf(plan, 'grammar').length, 13);
  assert.deepStrictEqual(plan.counts, { vocab: 17, grammar: 13, review: 0 });
  assert.deepStrictEqual(keysOf(plan, 'vocab'), range(200, 17), '続きは本の順に先頭から');
});

test('buildTodayPlan: 復習は期限の古い順に、単語と文法をまとめて上位から取る', () => {
  const vocabDue = range(0, 10).map(i => ({ key: 100 + i, due: 1000 + i * 2 }));      // 期限 1000, 1002, …
  const grammarDue = range(0, 10).map(i => ({ key: 900 + i, due: 1001 + i * 2 }));    // 期限 1001, 1003, …
  const plan = T.buildTodayPlan({
    goal: 0, answeredToday: 0,
    vocab: { due: vocabDue, next: range(200, 50) },
    grammar: { due: grammarDue, next: range(1000, 50) },
  });
  // 上位 9 件 = 期限 1000〜1008 の単語 5 件（100〜104）と文法 4 件（900〜903）
  assert.strictEqual(plan.counts.review, 9);
  assert.deepStrictEqual(keysOf(plan, 'vocab').slice(0, 5), [100, 101, 102, 103, 104]);
  assert.deepStrictEqual(keysOf(plan, 'grammar').slice(0, 4), [900, 901, 902, 903]);
  assert.strictEqual(plan.total, 30, '合計は目標どおり');
  assert.strictEqual(keysOf(plan, 'vocab').length + keysOf(plan, 'grammar').length, 30);
});

test('buildTodayPlan: 期限が同じなら単語が先', () => {
  const plan = T.buildTodayPlan({
    goal: 10, answeredToday: 0,
    vocab: { due: due([1, 5]), next: range(200, 10) },
    grammar: { due: due([9, 5]), next: range(1000, 10) },
  });
  assert.strictEqual(keysOf(plan, 'vocab')[0], 1);
  assert.strictEqual(keysOf(plan, 'grammar')[0], 9);
});

test('buildTodayPlan: 続きが尽きた種類の分は、もう片方の続きで埋める', () => {
  const plan = T.buildTodayPlan({
    goal: 0, answeredToday: 0,
    vocab: { due: [], next: range(200, 3) },          // 単語は 3 件しかない
    grammar: { due: [], next: range(1000, 50) },
  });
  assert.strictEqual(keysOf(plan, 'vocab').length, 3);
  assert.strictEqual(keysOf(plan, 'grammar').length, 27, '文法が単語の不足分を引き受ける');
  assert.strictEqual(plan.total, 30);
});

test('buildTodayPlan: 候補がそれでも足りなければ、水増しせず出題数を減らす', () => {
  const plan = T.buildTodayPlan({
    goal: 0, answeredToday: 0,
    vocab: { due: due([1, 1]), next: range(200, 2) },
    grammar: { due: [], next: range(1000, 3) },
  });
  assert.strictEqual(keysOf(plan, 'vocab').length, 3);
  assert.strictEqual(keysOf(plan, 'grammar').length, 3);
  assert.strictEqual(plan.total, 30, 'total は目標。実際の件数は blocks の合計');
});

test('buildTodayPlan: 候補がまったくなければ blocks は空', () => {
  const plan = T.buildTodayPlan({ goal: 10, answeredToday: 0, vocab: { due: [], next: [] }, grammar: { due: [], next: [] } });
  assert.deepStrictEqual(plan.blocks, []);
  assert.strictEqual(T.countKeys(plan), 0);
});

test('buildTodayPlan: 目標あり・残り 3 問なら 3 問だけ', () => {
  const plan = T.buildTodayPlan({
    goal: 10, answeredToday: 7,
    vocab: { due: due([1, 1], [2, 2], [3, 3]), next: range(200, 20) },
    grammar: { due: [], next: range(1000, 20) },
  });
  assert.strictEqual(plan.total, 3);
  assert.strictEqual(T.countKeys(plan), 3);
});

test('buildTodayPlan: 続きに復習のキーが混ざっていても、同じ問題を 2 度出さない。重複したキーも 1 回だけ', () => {
  const plan = T.buildTodayPlan({
    goal: 0, answeredToday: 0,
    vocab: { due: due([5, 1], [5, 2]), next: [5, 6, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] },
    grammar: { due: [], next: range(1000, 30) },
  });
  const v = keysOf(plan, 'vocab');
  assert.strictEqual(new Set(v).size, v.length);
  assert.strictEqual(v[0], 5);
});

test('buildTodayPlan: 入力が欠けていても落ちない', () => {
  assert.deepStrictEqual(T.buildTodayPlan().blocks, []);
  assert.deepStrictEqual(T.buildTodayPlan({ vocab: null, grammar: { next: 'x' } }).blocks, []);
});

test('startFrom: 指定した条件を満たす最初の位置から並べ直す（先頭に戻って全件を 1 度ずつ）', () => {
  const items = [{ c: 'a' }, { c: 'a' }, { c: 'b' }, { c: 'c' }];
  assert.deepStrictEqual(T.startFrom(items, x => x.c === 'b').map(x => x.c), ['b', 'c', 'a', 'a']);
  assert.deepStrictEqual(T.startFrom(items, x => x.c === 'a').map(x => x.c), ['a', 'a', 'b', 'c']);
  assert.deepStrictEqual(T.startFrom(items, () => false).map(x => x.c), ['a', 'a', 'b', 'c'], '見つからなければそのまま');
  assert.deepStrictEqual(T.startFrom([], () => true), []);
});

// ---- 保存した計画の読み込み ----

const goodPlan = () => ({
  date: '2026-12-06',
  blocks: [{ kind: 'vocab', mode: 'e2j', keys: [1, 2, 3] }, { kind: 'grammar', keys: [10, 11] }],
  block: 0, index: 1, score: 1, answered: 1,
});
const known = () => true;

test('sanitizePlan: 正しい形はそのまま通る', () => {
  const p = T.sanitizePlan(goodPlan(), '2026-12-06', known);
  assert.deepStrictEqual(p, goodPlan());
});

test('sanitizePlan: 日付が違う・形が違う・知らないキーがあるものは捨てる', () => {
  assert.strictEqual(T.sanitizePlan(goodPlan(), '2026-12-07', known), null, '前の日の計画');
  assert.strictEqual(T.sanitizePlan(null, '2026-12-06', known), null);
  assert.strictEqual(T.sanitizePlan('x', '2026-12-06', known), null);
  assert.strictEqual(T.sanitizePlan({ ...goodPlan(), blocks: [] }, '2026-12-06', known), null);
  assert.strictEqual(T.sanitizePlan({ ...goodPlan(), blocks: [{ kind: 'x', keys: [1] }] }, '2026-12-06', known), null);
  assert.strictEqual(T.sanitizePlan({ ...goodPlan(), blocks: [{ kind: 'grammar', keys: [] }] }, '2026-12-06', known), null);
  assert.strictEqual(T.sanitizePlan({ ...goodPlan(), blocks: [{ kind: 'grammar', keys: [1, 'a'] }] }, '2026-12-06', known), null);
  assert.strictEqual(T.sanitizePlan({ ...goodPlan(), blocks: [{ kind: 'vocab', mode: 5, keys: [1] }] }, '2026-12-06', known), null, '単語はモードが要る');
  assert.strictEqual(T.sanitizePlan(goodPlan(), '2026-12-06', (kind, key) => key !== 2), null, '消えた問題がある');
  assert.strictEqual(T.sanitizePlan({ ...goodPlan(), block: 5 }, '2026-12-06', known), null);
  assert.strictEqual(T.sanitizePlan({ ...goodPlan(), index: -1 }, '2026-12-06', known), null);
});

test('sanitizePlan: ブロックを解き終えた位置は、次のブロックの先頭へ進める。最後なら捨てる', () => {
  const done0 = T.sanitizePlan({ ...goodPlan(), index: 3, score: 3, answered: 3 }, '2026-12-06', known);
  assert.strictEqual(done0.block, 1);
  assert.strictEqual(done0.index, 0);
  assert.strictEqual(done0.score, 0);
  assert.strictEqual(done0.answered, 0);
  assert.strictEqual(T.sanitizePlan({ ...goodPlan(), block: 1, index: 2 }, '2026-12-06', known), null, '全部解き終えた計画は残さない');
});

test('sanitizePlan: score・answered が不正なら 0 にする', () => {
  const p = T.sanitizePlan({ ...goodPlan(), score: 'x', answered: -4 }, '2026-12-06', known);
  assert.strictEqual(p.score, 0);
  assert.strictEqual(p.answered, 0);
});

test('remaining: 今のブロックの残りと、あとのブロックの全部を数える', () => {
  assert.strictEqual(T.remaining(goodPlan()), 4);   // 単語 3 問の 1 問目まで済み → 2 + 文法 2
  assert.strictEqual(T.remaining({ ...goodPlan(), block: 1, index: 1 }), 1);
});

test('blockLabel: 画面に出す短い名前', () => {
  assert.strictEqual(T.blockLabel(goodPlan()), '単語 3 問（1/2）');
  assert.strictEqual(T.blockLabel({ ...goodPlan(), block: 1 }), '文法 2 問（2/2）');
});
