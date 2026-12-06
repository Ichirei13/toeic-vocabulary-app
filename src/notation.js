// 英文法記号（文の要素 S/V/O/C と節の括弧）の解析と描画。
// DOM にも localStorage にも触れない純粋ロジック（ブラウザでは StudyCore.*、Node では require）。
// 入力は XML 風のタグ付きの英文。要素は <S> <V> <O> <C>、節は <noun>（名詞節）<adj>（形容詞節）<adv>（副詞節）。
// 要素の中に要素は入れない（節は入れてよい）。タグを外すと元の英文に戻る。
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root.StudyCore = root.StudyCore || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  const ELEMENTS = new Set(['S', 'V', 'O', 'C']);
  const CLAUSES = new Set(['noun', 'adj', 'adv']);
  const BRACKETS = { noun: ['[', ']'], adj: ['(', ')'], adv: ['&lt;', '&gt;'] };

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // タグ付きの英文を木にする。{ tag, children } と文字列。壊れていれば Error
  function parseNotation(tagged) {
    const root = { tag: 'root', children: [] };
    const stack = [root];
    const re = /<(\/?)([A-Za-z]+)>|([^<]+)/g;
    const src = String(tagged);
    let m;
    while ((m = re.exec(src))) {
      if (m[3] !== undefined) { stack[stack.length - 1].children.push(m[3]); continue; }
      const tag = m[2];
      if (!ELEMENTS.has(tag) && !CLAUSES.has(tag)) throw new Error('未知のタグ <' + tag + '>');
      if (m[1] === '/') {
        if (stack.length < 2 || stack[stack.length - 1].tag !== tag) throw new Error('閉じタグが合わない </' + tag + '>');
        stack.pop();
      } else {
        const node = { tag, children: [] };
        stack[stack.length - 1].children.push(node);
        stack.push(node);
      }
    }
    if (stack.length !== 1) throw new Error('閉じていないタグ <' + stack[stack.length - 1].tag + '>');
    return root;
  }

  function stripNotation(tagged) {
    return String(tagged).replace(/<\/?[A-Za-z]+>/g, '');
  }

  // stage: 1 = 節の括弧だけ / 2 = ＋節の外の要素 / 3 = ＋節の中の要素。戻り値の h は中にある要素の段数
  function renderNode(node, stage, inClause) {
    let html = '';
    let h = 0;
    for (const c of node.children) {
      if (typeof c === 'string') { html += esc(c); continue; }
      if (ELEMENTS.has(c.tag)) {
        const r = renderNode(c, stage, inClause);
        if (stage >= 3 || (stage >= 2 && !inClause)) {
          html += `<span class="ntn-el ntn-el-${c.tag}" style="--h:${r.h}"><i class="ntn-lb" style="--h:${r.h}"><b>${c.tag}</b></i>&#8288;${r.html}</span>`;
          h = Math.max(h, r.h + 1);
        } else {
          html += r.html;
          h = Math.max(h, r.h);
        }
      } else {
        const r = renderNode(c, stage, true);
        html += `<span class="ntn-cl ntn-cl-${c.tag}"><span class="ntn-br">${BRACKETS[c.tag][0]}</span>${r.html}<span class="ntn-br">${BRACKETS[c.tag][1]}</span></span>`;
        h = Math.max(h, r.h);
      }
    }
    return { html, h };
  }

  function renderNotation(tagged, stage) {
    const st = Number(stage);
    const tree = parseNotation(tagged); // 壊れていれば、段階 0 でも例外にする（データの異常に気づけるように）
    if (!(st >= 1)) return { html: esc(stripNotation(tagged)), h: 0 };
    return renderNode(tree, Math.min(3, Math.floor(st)), false);
  }

  // ラベルを吊るす分だけ行間を広げる。広げるのは要素のラベルを出す段階（2 以上）だけ
  function notationLineHeight(stage, h) {
    return Number(stage) >= 2 ? `calc(1.25em + ${h * 22 + 6}px)` : '1.7';
  }

  return { parseNotation, stripNotation, renderNotation, notationLineHeight };
});
