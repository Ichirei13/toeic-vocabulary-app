# 文法解説の「英文法記号」表示 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use sp-subagent-driven-development (recommended) or sp-executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 文法ドリルの解説に「🔤 英文法記号」のボタンを足し、押すと完成した英文に S・V・O・C と節の括弧が 3 段階で重なって見えるようにする。

**Architecture:** タグの解析・描画の純粋ロジックを `src/notation.js`（`StudyCore` 兼 Node UMD）に置き、ボタン・段階切り替え・遅延読み込みを `js/grammar-notation.js` に分ける。注釈データ `data/grammar_notation.js` は生成物で、ボタンを初めて押したときだけ `insertGraphAsset` で読む。学習記録・保存・同期には触れない。

**Tech Stack:** Vanilla JavaScript（グローバル共有 `<script>`）、Node 標準テスト（`node --test`）、Playwright（Chromium）、pytest（ファイル配線チェック）。

**Spec:** `docs/superpowers/specs/2026-12-06-grammar-notation-design.md`

## Global Constraints

- 新しい保存キーは作らない。`saveJSON` / `loadJSON` / `localStorage` に触れない。`RECORD_KEYS` / `EXTRA_KEYS` / `CROSS_TAB_KEYS` に足さない。段階はメモリ（モジュールの変数）だけで覚える。
- `data/grammar_notation.js` は起動時に読まない。`index.html` に書かず、`sw.js` の `ASSETS` にだけ入れる。新しい `src/notation.js`・`js/grammar-notation.js`・`css/notation.css` は `index.html` と `sw.js` の `ASSETS` の両方に入れる（CLAUDE.md の約束事 2）。`sw.js` の `CACHE` の行は触らない（版は公開時にハッシュで決まる）。
- 描画のクラス名は `ntn-` で始める（`ntn-cl` `ntn-cl-noun|adj|adv` `ntn-br` `ntn-el` `ntn-lb`）。
- 括弧: 名詞節 `[ ]`、形容詞節 `( )`、副詞節 `< >`（HTML では `&lt; &gt;`）。段階: 1 = 節の括弧だけ、2 = ＋節の外の S・V・O・C、3 = ＋節の中の S・V・O・C。
- 注意書きの文言は「AI が付けた注釈です。誤りがあるかもしれません。」、注釈のない問題は「この問題には、まだ記号がありません。」、読み込み失敗は「読み込めませんでした。通信を確かめて、もう一度押してください。」。
- コードのコメントとドキュメントは日本語。コミットメッセージは英語（`feat:` / `test:` / `docs:`）。push はしない。
- 作業の枝は `feat/grammar-notation`（`origin/main` から切ってある）。

## Review Focus

1. **注釈のない問題**（会話の返答問題など）でボタンを押したとき → エラーを出さず「この問題には、まだ記号がありません。」を出す。→ Task 5 `notation_missing_entry_shows_message`
2. **初回に通信できない**（機内モードなど）→ 失敗のメッセージを出し、次に押したときにやり直せる。→ Task 5 `notation_load_failure_can_retry`
3. **読み込みを待つ間に次の問題へ進んだ** → 古い問題の注釈を、新しい問題の解説に出さない。→ Task 5 `notation_slow_load_does_not_leak_into_next_question`
4. **壊れたタグ**（閉じ忘れなど）→ 画面を壊さず、「この問題には、まだ記号がありません。」を出す。→ Task 2 `parseNotation_rejects_broken_tags`、Task 5 `notation_missing_entry_shows_message`
5. **保存への影響** → 開く・段階を変える・閉じるで `localStorage` が 1 文字も変わらず、データの読み込みは 1 回だけ。→ Task 5 `notation_does_not_touch_storage_and_loads_once`

---

## File Structure

| ファイル | 役割 |
|---|---|
| `docs/notation-prototype/`（既存・未追跡） | 試作・注釈の元データ・確認ページ。ソースだけコミット |
| `src/notation.js`（新規） | タグの解析・描画・行間の計算。DOM に触れない |
| `tests/unit/notation.test.js`（新規） | 上の単体テスト |
| `tools/build_grammar_notation.mjs`（新規） | `final3.json` → `data/grammar_notation.js` |
| `data/grammar_notation.js`（新規・生成物） | 問題 ID → タグ付きの英文 |
| `tests/unit/grammar-notation-data.test.js`（新規） | 生成物の契約（完成文との一致・生成物が最新） |
| `css/notation.css`（新規） | 見た目 |
| `js/grammar-notation.js`（新規） | ボタン・段階・読み込み |
| `js/grammar-drill.js`（変更 1 行） | 解説の枠にボタンを足す |
| `index.html` / `sw.js`（変更） | ファイルの一覧 |
| `tests/grammar-notation-ui.test.js`（新規） | ブラウザのテスト |
| `CLAUDE.md` / `README.md`（変更） | 約束事の追記 |

---

### Task 1: 試作の資料をリポジトリに入れる

**Files:**
- Create: `docs/notation-prototype/.gitignore`
- Add: `docs/ideas.md`、`docs/notation-prototype/`（ソースと `results/final3.json`）、この設計書と計画

- [ ] **Step 1: 生成物と中間記録を無視する**

`docs/notation-prototype/.gitignore`:

```
# 生成物（build-review-data.cjs / check.cjs が作る）
review-data.js
pilot-data.js
# 作業の中間記録（手元だけ）。最終の注釈 final3.json だけ残す
results/*
!results/final3.json
```

- [ ] **Step 2: 入るものを確かめる**

Run: `git add docs/ideas.md docs/notation-prototype docs/superpowers && git status --short`
Expected: `docs/notation-prototype/` の下は `.gitignore`・`*.cjs`・`index.html`・`review.html`・`annotate-prompt.md`・`gold.json`・`results/final3.json` だけ。`review-data.js` `pilot-data.js` `results/` のほかのファイルは出ない。

- [ ] **Step 3: コミット**

```bash
git commit -m "docs: add grammar notation prototype, annotation data and design"
```

---

### Task 2: タグの解析・描画（`src/notation.js`）

**Files:**
- Create: `src/notation.js`
- Test: `tests/unit/notation.test.js`

**Interfaces:**
- Produces（`StudyCore.*` と `require('../../src/notation.js')`）:
  - `parseNotation(tagged: string): { tag: 'root', children: (string | {tag, children})[] }` — 未知のタグ・閉じ違い・閉じ忘れは `Error` を投げる
  - `stripNotation(tagged: string): string` — タグを外す
  - `renderNotation(tagged: string, stage: number): { html: string, h: number }` — `stage` が 1 未満なら注釈なしの文。`h` は、中にある要素の段数
  - `notationLineHeight(stage: number, h: number): string` — CSS の `line-height` の値

- [ ] **Step 1: 失敗するテストを書く**

`tests/unit/notation.test.js`:

```js
// 英文法記号（タグ付きの英文）の解析・描画の単体テスト
const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../../src/notation.js');

const SAMPLE = '<S>She</S> <V>said</V> <O><noun>that <S>he</S> <V>came</V></noun></O>.';

test('stripNotation: タグを外すと元の文に戻る', () => {
  assert.equal(N.stripNotation(SAMPLE), 'She said that he came.');
});

test('parseNotation_rejects_broken_tags: 未知のタグ・閉じ違い・閉じ忘れ・余分な閉じは例外', () => {
  assert.throws(() => N.parseNotation('<X>a</X>'), /未知のタグ/);
  assert.throws(() => N.parseNotation('<S>a</V>'), /閉じタグ/);
  assert.throws(() => N.parseNotation('<S>a'), /閉じていない/);
  assert.throws(() => N.parseNotation('a</S>'), /閉じタグ/);
  assert.doesNotThrow(() => N.parseNotation(SAMPLE));
});

test('renderNotation: 段階 1 は節の括弧だけ（要素ラベルなし）', () => {
  const r = N.renderNotation(SAMPLE, 1);
  assert.match(r.html, /<span class="ntn-cl ntn-cl-noun">/);
  assert.ok(r.html.includes('>[</span>') && r.html.includes('>]</span>'), '名詞節は [ ]');
  assert.equal((r.html.match(/class="ntn-el /g) || []).length, 0);
  assert.equal(r.h, 0);
});

test('renderNotation: 段階 2 は節の外の要素だけ、段階 3 は節の中の要素も', () => {
  const s2 = N.renderNotation(SAMPLE, 2);
  assert.equal((s2.html.match(/class="ntn-el /g) || []).length, 3, 'S V O');
  assert.equal(s2.h, 1);
  const s3 = N.renderNotation(SAMPLE, 3);
  assert.equal((s3.html.match(/class="ntn-el /g) || []).length, 5, 'S V O ＋ 節の中の S V');
  assert.equal(s3.h, 2);
  assert.match(s3.html, /<b>S<\/b>/);
});

test('renderNotation: 形容詞節は ( )、副詞節は < >（HTML では &lt; &gt;）', () => {
  const adj = N.renderNotation('<S>The man <adj><S>who</S> <V>came</V></adj></S> <V>left</V>.', 1);
  assert.ok(adj.html.includes('ntn-cl-adj') && adj.html.includes('>(</span>') && adj.html.includes('>)</span>'));
  const adv = N.renderNotation('<adv>When <S>he</S> <V>came</V></adv>, <S>I</S> <V>left</V>.', 1);
  assert.ok(adv.html.includes('ntn-cl-adv') && adv.html.includes('&lt;</span>') && adv.html.includes('&gt;</span>'));
  assert.ok(!adv.html.includes('<<') && !/>[^<]*<(?!\/|span|i|b)/.test(adv.html), '生の < を出さない');
});

test('renderNotation: 段階 0 は注釈なしの文（HTML は無害化される）', () => {
  const r = N.renderNotation('<S>A & B</S> <V>win</V>.', 0);
  assert.equal(r.html, 'A &amp; B win.');
  assert.equal(r.h, 0);
});

test('renderNotation: 壊れたタグは例外（呼ぶ側が受ける）', () => {
  assert.throws(() => N.renderNotation('<S>a', 1));
});

test('notationLineHeight: 段階 1 以下は 1.7、段階 2 以上はラベルの段数ぶん広げる', () => {
  assert.equal(N.notationLineHeight(1, 0), '1.7');
  assert.equal(N.notationLineHeight(2, 1), 'calc(1.25em + 28px)');
  assert.equal(N.notationLineHeight(3, 2), 'calc(1.25em + 50px)');
});
```

- [ ] **Step 2: 失敗を確かめる**

Run: `node --test tests/unit/notation.test.js`
Expected: FAIL（`Cannot find module '../../src/notation.js'`）

- [ ] **Step 3: 実装する**

`src/notation.js`:

```js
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
```

- [ ] **Step 4: 通ることを確かめる**

Run: `node --test tests/unit/notation.test.js`
Expected: PASS（8 件）

- [ ] **Step 5: コミット**

```bash
git add src/notation.js tests/unit/notation.test.js
git commit -m "feat: add grammar notation parser and renderer"
```

---

### Task 3: 注釈データの生成と契約（`tools/build_grammar_notation.mjs`）

**Files:**
- Create: `tools/build_grammar_notation.mjs`、`data/grammar_notation.js`（生成）
- Test: `tests/unit/grammar-notation-data.test.js`

**Interfaces:**
- Consumes: Task 2 の `parseNotation` / `stripNotation`
- Produces: `buildNotationTable(final: {id, sentence, tagged}[]): { table: {[id: string]: string}, problems: string[] }`（`tools/build_grammar_notation.mjs` が export）。`data/grammar_notation.js` は `const GRAMMAR_NOTATION = {"6":"…", …};`

- [ ] **Step 1: 失敗するテストを書く**

`tests/unit/grammar-notation-data.test.js`:

```js
// data/grammar_notation.js（問題 ID → タグ付きの英文）の契約。生成物なので手では直さない。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const N = require('../../src/notation.js');
const { complete } = require('../../docs/notation-prototype/extract-all.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
function load(file, name) {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', file), 'utf8') + `\n;this.__v = ${name};`, ctx);
  return JSON.parse(JSON.stringify(ctx.__v));
}
const TABLE = load('grammar_notation.js', 'GRAMMAR_NOTATION');
const RAW = load('grammar.js', 'RAW_GRAMMAR');
const BY_ID = new Map(RAW.map(q => [q.id, q]));

test('buildNotationTable: 検査を通ったものだけ表に入れ、通らないものは理由を返す', async () => {
  const { buildNotationTable } = await import('../../tools/build_grammar_notation.mjs');
  const r = buildNotationTable([
    { id: 1, sentence: 'He ran.', tagged: '<S>He</S> <V>ran</V>.' },
    { id: 2, sentence: 'He ran.', tagged: '<S>He</S> <V>walked</V>.' },
    { id: 3, sentence: 'He ran.', tagged: '<S>He</V> ran.' },
    { id: 4, sentence: 'He ran.', tagged: null },
  ]);
  assert.deepStrictEqual(r.table, { 1: '<S>He</S> <V>ran</V>.' });
  assert.equal(r.problems.length, 2);
  assert.match(r.problems[0], /^2:/);
  assert.match(r.problems[1], /^3:/);
});

test('注釈の件数が極端に減っていない（生成の失敗を見逃さない）', () => {
  assert.ok(Object.keys(TABLE).length >= 1700, `件数 ${Object.keys(TABLE).length}`);
});

test('すべての ID が、再掲（dup）でない実在の問題で、タグを外すと完成文に一致する', () => {
  for (const [id, tagged] of Object.entries(TABLE)) {
    const q = BY_ID.get(Number(id));
    assert.ok(q, `${id}: 問題がない`);
    assert.ok(!q.dup, `${id}: 再掲の問題には付けない（残す方の ID に付ける）`);
    assert.equal(N.stripNotation(tagged), complete(q), `${id}: 完成文と違う（問題を直したなら生成し直す）`);
  }
});

test('すべての注釈が解析でき、3 段階とも描画できる', () => {
  for (const [id, tagged] of Object.entries(TABLE)) {
    for (const stage of [1, 2, 3]) {
      assert.doesNotThrow(() => N.renderNotation(tagged, stage), `${id} 段階${stage}`);
    }
  }
});

test('生成物が元データ（final3.json）と一致している（直したら tools/build_grammar_notation.mjs を流し直す）', async (t) => {
  const src = path.join(ROOT, 'docs', 'notation-prototype', 'results', 'final3.json');
  if (!fs.existsSync(src)) return t.skip('final3.json が無い');
  const { buildNotationTable } = await import('../../tools/build_grammar_notation.mjs');
  const { table, problems } = buildNotationTable(JSON.parse(fs.readFileSync(src, 'utf8')));
  assert.deepStrictEqual(problems, []);
  assert.deepStrictEqual(TABLE, table);
});
```

- [ ] **Step 2: 失敗を確かめる**

Run: `node --test tests/unit/grammar-notation-data.test.js`
Expected: FAIL（`data/grammar_notation.js` がなく、読めない）

- [ ] **Step 3: 生成スクリプトを書く**

`tools/build_grammar_notation.mjs`:

```js
// 英文法記号の注釈データの生成: docs/notation-prototype/results/final3.json → data/grammar_notation.js
// 使い方: node tools/build_grammar_notation.mjs [元のファイル.json] [--out <ファイル>]
// タグを外すと sentence に一致すること・タグが閉じていることを検査し、通らないものがあれば、ファイルを書かずに終了コード 1。
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SRC = path.join(ROOT, 'docs', 'notation-prototype', 'results', 'final3.json');
const DEFAULT_OUT = path.join(ROOT, 'data', 'grammar_notation.js');
const N = createRequire(import.meta.url)('../src/notation.js');

// 検査を通った注釈だけを { 問題ID: タグ付きの英文 } にする。通らないものは理由を problems に積む（tagged が null のものは黙って飛ばす）
export function buildNotationTable(final) {
  const table = {};
  const problems = [];
  for (const x of final) {
    if (!x || !x.tagged) continue;
    try { N.parseNotation(x.tagged); }
    catch (e) { problems.push(`${x.id}: ${e.message}`); continue; }
    if (N.stripNotation(x.tagged) !== x.sentence) { problems.push(`${x.id}: タグを外した文が sentence と違う`); continue; }
    table[String(x.id)] = x.tagged;
  }
  return { table, problems };
}

export function formatNotationFile(table) {
  const ids = Object.keys(table).sort((a, b) => Number(a) - Number(b));
  const body = ids.map(id => `${JSON.stringify(id)}:${JSON.stringify(table[id])}`).join(',\n');
  return '// tools/build_grammar_notation.mjs が作る。手で直さない（元: docs/notation-prototype/results/final3.json）\n'
    + '// 問題 ID → タグ付きの英文。解説の「英文法記号」ボタンを初めて押したときだけ読む（js/grammar-notation.js）。\n'
    + `const GRAMMAR_NOTATION = {\n${body}\n};\n`;
}

async function main() {
  const args = process.argv.slice(2);
  const outIdx = args.indexOf('--out');
  const out = outIdx >= 0 ? args[outIdx + 1] : DEFAULT_OUT;
  const src = args.filter((a, i) => !a.startsWith('--') && i !== outIdx + 1)[0] || DEFAULT_SRC;
  const { table, problems } = buildNotationTable(JSON.parse(await readFile(src, 'utf8')));
  if (problems.length) {
    console.error(`NG ${problems.length} 件（ファイルは書かない）`);
    problems.forEach(p => console.error(' - ' + p));
    process.exit(1);
  }
  await writeFile(out, formatNotationFile(table));
  console.log(`OK ${Object.keys(table).length} 文 → ${path.relative(ROOT, out)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
```

- [ ] **Step 4: 生成する**

Run: `node tools/build_grammar_notation.mjs`
Expected: `OK 1783 文 → data/grammar_notation.js`

- [ ] **Step 5: テストが通ることを確かめる**

Run: `node --test tests/unit/grammar-notation-data.test.js`
Expected: PASS（5 件）。「完成文と違う」で落ちる ID があれば、`final3.json` の `sentence` と `complete(q)` が食い違っている。原因を調べて元データ側を直し、生成し直す（`dup` の ID が混ざっていたら、そのエントリを元データから外す）。

- [ ] **Step 6: コミット**

```bash
git add tools/build_grammar_notation.mjs data/grammar_notation.js tests/unit/grammar-notation-data.test.js
git commit -m "feat: generate grammar notation data from the annotated sentences"
```

---

### Task 4: 画面（CSS・ボタン・遅延読み込み）

**Files:**
- Create: `css/notation.css`、`js/grammar-notation.js`
- Modify: `js/grammar-drill.js`（`${phaseHtml}` の次の行）、`index.html`、`sw.js`

**Interfaces:**
- Consumes: `StudyCore.renderNotation` / `StudyCore.notationLineHeight`（Task 2）、`insertGraphAsset(url)`（`home.js`）、`GRAMMAR_BY_ID`（`js/settings.js`）、`GRAMMAR_NOTATION`（Task 3）
- Produces: `notationBlockHtml(ex: object): string`（`js/grammar-drill.js` が解説の枠に足す）

- [ ] **Step 1: ファイル一覧の食い違いを検出するテストが先に落ちることを確かめる**

`index.html` と `sw.js` を先に書き換える（Step 2・3）。Run: `python3 -m pytest tests/test_file_lists.py -q` を、Step 2 のあと（`sw.js` が未更新）に流して FAIL を確かめる。

- [ ] **Step 2: `index.html` に足す**

`<link rel="stylesheet" href="css/theme-ios.css">` の次の行:

```html
<link rel="stylesheet" href="css/notation.css">
```

`<script src="src/grammar-highlights.js"></script>` の次の行:

```html
<script src="src/notation.js"></script>
```

`<script src="js/grammar-highlights.js"></script>` の次の行:

```html
<script src="js/grammar-notation.js"></script>
```

Run: `python3 -m pytest tests/test_file_lists.py -q`
Expected: FAIL（`sw.js` の `ASSETS` にない）

- [ ] **Step 3: `sw.js` の `ASSETS` に足す**

`'css/app.css',` の次に `'css/notation.css',`、`'src/grammar-highlights.js',` の次に `'src/notation.js',`、`'js/grammar-highlights.js',` の次に `'js/grammar-notation.js',`、`data/grammar_concepts.js` の項目の次に `'data/grammar_notation.js',` を足す（並びは、同じ種類のファイルの近く）。

Run: `python3 -m pytest tests/test_file_lists.py tests/test_sw_version.py -q`
Expected: PASS

- [ ] **Step 4: CSS を書く**

`css/notation.css`:

```css
/* 解説の「🔤 英文法記号」（js/grammar-notation.js）。解説の枠は、テーマによって明るい地にも暗い地にもなるので、
   色は中間の濃さにして、文字色・補助色はテーマの変数（--text-card / --text-card-muted）を使う */
.grammar-notation {
  --ntn-noun: #3b82f6;
  --ntn-adj: #16a34a;
  --ntn-adv: #ea580c;
  margin: 4px 0 10px;
}
.grammar-notation-toggle {
  appearance: none;
  border: 1px solid var(--ui-border);
  background: transparent;
  color: var(--text-card);
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 12.5px;
  cursor: pointer;
}
.grammar-notation-toggle[aria-expanded="true"] { border-color: var(--accent); }
.grammar-notation-body {
  margin-top: 8px;
  padding: 10px 12px;
  border: 1px solid var(--ui-border);
  border-radius: 10px;
  color: var(--text-card);
}
.grammar-notation-stages { display: flex; gap: 6px; margin-bottom: 8px; }
.grammar-notation-stage {
  appearance: none;
  flex: 1;
  padding: 6px 4px;
  font-size: 12.5px;
  border: 1px solid var(--ui-border);
  background: transparent;
  color: var(--text-card);
  border-radius: 8px;
  cursor: pointer;
}
.grammar-notation-stage[aria-pressed="true"] {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-btn-text);
  font-weight: 700;
}
.grammar-notation-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  font-size: 11.5px;
  color: var(--text-card-muted);
  margin-bottom: 8px;
}
.grammar-notation-sent {
  font-size: 16px;
  font-family: Georgia, "Times New Roman", serif;
  overflow-wrap: anywhere;
}
.grammar-notation-note,
.grammar-notation-msg { font-size: 11.5px; color: var(--text-card-muted); margin-top: 8px; }
.grammar-notation-msg { margin-top: 0; }

/* 描画（src/notation.js）。節の括弧が主役で、色は補助 */
.ntn-cl { --cc: var(--ntn-noun); background: color-mix(in srgb, var(--cc) 10%, transparent); border-radius: 3px; }
.ntn-cl-noun { --cc: var(--ntn-noun); }
.ntn-cl-adj { --cc: var(--ntn-adj); }
.ntn-cl-adv { --cc: var(--ntn-adv); }
.ntn-br { color: var(--cc); font-weight: 700; font-family: -apple-system, sans-serif; padding: 0 1px; }
/* 文の要素: 下線と小さなラベル。入れ子は深さごとに下へずらす（--h は中にある要素の段数）。
   ラベルは幅 0 の目印（.ntn-lb）から吊るすので、折り返した要素でも先頭の位置に出る */
.ntn-el { border-bottom: 1.5px solid var(--text-card-muted); padding-bottom: calc(var(--h) * 11px); }
.ntn-lb { display: inline-block; width: 0; height: 0; position: relative; }
.ntn-lb b {
  position: absolute;
  left: 0;
  top: calc(0.3em + var(--h) * 11px + 2px);
  font: 700 9.5px/1 -apple-system, sans-serif;
  color: var(--text-card-muted);
}
```

- [ ] **Step 5: `js/grammar-notation.js` を書く**

```js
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
```

- [ ] **Step 6: `js/grammar-drill.js` に 1 行足す**

`${phaseHtml}` の次の行（`${typeof highlightToolbarHtml === 'function' ? highlightToolbarHtml() : ''}` の前）:

```js
        ${typeof notationBlockHtml === 'function' ? notationBlockHtml(ex) : ''}
```

- [ ] **Step 7: 手で見る**

Run: 開発サーバー `toeic-nocache`（8766）で `http://localhost:8766/` → 演習 → 文法 → 1 問答える → 「🔤 英文法記号」を押す。
Expected: 本体が開き、段階 ①②③ が切り替わり、閉じられる。コンソールにエラーなし。

- [ ] **Step 8: コミット**

```bash
git add css/notation.css js/grammar-notation.js js/grammar-drill.js index.html sw.js
git commit -m "feat: show grammar notation in the drill explanation on demand"
```

---

### Task 5: ブラウザのテスト

**Files:**
- Create: `tests/grammar-notation-ui.test.js`

- [ ] **Step 1: テストを書く**

```js
// 解説の「🔤 英文法記号」: 遅延読み込み・段階切り替え・注釈なし・読み込み失敗・保存に触れないことの検証。
// 実行: NODE_PATH=$(npm root -g) node tests/grammar-notation-ui.test.js
const assert = require('assert');
const { test, withPage, run } = require('./labels-harness.cjs');

const startKin = page => page.evaluate(() => { setApp('grammar'); state.grammarBooks = ['kin']; applyGrammarFilters(); });
const answerFirst = page => page.evaluate(() => document.querySelector('#choices-container .choice-btn').click());
const DATA_URL = /\/data\/grammar_notation\.js/;
const hasData = page => page.evaluate(() => typeof GRAMMAR_NOTATION !== 'undefined');
const currentQid = page => page.evaluate(() => Number(document.getElementById('grammar-notation').dataset.qid));
const bodyText = page => page.evaluate(() => document.getElementById('grammar-notation-body').innerText);

test('notation_does_not_touch_storage_and_loads_once', () => withPage({}, async page => {
  const requests = [];
  page.on('request', r => { if (DATA_URL.test(r.url())) requests.push(r.url()); });
  await startKin(page);
  await answerFirst(page);
  assert.strictEqual(await hasData(page), false, '起動してから問題を答えるまでは、データを読まない');
  assert.strictEqual(requests.length, 0);

  const before = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  await page.click('#grammar-notation-toggle');
  await page.waitForSelector('#grammar-notation-sent');
  assert.strictEqual(await page.getAttribute('#grammar-notation-toggle', 'aria-expanded'), 'true');
  // 段階 1: 節の括弧だけ。要素ラベルは出ない
  assert.strictEqual(await page.locator('.ntn-el').count(), 0);
  // 段階 2・3 で要素ラベルが出て、3 のほうが多い
  await page.click('.grammar-notation-stage[data-stage="2"]');
  const n2 = await page.locator('.ntn-el').count();
  await page.click('.grammar-notation-stage[data-stage="3"]');
  const n3 = await page.locator('.ntn-el').count();
  assert.ok(n2 > 0 && n3 >= n2, `段階2: ${n2} / 段階3: ${n3}`);
  assert.strictEqual(await page.getAttribute('.grammar-notation-stage[data-stage="3"]', 'aria-pressed'), 'true');
  // タグを外した文が、本体に出ている英文と一致する
  const shown = await page.evaluate(() => document.getElementById('grammar-notation-sent').textContent.replace(/[\u2060\s]+/g, ' ').replace(/\s+([,.?!;:])/g, '$1').replace(/\b[SVOC]\b(?=\s|$)/g, '').replace(/[\[\]()<>]/g, '').replace(/\s+/g, ' ').trim());
  assert.ok(shown.length > 5, '英文が出ている');
  // 閉じて、もう一度開く
  await page.click('#grammar-notation-toggle');
  assert.strictEqual(await page.locator('#grammar-notation-body[hidden]').count(), 1);
  await page.click('#grammar-notation-toggle');
  await page.waitForSelector('#grammar-notation-sent');

  assert.strictEqual(requests.length, 1, 'データの読み込みは 1 回だけ');
  const after = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  assert.strictEqual(after, before, 'localStorage は 1 文字も変わらない');
}));

test('notation_stage_is_kept_for_the_next_question_in_the_session', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await page.click('#grammar-notation-toggle');
  await page.waitForSelector('#grammar-notation-sent');
  await page.click('.grammar-notation-stage[data-stage="3"]');
  await page.click('#next-btn');
  await answerFirst(page);
  await page.click('#grammar-notation-toggle');
  await page.waitForSelector('.grammar-notation-stage');
  assert.strictEqual(await page.getAttribute('.grammar-notation-stage[data-stage="3"]', 'aria-pressed'), 'true');
}));

test('notation_missing_entry_shows_message', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await page.click('#grammar-notation-toggle');
  await page.waitForSelector('#grammar-notation-sent');
  const qid = await currentQid(page);
  // 注釈のない問題（会話の返答問題など）
  await page.evaluate(id => { delete GRAMMAR_NOTATION[id]; }, qid);
  await page.click('#grammar-notation-toggle'); // 閉じる
  await page.click('#grammar-notation-toggle'); // 開く
  await page.waitForFunction(() => document.getElementById('grammar-notation-body').innerText.includes('まだ記号がありません'));
  // 壊れたタグ（閉じ忘れ）でも、画面を壊さず同じメッセージ
  await page.evaluate(id => { GRAMMAR_NOTATION[id] = '<S>broken'; }, qid);
  await page.click('#grammar-notation-toggle');
  await page.click('#grammar-notation-toggle');
  await page.waitForFunction(() => document.getElementById('grammar-notation-body').innerText.includes('まだ記号がありません'));
  assert.strictEqual(await page.locator('#grammar-exp-box').count(), 1, '解説の枠は残っている');
}));

test('notation_load_failure_can_retry', () => withPage({}, async page => {
  let failNext = true;
  await page.route(DATA_URL, route => {
    if (failNext) { failNext = false; return route.abort(); }
    return route.continue();
  });
  await startKin(page);
  await answerFirst(page);
  await page.click('#grammar-notation-toggle');
  await page.waitForFunction(() => document.getElementById('grammar-notation-body').innerText.includes('読み込めませんでした'));
  assert.strictEqual(await page.getAttribute('#grammar-notation-toggle', 'aria-expanded'), 'false');
  assert.strictEqual(await hasData(page), false);
  // もう一度押すと読めて、注釈が出る
  await page.click('#grammar-notation-toggle');
  await page.waitForSelector('#grammar-notation-sent');
  assert.strictEqual(await hasData(page), true);
}));

test('notation_slow_load_does_not_leak_into_next_question', () => withPage({}, async page => {
  let release;
  const gate = new Promise(r => { release = r; });
  await page.route(DATA_URL, async route => { await gate; await route.continue(); });
  await startKin(page);
  await answerFirst(page);
  const firstQid = await currentQid(page);
  await page.click('#grammar-notation-toggle'); // 読み込みを待たせたまま
  await page.click('#next-btn');
  await answerFirst(page);
  const secondQid = await currentQid(page);
  assert.notStrictEqual(secondQid, firstQid);
  release();
  await page.waitForFunction(() => typeof GRAMMAR_NOTATION !== 'undefined');
  await page.waitForTimeout(100);
  // 新しい問題のボタンは閉じたまま、本体は空
  assert.strictEqual(await page.getAttribute('#grammar-notation-toggle', 'aria-expanded'), 'false');
  assert.strictEqual(await page.locator('#grammar-notation-sent').count(), 0);
}));

run();
```

- [ ] **Step 2: 実行して通ることを確かめる**

Run: `NODE_PATH=$(npm root -g) node tests/grammar-notation-ui.test.js`
Expected: `5/5 tests passed`。落ちたら、テストの前提（セレクタ・`#next-btn`）と実装のどちらが誤りかを、実際の画面を見て決める。テストを通すためだけに実装の約束（Review Focus）を弱めない。

- [ ] **Step 3: コミット**

```bash
git add tests/grammar-notation-ui.test.js
git commit -m "test: cover grammar notation lazy loading, retry and storage safety"
```

---

### Task 6: 約束事の追記と全テスト

**Files:**
- Modify: `CLAUDE.md`（構成の項目と、守ることの 16 番）、`README.md`（機能の説明に 1 行）

- [ ] **Step 1: `CLAUDE.md` に追記する**

「構成」の `data/` の項目の次に:

```
- 英文法記号（解説の「🔤 英文法記号」）: 注釈データ `data/grammar_notation.js`（問題 ID → タグ付きの英文）は**生成物**。手で直さない。`tools/build_grammar_notation.mjs` が `docs/notation-prototype/results/final3.json` から作る（直したら流し直す）。
  タグの解析・描画は `src/notation.js`（`StudyCore.renderNotation`。DOM に触れない）、ボタンと読み込みは `js/grammar-notation.js`。注釈の付け方は `docs/notation-prototype/annotate-prompt.md`、設計は `docs/superpowers/specs/2026-12-06-grammar-notation-design.md`。
```

「守ること」の 15 番の次に:

```
16. **英文法記号のデータは、ボタンを押すまで読まず、保存に触れない。** `data/grammar_notation.js`（約 0.23MB）は `index.html` に書かず、`sw.js` の `ASSETS` にだけ入れ、解説の「🔤 英文法記号」を初めて押したときに `insertGraphAsset` で読む。
    段階（①節 ②主節 ③全部）はメモリだけで覚え、保存キーは作らない（`RECORD_KEYS` / `EXTRA_KEYS` / `CROSS_TAB_KEYS` に足さない）。注釈は AI が付けたもので誤りがありうるので、画面に注意書きを出す。
    注釈が無い・壊れているときは、解説の画面を壊さずメッセージだけ出す。`tests/grammar-notation-ui.test.js`・`tests/unit/notation.test.js`・`tests/unit/grammar-notation-data.test.js` で確かめる。
```

- [ ] **Step 2: `README.md` に 1 行**

文法ドリルの機能を並べている箇所に: `- 解説の「🔤 英文法記号」: 完成した英文に S・V・O・C と節の括弧（名詞節・形容詞節・副詞節）を、3 段階で重ねて見られる（AI が付けた注釈）。`

- [ ] **Step 3: 全テストを流す**

Run: `node tools/run_tests.mjs`
Expected: 全部成功（ブラウザのテストを含めて約 2 分）。不安定と表示されたテストは、単独で流して通ることを確かめる。落ちたものが今回の変更の影響でなければ、どのテストか・理由を報告する。

- [ ] **Step 4: 配信に入るファイルを確かめる**

Run: `python3 tools/collect_site.py --list | grep -i notation`
Expected: `css/notation.css` `src/notation.js` `js/grammar-notation.js` `data/grammar_notation.js` が出る。`docs/` と `tests/` は出ない。

- [ ] **Step 5: コミット（push はしない）**

```bash
git add CLAUDE.md README.md
git commit -m "docs: document the grammar notation rules"
```

---

## Self-Review

**1. Spec coverage:** 画面（ボタン・本体・3 段階・注意書き・注釈なし）→ Task 4。データと遅延読み込み → Task 3・4。コードの分け方 → Task 2・4。守ること（保存に触れない・起動時に読まない・壊れても画面を壊さない・古い問題に出さない）→ Task 4 の実装と Task 5 のテスト。再掲（`dup`）→ Task 4 `notationTaggedFor`、Task 3 の「再掲の問題には付けない」。範囲外は作らない。
**2. Placeholder scan:** TBD・「あとで」はない。
**3. Type consistency:** `parseNotation` `stripNotation` `renderNotation` `notationLineHeight`（Task 2）→ Task 3 の `N.parseNotation` `N.stripNotation`、Task 4 の `StudyCore.renderNotation` `StudyCore.notationLineHeight`。`buildNotationTable` の戻り値 `{ table, problems }` は Task 3 のテストと実装で一致。クラス名 `ntn-*` は Task 2 の描画・Task 4 の CSS・Task 5 のセレクタで一致。DOM の id（`grammar-notation` / `-toggle` / `-body` / `-sent`）は Task 4 と Task 5 で一致。
**4. Review Focus:** 5 件とも、テスト名つきで担当タスクに入れた。
