// 解説の全画面ビュー（読書レイヤー）の検証。
// 実行: NODE_PATH=$(npm root -g) node tests/explain-reader.test.js
// 設計: docs/explanation-ux-ideas-2026-12-08.md の C
const assert = require('assert');
const { test, withPage, run } = require('./labels-harness.cjs');

const PREFS_KEY = 'toeic_reader_prefs_v1';
const startKin = page => page.evaluate(() => { setApp('grammar'); state.grammarBooks = ['kin']; applyGrammarFilters(); });
const answerFirst = page => page.evaluate(() => document.querySelector('#choices-container .choice-btn').click());
const isOpen = page => page.evaluate(() => { const h = document.getElementById('explain-reader'); return !!h && !h.hidden; });
const boxParentId = page => page.evaluate(() => {
  const b = document.getElementById('grammar-exp-box');
  return b ? (b.closest('#explain-reader') ? 'reader' : (b.closest('#quiz-container') ? 'card' : 'other')) : 'none';
});
const storageDump = page => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));

test('reader_button_hidden_before_answer_and_opens_after', () => withPage({}, async page => {
  await startKin(page);
  assert.strictEqual(await page.isVisible('#reader-btn'), false, '回答前は出さない');
  await answerFirst(page);
  assert.strictEqual(await page.isVisible('#reader-btn'), true, '回答後に出す');
  assert.strictEqual(await isOpen(page), false, '自動では開かない（既定）');
  await page.click('#reader-btn');
  assert.strictEqual(await isOpen(page), true);
  assert.strictEqual(await boxParentId(page), 'reader', '解説の枠そのものが読書レイヤーに入る');
  // 解説の本文が、開いた直後の画面に入っている（今は小窓の外に隠れている）
  const r = await page.evaluate(() => {
    const t = document.querySelector('#explain-reader .grammar-exp-text').getBoundingClientRect();
    return { top: t.top, vh: innerHeight, h: t.height };
  });
  assert.ok(r.top < r.vh * 0.5, `解説の本文が画面の上半分から始まる: ${r.top}/${r.vh}`);
  assert.ok(r.h > 150, `解説の本文の高さ: ${r.h}`);
}));

test('reader_close_returns_box_to_card', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await page.click('#reader-btn');
  await page.click('#reader-close');
  assert.strictEqual(await isOpen(page), false);
  assert.strictEqual(await boxParentId(page), 'card', '閉じたら元のカードの中に戻る');
  assert.strictEqual(await page.locator('#grammar-exp-box').count(), 1, '解説の枠は 1 つだけ');
  assert.strictEqual(await page.isVisible('#grammar-exp-box'), true, '回答済みなので解説は見える');
  // もう一度開ける
  await page.click('#reader-btn');
  assert.strictEqual(await boxParentId(page), 'reader');
}));

test('reader_escape_closes_it', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await page.click('#reader-btn');
  await page.keyboard.press('Escape');
  assert.strictEqual(await isOpen(page), false);
  assert.strictEqual(await boxParentId(page), 'card');
}));

test('reader_next_goes_to_next_question_and_leaves_no_stale_box', () => withPage({}, async page => {
  await startKin(page);
  const before = await page.evaluate(() => state.currentGrammarIndex);
  await answerFirst(page);
  const firstId = await page.evaluate(() => Number(document.getElementById('grammar-exp-box').dataset.hlQid));
  await page.click('#reader-btn');
  await page.click('#reader-next');
  assert.strictEqual(await isOpen(page), false, '次へで読書レイヤーは閉じる');
  assert.strictEqual(await page.evaluate(() => state.currentGrammarIndex), before + 1);
  assert.strictEqual(await page.locator('#grammar-exp-box').count(), 1, '前の問題の解説が残らない');
  const nextId = await page.evaluate(() => Number(document.getElementById('grammar-exp-box').dataset.hlQid));
  assert.notStrictEqual(nextId, firstId);
  assert.strictEqual(await boxParentId(page), 'card');
  assert.strictEqual(await page.isVisible('#grammar-exp-box'), false, '次の問題は回答前なので解説は出ない');
  assert.strictEqual(await page.isVisible('#reader-btn'), false);
  assert.strictEqual(await page.locator('#reader-body > *').count(), 0, '読書レイヤーの中身は空に戻る');
}));

test('reader_works_after_dont_know_and_in_review_back', () => withPage({}, async page => {
  await startKin(page);
  await page.click('#dont-know-btn');
  assert.strictEqual(await page.isVisible('#reader-btn'), true, '「わからない」のあとにも出る');
  await page.click('#next-btn');
  await answerFirst(page);
  // 前の問題を見直す
  await page.click('#next-btn');
  await page.click('#back-btn');
  assert.strictEqual(await page.isVisible('#reader-btn'), true, '見直し中にも出る');
  await page.click('#reader-btn');
  assert.strictEqual(await boxParentId(page), 'reader');
  await page.click('#reader-next');
  assert.strictEqual(await isOpen(page), false);
  assert.strictEqual(await page.locator('#grammar-exp-box').count(), 1);
}));

test('reader_keeps_highlight_pen_and_notation_working', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await page.click('#reader-btn');
  // 蛍光ペンの道具が読書レイヤーの中にあり、押せる
  assert.strictEqual(await page.locator('#explain-reader #grammar-hl-toggle').count(), 1);
  await page.click('#grammar-hl-toggle');
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), true);
  await page.keyboard.press('Escape'); // ペンを解除（レイヤーは閉じない）
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), false);
  assert.strictEqual(await isOpen(page), true, 'ペンの解除では閉じない');
  // 既存の線を、解説の本文に描ける（再描画しても読書レイヤーの中に残る）
  await page.evaluate(() => {
    const ex = GRAMMAR_BY_ID.get(Number(document.getElementById('grammar-exp-box').dataset.hlQid));
    applyHighlightChange(StudyCore.addHighlight(state.grammarHighlights, {
      qid: ex.id, s: 0, e: 6, c: 'y', expText: ex.exp, now: Date.now(), newId: newHighlightId,
    }));
  });
  assert.strictEqual(await page.locator('#explain-reader mark.grammar-hl').count(), 1);
  // 英文法記号
  await page.click('#grammar-notation-toggle');
  await page.waitForSelector('#explain-reader #grammar-notation-sent');
  await page.keyboard.press('Escape');
  assert.strictEqual(await isOpen(page), false);
}));

test('reader_font_size_steps_and_is_remembered_on_this_device_only', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await page.click('#reader-btn');
  const fs = () => page.evaluate(() => getComputedStyle(document.querySelector('#explain-reader .grammar-exp-text')).fontSize);
  assert.strictEqual(await fs(), '15px', '既定は中');
  await page.click('#reader-size-up');
  assert.strictEqual(await fs(), '17px');
  assert.strictEqual(await page.isDisabled('#reader-size-up'), true, '大のときは A＋ を押せない');
  await page.click('#reader-size-down');
  await page.click('#reader-size-down');
  assert.strictEqual(await fs(), '14px');
  assert.strictEqual(await page.isDisabled('#reader-size-down'), true);
  const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), PREFS_KEY);
  assert.strictEqual(saved.size, 'sm');
  // 閉じて次の問題でも、再読み込みしても覚えている
  await page.reload();
  await startKin(page);
  await answerFirst(page);
  await page.click('#reader-btn');
  assert.strictEqual(await fs(), '14px');
  // バックアップ・同期の対象に入らない
  const keys = await page.evaluate(() => [].concat(RECORD_KEYS || [], EXTRA_KEYS || [], CROSS_TAB_KEYS || []));
  assert.ok(!keys.includes(PREFS_KEY), '端末だけの設定');
}));

test('reader_auto_open_setting_opens_it_after_answering', () => withPage({ [PREFS_KEY]: JSON.stringify({ size: 'md', auto: true }) }, async page => {
  await startKin(page);
  await answerFirst(page);
  assert.strictEqual(await isOpen(page), true, '自動で開く設定のときは、回答しただけで開く');
  assert.strictEqual(await boxParentId(page), 'reader');
  await page.click('#reader-next');
  assert.strictEqual(await isOpen(page), false);
  await answerFirst(page);
  assert.strictEqual(await isOpen(page), true, '次の問題でも開く');
}));

test('reader_auto_open_checkbox_in_settings_is_saved', () => withPage({}, async page => {
  await page.evaluate(() => switchAppPage('settings'));
  assert.strictEqual(await page.isChecked('#setting-reader-auto'), false, '初期はオフ');
  await page.check('#setting-reader-auto');
  assert.strictEqual(await page.evaluate(k => JSON.parse(localStorage.getItem(k)).auto, PREFS_KEY), true);
  await page.reload();
  await page.evaluate(() => switchAppPage('settings'));
  assert.strictEqual(await page.isChecked('#setting-reader-auto'), true);
}));

test('reader_opening_does_not_touch_storage', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  const before = await storageDump(page);
  await page.click('#reader-btn');
  await page.click('#reader-close');
  await page.click('#reader-btn');
  await page.keyboard.press('Escape');
  assert.strictEqual(await storageDump(page), before, '開閉だけでは localStorage は 1 文字も変わらない');
}));

test('reader_opens_read_only_from_label_list', () => withPage({}, async page => {
  await page.evaluate(() => {
    const ex = GRAMMAR_BY_ID.get(1001);
    applyHighlightChange(StudyCore.addHighlight(state.grammarHighlights, {
      qid: 1001, s: 0, e: 5, c: 'y', expText: ex.exp, now: Date.now(), newId: newHighlightId,
    }));
    openLabelContents('hl:all', 'grammar');
  });
  await page.click('#weak-list-content [data-reader-open="1001"]');
  assert.strictEqual(await isOpen(page), true);
  assert.strictEqual(await page.locator('#explain-reader .grammar-exp-text').count(), 1);
  assert.strictEqual(await page.locator('#explain-reader mark.grammar-hl').count(), 1, '保存済みの線は見える');
  assert.strictEqual(await page.locator('#explain-reader #grammar-exp-box').count(), 0, 'ドリルの枠とは id が重ならない');
  assert.strictEqual(await page.locator('#explain-reader #grammar-hl-toggle').count(), 0, 'ここでは新しく線を引かない');
  assert.strictEqual(await page.isVisible('#reader-next'), false, '一覧からは「次へ」を出さない');
  await page.click('#reader-close');
  assert.strictEqual(await isOpen(page), false);
  assert.strictEqual(await page.isVisible('#weak-list-content'), true, '一覧はそのまま残る');
}));

test('reader_fits_wide_screen_as_centered_column', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await page.click('#reader-btn');
  const r = await page.evaluate(() => {
    const p = document.getElementById('reader-panel').getBoundingClientRect();
    return { w: p.width, left: p.left, right: innerWidth - p.right, h: p.height, vh: innerHeight };
  });
  assert.ok(r.w <= 760 && r.w > 400, `幅は読みやすい列に収まる: ${r.w}`);
  assert.ok(Math.abs(r.left - r.right) < 4, '中央に置く');
  assert.ok(r.h > r.vh * 0.8, `高さは画面いっぱい近く: ${r.h}/${r.vh}`);
}, { viewport: { width: 1280, height: 800 } }));

run();
