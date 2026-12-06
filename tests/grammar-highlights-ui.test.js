// 解説欄の蛍光ペンツールバー・マウス即時引き・タッチ選択確定ボタン・ポップオーバー編集/削除・Hキーの検証。
// 実行: NODE_PATH=$(npm root -g) node tests/grammar-highlights-ui.test.js
const assert = require('assert');
const { test, withPage, run } = require('./labels-harness.cjs');

const startKin = page => page.evaluate(() => { setApp('grammar'); state.grammarBooks = ['kin']; applyGrammarFilters(); });
const answerFirst = page => page.evaluate(() => document.querySelector('#choices-container .choice-btn').click());

async function selectRange(page, selector, startOffset, endOffset) {
  await page.evaluate(([sel, s, e]) => {
    const root = document.querySelector(sel);
    // 色の点は解説の文の下にあるので、押すと画面が下へ動く。人は文を見て選ぶので、選ぶ前に文を画面の中央へ出す
    root.scrollIntoView({ block: 'center' });
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let pos = 0, sn = null, so = 0, en = null, eo = 0, node;
    while ((node = w.nextNode())) {
      const len = node.nodeValue.length;
      if (!sn && s <= pos + len) { sn = node; so = s - pos; }
      if (!en && e <= pos + len) { en = node; eo = e - pos; break; }
      pos += len;
    }
    const range = document.createRange();
    range.setStart(sn, so);
    range.setEnd(en, eo);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  }, [selector, startOffset, endOffset]);
}

test('toolbar_toggles_remembers_color_and_resets_on_next_question', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  assert.strictEqual(await page.locator('#grammar-hl-toggle').count(), 1);
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), false);

  // 色ドット（ピンク）を押すと、色が変わり自動でペン ON になる
  await page.click('.grammar-hl-color[data-hl-color="p"]');
  const r1 = await page.evaluate(() => ({ pen: isHighlightPenActive(), color: state.highlightColor, saved: JSON.parse(localStorage.getItem('toeic_settings')).highlightColor }));
  assert.deepStrictEqual(r1, { pen: true, color: 'p', saved: 'p' });

  // 別の色ドットを押しても OFF にならず ON のまま色だけ切り替わる
  await page.click('.grammar-hl-color[data-hl-color="b"]');
  assert.deepStrictEqual(await page.evaluate(() => [isHighlightPenActive(), state.highlightColor]), [true, 'b']);

  // 次の問題に進むとペンは OFF に戻るが色は記憶されたまま
  await page.click('#next-btn');
  await answerFirst(page);
  assert.deepStrictEqual(await page.evaluate(() => [isHighlightPenActive(), state.highlightColor]), [false, 'b']);
}));

test('mouse_selection_applies_immediately_and_touch_shows_confirm_button', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);

  // マウス想定: ペン ON でテキスト選択し mouse pointerup で即確定
  await page.click('#grammar-hl-toggle');
  await page.evaluate(() => {
    document.querySelector('#grammar-exp-box .grammar-exp-text')
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }));
  });
  await selectRange(page, '#grammar-exp-box .grammar-exp-text', 2, 10);
  await page.evaluate(() => {
    document.querySelector('#grammar-exp-box .grammar-exp-text')
      .dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0 }));
  });
  assert.strictEqual(await page.locator('#grammar-exp-box mark.grammar-hl').count(), 1);

  // タッチ想定: pointerType === 'touch' のときは即確定せず「✓ 引く」ボタンが出る
  await page.click('.grammar-hl-color[data-hl-color="p"]');
  await page.evaluate(() => {
    document.querySelector('#grammar-exp-box .grammar-exp-text')
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
  });
  await selectRange(page, '#grammar-exp-box .grammar-exp-text', 12, 20);
  await page.evaluate(() => {
    document.querySelector('#grammar-exp-box .grammar-exp-text')
      .dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' }));
  });
  await page.waitForSelector('#grammar-hl-apply:not([hidden])');
  assert.strictEqual(await page.locator('#grammar-exp-box mark.grammar-hl').count(), 1);
  await page.click('#grammar-hl-apply');
  assert.strictEqual(await page.locator('#grammar-exp-box mark.grammar-hl').count(), 2);
  assert.strictEqual(await page.locator('#grammar-hl-apply[hidden]').count(), 1);
}));

test('highlight_clamps_selection_to_exp_text_and_handles_existing_marks', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await page.click('#grammar-hl-toggle');

  await page.evaluate(() => {
    document.querySelector('#grammar-exp-box .grammar-exp-text')
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }));
  });
  await selectRange(page, '#grammar-exp-box .grammar-exp-text', 5, 10);
  await page.evaluate(() => {
    document.querySelector('#grammar-exp-box .grammar-exp-text')
      .dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0 }));
  });

  // 左端が解説外（.grammar-theme-revealed）から始まり、右端が既存 mark を越えて 14 まで伸びた選択
  await page.evaluate(() => {
    const theme = document.querySelector('#grammar-exp-box .grammar-theme-revealed');
    const exp = document.querySelector('#grammar-exp-box .grammar-exp-text');
    const w = document.createTreeWalker(exp, NodeFilter.SHOW_TEXT);
    let pos = 0, en = null, eo = 0, node;
    while ((node = w.nextNode())) {
      if (14 <= pos + node.nodeValue.length) { en = node; eo = 14 - pos; break; }
      pos += node.nodeValue.length;
    }
    const range = document.createRange();
    range.setStart(theme.firstChild, 0);
    range.setEnd(en, eo);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    exp.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }));
    exp.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0 }));
  });
  const segs = await page.evaluate(() => {
    const ex = state.grammarPool[state.currentGrammarIndex];
    return StudyCore.buildHighlightSegments(ex.exp, state.grammarHighlights, ex.id);
  });
  assert.deepStrictEqual(segs.map(s => [s.s, s.e, s.c]), [[0, 14, 'y']]);
}));

test('mark_tap_opens_popover_to_recolor_without_changing_pen_or_delete', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await page.evaluate(() => {
    const ex = state.grammarPool[state.currentGrammarIndex];
    applyHighlightChange(StudyCore.addHighlight(state.grammarHighlights, {
      qid: ex.id, s: 0, e: 8, c: 'y', expText: ex.exp, now: Date.now(), newId: newHighlightId,
    }));
  });
  await page.click('#grammar-exp-box mark.grammar-hl');
  await page.waitForSelector('#grammar-hl-popover:not([hidden])');
  // ポップオーバーでピンクに色替えしても、次回ペン色 state.highlightColor は 'y' のまま
  await page.click('#grammar-hl-popover [data-hl-pop-color="p"]');
  const afterRecolor = await page.evaluate(() => ({
    markColor: document.querySelector('#grammar-exp-box mark.grammar-hl').dataset.hlColor,
    penColor: state.highlightColor,
  }));
  assert.deepStrictEqual(afterRecolor, { markColor: 'p', penColor: 'y' });

  await page.click('#grammar-exp-box mark.grammar-hl');
  await page.click('#grammar-hl-popover [data-hl-pop-delete]');
  assert.strictEqual(await page.locator('#grammar-exp-box mark.grammar-hl').count(), 0);
}));

test('h_key_toggles_pen_only_when_exp_shown_and_without_cmd', () => withPage({}, async page => {
  await startKin(page);
  // 回答前は H を押しても反応しない
  await page.keyboard.press('h');
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), false);

  await answerFirst(page);
  // Cmd+H は無視
  await page.keyboard.press('Meta+h');
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), false);

  // H 単体で ON → Esc で OFF → H 単体で ON
  await page.keyboard.press('h');
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), true);
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), false);
  await page.keyboard.press('H');
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), true);
}));

test('mouse_toolbar_click_with_existing_selection_does_not_apply_old_color', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await page.click('#grammar-hl-toggle');
  await selectRange(page, '#grammar-exp-box .grammar-exp-text', 2, 10);
  // 解説外のピンクの色ドットをマウスで押して離す（テキスト選択が残っていても誤確定しない）
  await page.evaluate(() => {
    const dot = document.querySelector('.grammar-hl-color[data-hl-color="p"]');
    dot.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }));
    dot.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0 }));
    dot.click();
  });
  assert.strictEqual(await page.locator('#grammar-exp-box mark.grammar-hl').count(), 0);
  assert.strictEqual(await page.evaluate(() => state.highlightColor), 'p');
}));

test('touch_apply_button_closes_on_page_switch_and_sheet_open', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await page.click('#grammar-hl-toggle');
  await page.evaluate(() => {
    const exp = document.querySelector('#grammar-exp-box .grammar-exp-text');
    exp.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
  });
  await selectRange(page, '#grammar-exp-box .grammar-exp-text', 2, 10);
  await page.waitForSelector('#grammar-hl-apply:not([hidden])');

  await page.evaluate(() => openFilterSheet());
  assert.strictEqual(await page.locator('#grammar-hl-apply[hidden]').count(), 1);

  await page.evaluate(() => closeFilterSheet());
  await selectRange(page, '#grammar-exp-box .grammar-exp-text', 2, 10);
  await page.waitForSelector('#grammar-hl-apply:not([hidden])');

  await page.evaluate(() => switchAppPage('home'));
  assert.strictEqual(await page.locator('#grammar-hl-apply[hidden]').count(), 1);
}));

run();
