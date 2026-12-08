// 解説の読書レイヤーの設定（文字サイズ・自動で開く）の単体テスト
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../../src/reader-prefs.js');

test('normalizeReaderPrefs: 無い・壊れているときは、中サイズ・自動で開かない', () => {
  const def = { size: 'md', auto: false };
  assert.deepEqual(R.normalizeReaderPrefs(undefined), def);
  assert.deepEqual(R.normalizeReaderPrefs(null), def);
  assert.deepEqual(R.normalizeReaderPrefs('lg'), def);
  assert.deepEqual(R.normalizeReaderPrefs([]), def);
  assert.deepEqual(R.normalizeReaderPrefs({ size: 'huge', auto: 'yes' }), def, '知らない値は既定に戻す');
});

test('normalizeReaderPrefs: 正しい値はそのまま残す', () => {
  assert.deepEqual(R.normalizeReaderPrefs({ size: 'lg', auto: true }), { size: 'lg', auto: true });
  assert.deepEqual(R.normalizeReaderPrefs({ size: 'sm' }), { size: 'sm', auto: false });
  assert.deepEqual(R.normalizeReaderPrefs({ auto: true }), { size: 'md', auto: true });
});

test('stepReaderSize: 小・中・大の端で止まる', () => {
  assert.equal(R.stepReaderSize('md', 1), 'lg');
  assert.equal(R.stepReaderSize('lg', 1), 'lg', '大より上には行かない');
  assert.equal(R.stepReaderSize('md', -1), 'sm');
  assert.equal(R.stepReaderSize('sm', -1), 'sm', '小より下には行かない');
  assert.equal(R.stepReaderSize('xx', 1), 'lg', '知らないサイズは中として数える');
});

test('READER_FONT_PX: 小 14 / 中 15 / 大 17', () => {
  assert.deepEqual(R.READER_FONT_PX, { sm: 14, md: 15, lg: 17 });
});
