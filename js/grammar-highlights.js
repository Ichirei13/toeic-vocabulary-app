// ==================== 文法解説の蛍光ペン機能（保存・描画・操作） ====================
// 解説文（.grammar-exp-text）に複数色の蛍光ペンを引き、問題ごとのラベル検索と同期ができるようにする。
// 前提: src/grammar-highlights.js（StudyCore）と js/word-stats.js（state）のあとに読み込む。
const GRAMMAR_HIGHLIGHTS_KEY = 'toeic_grammar_highlights_v1';

function loadGrammarHighlights() {
  const raw = loadJSON(GRAMMAR_HIGHLIGHTS_KEY, null);
  return raw === null ? StudyCore.emptyHighlightStore() : StudyCore.sanitizeHighlightStore(raw).data;
}

function saveGrammarHighlights() {
  saveJSON(GRAMMAR_HIGHLIGHTS_KEY, state.grammarHighlights);
}

// 2 台で同時に作っても重ならないランダム ID
function newHighlightId() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  return 'h_' + Array.from(bytes, b => chars[b % chars.length]).join('');
}

// 解説 HTML を描画する（保存済みの蛍光ペンがあれば <mark> で囲む）
function renderGrammarExpHtml(ex) {
  const text = (ex && ex.exp) || '';
  if (!text) return '';
  const segs = StudyCore.buildHighlightSegments(text, state.grammarHighlights, ex.id);
  // 太字の語句（data/grammar_emphasis.js。読み込み前・表にない問題は太字なし）。本文の文字は変えず、蛍光ペンの区間の中に入れ子にする
  const em = typeof GRAMMAR_EMPHASIS !== 'undefined'
    ? StudyCore.findEmphasisRanges(text, StudyCore.emphasisPhrasesFor(GRAMMAR_EMPHASIS, ex))
    : [];
  if (!segs.length && !em.length) return escapeHtml(text);
  const part = p => {
    const t = escapeHtml(text.slice(p.s, p.e));
    return p.em ? `<strong class="exp-em">${t}</strong>` : t;
  };
  return StudyCore.layoutExplanation(text, segs, em).map(b => {
    const inner = b.parts.map(part).join('');
    return b.hl
      ? `<mark class="grammar-hl grammar-hl-${escapeHtml(b.hl.c)}" data-hl-id="${escapeHtml(b.hl.id)}" data-hl-color="${escapeHtml(b.hl.c)}">${inner}</mark>`
      : inner;
  }).join('');
}

function refreshGrammarExpHighlights() {
  const box = document.getElementById('grammar-exp-box');
  if (!box) return;
  const qid = Number(box.dataset.hlQid);
  if (!qid) return;
  const ex = GRAMMAR_BY_ID.get(qid);
  const el = box.querySelector('.grammar-exp-text');
  if (ex && el) el.innerHTML = renderGrammarExpHtml(ex);
}

function refreshHighlightViews() {
  refreshGrammarExpHighlights();
  if (typeof renderLabelFilterChip === 'function') renderLabelFilterChip();
  if (typeof refreshLabelSummaries === 'function') refreshLabelSummaries();
  if (typeof isSheetOpen === 'function' && isSheetOpen() && typeof activeSheetRender === 'function' && typeof renderLabelList === 'function' && activeSheetRender === renderLabelList) {
    renderLabelList();
  }
}

function applyHighlightChange(nextStore) {
  state.grammarHighlights = nextStore;
  saveGrammarHighlights();
  refreshHighlightViews();
}

state.grammarHighlights = loadGrammarHighlights();

let highlightPenOn = false;
let lastHighlightPointer = 'touch';
let pendingTouchHighlight = null; // { qid, s, e }
let activePopoverMarkId = null;
let mouseSelectFromExp = false;

function isHighlightPenActive() {
  return highlightPenOn;
}

function isHighlightFloatingOpen() {
  const pop = document.getElementById('grammar-hl-popover');
  const apply = document.getElementById('grammar-hl-apply');
  return (!!pop && !pop.hidden) || (!!apply && !apply.hidden);
}

function highlightToolbarHtml() {
  const colors = [['y', '黄'], ['p', 'ピンク'], ['b', '青']];
  const dots = colors.map(([c, label]) =>
    `<button type="button" class="grammar-hl-color grammar-hl-dot-${c}${state.highlightColor === c ? ' is-selected' : ''}" data-hl-color="${c}" aria-label="蛍光ペン ${label}" aria-pressed="${state.highlightColor === c}"></button>`
  ).join('');
  const hint = highlightPenOn ? (lastHighlightPointer === 'mouse' ? 'なぞって引く' : '選択して「✓ 引く」') : '';
  return `
    <div class="grammar-hl-toolbar" id="grammar-hl-toolbar">
      <button type="button" class="grammar-hl-toggle${highlightPenOn ? ' is-active' : ''}" id="grammar-hl-toggle" aria-pressed="${highlightPenOn}" title="蛍光ペン (H)">🖍 蛍光ペン</button>
      <div class="grammar-hl-colors" role="group" aria-label="蛍光ペンの色">${dots}</div>
      <span class="grammar-hl-hint" id="grammar-hl-hint">${escapeHtml(hint)}</span>
    </div>`;
}

function refreshHighlightToolbar() {
  const bar = document.getElementById('grammar-hl-toolbar');
  if (!bar) return;
  const toggle = document.getElementById('grammar-hl-toggle');
  if (toggle) {
    toggle.classList.toggle('is-active', highlightPenOn);
    toggle.setAttribute('aria-pressed', String(highlightPenOn));
  }
  bar.querySelectorAll('.grammar-hl-color[data-hl-color]').forEach(btn => {
    const on = btn.dataset.hlColor === state.highlightColor;
    btn.classList.toggle('is-selected', on);
    btn.setAttribute('aria-pressed', String(on));
  });
  const hint = document.getElementById('grammar-hl-hint');
  if (hint) hint.textContent = highlightPenOn ? (lastHighlightPointer === 'mouse' ? 'なぞって引く' : '選択して「✓ 引く」') : '';
}

function ensureHighlightFloatingUI() {
  const host = document.getElementById('app') || document.body;
  let applyBtn = document.getElementById('grammar-hl-apply');
  if (!applyBtn) {
    applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.id = 'grammar-hl-apply';
    applyBtn.className = 'grammar-hl-apply';
    applyBtn.textContent = '✓ 引く';
    applyBtn.hidden = true;
    host.appendChild(applyBtn);
  }
  let pop = document.getElementById('grammar-hl-popover');
  if (!pop) {
    pop = document.createElement('div');
    pop.id = 'grammar-hl-popover';
    pop.className = 'grammar-hl-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', '蛍光ペンの編集');
    pop.hidden = true;
    pop.innerHTML =
      '<button type="button" class="grammar-hl-color grammar-hl-dot-y" data-hl-pop-color="y" aria-label="黄に変更"></button>' +
      '<button type="button" class="grammar-hl-color grammar-hl-dot-p" data-hl-pop-color="p" aria-label="ピンクに変更"></button>' +
      '<button type="button" class="grammar-hl-color grammar-hl-dot-b" data-hl-pop-color="b" aria-label="青に変更"></button>' +
      '<button type="button" class="grammar-hl-pop-del" data-hl-pop-delete>🗑 消す</button>';
    host.appendChild(pop);
  }
  return { applyBtn, pop };
}

function hideApplyButton() {
  pendingTouchHighlight = null;
  const btn = document.getElementById('grammar-hl-apply');
  if (btn) btn.hidden = true;
}

function closeHighlightFloatingUI() {
  hideApplyButton();
  activePopoverMarkId = null;
  const pop = document.getElementById('grammar-hl-popover');
  if (pop) pop.hidden = true;
}

function resetHighlightPen() {
  highlightPenOn = false;
  closeHighlightFloatingUI();
  refreshHighlightToolbar();
}

function toggleHighlightPen() {
  highlightPenOn = !highlightPenOn;
  closeHighlightFloatingUI();
  refreshHighlightToolbar();
  return highlightPenOn;
}

function setHighlightColorAndEnable(color) {
  if (!StudyCore.isHighlightColor(color)) return;
  if (state.highlightColor !== color) {
    state.highlightColor = color;
    saveSettings();
  }
  highlightPenOn = true;
  activePopoverMarkId = null;
  const pop = document.getElementById('grammar-hl-popover');
  if (pop) pop.hidden = true;
  refreshHighlightToolbar();
}

function positionFloatingBox(el, anchorRect, preferBelow = true) {
  el.hidden = false;
  const w = el.offsetWidth || 120;
  const h = el.offsetHeight || 36;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const left = Math.max(8, Math.min(vw - w - 8, anchorRect.left + anchorRect.width / 2 - w / 2));
  let top = preferBelow ? anchorRect.bottom + 8 : anchorRect.top - h - 8;
  if (preferBelow && top + h > vh - 8) top = Math.max(8, anchorRect.top - h - 8);
  if (!preferBelow && top < 8) top = Math.min(vh - h - 8, anchorRect.bottom + 8);
  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(top)}px`;
}

// 選択範囲を expEl 内にクランプし、expEl 配下のテキストオフセット (s, e) を返す
function getClampedExpOffsets(expEl) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
  const raw = sel.getRangeAt(0);
  const full = document.createRange();
  full.selectNodeContents(expEl);

  const clamped = raw.cloneRange();
  if (clamped.compareBoundaryPoints(Range.START_TO_START, full) < 0) clamped.setStart(full.startContainer, full.startOffset);
  if (clamped.compareBoundaryPoints(Range.END_TO_END, full) > 0) clamped.setEnd(full.endContainer, full.endOffset);
  if (clamped.collapsed) return null;

  const startMeasure = document.createRange();
  startMeasure.selectNodeContents(expEl);
  startMeasure.setEnd(clamped.startContainer, clamped.startOffset);
  const s = startMeasure.toString().length;

  const endMeasure = document.createRange();
  endMeasure.selectNodeContents(expEl);
  endMeasure.setEnd(clamped.endContainer, clamped.endOffset);
  const e = endMeasure.toString().length;

  if (s >= e) return null;
  return { s, e, rect: clamped.getBoundingClientRect() };
}

function commitHighlightRange(qid, s, e) {
  const ex = GRAMMAR_BY_ID.get(qid);
  if (!ex || !ex.exp) return;
  const next = StudyCore.addHighlight(state.grammarHighlights, {
    qid, s, e, c: state.highlightColor, expText: ex.exp, now: Date.now(), newId: newHighlightId,
  });
  applyHighlightChange(next);
  try { window.getSelection()?.removeAllRanges(); } catch (err) { /* ignore */ }
  closeHighlightFloatingUI();
}

function syncTouchApplyButton() {
  const box = document.getElementById('grammar-exp-box');
  const expEl = box && box.querySelector('.grammar-exp-text');
  if (!highlightPenOn || !box || box.style.display === 'none' || box.offsetParent === null || !expEl) return hideApplyButton();
  const qid = Number(box.dataset.hlQid);
  const info = qid ? getClampedExpOffsets(expEl) : null;
  if (!info || (info.rect.width === 0 && info.rect.height === 0)) return hideApplyButton();
  pendingTouchHighlight = { qid, s: info.s, e: info.e };
  const { applyBtn } = ensureHighlightFloatingUI();
  positionFloatingBox(applyBtn, info.rect, true);
}

(function bindHighlightEvents() {
  document.addEventListener('pointerdown', e => {
    if (e.target.closest && e.target.closest('#grammar-hl-apply')) {
      e.preventDefault(); // タッチ時の選択消失を防ぐ
      return;
    }
    mouseSelectFromExp = Boolean(
      e.pointerType === 'mouse'
      && e.button === 0
      && e.target.closest
      && e.target.closest('#grammar-exp-box')
      && !e.target.closest('button, a, summary, input, #grammar-hl-toolbar')
    );
    if (e.target.closest && (e.target.closest('#grammar-exp-box .grammar-exp-text') || e.target.closest('#grammar-hl-toolbar'))) {
      lastHighlightPointer = e.pointerType || 'touch';
    }
    if (!e.target.closest || (!e.target.closest('#grammar-hl-popover') && !e.target.closest('#grammar-exp-box mark[data-hl-id]'))) {
      activePopoverMarkId = null;
      const pop = document.getElementById('grammar-hl-popover');
      if (pop) pop.hidden = true;
    }
  }, true);

  document.addEventListener('pointerup', e => {
    const fromExp = mouseSelectFromExp;
    mouseSelectFromExp = false;
    if (!fromExp || e.button !== 0 || !highlightPenOn || (e.pointerType || lastHighlightPointer) !== 'mouse') return;
    const box = document.getElementById('grammar-exp-box');
    const expEl = box && box.querySelector('.grammar-exp-text');
    if (!box || box.style.display === 'none' || box.offsetParent === null || !expEl) return;
    const qid = Number(box.dataset.hlQid);
    const info = qid ? getClampedExpOffsets(expEl) : null;
    if (info) commitHighlightRange(qid, info.s, info.e);
  });

  document.addEventListener('pointercancel', () => {
    mouseSelectFromExp = false;
  });

  document.addEventListener('selectionchange', () => {
    if (!highlightPenOn || lastHighlightPointer === 'mouse') return;
    syncTouchApplyButton();
  });

  document.addEventListener('click', e => {
    if (e.target.closest('#grammar-hl-toggle')) {
      toggleHighlightPen();
      return;
    }
    const colorBtn = e.target.closest('.grammar-hl-color[data-hl-color]');
    if (colorBtn) {
      setHighlightColorAndEnable(colorBtn.dataset.hlColor);
      return;
    }
    if (e.target.closest('#grammar-hl-apply')) {
      if (pendingTouchHighlight) commitHighlightRange(pendingTouchHighlight.qid, pendingTouchHighlight.s, pendingTouchHighlight.e);
      return;
    }
    const popColor = e.target.closest('#grammar-hl-popover [data-hl-pop-color]');
    if (popColor && activePopoverMarkId) {
      const next = StudyCore.updateHighlightColor(state.grammarHighlights, activePopoverMarkId, popColor.dataset.hlPopColor, Date.now());
      applyHighlightChange(next);
      closeHighlightFloatingUI();
      return;
    }
    if (e.target.closest('#grammar-hl-popover [data-hl-pop-delete]') && activePopoverMarkId) {
      const next = StudyCore.deleteHighlight(state.grammarHighlights, activePopoverMarkId, Date.now());
      applyHighlightChange(next);
      closeHighlightFloatingUI();
      return;
    }
    const mark = e.target.closest('#grammar-exp-box .grammar-exp-text mark[data-hl-id]');
    if (mark) {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) return; // 選択ドラッグ後ならポップオーバーは開かない
      activePopoverMarkId = mark.dataset.hlId;
      const { pop } = ensureHighlightFloatingUI();
      pop.querySelectorAll('[data-hl-pop-color]').forEach(b => b.classList.toggle('is-selected', b.dataset.hlPopColor === mark.dataset.hlColor));
      positionFloatingBox(pop, mark.getBoundingClientRect(), false);
    }
  });
})();
