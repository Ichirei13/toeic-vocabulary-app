// ==================== GRAMMAR LOGIC ====================

let activeGrammarOrderUI = null;

function destroyActiveOrderUI() {
  if (activeGrammarOrderUI) {
    activeGrammarOrderUI.destroy();
    activeGrammarOrderUI = null;
  }
}

function saveGrammarWeakData() {
  saveJSON('toeic_weak_grammar', state.grammarWeakData);
  updateGrammarWeakBadge();
}

function updateGrammarWeakBadge() {
  // 「苦手のみ」「要復習」を押したときに出る問題数（今の本・章・ルールの絞り込みを反映）
  const weak = RAW_GRAMMAR.filter(ex => state.grammarWeakData[ex.id] !== undefined && grammarMatchesBaseFilters(ex));
  setBadge('grammar-weak-badge', weak.length);
  setBadge('grammar-due-badge', weak.filter(ex => isDue(state.grammarWeakData[ex.id])).length);
}

// 文法の教材（本）ごとの違いは、ここに 1 か所で定義する。教材を足すときは、ここに 1 件足し、
// CSS の .badge-*（css/app.css）と .home-book-tile（home.css）、home.js のコース一覧（教材の説明）、
// index.html の絞り込みのボタン、js/pomodoro.js の教材名を足す（tests/test_book_config.py が足し忘れを検出する）。
// データ（data/grammar.js）の ex.b が id。並びは「すべて」の章一覧・出題の教材順・苦手リストの本の順になる。
// ex.b が無い問題は 'sekai'（世界一）として扱う。
// field: 'toeic'（TOEIC 用）/ 'univ'（大学入試用）。絞り込み画面で本を 2 つに分けて並べるときに使う
// chapterShort: 章の短い呼び方（ホームの「前回の絞り込み」の要約に使う）
const GRAMMAR_BOOKS = {
  kin: {
    name: '金の文法', icon: '👑', badgeClass: 'badge-kin', field: 'toeic',
    chapterUnit: '章', chapterPrefix: ch => `第${ch}章`, chapterShort: ch => `第${ch}章`,
    ruleIcon: '👑', ruleBadgeText: ex => '金のルール ' + ex.rule.number,
    weakRule: { color: '#b45309', bg: 'rgba(234,179,8,0.15)', border: 'rgba(234,179,8,0.4)', text: ex => `👑 金のルール ${ex.rule.number}: ${ex.rule.title}` }
  },
  sekai: {
    name: '世界一', icon: '📖', badgeClass: 'badge-sekai', field: 'toeic',
    chapterUnit: '章', chapterPrefix: ch => `第${ch}章`, chapterShort: ch => `第${ch}章`,
    ruleIcon: '📌', ruleBadgeText: ex => 'ルール ' + ex.rule.number,
    weakRule: null // 苦手リストでは、色なしでルール名だけを出す
  },
  polaris2: {
    name: 'ポラリス2', icon: '🧭', badgeClass: 'badge-polaris', field: 'univ',
    chapterUnit: 'Unit', chapterPrefix: ch => `Unit ${ch}`, chapterShort: ch => `Unit ${ch}`,
    ruleIcon: '🧭', ruleBadgeText: ex => 'Unit ' + ex.ch + ' ポイント',
    weakRule: { color: '#7c3aed', bg: 'rgba(124,58,237,0.12)', border: 'rgba(124,58,237,0.35)', text: ex => `🧭 ${ex.rule.title}` }
  },
  polaris3: {
    name: 'ポラリス3', icon: '🧭', badgeClass: 'badge-polaris3', field: 'univ',
    chapterUnit: 'Unit', chapterPrefix: ch => `Unit ${ch}`, chapterShort: ch => `Unit ${ch}`,
    ruleIcon: '🧭', ruleBadgeText: ex => 'Unit ' + ex.ch + ' ポイント',
    weakRule: { color: '#0e7490', bg: 'rgba(8,145,178,0.12)', border: 'rgba(8,145,178,0.35)', text: ex => `🧭 ${ex.rule.title}` }
  },
  toplevel: {
    name: 'トップレベル', icon: '🎓', badgeClass: 'badge-toplevel', field: 'univ',
    chapterUnit: 'Lecture', chapterPrefix: ch => `Lecture ${ch}`, chapterShort: ch => `Lec.${ch}`,
    ruleIcon: '🎓', ruleBadgeText: ex => 'Lecture ' + ex.ch + ' ポイント',
    weakRule: { color: '#059669', bg: 'rgba(5,150,105,0.12)', border: 'rgba(5,150,105,0.35)', text: ex => `🎓 ${ex.rule.title}` }
  },
  // tokkou は既存の「世界一」（TOEIC 文法）とは別の本。章はテーマで、Section 名は rule.category に入っている
  tokkou: {
    name: '世界一 特別講座', icon: '📚', badgeClass: 'badge-tokkou', field: 'univ',
    chapterUnit: 'テーマ', chapterPrefix: ch => `テーマ ${ch}`, chapterShort: ch => `テーマ${ch}`,
    ruleIcon: '📚', ruleBadgeText: ex => 'テーマ ' + ex.ch,
    weakRule: { color: '#be123c', bg: 'rgba(225,29,72,0.10)', border: 'rgba(225,29,72,0.35)', text: ex => `📚 ${ex.rule.title}` }
  }
};
const GRAMMAR_BOOK_IDS = Object.keys(GRAMMAR_BOOKS);

// 問題がどの本のものか。ex.b が無ければ世界一
function bookOf(ex) {
  return ex.b || 'sekai';
}

// 別の ID と同じ問題（本の復習テストの再掲など。データの dup が残す方の ID）。通常の出題・章の一覧・
// 本ごとの件数・進み具合には数えない。データと ID は残すので、苦手リスト・ラベル・出題の続きからは
// 今までどおり引ける（学習記録は書き換えない）。苦手リストに入っているものは、苦手として出題もする
function isGrammarRepeat(ex) {
  return Boolean(ex && ex.dup);
}

// 再掲を除いた文法問題（件数と章の一覧の母集団）。テストが RAW_GRAMMAR を書き換えるので、毎回数える
function uniqueGrammar() {
  return RAW_GRAMMAR.filter(g => !isGrammarRepeat(g));
}

// 本の設定。知らない本は世界一として扱う（本ごとの表示が揃わない問題でも落ちないように）
function grammarBook(b) {
  return GRAMMAR_BOOKS[b] || GRAMMAR_BOOKS.sekai;
}

// 「👑 金の文法」のような、アイコンつきの本の名前
function grammarBookTitle(b) {
  const book = grammarBook(b);
  return `${book.icon} ${book.name}`;
}

function getBookBadge(b) {
  const book = grammarBook(b);
  return `<span class="grammar-book-badge ${book.badgeClass}">${grammarBookTitle(b)}</span>`;
}

function getChapterLabel(b, ch, chTitle) {
  const prefix = grammarBook(b).chapterPrefix(ch);
  return chTitle ? `${prefix} ${chTitle}` : prefix;
}

function grammarChoiceLabel(idx) {
  return ['A', 'B', 'C', 'D', 'E', 'F'][idx] || String.fromCharCode(65 + idx);
}

// 本ごとの章の一覧。key は「本:章」（章の番号は本ごとに振られていて重なるので、本とセットで区別する）
function grammarChapterKey(ex) {
  return `${bookOf(ex)}:${ex.ch}`;
}

function getGrammarChaptersList(b) {
  const book = b || state.grammarBook || 'all';
  const pool = book === 'all' ? uniqueGrammar() : uniqueGrammar().filter(g => bookOf(g) === book);
  if (book === 'all') {
    // 「すべて」のときは、4 冊の章を本の名前つきで並べる（本をまたいで複数選べる）。key は「本:章」
    const all = [{ key: 'all', ch: 'all', title: `全問 (${pool.length}問)` }];
    GRAMMAR_BOOK_IDS.forEach(bk => {
      const bookPool = pool.filter(g => bookOf(g) === bk);
      const seenCh = new Set();
      bookPool.forEach(g => {
        if (seenCh.has(g.ch)) return;
        seenCh.add(g.ch);
        const count = bookPool.filter(x => x.ch === g.ch).length;
        all.push({ key: `${bk}:${g.ch}`, ch: g.ch, title: `${grammarBookTitle(bk)} ${getChapterLabel(bk, g.ch, g.ch_title)} (${count}問)` });
      });
    });
    return all;
  }
  const chapters = [];
  const seen = new Set();
  pool.forEach(g => {
    if (seen.has(g.ch)) return;
    seen.add(g.ch);
    const count = pool.filter(x => x.ch === g.ch).length;
    const chapLabel = getChapterLabel(book, g.ch, g.ch_title);
    chapters.push({ key: `${book}:${g.ch}`, ch: g.ch, title: `${chapLabel} (${count}問)` });
  });
  const info = grammarBook(book);
  const allTitle = `${info.name} 全${chapters.length}${info.chapterUnit} (${pool.length}問)`;
  return [{ key: 'all', ch: 'all', title: allTitle }, ...chapters];
}
const getGrammarChapters = getGrammarChaptersList;

function renderGrammarChapterFilters() {
  const gcf = document.getElementById('grammar-chapter-filters');
  if (!gcf) return;
  
  const chapters = getGrammarChaptersList();
  let html = '';
  if (state.grammarRule !== null) {
    html += `<button class="chip active rule-filter-chip" data-clear-rule="1">金のルール ${state.grammarRule} で絞り込み中 ✕</button>`;
  }
  chapters.forEach(c => {
    const isActive = state.grammarRule === null && (c.key === 'all' ? state.grammarChapter.length === 0 : state.grammarChapter.includes(c.key));
    html += `<button class="chip ${isActive ? 'active' : ''}" data-gchapter="${c.key}">${c.title}</button>`;
  });
  gcf.innerHTML = html;

  gcf.querySelectorAll('.chip').forEach(btn => {
    btn.addEventListener('click', e => {
      const val = e.currentTarget.dataset.gchapter;
      state.grammarRule = null;
      if (val === undefined || val === 'all') {
        state.grammarChapter = [];
      } else if (state.grammarChapter.includes(val)) {
        state.grammarChapter = state.grammarChapter.filter(k => k !== val);
      } else {
        const order = getGrammarChaptersList().map(c => c.key); // 一覧の並び順にそろえる
        state.grammarChapter = order.filter(k => k === val || state.grammarChapter.includes(k));
      }
      renderGrammarChapterFilters();
      applyGrammarFilters();
    });
  });
}

// フィルタードロワーの本別ボタンの問題数をデータから数えて書く（index.html には数字を書かない。再掲は数えない）
function updateGrammarBookSegmentCounts() {
  const gbs = document.getElementById('grammar-book-segments');
  if (!gbs) return;
  const items = uniqueGrammar();
  gbs.querySelectorAll('.segment').forEach(btn => {
    const span = btn.querySelector('.gbook-count, span');
    if (!span) return;
    const bookId = btn.dataset.gbook;
    const count = bookId === 'all'
      ? items.length
      : items.filter(g => bookOf(g) === bookId).length;
    span.textContent = `(${count})`;
  });
}

function initGrammarFilters() {
  updateGrammarBookSegmentCounts();
  // Book segments
  const gbs = document.getElementById('grammar-book-segments');
  if (gbs) {
    gbs.querySelectorAll('.segment').forEach(btn => {
      btn.addEventListener('click', e => {
        gbs.querySelectorAll('.segment').forEach(b => b.classList.remove('active'));
        const target = e.currentTarget;
        target.classList.add('active');
        state.grammarBook = target.dataset.gbook;
        state.grammarChapter = [];
        state.grammarRule = null;
        renderGrammarChapterFilters();
        applyGrammarFilters();
      });
    });
  }

  renderGrammarChapterFilters();

  document.querySelectorAll('#grammar-weak-segments .segment').forEach(btn => {
    btn.addEventListener('click', e => {
      document.querySelectorAll('#grammar-weak-segments .segment').forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
      state.grammarWeakFilter = e.currentTarget.dataset.gweak;
      applyGrammarFilters();
    });
  });
}

// 苦手フィルタ以外の絞り込み（本・章・ルール）
function grammarMatchesBaseFilters(ex) {
  const itemBook = bookOf(ex);
  if (state.grammarBook !== 'all' && itemBook !== state.grammarBook) return false;
  if (state.grammarChapter.length > 0 && !state.grammarChapter.includes(grammarChapterKey(ex))) return false;
  if (state.grammarRule !== null && ex.rule?.number !== state.grammarRule) return false;
  return true;
}

// 今の絞り込みに合う文法問題（並べ替える前）
function filteredGrammar() {
  // ラベルで絞り込み中は、そのラベルの問題のうち、ほかの条件にも合うものだけ
  const labelKeys = state.grammarLabel ? new Set(StudyCore.itemsOf(state.labels, state.grammarLabel).map(x => x.key)) : null;
  return RAW_GRAMMAR.filter(ex => {
    if (labelKeys && !labelKeys.has(`g:${ex.id}`)) return false;
    if (!grammarMatchesBaseFilters(ex)) return false;
    const entry = state.grammarWeakData[ex.id];
    // 再掲は、苦手リストに入っているか、絞り込み中のラベルが付いているときだけ出す
    if (isGrammarRepeat(ex) && !entry && !labelKeys) return false;
    if (state.grammarWeakFilter === 'weak_only' && !entry) return false;
    if (state.grammarWeakFilter === 'weak_unlearned' && !entry && state.grammarSeen.has(ex.id)) return false;
    if (state.grammarWeakFilter === 'due' && !(entry && isDue(entry))) return false;
    return true;
  });
}

function applyGrammarFilters() {
  clearNearDrill(); // フィルターで出題し直すので、近い問題の出題は終わり
  // 教材順は 本順（GRAMMAR_BOOK_IDS）→ 章（ch）→ 本の問題番号（ポラリス2は rule.number、その他は id）
  state.grammarPool = arrangePool(
    filteredGrammar(),
    state.grammarOrder,
    (a, b) => StudyCore.compareGrammarBookOrder(a, b, GRAMMAR_BOOK_IDS)
  );
  resetReview();
  state.currentGrammarIndex = 0;
  state.grammarScore = 0;
  state.grammarAnsweredCount = 0;
  updateGrammarWeakBadge();
  updateFilterSummary();
  checkFilterNudge();
  renderCurrentGrammar();
}

// グラフの「近い問題を解く」から呼ぶ。ids の順に出題する。採点・苦手の記録は通常の出題と同じ。
// 通常の出題の続き（SESSION_KEY・本ごとの続き）は書き換えない。出題できたら true
// kind: 'theme'（レーダーから、テーマの問題をまとめて解く）か、それ以外は 'near'（近い問題）。演習画面の上の表示の書き方だけが変わる
function startGrammarCustomDrill(ids, label, kind) {
  const pool = (Array.isArray(ids) ? ids : []).map(id => GRAMMAR_BY_ID.get(id)).filter(Boolean);
  if (pool.length === 0) return false;
  saveSession();                                   // 今の続き（通常の、または前の近い問題の）を先に保存する
  if (state.app !== 'grammar') setApp('grammar');  // 単語から来たときは文法に切り替える（表示の切り替えも含む）
  resetReview();
  Object.assign(state, {
    grammarPool: pool,
    currentGrammarIndex: 0,
    grammarScore: 0,
    grammarAnsweredCount: 0,
    nearDrill: { label: String(label == null ? '' : label).slice(0, 60), kind: kind === 'theme' ? 'theme' : 'near' },
  });
  updateGrammarWeakBadge();
  updateFilterSummary();
  renderCurrentGrammar();
  return true;
}

// 近い問題の出題をやめて、通常の出題の続き（なければ今のフィルターで出題し直し）に戻る
function exitNearDrill() {
  clearNearDrill();
  if (!restoreSession('grammar')) return applyGrammarFilters();
  updateGrammarWeakBadge();
  updateFilterSummary();
  renderCurrentGrammar();
}

// 演習画面の上の「〈名前〉に近い N 問 ［解除］」（テーマの演習なら「〈名前〉の N 問」）。近い問題の出題中だけ出す。要素は初めて出すときに作る
function updateNearDrillBanner() {
  let el = document.getElementById('near-drill-banner');
  if (!nearDrillActive()) { if (el) el.hidden = true; return; }
  if (!el) {
    const quiz = document.getElementById('quiz-container');
    if (!quiz || !quiz.parentNode) return;
    el = document.createElement('div');
    el.id = 'near-drill-banner';
    el.className = 'near-drill-banner';
    el.innerHTML = '<span class="near-drill-label"></span><button type="button" class="near-drill-exit">解除</button>';
    el.querySelector('.near-drill-exit').addEventListener('click', exitNearDrill);
    quiz.parentNode.insertBefore(el, quiz);
  }
  const theme = state.nearDrill.kind === 'theme';
  const label = state.nearDrill.label ? `「${state.nearDrill.label}」${theme ? 'の' : 'に近い'}` : 'グラフで選んだ';
  el.querySelector('.near-drill-label').textContent = `${label} ${state.grammarPool.length} 問`;
  el.hidden = false;
}

function renderCurrentGrammar() {
  destroyActiveOrderUI();
  resetActionBar();
  checkFilterNudge();
  document.getElementById('choices-container').classList.remove('compact');
  const container = document.getElementById('quiz-container');
  const choicesDiv = document.getElementById('choices-container');
  const nextBtn = document.getElementById('next-btn');
  const review = activeReview(state.grammarLog);

  if (state.grammarPool.length === 0) {
    container.innerHTML = `<div class="card"><div class="meaning-display">条件に合う文法問題がありません</div></div>`;
    choicesDiv.innerHTML = '';
    nextBtn.style.display = 'none';
    updateFooter();
    return;
  }

  if (!review && state.currentGrammarIndex >= state.grammarPool.length) {
    // テーマの演習（レーダーのページから）はレーダーへ、近い問題（グラフから）はグラフへ戻る。exitNearDrill で state.nearDrill が消えるので先に決める
    const backToRadar = nearDrillActive() && !!state.nearDrill && state.nearDrill.kind === 'theme';
    container.innerHTML = `<div class="card completion-card">${pomeranianImage('celebrate', 'completion-mascot', 96)}<div class="meaning-display">文法ドリル完了！</div><div style="font-size:14px;color:var(--muted);margin-top:8px;">正答: ${state.grammarScore} / ${state.grammarAnsweredCount}</div>${typeof completionPraiseHtml === 'function' ? completionPraiseHtml(state.grammarScore, state.grammarAnsweredCount) : ''}${typeof sessionReviewHtml === 'function' ? sessionReviewHtml('grammar') : ''}${nearDrillActive() ? `<button type="button" class="home-weak-btn near-drill-back">${backToRadar ? 'レーダーに戻る' : 'グラフに戻る'}</button>` : (typeof completionActionsHtml === 'function' ? completionActionsHtml('grammar') : '')}</div>`;
    const backBtn = container.querySelector('.near-drill-back');
    // 通常の続きに戻してからグラフ（またはレーダー）を開く（解き終えた問題で、通常の続きを上書きしないため）
    if (backBtn) backBtn.addEventListener('click', () => { exitNearDrill(); switchAppPage(backToRadar ? 'radar' : 'graph'); });
    choicesDiv.innerHTML = '';
    nextBtn.style.display = 'none';
    updateFooter();
    return;
  }

  const ex = state.grammarPool[review ? state.reviewIndex : state.currentGrammarIndex];
  if (!review) state.grammarAnswered = false; // 見直し中は今の問題の回答状況に触れない
  choicesDiv.innerHTML = '';
  nextBtn.style.display = 'none';

  const formattedQ = StudyCore.formatGrammarQuestionHtml(ex.q);
  const qType = StudyCore.questionType(ex);
  const badgeText = StudyCore.questionBadge(ex);
  const answerDisplay = StudyCore.formatGrammarAnswer(ex);

  const isKin = ex.b === 'kin';
  const bookBadgeHtml = getBookBadge(ex.b);

  const ruleHtml = (ex.rule && ex.rule.number) ? `
    <div class="grammar-rule-card">
      <div class="grammar-rule-header">
        <span class="grammar-rule-icon">${grammarBook(ex.b).ruleIcon}</span>
        <span class="grammar-rule-badge-text">${grammarBook(ex.b).ruleBadgeText(ex)}</span>
        ${ex.rule.category && ex.rule.category !== `第${ex.ch}章 ${ex.ch_title}` && ex.rule.category !== ex.ch_title ? `<span class="grammar-rule-cat">${ex.rule.category}</span>` : ''}
      </div>
      <div class="grammar-rule-title">${ex.rule.title}</div>
    </div>
  ` : '';

  const phaseInfo = isKin ? (typeof KIN_PHASES !== 'undefined' ? KIN_PHASES.find(p => p.chapter === ex.ch) : null) : null;
  const phaseHtml = (phaseInfo && phaseInfo.phases) ? `
    <details class="grammar-phase-details">
      <summary>💡 第${ex.ch}章 (${escapeHtml(phaseInfo.chapter_title)}) の解き方手順を見る</summary>
      ${renderPhaseSteps(phaseInfo.phases)}
    </details>
  ` : '';

  const gStat = state.grammarStats[String(ex.id)];
  const gStatHtml = `<span id="grammar-stat-badge" class="item-stat-badge"${gStat && gStat.a ? '' : ' hidden'}>${statLabelText(gStat)}</span>`;

  container.innerHTML = `
    <div class="card grammar-card" id="main-card">
      <div class="grammar-meta" style="width:100%;">
        <span class="grammar-badge">${escapeHtml(badgeText)}</span>
        ${bookBadgeHtml}
        ${gStatHtml}
      </div>
      <div class="grammar-question">${formattedQ}</div>
      <div class="grammar-exp-container" id="grammar-exp-box" style="display:none;">
        <div class="grammar-ans-head">
          <div class="grammar-correct-ans">正解: ${escapeHtml(answerDisplay)}</div>
          <button type="button" class="grammar-weak-toggle" id="grammar-weak-toggle"></button>
        </div>
        <div class="grammar-your-ans" id="grammar-your-ans" style="display:none;"></div>
        <div class="grammar-theme-revealed">${getChapterLabel(ex.b, ex.ch, ex.ch_title)} ・${ex.th_title}</div>
        ${ruleHtml}
        ${phaseHtml}
        <div class="grammar-exp-text">${ex.exp}</div>
        ${ex.v && ex.v.length > 0 ? `
          <div class="grammar-vocab-list">
            <div class="grammar-vocab-title">📌 重要語彙</div>
            <div class="grammar-vocab-items">
              ${ex.v.map(v => `<span class="grammar-vocab-item"><strong>${v.word}</strong>: ${v.meaning}</span>`).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;

  const weakToggleBtn = document.getElementById('grammar-weak-toggle');
  if (weakToggleBtn) {
    refreshGrammarWeakToggle(ex);
    weakToggleBtn.onclick = () => toggleGrammarWeakManual(ex);
  }

  if (qType === 'order') {
    activeGrammarOrderUI = GrammarOrderUI.mount(choicesDiv, {
      tokens: ex.tokens || [],
      initialPicked: review && Array.isArray(review.picked) ? review.picked : [],
      readOnly: Boolean(review),
      ex,
      onSubmit: (picked, selectedWords) => handleGrammarOrderAnswer(picked, selectedWords),
    });
  } else if (qType === 'input') {
    const placeholder = escapeHtml(ex.prompt || '英語で入力');
    choicesDiv.innerHTML = `
      <div class="type-input-container grammar-input-box">
        <input type="text" id="grammar-type-input" class="type-input" placeholder="${placeholder}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
        <button type="button" class="type-check-btn" id="grammar-type-check">答え合わせ</button>
      </div>
    `;
    const input = document.getElementById('grammar-type-input');
    const checkBtn = document.getElementById('grammar-type-check');
    if (review) {
      input.value = review.typed || '';
      input.readOnly = true;
      checkBtn.style.display = 'none';
    } else {
      input.focus();
      input.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || state.grammarAnswered) return;
        e.preventDefault();
        e.stopPropagation();
        handleGrammarInputAnswer(input.value);
      });
      checkBtn.onclick = () => handleGrammarInputAnswer(input.value);
    }
  } else {
    (ex.c || []).forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.innerHTML = `<span class="choice-key">${idx + 1}</span><span class="choice-label">${grammarChoiceLabel(idx)}</span><span class="choice-text">${escapeHtml(choice)}</span>`;
      if (!review) btn.onclick = () => handleGrammarAnswer(idx, btn);
      if (review && idx === review.sel && !review.ok) btn.classList.add('wrong');
      choicesDiv.appendChild(btn);
    });
  }

  if (review) {
    if (review.skipped) {
      markGrammarAnswer(ex);
      addReviewBadge('スキップ', 'ng');
    } else {
      if (qType === 'choice' && review.sel !== null && !review.ok) showGrammarYourAnswer(ex, review.sel);
      if (qType === 'input' && review.typed && !review.ok) showGrammarYourRawAnswer(review.typed);
      if (qType === 'order' && Array.isArray(review.picked) && review.picked.length > 0 && !review.ok) {
        showGrammarYourRawAnswer(review.picked.map(i => (ex.tokens || [])[i]).join(' '));
      }
      markGrammarAnswer(ex);
      const skippedDk = review.dk === true || (qType === 'choice' && review.sel === null);
      addReviewBadge(skippedDk ? 'わからない' : (review.ok ? '正解' : '不正解'), review.ok ? 'ok' : 'ng');
      showDuoBanner(review.ok, answerDisplay, { review: true, skipped: skippedDk });
    }
    showNextButton(reviewNext);
  } else {
    if (qType === 'order' || qType === 'input') {
      setSkipVisible(true);
      document.getElementById('skip-btn').onclick = handleGrammarSkip;
    }
    setDontKnowVisible(true);
    document.getElementById('dont-know-btn').onclick = handleGrammarDontKnow;
  }

  if (typeof refreshLabelButton === 'function') refreshLabelButton();
  updateFooter();
}

function refreshGrammarWeakToggle(ex) {
  const btn = document.getElementById('grammar-weak-toggle');
  if (!btn) return;
  const inWeak = Boolean(state.grammarWeakData[ex.id]);
  btn.classList.toggle('is-active', inWeak);
  btn.textContent = inWeak ? '📌 苦手に登録中 ✓' : '📌 苦手に残す';
  btn.setAttribute('aria-pressed', String(inWeak));
}

function toggleGrammarWeakManual(ex) {
  const tombKey = `g:${ex.id}`;
  if (state.grammarWeakData[ex.id]) {
    delete state.grammarWeakData[ex.id];
    markWeakDeleted(tombKey);
  } else {
    const now = Date.now();
    state.grammarWeakData[ex.id] = { streak: 0, added: now, due: now, u: now };
    if (state.weakDeleted && state.weakDeleted[tombKey]) {
      delete state.weakDeleted[tombKey];
      saveJSON(WEAK_DELETED_KEY, state.weakDeleted);
    }
  }
  saveGrammarWeakData();
  refreshGrammarWeakToggle(ex);
}

function handleGrammarAnswer(selectedIdx, btn) {
  if (state.grammarAnswered) return;
  const ex = state.grammarPool[state.currentGrammarIndex];
  const isCorrect = selectedIdx === ex.a;
  const answerDisplay = StudyCore.formatGrammarAnswer(ex);
  playDuoSound(isCorrect);
  showDuoBanner(isCorrect, answerDisplay);

  if (!isCorrect) {
    btn.classList.add('wrong');
    shakeCard();
    showGrammarYourAnswer(ex, selectedIdx);
    recordWeakGrammar(ex, false);
  } else {
    state.grammarScore++;
    recordWeakGrammar(ex, true);
  }
  state.grammarLog[state.currentGrammarIndex] = { ok: isCorrect, sel: selectedIdx };
  revealGrammarAnswer(ex);
}

function handleGrammarOrderAnswer(picked, selectedWords) {
  if (state.grammarAnswered) return;
  const ex = state.grammarPool[state.currentGrammarIndex];
  const isCorrect = StudyCore.checkOrderAnswer(ex, selectedWords);
  const answerDisplay = StudyCore.formatGrammarAnswer(ex);
  playDuoSound(isCorrect);
  showDuoBanner(isCorrect, answerDisplay);

  destroyActiveOrderUI();
  activeGrammarOrderUI = GrammarOrderUI.mount(document.getElementById('choices-container'), {
    tokens: ex.tokens || [],
    initialPicked: picked,
    readOnly: true,
    ex,
  });

  if (!isCorrect) {
    shakeCard();
    showGrammarYourRawAnswer(selectedWords.join(' '));
    recordWeakGrammar(ex, false);
  } else {
    state.grammarScore++;
    recordWeakGrammar(ex, true);
  }
  state.grammarLog[state.currentGrammarIndex] = { ok: isCorrect, picked };
  revealGrammarAnswer(ex);
}

function handleGrammarInputAnswer(rawVal) {
  if (state.grammarAnswered) return;
  const ex = state.grammarPool[state.currentGrammarIndex];
  const res = StudyCore.checkInputAnswer(ex, rawVal);
  if (res.empty) return;
  const answerDisplay = StudyCore.formatGrammarAnswer(ex);
  const input = document.getElementById('grammar-type-input');
  const checkBtn = document.getElementById('grammar-type-check');
  if (input) {
    input.readOnly = true;
    input.blur();
  }
  if (checkBtn) checkBtn.style.display = 'none';

  playDuoSound(res.ok);
  showDuoBanner(res.ok, answerDisplay);
  if (!res.ok) {
    shakeCard();
    showGrammarYourRawAnswer(rawVal.trim());
    recordWeakGrammar(ex, false);
  } else {
    state.grammarScore++;
    recordWeakGrammar(ex, true);
  }
  state.grammarLog[state.currentGrammarIndex] = { ok: res.ok, typed: rawVal };
  revealGrammarAnswer(ex);
}

function showGrammarYourAnswer(ex, selectedIdx) {
  showGrammarYourRawAnswer(`(${grammarChoiceLabel(selectedIdx)}) ${ex.c[selectedIdx]}`);
}

function showGrammarYourRawAnswer(text) {
  const yours = document.getElementById('grammar-your-ans');
  if (!yours) return;
  yours.textContent = `あなたの回答: ${text}`;
  yours.style.display = 'block';
}

// 「スキップ」（整序・記述のみ）: 解説を開かず、成績・苦手・既読を一切動かさずに次の問題へ進む
function handleGrammarSkip() {
  if (state.grammarAnswered) return;
  state.grammarLog[state.currentGrammarIndex] = { ok: false, skipped: true };
  state.currentGrammarIndex++;
  renderCurrentGrammar();
}

// 「わからない」: 正解と解説を見せて苦手に登録。スコアは増やさず、赤表示や揺れは出さない
function handleGrammarDontKnow() {
  if (state.grammarAnswered) return;
  const ex = state.grammarPool[state.currentGrammarIndex];
  const qType = StudyCore.questionType(ex);
  if (qType === 'order') {
    const curPicked = activeGrammarOrderUI ? activeGrammarOrderUI.getPicked() : [];
    destroyActiveOrderUI();
    activeGrammarOrderUI = GrammarOrderUI.mount(document.getElementById('choices-container'), {
      tokens: ex.tokens || [],
      initialPicked: curPicked,
      readOnly: true,
      ex,
    });
  } else if (qType === 'input') {
    const input = document.getElementById('grammar-type-input');
    const checkBtn = document.getElementById('grammar-type-check');
    if (input) {
    input.readOnly = true;
    input.blur();
  }
    if (checkBtn) checkBtn.style.display = 'none';
  }
  playDuoSound(false);
  showDuoBanner(false, StudyCore.formatGrammarAnswer(ex), { skipped: true });
  state.grammarLog[state.currentGrammarIndex] = { ok: false, sel: null, dk: true };
  recordWeakGrammar(ex, false);
  revealGrammarAnswer(ex);
}

function revealGrammarAnswer(ex) {
  state.grammarAnswered = true;
  setSkipVisible(false);
  setDontKnowVisible(false);
  markGrammarAnswer(ex);
  refreshGrammarWeakToggle(ex);

  showNextButton(() => {
    hideDuoBanner();
    state.currentGrammarIndex++;
    renderCurrentGrammar();
  });
  updateFooter();
}

// 正解の選択肢に印を付け、解説を開く。回答直後と見直しで共通
function markGrammarAnswer(ex) {
  if (StudyCore.questionType(ex) === 'choice') {
    const choicesDiv = document.getElementById('choices-container');
    choicesDiv.querySelectorAll('.choice-btn').forEach((b, i) => {
      if (i === ex.a) b.classList.add('correct');
      const mark = i === ex.a ? '✓' : (b.classList.contains('wrong') ? '✗' : '');
      if (mark) b.insertAdjacentHTML('beforeend', `<span class="choice-mark">${mark}</span>`);
      // 回答後は全文表示のまま。タップで記号だけの1行に縮めて解説を広く読める（再タップで戻る）
      b.onclick = () => choicesDiv.classList.toggle('compact');
    });
  }

  const expBox = document.getElementById('grammar-exp-box');
  if (expBox) expBox.style.display = 'block';
}

function recordWeakGrammar(ex, isCorrect) {
  state.grammarAnsweredCount++;
  recordItemStat(state.grammarStats, GRAMMAR_STATS_KEY, ex.id, isCorrect);
  const badge = document.getElementById('grammar-stat-badge');
  if (badge) {
    badge.textContent = statLabelText(state.grammarStats[String(ex.id)]);
    badge.hidden = false;
  }
  updateWeakEntry(state.grammarWeakData, ex.id, isCorrect, `g:${ex.id}`);
  saveGrammarWeakData();
  if (!state.grammarSeen.has(ex.id)) {
    state.grammarSeen.add(ex.id);
    saveGrammarSeen();
  }
}

function obsidianSyncBarHtml() {
  return `
    <div class="filter-row" style="flex-wrap:wrap;margin-bottom:8px;">
      <button class="chip" data-obsidian-export="1">📤 Obsidianへ苦手出力</button>
      <button class="chip" data-obsidian-import="1">📥 Obsidianから同期読込</button>
    </div>`;
}

// 苦手リストの 1 件に出す、金のルール／ポイントの小さな見出し
function weakRuleHtml(ex) {
  const style = grammarBook(ex.b).weakRule;
  if (!style) return `<div style="font-size:11px;color:var(--muted);font-weight:bold;padding:2px 6px;">${ex.rule.title}</div>`;
  return `<div style="font-size:11px;color:${style.color};font-weight:bold;background:${style.bg};padding:2px 6px;border-radius:4px;border:1px solid ${style.border};">${style.text(ex)}</div>`;
}

function renderGrammarWeakList() {
  const container = document.getElementById('weak-list-content');
  const items = Object.keys(state.grammarWeakData)
    .map(id => ({ key: id, entry: state.grammarWeakData[id], ex: GRAMMAR_BY_ID.get(Number(id)) }))
    .filter(x => x.ex);
  document.getElementById('sheet-title').innerText = `苦手リスト（${items.length}）`;
  if (items.length === 0) {
    container.innerHTML = obsidianSyncBarHtml() + '<div style="color:var(--muted);text-align:center;padding:20px;">文法の苦手問題はありません</div>';
    return;
  }
  sortWeakItems(items, (a, b) => StudyCore.compareGrammarBookOrder(a.ex, b.ex, GRAMMAR_BOOK_IDS));

  let html = obsidianSyncBarHtml() + weakListHeader(items, '本・章順');
  items.forEach(({ key, entry, ex }) => {
    const stText = statLabelText(state.grammarStats[String(ex.id)]);
    html += `
      <div class="weak-item" style="flex-direction:column;align-items:flex-start;gap:6px;">
        <div style="display:flex;justify-content:space-between;width:100%;align-items:center;">
          <span style="font-size:11px;color:var(--muted);font-weight:bold;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            ${getBookBadge(ex.b)} ${getChapterLabel(ex.b, ex.ch, ex.ch_title)}
            ${stText ? `<span style="font-weight:normal;">（${stText}）</span>` : ''}
          </span>
          <button class="del-btn" data-remove-weak="${key}">削除</button>
        </div>
        ${ex.rule ? weakRuleHtml(ex) : ''}
        <div class="grammar-weak-q">${StudyCore.formatGrammarQuestionHtml(ex.q)}</div>
        <div style="font-size:12px;color:var(--jade);">正解: ${escapeHtml(StudyCore.formatGrammarAnswer(ex))}</div>
        ${dueLabel(entry)}
      </div>
    `;
  });
  container.innerHTML = html;
}
