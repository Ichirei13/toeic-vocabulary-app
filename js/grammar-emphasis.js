// 解説の太字（H1）のデータの遅延読み込み。data/grammar_emphasis.js（問題 ID → 太字にする語句。生成物）は起動時には読まず、
// ドリルを始めるとき（と、ラベル一覧から解説を開くとき）に 1 回だけ読む。読み込みが解説の表示より遅れたら、終わった時点で描き直す。
// 失敗しても太字が付かないだけ（解説の表示は変わらない）。そのセッションでは再試行しない（再読み込みでやり直す）。
// 保存・同期には触れない。語句の探し方と描画の合成は src/emphasis.js（StudyCore）、描画は renderGrammarExpHtml（js/grammar-highlights.js）。
// 前提: src/emphasis.js のあとに読み込む。insertGraphAsset は home.js（名前はグラフ用だが中身は汎用）。home.js は最後に読むので、起動の途中は load まで待つ。
let grammarEmphasisPromise = null;
let grammarEmphasisBootWait = false;

function ensureGrammarEmphasis() {
  if (typeof GRAMMAR_EMPHASIS !== 'undefined') return Promise.resolve();
  // 前回の画面が文法のとき、起動の途中（home.js より前）に renderCurrentGrammar から呼ばれる。そのときは全ファイルがそろう load まで待つ
  if (typeof insertGraphAsset !== 'function') {
    if (!grammarEmphasisBootWait) {
      grammarEmphasisBootWait = true;
      window.addEventListener('load', () => { ensureGrammarEmphasis(); }, { once: true });
    }
    return Promise.resolve();
  }
  if (!grammarEmphasisPromise) {
    grammarEmphasisPromise = insertGraphAsset('data/grammar_emphasis.js').then(() => {
      // 解説・ラベル一覧・読書レイヤー（読み取り専用）に、太字を反映する
      if (typeof refreshHighlightViews === 'function') refreshHighlightViews();
      if (typeof refreshReaderStatic === 'function') refreshReaderStatic();
    }).catch(() => { /* 太字が付かないだけ */ });
  }
  return grammarEmphasisPromise;
}
