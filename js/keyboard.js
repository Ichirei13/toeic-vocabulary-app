// ==================== キーボード操作（PC 向け） ====================
// 1〜6 (テンキー・全角・A〜F): 選択肢 / 0: わからない / Enter・スペース: 次へ
// カードモード: スペース: めくる / Enter: めくる・覚えた / 1・←: まだ / 2・→: 覚えた
// L: 🏷（ラベル）/ Esc: 下から出るシートを閉じる

function isShown(el) {
  return el && el.style.display !== 'none' && el.offsetParent !== null;
}

document.addEventListener('keydown', e => {
  // 修飾キー（Command, Ctrl, Alt）が押されている時はブラウザ操作を優先
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  // 解説の読書レイヤーが開いている間の Esc: 蛍光ペンの操作中ならそちらを先に解き、なければレイヤーを閉じる
  if (e.key === 'Escape' && typeof isExplainReaderOpen === 'function' && isExplainReaderOpen()) {
    e.preventDefault();
    if (typeof isHighlightFloatingOpen === 'function' && isHighlightFloatingOpen()) closeHighlightFloatingUI();
    else if (typeof isHighlightPenActive === 'function' && isHighlightPenActive()) resetHighlightPen();
    else closeExplainReader();
    return;
  }

  if (document.getElementById('filter-nudge-modal') && document.getElementById('filter-nudge-modal').classList.contains('open')) {
    // モーダルが開いている間は、背後の問題に答えたり次へ進んだりしない
    if (e.key === 'Escape') dismissNudge();
    return;
  }
  if (document.getElementById('filter-drawer') && document.getElementById('filter-drawer').classList.contains('open')) {
    if (e.key === 'Escape') closeFilterSheet();
    return;
  }
  if (document.getElementById('bottom-sheet').classList.contains('open')) {
    if (e.key === 'Escape') closeSheet();
    return;
  }
  const t = e.target;
  // テキスト入力中はキーボードショートカットを発火させない（回答後の readOnly 欄はショートカットを許可）
  if ((t.tagName === 'INPUT' && !t.disabled && !t.readOnly) || t.tagName === 'TEXTAREA' || t.isContentEditable) return;
  if (typeof currentAppPage !== 'undefined' && currentAppPage !== 'practice') return;

  const dk = document.getElementById('dont-know-btn');
  const nextBtn = document.getElementById('next-btn');
  const press = btn => {
    e.preventDefault();
    btn.click();
  };

  // 全角数字やテンキー対応のための正規化
  const fullToHalf = { '１': '1', '２': '2', '３': '3', '４': '4', '５': '5', '６': '6', '７': '7', '８': '8', '９': '9', '０': '0' };
  const rawKey = fullToHalf[e.key] || e.key;

  // L: 🏷 ボタン（出題中なら回答前でも使える）
  if (/^[lLｌＬ]$/.test(e.key)) {
    const labelBtn = document.getElementById('label-btn');
    if (isShown(labelBtn)) press(labelBtn);
    return;
  }

  // Escape: 蛍光ペンポップオーバーやペンモードを解除（シート閉は上で処理済み）
  if (e.key === 'Escape' && state.app === 'grammar') {
    if (typeof isHighlightFloatingOpen === 'function' && isHighlightFloatingOpen()) {
      e.preventDefault();
      closeHighlightFloatingUI();
      return;
    }
    if (typeof isHighlightPenActive === 'function' && isHighlightPenActive()) {
      e.preventDefault();
      resetHighlightPen();
      return;
    }
  }

  // H: 解説欄が見えているときだけ蛍光ペン ON/OFF
  if (/^[hHｈＨ]$/.test(e.key) && state.app === 'grammar' && isShown(document.getElementById('grammar-exp-box')) && typeof toggleHighlightPen === 'function') {
    e.preventDefault();
    toggleHighlightPen();
    return;
  }

  // 単語カードモード
  if (state.app === 'vocab' && state.mode === 'flash' && document.getElementById('flash-card')) {
    if (rawKey === ' ' || e.code === 'Space') return press(document.getElementById('flash-card'));
    if ((rawKey === '1' || e.code === 'Digit1' || e.code === 'Numpad1' || e.key === 'ArrowLeft') && isShown(dk)) return press(dk);
    if ((rawKey === '2' || e.code === 'Digit2' || e.code === 'Numpad2' || e.key === 'ArrowRight' || e.key === 'Enter') && isShown(nextBtn)) return press(nextBtn);
    return;
  }

  // 文法ドリルの語句整序（回答前・見直し外）: 1〜9 でバンクのチップ選択、Backspace で1つ戻す、Enter で答え合わせ
  if (state.app === 'grammar' && state.reviewIndex === null && !state.grammarAnswered && typeof activeGrammarOrderUI !== 'undefined' && activeGrammarOrderUI) {
    let ord = -1;
    if (/^[1-9]$/.test(rawKey)) ord = Number(rawKey) - 1;
    else if (/^Digit[1-9]$/.test(e.code)) ord = Number(e.code.replace('Digit', '')) - 1;
    else if (/^Numpad[1-9]$/.test(e.code)) ord = Number(e.code.replace('Numpad', '')) - 1;
    if (ord >= 0) {
      e.preventDefault();
      activeGrammarOrderUI.pickUnusedOrdinal(ord);
      return;
    }
    if (e.key === 'Backspace') {
      e.preventDefault();
      activeGrammarOrderUI.popLast();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      activeGrammarOrderUI.submit();
      return;
    }
  }

  // 選択肢インデックス判定（1〜6, テンキー1〜6, A〜Fキー）
  let choiceIdx = -1;
  if (/^[1-6]$/.test(rawKey)) {
    choiceIdx = Number(rawKey) - 1;
  } else if (/^Digit[1-6]$/.test(e.code)) {
    choiceIdx = Number(e.code.replace('Digit', '')) - 1;
  } else if (/^Numpad[1-6]$/.test(e.code)) {
    choiceIdx = Number(e.code.replace('Numpad', '')) - 1;
  } else if (/^[a-fA-F]$/.test(rawKey)) {
    const map = { a: 0, b: 1, c: 2, d: 3, e: 4, f: 5, A: 0, B: 1, C: 2, D: 3, E: 4, F: 5 };
    choiceIdx = map[rawKey];
  }

  // 回答前かどうか判定（内部フラグまたは「わからない」ボタンの表示）
  const isAnswering = state.app === 'grammar'
    ? !state.grammarAnswered
    : (!state.answered && (state.mode === 'e2j' || state.mode === 'j2e'));

  if (choiceIdx >= 0) {
    const buttons = document.querySelectorAll('#choices-container .choice-btn');
    const btn = buttons[choiceIdx];
    if (btn && (isAnswering || isShown(dk))) {
      press(btn);
    }
  } else if ((rawKey === '0' || e.code === 'Digit0' || e.code === 'Numpad0') && (isAnswering || isShown(dk))) {
    if (isShown(dk)) press(dk);
  } else if ((e.key === 'Enter' || rawKey === ' ' || e.code === 'Space') && isShown(nextBtn)) {
    press(nextBtn);
  }
});

