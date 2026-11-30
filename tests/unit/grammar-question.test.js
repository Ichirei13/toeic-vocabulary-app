// 多形式文法問題（choice / order / input）の純粋ロジック単体テスト
const test = require('node:test');
const assert = require('node:assert/strict');
const Q = require('../../src/grammar-question.js');

test('questionType と questionBadge: 省略時は choice / Part 5 になり、形式・fix・明示 badge を反映する', () => {
  assert.equal(Q.questionType({ id: 1, q: 'x', c: ['a', 'b'], a: 0 }), 'choice');
  assert.equal(Q.questionBadge({ id: 1, q: 'x', c: ['a', 'b'], a: 0 }), 'Part 5');
  assert.equal(Q.questionBadge({ id: 2, q: 'x', c: ['know', 'how'], a: 1, fix: 'how many' }), '正誤');
  assert.equal(Q.questionBadge({ id: 3, type: 'order', tokens: ['a', 'b'], ans: ['a', 'b'] }), '語句整序');
  assert.equal(Q.questionBadge({ id: 4, type: 'input', ans: 'one' }), '記述');
  assert.equal(Q.questionBadge({ id: 5, type: 'choice', c: ['○', '×'], a: 0, badge: '正誤判定' }), '正誤判定');
});

test('formatGrammarAnswer: choice（通常・fix付き）・order・input の正解文字列を整形する', () => {
  assert.equal(Q.formatGrammarAnswer({ c: ['can', 'can be'], a: 1 }), '(B) can be');
  assert.equal(Q.formatGrammarAnswer({ c: ['know that', 'How often'], a: 1, fix: 'How many times' }), '(B) How often → How many times');
  assert.equal(Q.formatGrammarAnswer({ type: 'order', tokens: ['b', 'a'], ans: ['early', 'so', 'as', 'not', 'to'] }), 'early so as not to');
  assert.equal(Q.formatGrammarAnswer({ type: 'input', ans: ["can't help laughing", 'cannot help laughing'] }), "can't help laughing");
  assert.equal(Q.formatGrammarAnswer({ type: 'input', ans: 'If' }), 'If');
  assert.equal(Q.grammarChoiceLabel(5), 'F');
  assert.equal(Q.formatGrammarAnswer({ c: ['a', 'b', 'c', 'd', 'e', 'f'], a: 5 }), '(F) f');
});

test('formatGrammarQuestionHtml: 山括弧やスクリプトをエスケープしつつ空所ハイフンと <u> 下線だけ変換する', () => {
  const raw = 'Check <a tall boy> & <script>alert(1)</script> in ①<u>know that</u> ------- end.';
  const html = Q.formatGrammarQuestionHtml(raw);
  assert.ok(html.includes('&lt;a tall boy&gt; &amp; &lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('①<span class="grammar-underlined">know that</span>'));
  assert.ok(html.includes('_______'));
  assert.ok(!html.includes('<script>'));
});

test('order 配列状態遷移: 追加・割り込み挿入・並び替え移動・返却と不正添字ガード', () => {
  // 同一単語 'to' が添字 0 と 3 にある 5 トークン
  let p = [];
  p = Q.orderPick(p, 3, 5);
  p = Q.orderPick(p, 1, 5);
  assert.deepEqual(p, [3, 1]);
  // 既選択の bankIdx=3 を再度 pick しても二重追加しない
  assert.deepEqual(Q.orderPick(p, 3, 5), [3, 1]);
  // もう一方の 'to'（bankIdx=0）を位置 1（3 と 1 の間）へ割り込み挿入
  p = Q.orderInsertAt(p, 0, 1, 5);
  assert.deepEqual(p, [3, 0, 1]);
  // 並び替え: 末尾(pos 2)を先頭(pos 0)へ移動
  p = Q.orderMove(p, 2, 0);
  assert.deepEqual(p, [1, 3, 0]);
  // 並び替え: 先頭(pos 0)を末尾(pos 2)へ移動
  p = Q.orderMove(p, 0, 2);
  assert.deepEqual(p, [3, 0, 1]);
  // 位置 1 のチップ(bankIdx=0)を返却しても bankIdx=3 は残る
  p = Q.orderRemoveAt(p, 1);
  assert.deepEqual(p, [3, 1]);
  // 範囲外は無視して元の配列内容を保つ
  assert.deepEqual(Q.orderPick(p, 99, 5), [3, 1]);
  assert.deepEqual(Q.orderRemoveAt(p, -1), [3, 1]);
});

test('checkOrderAnswer & diffOrderTokens: 不要語・同一語2個・大文字小文字差・別解に対応する', () => {
  const ex = {
    type: 'order',
    tokens: ['to', 'it', 'occurred', 'never', 'to', 'me', 'feeling'], // 'feeling' が不要語、'to' が2個
    ans: ['It', 'never', 'occurred', 'to', 'me', 'to'],
    ansAlt: [['Never', 'did', 'it', 'occur', 'to', 'me']],
  };
  // 小文字の 'it' と、2つの 'to' をどの順で使っても正解
  assert.equal(Q.checkOrderAnswer(ex, ['it', 'never', 'occurred', 'to', 'me', 'to']), true);
  // 不要語が混ざっていたら不正解
  assert.equal(Q.checkOrderAnswer(ex, ['it', 'never', 'occurred', 'to', 'me', 'feeling']), false);
  assert.deepEqual(
    Q.diffOrderTokens(ex, ['it', 'never', 'occurred', 'to', 'me', 'feeling']),
    [true, true, true, true, true, false]
  );
  // 別解にも一致
  assert.equal(Q.checkOrderAnswer(ex, ['never', 'did', 'it', 'occur', 'to', 'me']), true);
});

test('checkInputAnswer: 空白・大文字小文字・アポストロフィ・末尾句点を正規化し空入力を区別する', () => {
  const ex = {
    type: 'input',
    ans: ["can't help laughing", 'cannot help laughing'],
  };
  assert.deepEqual(Q.checkInputAnswer(ex, '   '), { empty: true, ok: false });
  assert.deepEqual(Q.checkInputAnswer(ex, 'Can’t   help laughing.'), { empty: false, ok: true });
  assert.deepEqual(Q.checkInputAnswer(ex, 'cannot help laughing'), { empty: false, ok: true });
  assert.deepEqual(Q.checkInputAnswer(ex, 'could not help laughing'), { empty: false, ok: false });
});

test('compareGrammarBookOrder: 本順(kin→sekai→polaris2→toplevel) → ch → 本の問題番号(polaris2はrule.number、他はid)で並ぶ', () => {
  const sample = [
    { id: 3001, b: 'toplevel', ch: 1, rule: { number: 2 } },
    { id: 3002, b: 'toplevel', ch: 1, rule: { number: 1 } },
    { id: 2335, b: 'polaris2', ch: 1, rule: { number: 11 } },
    { id: 2011, b: 'polaris2', ch: 1, rule: { number: 12 } },
    { id: 2010, b: 'polaris2', ch: 1, rule: { number: 10 } },
    { id: 1, b: 'sekai', ch: 1 },
    { id: 1002, b: 'kin', ch: 1, rule: { number: 1 } },
    { id: 1001, b: 'kin', ch: 1, rule: { number: 5 } },
  ];
  const sorted = sample.slice().sort((a, b) => Q.compareGrammarBookOrder(a, b, ['kin', 'sekai', 'polaris2', 'toplevel']));
  assert.deepEqual(sorted.map(x => x.id), [
    1001, 1002,       // kin は rule.number ではなく id 順
    1,                // sekai
    2010, 2335, 2011, // polaris2 は 2335 (Q11) が 2010 (Q10) と 2011 (Q12) の間に入る
    3001, 3002,       // toplevel は現状 rule.number(ポイント番号) ではなく id 順
  ]);
});

test('compareGrammarBookOrder: seq がある教材(toplevel等)は rule.number や id より seq を優先して並ぶ', () => {
  const sample = [
    { id: 3349, b: 'toplevel', ch: 1, seq: 5, rule: { number: 1 } },
    { id: 3004, b: 'toplevel', ch: 1, seq: 4, rule: { number: 1 } },
    { id: 3005, b: 'toplevel', ch: 1, seq: 6, rule: { number: 1 } },
    { id: 3001, b: 'toplevel', ch: 1, seq: 1, rule: { number: 1 } },
  ];
  const sorted = sample.slice().sort((a, b) => Q.compareGrammarBookOrder(a, b, ['kin', 'sekai', 'polaris2', 'toplevel']));
  assert.deepEqual(sorted.map(x => x.id), [3001, 3004, 3349, 3005]);
});

test('compareGrammarBookOrder: 本の一覧を渡さないときの既定の順は 金 → 世界一 → ポラリス2 → ポラリス3 → トップレベル → 特別講座', () => {
  const sample = [
    { id: 5001, b: 'tokkou', ch: 1, seq: 1 },
    { id: 3001, b: 'toplevel', ch: 1, seq: 1 },
    { id: 4001, b: 'polaris3', ch: 1, seq: 1 },
    { id: 2001, b: 'polaris2', ch: 1, rule: { number: 1 } },
    { id: 1, b: 'sekai', ch: 1 },
    { id: 1001, b: 'kin', ch: 1 },
    { id: 9, b: 'unknown', ch: 1 },
  ];
  const sorted = sample.slice().sort((a, b) => Q.compareGrammarBookOrder(a, b));
  assert.deepEqual(sorted.map(x => x.id), [1001, 1, 2001, 4001, 3001, 5001, 9]);
});
