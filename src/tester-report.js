// テスターレポート（改善用の記録）の純粋ロジック。DOM にも localStorage にも触れない。
// ブラウザでは StudyCore.*、node では require で使う。
// 設計: docs/superpowers/specs/2026-12-08-tester-report-design.md
// 記録は「解答ログ」（塊に分けて持つ）・「機能の利用回数」・「不具合の兆候」の 3 つ。
// どれも学習記録ではないので、保存と読み込み（js/tester-log.js）は、壊れた値を捨てて空から始めてよい。
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root.StudyCore = root.StudyCore || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  const CHUNK_SIZE = 200;   // 1 つの塊の件数。20 件ごとの書き込みで書き直すのは今の塊だけ（約 12KB）
  const MAX_CHUNKS = 15;    // 残す塊の数。200 × 15 = 最新 3000 件（約 170KB）
  const MAX_DIAG = 50;      // 不具合の兆候として残す件数
  const MAX_SEC = 120;      // 秒数の上限（放置で膨らまないように）
  const MAX_TEXT = 60;      // 問題の鍵・選んだ語の長さの上限
  const MAX_MESSAGE = 200;  // エラーメッセージの長さの上限

  const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const toIndex = v => (Number.isInteger(v) && v >= 0 ? v : 0);
  const round1 = n => Math.round(n * 10) / 10;

  // 形式の名前 → 記録の 1 文字。単語は choice / flash / type、文法は choice / order / input / fix
  const FORMAT_CODES = {
    vocab: { choice: 'c', flash: 'f', type: 't' },
    grammar: { choice: 'c', order: 'o', input: 'i', fix: 'x' },
  };
  const KIND_CODES = { vocab: 'v', grammar: 'g' };
  const SOURCE_CODES = { normal: 'n', near: 'b', today: 't' };

  // ---- 解答ログ ----

  // 1 回答を、小さな記録 1 件にする。材料が不正なら null（記録のために学習を止めない）
  // 形: { t: 秒, k: 'v'|'g', i: 問題の鍵, f: 形式, m?: 単語のモード, o: 0|1, x?: 選んだ選択肢, d?: 秒数, r: 出題元 }
  // x は、4 択なら選んだ選択肢（単語は語、文法は番号）。わからないは -1。整序・記述・フラッシュなどは持たない
  function makeAnswerEntry(input) {
    if (!isObject(input)) return null;
    const kind = KIND_CODES[input.kind] ? input.kind : null;
    if (!kind) return null;
    const f = FORMAT_CODES[kind][input.format];
    if (!f) return null;
    if (!Number.isFinite(input.now)) return null;
    const key = input.key;
    let i;
    if (typeof key === 'string' && key) i = key.slice(0, MAX_TEXT);
    else if (Number.isFinite(key)) i = key;
    else return null;

    const entry = { t: Math.floor(input.now / 1000), k: KIND_CODES[kind], i, f };
    if (kind === 'vocab' && typeof input.mode === 'string' && input.mode) entry.m = input.mode.slice(0, 16);
    entry.o = input.ok ? 1 : 0;
    const c = input.chosen;
    if (Number.isInteger(c)) entry.x = c;
    else if (typeof c === 'string' && c) entry.x = c.slice(0, MAX_TEXT);
    if (Number.isFinite(input.sec)) entry.d = round1(Math.min(MAX_SEC, Math.max(0, input.sec)));
    entry.r = SOURCE_CODES[input.source] || 'n';
    return entry;
  }

  const isEntry = e => isObject(e) && Number.isFinite(e.t) && (e.k === 'v' || e.k === 'g');

  // 塊の位置（meta）を整える。meta は { c: 今の塊の番号 }
  function normalizeLogMeta(raw) {
    return { c: isObject(raw) ? toIndex(raw.c) : 0 };
  }

  // 新しい記録を足すときの書き込み計画。今の塊に足し、満杯なら次の塊へ進み、古い塊を消す。
  // 返す値: { meta: 新しい meta, writes: [{ index, entries }]（この順に書く）, removes: [消す塊の番号] }。入力の配列は変えない
  function planAppend({ meta, chunk, entries, chunkSize = CHUNK_SIZE, maxChunks = MAX_CHUNKS } = {}) {
    const start = normalizeLogMeta(meta).c;
    const add = Array.isArray(entries) ? entries.filter(isEntry) : [];
    if (add.length === 0) return { meta: { c: start }, writes: [], removes: [] };
    let index = start;
    let current = Array.isArray(chunk) ? chunk.filter(isEntry) : [];
    const writes = [];
    const removes = [];
    let changed = false; // 満杯の塊に足すだけのときは、その塊を書き直さない
    for (const e of add) {
      if (current.length >= chunkSize) {
        if (changed) writes.push({ index, entries: current });
        index += 1;
        current = [];
        changed = false;
        if (index - maxChunks >= 0) removes.push(index - maxChunks);
      }
      current.push(e);
      changed = true;
    }
    writes.push({ index, entries: current });
    return { meta: { c: index }, writes, removes };
  }

  // 残っている塊を古い順に集める。壊れた塊・不正な行は飛ばす。readChunk(index) は配列か null を返す
  function collectLog({ meta, readChunk, maxChunks = MAX_CHUNKS } = {}) {
    const last = normalizeLogMeta(meta).c;
    const out = [];
    for (let i = Math.max(0, last - maxChunks + 1); i <= last; i++) {
      let chunk = null;
      try { chunk = readChunk(i); } catch (e) { chunk = null; }
      if (Array.isArray(chunk)) out.push(...chunk.filter(isEntry));
    }
    return out;
  }

  // ---- 機能の利用 ----

  // 数える機能の一覧（これ以外は数えない。端末の外に出る名前を固定するため）
  const USAGE_FEATURES = [
    'reader', 'notation', 'graph', 'radar', 'review', 'today', 'near',
    'filter', 'backup', 'sync', 'reload_elsewhere',
  ];

  function normalizeUsage(raw) {
    const out = {};
    if (!isObject(raw)) return out;
    USAGE_FEATURES.forEach(name => {
      const v = raw[name];
      if (isObject(v) && Number.isInteger(v.n) && v.n > 0) out[name] = { n: v.n, last: typeof v.last === 'string' ? v.last : '' };
    });
    return out;
  }

  // 機能を 1 回数える。知らない機能は数えない。元の値は変えず、新しい値を返す
  function bumpUsage(usage, feature, dateStr) {
    const cur = normalizeUsage(usage);
    if (!USAGE_FEATURES.includes(feature)) return cur;
    const n = cur[feature] ? cur[feature].n : 0;
    return { ...cur, [feature]: { n: n + 1, last: typeof dateStr === 'string' ? dateStr : '' } };
  }

  // ---- 不具合の兆候 ----

  const DIAG_KINDS = ['error', 'rejection', 'save'];

  function normalizeDiag(raw) {
    const e = isObject(raw) && Array.isArray(raw.e) ? raw.e.filter(x => isObject(x) && Number.isFinite(x.t) && DIAG_KINDS.includes(x.k)).slice(-MAX_DIAG) : [];
    const f = isObject(raw) && isObject(raw.f) ? raw.f : {};
    return {
      e,
      f: {
        n: Number.isInteger(f.n) && f.n > 0 ? f.n : 0,
        s: Number.isFinite(f.s) && f.s > 0 ? f.s : 0,
        x: Number.isFinite(f.x) && f.x > 0 ? f.x : 0,
      },
    };
  }

  // URL（トークンなどが付きうる）は消し、ファイルは名前だけにして、端末や利用者を特定する材料を減らす
  function makeDiagEvent({ now, kind, message, file, line } = {}) {
    if (!Number.isFinite(now) || !DIAG_KINDS.includes(kind)) return null;
    const m = String(message == null ? '' : message).replace(/https?:\/\/\S+/g, '<url>').slice(0, MAX_MESSAGE);
    const ev = { t: Math.floor(now / 1000), k: kind, m };
    if (typeof file === 'string' && file) {
      const name = file.split('?')[0].split('#')[0].split('/').pop();
      if (name) ev.f = name.slice(0, 40);
    }
    if (Number.isInteger(line) && line >= 0) ev.l = line;
    return ev;
  }

  function pushDiag(diag, ev) {
    const d = normalizeDiag(diag);
    if (!isObject(ev)) return d;
    return { e: [...d.e, ev].slice(-MAX_DIAG), f: d.f };
  }

  // 解答ログの書き込み（フラッシュ）にかかった時間を、回数・合計・最大で持つ。実機での重さを後から確かめるため
  function noteFlush(diag, ms) {
    const d = normalizeDiag(diag);
    if (!Number.isFinite(ms) || ms < 0) return d;
    const v = round1(ms);
    return { e: d.e, f: { n: d.f.n + 1, s: round1(d.f.s + v), x: Math.max(d.f.x, v) } };
  }

  return {
    CHUNK_SIZE, MAX_CHUNKS, MAX_DIAG, USAGE_FEATURES,
    makeAnswerEntry, normalizeLogMeta, planAppend, collectLog,
    normalizeUsage, bumpUsage, normalizeDiag, makeDiagEvent, pushDiag, noteFlush,
  };
});
