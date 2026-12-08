// NODE_PATH=$(npm root -g) node tests/vocab-choices-compact.test.js
// 単語ドリルの回答後に、選択肢をタップで記号だけの1行に縮める機能（文法ドリルと同じ）を検証する。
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

async function open(fn, { mode = 'e2j', width = 375, height = 667 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
  await context.addInitScript(() => localStorage.setItem('toeic_app_theme', 'ink'));
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(base + '/index.html#practice');
  await page.evaluate(mode => {
    dismissNudge();
    document.querySelector(`#sheet-mode-segments [data-mode="${mode}"]`).click();
    dismissNudge();
  }, mode);
  try { await fn(page, context); } finally { await context.close(); }
}

const choices = page => page.locator('#choices-container');
const isCompact = page => choices(page).evaluate(el => el.classList.contains('compact'));
// 正解の選択肢（correct）か、誤りの選択肢を押す
async function pick(page, ok) {
  const index = await page.evaluate(ok => state.currentOptions.findIndex(opt => (opt.w === state.pool[state.currentIndex].w) === ok), ok);
  await page.locator('#choices-container .choice-btn').nth(index).click();
}
const visibleTexts = page => page.locator('#choices-container .choice-btn').evaluateAll(btns =>
  btns.map(b => ({
    tag: getComputedStyle(b.querySelector('.choice-tag')).display,
    text: getComputedStyle(b.querySelector('.choice-text')).display,
    label: b.querySelector('.choice-tag').textContent,
  })));

for (const mode of ['e2j', 'j2e']) {
  test(`${mode}: 回答前は縮まず、記号は見えない`, async () => {
    await open(async page => {
      assert.equal(await isCompact(page), false);
      const info = await visibleTexts(page);
      assert.equal(info.length, 4);
      assert(info.every(i => i.tag === 'none' && i.text !== 'none'), '回答前は記号を隠して本文を見せる');
      assert.deepEqual(info.map(i => i.label), ['A', 'B', 'C', 'D']);
      // 回答前にタップしても縮まない（回答の操作が優先）
      await pick(page, true);
      assert.equal(await isCompact(page), false, '回答しただけでは縮まない');
    }, { mode });
  });

  test(`${mode}: 回答後にタップすると記号だけの1行に縮み、再タップで戻る`, async () => {
    await open(async page => {
      await pick(page, false);
      await choices(page).locator('.choice-btn').first().click();
      assert.equal(await isCompact(page), true);
      const info = await visibleTexts(page);
      assert(info.every(i => i.tag !== 'none' && i.text === 'none'), '縮むと記号だけが見える');
      const boxes = await choices(page).locator('.choice-btn').evaluateAll(bs => bs.map(b => b.getBoundingClientRect().top));
      assert(boxes.every(t => Math.abs(t - boxes[0]) < 1), '1行に並ぶ');
      assert(await choices(page).locator('.choice-btn.correct').count() === 1, '正解の印は残る');
      await choices(page).locator('.choice-btn').nth(1).click();
      assert.equal(await isCompact(page), false);
    }, { mode });
  });

  test(`${mode}: 「わからない」の後も縮められる`, async () => {
    await open(async page => {
      await page.locator('#dont-know-btn').click();
      await choices(page).locator('.choice-btn').first().click();
      assert.equal(await isCompact(page), true);
    }, { mode });
  });

  test(`${mode}: 次の問題に進むと元に戻る`, async () => {
    await open(async page => {
      await pick(page, true);
      await choices(page).locator('.choice-btn').first().click();
      assert.equal(await isCompact(page), true);
      await page.locator('#next-btn').click();
      assert.equal(await isCompact(page), false);
      assert.equal(await page.locator('#choices-container .choice-btn').count(), 4);
    }, { mode });
  });

  test(`${mode}: 前の問題の見直しでも縮められる`, async () => {
    await open(async page => {
      await pick(page, true);
      await page.locator('#next-btn').click();
      await page.locator('#back-btn').click();
      assert.notEqual(await page.evaluate(() => state.reviewIndex), null, '見直し中');
      await choices(page).locator('.choice-btn').first().click();
      assert.equal(await isCompact(page), true);
      await choices(page).locator('.choice-btn').first().click();
      assert.equal(await isCompact(page), false);
    }, { mode });
  });

  test(`${mode}: 縮めても学習記録は変わらない`, async () => {
    await open(async page => {
      await pick(page, true);
      const before = await page.evaluate(() => JSON.stringify({ s: state.score, a: state.answeredCount, w: state.wordLog }));
      await choices(page).locator('.choice-btn').first().click();
      await choices(page).locator('.choice-btn').first().click();
      const after = await page.evaluate(() => JSON.stringify({ s: state.score, a: state.answeredCount, w: state.wordLog }));
      assert.equal(after, before);
    }, { mode });
  });
}

test('タイプ入力モードでは選択肢が無く、回答後もエラーにならない', async () => {
  await open(async page => {
    await page.locator('#type-input').fill('a_deliberately_incorrect_answer');
    await page.locator('#type-check-btn').click();
    assert.equal(await isCompact(page), false);
    assert.equal(await page.locator('#choices-container .choice-btn').count(), 0);
  }, { mode: 'type' });
});

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log('PASS', name); } catch (e) { failed++; console.log('FAIL', name, '\n  ', e.message); }
  }
  if (errors.length) { failed++; console.log('FAIL ページエラー', errors); }
  await browser.close();
  server.close();
  process.exit(failed ? 1 : 0);
})();
