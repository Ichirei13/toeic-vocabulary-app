// 解説の太字（H1）の画面の検証: 遅延読み込み・太字の描画・蛍光ペンとの共存・本文の文字を変えないこと。
// 実行: NODE_PATH=$(npm root -g) node tests/grammar-emphasis-ui.test.js
const assert = require('assert');
const { test, withPage, run } = require('./labels-harness.cjs');

const DATA_URL = /\/data\/grammar_emphasis\.js/;
const QID = 1090; // 金の文法。data/grammar_emphasis.js に太字の語句がある問題
const PHRASES = ['空所後の名詞のカタマリと結びつくのは前置詞', 'during と while の品詞の違い'];

// 指定の問題を出して、1 つ目の選択肢で回答する
const answerQuestion = (page, qid) => page.evaluate(id => {
  setApp('grammar');
  state.grammarBooks = ['kin'];
  applyGrammarFilters();
  state.currentGrammarIndex = state.grammarPool.findIndex(e => e.id === id);
  renderCurrentGrammar();
  document.querySelector('#choices-container .choice-btn').click();
}, qid);
const emTexts = page => page.$$eval('#grammar-exp-box .grammar-exp-text strong.exp-em', els => els.map(e => e.textContent));
const loaded = page => page.evaluate(() => typeof GRAMMAR_EMPHASIS !== 'undefined');

test('emphasis_data_is_not_fetched_at_startup_but_when_a_drill_starts', () => withPage({}, async page => {
  const requests = [];
  page.on('request', r => { if (DATA_URL.test(r.url())) requests.push(r.url()); });
  await page.reload();
  await page.waitForTimeout(800);
  assert.strictEqual(requests.length, 0, '起動のときは読まない');
  assert.strictEqual(await loaded(page), false);
  await answerQuestion(page, QID);
  await page.waitForFunction(() => typeof GRAMMAR_EMPHASIS !== 'undefined');
  assert.strictEqual(requests.length, 1, 'ドリルを始めたら 1 回だけ読む');
  await page.evaluate(() => { renderCurrentGrammar(); });
  await page.waitForTimeout(300);
  assert.strictEqual(requests.length, 1, '2 回目以降は読まない');
}));

test('emphasis_boot_straight_into_grammar_drill_has_no_errors_and_loads_after_boot', () => withPage({}, async page => {
  // 前回の画面が文法のとき、起動の途中（home.js より前）で renderCurrentGrammar が呼ばれる。そのときは読み込みを後回しにする
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.evaluate(() => { setApp('grammar'); state.grammarBooks = ['kin']; applyGrammarFilters(); });
  await page.reload();
  await page.waitForFunction(() => typeof GRAMMAR_EMPHASIS !== 'undefined', undefined, { timeout: 8000 });
  assert.deepStrictEqual(errors, [], '起動でエラーが出ない');
  assert.strictEqual(await page.evaluate(() => state.app), 'grammar', '文法のまま起動している');
}));

test('emphasis_phrases_are_bold_after_answering_and_text_is_unchanged', () => withPage({}, async page => {
  await answerQuestion(page, QID);
  await page.waitForSelector('#grammar-exp-box strong.exp-em'); // 読み込みが後から終わっても、描き直されて出る
  assert.deepStrictEqual(await emTexts(page), PHRASES);
  const same = await page.evaluate(id => document.querySelector('#grammar-exp-box .grammar-exp-text').textContent === GRAMMAR_BY_ID.get(id).exp, QID);
  assert.strictEqual(same, true, '本文の文字は 1 文字も変わらない（蛍光ペンの位置がずれない）');
  const weight = await page.evaluate(() => getComputedStyle(document.querySelector('strong.exp-em')).fontWeight);
  assert.ok(Number(weight) >= 600, `太字の太さ: ${weight}`);
  const color = await page.evaluate(() => [getComputedStyle(document.querySelector('strong.exp-em')).color, getComputedStyle(document.querySelector('.grammar-exp-text')).color]);
  assert.strictEqual(color[0], color[1], '色は本文と同じ（太字だけ）');
}));

test('emphasis_coexists_with_highlight_marks', () => withPage({}, async page => {
  await answerQuestion(page, QID);
  await page.waitForSelector('#grammar-exp-box strong.exp-em');
  // 1 つ目の太字をまたいで蛍光ペンを引く
  await page.evaluate(([id, phrase]) => {
    const ex = GRAMMAR_BY_ID.get(id);
    const s = ex.exp.indexOf(phrase) - 3;
    applyHighlightChange(StudyCore.addHighlight(state.grammarHighlights, {
      qid: id, s, e: s + 12, c: 'y', expText: ex.exp, now: Date.now(), newId: newHighlightId,
    }));
  }, [QID, PHRASES[0]]);
  assert.strictEqual(await page.locator('#grammar-exp-box mark.grammar-hl').count(), 1, '蛍光ペンは 1 つのまま');
  assert.strictEqual(await page.locator('#grammar-exp-box mark.grammar-hl strong.exp-em').count(), 1, '蛍光ペンの中に太字が入れ子になる');
  assert.deepStrictEqual((await emTexts(page)).join(''), PHRASES.join(''), '太字の文字は区間をまたいでも欠けない');
  const same = await page.evaluate(id => document.querySelector('#grammar-exp-box .grammar-exp-text').textContent === GRAMMAR_BY_ID.get(id).exp, QID);
  assert.strictEqual(same, true);
}));

test('emphasis_missing_phrase_is_ignored_silently_and_no_table_entry_means_no_bold', () => withPage({}, async page => {
  await answerQuestion(page, QID);
  await page.waitForSelector('#grammar-exp-box strong.exp-em');
  // 本文を直して一致しなくなった語句を想定: 表に、本文にない語句を入れる
  await page.evaluate(id => { GRAMMAR_EMPHASIS[id] = ['本文のどこにもない語句です', GRAMMAR_BY_ID.get(id).exp.slice(10, 22)]; refreshHighlightViews(); }, QID);
  const texts = await emTexts(page);
  assert.strictEqual(texts.length, 1, '一致する語句だけ太字になる');
  // 表にない問題には太字が付かない
  await page.evaluate(id => { delete GRAMMAR_EMPHASIS[id]; refreshHighlightViews(); }, QID);
  assert.strictEqual((await emTexts(page)).length, 0);
}));

test('emphasis_shows_in_reader_and_label_list_and_does_not_touch_storage', () => withPage({}, async page => {
  await answerQuestion(page, QID);
  await page.waitForSelector('#grammar-exp-box strong.exp-em');
  const before = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  await page.click('#reader-btn');
  assert.strictEqual(await page.locator('#explain-reader strong.exp-em').count(), 2, '読書レイヤーでも太字');
  await page.click('#reader-close');
  // ラベル一覧（読み取り専用の読書レイヤー）
  await page.evaluate(id => {
    const ex = GRAMMAR_BY_ID.get(id);
    applyHighlightChange(StudyCore.addHighlight(state.grammarHighlights, {
      qid: id, s: 0, e: 5, c: 'y', expText: ex.exp, now: Date.now(), newId: newHighlightId,
    }));
    openLabelContents('hl:all', 'grammar');
  }, QID);
  await page.click(`#weak-list-content [data-reader-open="${QID}"]`);
  assert.strictEqual(await page.locator('#explain-reader strong.exp-em').count(), 2, '一覧からの読書レイヤーでも太字');
  const keysBefore = JSON.parse(before).map(x => x[0]);
  const keysAfter = await page.evaluate(() => Object.keys(localStorage).sort());
  assert.ok(!keysAfter.some(k => /emphasis/i.test(k)), '太字のための保存キーを作らない');
  assert.ok(keysBefore.length > 0);
}));

run();
