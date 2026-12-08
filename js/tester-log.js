// テスターレポートの記録（この端末の中だけ。外には出ない）。書き出し（フェーズ 2）はまだ無い。
// 設計: docs/superpowers/specs/2026-12-08-tester-report-design.md。純粋ロジックは src/tester-report.js。
// 記録は 3 つ: 解答ログ（200 件ずつの塊に分けて持つ）・機能の利用回数・不具合の兆候。
// 守ること: 学習記録ではないので saveJSON（failedSaveKeys）に乗せず、localStorage を直接書いて、失敗しても学習は止めない。
//   バックアップ・同期・別タブへの反映の対象外（RECORD_KEYS / EXTRA_KEYS / CROSS_TAB_KEYS に足さない）。
//   1 回答ごとには書かず、20 件たまったとき・タブを離れたとき・閉じるときにまとめて書く（今の塊だけを書き直す）。
// js/util.js の次に読み込む（ほかの js が呼ぶので、先に定義しておく）。

const TESTER_LOG_META_KEY = 'toeic_alog_meta_v1';       // 今の塊の番号 { c }
const TESTER_LOG_CHUNK_PREFIX = 'toeic_alog_v1_';       // 解答ログの塊。続きに塊の番号が付く
const TESTER_USAGE_KEY = 'toeic_usage_v1';              // 機能ごとの { n: 回数, last: 最終日 }
const TESTER_DIAG_KEY = 'toeic_diag_v1';                // 不具合の兆候 { e: [...], f: 書き込みの所要時間の集計 }
const TESTER_LOG_OFF_KEY = 'toeic_tester_log_off_v1';   // '1' なら記録しない（フェーズ 2 の設定画面で切り替える）
const TESTER_LOG_FLUSH_EVERY = 20;
const TESTER_DIAG_PAGE_LIMIT = 20;                      // 1 回の表示で残す不具合の兆候の上限（エラーが続いても書き続けない）

const TesterLog = (() => {
  let pending = [];          // まだ書いていない解答（メモリだけ）
  let pendingUsage = {};     // まだ書いていない機能の利用回数 { 機能: { n, last } }（メモリだけ）
  let chosenNow;             // 直前に選んだ文法の選択肢（handleGrammarAnswer が教える）
  let stopped = false;       // 書けなかったら、この表示のあいだは記録を止める
  let diagCount = 0;
  const seenSaveKeys = new Set();
  let enabled = true;
  try { enabled = localStorage.getItem(TESTER_LOG_OFF_KEY) !== '1'; } catch (e) { /* 読めなければ記録する */ }

  function readJSON(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function dateStr() {
    return typeof localDateStr === 'function' ? localDateStr() : new Date().toISOString().slice(0, 10);
  }

  // 1 回分を書く。容量不足などで投げることがある
  function writeBatch(batch) {
    const meta = StudyCore.normalizeLogMeta(readJSON(TESTER_LOG_META_KEY));
    const chunk = readJSON(TESTER_LOG_CHUNK_PREFIX + meta.c);
    const plan = StudyCore.planAppend({ meta, chunk, entries: batch });
    plan.writes.forEach(w => localStorage.setItem(TESTER_LOG_CHUNK_PREFIX + w.index, JSON.stringify(w.entries)));
    localStorage.setItem(TESTER_LOG_META_KEY, JSON.stringify(plan.meta));
    plan.removes.forEach(i => localStorage.removeItem(TESTER_LOG_CHUNK_PREFIX + i));
  }

  // 容量が足りないとき、いちばん古い塊を 1 つ捨てて空きを作る
  function dropOldestChunk() {
    const last = StudyCore.normalizeLogMeta(readJSON(TESTER_LOG_META_KEY)).c;
    for (let i = Math.max(0, last - StudyCore.MAX_CHUNKS + 1); i < last; i++) {
      if (localStorage.getItem(TESTER_LOG_CHUNK_PREFIX + i) !== null) {
        localStorage.removeItem(TESTER_LOG_CHUNK_PREFIX + i);
        return;
      }
    }
  }

  function updateDiag(change) {
    try {
      localStorage.setItem(TESTER_DIAG_KEY, JSON.stringify(change(StudyCore.normalizeDiag(readJSON(TESTER_DIAG_KEY)))));
    } catch (e) { /* 書けなくても学習は続ける */ }
  }

  // メモリに溜めた機能の利用回数を書く（開く操作のたびには書かない。約束事 16・18）
  function flushUsage() {
    const items = Object.entries(pendingUsage);
    pendingUsage = {};
    if (items.length === 0 || !enabled) return;
    try {
      let usage = readJSON(TESTER_USAGE_KEY);
      items.forEach(([feature, v]) => {
        for (let i = 0; i < v.n; i++) usage = StudyCore.bumpUsage(usage, feature, v.last);
      });
      localStorage.setItem(TESTER_USAGE_KEY, JSON.stringify(StudyCore.normalizeUsage(usage)));
    } catch (e) { /* 書けなくても学習は続ける */ }
  }

  function flush() {
    flushUsage();
    flushAnswers();
  }

  function flushAnswers() {
    if (pending.length === 0) return;
    const batch = pending;
    pending = [];
    if (!enabled || stopped) return;
    const t0 = performance.now();
    try {
      try {
        writeBatch(batch);
      } catch (e) {
        dropOldestChunk();
        writeBatch(batch);
      }
    } catch (e) {
      stopped = true; // それでも書けないなら、この表示のあいだは記録を止める
      return;
    }
    const ms = performance.now() - t0;
    updateDiag(d => StudyCore.noteFlush(d, ms));
  }

  // 1 回答を記録する。item は単語（{ w }）か文法の問題（{ id }）。sec は home.js が測った秒数
  function noteAnswer(kind, item, ok, sec) {
    try {
      if (!enabled || stopped || !item) return;
      const info = { now: Date.now(), kind, ok, sec };
      if (kind === 'vocab') {
        info.key = item.w;
        info.mode = state.mode;
        info.format = state.mode === 'flash' ? 'flash' : state.mode === 'type' ? 'type' : 'choice';
        if (info.format === 'choice') {
          const log = state.wordLog && state.wordLog[state.currentIndex];
          if (log && log.dk) info.chosen = -1;
          else if (log && Array.isArray(log.opts) && log.sel >= 0 && log.opts[log.sel]) info.chosen = log.opts[log.sel].w;
        }
      } else {
        info.key = item.id;
        info.format = StudyCore.formatOf(item);
        if (info.format === 'choice' || info.format === 'fix') info.chosen = chosenNow;
      }
      chosenNow = undefined;
      info.source = typeof nearDrillActive === 'function' && nearDrillActive() ? 'near'
        : typeof todayDrillActive === 'function' && todayDrillActive() ? 'today' : 'normal';
      const entry = StudyCore.makeAnswerEntry(info);
      if (!entry) return;
      pending.push(entry);
      if (pending.length >= TESTER_LOG_FLUSH_EVERY) flush();
    } catch (e) { /* 記録のために学習を止めない */ }
  }

  // 文法の選択肢を選んだ（番号）／わからない（-1）。回答の記録の直前に教える
  function setChosen(value) {
    chosenNow = Number.isInteger(value) ? value : undefined;
  }

  // 機能を 1 回数える。メモリに溜めるだけで、書くのは flush（20 件ごと・タブを離れるとき・閉じるとき）
  function bump(feature) {
    try {
      if (!enabled || !StudyCore.USAGE_FEATURES.includes(feature)) return;
      const cur = pendingUsage[feature] || { n: 0, last: '' };
      pendingUsage[feature] = { n: cur.n + 1, last: dateStr() };
    } catch (e) { /* 数えられなくても続ける */ }
  }

  // 不具合の兆候を残す
  function noteDiag(kind, message, file, line) {
    try {
      if (!enabled || diagCount >= TESTER_DIAG_PAGE_LIMIT) return;
      const ev = StudyCore.makeDiagEvent({ now: Date.now(), kind, message, file, line });
      if (!ev) return;
      diagCount += 1;
      updateDiag(d => StudyCore.pushDiag(d, ev));
    } catch (e) { /* 残せなくても続ける */ }
  }

  // 残っている解答ログを古い順に読む（書き出しとテスト用。書いていない分も含める）
  function readAll() {
    const meta = StudyCore.normalizeLogMeta(readJSON(TESTER_LOG_META_KEY));
    const stored = StudyCore.collectLog({ meta, readChunk: i => readJSON(TESTER_LOG_CHUNK_PREFIX + i) });
    return [...stored, ...pending];
  }

  function setEnabled(on) {
    enabled = !!on;
    if (!enabled) { pending = []; pendingUsage = {}; }
    try {
      if (enabled) localStorage.removeItem(TESTER_LOG_OFF_KEY);
      else localStorage.setItem(TESTER_LOG_OFF_KEY, '1');
    } catch (e) { /* 覚えられなくても、この表示のあいだは有効 */ }
  }

  // 端末の外には出ないが、保存の失敗は「記録が残っていない」ことなので、兆候として覚える（同じキーは 1 回だけ）
  if (typeof onStorageSaveFailed === 'function') {
    onStorageSaveFailed(key => {
      if (seenSaveKeys.has(key)) return;
      seenSaveKeys.add(key);
      noteDiag('save', key);
    });
  }
  window.addEventListener('error', e => {
    if (e && e.message) noteDiag('error', e.message, e.filename, e.lineno);
  });
  window.addEventListener('unhandledrejection', e => {
    const r = e && e.reason;
    noteDiag('rejection', r && r.message ? r.message : String(r));
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  window.addEventListener('pagehide', flush);

  return { noteAnswer, setChosen, bump, noteDiag, flush, readAll, setEnabled, isEnabled: () => enabled, pendingCount: () => pending.length };
})();
