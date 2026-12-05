// 文法解説の蛍光ペン機能の純粋ロジック（DOM にも localStorage にも触れない）。
// 記録の形: { items: { ID: { qid, s, e, c, t, pre, post, u, deleted? } } }
// 削除は deleted: true として残し、Google ドライブ同期・統合で復活させない。
// 関数はすべて引数を書き換えず、新しいオブジェクトを返す。
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root.StudyCore = root.StudyCore || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  const HIGHLIGHT_COLORS = ['y', 'p', 'b'];
  const HIGHLIGHT_ID_RE = /^h_[a-z0-9]{6,16}$/;
  const HIGHLIGHT_TEXT_MAX = 1000;
  const HIGHLIGHT_CONTEXT_MAX = 12;

  const HIGHLIGHT_LABEL_ALL = 'hl:all';
  const HIGHLIGHT_LABEL_BY_COLOR = { y: 'hl:y', p: 'hl:p', b: 'hl:b' };
  const HIGHLIGHT_LABEL_META = {
    'hl:all': { id: 'hl:all', name: '🖍 蛍光ペン（すべて）', color: null },
    'hl:y': { id: 'hl:y', name: '🟡 蛍光ペン（黄）', color: 'y' },
    'hl:p': { id: 'hl:p', name: '🩷 蛍光ペン（ピンク）', color: 'p' },
    'hl:b': { id: 'hl:b', name: '🔵 蛍光ペン（青）', color: 'b' },
  };
  const HIGHLIGHT_LABEL_ORDER = ['hl:all', 'hl:y', 'hl:p', 'hl:b'];

  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const isTime = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const isQid = v => Number.isInteger(v) && v > 0 && v <= 999999999;

  function emptyHighlightStore() {
    return { items: {} };
  }

  function isHighlightId(id) {
    return typeof id === 'string' && HIGHLIGHT_ID_RE.test(id);
  }

  function isHighlightColor(c) {
    return HIGHLIGHT_COLORS.includes(c);
  }

  function isHighlightLabelId(id) {
    return typeof id === 'string' && Object.prototype.hasOwnProperty.call(HIGHLIGHT_LABEL_META, id);
  }

  function highlightColorOfLabel(labelId) {
    return isHighlightLabelId(labelId) ? HIGHLIGHT_LABEL_META[labelId].color : null;
  }

  function sanitizeHighlightStore(raw) {
    const data = { items: {} };
    if (!isObj(raw)) return { data, invalid: raw == null ? 0 : 1 };
    let invalid = 0;
    if (isObj(raw.items)) {
      Object.entries(raw.items).forEach(([id, it]) => {
        const ok = isHighlightId(id)
          && isObj(it)
          && isQid(it.qid)
          && Number.isInteger(it.s) && Number.isInteger(it.e) && it.s >= 0 && it.s < it.e
          && isHighlightColor(it.c)
          && typeof it.t === 'string' && it.t.length >= 1 && it.t.length <= HIGHLIGHT_TEXT_MAX
          && typeof it.pre === 'string' && it.pre.length <= HIGHLIGHT_CONTEXT_MAX
          && typeof it.post === 'string' && it.post.length <= HIGHLIGHT_CONTEXT_MAX
          && isTime(it.u)
          && (it.deleted === undefined || it.deleted === true);
        if (!ok) { invalid++; return; }
        data.items[id] = {
          qid: it.qid, s: it.s, e: it.e, c: it.c,
          t: it.t, pre: it.pre, post: it.post, u: it.u,
          ...(it.deleted ? { deleted: true } : {}),
        };
      });
    } else if (raw.items !== undefined) {
      invalid++;
    }
    return { data, invalid };
  }

  // u が新しい方を採る。同じ u なら deleted: true（消した方）を優先する
  const newerItem = (x, y) => (!x ? y : !y ? x : x.u !== y.u ? (x.u > y.u ? x : y) : (y.deleted ? y : x));

  function mergeHighlightStores(a, b) {
    const out = {};
    const ia = (a && a.items) || {};
    const ib = (b && b.items) || {};
    new Set([...Object.keys(ia), ...Object.keys(ib)]).forEach(id => {
      out[id] = { ...newerItem(ia[id], ib[id]) };
    });
    return { items: out };
  }

  function clampHighlightStoreTimes(store, now) {
    const items = {};
    Object.entries((store && store.items) || {}).forEach(([id, it]) => {
      items[id] = { ...it, u: Math.min(it.u, now) };
    });
    return { items };
  }

  function latestHighlightTime(store) {
    let latest = 0;
    Object.values((store && store.items) || {}).forEach(it => {
      if (it && Number.isFinite(it.u) && it.u > latest) latest = it.u;
    });
    return latest;
  }

  function findNearestMatch(text, needle, targetPos) {
    if (!needle) return -1;
    let best = -1;
    let bestDist = Infinity;
    let idx = text.indexOf(needle);
    while (idx !== -1) {
      const dist = Math.abs(idx - targetPos);
      if (dist < bestDist) {
        best = idx;
        bestDist = dist;
      }
      idx = text.indexOf(needle, idx + 1);
    }
    return best;
  }

  // 解説文が編集されていても元の文脈や文字列一致から範囲を再特定する。見失ったら null
  function resolveHighlightRange(expText, entry) {
    if (typeof expText !== 'string' || !expText || !entry || entry.deleted) return null;
    if (entry.s >= 0 && entry.e <= expText.length && expText.slice(entry.s, entry.e) === entry.t) {
      return [entry.s, entry.e];
    }
    const ctx = (entry.pre || '') + entry.t + (entry.post || '');
    if (entry.pre || entry.post) {
      const targetCtxStart = Math.max(0, entry.s - (entry.pre || '').length);
      const ctxIdx = findNearestMatch(expText, ctx, targetCtxStart);
      if (ctxIdx !== -1) {
        const s = ctxIdx + (entry.pre || '').length;
        return [s, s + entry.t.length];
      }
    }
    const tIdx = findNearestMatch(expText, entry.t, entry.s);
    if (tIdx !== -1) return [tIdx, tIdx + entry.t.length];
    return null;
  }

  function activeHighlightItems(store, qid) {
    return Object.entries((store && store.items) || {})
      .filter(([, it]) => it && !it.deleted && (qid == null || it.qid === qid))
      .map(([id, it]) => ({ id, ...it }));
  }

  // 指定問題に対する重なりなしの描画区間リスト（開始昇順）。
  // 同期直後などに重なりが残っていても u が新しい方（同値なら ID 後順）で上書きし、入れ子を作らない
  function buildHighlightSegments(expText, store, qid) {
    if (typeof expText !== 'string' || !expText) return [];
    const resolved = [];
    activeHighlightItems(store, qid).forEach(it => {
      const range = resolveHighlightRange(expText, it);
      if (!range || range[0] >= range[1]) return;
      resolved.push({ id: it.id, s: range[0], e: range[1], c: it.c, u: it.u });
    });
    if (resolved.length === 0) return [];

    const points = new Set();
    resolved.forEach(r => { points.add(r.s); points.add(r.e); });
    const sortedPoints = [...points].sort((a, b) => a - b);

    const out = [];
    for (let i = 0; i < sortedPoints.length - 1; i++) {
      const a = sortedPoints[i];
      const b = sortedPoints[i + 1];
      if (a >= b) continue;
      let winner = null;
      for (const r of resolved) {
        if (r.s <= a && r.e >= b) {
          if (!winner || r.u > winner.u || (r.u === winner.u && r.id > winner.id)) winner = r;
        }
      }
      if (!winner) continue;
      const prev = out[out.length - 1];
      if (prev && prev.e === a && prev.id === winner.id) {
        prev.e = b;
      } else {
        out.push({ id: winner.id, s: a, e: b, c: winner.c, u: winner.u });
      }
    }
    return out;
  }

  function makeEntry(qid, s, e, c, expText, now) {
    return {
      qid,
      s,
      e,
      c,
      t: expText.slice(s, e),
      pre: expText.slice(Math.max(0, s - HIGHLIGHT_CONTEXT_MAX), s),
      post: expText.slice(e, Math.min(expText.length, e + HIGHLIGHT_CONTEXT_MAX)),
      u: now,
    };
  }

  // 新しいマーカーを追加する。同一 qid 内の交差・同色隣接は古いものを deleted にして切り抜き/結合する
  function addHighlight(store, { qid, s, e, c, expText, now, newId }) {
    if (!isQid(qid) || !isHighlightColor(c) || typeof expText !== 'string') return store;
    const cs = Math.max(0, Math.min(s, expText.length));
    const ce = Math.max(0, Math.min(e, expText.length));
    if (!Number.isInteger(cs) || !Number.isInteger(ce) || cs >= ce || ce - cs > HIGHLIGHT_TEXT_MAX) return store;

    const items = { ...((store && store.items) || {}) };
    let nextS = cs;
    let nextE = ce;
    const remnants = [];

    activeHighlightItems(store, qid).forEach(it => {
      const range = resolveHighlightRange(expText, it);
      if (!range) return;
      const [os, oe] = range;
      const overlaps = os < ce && oe > cs;
      const touchesSameColor = it.c === c && (oe === cs || os === ce);
      if (!overlaps && !touchesSameColor) return;

      items[it.id] = { ...items[it.id], deleted: true, u: now };
      if (it.c === c) {
        nextS = Math.min(nextS, os);
        nextE = Math.max(nextE, oe);
      } else {
        if (os < cs) remnants.push({ s: os, e: cs, c: it.c });
        if (oe > ce) remnants.push({ s: ce, e: oe, c: it.c });
      }
    });

    remnants.forEach(r => {
      items[newId()] = makeEntry(qid, r.s, r.e, r.c, expText, now);
    });

    if (nextE - nextS > HIGHLIGHT_TEXT_MAX) {
      nextS = cs;
      nextE = ce;
    }
    items[newId()] = makeEntry(qid, nextS, nextE, c, expText, now);
    return { items };
  }

  function updateHighlightColor(store, id, c, now) {
    const cur = store && store.items && store.items[id];
    if (!cur || cur.deleted || !isHighlightColor(c) || cur.c === c) return store;
    return { items: { ...store.items, [id]: { ...cur, c, u: now } } };
  }

  function deleteHighlight(store, id, now) {
    const cur = store && store.items && store.items[id];
    if (!cur || cur.deleted) return store;
    return { items: { ...store.items, [id]: { ...cur, deleted: true, u: now } } };
  }

  function deleteHighlightsForQuestion(store, qid, colorOrNull, now) {
    const items = { ...((store && store.items) || {}) };
    let changed = false;
    Object.entries(items).forEach(([id, it]) => {
      if (!it || it.deleted || it.qid !== qid) return;
      if (colorOrNull && it.c !== colorOrNull) return;
      items[id] = { ...it, deleted: true, u: now };
      changed = true;
    });
    return changed ? { items } : store;
  }

  function highlightItemKeys(store, labelId, byId) {
    if (!isHighlightLabelId(labelId)) return [];
    const targetColor = highlightColorOfLabel(labelId);
    const latestByQid = new Map();
    Object.values((store && store.items) || {}).forEach(it => {
      if (!it || it.deleted) return;
      if (targetColor && it.c !== targetColor) return;
      if (byId && !byId.has(it.qid)) return;
      const prev = latestByQid.get(it.qid) || -1;
      if (it.u > prev) latestByQid.set(it.qid, it.u);
    });
    return [...latestByQid.entries()]
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .map(([qid]) => `g:${qid}`);
  }

  function activeHighlightLabels(store, byId, selectedLabelId) {
    const out = [];
    HIGHLIGHT_LABEL_ORDER.forEach(id => {
      const meta = HIGHLIGHT_LABEL_META[id];
      const count = highlightItemKeys(store, id, byId).length;
      if (id === HIGHLIGHT_LABEL_ALL || count > 0 || selectedLabelId === id) {
        out.push({ id: meta.id, name: meta.name, color: meta.color, count });
      }
    });
    return out;
  }

  function countHighlightItems(store) {
    let n = 0;
    Object.values((store && store.items) || {}).forEach(it => {
      if (it && !it.deleted) n++;
    });
    return n;
  }

  return {
    HIGHLIGHT_COLORS,
    HIGHLIGHT_TEXT_MAX,
    HIGHLIGHT_CONTEXT_MAX,
    HIGHLIGHT_LABEL_ALL,
    HIGHLIGHT_LABEL_BY_COLOR,
    HIGHLIGHT_LABEL_META,
    emptyHighlightStore,
    isHighlightId,
    isHighlightColor,
    isHighlightLabelId,
    highlightColorOfLabel,
    sanitizeHighlightStore,
    mergeHighlightStores,
    clampHighlightStoreTimes,
    latestHighlightTime,
    resolveHighlightRange,
    buildHighlightSegments,
    addHighlight,
    updateHighlightColor,
    deleteHighlight,
    deleteHighlightsForQuestion,
    activeHighlightItems,
    highlightItemKeys,
    activeHighlightLabels,
    countHighlightItems,
  };
});
