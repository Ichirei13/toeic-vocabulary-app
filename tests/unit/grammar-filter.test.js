// 文法の絞り込み（本・章・文法テーマ・問題の形式）の純粋ロジックの単体テスト。
// 設計: docs/superpowers/specs/2026-11-30-filter-drawer-six-books-design.md
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../../src/grammar-filter.js');

const ORDER = ['kin', 'sekai', 'polaris2', 'polaris3', 'toplevel', 'tokkou'];

test('formatOf: order・input はそのまま、fix 付きは正誤、それ以外は 4 択（badge は見ない）', () => {
  assert.equal(F.formatOf({ id: 1, c: ['a', 'b'], a: 0 }), 'choice');
  assert.equal(F.formatOf({ id: 2, type: 'choice', c: ['a', 'b'], a: 0, fix: 'x' }), 'fix');
  assert.equal(F.formatOf({ id: 3, type: 'order', tokens: [], ans: [] }), 'order');
  assert.equal(F.formatOf({ id: 4, type: 'input', ans: 'x' }), 'input');
  assert.equal(F.formatOf({ id: 5, c: ['a'], a: 0, badge: '英文和訳' }), 'choice');
  assert.equal(F.formatOf(null), 'choice');
  assert.deepEqual(F.FORMATS, ['choice', 'order', 'input', 'fix']);
  assert.ok(F.FORMATS.every(f => typeof F.FORMAT_LABELS[f] === 'string'));
});

test('normalizeBooks: 新しい保存（配列）・前の版の保存（文字列）の両方を、有効な本だけに直して本の並びにそろえる', () => {
  assert.deepEqual(F.normalizeBooks(['tokkou', 'kin', 'tokkou', 'zzz'], undefined, ORDER), ['kin', 'tokkou']);
  assert.deepEqual(F.normalizeBooks(undefined, 'polaris2', ORDER), ['polaris2']);
  assert.deepEqual(F.normalizeBooks(undefined, 'all', ORDER), []);
  assert.deepEqual(F.normalizeBooks(undefined, 'zzz', ORDER), []);
  assert.deepEqual(F.normalizeBooks(undefined, undefined, ORDER), []);
  // 配列があれば文字列より優先（配列は 2 冊以上のときだけ書く約束なので、1 冊の配列も読める）
  assert.deepEqual(F.normalizeBooks(['sekai'], 'kin', ORDER), ['sekai']);
  assert.deepEqual(F.normalizeBooks('kin', undefined, ORDER), [], '配列でない値は無視');
});

test('bookKey / bookSig: 1 冊ならその id、0 冊・複数は all。署名は複数のときだけ本の一覧が入る', () => {
  assert.equal(F.bookKey([]), 'all');
  assert.equal(F.bookKey(['kin']), 'kin');
  assert.equal(F.bookKey(['kin', 'sekai']), 'all');
  assert.equal(F.bookSig([]), 'all');
  assert.equal(F.bookSig(['kin']), 'kin');
  assert.equal(F.bookSig(['kin', 'sekai']), 'kin+sekai');
});

test('toggleBook: 足す・外す。結果は本の並び順で、元の配列は変えない', () => {
  const a = ['sekai'];
  assert.deepEqual(F.toggleBook(a, 'kin', ORDER), ['kin', 'sekai']);
  assert.deepEqual(a, ['sekai']);
  assert.deepEqual(F.toggleBook(['kin', 'sekai'], 'kin', ORDER), ['sekai']);
  assert.deepEqual(F.toggleBook([], 'tokkou', ORDER), ['tokkou']);
  assert.deepEqual(F.toggleBook(['kin'], 'zzz', ORDER), ['kin'], '知らない本は無視');
});

test('toggleField: 区分の本が全部入っていれば全部外し、そうでなければ全部足す（ほかの本は残す）', () => {
  const univ = ['polaris2', 'polaris3', 'toplevel', 'tokkou'];
  assert.deepEqual(F.toggleField([], univ, ORDER), univ);
  assert.deepEqual(F.toggleField(['kin', 'polaris3'], univ, ORDER), ['kin', ...univ]);
  assert.deepEqual(F.toggleField(['kin', ...univ], univ, ORDER), ['kin']);
  assert.deepEqual(F.toggleField(univ, univ, ORDER), []);
});

test('pruneChapters: 選んだ本が決まっているとき、外した本の章を捨てる。本が空（すべて）なら何も捨てない', () => {
  const ch = ['kin:2', 'sekai:3', 'tokkou:10'];
  assert.deepEqual(F.pruneChapters(ch, ['kin', 'tokkou']), ['kin:2', 'tokkou:10']);
  assert.deepEqual(F.pruneChapters(ch, []), ch);
  assert.deepEqual(F.pruneChapters(ch, ['polaris2']), []);
});

test('toggleValue: 並びの指定の順を保って足す・外す', () => {
  assert.deepEqual(F.toggleValue(['b'], 'a', ['a', 'b', 'c']), ['a', 'b']);
  assert.deepEqual(F.toggleValue(['a', 'b'], 'a', ['a', 'b', 'c']), ['b']);
  assert.deepEqual(F.toggleValue([], 'x', ['a']), [], '並びにない値は無視');
});

test('chapterGroups: 区分の名前を最初に出た順に並べ、章は昇順で重ならない。区分がなければ null', () => {
  const items = [
    { ch: 2, rule: { category: 'B' } }, { ch: 1, rule: { category: 'A' } }, { ch: 1, rule: { category: 'A' } },
    { ch: 3, rule: { category: 'B' } }, { ch: 4, rule: { category: 'A' } },
  ];
  const groupOf = ex => ex.rule && ex.rule.category;
  assert.deepEqual(F.chapterGroups(items, groupOf), [
    { name: 'B', chapters: [2, 3] },
    { name: 'A', chapters: [1, 4] },
  ]);
  assert.equal(F.chapterGroups(items, null), null);
  assert.equal(F.chapterGroups([{ ch: 1 }], groupOf), null, '区分が 1 つも取れなければ null');
});

test('summarize: 空は すべて、2 つまでは名前、それ以上は N 個選択', () => {
  const lab = { a: 'A', b: 'B', c: 'C' };
  assert.equal(F.summarize([], lab), 'すべて');
  assert.equal(F.summarize(['a'], lab), 'A');
  assert.equal(F.summarize(['a', 'b'], lab), 'A・B');
  assert.equal(F.summarize(['a', 'b', 'c'], lab), '3 個選択');
});

test('makeMatcher: 本・章・ルール・概念・形式をすべて満たすものだけ。条件が空なら全部通る', () => {
  const table = { names: ['X', 'Y'], of: { 1: 0, 2: 1, 3: 0, 4: 1 } };
  const items = [
    { id: 1, b: 'kin', ch: 1, c: ['a'], a: 0, rule: { number: 5 } },
    { id: 2, b: 'sekai', ch: 2, type: 'order' },
    { id: 3, b: 'kin', ch: 2, c: ['a'], a: 0, fix: 'z' },
    { id: 4, ch: 1, c: ['a'], a: 0 }, // b なし = 世界一
    { id: 99, b: 'kin', ch: 1, c: ['a'], a: 0 }, // 概念の表にない
  ];
  const ids = sel => items.filter(F.makeMatcher({ books: [], chapters: [], rule: null, concepts: [], formats: [], ...sel }, table)).map(x => x.id);
  assert.deepEqual(ids({}), [1, 2, 3, 4, 99]);
  assert.deepEqual(ids({ books: ['kin'] }), [1, 3, 99]);
  assert.deepEqual(ids({ books: ['kin', 'sekai'] }), [1, 2, 3, 4, 99]);
  assert.deepEqual(ids({ books: ['sekai'] }), [2, 4], 'b なしは世界一');
  assert.deepEqual(ids({ chapters: ['kin:2', 'sekai:2'] }), [2, 3]);
  assert.deepEqual(ids({ rule: 5 }), [1]);
  assert.deepEqual(ids({ concepts: ['X'] }), [1, 3]);
  assert.deepEqual(ids({ concepts: ['X', 'Y'] }), [1, 2, 3, 4], '概念の表にない問題は、概念で絞るとき通らない');
  assert.deepEqual(ids({ formats: ['order'] }), [2]);
  assert.deepEqual(ids({ formats: ['fix', 'order'] }), [2, 3]);
  assert.deepEqual(ids({ books: ['kin'], concepts: ['X'], formats: ['fix'] }), [3]);
  assert.deepEqual(ids({ concepts: ['知らない概念'] }), [], '知らない概念だけを選んでいるときは何も通らない');
});

test('makeMatcher: 概念の表がないとき（読み込めない）は、概念の絞り込みを無視する', () => {
  const m = F.makeMatcher({ books: [], chapters: [], rule: null, concepts: ['X'], formats: [] }, null);
  assert.equal(m({ id: 1, b: 'kin', ch: 1 }), true);
});
