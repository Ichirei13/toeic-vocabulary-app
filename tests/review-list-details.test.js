// 苦手リストとラベルの一覧で、単語の「覚え方」と文法の「解説」を行ごとに開けることの検証（アプリ全体を起動する）。
// 実行: NODE_PATH=$(npm root -g) node --test tests/review-list-details.test.js
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');

let browser, base;
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://local').pathname;
  const file = path.resolve(root, pathname === '/' ? 'index.html' : '.' + pathname);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.setHeader('Content-Type', { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' }[path.extname(file)] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(file).pipe(res);
});
before(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server.close(); });

async function open(t) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', e => errors.push(e));
  t.after(() => assert.deepEqual(errors.map(String), [], 'ページで例外が出た'));
  await page.goto(base + '/index.html#review');
  await page.waitForSelector('#review-page .review-block');
  return page;
}

// テスト用の単語・問題を用意する。今のデータは全単語に豆知識があるので、「豆知識がない単語」と「記号を含む見出し語」はページの中で作る
const pickData = page => page.evaluate(() => {
  const [tipWord, noTipWord] = RAW_WORDS.filter(w => WORD_TIPS[w.w]).map(w => w.w);
  delete WORD_TIPS[noTipWord]; // このページの中だけ
  const odd = { w: `it's <b>&"x"`, m: '記号のテスト', p: '名詞', e: '', d: '2026-01-01', s: 'daily', no: 0 };
  RAW_WORDS.push(odd);
  WORD_BY_HEADWORD.set(odd.w, odd);
  WORD_TIPS[odd.w] = 'tip "quoted" <i>not html</i> & more';
  return {
    tipWord, noTipWord, oddWord: odd.w,
    expId: RAW_GRAMMAR.find(g => g.exp && !g.dup).id,
    noExpId: (RAW_GRAMMAR.find(g => !g.exp) || {}).id || null,
  };
});

const seedWeakWords = (page, words) => page.evaluate(ws => {
  const now = Date.now();
  ws.forEach(w => { wordWeak()[w] = { streak: 0, added: now, due: now, u: now }; });
  state.weakListMode = state.mode || 'e2j';
  openWeakListFromHome('vocab');
}, words);
const seedWeakGrammar = (page, ids) => page.evaluate(list => {
  const now = Date.now();
  list.forEach(id => { state.grammarWeakData[id] = { streak: 0, added: now, due: now, u: now }; });
  openWeakListFromHome('grammar');
}, ids);
// 折りたたみを開く。中身は toggle イベントのあとに入るので、出るまで待つ
async function openDetail(r, bodySelector) {
  await r.locator('summary').click();
  await r.locator(bodySelector).first().waitFor();
}
const row = (page, text) => page.locator('#weak-list-content .weak-item', { hasText: text });

test('単語の苦手リスト: 豆知識がある単語にだけ「覚え方」が出て、開くまで中身を作らない', async t => {
  const page = await open(t);
  const d = await pickData(page);
  await seedWeakWords(page, [d.tipWord, d.noTipWord]);

  const tipRow = row(page, d.tipWord).first();
  assert.equal(await tipRow.locator('details[data-lazy-detail="tip"]').count(), 1);
  assert.match(await tipRow.locator('summary').textContent(), /覚え方/);
  assert.equal(await tipRow.locator('.lazy-detail-body').innerHTML(), '', '開くまで空');
  assert.equal(await row(page, d.noTipWord).first().locator('details').count(), 0, '豆知識がない単語には出さない');

  await openDetail(tipRow, '.tip-box');
  const tip = await page.evaluate(w => WORD_TIPS[w], d.tipWord);
  assert.equal((await tipRow.locator('.lazy-detail-body').innerText()).includes(tip), true);
  assert.equal(await tipRow.locator('.tip-box').count(), 1);

  // 閉じて開き直しても、中身は 1 つだけ
  await tipRow.locator('summary').click();
  await tipRow.locator('summary').click();
  assert.equal(await tipRow.locator('.tip-box').count(), 1);
  assert.equal(await page.locator('#weak-list-content #tip-box').count(), 0, 'id つきの豆知識（出題画面用）は使わない');
});

test('単語の苦手リスト: 並べ替えのあとも開ける。削除ボタンの動きは変わらない', async t => {
  const page = await open(t);
  const d = await pickData(page);
  await seedWeakWords(page, [d.tipWord, d.noTipWord]);
  await page.locator('#weak-list-content [data-weak-sort="order"]').click();
  await openDetail(row(page, d.tipWord).first(), '.tip-box');
  assert.equal(await row(page, d.tipWord).first().locator('.tip-box').count(), 1);

  await row(page, d.noTipWord).first().locator('[data-remove-weak]').click();
  assert.equal(await row(page, d.noTipWord).count(), 0, '削除できる');
  assert.equal(await row(page, d.tipWord).count(), 1);
});

test('単語の苦手リスト: 記号を含む見出し語でも開け、豆知識は文字として出る（HTML として解釈しない）', async t => {
  const page = await open(t);
  const d = await pickData(page);
  await seedWeakWords(page, [d.oddWord]);
  const r = row(page, 'it\'s');
  await openDetail(r.first(), '.tip-box');
  const body = r.first().locator('.tip-box');
  assert.equal(await body.count(), 1);
  assert.equal((await body.innerText()).includes('tip "quoted" <i>not html</i> & more'), true);
  assert.equal(await body.locator('i').count(), 0, '豆知識の中のタグは要素にならない');
  assert.equal(await r.first().locator('.weak-word b').count(), 0, '見出し語の中のタグも要素にならない');
});

test('文法の苦手リスト: 解説がある問題に「解説」が出て、開くと解説の文章が入る', async t => {
  const page = await open(t);
  const d = await pickData(page);
  await seedWeakGrammar(page, [d.expId, ...(d.noExpId ? [d.noExpId] : [])]);

  const items = page.locator('#weak-list-content .weak-item');
  const expRow = items.filter({ has: page.locator('details[data-lazy-detail="exp"][data-detail-key="' + d.expId + '"]') });
  assert.equal(await expRow.count(), 1);
  assert.match(await expRow.locator('summary').textContent(), /解説/);
  assert.equal(await expRow.locator('.lazy-detail-body').innerHTML(), '', '開くまで空');

  await openDetail(expRow, '.grammar-exp-text');
  const firstLine = await page.evaluate(id => GRAMMAR_BY_ID.get(id).exp.split('\n').find(l => l.trim()).trim().slice(0, 12), d.expId);
  assert.equal((await expRow.locator('.grammar-exp-text').innerText()).includes(firstLine), true);

  if (d.noExpId) {
    assert.equal(await page.locator(`#weak-list-content details[data-detail-key="${d.noExpId}"]`).count(), 0, '解説がない問題には出さない');
  }
});

test('文法の苦手リスト: 引いてある蛍光ペンも解説に出る（文章は変えない）', async t => {
  const page = await open(t);
  const d = await pickData(page);
  const text = await page.evaluate(id => GRAMMAR_BY_ID.get(id).exp, d.expId);
  await page.evaluate(id => {
    const ex = GRAMMAR_BY_ID.get(id);
    applyHighlightChange(StudyCore.addHighlight(state.grammarHighlights, {
      qid: id, s: 0, e: 4, c: 'y', expText: ex.exp, now: Date.now(), newId: newHighlightId,
    }));
  }, d.expId);
  await seedWeakGrammar(page, [d.expId]);
  await openDetail(page.locator('#weak-list-content .weak-item').first(), '.grammar-exp-text');
  const body = page.locator('#weak-list-content .grammar-exp-text').first();
  assert.equal(await body.locator('mark.grammar-hl').count(), 1, '引いた蛍光ペンが出る');
  assert.equal((await body.innerText()).replace(/\s+/g, '').startsWith(text.replace(/\s+/g, '').slice(0, 6)), true, '文章は元のまま');
});

test('ラベルの一覧: 単語にも「覚え方」が出る（文法の「解説」は今までどおり）', async t => {
  const page = await open(t);
  const d = await pickData(page);
  await page.evaluate(([w, noTip, id]) => {
    let s = state.labels;
    [`w:${w}`, `w:${noTip}`, `g:${id}`].forEach((k, i) => { s = StudyCore.setLabel(s, 'default', k, true, Date.now() + i); });
    applyLabelChange(s);
    toggleLabelList();
  }, [d.tipWord, d.noTipWord, d.expId]);
  await page.locator('[data-label-open="default"]').click();

  // 文法の「解説」（今まであった折りたたみ）
  await page.locator('[data-label-tab="grammar"]').click();
  assert.equal(await page.locator('#weak-list-content .label-item-exp').count(), 1);

  await page.locator('[data-label-tab="vocab"]').click();
  const tipRow = row(page, d.tipWord).first();
  assert.equal(await tipRow.locator('details[data-lazy-detail="tip"]').count(), 1);
  assert.equal(await row(page, d.noTipWord).first().locator('details').count(), 0);
  await openDetail(tipRow, '.tip-box');
  const tip = await page.evaluate(w => WORD_TIPS[w], d.tipWord);
  assert.equal((await tipRow.locator('.lazy-detail-body').innerText()).includes(tip), true);
});
