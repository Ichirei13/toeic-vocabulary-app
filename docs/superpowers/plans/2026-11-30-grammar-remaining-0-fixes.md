# ポラリス2・アプリ表示手直し（残り 0 ＋ フィルター件数動的表示）実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use `sp-subagent-driven-development` (recommended) or `sp-executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `docs/grammar-data-repair-remaining.md` の「残り 0（4 点）」と「残り 2 のフィルタードロワー問題数動的反映」を TDD で実装し、データ整合性・6 択操作・問題文改行・教材順ソート・本別件数表示をすべて直す。

**Architecture:**
- パッチ生成（`tools/grammar_patches/authoring/batch24.py`）と検査（`tools/apply_grammar_patches.py`）で語句整序の未シャッフル検出を固定する。
- DOM 非依存の純粋ロジック `src/grammar-question.js` に教材順比較関数 `compareGrammarBookOrder` を追加し、`js/util.js`（`arrangePool` の比較関数対応）・`js/grammar-drill.js`・`js/labels-ui.js` で同じ並び順を共有する。
- UI / キー入力 / スタイル（`js/grammar-drill.js`、`js/keyboard.js`、`css/app.css`、`index.html`）で 6 択（`F` / `6`）・改行表示（`white-space: pre-line`）・フィルタードロワーの本別問題数動的反映を行う。

**Tech Stack:** Vanilla JavaScript（ES2020、グローバル共有＋UMD `StudyCore`）、CSS3、Python 3（`apply_grammar_patches.py` / `pytest`）、Node `node:test`、Playwright（Chromium）。

**Spec:** `docs/grammar-data-repair-remaining.md`（「残り 0」および「残り 2」フィルタードロワー項目）、`docs/superpowers/specs/2026-11-29-multi-format-grammar-design.md`

## Global Constraints

- 学習記録の保存は必ず `saveJSON` / `loadJSON`（`js/util.js`）経由とし、`tests/storage-writes.test.js`（`tests/fixtures/storage-scenario.golden.json`）を変更せず通過させること。
- ファイルの新規追加は行わない（既存ファイルのみ変更するため `sw.js` `ASSETS` の追加は不要、`pytest tests/test_file_lists.py` を通過させること）。
- `js/grammar-drill.js` の `GRAMMAR_BOOKS` 〜 `getGrammarChapters` ブロック（`tests/test_ui_consistency.py` および `tests/test_e2e_integration.py` が単独で Node 評価する範囲）は `StudyCore` を呼ばず自己完結させること。
- 既存の `RAW_GRAMMAR` ID（`1..141`, `1001..1160`, `2001..2411`, `3001..3348`）は維持すること。
- コードのコメント・ドキュメントは日本語、コミットメッセージは英語（`fix:` / `feat:` / `test:`）で書くこと。`git push` は利用者の許可が出るまで行わないこと。

## Review Focus

1. **`tokens` が `ansAlt` のいずれかと完全同順の語句整序**: `ans` と違っていても `ansAlt[0]` と同じ順番で `tokens` が出ている場合も未シャッフルとみなし、`validate_question()` で検出すること（Task 1）。
2. **`kin` / `toplevel` を `ex.rule.number` で誤ソートしないこと**: `kin` の `rule.number` はルール番号（1〜80）、`toplevel` の `rule.number` は講内ポイント番号であり問題通し番号ではない。`polaris2`（および将来の明示的な通し番号）以外は `ex.id` 順を保つこと（Task 4）。
3. **見直し・苦手リスト・ラベル一覧での改行保持**: 演習カードの `.grammar-question` だけでなく、苦手リスト（`.grammar-weak-q`）やラベル一覧（`.label-item-q`）でも `\n` を含む問題文が 1 行に潰れないこと（Task 3）。
4. **語句整序（`order`）出題中の `1〜6` キーと `choice` 選択肢キーの非干渉**: `order` 回答前の `1〜6` はバンクチップ選択 `pickUnusedOrdinal` が処理して早期 `return` し、6 択時の `.choice-btn` クリックと競合しないこと（Task 2）。
5. **起動時のフィルタードロワー件数同期**: `RAW_GRAMMAR` の件数が変わっても（今後のトップレベル追加・Sub-project 3・テスト時の差し替え）、起動時に `#grammar-book-segments` の各件数表示が実数と一致すること（Task 5）。

---

### Task 1: ポラリス2 Q240（ID `2183`）の `tokens` シャッフル漏れ修正と再発防止検査

**Files:**
- Modify: `tools/grammar_patches/authoring/batch24.py:13-16`
- Modify: `tools/grammar_patches/polaris2_batch24.json:64-90`（`batch24.py` で再生成）
- Modify: `tools/apply_grammar_patches.py:79-100`
- Modify: `data/grammar.js`（`apply_grammar_patches.py` で更新）
- Test: `tests/test_grammar_patches.py:45-50`

**Interfaces:**
- Consumes: `tools/apply_grammar_patches.py` の `norm_token(s: str) -> str`
- Produces: `validate_question(q: dict) -> list[str]` が、`type == 'order'` で `tokens`（正規化後）が `ans` または `ansAlt[i]`（正規化後）と同順ならエラー文を返す

- [ ] **Step 1: 失敗するテストを `tests/test_grammar_patches.py` に追加する**

`tests/test_grammar_patches.py` の `test_order_alt_answers_checked` の直後（49行目付近）に追加する:

```python
def test_order_rejects_unshuffled_tokens():
    q_same = base(type="order", tokens=["The", "moment", "without"], ans=["the", "moment", "without"])
    assert any("同じ並び順" in e for e in agp.validate_question(q_same))
    q_alt = base(
        type="order",
        tokens=["without", "the", "moment"],
        ans=["the", "moment", "without"],
        ansAlt=[["without", "the", "moment"]],
    )
    assert any("同じ並び順" in e for e in agp.validate_question(q_alt))
    q_ok = base(type="order", tokens=["moment", "without", "the"], ans=["the", "moment", "without"])
    assert agp.validate_question(q_ok) == []
```

- [ ] **Step 2: テストが失敗することを確認する**

Run: `pytest tests/test_grammar_patches.py::test_order_rejects_unshuffled_tokens -v`
Expected: FAIL（`AssertionError: assert False` — 現状は同順を許可しているため）

- [ ] **Step 3: `tools/apply_grammar_patches.py` の `validate_question()` に検査を追加し、`batch24.py` の Q240（ID `2183`）を修正して反映する**

1. `tools/apply_grammar_patches.py` lines 84-99 の `elif typ == "order":` 内のループに以下を追加する:

```python
        else:
            norm_tokens = [norm_token(t) for t in tokens]
            bank = sorted(norm_tokens)
            answers = [q.get("ans")] + list(q.get("ansAlt", []))
            for i, ans in enumerate(answers):
                label = "ans" if i == 0 else f"ansAlt[{i - 1}]"
                if not (isinstance(ans, list) and ans and all(isinstance(t, str) for t in ans)):
                    errs.append(f"{tag}: {label} が文字列の配列でない")
                    continue
                norm_ans = [norm_token(t) for t in ans]
                if norm_tokens == norm_ans:
                    errs.append(f"{tag}: tokens が {label} と同じ並び順（未シャッフル）です")
                used = sorted(norm_ans)
                # 不要語があってもよいので、正解の語がバンクに（個数込みで）含まれることだけ確かめる
                remaining = list(bank)
                for t in used:
                    if t in remaining:
                        remaining.remove(t)
                    else:
                        errs.append(f"{tag}: {label} の語 {t!r} が tokens に無い")
                        break
```

2. `tools/grammar_patches/authoring/batch24.py` line 14 の `tokens` を `['a glance', 'as', 'in her direction', 'moment', 'the', 'without']` に変更する（原本選択肢のアルファベット順であり、正解順とは異なる）:

```python
ORD(240, "the moment は接続詞", "", "Frank was so shy that he dashed from the room [ ① ] he saw her [ ② ] much as [ ③ ].（①②③に入る語句を、順に1列に並べる）",
  ['a glance','as','in her direction','moment','the','without'], ['the','moment','without','as','a glance','in her direction'],
```

3. パッチ再生成と厳格適用・全件検査を実行する:

```bash
python3 tools/grammar_patches/authoring/batch24.py
python3 tools/apply_grammar_patches.py --strict
```

- [ ] **Step 4: テストが通ることを確認する**

Run: `pytest tests/test_grammar_patches.py tests/test_grammar_js.py -v`
Expected: PASS（全件成功）

- [ ] **Step 5: コミットする**

```bash
git add tools/apply_grammar_patches.py tools/grammar_patches/authoring/batch24.py tools/grammar_patches/polaris2_batch24.json data/grammar.js tests/test_grammar_patches.py
git commit -m "fix: shuffle Polaris2 Q240 order tokens and reject unshuffled order patches"
```

---

### Task 2: 6 択問題（ID `2011`, `2296`, `2357`）へのキー操作・ラベル対応

**Files:**
- Modify: `src/grammar-question.js:16-19`
- Modify: `js/grammar-drill.js:81-83,410-415`
- Modify: `js/keyboard.js:1-4,81-93`
- Test: `tests/unit/grammar-question.test.js:15-22`
- Test: `tests/test_ui_consistency.py:26-31,55-74`
- Test: `tests/test_e2e_integration.py:130,173`
- Test: `tests/grammar-formats.test.js:250-265`

**Interfaces:**
- Produces:
  - `StudyCore.grammarChoiceLabel(idx: number) -> string`（`0..5` を `'A'..'F'` に変換）
  - `grammarChoiceLabel(idx: number) -> string`（`js/grammar-drill.js` 内、自己完結）
  - `js/keyboard.js` の `keydown` が `1〜6`・全角 `１〜６`・`Digit1〜6`・`Numpad1〜6`・`A〜F`・`a〜f` を選択肢インデックス `0..5` として扱う

- [ ] **Step 1: 失敗する単体・静的・ブラウザテストを書く**

1. `tests/unit/grammar-question.test.js` の `formatGrammarAnswer` テスト（20行目付近）に 6 択の検証を追記する:

```js
  assert.equal(Q.grammarChoiceLabel(5), 'F');
  assert.equal(Q.formatGrammarAnswer({ c: ['a', 'b', 'c', 'd', 'e', 'f'], a: 5 }), '(F) f');
```

2. `tests/test_ui_consistency.py` の lines 26-30・55-56・73 を 6 択対応に更新する:

```python
    # Check 6-choice support and keyboard shortcuts
    assert "'F'" in html or '"F"' in html
    assert "Digit[1-6]" in html
    assert "Numpad[1-6]" in html
    assert "a-fA-F" in html
```
および `results` 内に `choice5: grammarChoiceLabel(5),` を追加し、`assert data["choice5"] == "F"` を追加する。

3. `tests/test_e2e_integration.py` の lines 130, 173 を 6 択に更新する:

```javascript
    const labels = [0, 1, 2, 3, 4, 5].map(grammarChoiceLabel);
```
```python
    assert out["labels"] == ["A", "B", "C", "D", "E", "F"]
```

4. `tests/grammar-formats.test.js` の `errors` チェック直前（258行目付近）に、6 択問題（ラベル `F` の表示、`'f'` / `'6'` / 全角 `'６'` キー選択）の検証ブロックを追加する:

```js
    // 7. 6択問題（ID 2011 相当）でラベル F が表示され、'6' / 'f' / 全角 '６' キーで 6 番目を選択できる
    await page.evaluate(() => {
      const sixChoice = {
        id: 90006, b: 'polaris2', ch: 1, ch_title: '時制', th_title: '6択',
        q: '6択キーテスト: Choose the best option.',
        c: ['opt1', 'opt2', 'opt3', 'opt4', 'opt5', 'opt6'],
        a: 5,
        exp: '6番目が正解。', v: [],
      };
      RAW_GRAMMAR.push(sixChoice);
      GRAMMAR_BY_ID.set(sixChoice.id, sixChoice);
      startGrammarCustomDrill([90006, 90006], '6択テスト', 'near');
    });
    const labels6 = await page.locator('#choices-container .choice-btn .choice-label').allTextContents();
    assert.deepStrictEqual(labels6, ['A', 'B', 'C', 'D', 'E', 'F']);
    await page.keyboard.press('f');
    assert.strictEqual(await page.evaluate(() => state.grammarScore), 1, 'F キーで6番目を選択できる');
    await page.click('#next-btn');
    await page.keyboard.press('6');
    assert.strictEqual(await page.evaluate(() => state.grammarScore), 2, '6 キーで6番目を選択できる');
```

- [ ] **Step 2: テストが失敗することを確認する**

Run:
```bash
pytest tests/test_ui_consistency.py tests/test_e2e_integration.py -v
NODE_PATH=$(npm root -g) node tests/grammar-formats.test.js
```
Expected: FAIL（`test_ui_consistency.py` の `Digit[1-6]` 等が不一致、`grammar-formats.test.js` の 6 択ラベル `F` が欠落またはキーが反応しない）

- [ ] **Step 3: 6 択ラベルとキー操作の実装を追加する**

1. `src/grammar-question.js` lines 16-19:

```js
  function grammarChoiceLabel(idx) {
    const n = Number.isInteger(idx) && idx >= 0 ? idx : 0;
    return ['A', 'B', 'C', 'D', 'E', 'F'][n] || String.fromCharCode(65 + n);
  }
```

2. `js/grammar-drill.js` lines 81-83 と 410-414:

```js
function grammarChoiceLabel(idx) {
  return ['A', 'B', 'C', 'D', 'E', 'F'][idx] || String.fromCharCode(65 + idx);
}
```
```js
  } else {
    (ex.c || []).forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.innerHTML = `<span class="choice-key">${idx + 1}</span><span class="choice-label">${grammarChoiceLabel(idx)}</span><span class="choice-text">${escapeHtml(choice)}</span>`;
      if (!review) btn.onclick = () => handleGrammarAnswer(idx, btn);
      if (review && idx === review.sel && !review.ok) btn.classList.add('wrong');
      choicesDiv.appendChild(btn);
    });
  }
```

3. `js/keyboard.js` lines 2, 81-92:

```js
// 1〜6 (テンキー・全角・A〜F): 選択肢 / 0: わからない / Enter・スペース: 次へ
```
```js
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
```

- [ ] **Step 4: 関連テストがすべて通ることを確認する**

Run:
```bash
node --test tests/unit/grammar-question.test.js
pytest tests/test_ui_consistency.py tests/test_e2e_integration.py -v
NODE_PATH=$(npm root -g) node tests/grammar-formats.test.js
```
Expected: PASS

- [ ] **Step 5: コミットする**

```bash
git add src/grammar-question.js js/grammar-drill.js js/keyboard.js tests/unit/grammar-question.test.js tests/test_ui_consistency.py tests/test_e2e_integration.py tests/grammar-formats.test.js
git commit -m "feat: support 6-choice labels and keyboard shortcuts (6/F)"
```

---

### Task 3: 問題文（演習・苦手リスト・ラベル一覧）の改行 `\n` 表示

**Files:**
- Modify: `css/app.css:1565-1572,2417-2420`
- Modify: `js/grammar-drill.js:691`
- Test: `tests/grammar-formats.test.js:186-215`

**Interfaces:**
- Produces: `.grammar-question`（演習画面）、`.grammar-weak-q`（苦手リスト）、`.label-item-q`（ラベル一覧）がすべて `white-space: pre-line;` を持つ

- [ ] **Step 1: 失敗するブラウザテストを `tests/grammar-formats.test.js` に追加する**

`tests/grammar-formats.test.js` の以下 3 箇所（手順 2・手順 5 の `weakCheck`・`labelCheck`）に `whiteSpace` の確認を追加する:

1. 手順 2（120行目付近、`90002` の問題文は `\n` を含む）:
```js
    assert.strictEqual(
      await page.evaluate(() => getComputedStyle(document.querySelector('.grammar-question')).whiteSpace),
      'pre-line',
      '演習問題文で改行が維持される'
    );
```
2. `weakCheck`（188行目付近）:
```js
      return {
        text: box.textContent,
        anchors: box.querySelectorAll('a').length,
        underlined: box.querySelectorAll('.grammar-underlined').length,
        weakQWhiteSpace: getComputedStyle(box.querySelector('.grammar-weak-q')).whiteSpace,
      };
```
および:
```js
    assert.strictEqual(weakCheck.weakQWhiteSpace, 'pre-line', '苦手リストの問題文で改行が維持される');
```
3. `labelCheck`（204行目付近）:
```js
      return {
        text: box.textContent,
        anchors: box.querySelectorAll('a').length,
        underlined: box.querySelectorAll('.grammar-underlined').length,
        labelQWhiteSpace: getComputedStyle(box.querySelector('.label-item-q')).whiteSpace,
      };
```
および:
```js
    assert.strictEqual(labelCheck.labelQWhiteSpace, 'pre-line', 'ラベル一覧の問題文で改行が維持される');
```

- [ ] **Step 2: テストが失敗することを確認する**

Run: `NODE_PATH=$(npm root -g) node tests/grammar-formats.test.js`
Expected: FAIL（`AssertionError: 'normal' !== 'pre-line'` 等）

- [ ] **Step 3: CSS と苦手リスト HTML のクラスを更新する**

1. `css/app.css` lines 1565-1572 に `white-space: pre-line;` を追加:

```css
.grammar-question {
  font-size: 15.5px;
  line-height: 1.65;
  font-weight: 600;
  color: var(--text-card);
  margin-bottom: 10px;
  word-break: break-word;
  white-space: pre-line;
}
```

2. `css/app.css` line 2417 `.label-item-q` に `white-space: pre-line;` を追加し、直後に `.grammar-weak-q` を追加:

```css
.label-item-q {
  font-size: 13px;
  font-weight: 600;
  white-space: pre-line;
}
.grammar-weak-q {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
  white-space: pre-line;
}
```

3. `js/grammar-drill.js` line 691 のインラインスタイルを `.grammar-weak-q` に置き換える:

```js
        <div class="grammar-weak-q">${StudyCore.formatGrammarQuestionHtml(ex.q)}</div>
```

- [ ] **Step 4: テストが通ることを確認する**

Run: `NODE_PATH=$(npm root -g) node tests/grammar-formats.test.js`
Expected: PASS

- [ ] **Step 5: コミットする**

```bash
git add css/app.css js/grammar-drill.js tests/grammar-formats.test.js
git commit -m "fix: preserve line breaks in grammar questions, weak list, and label items"
```

---

### Task 4: 「教材順」ソート（`grammarOrder === 'book'`・苦手リスト・ラベル一覧）の解消

**Files:**
- Modify: `src/grammar-question.js:170-189`
- Modify: `js/util.js:41-45`
- Modify: `js/grammar-drill.js:210-214,675-676`
- Modify: `js/labels-ui.js:235-238`
- Test: `tests/unit/grammar-question.test.js`
- Test: `tests/pool-order.test.js:75-178`
- Test: `tests/weak-list-lookup.test.js:91-101`

**Interfaces:**
- Produces（`StudyCore` および `module.exports` に追加）:
  - `grammarBookItemNumber(ex: object) -> number`: `ex.b === 'polaris2'` かつ `Number.isInteger(ex.rule?.number)` なら `ex.rule.number`、それ以外は `Number(ex.id) || 0` を返す
  - `compareGrammarBookOrder(a: object, b: object, bookOrder?: string[]) -> number`: 本順（`bookOrder` 既定 `['kin', 'sekai', 'polaris2', 'toplevel']`）→ `ch` → `grammarBookItemNumber` → `id` の順に比較する
- Consumes（`js/util.js`）:
  - `arrangePool(array, order, rankOrCompare)`: `rankOrCompare.length >= 2` なら比較関数 `array.sort(rankOrCompare)`、それ以外は数値ランク `array.sort((a, b) => rankOrCompare(a) - rankOrCompare(b))`

- [ ] **Step 1: 失敗する単体・ブラウザテストを作成・更新する**

1. `tests/unit/grammar-question.test.js` 末尾に `compareGrammarBookOrder` の単体テストを追加する:

```js
test('compareGrammarBookOrder: 本順(kin→sekai→polaris2→toplevel) → ch → 本の問題番号(polaris2はrule.number、他はid)で並ぶ', () => {
  const sample = [
    { id: 3001, b: 'toplevel', ch: 1, rule: { number: 2 } },
    { id: 3002, b: 'toplevel', ch: 1, rule: { number: 1 } },
    { id: 2335, b: 'polaris2', ch: 1, rule: { number: 11 } },
    { id: 2011, b: 'polaris2', ch: 1, rule: { number: 12 } },
    { id: 2010, b: 'polaris2', ch: 1, rule: { number: 10 } },
    { id: 1, b: 'sekai', ch: 1 },
    { id: 1002, b: 'kin', ch: 1, rule: { number: 1 } },
    { id: 1001, b: 'kin', ch: 1, rule: { number: 5 } },
  ];
  const sorted = sample.slice().sort((a, b) => Q.compareGrammarBookOrder(a, b, ['kin', 'sekai', 'polaris2', 'toplevel']));
  assert.deepEqual(sorted.map(x => x.id), [
    1001, 1002,       // kin は rule.number ではなく id 順
    1,                // sekai
    2010, 2335, 2011, // polaris2 は 2335 (Q11) が 2010 (Q10) と 2011 (Q12) の間に入る
    3001, 3002,       // toplevel は現状 rule.number(ポイント番号) ではなく id 順
  ]);
});
```

2. `tests/pool-order.test.js` の教材順アサーション（lines 79-121, 168-177）を、新しい「本順 → `ch` → 本の問題番号」の仕様に更新する:

- line 80 付近にヘルパーを追加:
```js
const isExpectedBookOrder = page => page.evaluate(() => {
  const ids = state.grammarPool.map(g => g.id);
  const expected = state.grammarPool.slice()
    .sort((a, b) => StudyCore.compareGrammarBookOrder(a, b, GRAMMAR_BOOK_IDS))
    .map(g => g.id);
  return ids.length === expected.length && ids.every((id, i) => id === expected[i]);
});
```
- `grammar_book_order_sorts_by_id_and_persists` を更新し、先頭が `kin` の `[1001, 1002]` であること、`polaris2` で `2335`（Unit 1, Q11）が `2010` と `2011` の間にあり `ch` が単調増加すること、`isExpectedBookOrder(page)` が `true` であることを検証する。
- `grammar_book_order_respects_filters` に `polaris2` 絞り込みの順序検査も追加する（`2010` → `2335` → `2011`、`ch` が下がらない）。
- `switching_order_drops_saved_session`（line 176）を `assert.ok(await isExpectedBookOrder(page));` に更新する。

3. `tests/weak-list-lookup.test.js` lines 93-97 の期待値比較も `StudyCore.compareGrammarBookOrder(ga, gb, GRAMMAR_BOOK_IDS)` を呼ぶように更新する（テストの選択プールに `2185` と `2379` の両方が含まれており、正しく `2379` (Q205) が `2185` (Q242) より前に並ぶことを検証するため）。

- [ ] **Step 2: テストが失敗することを確認する**

Run:
```bash
node --test tests/unit/grammar-question.test.js
NODE_PATH=$(npm root -g) node tests/pool-order.test.js
NODE_PATH=$(npm root -g) node tests/weak-list-lookup.test.js
```
Expected: FAIL（`Q.compareGrammarBookOrder is not a function`・教材順が `id` 順のまま）

- [ ] **Step 3: 教材順の共通ロジックと 3 箇所の呼び出しを実装する**

1. `src/grammar-question.js` に `grammarBookItemNumber` と `compareGrammarBookOrder` を追加し、戻り値へ公開する:

```js
  // 本ごとの問題順番号（ポラリス2は rule.number が問題通し番号、金の文法・トップレベルは別体系のため id を使う）
  function grammarBookItemNumber(ex) {
    if (!ex || typeof ex !== 'object') return 0;
    const book = ex.b || 'sekai';
    if (book === 'polaris2' && ex.rule && Number.isInteger(ex.rule.number)) {
      return ex.rule.number;
    }
    return Number(ex.id) || 0;
  }

  function compareGrammarBookOrder(a, b, bookOrderList) {
    const books = Array.isArray(bookOrderList) ? bookOrderList : ['kin', 'sekai', 'polaris2', 'toplevel'];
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
```

2. `js/util.js` lines 42-45 `arrangePool`:

```js
// 出題する問題を並べる。教材順は rank（数値ランク関数、または2引数の比較関数）で並べ替え、それ以外はシャッフル
function arrangePool(array, order, rank) {
  if (order !== 'book') return shuffle(array);
  if (typeof rank === 'function' && rank.length >= 2) return array.sort(rank);
  return array.sort((a, b) => rank(a) - rank(b));
}
```

3. `js/grammar-drill.js` line 213（`applyGrammarFilters`）と lines 675-676（`renderGrammarWeakList`）:

```js
  // 教材順は 本順（GRAMMAR_BOOK_IDS）→ 章（ch）→ 本の問題番号（ポラリス2は rule.number、その他は id）
  state.grammarPool = arrangePool(
    filteredGrammar(),
    state.grammarOrder,
    (a, b) => StudyCore.compareGrammarBookOrder(a, b, GRAMMAR_BOOK_IDS)
  );
```
```js
  sortWeakItems(items, (a, b) => StudyCore.compareGrammarBookOrder(a.ex, b.ex, GRAMMAR_BOOK_IDS));
```

4. `js/labels-ui.js` lines 236-237（`renderLabelContents`）:

```js
    grammar.sort((a, b) => StudyCore.compareGrammarBookOrder(a.ex, b.ex, GRAMMAR_BOOK_IDS));
```

- [ ] **Step 4: 単体テストとブラウザテストが通ることを確認する**

Run:
```bash
node --test tests/unit/grammar-question.test.js
NODE_PATH=$(npm root -g) node tests/pool-order.test.js
NODE_PATH=$(npm root -g) node tests/weak-list-lookup.test.js
```
Expected: PASS

- [ ] **Step 5: コミットする**

```bash
git add src/grammar-question.js js/util.js js/grammar-drill.js js/labels-ui.js tests/unit/grammar-question.test.js tests/pool-order.test.js tests/weak-list-lookup.test.js
git commit -m "fix: sort grammar book order by book, chapter, and item number across drill, weak list, and labels"
```

---

### Task 5: フィルタードロワー `#grammar-book-segments` の問題数を `RAW_GRAMMAR` から動的反映

**Files:**
- Modify: `index.html:173-179`
- Modify: `js/grammar-drill.js:156-160`
- Test: `tests/pool-order.test.js`（または `tests/grammar-formats.test.js`）

**Interfaces:**
- Produces: `updateGrammarBookSegmentCounts()`（`js/grammar-drill.js` 内、`initGrammarFilters()` で起動時に呼び出し、`#grammar-book-segments .segment` の件数 `<span>` を `RAW_GRAMMAR` から設定する）

- [ ] **Step 1: 失敗するブラウザテストを `tests/pool-order.test.js` に追加する**

`tests/pool-order.test.js` の `grammar_book_order_respects_filters`（または独立テスト）に、起動時の `#grammar-book-segments` の件数表示が `RAW_GRAMMAR` の実件数（全問と各教材）と一致することを確認する検証を追加する:

```js
test('grammar_book_segment_counts_reflect_raw_grammar', () => withPage({}, async page => {
  await openGrammar(page);
  const check = await page.evaluate(() => {
    const counts = {};
    document.querySelectorAll('#grammar-book-segments .segment').forEach(el => {
      counts[el.dataset.gbook] = el.textContent.trim();
    });
    return {
      counts,
      total: RAW_GRAMMAR.length,
      polaris2: RAW_GRAMMAR.filter(g => bookOf(g) === 'polaris2').length,
      toplevel: RAW_GRAMMAR.filter(g => bookOf(g) === 'toplevel').length,
    };
  });
  assert.ok(check.counts.all.includes(`(${check.total})`), check.counts.all);
  assert.ok(check.counts.polaris2.includes(`(${check.polaris2})`), check.counts.polaris2);
  assert.ok(check.counts.toplevel.includes(`(${check.toplevel})`), check.counts.toplevel);
}));
```

- [ ] **Step 2: テストが失敗することを確認する**

Run: `NODE_PATH=$(npm root -g) node tests/pool-order.test.js`
Expected: FAIL（`(1060)` や `(411)` ではなく古い `(983)`・`(334)` が表示されているため）

- [ ] **Step 3: 動的カウント更新関数を `js/grammar-drill.js` に実装し、`index.html` の静的数値も現状に合わせる**

1. `js/grammar-drill.js` の `initGrammarFilters()` の直前（156行目付近）に `updateGrammarBookSegmentCounts()` を追加し、`initGrammarFilters()` の冒頭で呼び出す:

```js
// フィルタードロワーの本別ボタンの問題数を RAW_GRAMMAR から動的に反映する
function updateGrammarBookSegmentCounts() {
  const gbs = document.getElementById('grammar-book-segments');
  if (!gbs) return;
  gbs.querySelectorAll('.segment').forEach(btn => {
    const span = btn.querySelector('.gbook-count, span');
    if (!span) return;
    const bookId = btn.dataset.gbook;
    const count = bookId === 'all'
      ? RAW_GRAMMAR.length
      : RAW_GRAMMAR.filter(g => bookOf(g) === bookId).length;
    span.textContent = `(${count})`;
  });
}
```

2. `index.html` lines 174-178 の初期表示も現在の実数に揃えて `.gbook-count` クラスを付ける（JS 実行前の一瞬のちらつき防止）:

```html
        <div class="segment active" data-gbook="all">すべて <span class="gbook-count" style="font-size:10px;opacity:0.8;">(1060)</span></div>
        <div class="segment" data-gbook="kin">👑 金の文法 <span class="gbook-count" style="font-size:10px;opacity:0.8;">(160)</span></div>
        <div class="segment" data-gbook="sekai">📖 世界一 <span class="gbook-count" style="font-size:10px;opacity:0.8;">(141)</span></div>
        <div class="segment" data-gbook="polaris2">🧭 ポラリス2 <span class="gbook-count" style="font-size:10px;opacity:0.8;">(411)</span></div>
        <div class="segment" data-gbook="toplevel">🎓 トップレベル <span class="gbook-count" style="font-size:10px;opacity:0.8;">(348)</span></div>
```

- [ ] **Step 4: テストおよび全テストスイートが通ることを確認する**

Run:
```bash
NODE_PATH=$(npm root -g) node tests/pool-order.test.js
node tools/run_tests.mjs
```
Expected: PASS（全単体・Python・ブラウザテスト通過、`storage-writes.test.js` 通過。並列時に `graph-view` が不安定になっても単独再実行で PASS となる）

- [ ] **Step 5: コミットと残作業ドキュメント更新**

`docs/grammar-data-repair-remaining.md` から「残り 0」の完了分と「フィルタードロワーの問題数表示」を「済んだこと」へ移し、コミットする:

```bash
git add index.html js/grammar-drill.js tests/pool-order.test.js docs/grammar-data-repair-remaining.md
git commit -m "feat: compute grammar book filter counts dynamically from RAW_GRAMMAR"
```

---

## Self-Review 結果

1. **Spec coverage**:
   - 残り 0-1（ID `2183` tokens シャッフル漏れ & `apply_grammar_patches.py` 検査追加）→ Task 1
   - 残り 0-2（6 択問題へのキー操作 `6`/`F`・ラベル対応）→ Task 2
   - 残り 0-3（`.grammar-question`・苦手リスト・ラベル一覧の `\n` 改行表示）→ Task 3
   - 残り 0-4（教材順ソートの本順・章・問題番号対応と `pool-order.test.js` 等更新）→ Task 4
   - 残り 2 先頭（フィルタードロワー `#grammar-book-segments` の動的件数反映）→ Task 5
2. **Placeholder scan**: 省略表現・TODO/TBD・抽象指示なし。全コード片とコマンドを明記済み。
3. **Type consistency**: `StudyCore.compareGrammarBookOrder(a, b, GRAMMAR_BOOK_IDS)`、`StudyCore.grammarChoiceLabel`、`.gbook-count`、`.grammar-weak-q` の名称・シグネチャが全タスクで一致。
4. **Review Focus coverage**: 5 項目すべて対応タスクとテストに紐づけ済み。
