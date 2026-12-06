// 解説の「🔤 英文法記号」: 遅延読み込み・段階切り替え・注釈なし・読み込み失敗・保存に触れないことの検証。
// 実行: NODE_PATH=$(npm root -g) node tests/grammar-notation-ui.test.js
const assert = require('assert');
const { test, withPage, run } = require('./labels-harness.cjs');

const startKin = page => page.evaluate(() => { setApp('grammar'); state.grammarBooks = ['kin']; applyGrammarFilters(); });
const answerFirst = page => page.evaluate(() => document.querySelector('#choices-container .choice-btn').click());
const DATA_URL = /\/data\/grammar_notation\.js/;
const hasData = page => page.evaluate(() => typeof GRAMMAR_NOTATION !== 'undefined');
const currentQid = page => page.evaluate(() => Number(document.getElementById('grammar-notation').dataset.qid));
const openAndWait = async page => {
  await page.click('#grammar-notation-toggle');
  await page.waitForSelector('#grammar-notation-sent');
};

test('notation_does_not_touch_storage_and_loads_once', () => withPage({}, async page => {
  const requests = [];
  page.on('request', r => { if (DATA_URL.test(r.url())) requests.push(r.url()); });
  await startKin(page);
  await answerFirst(page);
  assert.strictEqual(await hasData(page), false, '問題に答えるまでは、データを読まない');
  assert.strictEqual(requests.length, 0);

  const before = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  await openAndWait(page);
  assert.strictEqual(await page.getAttribute('#grammar-notation-toggle', 'aria-expanded'), 'true');
  // 段階 1: 節の括弧だけ。要素ラベルは出ない
  assert.strictEqual(await page.locator('.ntn-el').count(), 0);
  // 段階 2・3 で要素ラベルが出て、3 のほうが多い
  await page.click('.grammar-notation-stage[data-stage="2"]');
  const n2 = await page.locator('.ntn-el').count();
  await page.click('.grammar-notation-stage[data-stage="3"]');
  const n3 = await page.locator('.ntn-el').count();
  assert.ok(n2 > 0 && n3 >= n2, `段階2: ${n2} / 段階3: ${n3}`);
  assert.strictEqual(await page.getAttribute('.grammar-notation-stage[data-stage="3"]', 'aria-pressed'), 'true');
  // 英文が出ている（ラベルや括弧を除いても、ある程度の長さがある）
  const shown = await page.evaluate(() => document.getElementById('grammar-notation-sent').textContent
    .replace(/[⁠\s]+/g, ' ').replace(/\b[SVOC]\b(?=\s|$)/g, '').replace(/[\[\]()<>]/g, '').replace(/\s+/g, ' ').trim());
  assert.ok(shown.length > 5, '英文が出ている');
  // 閉じて、もう一度開く
  await page.click('#grammar-notation-toggle');
  assert.strictEqual(await page.locator('#grammar-notation-body[hidden]').count(), 1);
  await openAndWait(page);

  assert.strictEqual(requests.length, 1, 'データの読み込みは 1 回だけ');
  const after = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  assert.strictEqual(after, before, 'localStorage は 1 文字も変わらない');
}));

test('notation_stage_is_kept_for_the_next_question_in_the_session', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await openAndWait(page);
  await page.click('.grammar-notation-stage[data-stage="3"]');
  await page.click('#next-btn');
  await answerFirst(page);
  await openAndWait(page);
  assert.strictEqual(await page.getAttribute('.grammar-notation-stage[data-stage="3"]', 'aria-pressed'), 'true');
}));

test('notation_missing_entry_shows_message', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await openAndWait(page);
  const qid = await currentQid(page);
  // 注釈のない問題（会話の返答問題など）
  const original = await page.evaluate(id => GRAMMAR_NOTATION[id], qid);
  await page.evaluate(id => { delete GRAMMAR_NOTATION[id]; }, qid);
  await page.click('#grammar-notation-toggle'); // 閉じる
  await page.click('#grammar-notation-toggle'); // 開く
  await page.waitForFunction(() => document.getElementById('grammar-notation-body').innerText.includes('まだ記号がありません'));
  // いったん注釈を戻して本体を出し（前のメッセージを消す）、そのあと壊れたタグ（閉じ忘れ）にしても、画面を壊さず同じメッセージ
  await page.evaluate(([id, t]) => { GRAMMAR_NOTATION[id] = t; }, [qid, original]);
  await page.click('#grammar-notation-toggle');
  await openAndWait(page);
  await page.evaluate(id => { GRAMMAR_NOTATION[id] = '<S>broken'; }, qid);
  await page.click('#grammar-notation-toggle');
  await page.click('#grammar-notation-toggle');
  await page.waitForFunction(() => document.getElementById('grammar-notation-body').innerText.includes('まだ記号がありません'));
  assert.strictEqual(await page.locator('#grammar-notation-sent').count(), 0, '壊れた注釈の英文は出さない');
  assert.strictEqual(await page.locator('#grammar-exp-box').count(), 1, '解説の枠は残っている');
}));

test('notation_load_failure_can_retry', () => withPage({}, async page => {
  let failNext = true;
  await page.route(DATA_URL, route => {
    if (failNext) { failNext = false; return route.abort(); }
    return route.continue();
  });
  await startKin(page);
  await answerFirst(page);
  await page.click('#grammar-notation-toggle');
  await page.waitForFunction(() => document.getElementById('grammar-notation-body').innerText.includes('読み込めませんでした'));
  assert.strictEqual(await page.getAttribute('#grammar-notation-toggle', 'aria-expanded'), 'false');
  assert.strictEqual(await hasData(page), false);
  // もう一度押すと読めて、注釈が出る
  await openAndWait(page);
  assert.strictEqual(await hasData(page), true);
}));

test('notation_slow_load_does_not_leak_into_next_question', () => withPage({}, async page => {
  let release;
  const gate = new Promise(r => { release = r; });
  await page.route(DATA_URL, async route => { await gate; await route.continue(); });
  await startKin(page);
  await answerFirst(page);
  const firstQid = await currentQid(page);
  await page.click('#grammar-notation-toggle'); // 読み込みを待たせたまま
  await page.click('#next-btn');
  await answerFirst(page);
  const secondQid = await currentQid(page);
  assert.notStrictEqual(secondQid, firstQid);
  release();
  await page.waitForFunction(() => typeof GRAMMAR_NOTATION !== 'undefined');
  await page.waitForTimeout(100);
  // 新しい問題のボタンは閉じたまま、本体は空
  assert.strictEqual(await page.getAttribute('#grammar-notation-toggle', 'aria-expanded'), 'false');
  assert.strictEqual(await page.locator('#grammar-notation-sent').count(), 0);
}));

test('notation_labels_stay_on_the_line_of_their_element', () => withPage({}, async page => {
  // 折り返した行の先頭にある要素のラベルが、前の行の右端に出ない（目印が inline-block だと、全体の約 6% で起きた）
  await startKin(page);
  await answerFirst(page);
  await openAndWait(page);
  const r = await page.evaluate(() => {
    const host = document.createElement('div');
    host.className = 'grammar-notation';
    host.style.cssText = 'width:280px;position:absolute;left:0;top:0;font:16px Georgia;';
    document.body.appendChild(host);
    let total = 0, bad = 0;
    for (const id of Object.keys(GRAMMAR_NOTATION)) {
      const r = StudyCore.renderNotation(GRAMMAR_NOTATION[id], 3);
      host.innerHTML = `<div style="line-height:${StudyCore.notationLineHeight(3, r.h)}">${r.html}</div>`;
      host.querySelectorAll('.ntn-el').forEach(el => {
        total++;
        const first = [...el.getClientRects()].find(x => x.width > 2) || el.getClientRects()[0];
        const lab = el.querySelector('.ntn-lb').getBoundingClientRect();
        if (lab.top < first.top - 3 || lab.top > first.bottom + 3 || Math.abs(lab.left - first.left) > 6) bad++;
      });
    }
    host.remove();
    return { total, bad };
  });
  assert.ok(r.total > 5000, `要素の数 ${r.total}`);
  assert.strictEqual(r.bad, 0, `ラベルの目印が要素の先頭の行にない: ${r.bad} / ${r.total}`);
}));

test('explanation_layout_puts_the_text_first_and_the_tools_below', () => withPage({}, async page => {
  // 解説の文を上に置き、重要語彙・蛍光ペン・英文法記号・章ごとの解き方手順はその下に並べる
  await startKin(page);
  let checked = 0;
  for (let i = 0; i < 60 && !checked; i++) {
    await answerFirst(page);
    const order = await page.evaluate(() => {
      const sel = ['.grammar-exp-text', '.grammar-vocab-list', '#grammar-hl-toolbar', '#grammar-notation', '.grammar-phase-details'];
      const els = sel.map(s => document.querySelector('#grammar-exp-box ' + s));
      if (els.some(e => !e)) return null; // 5 つそろっている問題だけ見る
      return els.map((e, k) => [sel[k], els.filter(o => o !== e && (e.compareDocumentPosition(o) & Node.DOCUMENT_POSITION_PRECEDING)).length]);
    });
    if (order) {
      checked++;
      assert.deepStrictEqual(order.map(x => x[0]).sort((a, b) => order.find(o => o[0] === a)[1] - order.find(o => o[0] === b)[1]),
        ['.grammar-exp-text', '.grammar-vocab-list', '#grammar-hl-toolbar', '#grammar-notation', '.grammar-phase-details'], '上から: 解説の文・重要語彙・蛍光ペン・英文法記号・解き方手順');
      // ルールと章・テーマは、解説の文より上のまま
      const above = await page.evaluate(() => {
        const t = document.querySelector('#grammar-exp-box .grammar-exp-text');
        const th = document.querySelector('#grammar-exp-box .grammar-theme-revealed');
        return !!(th.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      assert.ok(above, '章・テーマは解説の文より上');
    } else await page.click('#next-btn');
  }
  assert.ok(checked >= 1, '5 つそろった問題が見つからなかった');
}));

run();
