// 文法ドリルの問題形式（choice / order / input）の純粋ロジック。
// DOM にも localStorage にも触れない（ブラウザでは StudyCore.*、Node では require）。
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root.StudyCore = root.StudyCore || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, ch => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  }

  function grammarChoiceLabel(idx) {
    const n = Number.isInteger(idx) && idx >= 0 ? idx : 0;
    return ['A', 'B', 'C', 'D', 'E', 'F'][n] || String.fromCharCode(65 + n);
  }

  function questionType(ex) {
    const t = ex && ex.type;
    if (t === 'order' || t === 'input') return t;
    return 'choice';
  }

  function questionBadge(ex) {
    if (ex && typeof ex.badge === 'string' && ex.badge.trim()) return ex.badge.trim();
    const t = questionType(ex);
    if (t === 'order') return '語句整序';
    if (t === 'input') return '記述';
    if (ex && typeof ex.fix === 'string' && ex.fix.trim()) return '正誤';
    return 'Part 5';
  }

  function formatGrammarAnswer(ex) {
    if (!ex || typeof ex !== 'object') return '';
    const t = questionType(ex);
    if (t === 'order') {
      return Array.isArray(ex.ans) ? ex.ans.join(' ') : '';
    }
    if (t === 'input') {
      if (Array.isArray(ex.ans)) return ex.ans.length > 0 ? String(ex.ans[0]) : '';
      return ex.ans == null ? '' : String(ex.ans);
    }
    const choices = Array.isArray(ex.c) ? ex.c : [];
    const choiceText = choices[ex.a] == null ? '' : String(choices[ex.a]);
    const base = `(${grammarChoiceLabel(ex.a)}) ${choiceText}`;
    if (typeof ex.fix === 'string' && ex.fix.trim()) {
      return `${base} → ${ex.fix.trim()}`;
    }
    return base;
  }

  // 全文字をエスケープしたあと、<u>...</u> だけを下線スパンに、3連続以上のハイフンを空所下線に変換する
  function formatGrammarQuestionHtml(q) {
    return escapeHtml(q)
      .replace(/&lt;u&gt;([\s\S]*?)&lt;\/u&gt;/g, '<span class="grammar-underlined">$1</span>')
      .replace(/-{3,}/g, '<span class="grammar-blank">_______</span>');
  }

  // ==================== 語句整序（order） ====================

  function validBankIdx(bankIdx, totalTokens) {
    return Number.isInteger(bankIdx) && Number.isInteger(totalTokens) && bankIdx >= 0 && bankIdx < totalTokens;
  }

  function orderPick(picked, bankIdx, totalTokens) {
    const cur = Array.isArray(picked) ? picked.slice() : [];
    if (!validBankIdx(bankIdx, totalTokens) || cur.includes(bankIdx)) return cur;
    cur.push(bankIdx);
    return cur;
  }

  function orderInsertAt(picked, bankIdx, insertPos, totalTokens) {
    const cur = Array.isArray(picked) ? picked.slice() : [];
    if (!validBankIdx(bankIdx, totalTokens) || cur.includes(bankIdx)) return cur;
    const pos = Number.isInteger(insertPos) ? Math.max(0, Math.min(cur.length, insertPos)) : cur.length;
    cur.splice(pos, 0, bankIdx);
    return cur;
  }

  function orderMove(picked, fromPos, toPos) {
    const cur = Array.isArray(picked) ? picked.slice() : [];
    if (!Number.isInteger(fromPos) || fromPos < 0 || fromPos >= cur.length) return cur;
    const target = Number.isInteger(toPos) ? Math.max(0, Math.min(cur.length - 1, toPos)) : fromPos;
    if (fromPos === target) return cur;
    const [item] = cur.splice(fromPos, 1);
    cur.splice(target, 0, item);
    return cur;
  }

  function orderRemoveAt(picked, slotPos) {
    const cur = Array.isArray(picked) ? picked.slice() : [];
    if (!Number.isInteger(slotPos) || slotPos < 0 || slotPos >= cur.length) return cur;
    cur.splice(slotPos, 1);
    return cur;
  }

  function normToken(t) {
    return String(t == null ? '' : t)
      .normalize('NFKC')
      .replace(/[’‘]/g, "'")
      .trim()
      .toLowerCase();
  }

  function candidateOrderAnswers(ex) {
    const list = [];
    if (ex && Array.isArray(ex.ans) && ex.ans.length > 0) list.push(ex.ans);
    if (ex && Array.isArray(ex.ansAlt)) {
      for (const alt of ex.ansAlt) {
        if (Array.isArray(alt) && alt.length > 0) list.push(alt);
      }
    }
    return list;
  }

  function checkOrderAnswer(ex, selectedTokens) {
    if (!Array.isArray(selectedTokens) || selectedTokens.length === 0) return false;
    const got = selectedTokens.map(normToken);
    for (const cand of candidateOrderAnswers(ex)) {
      if (cand.length !== got.length) continue;
      if (cand.every((tok, i) => normToken(tok) === got[i])) return true;
    }
    return false;
  }

  function diffOrderTokens(ex, selectedTokens) {
    if (!Array.isArray(selectedTokens)) return [];
    const got = selectedTokens.map(normToken);
    const cands = candidateOrderAnswers(ex);
    if (cands.length === 0) return got.map(() => false);
    let best = cands[0];
    let bestHits = -1;
    for (const cand of cands) {
      let hits = 0;
      for (let i = 0; i < got.length; i++) {
        if (i < cand.length && normToken(cand[i]) === got[i]) hits++;
      }
      if (hits > bestHits) {
        bestHits = hits;
        best = cand;
      }
    }
    return got.map((tok, i) => i < best.length && normToken(best[i]) === tok);
  }

  // ==================== 記述入力（input） ====================

  function normalizeGrammarInput(raw) {
    return String(raw == null ? '' : raw)
      .normalize('NFKC')
      .replace(/[’‘]/g, "'")
      .trim()
      .replace(/[.?!]+$/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function checkInputAnswer(ex, rawInput) {
    const got = normalizeGrammarInput(rawInput);
    if (!got) return { empty: true, ok: false };
    const rawAns = ex && ex.ans;
    const list = Array.isArray(rawAns) ? rawAns : (rawAns == null ? [] : [rawAns]);
    const ok = list.some(a => {
      const target = normalizeGrammarInput(a);
      return target.length > 0 && target === got;
    });
    return { empty: false, ok };
  }

  // 本ごとの問題順番号（seq 明示時は最優先、ポラリス2は rule.number、その他は id を使う）
  function grammarBookItemNumber(ex) {
    if (!ex || typeof ex !== 'object') return 0;
    if (Number.isInteger(ex.seq)) return ex.seq;
    const book = ex.b || 'sekai';
    if (book === 'polaris2' && ex.rule && Number.isInteger(ex.rule.number)) {
      return ex.rule.number;
    }
    return Number(ex.id) || 0;
  }

  function compareGrammarBookOrder(a, b, bookOrderList) {
    const books = Array.isArray(bookOrderList) ? bookOrderList : ['kin', 'sekai', 'polaris2', 'polaris3', 'toplevel', 'tokkou'];
    const rankOf = ex => {
      const idx = books.indexOf((ex && ex.b) || 'sekai');
      return idx >= 0 ? idx : 99;
    };
    return (
      rankOf(a) - rankOf(b) ||
      (Number(a && a.ch) || 0) - (Number(b && b.ch) || 0) ||
      grammarBookItemNumber(a) - grammarBookItemNumber(b) ||
      (Number(a && a.id) || 0) - (Number(b && b.id) || 0)
    );
  }

  return {
    grammarChoiceLabel,
    questionType,
    questionBadge,
    formatGrammarAnswer,
    formatGrammarQuestionHtml,
    grammarBookItemNumber,
    compareGrammarBookOrder,
    orderPick,
    orderInsertAt,
    orderMove,
    orderRemoveAt,
    checkOrderAnswer,
    diffOrderTokens,
    normalizeGrammarInput,
    checkInputAnswer,
  };
});
