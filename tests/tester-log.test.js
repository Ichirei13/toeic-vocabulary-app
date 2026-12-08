// テスターレポートの記録（解答ログ・機能の利用回数・不具合の兆候）の検証。
// 実行: NODE_PATH=$(npm root -g) node tests/tester-log.test.js
// 設計: docs/superpowers/specs/2026-12-08-tester-report-design.md
const assert = require('assert');
const { test, withPage, run } = require('./labels-harness.cjs');

const META = 'toeic_alog_meta_v1';
const CHUNK = i => `toeic_alog_v1_${i}`;
const USAGE = 'toeic_usage_v1';
const DIAG = 'toeic_diag_v1';

const startKin = page => page.evaluate(() => { setApp('grammar'); state.grammarBooks = ['kin']; applyGrammarFilters(); });
const startVocab = page => page.evaluate(() => { setApp('vocab'); state.mode = 'e2j'; applyFilters(); });
const clickChoice = (page, i) => page.evaluate(n => document.querySelectorAll('#choices-container .choice-btn')[n].click(), i);
const flush = page => page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
const read = (page, key) => page.evaluate(k => { const v = localStorage.getItem(k); return v === null ? null : JSON.parse(v); }, key);
// 今の問題を、答えを選ばずに記録だけ n 回通す（recordWeakGrammar → TesterLog.noteAnswer の配線ごと確かめる）
const recordMany = (page, n) => page.evaluate(count => {
  const ex = state.grammarPool[state.currentGrammarIndex];
  for (let i = 0; i < count; i++) recordWeakGrammar(ex, i % 2 === 0);
}, n);
const entry = (i, over = {}) => ({ t: 1765180800 + i, k: 'g', i: 1000 + i, f: 'c', o: 1, ...over });

test('log_records_choice_answer_in_memory_then_writes_on_pagehide', () => withPage({}, async page => {
  await startKin(page);
  const ex = await page.evaluate(() => { const e = state.grammarPool[state.currentGrammarIndex]; return { id: e.id, a: e.a }; });
  await clickChoice(page, 1);
  assert.strictEqual(await page.evaluate(() => TesterLog.pendingCount()), 1);
  assert.strictEqual(await read(page, META), null, '1 回答ごとには書かない');
  await flush(page);
  const chunk = await read(page, CHUNK(0));
  assert.strictEqual(chunk.length, 1);
  const e = chunk[0];
  assert.strictEqual(e.k, 'g');
  assert.strictEqual(e.i, ex.id);
  assert.strictEqual(e.x, 1, '選んだ選択肢の番号');
  assert.strictEqual(e.o, ex.a === 1 ? 1 : 0);
  assert.strictEqual(e.r, 'n');
  assert.ok(typeof e.d === 'number' && e.d >= 0 && e.d <= 120, `秒数: ${e.d}`);
  assert.ok(Math.abs(e.t - Date.now() / 1000) < 60, '時刻は秒');
  assert.deepStrictEqual(await read(page, META), { c: 0 });
}));

test('log_writes_every_20_answers_and_rolls_to_the_next_chunk_at_200', () => withPage({}, async page => {
  await startKin(page);
  await recordMany(page, 205);
  assert.strictEqual(await page.evaluate(() => TesterLog.pendingCount()), 5, '20 件ごとに書き、余りはメモリに残る');
  assert.strictEqual((await read(page, CHUNK(0))).length, 200);
  assert.deepStrictEqual(await read(page, META), { c: 0 }, '満杯でも、次の塊は次に足すときまで作らない');
  await flush(page);
  assert.strictEqual((await read(page, CHUNK(0))).length, 200, '満杯の塊は書き直さない');
  assert.strictEqual((await read(page, CHUNK(1))).length, 5);
  assert.deepStrictEqual(await read(page, META), { c: 1 });
  assert.strictEqual(await page.evaluate(() => TesterLog.readAll().length), 205);
}));

test('log_keeps_at_most_15_chunks', () => {
  const seed = { [META]: JSON.stringify({ c: 14 }), [CHUNK(0)]: JSON.stringify([entry(0)]), [CHUNK(1)]: JSON.stringify([entry(1)]) };
  seed[CHUNK(14)] = JSON.stringify(Array.from({ length: 200 }, (_, i) => entry(i)));
  return withPage(seed, async page => {
    await startKin(page);
    await clickChoice(page, 0);
    await flush(page);
    assert.deepStrictEqual(await read(page, META), { c: 15 });
    assert.strictEqual(await read(page, CHUNK(0)), null, '16 個目ができたら、いちばん古い塊が消える');
    assert.notStrictEqual(await read(page, CHUNK(1)), null);
    assert.strictEqual((await read(page, CHUNK(15))).length, 1);
  });
});

test('log_write_failure_never_stops_learning_or_marks_a_record_as_failed', () => withPage({}, async page => {
  await startKin(page);
  await page.evaluate(() => {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (String(k).startsWith('toeic_alog')) throw new DOMException('full', 'QuotaExceededError');
      return orig.call(this, k, v);
    };
  });
  await clickChoice(page, 0);
  await flush(page);
  assert.strictEqual(await page.evaluate(() => failedSaveKeys.size), 0, '記録の失敗は学習記録の保存エラーにしない');
  assert.strictEqual(await page.evaluate(() => TesterLog.pendingCount()), 0);
  const id = await page.evaluate(() => state.grammarPool[state.currentGrammarIndex].id);
  const stats = await read(page, 'toeic_grammar_stats');
  assert.ok(stats && stats[String(id)], '学習記録（正誤の回数）は保存されている');
  // 書けなかった表示のあいだは記録を止め、その後の回答も学習を妨げない
  await recordMany(page, 3);
  assert.strictEqual(await page.evaluate(() => TesterLog.pendingCount()), 0);
}));

test('save_failure_of_a_record_is_noted_once_in_diag', () => withPage({}, async page => {
  await startKin(page);
  await page.evaluate(() => {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'toeic_grammar_stats') throw new DOMException('full', 'QuotaExceededError');
      return orig.call(this, k, v);
    };
  });
  await recordMany(page, 3);
  const diag = await read(page, DIAG);
  assert.deepStrictEqual(diag.e.map(e => [e.k, e.m]), [['save', 'toeic_grammar_stats']], '同じキーは 1 回だけ');
}));

test('log_counters_and_diag_are_outside_backup_sync_and_cross_tab', () => withPage({}, async page => {
  await startKin(page);
  await clickChoice(page, 0);
  await page.evaluate(() => { TesterLog.bump('graph'); TesterLog.noteDiag('error', 'x'); });
  await flush(page);
  const r = await page.evaluate(async () => {
    const text = await backupFile().text();
    const bad = /toeic_(alog|usage|diag|tester_log)/;
    return {
      inBackup: bad.test(text),
      keys: [...LOCAL_BACKUP_KEYS, ...RECORD_STORAGE_KEYS, ...CROSS_TAB_KEYS].filter(k => bad.test(k)),
      format: JSON.parse(text).format,
    };
  });
  assert.strictEqual(r.inBackup, false);
  assert.deepStrictEqual(r.keys, []);
  assert.strictEqual(r.format, await page.evaluate(() => BACKUP_FORMAT), 'バックアップの形式は変えない');
}));

test('usage_counts_features_and_near_drill_answers_are_marked', () => withPage({}, async page => {
  await startKin(page);
  await clickChoice(page, 0);
  await page.click('#reader-btn');
  await page.evaluate(() => { switchAppPage('review'); switchAppPage('review'); });
  await page.evaluate(() => { switchAppPage('practice'); });
  const ids = await page.evaluate(() => state.grammarPool.slice(0, 3).map(e => e.id));
  await page.evaluate(i => { startGrammarCustomDrill(i, 'テスト', 'near'); }, ids);
  assert.strictEqual(await read(page, USAGE), null, '開く操作のたびには書かない（約束事 16・18）。メモリに溜める');
  await clickChoice(page, 0);
  await flush(page);
  const u = await read(page, USAGE);
  assert.strictEqual(u.reader.n, 1);
  assert.strictEqual(u.review.n, 1, '同じページを開き直しても数えない');
  assert.strictEqual(u.near.n, 1);
  assert.match(u.reader.last, /^\d{4}-\d{2}-\d{2}$/);
  const all = await page.evaluate(() => TesterLog.readAll());
  assert.strictEqual(all[all.length - 1].r, 'b', '近い問題の回答は b');
  // もう一度書き出しても、数えた分が二重に足されない
  await flush(page);
  assert.strictEqual((await read(page, USAGE)).reader.n, 1);
}));

test('usage_from_a_previous_visit_is_added_to_not_replaced', () => withPage({ [USAGE]: JSON.stringify({ reader: { n: 5, last: '2026-12-01' } }) }, async page => {
  await startKin(page);
  await clickChoice(page, 0);
  await page.click('#reader-btn');
  await flush(page);
  const u = await read(page, USAGE);
  assert.strictEqual(u.reader.n, 6);
}));

test('diag_keeps_sanitized_error_events_and_caps_per_page', () => withPage({}, async page => {
  await page.evaluate(() => {
    window.dispatchEvent(new ErrorEvent('error', { message: 'boom https://x.example/a?t=1', filename: 'http://h/js/a.js?v=2', lineno: 3 }));
    for (let i = 0; i < 40; i++) window.dispatchEvent(new ErrorEvent('error', { message: 'e' + i, filename: 'b.js', lineno: i }));
  });
  const diag = await read(page, DIAG);
  assert.deepStrictEqual(diag.e[0], { t: diag.e[0].t, k: 'error', m: 'boom <url>', f: 'a.js', l: 3 });
  assert.ok(diag.e.length <= 20, `1 回の表示で残すのは 20 件まで: ${diag.e.length}`);
}));

test('flush_time_is_recorded_for_real_device_checks', () => withPage({}, async page => {
  await startKin(page);
  await clickChoice(page, 0);
  await flush(page);
  const f = (await read(page, DIAG)).f;
  assert.ok(f.n >= 1 && f.s >= 0 && f.x >= 0, JSON.stringify(f));
}));

test('log_can_be_turned_off_and_stays_off_after_reload', () => withPage({}, async page => {
  await startKin(page);
  await page.evaluate(() => TesterLog.setEnabled(false));
  await clickChoice(page, 0);
  await flush(page);
  assert.strictEqual(await read(page, META), null);
  await page.reload();
  assert.strictEqual(await page.evaluate(() => TesterLog.isEnabled()), false, '再読み込みしても止まったまま');
  await page.evaluate(() => TesterLog.setEnabled(true));
  assert.strictEqual(await page.evaluate(() => localStorage.getItem('toeic_tester_log_off_v1')), null);
}));

test('vocab_choice_records_mode_and_chosen_word_and_dont_know_is_minus_one', () => withPage({}, async page => {
  await startVocab(page);
  const w = await page.evaluate(() => state.pool[state.currentIndex].w);
  await clickChoice(page, 0);
  await page.click('#next-btn');
  assert.strictEqual(await page.evaluate(() => state.answered), false, '次の問題が出ている');
  await page.evaluate(() => document.getElementById('dont-know-btn').click());
  await flush(page);
  const all = await page.evaluate(() => TesterLog.readAll());
  assert.strictEqual(all.length, 2);
  assert.strictEqual(all[0].k, 'v');
  assert.strictEqual(all[0].i, w);
  assert.strictEqual(all[0].m, 'e2j');
  assert.strictEqual(all[0].f, 'c');
  assert.strictEqual(typeof all[0].x, 'string', '選んだ語');
  assert.strictEqual(all[1].x, -1, 'わからない');
  assert.strictEqual(all[1].o, 0);
}));

run();
