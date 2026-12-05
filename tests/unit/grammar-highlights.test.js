const test = require('node:test');
const assert = require('node:assert');
const H = require('../../src/grammar-highlights.js');

const makeId = (() => {
  let n = 0;
  return () => `h_test${String(++n).padStart(4, '0')}`;
})();

test('empty_store_and_label_helpers', () => {
  assert.deepStrictEqual(H.emptyHighlightStore(), { items: {} });
  assert.strictEqual(H.isHighlightLabelId('hl:all'), true);
  assert.strictEqual(H.isHighlightLabelId('hl:y'), true);
  assert.strictEqual(H.isHighlightLabelId('hl:x'), false);
  assert.strictEqual(H.isHighlightLabelId('default'), false);
  assert.strictEqual(H.highlightColorOfLabel('hl:all'), null);
  assert.strictEqual(H.highlightColorOfLabel('hl:p'), 'p');
});

test('add_highlight_splits_overlap_and_merges_adjacent_same_color', () => {
  const expText = '0123456789abcdefghij';
  let s = H.emptyHighlightStore();
  // [2, 10) を黄で引く
  s = H.addHighlight(s, { qid: 1, s: 2, e: 10, c: 'y', expText, now: 100, newId: makeId });
  // [6, 14) をピンクで上書き → [2, 6) 黄 と [6, 14) ピンク に整理される
  s = H.addHighlight(s, { qid: 1, s: 6, e: 14, c: 'p', expText, now: 200, newId: makeId });
  let segs = H.buildHighlightSegments(expText, s, 1);
  assert.deepStrictEqual(segs.map(x => [x.s, x.e, x.c]), [[2, 6, 'y'], [6, 14, 'p']]);
  assert.strictEqual(H.activeHighlightItems(s, 1).length, 2);

  // [14, 18) を隣接同色のピンクで引く → [6, 18) ピンクに結合
  s = H.addHighlight(s, { qid: 1, s: 14, e: 18, c: 'p', expText, now: 300, newId: makeId });
  segs = H.buildHighlightSegments(expText, s, 1);
  assert.deepStrictEqual(segs.map(x => [x.s, x.e, x.c]), [[2, 6, 'y'], [6, 18, 'p']]);
  assert.strictEqual(H.activeHighlightItems(s, 1).length, 2);
});

test('resolve_highlight_range_handles_edits_duplicates_and_removal', () => {
  const orig = '前置詞 in の後ろと前置詞 in の前に注目します。';
  const start = orig.lastIndexOf('前置詞 in');
  const end = start + '前置詞 in'.length;
  const s = H.addHighlight(H.emptyHighlightStore(), {
    qid: 5, s: start, e: end, c: 'b', expText: orig, now: 100, newId: makeId,
  });
  const item = H.activeHighlightItems(s, 5)[0];

  // 先頭に追記されて位置がずれても、前後文脈と近さから2番目の「前置詞 in」を特定する
  const edited = '【重要】' + orig;
  assert.deepStrictEqual(H.resolveHighlightRange(edited, item), [start + 4, end + 4]);

  // 前後の文字が変わっても本文が残っていれば近いほうを再特定する
  const reworded = '【重要】前置詞 in のうしろと前置詞 in に注目する。';
  const r2 = H.resolveHighlightRange(reworded, item);
  assert.strictEqual(reworded.slice(r2[0], r2[1]), '前置詞 in');
  assert.strictEqual(r2[0], reworded.lastIndexOf('前置詞 in'));

  // 該当テキスト自体が消えたら null（例外にせずスキップ）
  assert.strictEqual(H.resolveHighlightRange('全く別の文章になりました。', item), null);
});

test('build_highlight_segments_resolves_concurrent_overlaps_without_nesting', () => {
  const expText = '0123456789abcdefghij';
  const baseA = H.addHighlight(H.emptyHighlightStore(), {
    qid: 10, s: 2, e: 12, c: 'y', expText, now: 100, newId: () => 'h_aaaaaa',
  });
  const baseB = H.addHighlight(H.emptyHighlightStore(), {
    qid: 10, s: 6, e: 16, c: 'b', expText, now: 200, newId: () => 'h_bbbbbb',
  });
  const merged = H.mergeHighlightStores(baseA, baseB);
  const segs = H.buildHighlightSegments(expText, merged, 10);
  // [2, 6) は h_aaaaaa(y), [6, 16) は新しい u=200 の h_bbbbbb(b) が勝つ
  assert.deepStrictEqual(segs.map(x => [x.s, x.e, x.c, x.id]), [
    [2, 6, 'y', 'h_aaaaaa'],
    [6, 16, 'b', 'h_bbbbbb'],
  ]);
  // 同じ u でも ID が後のものが優先され、区間同士が交差しない
  const sameU = {
    items: {
      h_111111: { qid: 10, s: 0, e: 10, c: 'y', t: expText.slice(0, 10), pre: '', post: '', u: 300 },
      h_222222: { qid: 10, s: 4, e: 8, c: 'p', t: expText.slice(4, 8), pre: '', post: '', u: 300 },
    },
  };
  const segsSame = H.buildHighlightSegments(expText, sameU, 10);
  assert.deepStrictEqual(segsSame.map(x => [x.s, x.e, x.c]), [
    [0, 4, 'y'],
    [4, 8, 'p'],
    [8, 10, 'y'],
  ]);
});

test('merge_respects_tombstone_and_newer_u', () => {
  const expText = 'abcdefghij';
  const a = H.addHighlight(H.emptyHighlightStore(), {
    qid: 1, s: 0, e: 5, c: 'y', expText, now: 100, newId: () => 'h_111111',
  });
  const b = H.deleteHighlight(a, 'h_111111', 200);
  assert.strictEqual(H.activeHighlightItems(H.mergeHighlightStores(a, b)).length, 0);
  assert.strictEqual(H.activeHighlightItems(H.mergeHighlightStores(b, a)).length, 0);

  // 同時刻 u なら deleted が勝つ
  const c = H.updateHighlightColor(a, 'h_111111', 'p', 200);
  assert.strictEqual(H.activeHighlightItems(H.mergeHighlightStores(c, b)).length, 0);
  assert.strictEqual(H.activeHighlightItems(H.mergeHighlightStores(b, c)).length, 0);
});

test('sanitize_and_clamp_and_active_labels', () => {
  const raw = {
    items: {
      h_valid1: { qid: 1001, s: 0, e: 3, c: 'y', t: 'abc', pre: '', post: 'def', u: 5000 },
      h_valid2: { qid: 999999, s: 0, e: 2, c: 'p', t: 'xy', pre: '', post: '', u: 3000 },
      h_bad_id: { qid: 1001, s: 0, e: 2, c: 'y', t: 'ab', pre: '', post: '', u: 10 },
      h_bad_range: { qid: 1001, s: 5, e: 5, c: 'y', t: 'a', pre: '', post: '', u: 10 },
      h_bad_color: { qid: 1001, s: 0, e: 2, c: 'z', t: 'ab', pre: '', post: '', u: 10 },
      h_bad_t: { qid: 1001, s: 0, e: 2, c: 'y', t: '', pre: '', post: '', u: 10 },
      h_bad_pre: { qid: 1001, s: 0, e: 2, c: 'y', t: 'ab', pre: 'x'.repeat(13), post: '', u: 10 },
    },
  };
  const s = H.sanitizeHighlightStore(raw);
  assert.deepStrictEqual(Object.keys(s.data.items), ['h_valid1', 'h_valid2']);
  assert.strictEqual(s.invalid, 5);
  assert.strictEqual(H.latestHighlightTime(s.data), 5000);
  assert.strictEqual(H.latestHighlightTime(H.clampHighlightStoreTimes(s.data, 4000)), 4000);

  // byId に存在する問題（1001）だけを数え、0 問の色（p, b）は出さない（ただし selected が 'hl:p' なら維持）
  const byId = new Map([[1001, { id: 1001 }]]);
  assert.deepStrictEqual(H.highlightItemKeys(s.data, 'hl:all', byId), ['g:1001']);
  assert.deepStrictEqual(H.activeHighlightLabels(s.data, byId).map(l => [l.id, l.count]), [
    ['hl:all', 1],
    ['hl:y', 1],
  ]);
  assert.deepStrictEqual(H.activeHighlightLabels(s.data, byId, 'hl:p').map(l => [l.id, l.count]), [
    ['hl:all', 1],
    ['hl:y', 1],
    ['hl:p', 0],
  ]);

  // deleteHighlightsForQuestion は対象色または全色を削除し、deleted 印を残す
  const afterDelY = H.deleteHighlightsForQuestion(s.data, 1001, 'y', 6000);
  assert.strictEqual(H.countHighlightItems(afterDelY), 1);
  assert.strictEqual(afterDelY.items.h_valid1.deleted, true);
});
