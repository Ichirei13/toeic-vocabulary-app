// 解説の太字（H1）の純粋ロジックの単体テスト。設計: docs/explanation-ux-ideas-2026-12-08.md の H
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../../src/emphasis.js');

const TEXT = '▶ for は「方向性」\nmake for ～「～に向かう」という熟語です。make up も重要です。\n\n和訳: 市の中心に向かっていく。';

test('findEmphasisRanges: 語句が最初に現れる位置を、開始の昇順で返す', () => {
  const r = E.findEmphasisRanges(TEXT, ['make up も重要', 'make for ～「～に向かう」']);
  const i1 = TEXT.indexOf('make for');
  const i2 = TEXT.indexOf('make up');
  assert.deepEqual(r, [{ s: i1, e: i1 + 'make for ～「～に向かう」'.length }, { s: i2, e: i2 + 'make up も重要'.length }]);
});

test('findEmphasisRanges: 見つからない・空・文字列でないものは黙って飛ばす', () => {
  assert.deepEqual(E.findEmphasisRanges(TEXT, ['存在しない語句', '', null, 12, undefined]), []);
  assert.deepEqual(E.findEmphasisRanges('', ['a']), []);
  assert.deepEqual(E.findEmphasisRanges(TEXT, null), []);
  assert.deepEqual(E.findEmphasisRanges(null, ['a']), []);
});

test('findEmphasisRanges: 重なる範囲は、先に始まる方だけ残す。個数は 2 つまで', () => {
  const t = 'abcdefghijklmnopqrstuvwxyz';
  assert.deepEqual(E.findEmphasisRanges(t, ['cdefgh', 'fghijk']), [{ s: 2, e: 8 }], '後の重なる方は捨てる');
  const r = E.findEmphasisRanges(t, ['abc', 'def', 'ghi']);
  assert.equal(r.length, E.EMPHASIS_LIMITS.count, '3 つ目は無視する');
});

test('validateEmphasis: 正しい語句は問題なし', () => {
  assert.deepEqual(E.validateEmphasis(TEXT, ['make for ～「～に向かう」', 'make up も重要です']), []);
  assert.deepEqual(E.validateEmphasis(TEXT, []), [], '0 個もよい');
});

test('validateEmphasis: 個数・長さ・一致・重なり・守る場所の違反を、理由つきで返す', () => {
  const has = (phrases, re) => assert.ok(E.validateEmphasis(TEXT, phrases).some(p => re.test(p)), `${JSON.stringify(phrases)} → ${re}`);
  has('x', /配列/);
  has(['make for ～「～に向かう」', 'make up も重要', '熟語です'], /個数|多すぎ/);
  has(['短い'], /短/);
  has(['あ'.repeat(41)], /長/);
  has(['本文にない語句です'], /一致|見つから/);
  has(['make for ～「～に向かう」', '～に向かう」という熟語'], /重な/);
  has(['for は「方向性」'], /▶/);
  has(['和訳: 市の中心に向かっていく'], /和訳/);
});

test('validateEmphasis: 改行をまたぐ語句は不可', () => {
  assert.ok(E.validateEmphasis(TEXT, ['向かう」という熟語です。make up も重要です。\n\n和訳']).length > 0);
  const multi = 'line one text here\nline two text here';
  assert.ok(E.validateEmphasis(multi, ['text here\nline two']).some(p => /改行/.test(p)));
});

test('validateEmphasis: 【補足】の見出しそのものは太字にしない', () => {
  const t = '説明の文章です。\n【補足】電車の表示で For Shibuya は渋谷行き';
  assert.ok(E.validateEmphasis(t, ['【補足】電車の表示']).some(p => /補足/.test(p)));
  assert.deepEqual(E.validateEmphasis(t, ['電車の表示で For Shibuya']), []);
});

test('layoutExplanation: 蛍光ペンも太字もなければ、全体を 1 つの区間にする', () => {
  const L = E.layoutExplanation('abcdef', [], []);
  assert.deepEqual(L, [{ hl: null, parts: [{ s: 0, e: 6, em: false }] }]);
});

test('layoutExplanation: 太字だけのとき、前後の通常の文字と太字を順に並べる', () => {
  const L = E.layoutExplanation('abcdefgh', [], [{ s: 2, e: 4 }]);
  assert.deepEqual(L, [{ hl: null, parts: [{ s: 0, e: 2, em: false }, { s: 2, e: 4, em: true }, { s: 4, e: 8, em: false }] }]);
});

test('layoutExplanation: 蛍光ペンの区間の中に太字を入れ子にし、境界をまたぐ太字は区間ごとに割る', () => {
  const seg = { id: 'h_1', s: 3, e: 6, c: 'y' };
  const L = E.layoutExplanation('abcdefghij', [seg], [{ s: 1, e: 5 }]);
  assert.deepEqual(L, [
    { hl: null, parts: [{ s: 0, e: 1, em: false }, { s: 1, e: 3, em: true }] },
    { hl: seg, parts: [{ s: 3, e: 5, em: true }, { s: 5, e: 6, em: false }] },
    { hl: null, parts: [{ s: 6, e: 10, em: false }] },
  ]);
});

test('layoutExplanation: どの区間も、つなげると元の本文と同じ長さになる（蛍光ペンの位置がずれない）', () => {
  const text = 'x'.repeat(100);
  const segs = [{ id: 'a', s: 10, e: 30, c: 'y' }, { id: 'b', s: 50, e: 60, c: 'p' }];
  const em = [{ s: 5, e: 15 }, { s: 28, e: 55 }];
  const L = E.layoutExplanation(text, segs, em);
  const parts = L.flatMap(b => b.parts);
  assert.equal(parts.reduce((n, p) => n + (p.e - p.s), 0), 100);
  parts.forEach((p, i) => { if (i) assert.equal(p.s, parts[i - 1].e, '隙間も重なりもない'); });
});

test('emphasisPhrasesFor: 再掲（dup）の問題は、残す方の ID の語句を引く', () => {
  const table = { 10: ['語句A'], 20: ['語句B'] };
  assert.deepEqual(E.emphasisPhrasesFor(table, { id: 10 }), ['語句A']);
  assert.deepEqual(E.emphasisPhrasesFor(table, { id: 30, dup: 20 }), ['語句B']);
  assert.deepEqual(E.emphasisPhrasesFor(table, { id: 10, dup: 20 }), ['語句A'], '自分の分があればそちらを使う');
  assert.deepEqual(E.emphasisPhrasesFor(table, { id: 99 }), []);
  assert.deepEqual(E.emphasisPhrasesFor(undefined, { id: 10 }), []);
  assert.deepEqual(E.emphasisPhrasesFor(table, null), []);
});
