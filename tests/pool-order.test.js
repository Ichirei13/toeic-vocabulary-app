// 出題順（シャッフル／教材順）の切り替えの検証。単語・文法の両方。
// 実行: NODE_PATH=$(npm root -g) node tests/pool-order.test.js
// リポジトリ直下を自前の静的サーバで配信し、Playwright(Chromium)で index.html を操作する。
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
// 文法の総問題数。データが増えても追従するよう data/grammar.js から数える。再掲（dup 付き）は出題しないので数えない
const RAW = new Function(fs.readFileSync(path.join(ROOT, 'data', 'grammar.js'), 'utf8') + '; return RAW_GRAMMAR;')();
const GRAMMAR_TOTAL = RAW.filter(g => !g.dup).length;
const REPEATS = RAW.filter(g => g.dup);
// 出題の続きの署名（js/settings.js）は、再掲も含めた RAW_GRAMMAR.length のまま（前の版で保存した続きを捨てないため）
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/json', '.png': 'image/png' };

function startServer() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(ROOT, rel === '/' ? 'index.html' : rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, () => resolve(server)));
}

let browser;
let baseUrl;
const consoleErrors = [];

// storage の中身を localStorage に入れてから index.html を開く。再読み込みでは入れ直さない
async function withPage(storage, fn) {
  const context = await browser.newContext({ viewport: { width: 420, height: 800 } });
  await context.addInitScript(items => {
    try {
      if (sessionStorage.getItem('__test_init')) return;
      sessionStorage.setItem('__test_init', '1');
      Object.entries(items).forEach(([k, v]) => localStorage.setItem(k, v));
    } catch (e) { /* 使えなければ何もしない */ }
  }, storage);
  const page = await context.newPage();
  page.on('pageerror', e => consoleErrors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  await page.goto(baseUrl + '/index.html');
  try {
    await fn(page);
  } finally {
    await context.close();
  }
}

// 「300問以上」のナッジが開いていたら閉じる
async function dismissNudge(page) {
  await page.evaluate(() => {
    const m = document.getElementById('filter-nudge-modal');
    if (m && m.classList.contains('open')) dismissNudge();
  });
}

async function openGrammar(page) {
  await dismissNudge(page);
  await page.click('.app-type-segments .segment[data-app="grammar"]');
  await dismissNudge(page);
}

// 絞り込みシートを開いて、出題順のボタンを押す
async function chooseOrder(page, order) {
  await page.evaluate(() => openFilterSheet());
  await page.click(`#order-segments .segment[data-order="${order}"]`);
  await dismissNudge(page);
}

const grammarIds = page => page.evaluate(() => state.grammarPool.map(g => g.id));
const wordIndexes = page => page.evaluate(() => state.pool.map(w => WORD_INDEX.get(w)));
const settings = page => page.evaluate(() => JSON.parse(localStorage.getItem('toeic_settings') || '{}'));
const activeOrder = page => page.evaluate(() => document.querySelector('#order-segments .segment.active')?.dataset.order);
const isAscending = arr => arr.every((v, i) => i === 0 || arr[i - 1] < v);
// 実装関数を呼ぶのではなく、本の境界・章の単調増加・ポラリス2の番号順・他本のID順を独立に検証する
const checkBookOrderInvariants = page => page.evaluate(() => {
  const pool = state.grammarPool;
  const bookOrder = ['kin', 'sekai', 'polaris2', 'polaris3', 'toplevel', 'tokkou'];
  let prevRank = -1;
  let prevCh = -1;
  let prevItem = -1;
  for (const g of pool) {
    const b = g.b || 'sekai';
    const rank = bookOrder.indexOf(b);
    if (rank < 0) return `未知の本: ${b}`;
    const itemNum = Number.isInteger(g.seq) ? g.seq : (b === 'polaris2' ? g.rule.number : g.id);
    if (rank < prevRank) return `本の順が逆転: ${b} (id=${g.id})`;
    if (rank === prevRank) {
      if (g.ch < prevCh) return `章が逆転: ${b} id=${g.id} ch=${g.ch} < ${prevCh}`;
      if (g.ch === prevCh && itemNum <= prevItem) return `問題番号が逆転: ${b} id=${g.id} num=${itemNum} <= ${prevItem}`;
    }
    prevRank = rank;
    prevCh = g.ch;
    prevItem = itemNum;
  }
  const idx2010 = pool.findIndex(g => g.id === 2010);
  const idx2335 = pool.findIndex(g => g.id === 2335);
  const idx2011 = pool.findIndex(g => g.id === 2011);
  if (idx2010 !== -1 && idx2335 !== -1 && idx2011 !== -1) {
    if (!(idx2010 < idx2335 && idx2335 < idx2011)) {
      return `ポラリス2 Q11(2335) が Q10(2010)〜Q12(2011) の間にない: ${idx2010}, ${idx2335}, ${idx2011}`;
    }
  }
  const idx3004 = pool.findIndex(g => g.id === 3004);
  const idx3349 = pool.findIndex(g => g.id === 3349);
  const idx3005 = pool.findIndex(g => g.id === 3005);
  if (idx3004 !== -1 && idx3349 !== -1 && idx3005 !== -1) {
    if (!(idx3004 < idx3349 && idx3349 < idx3005)) {
      return `トップレベル 第1講 2-(2)(3349) が 2-(1)(3004)〜2-(3)(3005) の間にない: ${idx3004}, ${idx3349}, ${idx3005}`;
    }
  }
  return null;
});

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test('grammar_default_is_shuffle_and_settings_unchanged', () => withPage({}, async page => {
  await openGrammar(page);
  const ids = await grammarIds(page);
  assert.strictEqual(ids.length, GRAMMAR_TOTAL);
  assert.ok(!isAscending(ids), '初期値はシャッフル');
  assert.strictEqual(await activeOrder(page), 'shuffle');
  const s = await settings(page);
  // シャッフルのままなら、保存する設定に項目を足さない（前の版と同じ中身）
  assert.ok(!('grammarOrder' in s) && !('vocabOrder' in s), JSON.stringify(Object.keys(s)));
}));

test('grammar_book_order_sorts_by_book_and_persists', () => withPage({}, async page => {
  await openGrammar(page);
  await chooseOrder(page, 'book');
  const ids = await grammarIds(page);
  assert.strictEqual(ids.length, GRAMMAR_TOTAL);
  assert.strictEqual(await checkBookOrderInvariants(page), null);
  assert.deepStrictEqual(ids.slice(0, 2), [1001, 1002]); // 金の文法 → 世界一 → ポラリス2 → トップレベル
  assert.strictEqual((await settings(page)).grammarOrder, 'book');
  assert.strictEqual(await page.evaluate(() => state.currentGrammarIndex), 0);
  // 開き直しても教材順で、同じ続きから
  await page.reload();
  await dismissNudge(page);
  assert.strictEqual(await page.evaluate(() => state.app), 'grammar');
  assert.strictEqual(await checkBookOrderInvariants(page), null);
  assert.strictEqual(await activeOrder(page), 'book');
}));

test('grammar_book_order_respects_filters', () => withPage({}, async page => {
  await openGrammar(page);
  await chooseOrder(page, 'book');
  await page.click('#grammar-book-segments [data-gbook="kin"]');
  await dismissNudge(page);
  const ids = await grammarIds(page);
  assert.strictEqual(ids.length, 160);
  assert.strictEqual(ids[0], 1001);
  assert.ok(isAscending(ids));
  // 本は複数選べる。外してから次の本を選ぶ（足すと 2 冊になる）
  await page.click('#grammar-book-segments [data-gbook="kin"]');
  await page.click('#grammar-book-segments [data-gbook="polaris2"]');
  await dismissNudge(page);
  assert.strictEqual(await checkBookOrderInvariants(page), null);
  // 2 冊（金の文法 → ポラリス2）でも、本の順 → 章 → 本の問題番号の順に並ぶ
  await page.click('#grammar-book-segments [data-gbook="kin"]');
  await dismissNudge(page);
  assert.strictEqual(await checkBookOrderInvariants(page), null);
  assert.strictEqual((await grammarIds(page)).length, 160 + 411);
  // 新しい 2 冊は、ID 順ではなく seq（本の通し番号）で並び、ほかの本が混ざらない
  for (const [book, n, firstId, lastId] of [['polaris3', 292, 4001, 4999], ['tokkou', 493, 5001, 5999 + 1000]]) {
    await page.click('#gbook-clear');
    await page.click(`#grammar-book-segments [data-gbook="${book}"]`);
    await dismissNudge(page);
    assert.strictEqual(await checkBookOrderInvariants(page), null);
    const bookIds = await grammarIds(page);
    assert.strictEqual(bookIds.length, n);
    assert.strictEqual(bookIds[0], firstId);
    assert.ok(bookIds.every(id => id >= firstId && id <= lastId)); // 特別講座の ID はテーマごとに 20 枠で 6640 まで
  }
}));

test('grammar_back_to_shuffle_removes_setting', () => withPage({}, async page => {
  await openGrammar(page);
  await chooseOrder(page, 'book');
  await chooseOrder(page, 'shuffle');
  assert.ok(!isAscending(await grammarIds(page)));
  assert.ok(!('grammarOrder' in await settings(page)));
}));

test('vocab_book_order_and_independent_from_grammar', () => withPage({}, async page => {
  await dismissNudge(page);
  // 単語は初期値が「苦手+未」。全部出るように「すべて」にする
  await page.evaluate(() => openFilterSheet());
  await page.click('#weak-segments .segment[data-weak="all"]');
  await dismissNudge(page);
  assert.ok(!isAscending(await wordIndexes(page)));
  await chooseOrder(page, 'book');
  const idx = await wordIndexes(page);
  assert.ok(idx.length > 2000);
  assert.ok(isAscending(idx), '日々の単語（追加日の順）→ TEPPAN（番号の順）');
  const s = await settings(page);
  assert.strictEqual(s.vocabOrder, 'book');
  assert.ok(!('grammarOrder' in s), '単語と文法の並び順は別々');
  // TEPPAN だけでも番号の順
  await page.click('#source-segments .segment[data-source="teppan"]');
  await dismissNudge(page);
  const nos = await page.evaluate(() => state.pool.map(w => w.no));
  assert.ok(isAscending(nos));
  assert.strictEqual(nos[0], 1);
  // 文法に切り替えるとシャッフルの表示（シートの中の切り替えボタンを使う）
  await page.click('#sheet-app-type-segments .segment[data-app="grammar"]');
  await dismissNudge(page);
  assert.strictEqual(await activeOrder(page), 'shuffle');
  assert.ok(!isAscending(await grammarIds(page)));
}));

test('shuffle_session_saved_by_previous_version_is_restored', () => withPage({
  // 前の版で保存した続き（並び順の項目なし）
  toeic_settings: JSON.stringify({ app: 'grammar', grammarBook: 'all', grammarChapter: [], grammarWeakFilter: 'all', grammarRule: null }),
  toeic_session: JSON.stringify({ grammar: { sig: JSON.stringify([RAW.length, 'all', [], null, 'all']), pool: [3, 1, 2], index: 1, score: 1, answered: 1 } }),
}, async page => {
  await dismissNudge(page);
  assert.deepStrictEqual(await grammarIds(page), [3, 1, 2]);
  assert.strictEqual(await page.evaluate(() => state.currentGrammarIndex), 1);
}));

test('switching_order_drops_saved_session', () => withPage({
  toeic_settings: JSON.stringify({ app: 'grammar', grammarBook: 'all', grammarChapter: [], grammarWeakFilter: 'all', grammarRule: null, grammarOrder: 'book' }),
  // シャッフルで保存した続きは、教材順のときは使わない
  toeic_session: JSON.stringify({ grammar: { sig: JSON.stringify([RAW.length, 'all', [], null, 'all']), pool: [3, 1, 2], index: 1, score: 1, answered: 1 } }),
}, async page => {
  await dismissNudge(page);
  const ids = await grammarIds(page);
  assert.strictEqual(ids.length, GRAMMAR_TOTAL);
  assert.strictEqual(await checkBookOrderInvariants(page), null);
}));

test('invalid_saved_order_falls_back_to_shuffle', () => withPage({
  toeic_settings: JSON.stringify({ app: 'grammar', grammarOrder: 'weird', vocabOrder: 42 }),
}, async page => {
  await dismissNudge(page);
  assert.deepStrictEqual(await page.evaluate(() => [state.grammarOrder, state.vocabOrder]), ['shuffle', 'shuffle']);
  assert.ok(!isAscending(await grammarIds(page)));
}));

test('label_list_order_sorts_by_book_and_item_number', () => withPage({}, async page => {
  await openGrammar(page);
  const lblId = await page.evaluate(() => {
    const lbl = StudyCore.activeLabels(state.labels)[0];
    [2011, 2335, 2010, 1, 1001, 3001].forEach((id, idx) => {
      state.labels = StudyCore.setLabel(state.labels, lbl.id, `g:${id}`, true, 1000 + idx);
    });
    toggleLabelList();
    return lbl.id;
  });
  await page.click(`[data-label-open="${lblId}"]`);
  await page.click('[data-label-sort="order"]');
  const keys = await page.evaluate(() =>
    [...document.querySelectorAll('#weak-list-content [data-label-remove]')].map(el => el.dataset.labelRemove)
  );
  assert.deepStrictEqual(keys, ['g:1001', 'g:1', 'g:2010', 'g:2335', 'g:2011', 'g:3001']);
}));

test('grammar_book_segment_counts_reflect_raw_grammar', () => withPage({}, async page => {
  await openGrammar(page);
  const check = await page.evaluate(() => {
    const read = () => {
      const counts = {};
      document.querySelectorAll('#grammar-book-segments [data-gbook]').forEach(el => {
        counts[el.dataset.gbook] = el.textContent.trim();
      });
      return counts;
    };
    const initial = read();
    // 初期HTMLの直書きではなく動的に更新されていることも確かめるため、要素を書き換えてから再初期化する
    document.querySelectorAll('#grammar-book-segments [data-gbook] .gbook-count').forEach(s => { s.textContent = '(0)'; });
    RAW_GRAMMAR.push({ id: 99999, b: 'toplevel', ch: 1, ch_title: 't', th_title: 't', q: 'dummy question', c: ['a', 'b'], a: 0, exp: 'e', v: [] });
    initGrammarFilters();
    const afterPush = read();
    RAW_GRAMMAR.pop();
    initGrammarFilters();
    const unique = RAW_GRAMMAR.filter(g => !g.dup);
    return {
      initial,
      afterPush,
      total: unique.length,
      polaris2: unique.filter(g => bookOf(g) === 'polaris2').length,
      toplevel: unique.filter(g => bookOf(g) === 'toplevel').length,
    };
  });
  assert.ok(!('all' in check.initial), '「すべて」のボタンは置かない');
  assert.strictEqual(Object.keys(check.initial).length, 6);
  assert.ok(check.initial.polaris2.includes(`(${check.polaris2})`), check.initial.polaris2);
  assert.ok(check.initial.toplevel.includes(`(${check.toplevel})`), check.initial.toplevel);
  assert.ok(check.afterPush.toplevel.includes(`(${check.toplevel + 1})`), check.afterPush.toplevel);
}));

// 本の復習テストの再掲（dup 付き）は、通常の出題・章の一覧・件数に出さない。苦手リストに入っていれば出す
test('grammar_repeats_are_hidden_unless_weak', () => withPage({}, async page => {
  assert.ok(REPEATS.length >= 7, `再掲が見つからない: ${REPEATS.length}`);
  await openGrammar(page);
  const repeatIds = REPEATS.map(g => g.id);
  const check = await page.evaluate(ids => {
    const inPool = () => ids.filter(id => state.grammarPool.some(g => g.id === id));
    const shown = inPool();
    // 苦手リストに入っている再掲は、苦手として出題する（記録を残したまま解けるように）
    state.grammarWeakData[ids[0]] = { streak: 0, added: 1, due: 1 };
    applyGrammarFilters();
    const weakShown = inPool();
    state.grammarWeakFilter = 'weak_only';
    applyGrammarFilters();
    const weakOnly = state.grammarPool.map(g => g.id);
    delete state.grammarWeakData[ids[0]];
    state.grammarWeakFilter = 'all';
    applyGrammarFilters();
    const rep = GRAMMAR_BY_ID.get(ids[0]);
    const chapters = getGrammarChaptersList('toplevel');
    const chapter = chapters.find(c => c.ch === rep.ch);
    return {
      shown,
      weakShown,
      weakOnly,
      lookup: Boolean(rep),
      chapterTitle: chapter && chapter.title,
      chapterCount: RAW_GRAMMAR.filter(g => g.b === 'toplevel' && g.ch === rep.ch && !g.dup).length,
      homeAll: HOME_BOOKS.grammar.find(b => b.id === 'all').sub.includes(` ${RAW_GRAMMAR.filter(g => !g.dup).length}問 横断演習`),
    };
  }, repeatIds);
  assert.deepStrictEqual(check.shown, []);
  assert.deepStrictEqual(check.weakShown, [repeatIds[0]]);
  assert.ok(check.weakOnly.includes(repeatIds[0]), JSON.stringify(check.weakOnly.slice(0, 5)));
  assert.ok(check.lookup, '再掲も ID で引ける（苦手リスト・ラベルの表示用）');
  assert.ok(check.chapterTitle && check.chapterTitle.includes(`(${check.chapterCount}問)`), check.chapterTitle);
  assert.ok(check.homeAll, 'ホームの「すべて」の問題数も再掲を数えない');
}));

// ==================== 実行 ====================

(async () => {
  const server = await startServer();
  baseUrl = `http://localhost:${server.address().port}`;
  browser = await chromium.launch();
  let failed = 0;
  for (const [name, fn] of tests) {
    try {
      await fn();
      console.log(`PASS ${name}`);
    } catch (e) {
      failed++;
      console.log(`FAIL ${name}\n     ${String(e.message).split('\n').slice(0, 4).join('\n     ')}`);
    }
  }
  if (consoleErrors.length) {
    failed++;
    console.log(`FAIL console_errors\n     ${consoleErrors.slice(0, 5).join('\n     ')}`);
  }
  await browser.close();
  server.close();
  console.log(`${tests.length - (failed - (consoleErrors.length ? 1 : 0))}/${tests.length} tests passed${consoleErrors.length ? ', console errors present' : ''}`);
  process.exit(failed ? 1 : 0);
})();
