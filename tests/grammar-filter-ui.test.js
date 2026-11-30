// 文法の絞り込み画面（参考書の複数選択・章の折りたたみ・文法テーマ・問題の形式）の検証。
// 実行: NODE_PATH=$(npm root -g) node tests/grammar-filter-ui.test.js
// 設計: docs/superpowers/specs/2026-11-30-filter-drawer-six-books-design.md
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const vm = require('vm');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/json', '.png': 'image/png' };
const load = (file, name) => { const c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', file), 'utf8') + `;this.v=${name}`, c); return JSON.parse(JSON.stringify(c.v)); };
const RAW = load('grammar.js', 'RAW_GRAMMAR').filter(g => !g.dup);
const CONCEPTS = load('grammar_concepts.js', 'GRAMMAR_CONCEPTS');
const bookOf = g => g.b || 'sekai';
const count = pred => RAW.filter(pred).length;

function startServer() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(ROOT, rel === '/' ? 'index.html' : rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, () => resolve(server)));
}

let browser;
let baseUrl;
const consoleErrors = [];

async function withPage(storage, fn, viewport = { width: 420, height: 900 }) {
  const context = await browser.newContext({ viewport });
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
  try { await fn(page); } finally { await context.close(); }
}

const dismissNudge = page => page.evaluate(() => {
  const m = document.getElementById('filter-nudge-modal');
  if (m && m.classList.contains('open')) dismissNudge();
});
async function openGrammar(page) {
  await dismissNudge(page);
  await page.click('.app-type-segments .segment[data-app="grammar"]');
  await dismissNudge(page);
}
const openFilters = async page => { await dismissNudge(page); await page.click('#filter-toggle'); };
// 起動時の移行（苦手の「すべて」を「苦手+未」に引き上げる）を済ませた印も付ける。文法は苦手の絞り込みが「すべて」で始まる
const settings = o => ({ toeic_default_unlearned_migrated_v2: 'true', toeic_settings: JSON.stringify({ app: 'grammar', ...o }) });
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('toeic_settings') || '{}'));
const pool = page => page.evaluate(() => state.grammarPool.map(g => g.id));
const click = async (page, sel) => { await page.click(sel); await dismissNudge(page); };
const sig = page => page.evaluate(() => sessionSignature('grammar'));

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test('picker_layout_and_counts: TOEIC 用と大学入試用に分け、6 冊のボタンに問題数が付く。何も選ばない（すべて）で始まる', () => withPage(settings({}), async page => {
  await openFilters(page);
  const r = await page.evaluate(() => {
    const fields = [...document.querySelectorAll('#grammar-book-segments [data-gfield]')].map(t => ({
      id: t.dataset.gfield, text: t.textContent.trim(),
      books: [...t.closest('.gbook-field').querySelectorAll('[data-gbook]')].map(b => b.dataset.gbook),
    }));
    const btns = [...document.querySelectorAll('#grammar-book-segments [data-gbook]')];
    return {
      fields,
      counts: Object.fromEntries(btns.map(b => [b.dataset.gbook, b.querySelector('.gbook-count').textContent])),
      active: btns.filter(b => b.classList.contains('active')).length,
      pressed: btns.map(b => b.getAttribute('aria-pressed')),
      hasAllButton: !!document.querySelector('#grammar-book-segments [data-gbook="all"]'),
      clearHidden: document.getElementById('gbook-clear').hidden,
    };
  });
  assert.deepStrictEqual(r.fields.map(f => [f.id, f.books]), [['toeic', ['kin', 'sekai']], ['univ', ['polaris2', 'polaris3', 'toplevel', 'tokkou']]]);
  assert(/TOEIC/.test(r.fields[0].text) && /大学入試/.test(r.fields[1].text), JSON.stringify(r.fields));
  for (const b of ['kin', 'sekai', 'polaris2', 'polaris3', 'toplevel', 'tokkou']) assert.strictEqual(r.counts[b], `(${count(g => bookOf(g) === b)})`, b);
  assert.strictEqual(r.active, 0);
  assert(r.pressed.every(v => v === 'false'));
  assert.strictEqual(r.hasAllButton, false, '「すべて」のボタンは置かない（何も選ばない = すべて）');
  assert.strictEqual(r.clearHidden, true);
  assert.strictEqual((await pool(page)).length, RAW.length);
}));

test('books_multi_select: 複数の本を足し引きでき、出題と保存に反映される（0・1 冊は前の版と同じ保存の形）', () => withPage(settings({}), async page => {
  await openGrammar(page);
  await openFilters(page);
  await click(page, '#grammar-book-segments [data-gbook="kin"]');
  assert.deepStrictEqual(await page.evaluate(() => state.grammarBooks), ['kin']);
  let s = await saved(page);
  assert.strictEqual(s.grammarBook, 'kin');
  assert(!('grammarBooks' in s), '1 冊のときは配列を書かない');
  await click(page, '#grammar-book-segments [data-gbook="tokkou"]');
  assert.deepStrictEqual(await page.evaluate(() => state.grammarBooks), ['kin', 'tokkou']);
  assert.strictEqual((await pool(page)).length, count(g => ['kin', 'tokkou'].includes(bookOf(g))));
  assert.deepStrictEqual([...new Set(await page.evaluate(() => state.grammarPool.map(g => g.b)))].sort(), ['kin', 'tokkou']);
  s = await saved(page);
  assert.strictEqual(s.grammarBook, 'all');
  assert.deepStrictEqual(s.grammarBooks, ['kin', 'tokkou']);
  assert.strictEqual(await page.evaluate(() => grammarBookKey()), 'all');
  assert.strictEqual(await page.evaluate(() => document.getElementById('gbook-clear').hidden), false);
  assert.strictEqual(await page.evaluate(() => document.querySelector('#grammar-book-segments [data-gbook="kin"]').getAttribute('aria-pressed')), 'true');
  await click(page, '#grammar-book-segments [data-gbook="kin"]');
  assert.deepStrictEqual(await page.evaluate(() => state.grammarBooks), ['tokkou']);
  assert.strictEqual(await page.evaluate(() => grammarBookKey()), 'tokkou');
  await click(page, '#gbook-clear');
  assert.deepStrictEqual(await page.evaluate(() => state.grammarBooks), []);
  assert.strictEqual((await pool(page)).length, RAW.length);
  s = await saved(page);
  assert.strictEqual(s.grammarBook, 'all');
  assert(!('grammarBooks' in s));
}));

test('field_title_toggles_group: 区分の見出しで、その区分の本をまとめて選び、もう一度押すと外す', () => withPage(settings({}), async page => {
  await openGrammar(page);
  await openFilters(page);
  await click(page, '[data-gfield="toeic"]');
  assert.deepStrictEqual(await page.evaluate(() => state.grammarBooks), ['kin', 'sekai']);
  await click(page, '[data-gfield="univ"]');
  assert.deepStrictEqual(await page.evaluate(() => state.grammarBooks), ['kin', 'sekai', 'polaris2', 'polaris3', 'toplevel', 'tokkou']);
  await click(page, '[data-gfield="toeic"]');
  assert.deepStrictEqual(await page.evaluate(() => state.grammarBooks), ['polaris2', 'polaris3', 'toplevel', 'tokkou']);
  await click(page, '[data-gfield="univ"]');
  assert.deepStrictEqual(await page.evaluate(() => state.grammarBooks), []);
}));

test('chapters_fold_by_book: 本を選んでいなければ 6 冊の見出しが閉じて並び、開くとその本の章が出る。1 冊だけ選ぶとその本が開く', () => withPage(settings({}), async page => {
  await openGrammar(page);
  await openFilters(page);
  const heads = await page.$$eval('#grammar-chapter-filters [data-gtoggle-book]', els => els.map(e => [e.dataset.gtoggleBook, e.getAttribute('aria-expanded')]));
  assert.deepStrictEqual(heads, [['kin', 'false'], ['sekai', 'false'], ['polaris2', 'false'], ['polaris3', 'false'], ['toplevel', 'false'], ['tokkou', 'false']]);
  assert.strictEqual(await page.locator('#grammar-chapter-filters [data-gchapter^="kin:"]').count(), 0, '閉じているあいだは章のチップを出さない');
  await page.click('#grammar-chapter-filters [data-gtoggle-book="kin"]');
  assert.strictEqual(await page.locator('#grammar-chapter-filters [data-gchapter^="kin:"]').count(), 7);
  assert.strictEqual(await page.getAttribute('#grammar-chapter-filters [data-gtoggle-book="kin"]', 'aria-expanded'), 'true');
  await page.click('#grammar-chapter-filters [data-gtoggle-book="kin"]');
  assert.strictEqual(await page.locator('#grammar-chapter-filters [data-gchapter^="kin:"]').count(), 0);
  // 1 冊だけ選ぶと、その本だけが並び、開いている
  await click(page, '#grammar-book-segments [data-gbook="toplevel"]');
  assert.deepStrictEqual(await page.$$eval('#grammar-chapter-filters [data-gtoggle-book]', els => els.map(e => e.dataset.gtoggleBook)), ['toplevel']);
  assert.strictEqual(await page.locator('#grammar-chapter-filters [data-gchapter^="toplevel:"]').count(), 24);
  // 2 冊選ぶと 2 冊の見出しだけ
  await click(page, '#grammar-book-segments [data-gbook="sekai"]');
  assert.deepStrictEqual(await page.$$eval('#grammar-chapter-filters [data-gtoggle-book]', els => els.map(e => e.dataset.gtoggleBook)), ['sekai', 'toplevel']);
}));

test('chapter_groups: ポラリス3は Chapter（6）、特別講座は Section（17）の区分チップ。区分を押すとその区分の章をまとめて選べる', () => withPage(settings({ grammarBooks: ['polaris3', 'tokkou'] }), async page => {
  await openGrammar(page);
  await openFilters(page);
  // 2 冊選んでいるときは、見出しは閉じている（1 冊だけのときは自動で開く）。開いて区分を出す
  await page.click('#grammar-chapter-filters [data-gtoggle-book="polaris3"]');
  await page.click('#grammar-chapter-filters [data-gtoggle-book="tokkou"]');
  const groups = await page.$$eval('#grammar-chapter-filters [data-gselect]', els => els.map(e => e.dataset.gselect));
  assert.strictEqual(groups.filter(k => k.startsWith('polaris3:')).length, 6);
  assert.strictEqual(groups.filter(k => k.startsWith('tokkou:')).length, 17);
  assert.strictEqual(await page.locator('#grammar-chapter-filters [data-gchapter^="tokkou:"]').count(), 0, '区分を開くまで章は出さない');
  const first = groups.find(k => k.startsWith('tokkou:'));
  const name = first.slice('tokkou:'.length);
  const keys = [...new Set(RAW.filter(g => g.b === 'tokkou' && g.rule.category === name).map(g => `tokkou:${g.ch}`))];
  await click(page, `#grammar-chapter-filters [data-gselect="${first}"]`);
  assert.deepStrictEqual(await page.evaluate(() => state.grammarChapter), keys);
  assert.strictEqual((await pool(page)).length, count(g => g.b === 'tokkou' && g.rule.category === name));
  assert.strictEqual(await page.getAttribute(`#grammar-chapter-filters [data-gselect="${first}"]`, 'aria-pressed'), 'true');
  // 選択のある区分は自動で開いていて、その区分の章が選択済みで出る。押すと閉じ、もう一度押すと開く
  assert.strictEqual(await page.getAttribute(`#grammar-chapter-filters [data-gtoggle-group="${first}"]`, 'aria-expanded'), 'true');
  await page.click(`#grammar-chapter-filters [data-gtoggle-group="${first}"]`);
  assert.strictEqual(await page.locator('#grammar-chapter-filters [data-gchapter^="tokkou:"]').count(), 0);
  await page.click(`#grammar-chapter-filters [data-gtoggle-group="${first}"]`);
  const chips = await page.$$eval('#grammar-chapter-filters [data-gchapter^="tokkou:"]', els => els.map(e => [e.dataset.gchapter, e.classList.contains('active')]));
  assert.deepStrictEqual(chips.map(c => c[0]), keys);
  assert(chips.every(c => c[1]));
  // 1 章だけ外すと、区分は「一部」になる（押すと残りも選ぶ）
  await click(page, `#grammar-chapter-filters [data-gchapter="${keys[0]}"]`);
  assert.strictEqual(await page.getAttribute(`#grammar-chapter-filters [data-gselect="${first}"]`, 'aria-pressed'), 'mixed');
  await click(page, `#grammar-chapter-filters [data-gselect="${first}"]`);
  assert.deepStrictEqual(await page.evaluate(() => state.grammarChapter), keys);
  await click(page, `#grammar-chapter-filters [data-gselect="${first}"]`); // 全部選んでいるので、外す
  assert.deepStrictEqual(await page.evaluate(() => state.grammarChapter), []);
}));

test('book_deselect_prunes_chapters: 外した本の章の選択は捨て、残した本の章は残る', () => withPage(settings({ grammarBooks: ['polaris3', 'tokkou'], grammarChapter: ['polaris3:2', 'tokkou:10'] }), async page => {
  await openGrammar(page);
  await openFilters(page);
  assert.deepStrictEqual(await page.evaluate(() => state.grammarChapter), ['polaris3:2', 'tokkou:10']);
  await click(page, '#grammar-book-segments [data-gbook="tokkou"]');
  assert.deepStrictEqual(await page.evaluate(() => state.grammarChapter), ['polaris3:2']);
  assert.deepStrictEqual(await pool(page), (await pool(page)).filter(id => RAW.find(g => g.id === id).b === 'polaris3' && RAW.find(g => g.id === id).ch === 2));
  await click(page, '#grammar-book-segments [data-gbook="tokkou"]'); // 足し直しても、捨てた章は戻らない
  assert.deepStrictEqual(await page.evaluate(() => state.grammarChapter), ['polaris3:2']);
}));

test('chapter_all_chip_clears: 「すべての章」で章の選択だけをクリアする（本は残す）', () => withPage(settings({ grammarBooks: ['sekai'], grammarChapter: ['sekai:2', 'sekai:3'] }), async page => {
  await openGrammar(page);
  await openFilters(page);
  assert.strictEqual(await page.evaluate(() => document.querySelector('#grammar-chapter-filters [data-gchapter="all"]').classList.contains('active')), false);
  await click(page, '#grammar-chapter-filters [data-gchapter="all"]');
  assert.deepStrictEqual(await page.evaluate(() => [state.grammarBooks, state.grammarChapter]), [['sekai'], []]);
  assert.strictEqual(await page.evaluate(() => document.querySelector('#grammar-chapter-filters [data-gchapter="all"]').classList.contains('active')), true);
}));

test('concept_filter: 文法テーマ（概念）で本をまたいで絞れ、要約・保存・読み込み直しに反映される', () => withPage(settings({}), async page => {
  await openGrammar(page);
  await openFilters(page);
  assert.strictEqual(await page.evaluate(() => document.getElementById('grammar-concept-summary').textContent.trim()), 'すべて');
  const chips = await page.$$eval('#grammar-concept-filters [data-gconcept]', els => els.map(e => e.dataset.gconcept));
  assert.deepStrictEqual(chips, ['all', ...CONCEPTS.names]);
  await page.click('#grammar-concept-fold > summary');
  const name = '仮定法';
  const idx = CONCEPTS.names.indexOf(name);
  await click(page, `#grammar-concept-filters [data-gconcept="${name}"]`);
  const ids = await pool(page);
  const expected = RAW.filter(g => CONCEPTS.of[g.id] === idx).map(g => g.id).sort((a, b) => a - b);
  assert.deepStrictEqual([...ids].sort((a, b) => a - b), expected);
  assert(new Set(RAW.filter(g => ids.includes(g.id)).map(bookOf)).size >= 4, '本をまたいで集まる');
  assert.strictEqual(await page.evaluate(() => document.getElementById('grammar-concept-summary').textContent.trim()), CONCEPTS.short[idx]);
  assert.deepStrictEqual((await saved(page)).grammarConcepts, [name]);
  // 本と組み合わせると、その本の中の仮定法だけ
  await click(page, '#grammar-book-segments [data-gbook="polaris2"]');
  assert.strictEqual((await pool(page)).length, count(g => bookOf(g) === 'polaris2' && CONCEPTS.of[g.id] === idx));
  // 読み込み直しても戻る（概念の表は起動時に同期で引ける）
  await page.reload();
  await dismissNudge(page);
  assert.deepStrictEqual(await page.evaluate(() => [state.grammarBooks, state.grammarConcepts]), [['polaris2'], [name]]);
  assert.strictEqual(await page.evaluate(() => state.grammarPool.every(g => g.b === 'polaris2')), true);
  assert.strictEqual(await page.evaluate(() => document.getElementById('grammar-concept-fold').open), true, '選択があれば、開いて始まる');
  // 解除（読み込み直しで絞り込みシートは閉じているので、開き直す）
  await openFilters(page);
  await click(page, '#grammar-concept-filters [data-gconcept="all"]');
  assert.deepStrictEqual(await page.evaluate(() => state.grammarConcepts), []);
  assert(!('grammarConcepts' in await saved(page)));
}));

test('format_filter: 問題の形式（4択・語句整序・記述・正誤）で絞れる。複数選べる', () => withPage(settings({}), async page => {
  await openGrammar(page);
  await openFilters(page);
  assert.deepStrictEqual(await page.$$eval('#grammar-format-filters [data-gformat]', els => els.map(e => e.dataset.gformat)), ['all', 'choice', 'order', 'input', 'fix']);
  await page.click('#grammar-format-fold > summary');
  await click(page, '#grammar-format-filters [data-gformat="order"]');
  const orderN = RAW.filter(g => g.type === 'order').length;
  assert.strictEqual((await pool(page)).length, orderN);
  assert.strictEqual(await page.evaluate(() => state.grammarPool.every(g => g.type === 'order')), true);
  assert.strictEqual(await page.evaluate(() => document.getElementById('grammar-format-summary').textContent.trim()), '語句整序');
  await click(page, '#grammar-format-filters [data-gformat="fix"]');
  assert.strictEqual((await pool(page)).length, orderN + RAW.filter(g => g.type !== 'order' && g.type !== 'input' && typeof g.fix === 'string' && g.fix.trim()).length);
  assert.deepStrictEqual(await page.evaluate(() => state.grammarFormats), ['order', 'fix']);
  assert.deepStrictEqual((await saved(page)).grammarFormats, ['order', 'fix']);
  await click(page, '#grammar-format-filters [data-gformat="all"]');
  assert.strictEqual((await pool(page)).length, RAW.length);
}));

test('filter_count_badge: 絞り込みの数（ボタンの印）に、本・概念・形式が数えられる', () => withPage(settings({ grammarBooks: ['kin', 'sekai'], grammarConcepts: ['仮定法'], grammarFormats: ['choice'] }), async page => {
  await dismissNudge(page);
  assert.strictEqual(await page.evaluate(() => document.getElementById('filter-count').innerText), '4');
}));

test('session_signature_is_unchanged_for_old_conditions: 0・1 冊で概念・形式なしの署名は、前の版と同じ値（保存済みの続きを使える）', () => withPage(settings({}), async page => {
  const total = await page.evaluate(() => RAW_GRAMMAR.length);
  assert.strictEqual(await sig(page), JSON.stringify([total, 'all', [], null, 'all']));
  await page.evaluate(() => { state.grammarBooks = ['kin']; state.grammarChapter = ['kin:2']; });
  assert.strictEqual(await sig(page), JSON.stringify([total, 'kin', ['kin:2'], null, 'all']));
  // 複数の本・概念・形式を使うと、署名が変わる（前の条件の続きを使い回さない）
  await page.evaluate(() => { state.grammarBooks = ['kin', 'sekai']; state.grammarChapter = []; });
  const two = await sig(page);
  assert.strictEqual(two, JSON.stringify([total, 'kin+sekai', [], null, 'all']));
  await page.evaluate(() => { state.grammarConcepts = ['仮定法']; });
  const withConcept = await sig(page);
  await page.evaluate(() => { state.grammarFormats = ['order']; });
  const withFormat = await sig(page);
  assert(new Set([two, withConcept, withFormat]).size === 3);
  assert(withConcept.includes('仮定法') && withFormat.includes('order'));
}));

test('legacy_settings_migrate: 前の版の保存（grammarBook の文字列・章の番号 1 つ）を読める。不正な値は捨てる', () => withPage(settings({ grammarBook: 'polaris3', grammarChapter: ['polaris3:2', 'kin:1'] }), async page => {
  const r = await page.evaluate(() => [state.grammarBooks, state.grammarChapter, state.grammarConcepts, state.grammarFormats]);
  // 章は、いま選べる章のキーのうち、選んだ本の章だけ（選んでいない本の章は出題に合わないので捨てる）
  assert.deepStrictEqual(r, [['polaris3'], ['polaris3:2'], [], []]);
}));

test('legacy_single_chapter_number: 章が番号 1 つの古い保存は、その本の章として読む', () => withPage(settings({ grammarBook: 'kin', grammarChapter: 3 }), async page => {
  assert.deepStrictEqual(await page.evaluate(() => [state.grammarBooks, state.grammarChapter]), [['kin'], ['kin:3']]);
}));

test('invalid_saved_values_are_dropped: 知らない本・概念・形式、配列でない値は捨てる', () => withPage(settings({ grammarBooks: ['zzz', 'tokkou'], grammarConcepts: ['存在しない', '仮定法', 5], grammarFormats: ['order', 'x'] }), async page => {
  assert.deepStrictEqual(await page.evaluate(() => [state.grammarBooks, state.grammarConcepts, state.grammarFormats]), [['tokkou'], ['仮定法'], ['order']]);
}));

test('invalid_non_array_values: 文字列などが入っていても例外にならず「すべて」', () => withPage(settings({ grammarBooks: 'kin', grammarConcepts: 'x', grammarFormats: 7 }), async page => {
  assert.deepStrictEqual(await page.evaluate(() => [state.grammarBooks, state.grammarConcepts, state.grammarFormats]), [[], [], []]);
}));

test('start_from_home_resets_new_filters: ホームから本を選んで解く・苦手を解く・ラベルで解くときは、概念と形式をやめる', () => withPage(settings({ grammarBooks: ['kin', 'sekai'], grammarConcepts: ['仮定法'], grammarFormats: ['order'] }), async page => {
  await page.evaluate(() => { startWeakDrillFromHome('grammar'); });
  assert.deepStrictEqual(await page.evaluate(() => [state.grammarBooks, state.grammarConcepts, state.grammarFormats]), [[], [], []]);
  await page.evaluate(() => { state.grammarBooks = ['sekai']; state.grammarConcepts = ['仮定法']; state.grammarFormats = ['fix']; applySavedBookPresetToState('grammar', 'kin'); });
  assert.deepStrictEqual(await page.evaluate(() => [state.grammarBooks, state.grammarConcepts, state.grammarFormats]), [['kin'], [], []]);
}));

test('rule_drill_selects_kin_only: 金のルールで解くときは金の文法 1 冊だけ', () => withPage(settings({ grammarBooks: ['tokkou'], grammarConcepts: ['仮定法'] }), async page => {
  await page.evaluate(() => startRuleDrill(1));
  assert.deepStrictEqual(await page.evaluate(() => [state.grammarBooks, state.grammarConcepts, state.grammarFormats, state.grammarRule]), [['kin'], [], [], 1]);
}));

test('phone_width_no_horizontal_overflow: 375px の幅で、絞り込み画面が横にはみ出さない（章・概念・形式を開いても）', () => withPage(settings({ grammarBooks: ['tokkou'] }), async page => {
  await openGrammar(page);
  await openFilters(page);
  await page.click('#grammar-concept-fold > summary');
  await page.click('#grammar-format-fold > summary');
  const first = (await page.$$eval('#grammar-chapter-filters [data-gtoggle-group]', els => els.map(e => e.dataset.gtoggleGroup)))[0];
  await page.click(`#grammar-chapter-filters [data-gtoggle-group="${first}"]`);
  const r = await page.evaluate(() => {
    const d = document.getElementById('filter-drawer');
    const box = d.getBoundingClientRect();
    const wide = [...d.querySelectorAll('#grammar-filters *')].filter(e => e.getBoundingClientRect().right > box.right + 1 && !e.closest('[data-allow-scroll]'));
    return { scrollW: d.scrollWidth, clientW: d.clientWidth, wide: wide.slice(0, 3).map(e => e.className + ':' + e.textContent.slice(0, 20)) };
  });
  assert(r.scrollW <= r.clientW + 1 && r.wide.length === 0, JSON.stringify(r));
}, { width: 375, height: 812 }));

(async () => {
  const server = await startServer();
  baseUrl = `http://localhost:${server.address().port}`;
  browser = await chromium.launch();
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log(`PASS ${name}`); } catch (e) {
      failed++;
      console.log(`FAIL ${name}\n     ${String(e.stack).split('\n').slice(0, 9).join('\n     ')}`);
    }
  }
  if (consoleErrors.length) { failed++; console.log(`FAIL console_errors\n     ${consoleErrors.slice(0, 5).join('\n     ')}`); }
  await browser.close();
  server.close();
  console.log(`${tests.length - (failed - (consoleErrors.length ? 1 : 0))}/${tests.length} tests passed${consoleErrors.length ? ', console errors present' : ''}`);
  process.exit(failed ? 1 : 0);
})();
