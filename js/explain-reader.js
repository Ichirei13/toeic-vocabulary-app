// ==================== 解説の全画面ビュー（読書レイヤー） ====================
// 回答後の小さなカードの中ではなく、画面いっぱいに解説を出して読めるようにする。設計: docs/explanation-ux-ideas-2026-12-08.md の C。
//
// 2 つの開き方がある。
//   ドリル（開いている #grammar-exp-box そのものを、レイヤーの中へ移す）
//     蛍光ペン（js/grammar-highlights.js）も英文法記号（js/grammar-notation.js）も、この枠を id で探して動く。
//     複製せず同じ要素を移すので、どちらもそのまま使える。閉じる・次の問題へ進むときは、元の位置に戻す。
//   一覧（ラベル一覧の解説。読み取り専用）
//     ドリルの枠と id が重なるので、移さずに、レイヤーの中へ解説を描き直す。保存済みの蛍光ペンは見えるが、新しく引けない。
//
// 保存するのは設定（文字サイズ・回答したら自動で開く）だけで、この端末のキー toeic_reader_prefs_v1 に置く。
// 学習記録ではないので saveJSON（failedSaveKeys）に乗せず、失敗は無視する。バックアップ・同期・別タブ再読込の対象外
// （RECORD_KEYS / EXTRA_KEYS / CROSS_TAB_KEYS に足さない。js/settings.js のシートの高さと同じ扱い）。
// 前提: src/reader-prefs.js（StudyCore）、js/grammar-drill.js（grammarBook / getChapterLabel など）のあとに読み込む。
const READER_PREFS_KEY = 'toeic_reader_prefs_v1';
let readerPrefsCache = null;
let readerKind = null;       // null（閉じている）/ 'drill' / 'static'
let readerBox = null;        // ドリルのとき、移した #grammar-exp-box
let readerSlot = null;       // 元の位置の目印
let readerReturnFocus = null;
let readerStaticEx = null;   // 一覧（読み取り専用）のとき、出している問題

function readerPrefs() {
  if (readerPrefsCache) return readerPrefsCache;
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(READER_PREFS_KEY)); } catch (e) { /* 無視 */ }
  readerPrefsCache = StudyCore.normalizeReaderPrefs(raw);
  return readerPrefsCache;
}

function saveReaderPrefs() {
  try { localStorage.setItem(READER_PREFS_KEY, JSON.stringify(readerPrefs())); } catch (e) { /* 無視（次の起動で既定に戻るだけ） */ }
}

// 設定画面のチェックボックスから
function setReaderAutoOpen(on) {
  readerPrefs().auto = on === true;
  saveReaderPrefs();
}

function isExplainReaderOpen() {
  return readerKind !== null;
}

function readerEl(id) { return document.getElementById(id); }

function applyReaderSize() {
  const host = readerEl('explain-reader');
  const size = readerPrefs().size;
  host.dataset.size = size;
  readerEl('reader-size-down').disabled = size === StudyCore.READER_SIZES[0];
  readerEl('reader-size-up').disabled = size === StudyCore.READER_SIZES[StudyCore.READER_SIZES.length - 1];
}

function stepReaderFont(dir) {
  const p = readerPrefs();
  const next = StudyCore.stepReaderSize(p.size, dir);
  if (next === p.size) return;
  p.size = next;
  saveReaderPrefs();
  applyReaderSize();
}

// 問題文（上の細い帯）。2 行で省略し、タップで全文を出し入れする
function setReaderQuestion(ex) {
  const q = readerEl('reader-q');
  q.classList.remove('open');
  if (!ex || !ex.q) { q.hidden = true; q.innerHTML = ''; return; }
  q.innerHTML = StudyCore.formatGrammarQuestionHtml(ex.q);
  q.hidden = false;
}

function showReaderHost(kind) {
  readerKind = kind;
  readerReturnFocus = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
  applyReaderSize();
  readerEl('reader-foot').hidden = kind !== 'drill';
  readerEl('explain-reader').hidden = false;
  readerEl('reader-body').scrollTop = 0;
  const close = readerEl('reader-close');
  if (close) close.focus({ preventScroll: true });
}

// ---------- ドリル ----------
function currentReaderExercise() {
  const box = readerEl('grammar-exp-box');
  return box ? GRAMMAR_BY_ID.get(Number(box.dataset.hlQid)) : null;
}

function openExplainReader() {
  if (readerKind) return;
  const box = readerEl('grammar-exp-box');
  const ex = currentReaderExercise();
  if (!box || !ex) return;
  readerSlot = document.createElement('span');
  readerSlot.hidden = true;
  box.parentNode.insertBefore(readerSlot, box);
  readerEl('reader-body').appendChild(box);
  readerBox = box;
  setReaderQuestion(ex);
  showReaderHost('drill');
  TesterLog.bump('reader');
}

// 回答直後に呼ぶ。「自動で開く」の設定がオンのときだけ開く
function maybeAutoOpenExplainReader() {
  if (!readerPrefs().auto || !readerBtnShouldShow(currentReaderExercise())) return;
  openExplainReader();
}

// ---------- 一覧（読み取り専用） ----------
function readerStaticHtml(ex) {
  const book = grammarBook(ex.b);
  const rule = ex.rule && ex.rule.number ? `
    <div class="grammar-rule-card">
      <div class="grammar-rule-header">
        <span class="grammar-rule-icon">${book.ruleIcon}</span>
        <span class="grammar-rule-badge-text">${escapeHtml(book.ruleBadgeText(ex))}</span>
      </div>
      <div class="grammar-rule-title">${escapeHtml(ex.rule.title)}</div>
    </div>` : '';
  const vocab = ex.v && ex.v.length ? `
    <div class="grammar-vocab-list">
      <div class="grammar-vocab-title">📌 重要語彙</div>
      <div class="grammar-vocab-items">
        ${ex.v.map(v => `<span class="grammar-vocab-item"><strong>${escapeHtml(v.word)}</strong>: ${escapeHtml(v.meaning)}</span>`).join('')}
      </div>
    </div>` : '';
  return `
    <div class="grammar-exp-container reader-static">
      <div class="grammar-ans-head"><div class="grammar-correct-ans">正解: ${escapeHtml(StudyCore.formatGrammarAnswer(ex))}</div></div>
      ${rule}
      <div class="grammar-exp-text">${renderGrammarExpHtml(ex)}</div>
      ${vocab}
      <div class="grammar-theme-revealed">${escapeHtml(getChapterLabel(ex.b, ex.ch, ex.ch_title))} ・${escapeHtml(ex.th_title || '')}</div>
    </div>`;
}

// 太字データが遅れて読み込まれたとき、一覧から開いている読書レイヤーを描き直す（スクロール位置は保つ）
function refreshReaderStatic() {
  if (readerKind !== 'static' || !readerStaticEx) return;
  const body = readerEl('reader-body');
  const top = body.scrollTop;
  body.innerHTML = readerStaticHtml(readerStaticEx);
  body.scrollTop = top;
}

function openExplainReaderFor(ex) {
  if (readerKind || !ex || !ex.exp) return;
  readerStaticEx = ex;
  if (typeof ensureGrammarEmphasis === 'function') ensureGrammarEmphasis();
  readerEl('reader-body').innerHTML = readerStaticHtml(ex);
  setReaderQuestion(ex);
  showReaderHost('static');
}

// ---------- 閉じる ----------
// 次の問題への切り替え（renderCurrentGrammar）の前にも呼ぶ。移した枠を元の位置に戻してから、カードごと作り直されるようにする
function closeExplainReader() {
  if (!readerKind) return;
  if (readerKind === 'drill' && readerBox) {
    if (readerSlot && readerSlot.isConnected) readerSlot.replaceWith(readerBox);
    else readerBox.remove(); // 戻す先のカードが先に消えていたら、孤立した枠は捨てる
  }
  if (readerSlot) readerSlot.remove();
  readerBox = null;
  readerSlot = null;
  readerStaticEx = null;
  readerEl('reader-body').innerHTML = '';
  readerEl('reader-q').hidden = true;
  readerEl('explain-reader').hidden = true;
  readerKind = null;
  const back = readerReturnFocus;
  readerReturnFocus = null;
  if (back && back.isConnected && typeof back.focus === 'function') back.focus({ preventScroll: true });
}

// 読書レイヤーの「次の問題へ」。回答画面の「次へ」と同じ動きにする（見直し中なら見直しの次へ）
function readerGoNext() {
  closeExplainReader();
  const nextBtn = readerEl('next-btn');
  if (nextBtn) nextBtn.click();
}

// ---------- 回答画面の「📖 解説」ボタン ----------
function readerBtnShouldShow(ex) {
  return !!(ex && ex.exp) && state.app === 'grammar';
}

function showReaderButton(ex) {
  const btn = readerEl('reader-btn');
  if (btn) btn.style.display = readerBtnShouldShow(ex) ? 'flex' : 'none';
}

function hideReaderButton() {
  const btn = readerEl('reader-btn');
  if (btn) btn.style.display = 'none';
}

// ---------- 操作 ----------
document.addEventListener('click', e => {
  const t = e.target;
  if (!t.closest) return;
  if (t.closest('#reader-btn')) { openExplainReader(); return; }
  if (t.closest('#reader-close') || t.closest('[data-reader-close]')) { closeExplainReader(); return; }
  if (t.closest('#reader-size-up')) { stepReaderFont(1); return; }
  if (t.closest('#reader-size-down')) { stepReaderFont(-1); return; }
  if (t.closest('#reader-next')) { readerGoNext(); return; }
  const q = t.closest('#reader-q');
  if (q) { q.classList.toggle('open'); return; }
  const openFor = t.closest('[data-reader-open]');
  if (openFor) openExplainReaderFor(GRAMMAR_BY_ID.get(Number(openFor.dataset.readerOpen)));
});
