// Duolingo風の語句整序（並べ替え）UI部品。window.GrammarOrderUI を公開する。
// 前提: src/grammar-question.js（StudyCore）が先に読み込まれていること。
(function (root) {
  'use strict';

  const DRAG_THRESHOLD_PX = 6;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, ch => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  }

  // 折り返し行を考慮して、ポインター座標 (clientX, clientY) が上段内の何番目 (0..N) の隙間かを求める
  function resolveInsertIndex(chipEls, clientX, clientY, excludePos) {
    const items = [];
    for (let i = 0; i < chipEls.length; i++) {
      if (i === excludePos) continue;
      const r = chipEls[i].getBoundingClientRect();
      items.push({ slotPos: i, r, cy: r.top + r.height / 2, cx: r.left + r.width / 2 });
    }
    if (items.length === 0) return 0;

    // Y座標が近いもの同士を行にまとめる
    const rows = [];
    for (const it of items) {
      const row = rows.find(rw => Math.abs(rw.cy - it.cy) <= Math.max(18, it.r.height * 0.65));
      if (row) {
        row.items.push(it);
        row.top = Math.min(row.top, it.r.top);
        row.bottom = Math.max(row.bottom, it.r.bottom);
        row.cy = (row.top + row.bottom) / 2;
      } else {
        rows.push({ top: it.r.top, bottom: it.r.bottom, cy: it.cy, items: [it] });
      }
    }
    rows.sort((a, b) => a.cy - b.cy);

    // ポインターに最も近い行を選ぶ
    let targetRow = rows[0];
    let bestDist = Infinity;
    for (const rw of rows) {
      const dy = clientY < rw.top ? rw.top - clientY : (clientY > rw.bottom ? clientY - rw.bottom : 0);
      if (dy < bestDist) {
        bestDist = dy;
        targetRow = rw;
      }
    }

    const rowItems = targetRow.items.slice().sort((a, b) => a.cx - b.cx);
    // excludePos を抜いた圧縮インデックス (0..items.length) で挿入先を決める
    const compressedOrder = items.map(x => x.slotPos);
    for (const it of rowItems) {
      if (clientX < it.cx) {
        return compressedOrder.indexOf(it.slotPos);
      }
    }
    const lastInRow = rowItems[rowItems.length - 1];
    return compressedOrder.indexOf(lastInRow.slotPos) + 1;
  }

  function mount(container, opts) {
    const S = root.StudyCore;
    const tokens = Array.isArray(opts && opts.tokens) ? opts.tokens.map(String) : [];
    const readOnly = Boolean(opts && opts.readOnly);
    let picked = Array.isArray(opts && opts.initialPicked)
      ? opts.initialPicked.filter(i => Number.isInteger(i) && i >= 0 && i < tokens.length)
      : [];
    let listeners = [];
    let drag = null;
    let suppressClickUntil = 0;

    const wrap = document.createElement('div');
    wrap.className = 'grammar-order-wrap' + (readOnly ? ' is-readonly' : '');
    container.innerHTML = '';
    container.appendChild(wrap);

    function on(target, type, fn, options) {
      target.addEventListener(type, fn, options);
      listeners.push(() => target.removeEventListener(type, fn, options));
    }

    function selectedTokens() {
      return picked.map(i => tokens[i]);
    }

    function submit() {
      if (readOnly || picked.length === 0) return false;
      if (typeof opts.onSubmit === 'function') {
        opts.onSubmit(picked.slice(), selectedTokens());
      }
      return true;
    }

    function render(caretIndex = null, draggingMeta = null) {
      const usedSet = new Set(picked);
      const diffs = readOnly && opts && opts.ex
        ? S.diffOrderTokens(opts.ex, selectedTokens())
        : null;

      // 上段: 解答スロット
      let ansHtml = '';
      if (picked.length === 0 && caretIndex === null) {
        ansHtml = `<div class="order-placeholder">${readOnly ? '（未回答）' : '語句をタップまたはドラッグして並べる'}</div>`;
      } else {
        // ドラッグ中の除外を除いた論理位置にキャレットを差し込む
        let compressedIdx = 0;
        for (let pos = 0; pos < picked.length; pos++) {
          const isDraggedAnswer = draggingMeta && draggingMeta.source === 'answer' && draggingMeta.slotPos === pos;
          if (!isDraggedAnswer && caretIndex === compressedIdx) {
            ansHtml += '<span class="order-drop-caret" aria-hidden="true"></span>';
          }
          const bankIdx = picked[pos];
          const stateCls = diffs ? (diffs[pos] ? ' is-ok' : ' is-ng') : '';
          const dragCls = isDraggedAnswer ? ' is-dragging-source' : '';
          ansHtml += `<button type="button" class="order-chip in-answer${stateCls}${dragCls}" data-slot-pos="${pos}" data-bank-idx="${bankIdx}"${readOnly ? ' disabled' : ''}>${esc(tokens[bankIdx])}</button>`;
          if (!isDraggedAnswer) compressedIdx++;
        }
        if (caretIndex !== null && caretIndex >= compressedIdx) {
          ansHtml += '<span class="order-drop-caret" aria-hidden="true"></span>';
        }
      }

      // 下段: 語句バンク（readOnly のときは出さない）
      let bankHtml = '';
      if (!readOnly) {
        let unusedSeq = 0;
        const slots = tokens.map((tok, bankIdx) => {
          const used = usedSet.has(bankIdx);
          const isDraggedBank = draggingMeta && draggingMeta.source === 'bank' && draggingMeta.bankIdx === bankIdx;
          const keyNum = !used ? ++unusedSeq : 0;
          const showDummyKey = used && tokens.length <= 9;
          const keyHtml = (keyNum >= 1 && keyNum <= 9)
            ? `<span class="order-chip-key">${keyNum}</span>`
            : (showDummyKey ? '<span class="order-chip-key">0</span>' : '');
          return `<div class="order-bank-slot${used ? ' is-used' : ''}${isDraggedBank ? ' is-dragging-source' : ''}" data-bank-slot="${bankIdx}">` +
            `<button type="button" class="order-chip in-bank" data-bank-idx="${bankIdx}"${used ? ' tabindex="-1" aria-hidden="true" disabled' : ''}>${keyHtml}<span class="order-chip-label">${esc(tok)}</span></button>` +
          `</div>`;
        }).join('');
        bankHtml =
          `<div class="order-bank-zone">${slots}</div>` +
          `<div class="order-controls">` +
            `<button type="button" class="order-reset-btn"${picked.length === 0 ? ' disabled' : ''}>リセット</button>` +
            `<button type="button" class="type-check-btn order-submit-btn"${picked.length === 0 ? ' disabled' : ''}>答え合わせ</button>` +
          `</div>`;
      }

      wrap.innerHTML = `<div class="order-answer-zone">${ansHtml}</div>${bankHtml}`;
    }

    function cleanupGhost() {
      if (drag && drag.ghost && drag.ghost.parentNode) {
        drag.ghost.parentNode.removeChild(drag.ghost);
      }
      drag = null;
    }

    function onPointerDown(e) {
      if (readOnly || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const chip = e.target.closest('.order-chip');
      if (!chip || chip.disabled) return;
      const inAnswer = chip.classList.contains('in-answer');
      const slotPos = inAnswer ? Number(chip.dataset.slotPos) : -1;
      const bankIdx = Number(chip.dataset.bankIdx);
      const rect = chip.getBoundingClientRect();
      drag = {
        pointerId: e.pointerId,
        source: inAnswer ? 'answer' : 'bank',
        slotPos,
        bankIdx,
        startX: e.clientX,
        startY: e.clientY,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        width: rect.width,
        height: rect.height,
        text: tokens[bankIdx],
        moved: false,
        caretIndex: null,
        ghost: null,
      };
    }

    function onPointerMove(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
        drag.moved = true;
        try { wrap.setPointerCapture(e.pointerId); } catch (err) { /* 合成イベントなど */ }
        const g = document.createElement('div');
        g.className = 'order-chip order-drag-ghost';
        g.textContent = drag.text;
        g.style.width = `${Math.ceil(drag.width)}px`;
        document.body.appendChild(g);
        drag.ghost = g;
      }
      if (!drag.moved) return;
      e.preventDefault();
      drag.ghost.style.left = `${e.clientX - drag.offsetX}px`;
      drag.ghost.style.top = `${e.clientY - drag.offsetY}px`;

      const ansZone = wrap.querySelector('.order-answer-zone');
      if (!ansZone) return;
      const az = ansZone.getBoundingClientRect();
      const inAnswerZone = e.clientY >= az.top - 28 && e.clientY <= az.bottom + 8 && e.clientX >= az.left - 24 && e.clientX <= az.right + 24;
      let nextCaret = null;
      if (inAnswerZone) {
        const chips = [...ansZone.querySelectorAll('.order-chip.in-answer')];
        nextCaret = resolveInsertIndex(chips, e.clientX, e.clientY, drag.source === 'answer' ? drag.slotPos : -1);
      }
      if (nextCaret !== drag.caretIndex) {
        drag.caretIndex = nextCaret;
        render(nextCaret, drag);
      }
    }

    function finishPointer(e, cancelled) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const d = drag;
      cleanupGhost();
      if (!d.moved) return; // 通常の click に任せる
      suppressClickUntil = Date.now() + 320;
      if (!cancelled) {
        const bankZone = wrap.querySelector('.order-bank-zone');
        const bz = bankZone ? bankZone.getBoundingClientRect() : null;
        if (d.caretIndex !== null) {
          if (d.source === 'bank') {
            picked = S.orderInsertAt(picked, d.bankIdx, d.caretIndex, tokens.length);
          } else {
            picked = S.orderMove(picked, d.slotPos, d.caretIndex);
          }
        } else if (d.source === 'answer' && bz && e.clientY >= bz.top - 12) {
          picked = S.orderRemoveAt(picked, d.slotPos);
        }
      }
      render();
    }

    function onClick(e) {
      if (readOnly) return;
      if (Date.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const ansChip = e.target.closest('.order-chip.in-answer');
      if (ansChip) {
        picked = S.orderRemoveAt(picked, Number(ansChip.dataset.slotPos));
        render();
        return;
      }
      const bankChip = e.target.closest('.order-chip.in-bank');
      if (bankChip && !bankChip.disabled) {
        picked = S.orderPick(picked, Number(bankChip.dataset.bankIdx), tokens.length);
        render();
        return;
      }
      if (e.target.closest('.order-reset-btn')) {
        picked = [];
        render();
        return;
      }
      if (e.target.closest('.order-submit-btn')) {
        submit();
      }
    }

    on(wrap, 'pointerdown', onPointerDown);
    on(document, 'pointermove', onPointerMove, { passive: false });
    on(document, 'pointerup', e => finishPointer(e, false));
    on(document, 'pointercancel', e => finishPointer(e, true));
    on(wrap, 'click', onClick);

    render();

    return {
      destroy() {
        cleanupGhost();
        listeners.forEach(off => off());
        listeners = [];
      },
      pickUnusedOrdinal(ord) {
        if (readOnly || !Number.isInteger(ord) || ord < 0) return false;
        const used = new Set(picked);
        const unused = [];
        for (let i = 0; i < tokens.length; i++) if (!used.has(i)) unused.push(i);
        if (ord >= unused.length) return false;
        picked = S.orderPick(picked, unused[ord], tokens.length);
        render();
        return true;
      },
      popLast() {
        if (readOnly || picked.length === 0) return false;
        picked = S.orderRemoveAt(picked, picked.length - 1);
        render();
        return true;
      },
      submit,
      getPicked() { return picked.slice(); },
      getSelectedTokens: selectedTokens,
    };
  }

  root.GrammarOrderUI = { mount };
})(typeof self !== 'undefined' ? self : this);
