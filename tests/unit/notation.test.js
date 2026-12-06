// 英文法記号（タグ付きの英文）の解析・描画の単体テスト
const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../../src/notation.js');

const SAMPLE = '<S>She</S> <V>said</V> <O><noun>that <S>he</S> <V>came</V></noun></O>.';

test('stripNotation: タグを外すと元の文に戻る', () => {
  assert.equal(N.stripNotation(SAMPLE), 'She said that he came.');
});

test('parseNotation_rejects_broken_tags: 未知のタグ・閉じ違い・閉じ忘れ・余分な閉じは例外', () => {
  assert.throws(() => N.parseNotation('<X>a</X>'), /未知のタグ/);
  assert.throws(() => N.parseNotation('<S>a</V>'), /閉じタグ/);
  assert.throws(() => N.parseNotation('<S>a'), /閉じていない/);
  assert.throws(() => N.parseNotation('a</S>'), /閉じタグ/);
  assert.doesNotThrow(() => N.parseNotation(SAMPLE));
});

test('renderNotation: 段階 1 は節の括弧だけ（要素ラベルなし）', () => {
  const r = N.renderNotation(SAMPLE, 1);
  assert.match(r.html, /<span class="ntn-cl ntn-cl-noun">/);
  assert.ok(r.html.includes('>[</span>') && r.html.includes('>]</span>'), '名詞節は [ ]');
  assert.equal((r.html.match(/class="ntn-el /g) || []).length, 0);
  assert.equal(r.h, 0);
});

test('renderNotation: 段階 2 は節の外の要素だけ、段階 3 は節の中の要素も', () => {
  const s2 = N.renderNotation(SAMPLE, 2);
  assert.equal((s2.html.match(/class="ntn-el /g) || []).length, 3, 'S V O');
  assert.equal(s2.h, 1);
  const s3 = N.renderNotation(SAMPLE, 3);
  assert.equal((s3.html.match(/class="ntn-el /g) || []).length, 5, 'S V O ＋ 節の中の S V');
  assert.equal(s3.h, 2);
  assert.match(s3.html, /<b>S<\/b>/);
});

test('renderNotation: 形容詞節は ( )、副詞節は < >（HTML では &lt; &gt;）', () => {
  const adj = N.renderNotation('<S>The man <adj><S>who</S> <V>came</V></adj></S> <V>left</V>.', 1);
  assert.ok(adj.html.includes('ntn-cl-adj') && adj.html.includes('>(</span>') && adj.html.includes('>)</span>'));
  const adv = N.renderNotation('<adv>When <S>he</S> <V>came</V></adv>, <S>I</S> <V>left</V>.', 1);
  assert.ok(adv.html.includes('ntn-cl-adv') && adv.html.includes('&lt;</span>') && adv.html.includes('&gt;</span>'));
  // 生の < が、HTML のタグの始まり以外では出ない（文の中の < は必ず &lt; になる）
  assert.ok(!/<(?!\/?(span|i|b)[ >])/.test(adv.html), '生の < を出さない');
});

test('renderNotation: 段階 0 は注釈なしの文（HTML は無害化される）', () => {
  const r = N.renderNotation('<S>A & B</S> <V>win</V>.', 0);
  assert.equal(r.html, 'A &amp; B win.');
  assert.equal(r.h, 0);
});

test('renderNotation: 壊れたタグは例外（呼ぶ側が受ける）', () => {
  assert.throws(() => N.renderNotation('<S>a', 1));
  assert.throws(() => N.renderNotation('<S>a', 0), '段階 0 でも、データの異常は例外にする');
});

test('notationLineHeight: 段階 1 以下は 1.7、段階 2 以上はラベルの段数ぶん広げる', () => {
  assert.equal(N.notationLineHeight(1, 0), '1.7');
  assert.equal(N.notationLineHeight(2, 1), 'calc(1.25em + 28px)');
  assert.equal(N.notationLineHeight(3, 2), 'calc(1.25em + 50px)');
});
