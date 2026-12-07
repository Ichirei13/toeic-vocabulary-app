// ==================== 苦手リスト ====================
// 下のシートに出す一覧。単語はモードごとに別の苦手記録を持つので、モードを切り替えて見る。
// 並び替えは state.weakSort（設定に保存される）。クリックの振り分けは末尾の委譲ハンドラ。

function renderWeakList() {
  if (state.app === 'grammar') renderGrammarWeakList();
  else renderWordWeakList();
  document.getElementById('weak-list-content').insertAdjacentHTML('afterbegin', backupEntryHtml());
}

// items は { entry } を持つ配列。order は「ABC順」「本・章順」の比べ方
// （weakSort が new / old / due 以外のときと、'order' を選んだときに使う）
function sortWeakItems(items, order) {
  const compare = {
    new: (a, b) => b.entry.added - a.entry.added,
    old: (a, b) => a.entry.added - b.entry.added,
    due: (a, b) => a.entry.due - b.entry.due,
    order,
  }[state.weakSort] || order;
  return items.sort(compare);
}

// 件数・要復習数と並び替えボタン（単語・文法共通）
function weakListHeader(items, orderLabel) {
  const { mode, days, graduateStreak } = getWeakSettings();
  const due = items.filter(x => isDue(x.entry)).length;
  const ready = items.filter(x => x.entry && x.entry.streak >= graduateStreak - 1).length;
  const sorts = [['new', '新しい順'], ['old', '古い順'], ['due', '復習日順'], ['order', orderLabel]];
  const modeDesc = mode === 'immediate'
    ? `日付に関係なく、${graduateStreak}回正解すると苦手から外れます（テスト対策）`
    : `復習日（${days === 1 ? '翌日' : `${days}日後`}）に正解すると苦手から外れます（${graduateStreak}回正解で克服）`;
  return `
    <div class="weak-list-summary">
      苦手 ${items.length}件（要復習: <strong>${due}</strong>件 ・ あと1回で克服: ${ready}件）<br>
      ${modeDesc}
    </div>
    <div class="filter-row" style="flex-wrap:wrap;margin-bottom:4px;">
      ${sorts.map(([k, label]) => `<button class="chip ${state.weakSort === k ? 'active' : ''}" data-weak-sort="${k}">${label}</button>`).join('')}
    </div>`;
}

// 単語帳PDFのオプション（日本語を赤字・確認テスト）と出力ボタン。押したときの動きは末尾の委譲ハンドラと js/weak-print.js
function wordbookControlsHtml() {
  const chip = (opt, on, label) => `<button class="chip ${on ? 'active' : ''}" data-wordbook-opt="${opt}">${label}</button>`;
  return `
    <div class="filter-row" style="flex-wrap:wrap;margin-bottom:4px;">
      ${chip('red', state.wordbookRed, '日本語を赤字')}
      ${chip('test', state.wordbookTest, '確認テスト')}
      <button class="chip" data-wordbook-print>単語帳PDF</button>
    </div>`;
}

function renderWordWeakList() {
  const container = document.getElementById('weak-list-content');
  const mode = state.weakListMode;
  const data = wordWeak(mode);
  const items = Object.keys(data)
    .map(k => ({ key: k, entry: data[k], word: WORD_BY_HEADWORD.get(k) }))
    .filter(x => x.word);
  document.getElementById('sheet-title').innerText = `苦手リスト ${MODE_LABELS[mode]}（${items.length}）`;
  // 苦手はモードごとに記録しているので、他のモードの記録も切り替えて見られるようにする
  let html = `<div class="filter-row weak-mode-row">
    ${VOCAB_MODES.map(m => `<button class="chip ${m === mode ? 'active' : ''}" data-weak-mode="${m}">${MODE_LABELS[m]} ${Object.keys(wordWeak(m)).length}</button>`).join('')}
  </div>`;
  if (items.length === 0) {
    container.innerHTML = html + `<p>${MODE_LABELS[mode]}の苦手な単語はありません。</p>`;
    return;
  }
  sortWeakItems(items, (a, b) => a.key.localeCompare(b.key, 'en', { sensitivity: 'base' }));

  html += weakListHeader(items, 'ABC順');
  html += wordbookControlsHtml();
  items.forEach(({ key, entry, word }) => {
    const stText = wordStatLabel(key, mode);
    html += `
      <div class="weak-item">
        <div style="flex:1;min-width:0;">
          <div class="weak-word">${escapeHtml(word.w)}${stText ? ` <span style="font-family:sans-serif;font-size:11px;font-weight:normal;color:var(--muted);">（${stText}）</span>` : ''}</div>
          <div class="weak-meaning">${escapeHtml(word.m)}</div>
          ${dueLabel(entry)}
          ${wordTipDetailHtml(word)}
        </div>
        <button class="del-btn" data-remove-weak="${escapeHtml(key)}">削除</button>
      </div>
    `;
  });
  container.innerHTML = html;
}

// ---- 一覧の行ごとの「覚え方」（単語）と「解説」（文法） ----
// 行に折りたたみを付け、開いたときに初めて中身を作る（苦手が数百件あっても、一覧を開く動きが重くならない）。
// 苦手リストとラベルの一覧が使う。中身は出題画面と同じ文章（単語の豆知識 data/tips.js、文法の解説 ex.exp）。
// 出題画面用の id つきの要素（#tip-box など）は、一覧の中で重複するので使わない

const LAZY_DETAIL_LABELS = { tip: '覚え方', exp: '解説' };

function lazyDetailHtml(kind, key) {
  return `<details class="lazy-detail" data-lazy-detail="${kind}" data-detail-key="${escapeHtml(String(key))}"><summary>${LAZY_DETAIL_LABELS[kind]}</summary><div class="lazy-detail-body"></div></details>`;
}

// 豆知識がある単語だけ
function wordTipDetailHtml(word) {
  return word && typeof WORD_TIPS !== 'undefined' && WORD_TIPS[word.w] ? lazyDetailHtml('tip', word.w) : '';
}

// 解説がある問題だけ
function grammarExpDetailHtml(ex) {
  return ex && ex.exp ? lazyDetailHtml('exp', ex.id) : '';
}

// 開いたときに入れる中身。データが見つからなければ空
function lazyDetailBodyHtml(kind, key) {
  if (kind === 'tip') {
    const tip = typeof WORD_TIPS !== 'undefined' ? WORD_TIPS[key] : '';
    return tip ? `<div class="tip-box"><span class="tip-label">${pomeranianImage('status-idea', 'tip-mascot', 20)} 豆知識</span>${escapeHtml(tip)}</div>` : '';
  }
  if (kind === 'exp') {
    const ex = GRAMMAR_BY_ID.get(Number(key));
    return ex && ex.exp ? `<div class="grammar-exp-text">${renderGrammarExpHtml(ex)}</div>` : '';
  }
  return '';
}

// 苦手から外す。削除した印（markWeakDeleted）も残すのは、バックアップや Drive の統合で、
// 別の端末に残っている古い記録から苦手に復活しないようにするため
function removeWeak(key) {
  if (state.app === 'grammar') {
    delete state.grammarWeakData[key];
    markWeakDeleted(`g:${key}`);
    saveGrammarWeakData();
  } else {
    delete wordWeak(state.weakListMode)[key];
    markWeakDeleted(`w:${state.weakListMode}:${key}`);
    saveWeakData();
  }
  renderWeakList();
}

// 下から出るシートの中身（#weak-list-content）は、苦手リスト・金のルール章ガイド・バックアップで使い回す。
// 中のボタンのクリックを、data 属性で見て振り分ける
document.getElementById('weak-list-content').addEventListener('click', e => {
  const backupBtn = e.target.closest('[data-backup]');
  if (backupBtn) return handleBackupAction(backupBtn.dataset.backup);

  const chBtn = e.target.closest('[data-guide-ch]');
  if (chBtn) {
    const v = chBtn.dataset.guideCh;
    state.guideChapter = v === 'all' ? 'all' : Number(v);
    renderRuleGuide();
    return;
  }
  const solveBtn = e.target.closest('[data-solve-rule]');
  if (solveBtn) return startRuleDrill(Number(solveBtn.dataset.solveRule));

  const modeBtn = e.target.closest('[data-weak-mode]');
  if (modeBtn) {
    state.weakListMode = modeBtn.dataset.weakMode;
    renderWeakList();
    return;
  }
  const sortBtn = e.target.closest('[data-weak-sort]');
  if (sortBtn) {
    state.weakSort = sortBtn.dataset.weakSort;
    saveSettings();
    renderWeakList();
    return;
  }
  const wordbookOpt = e.target.closest('[data-wordbook-opt]');
  if (wordbookOpt) {
    const key = wordbookOpt.dataset.wordbookOpt === 'red' ? 'wordbookRed' : 'wordbookTest';
    state[key] = !state[key];
    saveSettings();
    renderWeakList();
    return;
  }
  if (e.target.closest('[data-wordbook-print]')) return openWordbook();
  const delBtn = e.target.closest('[data-remove-weak]');
  if (delBtn) removeWeak(delBtn.dataset.removeWeak);
  if (e.target.closest('[data-obsidian-export]')) exportObsidianGrammarSync();
  if (e.target.closest('[data-obsidian-import]')) importObsidianGrammarSync();
});

// 折りたたみを初めて開いたときに、中身を入れる（toggle は上に伝わらないので、捕捉の段階で受ける）
document.getElementById('weak-list-content').addEventListener('toggle', e => {
  const details = e.target;
  if (!details || !details.matches || !details.matches('details[data-lazy-detail]') || !details.open) return;
  const body = details.querySelector('.lazy-detail-body');
  if (!body || body.dataset.filled) return;
  body.innerHTML = lazyDetailBodyHtml(details.dataset.lazyDetail, details.dataset.detailKey);
  body.dataset.filled = '1';
}, true);
