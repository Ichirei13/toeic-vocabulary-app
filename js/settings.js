// ==================== 設定・進み具合の保存 ====================
// 絞り込みやモードと、出題中の問題の並び・何問目か・正答数を保存し、開き直しても続きから始める

const SETTINGS_KEY = 'toeic_settings';
const SESSION_KEY = 'toeic_session';
// グラフの「近い問題を解く」の続き。この端末だけに置く（バックアップ・同期・別のタブへの反映の対象にしない。
// RECORD_KEYS / EXTRA_KEYS / CROSS_TAB_KEYS に足さないこと）。中身は { ids, index, score, answered, label }
const NEAR_DRILL_KEY = 'toeic_near_drill_v1';
// 「今日の復習」の計画と進み具合（src/today-review.js の計画の形）。近い問題と同じく、この端末だけに置く
// （RECORD_KEYS / EXTRA_KEYS / CROSS_TAB_KEYS に足さないこと。学習記録ではないので saveJSON にも乗せない）
const TODAY_DRILL_KEY = 'toeic_today_drill_v1';
// 出題中の並びは、単語を RAW_WORDS の番号、文法を問題の id で保存する。戻すときの逆引き用
const WORD_INDEX = new Map(RAW_WORDS.map((w, i) => [w, i]));
const GRAMMAR_BY_ID = new Map(RAW_GRAMMAR.map(g => [g.id, g]));
// 見出し語から単語を引く索引。見出し語は daily と TEPPAN で重複するので、先頭の1件を残す
// （RAW_WORDS.find(x => x.w === 見出し語) と同じ結果。リストの描画で件数ぶん find を繰り返さないための索引）
const WORD_BY_HEADWORD = new Map();
RAW_WORDS.forEach(w => { if (!WORD_BY_HEADWORD.has(w.w)) WORD_BY_HEADWORD.set(w.w, w); });

// 保存する設定。ここに足したキーは restoreSettings で検証して戻すこと（保存値は信用しない）
function settingsSnapshot() {
  const keys = ['app', 'mode', 'sourceFilter', 'rangeFilter', 'dateFilter', 'posFilter', 'weakFilter',
                'grammarBook', 'grammarChapter', 'grammarWeakFilter', 'grammarRule', 'grammarLabel', 'vocabLabel', 'lastLabelId', 'weakSort',
                'wordbookRed', 'wordbookTest', 'weakReviewMode', 'weakIntervalDays', 'weakGraduateStreak'];
  // 文法の本は、0・1 冊のときは前の版と同じ 'all' / 本の id で書く（grammarBook）。2 冊以上のときだけ grammarBooks（配列）も書く。
  // 文法テーマ・問題の形式も、選んでいるときだけ書く（使っていないあいだは前の版と同じ中身にして、無駄な書き込みをしない）
  const snapshot = Object.fromEntries(keys.map(k => [k, k === 'grammarBook' ? grammarBookKey() : state[k]]));
  if (state.grammarBooks.length >= 2) snapshot.grammarBooks = state.grammarBooks.slice();
  if (state.grammarConcepts.length) snapshot.grammarConcepts = state.grammarConcepts.slice();
  if (state.grammarFormats.length) snapshot.grammarFormats = state.grammarFormats.slice();
  // 出題順は、教材順にしたときだけ書く（シャッフルのままなら前の版と同じ中身にして、無駄な書き込みをしない）
  ['vocabOrder', 'grammarOrder'].forEach(k => { if (state[k] === 'book') snapshot[k] = 'book'; });
  if (state.highlightColor && state.highlightColor !== 'y') snapshot.highlightColor = state.highlightColor;
  return snapshot;
}

function saveSettings() {
  saveJSON(SETTINGS_KEY, settingsSnapshot());
}

// 保存された値のうち、今のデータで有効なものだけを state に戻す
function restoreSettings() {
  const saved = loadJSON(SETTINGS_KEY, {});
  const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
  state.app = pick(saved.app, ['vocab', 'grammar'], 'vocab');
  state.mode = pick(saved.mode, ['e2j', 'j2e', 'flash', 'type'], 'e2j');
  state.sourceFilter = pick(saved.sourceFilter, ['all', 'daily', 'teppan'], 'all');
  // 範囲・品詞・章は複数選択。前のバージョンは1つだけ（範囲は {start,end}、品詞は文字列、章は番号）で保存していたので、それも読める
  const savedRanges = Array.isArray(saved.rangeFilter) ? saved.rangeFilter : (saved.rangeFilter ? [saved.rangeFilter] : []);
  state.rangeFilter = TEPPAN_RANGES
    .filter(r => savedRanges.some(x => x && x.start === r.start && x.end === r.end))
    .map(r => ({ start: r.start, end: r.end }));
  state.dateFilter = Array.isArray(saved.dateFilter) ? saved.dateFilter.filter(d => DATES.includes(d)) : [];
  const savedPos = Array.isArray(saved.posFilter) ? saved.posFilter : [saved.posFilter];
  state.posFilter = POS_FILTERS.filter(p => savedPos.includes(p));
  state.weakFilter = pick(saved.weakFilter, ['all', 'weak_unlearned', 'weak_only', 'due'], 'weak_unlearned');

  // 既存ユーザー向けマイグレーション: 過去バージョンで 'all' のままだったユーザーも初回一度だけ 'weak_unlearned' に引き上げる
  const DEFAULT_UNLEARNED_KEY = 'toeic_default_unlearned_migrated_v2';
  try {
    if (!localStorage.getItem(DEFAULT_UNLEARNED_KEY)) {
      if (state.weakFilter === 'all') {
        state.weakFilter = 'weak_unlearned';
      }
      localStorage.setItem(DEFAULT_UNLEARNED_KEY, 'true');
      saveSettings();
    }
  } catch(e) {}
  // 本は配列（複数選択）。前のバージョンは 'all' または本の id の文字列（grammarBook）で保存していたので、それも読める
  state.grammarBooks = StudyCore.normalizeBooks(saved.grammarBooks, saved.grammarBook, GRAMMAR_BOOK_IDS);
  // 章は「本:章」の配列。前のバージョンは番号1つだけだったので、本が決まっているときはその本の章として読む。
  // 本を選んでいるときは、その本の章だけ残す（選んでいない本の章は出題に合わないため）
  const savedChapters = Array.isArray(saved.grammarChapter) ? saved.grammarChapter
    : (Number.isInteger(saved.grammarChapter) && grammarBookKey() !== 'all' ? [`${grammarBookKey()}:${saved.grammarChapter}`] : []);
  state.grammarChapter = StudyCore.pruneChapters(
    getGrammarChaptersList('all').map(c => c.key).filter(k => k !== 'all' && savedChapters.includes(k)), state.grammarBooks);
  const conceptNames = typeof GRAMMAR_CONCEPTS !== 'undefined' ? GRAMMAR_CONCEPTS.names : [];
  state.grammarConcepts = Array.isArray(saved.grammarConcepts) ? conceptNames.filter(n => saved.grammarConcepts.includes(n)) : [];
  state.grammarFormats = Array.isArray(saved.grammarFormats) ? StudyCore.FORMATS.filter(f => saved.grammarFormats.includes(f)) : [];
  state.grammarRule = KIN_RULES.some(r => r.number === saved.grammarRule) ? saved.grammarRule : null;
  // ラベルは、今あるラベルの ID（文法は蛍光ペン専用ラベルも含む）のときだけ戻す
  const labelIds = StudyCore.activeLabels(state.labels).map(l => l.id);
  state.grammarLabel = (labelIds.includes(saved.grammarLabel) || StudyCore.isHighlightLabelId(saved.grammarLabel))
    ? saved.grammarLabel : null;
  ['vocabLabel', 'lastLabelId'].forEach(k => { state[k] = labelIds.includes(saved[k]) ? saved[k] : null; });
  state.highlightColor = pick(saved.highlightColor, ['y', 'p', 'b'], 'y');
  state.grammarWeakFilter = pick(saved.grammarWeakFilter, ['all', 'weak_unlearned', 'weak_only', 'due'], 'all');
  state.vocabOrder = pick(saved.vocabOrder, POOL_ORDERS, 'shuffle');
  state.grammarOrder = pick(saved.grammarOrder, POOL_ORDERS, 'shuffle');
  state.weakSort = pick(saved.weakSort, ['new', 'old', 'due', 'order'], 'new');
  state.weakReviewMode = pick(saved.weakReviewMode, ['immediate', 'interval'], 'interval');
  state.weakIntervalDays = Number.isInteger(saved.weakIntervalDays) && saved.weakIntervalDays > 0 ? saved.weakIntervalDays : 1;
  state.weakGraduateStreak = Number.isInteger(saved.weakGraduateStreak) && saved.weakGraduateStreak > 0 ? saved.weakGraduateStreak : 2;
  // 単語帳PDFのオプション。真偽値でなければオン
  const wordbook = StudyCore.normalizeOptions({ red: saved.wordbookRed, test: saved.wordbookTest });
  state.wordbookRed = wordbook.red;
  state.wordbookTest = wordbook.test;
}

// 今の絞り込みを表す値。保存した出題順はこれが一致するときだけ使う（データが増減したときも作り直す）
function sessionSignature(app) {
  return JSON.stringify(app === 'grammar'
    ? [RAW_GRAMMAR.length, StudyCore.bookSig(state.grammarBooks), state.grammarChapter, state.grammarRule, state.grammarWeakFilter,
       ...(state.grammarLabel ? ['label', state.grammarLabel] : []), // ラベルを使わないときは今までと同じ値（保存済みの続きを使える）
       ...(state.grammarConcepts.length ? ['concept', ...state.grammarConcepts] : []), // 文法テーマ・形式も、使わないときは同じ値
       ...(state.grammarFormats.length ? ['format', ...state.grammarFormats] : []),
       ...(state.grammarOrder === 'book' ? ['order', 'book'] : [])] // シャッフルのときは今までと同じ値。並び順を変えたら出題し直す
    : [RAW_WORDS.length, state.sourceFilter, state.rangeFilter, state.dateFilter, state.posFilter, state.weakFilter,
       ...(state.weakFilter !== 'all' ? [state.mode] : []), // 苦手で絞るときは出題範囲がモードで変わる
       ...(state.vocabLabel ? ['label', state.vocabLabel] : []),
       ...(state.vocabOrder === 'book' ? ['order', 'book'] : [])]);
}

// 保存先 SESSION_KEY は { vocab, grammar } の2枠。今の app の枠だけ書き換え、もう片方は残す。
// 本ごとの続きは home.js の saveBookSessionSnapshot が別に持つ（同じ形）
function sessionSnapshot() {
  const sessions = loadJSON(SESSION_KEY, {});
  // 近い問題・今日の復習の出題中は、通常の続きを書き換えない（保存済みのものをそのまま返す。バックアップにも通常の続きが入る）
  if (customDrillActive()) return sessions;
  // 回答済みの問題は開き直したときに出し直さないよう、次の問題から再開する
  if (state.app === 'grammar') {
    sessions.grammar = {
      sig: sessionSignature('grammar'),
      pool: state.grammarPool.map(g => g.id),
      index: Math.min(state.currentGrammarIndex + (state.grammarAnswered ? 1 : 0), state.grammarPool.length),
      score: state.grammarScore,
      answered: state.grammarAnsweredCount,
    };
  } else {
    sessions.vocab = {
      sig: sessionSignature('vocab'),
      pool: state.pool.map(w => WORD_INDEX.get(w)),
      index: Math.min(state.currentIndex + (state.answered ? 1 : 0), state.pool.length),
      score: state.score,
      answered: state.answeredCount,
    };
  }
  return sessions;
}

function saveSession() {
  // 近い問題・今日の復習の出題中は、通常の続き（SESSION_KEY）に触れず、専用のキーにだけ保存する
  if (nearDrillActive()) { saveNearDrill(); return; }
  if (todayDrillActive()) { saveTodayDrill(); return; }
  saveJSON(SESSION_KEY, sessionSnapshot());
}

function nearDrillActive() {
  return state.app === 'grammar' && !!state.nearDrill;
}

// ---- 今日の復習の出題（js/today-drill.js が始める。ここは保存・復元と、通常の続きとの切り分け） ----
// 出題中の状態は state.todayDrill（計画。block が今のブロック）に持ち、今の問題の並びと位置は単語・文法の state が持つ

function todayDateString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// 今のブロックの種類（'vocab' | 'grammar'）。出題中でなければ null
function todayDrillKind() {
  const p = state.todayDrill;
  return p && p.blocks && p.blocks[p.block] ? p.blocks[p.block].kind : null;
}

// 今、画面が今日の復習のブロックを出しているか（ブロックの種類と今のアプリが同じときだけ。別のアプリを開いているあいだは通常の出題）
function todayDrillActive() {
  return !!state.todayDrill && state.app === todayDrillKind();
}

// 通常の出題の続き（SESSION_KEY・本ごとの続き）に触れてはいけない出題中か
function customDrillActive() {
  return nearDrillActive() || todayDrillActive();
}

function saveTodayDrill() {
  const p = state.todayDrill;
  if (!p) return;
  // 回答済みの問題は開き直したときに出し直さないよう、次の問題から再開する（通常の続きと同じ）
  if (todayDrillKind() === 'grammar') {
    p.index = Math.min(state.currentGrammarIndex + (state.grammarAnswered ? 1 : 0), state.grammarPool.length);
    p.score = state.grammarScore;
    p.answered = state.grammarAnsweredCount;
  } else {
    p.index = Math.min(state.currentIndex + (state.answered ? 1 : 0), state.pool.length);
    p.score = state.score;
    p.answered = state.answeredCount;
  }
  writeTodayDrill(p);
}

// 学習記録ではないので saveJSON（failedSaveKeys）に乗せない。書けなくても学習は止めない
function writeTodayDrill(plan) {
  try { localStorage.setItem(TODAY_DRILL_KEY, JSON.stringify(plan)); } catch (e) { /* 書けなければ、再開できないだけ */ }
}

// 今日の復習をやめる（メモリの計画と、保存した計画の両方を消す）。出題そのものは呼び出し側が入れ替える
function clearTodayDrill() {
  state.todayDrill = null;
  try { localStorage.removeItem(TODAY_DRILL_KEY); } catch (e) { /* 消せなくても、次に読むときに形を確かめる */ }
}

// 通常の出題に戻る経路から呼ぶ。今のブロックがこのアプリのものなら、今日の復習は終わり（別のアプリのブロックは残す）
function clearTodayDrillFor(app) {
  if (todayDrillKind() === app) clearTodayDrill();
}

// 保存した計画が今のデータで使えるか
function isKnownTodayKey(kind, key) {
  return kind === 'grammar' ? GRAMMAR_BY_ID.has(key) : !!RAW_WORDS[key];
}

// 保存した今日の復習の続きを読み、app のブロックなら出題に戻して true。
// 別のアプリのブロックのときは、計画だけをメモリに戻して false（通常の出題のまま）。壊れている・古い・解き終えているときは消して false
function restoreTodayDrill(app) {
  let raw = null;
  try { raw = localStorage.getItem(TODAY_DRILL_KEY); } catch (e) { return false; }
  if (raw === null) return false;
  let parsed = null;
  try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
  const plan = StudyCore.sanitizePlan(parsed, todayDateString(), isKnownTodayKey);
  if (!plan) { clearTodayDrill(); return false; }
  const block = plan.blocks[plan.block];
  if (block.kind !== app) { state.todayDrill = plan; return false; }
  if (block.kind === 'vocab' && state.mode !== block.mode) { clearTodayDrill(); return false; } // 解く途中でモードが変わった
  clearNearDrill(); // 近い問題と今日の復習が同時に残らないように
  resetReview();
  if (block.kind === 'grammar') {
    Object.assign(state, {
      grammarPool: block.keys.map(id => GRAMMAR_BY_ID.get(id)),
      currentGrammarIndex: plan.index, grammarScore: plan.score, grammarAnsweredCount: plan.answered,
    });
  } else {
    Object.assign(state, {
      pool: block.keys.map(k => RAW_WORDS[k]),
      currentIndex: plan.index, score: plan.score, answeredCount: plan.answered,
    });
  }
  state.todayDrill = plan;
  return true;
}

function saveNearDrill() {
  saveJSON(NEAR_DRILL_KEY, {
    ids: state.grammarPool.map(g => g.id),
    // 回答済みの問題は開き直したときに出し直さないよう、次の問題から再開する（通常の続きと同じ）
    index: Math.min(state.currentGrammarIndex + (state.grammarAnswered ? 1 : 0), state.grammarPool.length),
    score: state.grammarScore,
    answered: state.grammarAnsweredCount,
    label: state.nearDrill.label,
    kind: state.nearDrill.kind === 'theme' ? 'theme' : 'near', // 前の版で保存した続き（kind なし）は 'near' として読む
  });
}

// 近い問題の出題をやめる（メモリの印と、保存した続きの両方を消す）。出題そのものは呼び出し側が入れ替える
function clearNearDrill() {
  state.nearDrill = null;
  try { localStorage.removeItem(NEAR_DRILL_KEY); } catch (e) { /* 消せなくても、次に読むときに形を確かめる */ }
}

// 保存した近い問題の続きを戻せたら true。形が正しくない・解き終えている・問題が見つからないときは、消して false
function restoreNearDrill() {
  const saved = loadJSON(NEAR_DRILL_KEY, null);
  if (saved === null) {
    let raw = null;
    try { raw = localStorage.getItem(NEAR_DRILL_KEY); } catch (e) { /* 読めなければ何もしない */ }
    if (raw !== null) clearNearDrill(); // 中身があるのに読めない = 壊れている
    return false;
  }
  const ok = isPlainObject(saved) && Array.isArray(saved.ids);
  const pool = ok ? saved.ids.map(id => GRAMMAR_BY_ID.get(id)) : [];
  const index = ok && Number.isInteger(saved.index) ? saved.index : 0;
  if (!ok || pool.length === 0 || pool.some(x => !x) || index < 0 || index >= pool.length) { clearNearDrill(); return false; }
  resetReview();
  Object.assign(state, {
    grammarPool: pool,
    currentGrammarIndex: index,
    grammarScore: Number.isInteger(saved.score) ? saved.score : 0,
    grammarAnsweredCount: Number.isInteger(saved.answered) ? saved.answered : 0,
    nearDrill: { label: typeof saved.label === 'string' ? saved.label.slice(0, 60) : '', kind: saved.kind === 'theme' ? 'theme' : 'near' },
  });
  return true;
}

// 保存した続きを戻せたら true。絞り込みが変わっていたり、最後まで解き終えていたら false（新しく出題し直す）
function restoreSession(app) {
  const saved = loadJSON(SESSION_KEY, {})[app];
  if (!saved || saved.sig !== sessionSignature(app) || !Array.isArray(saved.pool)) return false;
  const pool = saved.pool.map(k => (app === 'grammar' ? GRAMMAR_BY_ID.get(k) : RAW_WORDS[k]));
  const index = Number.isInteger(saved.index) ? saved.index : 0;
  if (pool.length === 0 || pool.some(x => !x) || index < 0 || index >= pool.length) return false;
  const score = Number.isInteger(saved.score) ? saved.score : 0;
  const answered = Number.isInteger(saved.answered) ? saved.answered : 0;
  if (app === 'grammar') clearNearDrill(); // 通常の続きに戻すので、近い問題の出題は終わり
  clearTodayDrillFor(app); // 今日の復習のブロックも終わり（別のアプリのブロックは残す）
  resetReview();
  if (app === 'grammar') {
    Object.assign(state, { grammarPool: pool, currentGrammarIndex: index, grammarScore: score, grammarAnsweredCount: answered });
  } else {
    Object.assign(state, { pool, currentIndex: index, score, answeredCount: answered });
  }
  return true;
}

let activeSheetRender = null; // 今シートに出している画面の描画関数

function isSheetOpen() {
  return document.getElementById('bottom-sheet').classList.contains('open');
}

// バックアップ画面の「戻る」の行き先。'settings'（設定ページから開いた）か 'weak'（苦手リストから開いた）
let backupSource = 'settings';

// ==================== 下から出るシートの高さ（つまみを上下させて変える） ====================
// 高さはシートの種類（見出し）ごとに、容器に対する割合でこの端末だけに覚える。学習記録ではないので saveJSON（failedSaveKeys）に乗せず、
// 失敗しても無視する（既定の高さで開くだけ）。バックアップ・同期・別タブ再読込の対象外（RECORD_KEYS / EXTRA_KEYS / CROSS_TAB_KEYS に足さない）
const SHEET_HEIGHTS_KEY = 'toeic_sheet_heights_v1';
let activeSheetKey = '';

function readSheetHeights() {
  try {
    const v = JSON.parse(localStorage.getItem(SHEET_HEIGHTS_KEY));
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch (e) { return {}; }
}
function readSheetHeight(key) {
  return StudyCore.sheetHeightRatio(readSheetHeights(), key);
}
function writeSheetHeight(key, ratio) {
  if (!key) return;
  try { localStorage.setItem(SHEET_HEIGHTS_KEY, JSON.stringify(StudyCore.withSheetHeight(readSheetHeights(), key, ratio))); } catch (e) { /* 無視 */ }
}

// 覚えた高さがあればその割合で、なければ中身の高さ（最大は CSS の max-height）で開く
function applySheetHeight(sheet, key) {
  const r = readSheetHeight(key);
  sheet.style.height = r == null ? '' : `${(r * 100).toFixed(2)}%`;
  sheet.style.maxHeight = r == null ? '' : 'none';
}

// つまみ（.sheet-grab）を指やマウスで上下させる。離したところで止まり、その割合を覚える。
// 下限よりさらに引き下ろすか、素早く下へはじくと閉じる（計算は src/sheet-size.js）
function bindSheetDrag() {
  const sheet = document.getElementById('bottom-sheet');
  const grab = sheet && sheet.querySelector('.sheet-grab');
  if (!grab || typeof StudyCore === 'undefined' || typeof StudyCore.resolveSheetDrag !== 'function') return;
  let drag = null;
  const resolve = (e, velocity) => StudyCore.resolveSheetDrag({ startPx: drag.start, dyPx: e.clientY - drag.y0, containerPx: drag.box, velocity });
  grab.addEventListener('pointerdown', e => {
    if (e.button > 0 || !sheet.classList.contains('open')) return;
    const parent = sheet.parentElement;
    drag = { id: e.pointerId, y0: e.clientY, start: sheet.getBoundingClientRect().height, box: parent ? parent.getBoundingClientRect().height : 0, lastY: e.clientY, lastT: e.timeStamp, v: 0 };
    try { grab.setPointerCapture(e.pointerId); } catch (err) { /* 取れなくても動かせる */ }
    sheet.classList.add('is-dragging');
    e.preventDefault();
  });
  grab.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dt = e.timeStamp - drag.lastT;
    if (dt > 0) drag.v = (e.clientY - drag.lastY) / dt;
    drag.lastY = e.clientY;
    drag.lastT = e.timeStamp;
    sheet.style.maxHeight = 'none';
    sheet.style.height = `${resolve(e, 0).px}px`;
  });
  const finish = (e, cancelled) => {
    if (!drag || e.pointerId !== drag.id) return;
    // 離す直前に止めていたら、はじいたことにしない
    const velocity = e.timeStamp - drag.lastT > 100 ? 0 : drag.v;
    const moved = Math.abs(e.clientY - drag.y0);
    const r = resolve(e, velocity);
    drag = null;
    sheet.classList.remove('is-dragging');
    if (cancelled || moved < 4) { applySheetHeight(sheet, activeSheetKey); return; } // 動かしていなければ元のまま
    if (r.close) { applySheetHeight(sheet, activeSheetKey); closeSheet(); return; }
    sheet.style.height = `${(r.ratio * 100).toFixed(2)}%`;
    writeSheetHeight(activeSheetKey, r.ratio);
  };
  grab.addEventListener('pointerup', e => finish(e, false));
  grab.addEventListener('pointercancel', e => finish(e, true));
}
bindSheetDrag();

function closeSheet() {
  const sheet = document.getElementById('bottom-sheet');
  sheet.classList.remove('open');
  sheet.classList.remove('sheet-fixed-dark');
  document.getElementById('sheet-overlay').classList.remove('open');
}

function openFilterSheet() {
  TesterLog.bump('filter');
  if (typeof closeHighlightFloatingUI === 'function') closeHighlightFloatingUI();
  closeSheet();
  refreshFilterApplyLabel();
  const drawer = document.getElementById('filter-drawer');
  const toggle = document.getElementById('filter-toggle');
  if (drawer) drawer.classList.add('open');
  if (toggle) {
    toggle.classList.add('active');
    toggle.setAttribute('aria-expanded', 'true');
  }
  document.getElementById('sheet-overlay').classList.add('open');
}

function closeFilterSheet() {
  const drawer = document.getElementById('filter-drawer');
  const toggle = document.getElementById('filter-toggle');
  if (drawer) drawer.classList.remove('open');
  if (toggle) {
    toggle.classList.remove('active');
    toggle.setAttribute('aria-expanded', 'false');
  }
  // 暗幕（sheet-overlay）は絞り込みと下のシートで共用。シートが開いているなら残す
  const bottomSheet = document.getElementById('bottom-sheet');
  if (!bottomSheet || !bottomSheet.classList.contains('open')) {
    document.getElementById('sheet-overlay').classList.remove('open');
  }
}

function toggleFilterSheet() {
  const drawer = document.getElementById('filter-drawer');
  if (drawer && drawer.classList.contains('open')) {
    closeFilterSheet();
  } else {
    openFilterSheet();
  }
}

function handleOverlayClick() {
  closeSheet();
  closeFilterSheet();
}

// render は中身を #weak-list-content に描く関数（activeSheetRender に覚えて、あとで描き直せるようにする）。
// isFixedTheme が true なら、アプリのテーマに関わらず暗い固定配色（sheet-fixed-dark）で出す
function openSheet(title, render, isFixedTheme = false) {
  if (typeof closeHighlightFloatingUI === 'function') closeHighlightFloatingUI();
  closeFilterSheet();
  document.getElementById('sheet-title').innerText = title;
  activeSheetRender = render;
  const sheet = document.getElementById('bottom-sheet');
  if (isFixedTheme) {
    sheet.classList.add('sheet-fixed-dark');
  } else {
    sheet.classList.remove('sheet-fixed-dark');
  }
  activeSheetKey = String(title).split(/[:：]/)[0].trim(); // 「ラベル: あとで見る」などは「ラベル」としてまとめて覚える
  applySheetHeight(sheet, activeSheetKey);
  render();
  sheet.scrollTop = 0;
  sheet.classList.add('open');
  document.getElementById('sheet-overlay').classList.add('open');
}

function toggleWeakList() {
  if (document.getElementById('bottom-sheet').classList.contains('open')) return closeSheet();
  state.weakListMode = state.mode; // 単語の苦手リストは、まず今のモードの記録を見せる
  openSheet('苦手リスト', renderWeakList, false);
}

function toggleRuleGuide() {
  if (isSheetOpen() && activeSheetRender === renderRuleGuide) return closeSheet();
  openSheet('金の文法 章ガイド', renderRuleGuide, false);
}

function getWeakWordCount() {
  if (!state.weakByMode) return 0;
  const set = new Set();
  Object.values(state.weakByMode).forEach(dict => {
    if (dict && typeof dict === 'object') {
      Object.keys(dict).forEach(k => set.add(k));
    }
  });
  return set.size;
}

function getWeakGrammarCount() {
  if (!state.grammarWeakData) return 0;
  return Object.keys(state.grammarWeakData).length;
}

function handleSettingThemeChange(theme) {
  setAppTheme(theme);
}

function openBackupFromSettings() {
  backupSource = 'settings';
  backupView = { step: 'home', restoreMode: 'merge' };
  openSheet('学習記録のバックアップ', renderBackupSheet, true);
}

// 設定 > データ管理: オフライン用の保存（Service Worker と Cache Storage）を全部消して、読み込み直す。
// 学習記録（localStorage）には触れない。読み込み直しでネットワークから取り直し、SW が新しい版を作る
// （キャッシュ優先なので、壊れた版・古い版に固定されたときの逃げ道）。取り直せなくなるので、オフラインでは何もしない。
async function clearAppCacheAndReload() {
  if (navigator.onLine === false) {
    showToast('オフラインのため実行できません。つながる場所でやり直してください');
    return;
  }
  if (!confirm('アプリのオフライン用の保存を消して、再読み込みします。\n学習記録は消えません。\nネットワークにつながっている必要があります。')) return;
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map(r => r.unregister()));
    }
    if (window.caches) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
  } catch (e) {
    showToast('キャッシュを消せませんでした');
    return;
  }
  location.reload();
}

