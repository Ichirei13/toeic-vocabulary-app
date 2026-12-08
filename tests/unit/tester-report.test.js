const test = require('node:test');
const assert = require('node:assert');
const T = require('../../src/tester-report.js');

const base = { now: 1765180800123, kind: 'grammar', key: 1234, format: 'choice', ok: true, chosen: 2, sec: 8.34, source: 'normal' };
const entries = (n, from = 0) => Array.from({ length: n }, (_, i) => ({ t: from + i, k: 'g', i: from + i, f: 'c', o: 1 }));

test('makeAnswerEntry: 文法の 4 択は小さな形にまとまる（時刻は秒、秒数は 0.1 刻み）', () => {
  assert.deepStrictEqual(T.makeAnswerEntry(base), { t: 1765180800, k: 'g', i: 1234, f: 'c', o: 1, x: 2, d: 8.3, r: 'n' });
});

test('makeAnswerEntry: 単語はモードを持ち、選んだ語を覚える。わからないは -1', () => {
  const e = T.makeAnswerEntry({ ...base, kind: 'vocab', key: 'abandon', mode: 'e2j', ok: false, chosen: 'abolish' });
  assert.deepStrictEqual(e, { t: 1765180800, k: 'v', i: 'abandon', f: 'c', m: 'e2j', o: 0, x: 'abolish', d: 8.3, r: 'n' });
  assert.strictEqual(T.makeAnswerEntry({ ...base, ok: false, chosen: -1 }).x, -1);
});

test('makeAnswerEntry: 選択が分からない形式（整序・記述・フラッシュ）は x を持たない', () => {
  const e = T.makeAnswerEntry({ ...base, format: 'order', chosen: undefined });
  assert.ok(!('x' in e));
  assert.strictEqual(e.f, 'o');
  assert.strictEqual(T.makeAnswerEntry({ ...base, format: 'input', chosen: null }).f, 'i');
  assert.strictEqual(T.makeAnswerEntry({ ...base, format: 'fix' }).f, 'x');
  assert.strictEqual(T.makeAnswerEntry({ ...base, kind: 'vocab', key: 'a', format: 'flash' }).f, 'f');
  assert.strictEqual(T.makeAnswerEntry({ ...base, kind: 'vocab', key: 'a', format: 'type' }).f, 't');
});

test('makeAnswerEntry: 秒数は 0〜120 に収め、数でなければ入れない', () => {
  assert.strictEqual(T.makeAnswerEntry({ ...base, sec: 999 }).d, 120);
  assert.strictEqual(T.makeAnswerEntry({ ...base, sec: -3 }).d, 0);
  assert.ok(!('d' in T.makeAnswerEntry({ ...base, sec: NaN })));
  assert.ok(!('d' in T.makeAnswerEntry({ ...base, sec: undefined })));
});

test('makeAnswerEntry: 出題元は n（通常）・b（近い問題）・t（今日の復習）。知らない値は n', () => {
  assert.strictEqual(T.makeAnswerEntry({ ...base, source: 'near' }).r, 'b');
  assert.strictEqual(T.makeAnswerEntry({ ...base, source: 'today' }).r, 't');
  assert.strictEqual(T.makeAnswerEntry({ ...base, source: 'xyz' }).r, 'n');
});

test('makeAnswerEntry: 種類・問題の鍵・形式が不正なら作らない（記録で学習を止めない）', () => {
  assert.strictEqual(T.makeAnswerEntry({ ...base, kind: 'other' }), null);
  assert.strictEqual(T.makeAnswerEntry({ ...base, key: undefined }), null);
  assert.strictEqual(T.makeAnswerEntry({ ...base, key: { a: 1 } }), null);
  assert.strictEqual(T.makeAnswerEntry({ ...base, format: 'zzz' }), null);
  assert.strictEqual(T.makeAnswerEntry(null), null);
  assert.strictEqual(T.makeAnswerEntry({ ...base, now: 'x' }), null);
});

test('makeAnswerEntry: 長い文字列は切る（鍵・選んだ語は 60 字まで）', () => {
  const long = 'a'.repeat(200);
  const e = T.makeAnswerEntry({ ...base, kind: 'vocab', key: long, format: 'choice', mode: 'e2j', chosen: long });
  assert.strictEqual(e.i.length, 60);
  assert.strictEqual(e.x.length, 60);
});

test('planAppend: 空の状態から足すと、塊 0 に入る', () => {
  const p = T.planAppend({ meta: null, chunk: null, entries: entries(3) });
  assert.deepStrictEqual(p.meta, { c: 0 });
  assert.strictEqual(p.writes.length, 1);
  assert.strictEqual(p.writes[0].index, 0);
  assert.strictEqual(p.writes[0].entries.length, 3);
  assert.deepStrictEqual(p.removes, []);
});

test('planAppend: 今の塊に足す。塊が満杯なら次の塊へ進む', () => {
  const p = T.planAppend({ meta: { c: 4 }, chunk: entries(198), entries: entries(5, 1000), chunkSize: 200 });
  assert.deepStrictEqual(p.meta, { c: 5 });
  assert.deepStrictEqual(p.writes.map(w => [w.index, w.entries.length]), [[4, 200], [5, 3]]);
});

test('planAppend: ちょうど満杯になっても、次の塊は次に足すときまで作らない', () => {
  const p = T.planAppend({ meta: { c: 0 }, chunk: entries(180), entries: entries(20, 500), chunkSize: 200 });
  assert.deepStrictEqual(p.meta, { c: 0 });
  assert.strictEqual(p.writes[0].entries.length, 200);
  const q = T.planAppend({ meta: p.meta, chunk: p.writes[0].entries, entries: entries(1, 900), chunkSize: 200 });
  assert.deepStrictEqual(q.meta, { c: 1 });
  assert.deepStrictEqual(q.writes.map(w => [w.index, w.entries.length]), [[1, 1]]);
});

test('planAppend: 古い塊を消して、最大 maxChunks 個に保つ', () => {
  const p = T.planAppend({ meta: { c: 14 }, chunk: entries(200), entries: entries(1, 5000), chunkSize: 200, maxChunks: 15 });
  assert.deepStrictEqual(p.meta, { c: 15 });
  assert.deepStrictEqual(p.removes, [0]);
  const q = T.planAppend({ meta: { c: 3 }, chunk: entries(199), entries: entries(450, 5000), chunkSize: 200, maxChunks: 3 });
  assert.deepStrictEqual(q.meta, { c: 6 });
  assert.deepStrictEqual(q.removes, [1, 2, 3]);
});

test('planAppend: 壊れた meta・塊は空から始める。入力の配列は変えない', () => {
  const chunk = entries(2);
  const p = T.planAppend({ meta: { c: -5 }, chunk: 'oops', entries: entries(1) });
  assert.deepStrictEqual(p.meta, { c: 0 });
  assert.strictEqual(T.planAppend({ meta: 'x', chunk, entries: entries(1) }).meta.c, 0);
  assert.strictEqual(chunk.length, 2);
  assert.deepStrictEqual(T.planAppend({ meta: { c: 0 }, chunk: [], entries: [] }).writes, []);
});

test('collectLog: 古い順に集め、壊れた塊と不正な行は飛ばす', () => {
  const store = {
    2: entries(2, 100),
    3: 'broken',
    4: [...entries(1, 200), null, { nope: 1 }, ...entries(1, 201)],
  };
  const out = T.collectLog({ meta: { c: 4 }, readChunk: i => store[i] ?? null, maxChunks: 3 });
  assert.deepStrictEqual(out.map(e => e.t), [100, 101, 200, 201]);
  assert.deepStrictEqual(T.collectLog({ meta: null, readChunk: () => null }), []);
});

test('bumpUsage: 知っている機能だけ数え、回数と最終日を持つ。元は変えない', () => {
  const u0 = {};
  const u1 = T.bumpUsage(u0, 'reader', '2026-12-08');
  const u2 = T.bumpUsage(u1, 'reader', '2026-12-09');
  assert.deepStrictEqual(u2, { reader: { n: 2, last: '2026-12-09' } });
  assert.deepStrictEqual(u0, {});
  assert.deepStrictEqual(T.bumpUsage(u2, 'not-a-feature', '2026-12-09'), u2);
  assert.deepStrictEqual(T.bumpUsage(null, 'graph', '2026-12-08'), { graph: { n: 1, last: '2026-12-08' } });
  assert.deepStrictEqual(T.bumpUsage({ reader: { n: 'x', last: 5 } }, 'reader', '2026-12-08'), { reader: { n: 1, last: '2026-12-08' } });
});

test('makeDiagEvent: URL は消し、ファイルは名前だけ、メッセージは 200 字まで', () => {
  const ev = T.makeDiagEvent({ now: 1765180800999, kind: 'error', message: 'Failed https://example.com/a?token=abc to load ' + 'x'.repeat(300), file: 'https://h.example/js/home.js?v=3', line: 42 });
  assert.strictEqual(ev.t, 1765180800);
  assert.strictEqual(ev.k, 'error');
  assert.ok(!ev.m.includes('example.com'));
  assert.ok(ev.m.includes('<url>'));
  assert.ok(ev.m.length <= 200);
  assert.strictEqual(ev.f, 'home.js');
  assert.strictEqual(ev.l, 42);
  assert.strictEqual(T.makeDiagEvent({ now: 1, kind: 'weird', message: 'a' }), null);
  assert.deepStrictEqual(T.makeDiagEvent({ now: 5000, kind: 'save', message: 'toeic_word_stats' }), { t: 5, k: 'save', m: 'toeic_word_stats' });
});

test('pushDiag: 新しいものを後ろに足し、50 件を超えたら古いものから捨てる。flush の集計は残る', () => {
  let d = T.noteFlush(T.normalizeDiag(null), 2.46);
  for (let i = 0; i < 60; i++) d = T.pushDiag(d, { t: i, k: 'error', m: 'm' + i });
  assert.strictEqual(d.e.length, 50);
  assert.strictEqual(d.e[0].m, 'm10');
  assert.strictEqual(d.e[49].m, 'm59');
  assert.deepStrictEqual(d.f, { n: 1, s: 2.5, x: 2.5 });
});

test('noteFlush: 回数・合計・最大を持つ（直近の遅さを後から見られる）', () => {
  let d = T.normalizeDiag({ e: [], f: { n: 2, s: 3, x: 2 } });
  d = T.noteFlush(d, 1);
  d = T.noteFlush(d, 7.04);
  assert.deepStrictEqual(d.f, { n: 4, s: 11, x: 7 });
  assert.deepStrictEqual(T.noteFlush(d, NaN).f, d.f);
});

test('normalizeDiag: 壊れた値は空に戻す', () => {
  assert.deepStrictEqual(T.normalizeDiag('x'), { e: [], f: { n: 0, s: 0, x: 0 } });
  assert.deepStrictEqual(T.normalizeDiag({ e: 'x', f: 5 }), { e: [], f: { n: 0, s: 0, x: 0 } });
});
