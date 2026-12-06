// 「今日の復習」の検証（アプリ全体を起動する）。計画のロジックは tests/unit/today-review.test.js。
// 実行: NODE_PATH=$(npm root -g) node --test tests/today-drill.test.js
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const TODAY_KEY = 'toeic_today_drill_v1';
const NEAR_KEY = 'toeic_near_drill_v1';
const SESSION_KEY = 'toeic_session';
const BOOK_SESSIONS_KEY = 'toeic_book_sessions_v1';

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

async function open(t, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', e => errors.push(e));
  t.after(() => assert.deepEqual(errors.map(String), [], 'ページで例外が出た'));
  if (opts.init) await page.addInitScript(opts.init.fn, opts.init.arg);
  await page.goto(base + '/index.html' + (opts.hash || '#review'));
  await page.waitForSelector('.today-review-card');
  return { page, context };
}
const stored = (page, key) => page.evaluate(k => localStorage.getItem(k), key);
const normalSessions = page => page.evaluate(([a, b]) => [localStorage.getItem(a), localStorage.getItem(b)], [SESSION_KEY, BOOK_SESSIONS_KEY]);
const startButton = page => page.locator('[data-today-action="start"]');
const planBlocks = page => page.evaluate(() => state.todayDrill.blocks.map(b => ({ kind: b.kind, n: b.keys.length })));

// 「わからない」で 1 問進める。最後の問題の「次へ」で完了画面になる
async function solveOne(page) {
  await page.locator('#dont-know-btn').click();
  await page.locator('#next-btn').click();
}
async function solveBlock(page, n) {
  for (let i = 0; i < n; i++) await solveOne(page);
}

test('復習画面の先頭にカードがあり、目標が 0 なら 30 問で組む（単語 → 文法）', async t => {
  const { page } = await open(t);
  await page.evaluate(() => { setDailyGoal(0); renderReviewPage(); });
  const btn = startButton(page);
  assert.match(await btn.innerText(), /今日の復習を始める（30 問）/);
  const first = await page.evaluate(() => document.querySelector('.review-page-inner').children[2].className);
  assert.match(first, /today-review-card/, '見出しと説明の次、苦手のブロックより前');
  const built = await page.evaluate(() => buildTodayPlanNow());
  assert.equal(built.total, 30);
  assert.deepEqual(built.blocks.map(b => b.kind), ['vocab', 'grammar']);
});

test('目標の残りがあれば、その数だけ出す（目標 10・今日 4 問済み → 6 問）', async t => {
  const { page } = await open(t);
  const n = await page.evaluate(() => {
    setDailyGoal(10);
    const day = localDateStr();
    dailyActivity.days[day] = { a: 4, c: 0, fast: 0, sec: 0, g: 10 };
    return StudyCore.countKeys(buildTodayPlanNow());
  });
  assert.equal(n, 6);
});

test('要復習の苦手は、期限の古い順に先頭へ入る', async t => {
  const { page } = await open(t);
  const r = await page.evaluate(() => {
    setDailyGoal(0);
    const ids = RAW_GRAMMAR.filter(g => !g.dup).slice(200, 203).map(g => g.id);
    state.grammarWeakData[ids[0]] = { streak: 0, added: 1, due: 3000, u: 1 };
    state.grammarWeakData[ids[1]] = { streak: 0, added: 1, due: 1000, u: 1 };
    state.grammarWeakData[ids[2]] = { streak: 0, added: 1, due: Date.now() + 86400000, u: 1 }; // まだ期限が来ていない
    const plan = buildTodayPlanNow();
    const g = plan.blocks.find(b => b.kind === 'grammar').keys;
    return { ids, head: g.slice(0, 2), hasNotDue: g.includes(ids[2]) };
  });
  assert.deepEqual(r.head, [r.ids[1], r.ids[0]]);
  assert.equal(r.hasNotDue, false, '期限前の苦手は復習に入れない（間隔復習では記録が進まないため）');
});

test('単語 → 文法の順に解き、解いている間も解いたあとも通常の続きに触れない', async t => {
  const { page } = await open(t);
  await startButton(page).click();
  await page.waitForSelector('#today-drill-banner:not([hidden])');
  const blocks = await planBlocks(page);
  assert.deepEqual(blocks.map(b => b.kind), ['vocab', 'grammar']);
  const sessionsAtStart = await normalSessions(page);
  assert.match(await page.locator('#today-drill-banner').innerText(), new RegExp(`今日の復習・単語 ${blocks[0].n} 問（1/2）`));
  assert.equal(await page.evaluate(() => state.app), 'vocab');

  await solveBlock(page, blocks[0].n);
  assert.match(await page.locator('.completion-card').innerText(), new RegExp(`次へ：文法 ${blocks[1].n} 問`));
  assert.deepEqual(await normalSessions(page), sessionsAtStart, '単語のブロックの間、通常の続きは変わらない');

  await page.locator('[data-today-action="next"]').click();
  await page.waitForFunction(() => state.app === 'grammar' && todayDrillActive());
  assert.match(await page.locator('#today-drill-banner').innerText(), new RegExp(`今日の復習・文法 ${blocks[1].n} 問（2/2）`));
  assert.equal(await page.evaluate(() => state.grammarPool.length), blocks[1].n);

  await solveBlock(page, blocks[1].n);
  assert.match(await page.locator('.completion-card').innerText(), /今日の復習 完了/);
  assert.deepEqual(await normalSessions(page), sessionsAtStart, '文法のブロックの間も、通常の続きは変わらない');

  await page.locator('[data-today-action="finish"]').click();
  await page.waitForFunction(() => currentAppPage === 'review');
  assert.equal(await page.evaluate(() => state.todayDrill), null);
  assert.equal(await stored(page, TODAY_KEY), null, '終わったら保存した計画も消える');
});

test('途中でやめても、復習画面の「続きから」で同じ位置から再開できる。ページを開き直しても同じ', async t => {
  const { page } = await open(t);
  await startButton(page).click();
  await page.waitForSelector('#today-drill-banner:not([hidden])');
  const blocks = await planBlocks(page);
  assert.ok(blocks[0].n >= 3, '単語のブロックが 3 問以上ある');
  await solveBlock(page, 2);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('toeic_today_drill_v1')).index), 2);

  await page.evaluate(() => switchAppPage('review'));
  const resume = page.locator('[data-today-action="resume"]');
  assert.match(await resume.innerText(), new RegExp(`続きから（残り ${blocks[0].n - 2 + blocks[1].n} 問）`));
  await resume.click();
  await page.waitForFunction(() => currentAppPage === 'practice' && todayDrillActive());
  assert.equal(await page.evaluate(() => state.currentIndex), 2);

  // ページを開き直す（同じ端末の保存から戻る）
  await page.reload();
  await page.waitForFunction(() => !!state && todayDrillActive());
  assert.equal(await page.evaluate(() => state.currentIndex), 2);
  assert.deepEqual((await planBlocks(page)).map(b => b.n), blocks.map(b => b.n));
});

test('別のアプリのタブへ移ると通常の出題で、戻ると続きから。単語の通常の続きは書き換わらない', async t => {
  const { page } = await open(t);
  await startButton(page).click();
  await page.waitForSelector('#today-drill-banner:not([hidden])');
  await solveBlock(page, 1);
  const vocabSlot = () => page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('toeic_session') || '{}').vocab || null));
  const vocabBefore = await vocabSlot();
  await page.evaluate(() => setApp('grammar'));
  assert.equal(await page.evaluate(() => todayDrillActive()), false, '文法の通常の出題に切り替わる');
  assert.equal(await page.locator('#today-drill-banner').isHidden(), true);
  await page.evaluate(() => setApp('vocab'));
  assert.equal(await page.evaluate(() => todayDrillActive()), true);
  assert.equal(await page.evaluate(() => state.currentIndex), 1, '単語のブロックの続きから');
  assert.equal(await vocabSlot(), vocabBefore, '単語の通常の続きは、今日の復習の出題で書き換わらない');
});

test('絞り込みで出題し直したら、そのブロックの今日の復習は終わる', async t => {
  const { page } = await open(t);
  await startButton(page).click();
  await page.waitForSelector('#today-drill-banner:not([hidden])');
  await page.evaluate(() => applyFilters());
  assert.equal(await page.evaluate(() => state.todayDrill), null);
  assert.equal(await stored(page, TODAY_KEY), null);
  assert.equal(await page.locator('#today-drill-banner').isHidden(), true);
});

test('バナーの「解除」で通常の出題に戻る（通常の続きがそのまま使われる）', async t => {
  const { page } = await open(t);
  await startButton(page).click();
  await page.waitForSelector('#today-drill-banner:not([hidden])');
  const sessionsAtStart = await normalSessions(page);
  const before = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('toeic_session')).vocab; return s ? s.pool.length : null; });
  await page.locator('#today-drill-banner .near-drill-exit').click();
  await page.waitForFunction(() => state.todayDrill === null);
  assert.equal(await stored(page, TODAY_KEY), null);
  assert.equal(await page.locator('#today-drill-banner').isHidden(), true);
  if (before !== null) {
    assert.equal(await page.evaluate(() => state.pool.length), before, '通常の続きの並びに戻る');
    assert.deepEqual(await normalSessions(page), sessionsAtStart);
  }
});

test('近い問題を始めると、今日の復習は終わる', async t => {
  const { page } = await open(t);
  await startButton(page).click();
  await page.waitForSelector('#today-drill-banner:not([hidden])');
  const ok = await page.evaluate(() => startGrammarCustomDrill(RAW_GRAMMAR.slice(0, 3).map(g => g.id), 'テスト', 'near'));
  assert.equal(ok, true);
  assert.equal(await page.evaluate(() => state.todayDrill), null);
  assert.equal(await stored(page, TODAY_KEY), null);
  assert.ok(await stored(page, NEAR_KEY), '近い問題の続きが保存される');
});

// 保存した計画を入れた状態で、復習画面を開く。value 中の TODAY は今日の日付に置き換える
async function openWithStored(t, value) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', e => errors.push(e));
  t.after(() => assert.deepEqual(errors.map(String), [], 'ページで例外が出た'));
  await page.addInitScript(([k, v]) => {
    if (sessionStorage.getItem('__seeded')) return; // 開き直しでは入れ直さない
    sessionStorage.setItem('__seeded', '1');
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    localStorage.setItem(k, v.replace('TODAY', today));
  }, [TODAY_KEY, value]);
  await page.goto(base + '/index.html#review');
  await page.waitForSelector('.today-review-card');
  return page;
}

test('前の日の計画・壊れた保存・知らない問題や不正な位置の計画は捨てて、通常の出題で開く', async t => {
  const plan = over => JSON.stringify({ date: 'TODAY', blocks: [{ kind: 'vocab', mode: 'e2j', keys: [1, 2] }], block: 0, index: 0, score: 0, answered: 0, ...over });
  const cases = {
    '前の日の計画': plan({ date: '2020-01-01' }),
    '壊れた JSON': '{壊れている',
    '配列ではない': '[1,2,3]',
    '知らない文法の問題': plan({ blocks: [{ kind: 'grammar', keys: [999999999] }] }),
    '知らない単語': plan({ blocks: [{ kind: 'vocab', mode: 'e2j', keys: [99999999] }] }),
    'ブロックの番号が範囲外': plan({ block: 3 }),
    '位置が負': plan({ index: -1 }),
    '全部解き終えている': plan({ index: 2 }),
  };
  for (const [name, value] of Object.entries(cases)) {
    await t.test(name, async st => {
      const page = await openWithStored(st, value);
      assert.equal(await page.locator('[data-today-action="resume"]').count(), 0, '「続きから」を出さない');
      assert.match(await startButton(page).innerText(), /今日の復習を始める/);
      await page.evaluate(() => setApp(state.app)); // 起動と同じ、保存した続きの読み込み
      assert.equal(await page.evaluate(() => state.todayDrill), null);
      assert.equal(await stored(page, TODAY_KEY), null, '読み込んだときに消える');
      assert.equal(await page.evaluate(() => (state.app === 'grammar' ? state.grammarPool : state.pool).length > 0), true, '通常の出題が動く');
    });
  }
});

test('今日の正しい計画は、開き直したときに「続きから」と出る（読み込みで消えない）', async t => {
  const page = await openWithStored(t, JSON.stringify({ date: 'TODAY', blocks: [{ kind: 'vocab', mode: 'e2j', keys: [1, 2, 3] }, { kind: 'grammar', keys: [1, 2] }], block: 0, index: 1, score: 0, answered: 1 }));
  assert.match(await page.locator('[data-today-action="resume"]').innerText(), /続きから（残り 4 問）/);
});

test('この端末だけの保存: バックアップ・同期・別タブへの反映の対象に入らない', async t => {
  const { page } = await open(t);
  await startButton(page).click();
  await page.waitForSelector('#today-drill-banner:not([hidden])');
  await solveBlock(page, 1);
  assert.ok(await stored(page, TODAY_KEY));
  const r = await page.evaluate(key => ({
    record: RECORD_STORAGE_KEYS.includes(key),
    extra: EXTRA_STORAGE_KEYS.includes(key),
    cross: CROSS_TAB_KEYS.includes(key),
    inBackup: JSON.stringify(buildBackup()).includes(key),
    failed: typeof failedSaveKeys !== 'undefined' && failedSaveKeys.has && failedSaveKeys.has(key),
  }), TODAY_KEY);
  assert.deepEqual(r, { record: false, extra: false, cross: false, inBackup: false, failed: false });
});

test('出題できる問題がなければ、カードのボタンは押せない', async t => {
  const { page } = await open(t);
  await page.evaluate(() => {
    // 候補をすべて「出題済み」にする（苦手は空）
    RAW_GRAMMAR.forEach(g => state.grammarSeen.add(g.id));
    ['e2j', 'j2e', 'card', 'type'].forEach(m => { if (state.seenByMode[m]) RAW_WORDS.forEach(w => state.seenByMode[m].add(w.w)); });
    state.grammarWeakData = {};
    Object.keys(state.weakByMode).forEach(m => { state.weakByMode[m] = {}; });
    renderReviewPage();
  });
  const btn = page.locator('.today-review-card .home-weak-btn.solve');
  assert.equal(await btn.isDisabled(), true);
  assert.match(await page.locator('.today-review-card').innerText(), /今日出せる問題がありません/);
});
