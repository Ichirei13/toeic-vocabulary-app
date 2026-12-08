// 解説の「🔤 英文法記号」。完成した英文に、S・V・O・C と節の括弧を 3 段階で重ねて見せる。
// 注釈データ（data/grammar_notation.js。約 0.23MB）は起動時には読まず、ボタンを初めて押したときに読む。
// 学習記録・保存・同期には触れない。段階はアプリを開いている間だけメモリに覚える（保存しない）。
// 描画の計算は src/notation.js（StudyCore.renderNotation）。
const NOTATION_MSG_NONE = 'この問題には、まだ記号がありません。';
const NOTATION_MSG_FAIL = '読み込めませんでした。通信を確かめて、もう一度押してください。';
let notationStage = 1;           // 1 = 節 / 2 = 主節 / 3 = 全部
let notationLoadPromise = null;  // 読み込み中・読み込み済み（失敗したら捨てて、次に押したときにやり直す）

// insertGraphAsset（home.js）は、同じファイルを 1 回だけ差し込み、失敗した要素は消す。名前はグラフ用だが、中身は汎用
function loadGrammarNotation() {
  if (typeof GRAMMAR_NOTATION !== 'undefined') return Promise.resolve();
  if (notationLoadPromise) return notationLoadPromise;
  const p = insertGraphAsset('data/grammar_notation.js');
  notationLoadPromise = p;
  p.catch(() => { if (notationLoadPromise === p) notationLoadPromise = null; });
  return p;
}

// 再掲（dup）の問題は、残す方の ID の注釈を引く
function notationTaggedFor(ex) {
  if (!ex || typeof GRAMMAR_NOTATION === 'undefined') return null;
  return GRAMMAR_NOTATION[String(ex.id)] || (ex.dup ? GRAMMAR_NOTATION[String(ex.dup)] : null) || null;
}

function notationBlockHtml(ex) {
  return `
    <div class="grammar-notation" id="grammar-notation" data-qid="${ex.id}">
      <button type="button" class="grammar-notation-toggle" id="grammar-notation-toggle" aria-expanded="false" aria-controls="grammar-notation-body">🔤 英文法記号</button>
      <div class="grammar-notation-body" id="grammar-notation-body" hidden></div>
    </div>`;
}

function notationBodyHtml(tagged) {
  const stages = [[1, '① 節'], [2, '② 主節'], [3, '③ 全部']];
  const seg = stages.map(([s, label]) =>
    `<button type="button" class="grammar-notation-stage" data-stage="${s}" aria-pressed="${s === notationStage}">${label}</button>`).join('');
  const r = StudyCore.renderNotation(tagged, notationStage);
  return `
    <div class="grammar-notation-stages" role="group" aria-label="表示の段階">${seg}</div>
    <div class="grammar-notation-legend">
      <span><b style="color:var(--ntn-noun)">[ ]</b> 名詞節</span>
      <span><b style="color:var(--ntn-adj)">( )</b> 形容詞節</span>
      <span><b style="color:var(--ntn-adv)">&lt; &gt;</b> 副詞節</span>
      <span>S V O C ＝ 文の要素</span>
    </div>
    <div class="grammar-notation-sent" id="grammar-notation-sent" style="line-height:${StudyCore.notationLineHeight(notationStage, r.h)}">${r.html}</div>
    <div class="grammar-notation-note">AI が付けた注釈です。誤りがあるかもしれません。</div>`;
}

function notationMessage(body, text) {
  body.innerHTML = `<div class="grammar-notation-msg">${escapeHtml(text)}</div>`;
}

// 本体を描く。注釈がない・壊れているときはメッセージだけ（解説の画面は壊さない）
function drawNotationBody(box) {
  const body = box.querySelector('#grammar-notation-body');
  if (!body) return;
  const tagged = notationTaggedFor(GRAMMAR_BY_ID.get(Number(box.dataset.qid)));
  if (!tagged) { notationMessage(body, NOTATION_MSG_NONE); return; }
  try { body.innerHTML = notationBodyHtml(tagged); }
  catch (e) { notationMessage(body, NOTATION_MSG_NONE); }
}

async function openNotation(box) {
  const btn = box.querySelector('#grammar-notation-toggle');
  const body = box.querySelector('#grammar-notation-body');
  btn.setAttribute('aria-expanded', 'true');
  body.hidden = false;
  TesterLog.bump('notation');
  if (typeof GRAMMAR_NOTATION === 'undefined') notationMessage(body, '読み込み中…');
  const qid = box.dataset.qid;
  try { await loadGrammarNotation(); }
  catch (e) {
    if (box.isConnected) { btn.setAttribute('aria-expanded', 'false'); notationMessage(body, NOTATION_MSG_FAIL); }
    return;
  }
  // 待つ間に別の問題へ進んでいたら、何も描かない（古い問題の注釈を出さない）
  if (!box.isConnected || box.dataset.qid !== qid) return;
  if (btn.getAttribute('aria-expanded') !== 'true') return; // 待つ間に閉じられた
  drawNotationBody(box);
}

function closeNotation(box) {
  box.querySelector('#grammar-notation-toggle').setAttribute('aria-expanded', 'false');
  box.querySelector('#grammar-notation-body').hidden = true;
}

// 解説の枠は問題ごとに作り直すので、クリックは document で受ける
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('#grammar-notation-toggle, .grammar-notation-stage');
  if (!t) return;
  const box = t.closest('#grammar-notation');
  if (!box) return;
  if (t.id === 'grammar-notation-toggle') {
    if (t.getAttribute('aria-expanded') === 'true') closeNotation(box); else openNotation(box);
  } else {
    notationStage = Number(t.dataset.stage) || 1;
    drawNotationBody(box);
  }
});
