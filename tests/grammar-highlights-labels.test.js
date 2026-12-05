// 「🖍 蛍光ペン」専用ラベル（絞り込み・一覧・解説内表示・削除・ホーム/復習・設定復元）の検証。
// 実行: NODE_PATH=$(npm root -g) node tests/grammar-highlights-labels.test.js
const assert = require('assert');
const { test, withPage, run } = require('./labels-harness.cjs');

const addHl = (page, qid, s, e, c = 'y') => page.evaluate(([id, start, end, color]) => {
  const ex = GRAMMAR_BY_ID.get(id);
  applyHighlightChange(StudyCore.addHighlight(state.grammarHighlights, {
    qid: id, s: start, e: end, c: color, expText: ex.exp, now: Date.now(), newId: newHighlightId,
  }));
}, [qid, s, e, c]);

const poolIds = page => page.evaluate(() => state.grammarPool.map(e => e.id).sort((a, b) => a - b));

test('highlight_labels_absent_from_settings_picker_and_vocab', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 5, 'y');
  await page.evaluate(() => switchAppPage('settings'));
  const secText = await page.textContent('#label-settings-section');
  assert(!secText.includes('蛍光ペン'), secText);

  await page.evaluate(() => { switchAppPage('practice'); setApp('vocab'); applyFilters(); });
  await page.evaluate(() => openFilterSheet());
  assert.strictEqual(await page.locator('#label-filter-chip [data-label-filter^="hl:"]').count(), 0);
  await page.evaluate(() => closeFilterSheet());
  await page.evaluate(() => openLabelPicker());
  assert(!(await page.textContent('#weak-list-content')).includes('蛍光ペン'));
}));

test('filter_sheet_shows_all_and_only_used_colors_and_combines_with_books', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 5, 'y');
  await addHl(page, 2005, 0, 5, 'p');
  await page.evaluate(() => { setApp('grammar'); state.grammarBooks = []; applyGrammarFilters(); openFilterSheet(); });
  const ids = await page.$$eval('#label-filter-chip [data-label-filter]', els => els.map(e => e.dataset.labelFilter));
  assert(ids.includes('hl:all') && ids.includes('hl:y') && ids.includes('hl:p') && !ids.includes('hl:b'), ids.join(','));

  // 「すべて」の蛍光ペン × 「金の文法」で AND 絞り込み
  await page.click('#label-filter-chip [data-label-filter="hl:all"]');
  assert.deepStrictEqual(await poolIds(page), [1001, 2005]);
  await page.click('#grammar-book-segments [data-gbook="kin"]');
  assert.deepStrictEqual(await poolIds(page), [1001]);
}));

test('clearing_last_highlight_of_filtered_color_keeps_unlockable_filter_chip', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 5, 'p');
  await page.evaluate(() => { setApp('grammar'); startLabelDrill('grammar', 'hl:p'); });
  assert.deepStrictEqual(await poolIds(page), [1001]);
  await page.reload();
  assert.strictEqual(await page.evaluate(() => state.grammarLabel), 'hl:p');

  // ピンクを全消しすると 0 問になるが、選択中なので解除用チップが残る
  await page.evaluate(() => applyHighlightChange(StudyCore.deleteHighlightsForQuestion(state.grammarHighlights, 1001, 'p', Date.now())));
  await page.evaluate(() => openFilterSheet());
  assert.strictEqual(await page.locator('#label-filter-chip [data-label-filter="hl:p"]').count(), 1);
  await page.click('#label-filter-chip [data-label-filter=""]');
  assert.strictEqual(await page.locator('#label-filter-chip [data-label-filter="hl:p"]').count(), 0);
}));

test('label_list_contents_show_highlighted_exp_clear_and_solve', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 6, 'b');
  await addHl(page, 1002, 0, 6, 'y');
  // 単語側の状態から開いても hl:* では必ず文法として解けること
  await page.evaluate(() => { setApp('vocab'); toggleLabelList(); });
  assert.strictEqual(await page.locator('[data-label-open="hl:all"]').count(), 1);
  assert.strictEqual(await page.locator('[data-label-open="hl:b"]').count(), 1);
  assert.strictEqual(await page.locator('[data-label-open="hl:p"]').count(), 0);

  await page.click('[data-label-open="hl:all"]');
  assert.strictEqual(await page.locator('[data-label-tab="vocab"]').count(), 0);
  assert.strictEqual(await page.locator('#weak-list-content mark.grammar-hl').count(), 2);

  await page.click('[data-label-solve]');
  assert.strictEqual(await page.evaluate(() => state.app), 'grammar');
  assert.deepStrictEqual(await poolIds(page), [1001, 1002]);

  await page.evaluate(() => openLabelContents('hl:b', 'grammar'));
  await page.click('[data-hl-clear="1001"]');
  assert.strictEqual(await page.evaluate(() => StudyCore.countHighlightItems(state.grammarHighlights)), 1);
  assert((await page.textContent('#weak-list-content')).includes('このラベルの文法の問題はありません'));
}));

test('home_and_review_show_highlight_labels_for_grammar_only', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 5, 'y');
  await page.evaluate(() => { switchAppPage('home'); homeCategory = 'vocab'; renderHomePage(); });
  assert.strictEqual(await page.locator('#home-page [data-label-view^="hl:"]').count(), 0);
  await page.evaluate(() => { homeCategory = 'grammar'; renderHomePage(); });
  assert((await page.textContent('#home-page .label-summary')).includes('🖍 蛍光ペン（すべて）'));
  assert((await page.textContent('#home-page .label-summary')).includes('🟡 蛍光ペン（黄）'));

  await page.evaluate(() => switchAppPage('review'));
  assert.strictEqual(await page.locator('#review-page .label-summary[data-kind="vocab"] [data-label-view^="hl:"]').count(), 0);
  assert.strictEqual(await page.locator('#review-page .label-summary[data-kind="grammar"] [data-label-view="hl:y"]').count(), 1);
}, { viewport: { width: 1280, height: 800 } }));

run();
