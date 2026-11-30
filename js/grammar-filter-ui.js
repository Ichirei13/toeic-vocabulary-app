// ==================== 文法の絞り込み画面（参考書・章・文法テーマ・問題の形式） ====================
// 絞り込みシート（#filter-drawer）の文法の部分の描画と操作。条件の判定・選択の足し引きは src/grammar-filter.js（StudyCore）、
// 本の定義は js/grammar-drill.js の GRAMMAR_BOOKS、状態は state.grammarBooks / grammarChapter / grammarConcepts / grammarFormats。
// 設計: docs/superpowers/specs/2026-11-30-filter-drawer-six-books-design.md
// 前提: js/grammar-drill.js の後に読み込む（関数宣言だけで、動き出すのは initFilters から）。

// 参考書を並べる区分（GRAMMAR_BOOKS の field）。index.html の見出しの順
const GRAMMAR_FIELDS = ['toeic', 'univ'];
// 章の見出し・区分の開閉（本人が押したものだけ覚える。{ 'book:kin': true, 'group:tokkou:時制': false }）。保存はしない
const gchapOpen = new Map();

const gfilterEl = id => document.getElementById(id);
const grammarFieldBooks = field => GRAMMAR_BOOK_IDS.filter(id => GRAMMAR_BOOKS[id].field === field);

// 本・章・ルールの条件を変えたあとの共通の後始末（画面の描き直し、出題のやり直し）
function afterGrammarFilterChange() {
  renderGrammarFilterUI();
  applyGrammarFilters();
}

// 参考書のボタンの問題数をデータから数えて書く（index.html には数字を書かない。再掲は数えない）
function updateGrammarBookSegmentCounts() {
  const root = gfilterEl('grammar-book-segments');
  if (!root) return;
  const items = uniqueGrammar();
  root.querySelectorAll('[data-gbook]').forEach(btn => {
    const span = btn.querySelector('.gbook-count');
    if (span) span.textContent = `(${items.filter(g => bookOf(g) === btn.dataset.gbook).length})`;
  });
}

function renderGrammarBookPicker() {
  const root = gfilterEl('grammar-book-segments');
  if (!root) return;
  root.querySelectorAll('[data-gbook]').forEach(btn => {
    const on = state.grammarBooks.includes(btn.dataset.gbook);
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
  root.querySelectorAll('[data-gfield]').forEach(t => {
    const ids = grammarFieldBooks(t.dataset.gfield);
    const n = ids.filter(id => state.grammarBooks.includes(id)).length;
    t.setAttribute('aria-pressed', n === 0 ? 'false' : (n === ids.length ? 'true' : 'mixed'));
  });
  const clear = gfilterEl('gbook-clear');
  if (clear) clear.hidden = state.grammarBooks.length === 0;
}

// 本ごとの章（再掲を除く。データに出てくる順）。{ ch, title, count } の配列
function grammarBookChapters(bookId) {
  const items = uniqueGrammar().filter(g => bookOf(g) === bookId);
  const byCh = new Map();
  items.forEach(g => {
    if (!byCh.has(g.ch)) byCh.set(g.ch, { ch: g.ch, title: g.ch_title, count: 0 });
    byCh.get(g.ch).count++;
  });
  return { items, chapters: Array.from(byCh.values()) };
}

function gchapChip(bookId, c, selected) {
  const key = `${bookId}:${c.ch}`;
  const label = escapeHtml(`${getChapterLabel(bookId, c.ch, c.title)} (${c.count}問)`);
  return `<button type="button" class="chip ${selected.has(key) ? 'active' : ''}" data-gchapter="${key}">${label}</button>`;
}

function renderGrammarChapterFilters() {
  const root = gfilterEl('grammar-chapter-filters');
  if (!root) return;
  const selected = new Set(state.grammarChapter);
  const books = state.grammarBooks.length ? state.grammarBooks : GRAMMAR_BOOK_IDS;
  let html = '';
  if (state.grammarRule !== null) {
    html += `<div class="gchap-top"><button type="button" class="chip active rule-filter-chip" data-clear-rule="1">金のルール ${state.grammarRule} で絞り込み中 ✕</button></div>`;
  }
  html += `<div class="gchap-top"><button type="button" class="chip ${state.grammarRule === null && selected.size === 0 ? 'active' : ''}" data-gchapter="all">すべての章</button></div>`;
  for (const bk of books) {
    const book = grammarBook(bk);
    const { items, chapters } = grammarBookChapters(bk);
    const selN = chapters.filter(c => selected.has(`${bk}:${c.ch}`)).length;
    const bookOpen = gchapOpen.has(`book:${bk}`) ? gchapOpen.get(`book:${bk}`) : (state.grammarBooks.length === 1 || selN > 0);
    const meta = `${chapters.length}${book.chapterUnit} ・ ${items.length}問${selN ? ` ・ 選択 ${selN}` : ''}`;
    html += `<section class="gchap-book" data-gchap-book="${bk}">`
      + `<button type="button" class="gchap-head" data-gtoggle-book="${bk}" aria-expanded="${bookOpen}">`
      + `<span class="gchap-head-title">${escapeHtml(grammarBookTitle(bk))}</span>`
      + `<span class="gchap-head-meta">${escapeHtml(meta)}</span><span class="gchap-caret" aria-hidden="true">›</span></button>`;
    if (bookOpen) {
      const groups = StudyCore.chapterGroups(items, book.groupOf);
      if (!groups) {
        html += `<div class="gchap-chips">${chapters.map(c => gchapChip(bk, c, selected)).join('')}</div>`;
      } else {
        html += '<div class="gchap-groups">';
        for (const grp of groups) {
          const gkey = `${bk}:${grp.name}`;
          const keys = grp.chapters.map(ch => `${bk}:${ch}`);
          const n = keys.filter(k => selected.has(k)).length;
          const pressed = n === 0 ? 'false' : (n === keys.length ? 'true' : 'mixed');
          const qN = items.filter(g => book.groupOf(g) === grp.name).length;
          const groupOpen = gchapOpen.has(`group:${gkey}`) ? gchapOpen.get(`group:${gkey}`) : n > 0;
          const name = escapeHtml(grp.name);
          html += `<div class="gchap-group"><div class="gchap-grouphead">`
            + `<button type="button" class="chip gchap-group-chip ${pressed === 'true' ? 'active' : (pressed === 'mixed' ? 'partial' : '')}" data-gselect="${escapeHtml(gkey)}" aria-pressed="${pressed}">${name} (${qN}問)${pressed === 'mixed' ? ` ${n}/${keys.length}` : ''}</button>`
            + `<button type="button" class="gchap-chevron" data-gtoggle-group="${escapeHtml(gkey)}" aria-expanded="${groupOpen}" aria-label="${name}の${book.chapterUnit}を${groupOpen ? '閉じる' : '開く'}">›</button></div>`;
          if (groupOpen) {
            html += `<div class="gchap-chips">${chapters.filter(c => grp.chapters.includes(c.ch)).map(c => gchapChip(bk, c, selected)).join('')}</div>`;
          }
          html += '</div>';
        }
        html += '</div>';
      }
    }
    html += '</section>';
  }
  root.innerHTML = html;
}

// 文法テーマ・形式のチップの下に出す件数は、そのチップ以外の条件（本・章・ルール・もう一方）を満たす問題の数
function renderGrammarFoldChips(containerId, summaryId, attr, items, labels, selectedList, countOf) {
  const root = gfilterEl(containerId);
  if (!root) return;
  const chips = items.map(it => {
    const on = selectedList.includes(it.value);
    return `<button type="button" class="chip ${on ? 'active' : ''}" data-${attr}="${escapeHtml(it.value)}">${escapeHtml(it.label)} <span class="chip-count">(${countOf(it.value)})</span></button>`;
  }).join('');
  root.innerHTML = `<button type="button" class="chip ${selectedList.length === 0 ? 'active' : ''}" data-${attr}="all">すべて</button>${chips}`;
  const summary = gfilterEl(summaryId);
  if (summary) summary.textContent = StudyCore.summarize(selectedList, labels);
}

function renderGrammarConceptFilters() {
  const fold = gfilterEl('grammar-concept-fold');
  const table = grammarConceptTable();
  if (!fold) return;
  fold.hidden = !table;
  if (!table) return;
  const sel = { ...grammarSelection(), concepts: [] };
  const counts = new Array(table.names.length).fill(0);
  const match = grammarMatcher(sel);
  uniqueGrammar().forEach(g => { if (match(g) && table.of[g.id] !== undefined) counts[table.of[g.id]]++; });
  const labels = {};
  table.names.forEach((n, i) => { labels[n] = table.short[i] || n; });
  renderGrammarFoldChips('grammar-concept-filters', 'grammar-concept-summary', 'gconcept',
    table.names.map(n => ({ value: n, label: labels[n] })), labels, state.grammarConcepts, v => counts[table.names.indexOf(v)]);
}

function renderGrammarFormatFilters() {
  const sel = { ...grammarSelection(), formats: [] };
  const counts = {};
  const match = grammarMatcher(sel);
  uniqueGrammar().forEach(g => { if (match(g)) { const f = StudyCore.formatOf(g); counts[f] = (counts[f] || 0) + 1; } });
  renderGrammarFoldChips('grammar-format-filters', 'grammar-format-summary', 'gformat',
    StudyCore.FORMATS.map(f => ({ value: f, label: StudyCore.FORMAT_LABELS[f] })), StudyCore.FORMAT_LABELS, state.grammarFormats, v => counts[v] || 0);
}

// 選んでいる条件があるのに閉じていると見落とすので、最初の 1 回だけ、選択のある折りたたみを開く
let gfoldOpenedOnce = false;
function openGrammarFoldsWithSelection() {
  if (gfoldOpenedOnce) return;
  gfoldOpenedOnce = true;
  if (state.grammarConcepts.length) { const f = gfilterEl('grammar-concept-fold'); if (f) f.open = true; }
  if (state.grammarFormats.length) { const f = gfilterEl('grammar-format-fold'); if (f) f.open = true; }
}

function renderGrammarFilterUI() {
  renderGrammarBookPicker();
  renderGrammarChapterFilters();
  renderGrammarConceptFilters();
  renderGrammarFormatFilters();
  openGrammarFoldsWithSelection();
}

// 区分の章のキー（'tokkou:時制' → ['tokkou:1', 'tokkou:2', …]）
function grammarGroupChapterKeys(gkey) {
  const i = gkey.indexOf(':');
  const bk = gkey.slice(0, i), name = gkey.slice(i + 1);
  const book = grammarBook(bk);
  const groups = StudyCore.chapterGroups(uniqueGrammar().filter(g => bookOf(g) === bk), book.groupOf) || [];
  const grp = groups.find(x => x.name === name);
  return grp ? grp.chapters.map(ch => `${bk}:${ch}`) : [];
}

function onGrammarFilterClick(e) {
  const t = e.target.closest('button');
  if (!t) return;
  const d = t.dataset;
  const allChapterKeys = () => getGrammarChaptersList('all').map(c => c.key).filter(k => k !== 'all');
  if (d.gbook !== undefined) {
    state.grammarBooks = StudyCore.toggleBook(state.grammarBooks, d.gbook, GRAMMAR_BOOK_IDS);
    state.grammarChapter = StudyCore.pruneChapters(state.grammarChapter, state.grammarBooks);
    state.grammarRule = null;
  } else if (d.gfield !== undefined) {
    state.grammarBooks = StudyCore.toggleField(state.grammarBooks, grammarFieldBooks(d.gfield), GRAMMAR_BOOK_IDS);
    state.grammarChapter = StudyCore.pruneChapters(state.grammarChapter, state.grammarBooks);
    state.grammarRule = null;
  } else if (t.id === 'gbook-clear') {
    state.grammarBooks = [];
  } else if (d.clearRule !== undefined) {
    state.grammarRule = null;
  } else if (d.gchapter !== undefined) {
    state.grammarRule = null;
    if (d.gchapter === 'all') state.grammarChapter = [];
    else state.grammarChapter = StudyCore.toggleValue(state.grammarChapter, d.gchapter, allChapterKeys());
  } else if (d.gselect !== undefined) {
    state.grammarRule = null;
    const keys = grammarGroupChapterKeys(d.gselect);
    const allOn = keys.length > 0 && keys.every(k => state.grammarChapter.includes(k));
    const next = allOn ? state.grammarChapter.filter(k => !keys.includes(k)) : Array.from(new Set(state.grammarChapter.concat(keys)));
    state.grammarChapter = allChapterKeys().filter(k => next.includes(k));
  } else if (d.gtoggleBook !== undefined || d.gtoggleGroup !== undefined) {
    // 開閉だけ。出題は変えない
    const key = d.gtoggleBook !== undefined ? `book:${d.gtoggleBook}` : `group:${d.gtoggleGroup}`;
    const now = t.getAttribute('aria-expanded') === 'true';
    gchapOpen.set(key, !now);
    renderGrammarChapterFilters();
    return;
  } else if (d.gconcept !== undefined) {
    const names = grammarConceptTable() ? grammarConceptTable().names : [];
    state.grammarConcepts = d.gconcept === 'all' ? [] : StudyCore.toggleValue(state.grammarConcepts, d.gconcept, names);
  } else if (d.gformat !== undefined) {
    state.grammarFormats = d.gformat === 'all' ? [] : StudyCore.toggleValue(state.grammarFormats, d.gformat, StudyCore.FORMATS);
  } else {
    return;
  }
  afterGrammarFilterChange();
}

function initGrammarFilters() {
  updateGrammarBookSegmentCounts();
  const root = gfilterEl('grammar-filters');
  if (root && !root.dataset.gfilterBound) { // 呼び直されても、クリックの受け手は 1 つだけ
    root.dataset.gfilterBound = '1';
    root.addEventListener('click', onGrammarFilterClick);
  }
  renderGrammarFilterUI();

  document.querySelectorAll('#grammar-weak-segments .segment').forEach(btn => {
    btn.addEventListener('click', e => {
      document.querySelectorAll('#grammar-weak-segments .segment').forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
      state.grammarWeakFilter = e.currentTarget.dataset.gweak;
      applyGrammarFilters();
    });
  });
}
