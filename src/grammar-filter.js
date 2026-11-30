// 文法の絞り込み（本・章・文法テーマ・問題の形式）の純粋ロジック。DOM にも localStorage にも触れない
// （ブラウザでは StudyCore.*、Node では require）。画面は js/grammar-filter-ui.js、状態は js/settings.js。
// 設計: docs/superpowers/specs/2026-11-30-filter-drawer-six-books-design.md
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root.StudyCore = root.StudyCore || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  // 問題の形式。出題・表示の形式（questionType）に、下線部の正誤・訂正（fix）を分けたもの。badge（英文和訳など）は見ない
  const FORMATS = ['choice', 'order', 'input', 'fix'];
  const FORMAT_LABELS = { choice: '4択', order: '語句整序', input: '記述', fix: '正誤・訂正' };

  function formatOf(ex) {
    if (!ex) return 'choice';
    if (ex.type === 'order') return 'order';
    if (ex.type === 'input') return 'input';
    if (typeof ex.fix === 'string' && ex.fix.trim()) return 'fix';
    return 'choice';
  }

  // 保存した本の選択を、有効な本だけに直して本の並び（orderIds）にそろえる。
  // 配列（新しい保存）を優先し、なければ前の版の文字列（'all' または本の id）を読む。'all'・知らない値は「すべて」（空）
  function normalizeBooks(savedBooks, savedBook, orderIds) {
    let list = [];
    if (Array.isArray(savedBooks)) list = savedBooks;
    else if (typeof savedBook === 'string' && savedBook !== 'all') list = [savedBook];
    return orderIds.filter(id => list.includes(id));
  }

  // 1 冊だけ選んでいればその id、それ以外（0 冊・複数）は 'all'。ホームの続き・本ごとのプリセットの枠に使う
  function bookKey(books) {
    return Array.isArray(books) && books.length === 1 ? books[0] : 'all';
  }

  // 出題の続きの署名に入れる値。0・1 冊は bookKey と同じ（前の版の署名と同じ値で、保存済みの続きを使える）。複数は本の一覧
  function bookSig(books) {
    return Array.isArray(books) && books.length >= 2 ? books.join('+') : bookKey(books);
  }

  function toggleValue(list, value, orderValues) {
    if (!orderValues.includes(value)) return list.slice();
    const next = list.includes(value) ? list.filter(v => v !== value) : list.concat(value);
    return orderValues.filter(v => next.includes(v));
  }

  const toggleBook = (books, id, orderIds) => toggleValue(books, id, orderIds);

  // 区分（TOEIC 用・大学入試用）の本をまとめて選ぶ。全部入っていれば全部外し、そうでなければ全部足す。ほかの本はそのまま
  function toggleField(books, fieldIds, orderIds) {
    const all = fieldIds.every(id => books.includes(id));
    const next = all ? books.filter(id => !fieldIds.includes(id)) : Array.from(new Set(books.concat(fieldIds)));
    return orderIds.filter(id => next.includes(id));
  }

  // 本を絞っているとき、外した本の章（'本:章'）を捨てる。本が空（すべて）なら何も捨てない
  function pruneChapters(chapters, books) {
    if (!books.length) return chapters.slice();
    return chapters.filter(k => books.includes(String(k).split(':')[0]));
  }

  // 区分（ポラリス3の Chapter、特別講座の Section）ごとの章。名前は最初に出た順、章は昇順で重ならない。
  // groupOf が無い、または 1 つも区分が取れなければ null（区分のない本）
  function chapterGroups(items, groupOf) {
    if (typeof groupOf !== 'function') return null;
    const groups = new Map();
    for (const ex of items) {
      const name = groupOf(ex);
      if (!name) continue;
      if (!groups.has(name)) groups.set(name, new Set());
      groups.get(name).add(ex.ch);
    }
    if (groups.size === 0) return null;
    return Array.from(groups, ([name, set]) => ({ name, chapters: Array.from(set).sort((a, b) => a - b) }));
  }

  // 「すべて」（空）／ 名前を 2 つまで ／ N 個選択
  function summarize(list, labels, max = 2) {
    if (!list.length) return 'すべて';
    if (list.length <= max) return list.map(v => labels[v] || v).join('・');
    return `${list.length} 個選択`;
  }

  // 条件に合う問題か。sel: { books, chapters, rule, concepts（概念の名前）, formats }。条件が空なら通る。
  // table は data/grammar_concepts.js の GRAMMAR_CONCEPTS（{ names, of }）。無ければ概念の絞り込みは無視する。
  // 概念の表にない問題（再掲など）は、概念で絞るときは通らない
  function makeMatcher(sel, table) {
    const books = sel.books || [], chapters = sel.chapters || [], formats = sel.formats || [];
    const conceptNames = sel.concepts || [];
    const useConcepts = conceptNames.length > 0 && !!table && Array.isArray(table.names) && !!table.of;
    const conceptIdx = useConcepts ? new Set(conceptNames.map(n => table.names.indexOf(n)).filter(i => i >= 0)) : null;
    return ex => {
      const b = ex.b || 'sekai';
      if (books.length && !books.includes(b)) return false;
      if (chapters.length && !chapters.includes(`${b}:${ex.ch}`)) return false;
      if (sel.rule != null && !(ex.rule && ex.rule.number === sel.rule)) return false;
      if (formats.length && !formats.includes(formatOf(ex))) return false;
      if (useConcepts) {
        const idx = table.of[ex.id];
        if (idx === undefined || !conceptIdx.has(idx)) return false;
      }
      return true;
    };
  }

  return {
    FORMATS, FORMAT_LABELS, formatOf,
    normalizeBooks, bookKey, bookSig, toggleValue, toggleBook, toggleField, pruneChapters,
    chapterGroups, summarize, makeMatcher,
  };
});
