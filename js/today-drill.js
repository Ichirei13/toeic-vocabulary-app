// 今日の復習: 今日の目標の問題数ぶんを自動で組んで出題する（復習画面のカードから始める）。
// 計画のロジックは src/today-review.js（StudyCore.buildTodayPlan など）。このファイルは、今のデータから候補を集め、
// 出題に乗せて、ブロック（単語 → 文法）を順に進める。
// 保存・復元と、通常の出題の続きとの切り分けは js/settings.js（todayDrillActive など）。
// 守ること: 出題中は SESSION_KEY・本ごとの続きに触れない。進み具合はこの端末だけのキー TODAY_DRILL_KEY に置く。

const TODAY_KIND_NAMES = { vocab: '単語', grammar: '文法' };

// 計画に使う候補を集める。単語は前回の教材・前回のモードで、文法は前回の本で数える
function collectTodayCandidates() {
  const last = (typeof homeState !== 'undefined' && homeState && homeState.lastBook) || {};
  const now = Date.now();

  // ---- 単語 ----
  const mode = state.mode || 'e2j';
  const weak = wordWeak(mode) || {};
  const seen = wordSeen(mode) || new Set();
  const firstIndex = new Map(); // 見出し語 → RAW_WORDS の最初の番号（daily と TEPPAN で重複する語は 1 件）
  RAW_WORDS.forEach((w, i) => { if (!firstIndex.has(w.w)) firstIndex.set(w.w, i); });
  const vocabDue = [];
  Object.keys(weak).forEach(word => {
    const entry = weak[word];
    if (isDue(entry) && firstIndex.has(word)) vocabDue.push({ key: firstIndex.get(word), due: Number(entry.due) || now });
  });
  const source = last.vocab || 'all';
  const sourceWords = source === 'all' ? RAW_WORDS : RAW_WORDS.filter(w => w.s === source);
  const vocabNext = dedupeWords(sourceWords)
    .filter(w => !weak[w.w] && !seen.has(w.w))
    .map(w => WORD_INDEX.get(w));

  // ---- 文法 ----
  const book = last.grammar || 'all';
  const grammarDue = [];
  Object.keys(state.grammarWeakData).forEach(id => {
    const entry = state.grammarWeakData[id];
    const key = Number(id);
    if (isDue(entry) && GRAMMAR_BY_ID.has(key)) grammarDue.push({ key, due: Number(entry.due) || now });
  });
  const bookItems = uniqueGrammar()
    .filter(g => book === 'all' || bookOf(g) === book)
    .sort((a, b) => StudyCore.compareGrammarBookOrder(a, b, GRAMMAR_BOOK_IDS));
  const unseen = bookItems.filter(g => !state.grammarWeakData[g.id] && !state.grammarSeen.has(g.id));
  // 前回選んでいた章（のうち本の順で最初のもの）以降から始める。その章が解き終わっていれば、次の章から
  const preset = (typeof homeState !== 'undefined' && homeState && homeState.presets && homeState.presets[`grammar:${book}`]) || {};
  const chosen = new Set(Array.isArray(preset.grammarChapter) ? preset.grammarChapter : []);
  let grammarNext = unseen;
  if (chosen.size > 0) {
    const order = new Map(getGrammarChaptersList(book).map((c, i) => [c.key, i]));
    const startAt = Math.min(...[...chosen].map(k => (order.has(k) ? order.get(k) : Infinity)));
    if (Number.isFinite(startAt)) {
      grammarNext = StudyCore.startFrom(unseen, g => (order.has(grammarChapterKey(g)) ? order.get(grammarChapterKey(g)) : -1) >= startAt);
    }
  }
  return {
    vocab: { due: vocabDue, next: vocabNext },
    grammar: { due: grammarDue, next: grammarNext.map(g => g.id) },
  };
}

// 今の状態から計画を組む（保存はしない）
function buildTodayPlanNow() {
  const day = (typeof dailyActivity !== 'undefined' && dailyActivity.days && dailyActivity.days[localDateStr()]) || {};
  return StudyCore.buildTodayPlan({
    goal: typeof prefs !== 'undefined' ? prefs.dailyGoal : 0,
    answeredToday: day.a || 0,
    ...collectTodayCandidates(),
  });
}

// 保存してある今日の計画（途中のもの）。なければ null。読むだけで、壊れていても消さない
function peekTodayPlan() {
  let raw = null;
  try { raw = localStorage.getItem(TODAY_DRILL_KEY); } catch (e) { return null; }
  if (raw === null) return null;
  try { return StudyCore.sanitizePlan(JSON.parse(raw), todayDateString(), isKnownTodayKey); } catch (e) { return null; }
}

// 新しく組んで始める。出せる問題がなければ false
function startTodayDrill() {
  const built = buildTodayPlanNow();
  if (built.blocks.length === 0) return false;
  const mode = state.mode || 'e2j';
  const plan = {
    date: todayDateString(),
    blocks: built.blocks.map(b => (b.kind === 'vocab' ? { kind: 'vocab', mode, keys: b.keys } : { kind: 'grammar', keys: b.keys })),
    block: 0, index: 0, score: 0, answered: 0,
  };
  // 今の通常の出題の続きを先に残す（途中の近い問題・今日の復習は、その専用のキーに残る）
  if (typeof recordCurrentBookPreset === 'function') recordCurrentBookPreset();
  if (typeof saveBookSessionSnapshot === 'function') saveBookSessionSnapshot();
  saveSession();
  clearNearDrill();
  clearTodayDrill();
  writeTodayDrill(plan);
  enterTodayBlock(plan.blocks[0].kind);
  TesterLog.bump('today');
  return true;
}

// 保存してある計画の続きから。なければ false
function resumeTodayDrill() {
  const plan = peekTodayPlan();
  if (!plan) return false;
  clearNearDrill();
  writeTodayDrill(plan);
  enterTodayBlock(plan.blocks[plan.block].kind);
  return true;
}

// ブロックの出題画面を開く。setApp が保存した計画を読んで、そのブロックの問題を出題に戻す
function enterTodayBlock(kind) {
  setApp(kind);
  switchAppPage('practice');
}

// 次のブロックへ（完了画面の「次へ」）
function advanceTodayDrill() {
  const plan = state.todayDrill;
  if (!plan || plan.block + 1 >= plan.blocks.length) return;
  plan.block += 1;
  plan.index = 0;
  plan.score = 0;
  plan.answered = 0;
  writeTodayDrill(plan);
  enterTodayBlock(plan.blocks[plan.block].kind);
}

// 今日の復習をやめて、通常の出題の続き（なければ今のフィルターで出題し直し）に戻る
function exitTodayDrill(toReview) {
  const app = todayDrillKind() || state.app;
  clearTodayDrill();
  if (app === 'grammar') {
    if (!restoreSession('grammar')) applyGrammarFilters();
    else { updateGrammarWeakBadge(); updateFilterSummary(); renderCurrentGrammar(); }
  } else if (!restoreSession('vocab')) {
    applyFilters();
  } else {
    updateWeakBadge(); updateFilterSummary(); renderCurrent();
  }
  if (toReview) switchAppPage('review');
}

// ブロックを解き終えた画面のボタン。次のブロックがあれば「次へ」、なければ完了
function todayDrillCompletionHtml() {
  const plan = state.todayDrill;
  if (!plan) return '';
  const next = plan.blocks[plan.block + 1];
  const back = '<button type="button" class="home-weak-btn" data-today-action="finish">復習ページへ</button>';
  if (next) {
    return `<div class="completion-actions"><button type="button" class="home-weak-btn solve" data-today-action="next">次へ：${TODAY_KIND_NAMES[next.kind]} ${next.keys.length} 問</button>${back}</div>`;
  }
  return `<div class="today-done">今日の復習 完了！</div><div class="completion-actions">${back}</div>`;
}

// 演習画面の上の「今日の復習・単語 12 問（1/2）［解除］」。出題中だけ出す（近い問題のバナーと同じ作り）
function updateTodayDrillBanner() {
  let el = document.getElementById('today-drill-banner');
  if (!todayDrillActive()) { if (el) el.hidden = true; return; }
  if (!el) {
    const quiz = document.getElementById('quiz-container');
    if (!quiz || !quiz.parentNode) return;
    el = document.createElement('div');
    el.id = 'today-drill-banner';
    el.className = 'near-drill-banner today-drill-banner';
    el.innerHTML = '<span class="near-drill-label"></span><button type="button" class="near-drill-exit" data-today-action="exit">解除</button>';
    quiz.parentNode.insertBefore(el, quiz);
  }
  el.querySelector('.near-drill-label').textContent = `今日の復習・${StudyCore.blockLabel(state.todayDrill)}`;
  el.hidden = false;
}

// 復習画面の先頭のカード
function todayReviewCardHtml() {
  const resume = peekTodayPlan();
  const head = sub => `<div class="review-block-head"><h3>📅 今日の復習</h3><span class="review-block-sub">${sub}</span></div>`;
  if (resume) {
    const left = StudyCore.remaining(resume);
    return `
      <section class="review-block today-review-card" aria-label="今日の復習">
        ${head('途中から再開できます')}
        <p class="today-review-desc">${StudyCore.blockLabel(resume)}の途中です。残り <b>${left}</b> 問。</p>
        <div class="review-block-actions">
          <button type="button" class="home-weak-btn solve" data-today-action="resume">続きから（残り ${left} 問）</button>
          <button type="button" class="home-weak-btn" data-today-action="start">組み直して始める</button>
        </div>
      </section>`;
  }
  const built = buildTodayPlanNow();
  const total = StudyCore.countKeys(built);
  const day = (typeof dailyActivity !== 'undefined' && dailyActivity.days && dailyActivity.days[localDateStr()]) || {};
  const goal = typeof prefs !== 'undefined' ? prefs.dailyGoal : 0;
  const sub = goal > 0 && goal - (day.a || 0) > 0 ? '今日の目標の残り' : `目標なし・達成済みは ${StudyCore.FALLBACK_SIZE} 問`;
  if (total === 0) {
    return `
      <section class="review-block today-review-card" aria-label="今日の復習">
        ${head(sub)}
        <p class="today-review-desc">今日出せる問題がありません（要復習の苦手も、続きの未出題もありません）。</p>
        <div class="review-block-actions"><button type="button" class="home-weak-btn solve" disabled>今日の復習を始める</button></div>
      </section>`;
  }
  const parts = built.blocks.map(b => `${TODAY_KIND_NAMES[b.kind]} ${b.keys.length} 問`).join(' → ');
  return `
    <section class="review-block today-review-card" aria-label="今日の復習">
      ${head(sub)}
      <p class="today-review-desc">${parts}（うち要復習 ${built.counts.review} 問・続き ${total - built.counts.review} 問）</p>
      <div class="review-block-actions">
        <button type="button" class="home-weak-btn solve" data-today-action="start">今日の復習を始める（${total} 問）</button>
      </div>
    </section>`;
}

// ボタン（復習画面のカード・完了画面・バナー）。どれも描き直されるので、document で受ける
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-today-action]');
  if (!btn || btn.disabled) return;
  const action = btn.dataset.todayAction;
  if (action === 'start') startTodayDrill();
  else if (action === 'resume') resumeTodayDrill();
  else if (action === 'next') advanceTodayDrill();
  else if (action === 'finish') exitTodayDrill(true);
  else if (action === 'exit') exitTodayDrill(false);
});
