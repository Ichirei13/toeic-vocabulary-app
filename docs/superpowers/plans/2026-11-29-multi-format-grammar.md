# 多形式文法問題エンジン＆UI 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use `sp-subagent-driven-development` (recommended) or `sp-executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 文法ドリルで従来の単一選択（2〜5択・誤り箇所選択）に加え、Duolingo風の語句整序（タップ・ドラッグ並び替え・割り込み挿入・不要語対応）、テキスト記述入力、「スキップ（記録不変）」、および解説画面の「苦手に残す」ワンタップ切り替えを動作させる。

**Architecture:** DOM・`localStorage` 非依存の純粋ロジックを `src/grammar-question.js`（`StudyCore`）に切り出して単体テストで固め、Pointer Events を伴う語句整序ウィジェットを独立部品 `js/grammar-order-ui.js`（`window.GrammarOrderUI`）として実装し、`js/grammar-drill.js` は形式分岐・スキップ・苦手トグル・見直し履歴の司会進行に徹する。既存の `data/grammar.js`（983問）や保存・同期スキーマ（`BACKUP_FORMAT`）は無変更のまま100%後方互換を保つ。

**Tech Stack:** Vanilla JavaScript（ES2020、ビルドなし `<script>` 共有グローバル＋UMD `StudyCore`）、Pointer Events API、CSS3（カスタムプロパティ・iOS / Duolingo テーマ対応）、Node `node:test`、pytest、Playwright（Chromium）。

**Spec:** `docs/superpowers/specs/2026-11-29-multi-format-grammar-design.md`

## Global Constraints

- 既存の983問データ（`type` フィールド省略）を書き換えずにそのまま `'choice'` として動作させること。
- ファイルを新規追加したら `index.html` と `sw.js` の `ASSETS` の両方に追加し、`CACHE` 版数を上げ、`pytest tests/test_file_lists.py` を通すこと（`js/*.js` の読み込み順は `index.html` が正）。
- 学習記録の保存は必ず `saveJSON` / `loadJSON`（`js/util.js`）経由で行い、`tests/storage-writes.test.js`（`tests/fixtures/storage-scenario.golden.json` との完全一致）を壊さないこと。
- バックアップ版数（`BACKUP_FORMAT = 7`）や同期対象キー（`RECORD_KEYS`）は変更しないこと。
- 「スキップ」押下時は `grammarScore`・`grammarAnsweredCount`・`toeic_grammar_stats`・`toeic_weak_grammar`・`toeic_seen_grammar`・日別解答数のいずれも一切変更しないこと。
- コードのコメント・ドキュメントは日本語、コミットメッセージは英語（`feat:` / `fix:` / `test:` / `docs:`）で書くこと。`git push` は利用者の許可が出るまで行わないこと。

## Review Focus

1. **問題文中の山括弧 `<...>` と下線 `<u>...</u>` の混在（XSS・タグ破壊防止）**：『世界一 特別講座』などの解説記法で `<a tall boy>` のような山括弧が問題文に入っても HTML タグとして解釈されて消えず文字通り表示され、かつ `<u>know that</u>` だけが下線ハイライトされること（Task 1 で単体テスト固定）。
2. **同一単語チップが複数ある語句整序（例: `'to'` が2個）**：バンクの出し入れは添字（`bankIdx`）で個別に区別されて片方だけ選んでももう片方が消えず、採点時はどちらの `'to'` を先に置いても正解になること（Task 1・Task 2 でテスト固定）。
3. **スマホ幅で複数行に折り返した解答スロットへのドラッグ割り込み挿入**：7語以上が2行以上に折り返した状態で2行目のチップ間にドラッグしたとき、1行目ではなく2行目の狙った隙間へ正確に挿入されること（Task 2 で狭い幅のコンテナを用いたブラウザテスト固定）。
4. **最終問題の「スキップ」によるドリル完了遷移と無記録保証**：出題プールの最後の1問をスキップしたとき、例外やスタックを起こさず完了画面へ遷移し、統計・苦手・既読が一切増えないこと（Task 3 でブラウザテスト固定）。
5. **「苦手に残す」トグルの解除→再登録時の `toeic_weak_deleted` 整合性**：一度トグルで苦手解除して `toeic_weak_deleted['g:' + id]` が記録されたあと、再度「苦手に残す」を押したときに `toeic_weak_deleted['g:' + id]` が削除され、同期時に誤って消されないこと（Task 3 でブラウザテスト固定）。

---

### Task 1: 多形式問題の純粋ロジックと単体テスト（`src/grammar-question.js`）

**Files:**
- Create: `src/grammar-question.js`
- Test: `tests/unit/grammar-question.test.js`

**Interfaces:**
- Consumes: なし（純粋関数のみ）
- Produces（`StudyCore` および `module.exports` に公開）:
  - `grammarChoiceLabel(idx: number) -> string`（`'A'..'E'` 以降文字コード順）
  - `questionType(ex: object) -> 'choice' | 'order' | 'input'`
  - `questionBadge(ex: object) -> string`
  - `formatGrammarAnswer(ex: object) -> string`
  - `formatGrammarQuestionHtml(q: string) -> string`
  - `orderPick(picked: number[], bankIdx: number, totalTokens: number) -> number[]`
  - `orderInsertAt(picked: number[], bankIdx: number, insertPos: number, totalTokens: number) -> number[]`
  - `orderMove(picked: number[], fromPos: number, toPos: number) -> number[]`
  - `orderRemoveAt(picked: number[], slotPos: number) -> number[]`
  - `checkOrderAnswer(ex: object, selectedTokens: string[]) -> boolean`
  - `diffOrderTokens(ex: object, selectedTokens: string[]) -> boolean[]`
  - `normalizeGrammarInput(raw: string) -> string`
  - `checkInputAnswer(ex: object, rawInput: string) -> { empty: boolean, ok: boolean }`

- [ ] **Step 1: 失敗する単体テスト `tests/unit/grammar-question.test.js` を作成する**

```js
// 多形式文法問題（choice / order / input）の純粋ロジック単体テスト
const test = require('node:test');
const assert = require('node:assert/strict');
const Q = require('../../src/grammar-question.js');

test('questionType と questionBadge: 省略時は choice / Part 5 になり、形式・fix・明示 badge を反映する', () => {
  assert.equal(Q.questionType({ id: 1, q: 'x', c: ['a', 'b'], a: 0 }), 'choice');
  assert.equal(Q.questionBadge({ id: 1, q: 'x', c: ['a', 'b'], a: 0 }), 'Part 5');
  assert.equal(Q.questionBadge({ id: 2, q: 'x', c: ['know', 'how'], a: 1, fix: 'how many' }), '正誤');
  assert.equal(Q.questionBadge({ id: 3, type: 'order', tokens: ['a', 'b'], ans: ['a', 'b'] }), '語句整序');
  assert.equal(Q.questionBadge({ id: 4, type: 'input', ans: 'one' }), '記述');
  assert.equal(Q.questionBadge({ id: 5, type: 'choice', c: ['○', '×'], a: 0, badge: '正誤判定' }), '正誤判定');
});

test('formatGrammarAnswer: choice（通常・fix付き）・order・input の正解文字列を整形する', () => {
  assert.equal(Q.formatGrammarAnswer({ c: ['can', 'can be'], a: 1 }), '(B) can be');
  assert.equal(Q.formatGrammarAnswer({ c: ['know that', 'How often'], a: 1, fix: 'How many times' }), '(B) How often → How many times');
  assert.equal(Q.formatGrammarAnswer({ type: 'order', tokens: ['b', 'a'], ans: ['early', 'so', 'as', 'not', 'to'] }), 'early so as not to');
  assert.equal(Q.formatGrammarAnswer({ type: 'input', ans: ["can't help laughing", 'cannot help laughing'] }), "can't help laughing");
  assert.equal(Q.formatGrammarAnswer({ type: 'input', ans: 'If' }), 'If');
});

test('formatGrammarQuestionHtml: 山括弧やスクリプトをエスケープしつつ空所ハイフンと <u> 下線だけ変換する', () => {
  const raw = 'Check <a tall boy> & <script>alert(1)</script> in ①<u>know that</u> ------- end.';
  const html = Q.formatGrammarQuestionHtml(raw);
  assert.ok(html.includes('&lt;a tall boy&gt; &amp; &lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('①<span class="grammar-underlined">know that</span>'));
  assert.ok(html.includes('_______'));
  assert.ok(!html.includes('<script>'));
});

test('order 配列状態遷移: 追加・割り込み挿入・並び替え移動・返却と不正添字ガード', () => {
  // 同一単語 'to' が添字 0 と 3 にある 5 トークン
  let p = [];
  p = Q.orderPick(p, 3, 5);
  p = Q.orderPick(p, 1, 5);
  assert.deepEqual(p, [3, 1]);
  // 既選択の bankIdx=3 を再度 pick しても二重追加しない
  assert.deepEqual(Q.orderPick(p, 3, 5), [3, 1]);
  // もう一方の 'to'（bankIdx=0）を位置 1（3 と 1 の間）へ割り込み挿入
  p = Q.orderInsertAt(p, 0, 1, 5);
  assert.deepEqual(p, [3, 0, 1]);
  // 並び替え: 末尾(pos 2)を先頭(pos 0)へ移動
  p = Q.orderMove(p, 2, 0);
  assert.deepEqual(p, [1, 3, 0]);
  // 並び替え: 先頭(pos 0)を末尾(pos 2)へ移動
  p = Q.orderMove(p, 0, 2);
  assert.deepEqual(p, [3, 0, 1]);
  // 位置 1 のチップ(bankIdx=0)を返却しても bankIdx=3 は残る
  p = Q.orderRemoveAt(p, 1);
  assert.deepEqual(p, [3, 1]);
  // 範囲外は無視して元の配列内容を保つ
  assert.deepEqual(Q.orderPick(p, 99, 5), [3, 1]);
  assert.deepEqual(Q.orderRemoveAt(p, -1), [3, 1]);
});

test('checkOrderAnswer & diffOrderTokens: 不要語・同一語2個・大文字小文字差・別解に対応する', () => {
  const ex = {
    type: 'order',
    tokens: ['to', 'it', 'occurred', 'never', 'to', 'me', 'feeling'], // 'feeling' が不要語、'to' が2個
    ans: ['It', 'never', 'occurred', 'to', 'me', 'to'],
    ansAlt: [['Never', 'did', 'it', 'occur', 'to', 'me']],
  };
  // 小文字の 'it' と、2つの 'to' をどの順で使っても正解
  assert.equal(Q.checkOrderAnswer(ex, ['it', 'never', 'occurred', 'to', 'me', 'to']), true);
  // 不要語が混ざっていたら不正解
  assert.equal(Q.checkOrderAnswer(ex, ['it', 'never', 'occurred', 'to', 'me', 'feeling']), false);
  assert.deepEqual(
    Q.diffOrderTokens(ex, ['it', 'never', 'occurred', 'to', 'me', 'feeling']),
    [true, true, true, true, true, false]
  );
  // 別解にも一致
  assert.equal(Q.checkOrderAnswer(ex, ['never', 'did', 'it', 'occur', 'to', 'me']), true);
});

test('checkInputAnswer: 空白・大文字小文字・アポストロフィ・末尾句点を正規化し空入力を区別する', () => {
  const ex = {
    type: 'input',
    ans: ["can't help laughing", 'cannot help laughing'],
  };
  assert.deepEqual(Q.checkInputAnswer(ex, '   '), { empty: true, ok: false });
  assert.deepEqual(Q.checkInputAnswer(ex, 'Can’t   help laughing.'), { empty: false, ok: true });
  assert.deepEqual(Q.checkInputAnswer(ex, 'cannot help laughing'), { empty: false, ok: true });
  assert.deepEqual(Q.checkInputAnswer(ex, 'could not help laughing'), { empty: false, ok: false });
});
```

- [ ] **Step 2: テストを実行して失敗することを確認する**

Run: `node --test tests/unit/grammar-question.test.js`
Expected: FAIL (`Cannot find module '../../src/grammar-question.js'`)

- [ ] **Step 3: `src/grammar-question.js` を実装する**

```js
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
    return ['A', 'B', 'C', 'D', 'E'][n] || String.fromCharCode(65 + n);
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

  return {
    grammarChoiceLabel,
    questionType,
    questionBadge,
    formatGrammarAnswer,
    formatGrammarQuestionHtml,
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
```

- [ ] **Step 4: 単体テストを実行して通過することを確認する**

Run: `node --test tests/unit/grammar-question.test.js`
Expected: PASS（全6テスト通過）

- [ ] **Step 5: コミットする**

```bash
git add src/grammar-question.js tests/unit/grammar-question.test.js
git commit -m "feat: add pure multi-format grammar logic and unit tests"
```

---

### Task 2: Duolingo風 語句整序ウィジェットとスタイル・アセット登録（`js/grammar-order-ui.js`, `css/`, `index.html`, `sw.js`）

**Files:**
- Create: `js/grammar-order-ui.js`
- Modify: `css/app.css`
- Modify: `css/theme-ios.css`
- Modify: `index.html`
- Modify: `sw.js`
- Test: `tests/grammar-order-ui.test.js`

**Interfaces:**
- Consumes: `StudyCore`（Task 1 の `orderPick`, `orderInsertAt`, `orderMove`, `orderRemoveAt`, `diffOrderTokens`）
- Produces（`window.GrammarOrderUI`）:
  - `GrammarOrderUI.mount(container: HTMLElement, opts)` → `{ destroy(), pickUnusedOrdinal(n: number), popLast(), submit(), getPicked(), getSelectedTokens() }`
    - `opts`: `{ tokens: string[], initialPicked?: number[], readOnly?: boolean, ex?: object, onSubmit?: (picked: number[], selectedTokens: string[]) => void }`
    - `pickUnusedOrdinal(n)`: バンクの未使用チップの先頭から `n` 番目（`0` 始まり、キー `1〜9` 対応）を末尾に追加する。

- [ ] **Step 1: 失敗するブラウザテスト `tests/grammar-order-ui.test.js` を作成する**

```js
// GrammarOrderUI（Duolingo風 語句整序ウィジェット）の単独ブラウザテスト。
// タップ追加/返却・空枠サイズ保持・同一語2個・複数行折り返し時のドラッグ割り込み挿入・並び替え・readOnly 色分けを検証する。
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function startServer() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]);
    if (rel === '/__order_harness.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!DOCTYPE html><html lang="ja" data-theme="ios"><head><meta charset="UTF-8">
        <link rel="stylesheet" href="/css/app.css">
        <link rel="stylesheet" href="/css/theme-ios.css">
      </head><body style="padding:16px;max-width:360px;">
        <div id="host" class="choices"></div>
        <script src="/src/grammar-question.js"></script>
        <script src="/js/grammar-order-ui.js"></script>
      </body></html>`);
      return;
    }
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, () => resolve(server)));
}

async function dragBetween(page, fromLocator, toX, toY) {
  const box = await fromLocator.boundingBox();
  const sx = box.x + box.width / 2;
  const sy = box.y + box.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move((sx + toX) / 2, (sy + toY) / 2, { steps: 4 });
  await page.mouse.move(toX, toY, { steps: 6 });
  await page.mouse.up();
}

(async () => {
  const server = await startServer();
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 780 } });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(String(e)));

    // 1. タップ追加・空枠の幅保持・同一単語 'to' 2個の個別管理・返却
    await page.goto(baseUrl + '/__order_harness.html');
    await page.evaluate(() => {
      window.__submitted = null;
      window.__ui = GrammarOrderUI.mount(document.getElementById('host'), {
        tokens: ['to', 'early', 'to', 'school'],
        onSubmit: (picked, words) => { window.__submitted = { picked, words }; },
      });
    });

    const slot0Before = await page.locator('.order-bank-slot').nth(0).boundingBox();
    await page.locator('.order-bank-slot').nth(0).locator('.order-chip').click();
    const slot0After = await page.locator('.order-bank-slot').nth(0).boundingBox();
    assert.ok(Math.abs(slot0Before.width - slot0After.width) <= 2, '使用済みスロットの幅が維持される');
    // 2個目の 'to'（添字2）はまだバンクで押せる
    const bank2Visible = await page.locator('.order-bank-slot').nth(2).locator('.order-chip').isVisible();
    assert.strictEqual(bank2Visible, true);
    await page.locator('.order-bank-slot').nth(2).locator('.order-chip').click();
    assert.deepStrictEqual(await page.evaluate(() => window.__ui.getPicked()), [0, 2]);
    // 上段の先頭をタップして返却すると添字0だけ戻る
    await page.locator('.order-answer-zone .order-chip').nth(0).click();
    assert.deepStrictEqual(await page.evaluate(() => window.__ui.getPicked()), [2]);

    // 2. 複数行に折り返した上段への、下段からの直接ドラッグ割り込み挿入と上段内ドラッグ並び替え
    await page.evaluate(() => {
      window.__ui.destroy();
      window.__ui = GrammarOrderUI.mount(document.getElementById('host'), {
        tokens: [
          'the', 'marketing', 'department', 'had', 'little',
          'information', 'to', 'decide', 'too',
        ],
        // あらかじめ 8 語並べて複数行に折り返させる（最後の 'too' だけバンクに残す）
        initialPicked: [0, 1, 2, 3, 4, 5, 6, 7],
      });
    });

    const ansChips = page.locator('.order-answer-zone .order-chip');
    const hadBox = await ansChips.nth(3).boundingBox();
    const littleBox = await ansChips.nth(4).boundingBox();
    const lastBox = await ansChips.nth(7).boundingBox();
    assert.ok(lastBox.y > (await ansChips.nth(0).boundingBox()).y + 10, '狭い画面幅で2行以上に折り返している');

    // バンクの 'too'（添字8）を 'had'(pos 3) と 'little'(pos 4) の隙間へ直接ドラッグ挿入
    // 同じ行なら中間のX、改行境界なら 'little' の左端すぐ手前を狙う
    const targetX = Math.abs(hadBox.y - littleBox.y) < 10
      ? (hadBox.x + hadBox.width + littleBox.x) / 2
      : littleBox.x + 2;
    const targetY = Math.abs(hadBox.y - littleBox.y) < 10
      ? hadBox.y + hadBox.height / 2
      : littleBox.y + littleBox.height / 2;
    await dragBetween(page, page.locator('.order-bank-slot').nth(8).locator('.order-chip'), targetX, targetY);

    const wordsAfterInsert = await page.evaluate(() => window.__ui.getSelectedTokens());
    assert.strictEqual(wordsAfterInsert.indexOf('too'), 4, `had と little の間に挿入される: ${wordsAfterInsert.join(' ')}`);

    // 上段内の並び替え: 先頭の 'the' を2番目の 'marketing' の後ろへドラッグ移動
    const mBox = await ansChips.nth(1).boundingBox();
    await dragBetween(page, ansChips.nth(0), mBox.x + mBox.width + 2, mBox.y + mBox.height / 2);
    const wordsAfterMove = await page.evaluate(() => window.__ui.getSelectedTokens());
    assert.strictEqual(wordsAfterMove[0], 'marketing');
    assert.strictEqual(wordsAfterMove[1], 'the');

    // 3. readOnly モードで正誤色分けクラスが付く
    await page.evaluate(() => {
      window.__ui.destroy();
      GrammarOrderUI.mount(document.getElementById('host'), {
        tokens: ['early', 'up', 'woke'],
        initialPicked: [2, 1, 0],
        readOnly: true,
        ex: { type: 'order', tokens: ['early', 'up', 'woke'], ans: ['woke', 'up', 'late'] },
      });
    });
    assert.strictEqual(await page.locator('.order-answer-zone .order-chip.is-ok').count(), 2);
    assert.strictEqual(await page.locator('.order-answer-zone .order-chip.is-ng').count(), 1);

    assert.deepStrictEqual(errors, []);
    await context.close();
    console.log('PASS grammar-order-ui');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
```

- [ ] **Step 2: テストを実行して失敗することを確認する**

Run: `NODE_PATH=$(npm root -g) node tests/grammar-order-ui.test.js`
Expected: FAIL（`GrammarOrderUI is not defined`）

- [ ] **Step 3: `js/grammar-order-ui.js` を作成し、`css/app.css`・`css/theme-ios.css`・`index.html`・`sw.js` を更新する**

1. `js/grammar-order-ui.js` を作成する：

```js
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
          const keyHtml = keyNum >= 1 && keyNum <= 9 ? `<span class="order-chip-key">${keyNum}</span>` : '';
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
      const inAnswerZone = e.clientY >= az.top - 28 && e.clientY <= az.bottom + 32 && e.clientX >= az.left - 24 && e.clientX <= az.right + 24;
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
```

2. `css/app.css` の末尾に語句整序・記述・スキップ・苦手トグルのスタイルを追加する：

```css
/* ==================== 多形式文法問題（整序・記述・スキップ・苦手トグル） ==================== */
.grammar-blank {
  color: var(--seal);
  font-weight: 700;
  text-decoration: underline;
}
.grammar-underlined {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 3px;
  font-weight: 700;
}

.skip-btn {
  background: transparent;
  color: var(--text-muted);
  border: 1px solid var(--ui-border);
  font-family: inherit;
  padding: 13px 14px;
  min-height: 46px;
  border-radius: 13px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
}
.skip-btn:active {
  background: var(--ui-surface);
  transform: scale(0.98);
}

.grammar-ans-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.grammar-ans-head .grammar-correct-ans {
  margin-bottom: 0;
}
.grammar-weak-toggle {
  appearance: none;
  border: 1px solid var(--ui-border);
  background: transparent;
  color: var(--text-card-muted, var(--muted));
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}
.grammar-weak-toggle.is-active {
  background: rgba(220, 53, 69, 0.12);
  border-color: rgba(220, 53, 69, 0.45);
  color: var(--wrong);
}

.grammar-order-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}
.order-answer-zone {
  min-height: 58px;
  padding: 10px 12px;
  border-radius: 14px;
  border: 1.5px dashed var(--ui-border);
  background: var(--ui-surface, rgba(127, 127, 127, 0.06));
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.order-placeholder {
  font-size: 13px;
  color: var(--text-muted, var(--muted));
  width: 100%;
  text-align: center;
  user-select: none;
}
.order-bank-zone {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 4px 2px;
}
.order-bank-slot {
  display: inline-flex;
  border-radius: 12px;
  background: rgba(127, 127, 127, 0.1);
}
.order-bank-slot.is-used > .order-chip,
.order-bank-slot.is-dragging-source > .order-chip {
  visibility: hidden;
  pointer-events: none;
}
.order-chip {
  appearance: none;
  border: 1.5px solid var(--ui-border);
  background: var(--card-bg, #fff);
  color: var(--text-card, var(--ink));
  border-radius: 12px;
  padding: 8px 12px;
  font-size: 15px;
  font-weight: 600;
  font-family: inherit;
  line-height: 1.25;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.08);
  touch-action: none;
  user-select: none;
}
.order-chip.is-dragging-source {
  opacity: 0.32;
}
.order-chip.is-ok {
  border-color: var(--correct);
  background: rgba(46, 160, 67, 0.12);
  color: var(--correct);
}
.order-chip.is-ng {
  border-color: var(--wrong);
  background: rgba(220, 53, 69, 0.12);
  color: var(--wrong);
}
.order-chip-key {
  font-size: 11px;
  font-weight: 700;
  opacity: 0.55;
}
.order-drop-caret {
  width: 3px;
  height: 30px;
  border-radius: 2px;
  background: var(--ios-blue, var(--accent, #007aff));
  display: inline-block;
}
.order-drag-ghost {
  position: fixed;
  z-index: 9999;
  pointer-events: none;
  transform: scale(1.05);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.22);
}
.order-controls {
  display: flex;
  gap: 10px;
  align-items: center;
}
.order-reset-btn {
  appearance: none;
  border: 1px solid var(--ui-border);
  background: transparent;
  color: var(--text-muted, var(--muted));
  border-radius: 12px;
  padding: 11px 14px;
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}
.order-reset-btn:disabled,
.order-submit-btn:disabled {
  opacity: 0.4;
  cursor: default;
}
.order-controls .order-submit-btn {
  flex: 1;
  margin-top: 0;
}
.grammar-input-box {
  background: var(--card-bg, #fff);
  border-radius: 16px;
  padding: 14px 16px;
  border: 1px solid var(--ui-border);
}
```

3. `css/theme-ios.css` の `.dont-know-btn` 定義直後（360行付近）に `.skip-btn` の iOS テーマ調整を追加する：

```css
[data-theme="ios"] .skip-btn {
  border: none;
  background: transparent;
  color: var(--ios-label-secondary, #8e8e93);
  font-weight: 500;
}
```

4. `index.html` を更新する：
- `.action-bar` 内（`#dont-know-btn` の直前）に `#skip-btn` を追加：
```html
    <button id="skip-btn" class="skip-btn" type="button" style="display:none">スキップ</button>
    <button id="dont-know-btn" class="dont-know-btn">わからない</button>
```
- `<script src="src/speech.js"></script>` の直後に `<script src="src/grammar-question.js"></script>` を追加し、`<script src="js/grammar-drill.js"></script>` の直前に `<script src="js/grammar-order-ui.js"></script>` を追加する。

5. `sw.js` を更新する：
- `CACHE` を `'toeic-drill-v24'` に更新し、`ASSETS` に `'src/grammar-question.js'` と `'js/grammar-order-ui.js'` を追加する。

- [ ] **Step 4: 整序UIテストとファイル一覧テストを実行して通過を確認する**

Run: `NODE_PATH=$(npm root -g) node tests/grammar-order-ui.test.js && pytest tests/test_file_lists.py`
Expected: PASS（`PASS grammar-order-ui` および `test_file_lists.py` 全件通過）

- [ ] **Step 5: コミットする**

```bash
git add js/grammar-order-ui.js css/app.css css/theme-ios.css index.html sw.js tests/grammar-order-ui.test.js
git commit -m "feat: add Duolingo-style GrammarOrderUI widget and styles"
```

---

### Task 3: 文法ドリル本体への統合（3形式描画・スキップ・苦手トグル・見直し・キー操作）と結合テスト

**Files:**
- Modify: `js/vocab-filter.js`
- Modify: `js/grammar-drill.js`
- Modify: `js/labels-ui.js`
- Modify: `js/keyboard.js`
- Create: `tests/grammar-formats.test.js`

**Interfaces:**
- Consumes: `StudyCore`（Task 1）、`GrammarOrderUI`（Task 2）
- Produces:
  - `setSkipVisible(visible: boolean)`（`js/vocab-filter.js`、`resetActionBar()` で非表示リセット）
  - `handleGrammarSkip()` / `toggleGrammarWeakManual(ex)` / `order`・`input`・`choice` 統合済みの `renderCurrentGrammar()`（`js/grammar-drill.js`）
  - `activeGrammarOrderUI`（現在マウント中の整序UIインスタンス参照、`js/keyboard.js` がキー操作で利用）

- [ ] **Step 1: 失敗するブラウザ結合テスト `tests/grammar-formats.test.js` を作成する**

```js
// 多形式文法ドリル（choice+fix / order / input / skip / 苦手に残すトグル / 見直し / 苦手リスト・ラベル）の E2E テスト
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function startServer() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(ROOT, rel === '/' ? 'index.html' : rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, () => resolve(server)));
}

(async () => {
  const server = await startServer();
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const errors = [];

  try {
    const context = await browser.newContext({ viewport: { width: 410, height: 820 } });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(String(e)));

    await page.goto(baseUrl + '/index.html');
    await page.evaluate(() => {
      const m = document.getElementById('filter-nudge-modal');
      if (m && m.classList.contains('open')) dismissNudge();
    });
    await page.click('.app-type-segments .segment[data-app="grammar"]');

    // テスト用の3形式4問プールを注入して演習を開始する
    await page.evaluate(() => {
      const custom = [
        {
          id: 90001, b: 'polaris2', ch: 1, ch_title: '時制', th_title: '正誤',
          q: '“Ken, I ①<u>know that</u> you like films. ②<u>How often</u> did you see it?”',
          c: ['know that', 'How often', 'did you', 'see it'], a: 1, fix: 'How many times',
          exp: '回数を聞くので How many times に直す。', v: [],
        },
        {
          id: 90002, b: 'polaris2', ch: 1, ch_title: '時制', th_title: '整序',
          type: 'order',
          q: '日本語に合うように並べ替えなさい（不要語1語）。\nJohn woke up ------- late.',
          tokens: ['not', 'early', 'to', 'be', 'extra'],
          ans: ['early', 'not', 'to', 'be'],
          exp: 'not to be late の語順。', v: [],
        },
        {
          id: 90003, b: 'polaris2', ch: 1, ch_title: '時制', th_title: '記述',
          type: 'input',
          q: '空所に1語入れなさい: I lost my pen, so I must buy -------.',
          ans: ['one'],
          prompt: '1語で入力',
          exp: '不特定の単数名詞を受ける代名詞 one。', v: [],
        },
        {
          id: 90004, b: 'polaris2', ch: 1, ch_title: '時制', th_title: '記述2',
          type: 'input',
          q: '最終問題スキップ検証: It ------- ten years since they met.',
          ans: ['has been', 'is'],
          exp: 'It has been ~ since ...', v: [],
        },
      ];
      custom.forEach(item => {
        RAW_GRAMMAR.push(item);
        GRAMMAR_BY_ID.set(item.id, item);
      });
      startGrammarCustomDrill([90001, 90002, 90003, 90004], '多形式テスト', 'near');
    });

    // 1. choice + fix（誤り箇所選択）: スキップは非表示、正解すると fix 付き正解表示、正解後に「苦手に残す」トグル動作
    assert.strictEqual(await page.locator('#skip-btn').isVisible(), false, 'choice ではスキップ非表示');
    assert.strictEqual(await page.locator('.grammar-card .grammar-badge').textContent(), '正誤');
    assert.strictEqual(await page.locator('.grammar-underlined').count(), 2, '<u> が下線表示される');
    await page.locator('#choices-container .choice-btn').nth(1).click();
    assert.ok((await page.locator('.grammar-correct-ans').textContent()).includes('(B) How often → How many times'));

    // 正解したので初期状態は苦手未登録 → 「苦手に残す」で登録 → 再クリックで解除（weakDeleted 記録）→ 再々クリックで weakDeleted 消去
    const weakToggle = page.locator('#grammar-weak-toggle');
    assert.strictEqual(await weakToggle.isVisible(), true);
    assert.strictEqual(await page.evaluate(() => Boolean(state.grammarWeakData[90001])), false);
    await weakToggle.click();
    assert.strictEqual(await page.evaluate(() => Boolean(state.grammarWeakData[90001])), true);
    await weakToggle.click();
    assert.strictEqual(await page.evaluate(() => Boolean(state.grammarWeakData[90001])), false);
    assert.strictEqual(await page.evaluate(() => Boolean(state.weakDeleted['g:90001'])), true, '解除で weakDeleted に記録');
    await weakToggle.click();
    assert.strictEqual(await page.evaluate(() => Boolean(state.grammarWeakData[90001])), true);
    assert.strictEqual(await page.evaluate(() => Boolean(state.weakDeleted['g:90001'])), false, '再登録で weakDeleted から除去');

    await page.click('#next-btn');

    // 2. order（語句整序）: スキップが表示される。数字キーとタップで不要語を残して正解できる
    assert.strictEqual(await page.locator('#skip-btn').isVisible(), true, 'order ではスキップ表示');
    assert.strictEqual(await page.locator('.grammar-card .grammar-badge').textContent(), '語句整序');
    // 未使用バンク: [0:not, 1:early, 2:to, 3:be, 4:extra]
    // キー '2' (early) → 残り [not, to, be, extra] → キー '1' (not) → 残り [to, be, extra] → キー '1' (to) → 残り [be, extra] → キー '1' (be)
    await page.keyboard.press('2');
    await page.keyboard.press('1');
    await page.keyboard.press('1');
    await page.keyboard.press('1');
    await page.keyboard.press('Enter');
    assert.strictEqual(await page.locator('#grammar-exp-box').isVisible(), true, 'Enter で整序の答え合わせが完了');
    assert.strictEqual(await page.evaluate(() => state.grammarScore), 2);
    await page.click('#next-btn');

    // 3. input（記述）: 空欄 Enter は無視され、正しい入力で正解になる。ラベルを付けて表示も確認
    assert.strictEqual(await page.locator('#skip-btn').isVisible(), true, 'input ではスキップ表示');
    const input = page.locator('#grammar-type-input');
    await input.press('Enter');
    assert.strictEqual(await page.locator('#grammar-exp-box').isVisible(), false, '空欄 Enter では送信しない');
    await input.fill('One.');
    await input.press('Enter');
    assert.strictEqual(await page.locator('#grammar-exp-box').isVisible(), true, 'ピリオド・大文字付きでも正解');
    assert.strictEqual(await page.evaluate(() => state.grammarScore), 3);
    // ラベルを1つ付与
    await page.click('#label-btn');
    await page.click('#next-btn');

    // 4. 最終問題（90004）を「スキップ」: スコア・解答数・統計・苦手・既読が増えず完了画面へ遷移する
    const beforeSkip = await page.evaluate(() => ({
      score: state.grammarScore,
      answered: state.grammarAnsweredCount,
      stat: state.grammarStats['90004'] || null,
      weak: state.grammarWeakData[90004] || null,
      seen: state.grammarSeen.has(90004),
    }));
    await page.click('#skip-btn');
    assert.ok((await page.locator('#quiz-container').textContent()).includes('文法ドリル完了'));
    const afterSkip = await page.evaluate(() => ({
      score: state.grammarScore,
      answered: state.grammarAnsweredCount,
      stat: state.grammarStats['90004'] || null,
      weak: state.grammarWeakData[90004] || null,
      seen: state.grammarSeen.has(90004),
    }));
    assert.deepStrictEqual(afterSkip, beforeSkip, 'スキップでは一切の成績・苦手・既読記録を増やさない');

    // 「← 前へ」でスキップした 90004 を見直せる
    await page.click('#back-btn');
    assert.ok((await page.locator('.review-badge').textContent()).includes('スキップ'));
    assert.ok((await page.locator('.grammar-correct-ans').textContent()).includes('has been'));

    // 5. 苦手リスト（90001: fix付き）とラベル一覧（90003: input）で正解文字列が崩れない
    await page.evaluate(() => toggleWeakList());
    const weakText = await page.locator('#weak-list-content').textContent();
    assert.ok(weakText.includes('(B) How often → How many times'));
    await page.evaluate(() => closeSheet());

    const labelHtml = await page.evaluate(() => {
      const lbl = StudyCore.activeLabels(state.labels)[0];
      renderLabelContents(lbl.id);
      return document.getElementById('weak-list-content').textContent;
    });
    assert.ok(labelHtml.includes('正解: one'));

    assert.deepStrictEqual(errors, []);
    await context.close();
    console.log('PASS grammar-formats');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
```

- [ ] **Step 2: テストを実行して失敗することを確認する**

Run: `NODE_PATH=$(npm root -g) node tests/grammar-formats.test.js`
Expected: FAIL（`order` / `input` / `#skip-btn` / `#grammar-weak-toggle` 未実装のため）

- [ ] **Step 3: `js/vocab-filter.js`・`js/grammar-drill.js`・`js/labels-ui.js`・`js/keyboard.js` を更新する**

1. `js/vocab-filter.js` の `setDontKnowVisible` と `resetActionBar`（75〜90行付近）を更新し、`setSkipVisible` を追加する：

```js
function setDontKnowVisible(visible) {
  const dk = document.getElementById('dont-know-btn');
  if (dk) dk.style.display = visible ? 'block' : 'none';
}

function setSkipVisible(visible) {
  const sk = document.getElementById('skip-btn');
  if (sk) sk.style.display = visible ? 'block' : 'none';
}

// 下のボタンを隠し、カードモードで書き換えた文言を元に戻す
function resetActionBar() {
  hideDuoBanner();
  const sk = document.getElementById('skip-btn');
  const dk = document.getElementById('dont-know-btn');
  const nextBtn = document.getElementById('next-btn');
  if (sk) sk.style.display = 'none';
  dk.style.display = 'none';
  dk.innerText = 'わからない';
  nextBtn.style.display = 'none';
  nextBtn.innerText = '次へ';
  hideLabelButton();
}
```

2. `js/grammar-drill.js` を更新する：
- ファイル先頭付近にマウント中の整序UI管理変数を追加：
```js
let activeGrammarOrderUI = null;

function destroyActiveOrderUI() {
  if (activeGrammarOrderUI) {
    activeGrammarOrderUI.destroy();
    activeGrammarOrderUI = null;
  }
}
```
- `renderCurrentGrammar()` 先頭で `destroyActiveOrderUI();` を呼び、問題文・カード・形式別入力UI・見直し・スキップ・苦手トグルを配線する（301〜444行・503行を以下に置き換える）：

```js
  const formattedQ = StudyCore.formatGrammarQuestionHtml(ex.q);
  const qType = StudyCore.questionType(ex);
  const badgeText = StudyCore.questionBadge(ex);
  const answerDisplay = StudyCore.formatGrammarAnswer(ex);

  const isKin = ex.b === 'kin';
  const bookBadgeHtml = getBookBadge(ex.b);

  const ruleHtml = (ex.rule && ex.rule.number) ? `
    <div class="grammar-rule-card">
      <div class="grammar-rule-header">
        <span class="grammar-rule-icon">${grammarBook(ex.b).ruleIcon}</span>
        <span class="grammar-rule-badge-text">${grammarBook(ex.b).ruleBadgeText(ex)}</span>
        ${ex.rule.category && ex.rule.category !== `第${ex.ch}章 ${ex.ch_title}` && ex.rule.category !== ex.ch_title ? `<span class="grammar-rule-cat">${ex.rule.category}</span>` : ''}
      </div>
      <div class="grammar-rule-title">${ex.rule.title}</div>
    </div>
  ` : '';

  const phaseInfo = isKin ? (typeof KIN_PHASES !== 'undefined' ? KIN_PHASES.find(p => p.chapter === ex.ch) : null) : null;
  const phaseHtml = (phaseInfo && phaseInfo.phases) ? `
    <details class="grammar-phase-details">
      <summary>💡 第${ex.ch}章 (${escapeHtml(phaseInfo.chapter_title)}) の解き方手順を見る</summary>
      ${renderPhaseSteps(phaseInfo.phases)}
    </details>
  ` : '';

  const gStat = state.grammarStats[String(ex.id)];
  const gStatHtml = `<span id="grammar-stat-badge" class="item-stat-badge"${gStat && gStat.a ? '' : ' hidden'}>${statLabelText(gStat)}</span>`;

  container.innerHTML = `
    <div class="card grammar-card" id="main-card">
      <div class="grammar-meta" style="width:100%;">
        <span class="grammar-badge">${escapeHtml(badgeText)}</span>
        ${bookBadgeHtml}
        ${gStatHtml}
      </div>
      <div class="grammar-question">${formattedQ}</div>
      <div class="grammar-exp-container" id="grammar-exp-box" style="display:none;">
        <div class="grammar-ans-head">
          <div class="grammar-correct-ans">正解: ${escapeHtml(answerDisplay)}</div>
          <button type="button" class="grammar-weak-toggle" id="grammar-weak-toggle"></button>
        </div>
        <div class="grammar-your-ans" id="grammar-your-ans" style="display:none;"></div>
        <div class="grammar-theme-revealed">${getChapterLabel(ex.b, ex.ch, ex.ch_title)} ・${ex.th_title}</div>
        ${ruleHtml}
        ${phaseHtml}
        <div class="grammar-exp-text">${ex.exp}</div>
        ${ex.v && ex.v.length > 0 ? `
          <div class="grammar-vocab-list">
            <div class="grammar-vocab-title">📌 重要語彙</div>
            <div class="grammar-vocab-items">
              ${ex.v.map(v => `<span class="grammar-vocab-item"><strong>${v.word}</strong>: ${v.meaning}</span>`).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;

  const weakToggleBtn = document.getElementById('grammar-weak-toggle');
  if (weakToggleBtn) {
    refreshGrammarWeakToggle(ex);
    weakToggleBtn.onclick = () => toggleGrammarWeakManual(ex);
  }

  if (qType === 'order') {
    activeGrammarOrderUI = GrammarOrderUI.mount(choicesDiv, {
      tokens: ex.tokens || [],
      initialPicked: review && Array.isArray(review.picked) ? review.picked : [],
      readOnly: Boolean(review),
      ex,
      onSubmit: (picked, selectedWords) => handleGrammarOrderAnswer(picked, selectedWords),
    });
  } else if (qType === 'input') {
    const placeholder = escapeHtml(ex.prompt || '英語で入力');
    choicesDiv.innerHTML = `
      <div class="type-input-container grammar-input-box">
        <input type="text" id="grammar-type-input" class="type-input" placeholder="${placeholder}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
        <button type="button" class="type-check-btn" id="grammar-type-check">答え合わせ</button>
      </div>
    `;
    const input = document.getElementById('grammar-type-input');
    const checkBtn = document.getElementById('grammar-type-check');
    if (review) {
      input.value = review.typed || '';
      input.readOnly = true;
      checkBtn.style.display = 'none';
    } else {
      input.focus();
      input.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || state.grammarAnswered) return;
        e.preventDefault();
        e.stopPropagation();
        handleGrammarInputAnswer(input.value);
      });
      checkBtn.onclick = () => handleGrammarInputAnswer(input.value);
    }
  } else {
    const labels = ['A', 'B', 'C', 'D', 'E'];
    (ex.c || []).forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.innerHTML = `<span class="choice-key">${idx + 1}</span><span class="choice-label">${labels[idx] || String.fromCharCode(65 + idx)}</span><span class="choice-text">${choice}</span>`;
      if (!review) btn.onclick = () => handleGrammarAnswer(idx, btn);
      if (review && idx === review.sel && !review.ok) btn.classList.add('wrong');
      choicesDiv.appendChild(btn);
    });
  }

  if (review) {
    if (review.skipped) {
      markGrammarAnswer(ex);
      addReviewBadge('スキップ', 'ng');
    } else {
      if (qType === 'choice' && review.sel !== null && !review.ok) showGrammarYourAnswer(ex, review.sel);
      if (qType === 'input' && review.typed && !review.ok) showGrammarYourRawAnswer(review.typed);
      if (qType === 'order' && Array.isArray(review.picked) && review.picked.length > 0 && !review.ok) {
        showGrammarYourRawAnswer(review.picked.map(i => (ex.tokens || [])[i]).join(' '));
      }
      markGrammarAnswer(ex);
      const skippedDk = review.dk === true || (qType === 'choice' && review.sel === null);
      addReviewBadge(skippedDk ? 'わからない' : (review.ok ? '正解' : '不正解'), review.ok ? 'ok' : 'ng');
      showDuoBanner(review.ok, answerDisplay, { review: true, skipped: skippedDk });
    }
    showNextButton(reviewNext);
  } else {
    if (qType === 'order' || qType === 'input') {
      setSkipVisible(true);
      document.getElementById('skip-btn').onclick = handleGrammarSkip;
    }
    setDontKnowVisible(true);
    document.getElementById('dont-know-btn').onclick = handleGrammarDontKnow;
  }

  if (typeof refreshLabelButton === 'function') refreshLabelButton();
  updateFooter();
}

function refreshGrammarWeakToggle(ex) {
  const btn = document.getElementById('grammar-weak-toggle');
  if (!btn) return;
  const inWeak = Boolean(state.grammarWeakData[ex.id]);
  btn.classList.toggle('is-active', inWeak);
  btn.textContent = inWeak ? '📌 苦手に登録中 ✓' : '📌 苦手に残す';
  btn.setAttribute('aria-pressed', String(inWeak));
}

function toggleGrammarWeakManual(ex) {
  const tombKey = `g:${ex.id}`;
  if (state.grammarWeakData[ex.id]) {
    delete state.grammarWeakData[ex.id];
    markWeakDeleted(tombKey);
  } else {
    const now = Date.now();
    state.grammarWeakData[ex.id] = { streak: 0, added: now, due: now, u: now };
    if (state.weakDeleted && state.weakDeleted[tombKey]) {
      delete state.weakDeleted[tombKey];
      saveJSON(WEAK_DELETED_KEY, state.weakDeleted);
    }
  }
  saveGrammarWeakData();
  refreshGrammarWeakToggle(ex);
}

function handleGrammarAnswer(selectedIdx, btn) {
  if (state.grammarAnswered) return;
  const ex = state.grammarPool[state.currentGrammarIndex];
  const isCorrect = selectedIdx === ex.a;
  const answerDisplay = StudyCore.formatGrammarAnswer(ex);
  playDuoSound(isCorrect);
  showDuoBanner(isCorrect, answerDisplay);

  if (!isCorrect) {
    btn.classList.add('wrong');
    shakeCard();
    showGrammarYourAnswer(ex, selectedIdx);
    recordWeakGrammar(ex, false);
  } else {
    state.grammarScore++;
    recordWeakGrammar(ex, true);
  }
  state.grammarLog[state.currentGrammarIndex] = { ok: isCorrect, sel: selectedIdx };
  revealGrammarAnswer(ex);
}

function handleGrammarOrderAnswer(picked, selectedWords) {
  if (state.grammarAnswered) return;
  const ex = state.grammarPool[state.currentGrammarIndex];
  const isCorrect = StudyCore.checkOrderAnswer(ex, selectedWords);
  const answerDisplay = StudyCore.formatGrammarAnswer(ex);
  playDuoSound(isCorrect);
  showDuoBanner(isCorrect, answerDisplay);

  destroyActiveOrderUI();
  activeGrammarOrderUI = GrammarOrderUI.mount(document.getElementById('choices-container'), {
    tokens: ex.tokens || [],
    initialPicked: picked,
    readOnly: true,
    ex,
  });

  if (!isCorrect) {
    shakeCard();
    showGrammarYourRawAnswer(selectedWords.join(' '));
    recordWeakGrammar(ex, false);
  } else {
    state.grammarScore++;
    recordWeakGrammar(ex, true);
  }
  state.grammarLog[state.currentGrammarIndex] = { ok: isCorrect, picked };
  revealGrammarAnswer(ex);
}

function handleGrammarInputAnswer(rawVal) {
  if (state.grammarAnswered) return;
  const ex = state.grammarPool[state.currentGrammarIndex];
  const res = StudyCore.checkInputAnswer(ex, rawVal);
  if (res.empty) return;
  const answerDisplay = StudyCore.formatGrammarAnswer(ex);
  const input = document.getElementById('grammar-type-input');
  const checkBtn = document.getElementById('grammar-type-check');
  if (input) input.readOnly = true;
  if (checkBtn) checkBtn.style.display = 'none';

  playDuoSound(res.ok);
  showDuoBanner(res.ok, answerDisplay);
  if (!res.ok) {
    shakeCard();
    showGrammarYourRawAnswer(rawVal.trim());
    recordWeakGrammar(ex, false);
  } else {
    state.grammarScore++;
    recordWeakGrammar(ex, true);
  }
  state.grammarLog[state.currentGrammarIndex] = { ok: res.ok, typed: rawVal };
  revealGrammarAnswer(ex);
}

function showGrammarYourAnswer(ex, selectedIdx) {
  showGrammarYourRawAnswer(`(${grammarChoiceLabel(selectedIdx)}) ${ex.c[selectedIdx]}`);
}

function showGrammarYourRawAnswer(text) {
  const yours = document.getElementById('grammar-your-ans');
  if (!yours) return;
  yours.textContent = `あなたの回答: ${text}`;
  yours.style.display = 'block';
}

// 「スキップ」（整序・記述のみ）: 解説を開かず、成績・苦手・既読を一切動かさずに次の問題へ進む
function handleGrammarSkip() {
  if (state.grammarAnswered) return;
  state.grammarLog[state.currentGrammarIndex] = { ok: false, skipped: true };
  state.currentGrammarIndex++;
  renderCurrentGrammar();
}

// 「わからない」: 正解と解説を見せて苦手に登録。スコアは増やさず、赤表示や揺れは出さない
function handleGrammarDontKnow() {
  if (state.grammarAnswered) return;
  const ex = state.grammarPool[state.currentGrammarIndex];
  const qType = StudyCore.questionType(ex);
  if (qType === 'order') {
    const curPicked = activeGrammarOrderUI ? activeGrammarOrderUI.getPicked() : [];
    destroyActiveOrderUI();
    activeGrammarOrderUI = GrammarOrderUI.mount(document.getElementById('choices-container'), {
      tokens: ex.tokens || [],
      initialPicked: curPicked,
      readOnly: true,
      ex,
    });
  } else if (qType === 'input') {
    const input = document.getElementById('grammar-type-input');
    const checkBtn = document.getElementById('grammar-type-check');
    if (input) input.readOnly = true;
    if (checkBtn) checkBtn.style.display = 'none';
  }
  playDuoSound(false);
  showDuoBanner(false, StudyCore.formatGrammarAnswer(ex), { skipped: true });
  state.grammarLog[state.currentGrammarIndex] = { ok: false, sel: null, dk: true };
  recordWeakGrammar(ex, false);
  revealGrammarAnswer(ex);
}

function revealGrammarAnswer(ex) {
  state.grammarAnswered = true;
  setSkipVisible(false);
  setDontKnowVisible(false);
  markGrammarAnswer(ex);
  refreshGrammarWeakToggle(ex);

  showNextButton(() => {
    hideDuoBanner();
    state.currentGrammarIndex++;
    renderCurrentGrammar();
  });
  updateFooter();
}

// 正解の選択肢に印を付け、解説を開く。回答直後と見直しで共通
function markGrammarAnswer(ex) {
  if (StudyCore.questionType(ex) === 'choice') {
    const choicesDiv = document.getElementById('choices-container');
    choicesDiv.querySelectorAll('.choice-btn').forEach((b, i) => {
      if (i === ex.a) b.classList.add('correct');
      const mark = i === ex.a ? '✓' : (b.classList.contains('wrong') ? '✗' : '');
      if (mark) b.insertAdjacentHTML('beforeend', `<span class="choice-mark">${mark}</span>`);
      // 回答後は全文表示のまま。タップで記号だけの1行に縮めて解説を広く読める（再タップで戻る）
      b.onclick = () => choicesDiv.classList.toggle('compact');
    });
  }

  const expBox = document.getElementById('grammar-exp-box');
  if (expBox) expBox.style.display = 'block';
}
```
- `renderGrammarWeakList()` 内の正解表示行（旧 503行）を `StudyCore.formatGrammarAnswer(ex)` に変更する：
```js
        <div style="font-size:12px;color:var(--jade);">正解: ${escapeHtml(StudyCore.formatGrammarAnswer(ex))}</div>
```

3. `js/labels-ui.js` の 251行付近の正解表示を `StudyCore.formatGrammarAnswer(ex)` に変更する：
```js
        <div class="label-item-answer">正解: ${escapeHtml(StudyCore.formatGrammarAnswer(ex))}</div>
```

4. `js/keyboard.js` を更新する：
- 全角数字マップ `fullToHalf`（40行付近）を `1〜9` まで拡張：
```js
  const fullToHalf = { '１': '1', '２': '2', '３': '3', '４': '4', '５': '5', '６': '6', '７': '7', '８': '8', '９': '9', '０': '0' };
```
- 単語カードモード分岐の直後（57行付近）に、文法の語句整序（`order`）回答前のキー操作分岐を追加する：
```js
  // 文法ドリルの語句整序（回答前）: 1〜9 でバンクのチップ選択、Backspace で1つ戻す、Enter で答え合わせ
  if (state.app === 'grammar' && !state.grammarAnswered && typeof activeGrammarOrderUI !== 'undefined' && activeGrammarOrderUI) {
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
```

- [ ] **Step 4: 新規結合テストおよび既存全テストを実行して通過を確認する**

Run: `NODE_PATH=$(npm root -g) node tests/grammar-formats.test.js && node tools/run_tests.mjs`
Expected: PASS（`grammar-formats.test.js`・`grammar-order-ui.test.js`・`grammar-question.test.js`・`storage-writes.test.js`・`test_file_lists.py` を含む全テスト通過）

- [ ] **Step 5: コミットする**

```bash
git add js/vocab-filter.js js/grammar-drill.js js/labels-ui.js js/keyboard.js tests/grammar-formats.test.js
git commit -m "feat: integrate multi-format grammar drill, skip, and manual weak toggle"
```
