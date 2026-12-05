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
  if (!segs.length) return escapeHtml(text);
  let out = '';
  let pos = 0;
  segs.forEach(seg => {
    if (seg.s > pos) out += escapeHtml(text.slice(pos, seg.s));
    out += `<mark class="grammar-hl grammar-hl-${escapeHtml(seg.c)}" data-hl-id="${escapeHtml(seg.id)}" data-hl-color="${escapeHtml(seg.c)}">${escapeHtml(text.slice(seg.s, seg.e))}</mark>`;
    pos = seg.e;
  });
  if (pos < text.length) out += escapeHtml(text.slice(pos));
  return out;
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
