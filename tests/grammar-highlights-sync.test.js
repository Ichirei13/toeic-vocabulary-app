// 文法解説の蛍光ペンの保存・バックアップ（版8）・統合復元・取り消し・Drive同期・別タブ反映の検証。
// 実行: NODE_PATH=$(npm root -g) node tests/grammar-highlights-sync.test.js
const assert = require('assert');
const { test, withPage, openPage, run } = require('./labels-harness.cjs');

const addHl = (page, qid, s, e, c = 'y') => page.evaluate(([id, start, end, color]) => {
  const ex = GRAMMAR_BY_ID.get(id);
  const next = StudyCore.addHighlight(state.grammarHighlights, {
    qid: id, s: start, e: end, c: color, expText: ex.exp, now: Date.now(), newId: newHighlightId,
  });
  applyHighlightChange(next);
}, [qid, s, e, c]);

const hlCount = (page, qid) => page.evaluate(id => StudyCore.activeHighlightItems(state.grammarHighlights, id).length, qid);

async function restore(page, backup, mode) {
  return page.evaluate(([text, m]) => {
    backupView = { step: 'confirm', pending: parseBackup(text), restoreMode: m, fileName: 'test.json' };
    runRestore();
    return backupView.error || null;
  }, [JSON.stringify(backup), mode]);
}

test('highlights_not_written_until_used_and_survive_reload', () => withPage({}, async page => {
  assert.strictEqual(await page.evaluate(() => localStorage.getItem(GRAMMAR_HIGHLIGHTS_KEY)), null);
  await addHl(page, 1001, 0, 5, 'p');
  assert.notStrictEqual(await page.evaluate(() => localStorage.getItem(GRAMMAR_HIGHLIGHTS_KEY)), null);
  await page.reload();
  assert.strictEqual(await hlCount(page, 1001), 1);
  assert.strictEqual(await page.evaluate(() => StudyCore.activeHighlightItems(state.grammarHighlights, 1001)[0].c), 'p');
}));

test('backup_file_is_format_8_and_drive_stays_format_5', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 4, 'b');
  const r = await page.evaluate(() => {
    const file = buildBackup();
    const drive = buildBackup({ forDrive: true });
    return { ff: file.format, fn: StudyCore.countHighlightItems(file.data.grammarHighlights), df: drive.format, dn: StudyCore.countHighlightItems(drive.data.grammarHighlights) };
  });
  assert.deepStrictEqual(r, { ff: 8, fn: 1, df: 5, dn: 1 });
}));

test('restore_v7_and_drive_without_highlights_keeps_local_and_undo_works', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 5, 'y');
  const v7 = await page.evaluate(() => {
    const b = buildBackup();
    delete b.data.grammarHighlights;
    b.format = 7;
    return b;
  });
  assert.strictEqual(await restore(page, v7, 'overwrite'), null);
  assert.strictEqual(await hlCount(page, 1001), 1);

  const merged = await page.evaluate(() => {
    const remote = parseBackup(JSON.stringify((b => { delete b.data.grammarHighlights; return b; })(buildBackup({ forDrive: true })))).records;
    return StudyCore.activeHighlightItems(mergeBackupRecords(getCurrentLocalRecords(), remote).grammarHighlights, 1001).length;
  });
  assert.strictEqual(merged, 1);

  // 版 8 導入前の undo 記録でも取り消し可能で、その間に付けた蛍光ペンを消さない
  const undoRes = await page.evaluate(() => {
    const records = Object.fromEntries(RECORD_STORAGE_KEYS.filter(k => k !== GRAMMAR_HIGHLIGHTS_KEY).map(k => [k, localStorage.getItem(k)]));
    localStorage.setItem(BACKUP_UNDO_KEY, JSON.stringify({ savedAt: Date.now(), records }));
    const ok = !!loadUndo();
    runUndo();
    return { ok, err: backupView.error || null, n: StudyCore.activeHighlightItems(state.grammarHighlights, 1001).length };
  });
  assert.deepStrictEqual(undoRes, { ok: true, err: null, n: 1 });
}));

test('merge_restore_combines_highlights_and_respects_deletion', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 5, 'y');
  const otherFile = await page.evaluate(() => {
    const b = buildBackup();
    const id = Object.keys(b.data.grammarHighlights.items)[0];
    b.data.grammarHighlights = StudyCore.deleteHighlight(b.data.grammarHighlights, id, Date.now() + 500);
    const ex2 = GRAMMAR_BY_ID.get(1002);
    b.data.grammarHighlights = StudyCore.addHighlight(b.data.grammarHighlights, {
      qid: 1002, s: 0, e: 4, c: 'p', expText: ex2.exp, now: Date.now() + 500, newId: () => 'h_remote01',
    });
    return b;
  });
  assert.strictEqual(await restore(page, otherFile, 'merge'), null);
  assert.strictEqual(await hlCount(page, 1001), 0);
  assert.strictEqual(await hlCount(page, 1002), 1);
}));

test('broken_highlights_record_is_kept_aside', () => withPage({ toeic_grammar_highlights_v1: '{broken' }, async page => {
  const r = await page.evaluate(() => ({
    kept: localStorage.getItem('toeic_grammar_highlights_v1.broken'),
    n: StudyCore.countHighlightItems(state.grammarHighlights),
  }));
  assert.strictEqual(r.kept, '{broken');
  assert.strictEqual(r.n, 0);
}));

test('other_tab_highlight_change_is_picked_up', () => withPage({}, async (page, context) => {
  const other = await openPage(context);
  await addHl(other, 1001, 0, 4, 'b');
  await page.waitForFunction(() => StudyCore.countHighlightItems(state.grammarHighlights) === 1, null, { timeout: 5000 });
}));

test('parse_rejects_bad_highlights_and_tracks_future_time', () => withPage({}, async page => {
  const bad = await page.evaluate(() => {
    const b = buildBackup();
    b.data.grammarHighlights = [];
    return parseBackup(JSON.stringify(b));
  });
  assert.strictEqual(bad.ok, false);
  assert(/蛍光ペン/.test(bad.error), bad.error);

  const futureCheck = await page.evaluate(() => {
    const future = Date.now() + 24 * 3600 * 1000;
    const ex = GRAMMAR_BY_ID.get(1001);
    const b = buildBackup();
    b.data.grammarHighlights = StudyCore.addHighlight(StudyCore.emptyHighlightStore(), {
      qid: 1001, s: 0, e: 3, c: 'y', expText: ex.exp, now: future, newId: () => 'h_future01',
    });
    const p = parseBackup(JSON.stringify(b));
    return { future, clamped: p.records.grammarHighlights.items.h_future01.u, latest: p.latestTime, now: Date.now() };
  });
  assert(futureCheck.clamped <= futureCheck.now);
  assert.strictEqual(futureCheck.latest, futureCheck.future);
}));

run();
