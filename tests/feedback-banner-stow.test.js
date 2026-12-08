// NODE_PATH=$(npm root -g) node tests/feedback-banner-stow.test.js
// 回答後のバナーの格納（つまみを下へ動かすかタップで、その回答の間だけ隠す。戻すつまみは出さない）と、
// 選択肢を1行に縮めたときにバナーも隠れて解説の領域が広がることを検証する。
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://local');
  const file = path.resolve(root, url.pathname === '/' ? 'index.html' : '.' + url.pathname);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end();
    return;
  }
  const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[path.extname(file)];
  res.writeHead(200, { 'Content-Type': type || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
let browser, base;
const errors = [];
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

async function open(fn, { mode = 'e2j', width = 375, height = 667, grammar = false, five = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
  await context.addInitScript(() => localStorage.setItem('toeic_app_theme', 'ink'));
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(base + '/index.html#practice');
  await page.evaluate(({ mode, grammar, five }) => {
    dismissNudge();
    if (grammar) {
      document.querySelector('.app-type-segments [data-app="grammar"]').click();
      const source = RAW_GRAMMAR.find(ex => ex.exp.length > 700);
      // 5択の確認用に、誤答を1つ足す（実際の問題の正解の位置は変えない）
      const ex = five ? { ...source, c: [...source.c, 'An additional distractor with a long label'] } : source;
      state.grammarPool = [ex, RAW_GRAMMAR.find(other => other.id !== ex.id)];
      state.currentGrammarIndex = 0;
      renderCurrentGrammar();
    } else {
      document.querySelector(`#sheet-mode-segments [data-mode="${mode}"]`).click();
    }
    dismissNudge();
  }, { mode, grammar, five });
  try { await fn(page, context); } finally { await context.close(); }
}

// 正解（ok が true）か誤答を選ぶ。タイプ入力は入力欄に書く
async function answer(page, mode, ok) {
  if (mode === 'grammar') {
    const index = await page.evaluate(ok => {
      const ex = state.grammarPool[state.currentGrammarIndex];
      return ok ? ex.a : (ex.a + 1) % ex.c.length;
    }, ok);
    return page.locator('#choices-container .choice-btn').nth(index).click();
  }
  if (mode === 'type') {
    const value = ok ? await page.evaluate(() => state.pool[state.currentIndex].w.split('/')[0].replace(/[~～]/g, '').trim()) : 'a_deliberately_incorrect_answer';
    await page.locator('#type-input').fill(value);
    return page.locator('#type-check-btn').click();
  }
  const index = await page.evaluate(ok => state.currentOptions.findIndex(opt => (opt.w === state.pool[state.currentIndex].w) === ok), ok);
  return page.locator('#choices-container .choice-btn').nth(index).click();
}

const grab = page => page.locator('#duo-banner-grab');
const shown = page => page.locator('#duo-banner').evaluate(el => getComputedStyle(el).display !== 'none');
const compact = page => page.locator('#choices-container').evaluate(el => el.classList.contains('compact'));
const choice = (page, i = 0) => page.locator('#choices-container .choice-btn').nth(i);

// つまみを下へ dy px 動かして離す（マウスでも、指と同じ pointer イベントになる）
async function dragDown(page, dy) {
  const box = await grab(page).boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + dy, { steps: 6 });
  await page.mouse.up();
}

const modes = [['e2j', {}], ['grammar', { grammar: true }]];
for (const [mode, opts] of modes) {
  test(`${mode}: 回答後はつまみが見え、下へ動かすとバナーが隠れる`, () => open(async page => {
    await answer(page, mode, true);
    assert.equal(await grab(page).isVisible(), true, 'つまみが見えない');
    assert.match(await grab(page).getAttribute('aria-label'), /隠す/);
    assert.equal(await shown(page), true);
    await dragDown(page, 48);
    assert.equal(await shown(page), false, '下へ動かしても隠れない');
  }, { mode, ...opts }));

  test(`${mode}: 少ししか動かさなければ隠れず、元の位置に戻る`, () => open(async page => {
    await answer(page, mode, true);
    await dragDown(page, 12);
    assert.equal(await shown(page), true, '少し動かしただけで隠れた');
    assert.equal(await page.locator('#duo-banner').evaluate(el => el.style.transform), '');
  }, { mode, ...opts }));

  test(`${mode}: つまみをタップすると隠れる`, () => open(async page => {
    await answer(page, mode, false);
    await grab(page).click();
    assert.equal(await shown(page), false);
  }, { mode, ...opts }));

  test(`${mode}: つまみにフォーカスして Enter を押しても隠れる`, () => open(async page => {
    await answer(page, mode, false);
    await grab(page).focus();
    await page.keyboard.press('Enter');
    assert.equal(await shown(page), false);
  }, { mode, ...opts }));

  test(`${mode}: 隠したあとは戻すつまみが無く、次の回答でまた出る`, () => open(async page => {
    await answer(page, mode, true);
    await dragDown(page, 48);
    assert.equal(await grab(page).isVisible(), false, '隠したあとにつまみが残っている');
    await page.locator('#next-btn').click();
    await answer(page, mode, false);
    assert.equal(await shown(page), true, '次の回答で出ない');
  }, { mode, ...opts }));

  test(`${mode}: 選択肢を縮めるとバナーも隠れ、戻すと出る`, () => open(async page => {
    await answer(page, mode, false);
    await choice(page).click();
    assert.equal(await compact(page), true);
    assert.equal(await shown(page), false, '縮めたのにバナーが残っている');
    await choice(page).click();
    assert.equal(await compact(page), false);
    assert.equal(await shown(page), true, '選択肢を戻してもバナーが出ない');
  }, { mode, ...opts }));

  test(`${mode}: 隠したあと、縮めて戻してもバナーは出ない`, () => open(async page => {
    await answer(page, mode, true);
    await dragDown(page, 48);
    await choice(page).click();
    await choice(page).click();
    assert.equal(await compact(page), false);
    assert.equal(await shown(page), false, '隠したのに、選択肢を戻すと出た');
  }, { mode, ...opts }));

  test(`${mode}: 縮めると解説の領域が広がる`, () => open(async page => {
    await answer(page, mode, false);
    const quizHeight = () => page.locator('#quiz-container').evaluate(el => el.getBoundingClientRect().height);
    const before = await quizHeight();
    await choice(page).click();
    const after = await quizHeight();
    assert(after - before >= 40, `解説の領域が広がらない: ${before} → ${after}`);
  }, { mode, ...opts }));

  test(`${mode}: 隠しても縮めても学習記録は変わらない`, () => open(async page => {
    await answer(page, mode, true);
    const snapshot = () => page.evaluate(() => JSON.stringify({ s: state.score, a: state.answeredCount, xp: duoXP, streak: duoStreak }));
    const before = await snapshot();
    await dragDown(page, 48);
    await choice(page).click();
    await choice(page).click();
    assert.equal(await snapshot(), before);
  }, { mode, ...opts }));

  test(`${mode}: 前の問題を見直すと、隠した結果はまた出る`, () => open(async page => {
    await answer(page, mode, true);
    await dragDown(page, 48);
    await page.locator('#next-btn').click();
    await page.locator('#back-btn').click();
    assert.notEqual(await page.evaluate(() => state.reviewIndex), null, '見直し中になっていない');
    assert.equal(await shown(page), true, '見直しで結果が出ない');
  }, { mode, ...opts }));
}

test('type: 回答後のつまみを下へ動かすと隠れる（入力モードは選択肢が無いので、縮める操作はない）', () => open(async page => {
  await answer(page, 'type', true);
  assert.equal(await shown(page), true);
  await dragDown(page, 48);
  assert.equal(await shown(page), false);
}, { mode: 'type' }));

test('grammar: 320×568 の5択で隠すと、次へが画面内に残る', () => open(async page => {
  await answer(page, 'grammar', false);
  await dragDown(page, 48);
  const r = await page.evaluate(() => {
    const next = document.getElementById('next-btn').getBoundingClientRect();
    return { top: next.top, bottom: next.bottom, height: innerHeight, scroll: document.getElementById('app').scrollTop };
  });
  assert(r.top >= 0 && r.bottom <= r.height + 1 && r.scroll === 0, `次へが画面外: ${JSON.stringify(r)}`);
}, { grammar: true, five: true, width: 320, height: 568 }));

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
  let failed = 0;
  try {
    for (const [name, fn] of tests) {
      try { await fn(); console.log(`PASS ${name}`); }
      catch (error) { failed++; console.log(`FAIL ${name}\n  ${error.message}`); }
    }
    if (errors.length) { failed++; console.log('FAIL page errors\n' + errors.join('\n')); }
    console.log(`${tests.length} tests, ${failed} failures`);
  } finally { await browser.close(); server.close(); }
  process.exitCode = failed ? 1 : 0;
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
