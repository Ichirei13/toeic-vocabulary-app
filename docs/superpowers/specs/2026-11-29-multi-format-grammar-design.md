# 多形式文法問題エンジン＆UI — 設計

## 背景と目的

現行の文法ドリル（`RAW_GRAMMAR` 983問 / `js/grammar-drill.js`）は、選択肢配列 `c` と正解インデックス `a` による単一選択形式（2〜5択）のみを前提としている。しかし、大学入試系教材を含む収録対象には4択以外の問題形式が多数含まれている：

- **既存教材での課題**：
  - 『英文法ポラリス2』（334問）：選択肢が `['①','②','③','④']` のみのダミー問題（50問）や、語句整序の正解語順を1語ずつずらしただけの偽4択問題（37問）が混在し、本来の形式で解けない状態になっている。
  - 『高3 トップレベル英語』（Vault 全664問）：非4択（語句整序・空所補充・書き換え等 143問、5択 36問など）を含む「入試問題演習」316問がアプリ側から除外されている。
- **新規追加予定教材での要件**：
  - 『英文法ポラリス3 発展レベル』（全292問）および『改訂版 大学入試 世界一わかりやすい英文法・語法の特別講座』（全82テーマ）にも、4〜5択以外に「語句整序（不要語あり含む）」「誤り箇所選択＋訂正（および○×判定）」「記述・空所補充・書き換え」が含まれる。

全体作業を以下の4つのサブプロジェクトに分割し、本設計書では **Sub-project 1（アプリ側の多形式文法問題エンジン＆UI）** の仕様を定める。

1. **Sub-project 1（本設計書）**：多形式文法問題エンジン＆UI（`toeic_practice`）
2. **Sub-project 2**：既存2冊のデータ修復・完全収録（『ポラリス2』崩れ問題の修復 ＋ 『トップレベル』未収録316問の追加）
3. **Sub-project 3**：新規2冊のデータ化・教材追加（『ポラリス3』＋『世界一 特別講座』）
4. **Sub-project 4**：Obsidian Vault 同期・1問分析（`question_analysis.json`）・文法グラフ v4 再生成

---

## ゴールと非ゴール

### ゴール
- 既存の単一選択（`choice`：2〜5択・誤り箇所選択・○×）に加え、**語句整序（`order`）** と **記述入力（`input`）** の計3形式を同じ文法ドリル上でシームレスに出題・採点・見直しできる。
- `order` では Duolingo 風の2段チップUI（タップ追加・解除、ドラッグによる並び替え、バンクからの直接割り込み挿入、不要語対応）を提供する。
- `order` と `input` では回答前に **「スキップ」** を選べ、解説を開かず即座に次の問題へ進める（スコア・正誤統計・苦手・出題済み記録を一切動かさない）。
- 誤り箇所選択などで「箇所は当たったが訂正形が浮かばなかった」ケースを拾えるよう、解説画面からワンタップで **「苦手に残す / 苦手に登録中」** を切り替えられる。
- 既存の983問データ（`type` 省略）および保存仕様（`RECORD_KEYS`・バックアップ版数・Google ドライブ同期・`storage-writes` テスト）と100%後方互換を保つ。

### 非ゴール（Sub-project 1 では作らないもの）
- `data/grammar.js` の既存問題データの書き換えや新規教材データの投入（Sub-project 2・3 で実施）。
- 誤り箇所選択での「箇所選択＋訂正語句タイピング」の2段階強制入力（スマホでのテンポを優先し、箇所選択のみで自動採点し訂正形は解説表示＋手動の苦手トグルで補う）。
- バックアップ形式版数（`BACKUP_FORMAT`）や Google ドライブ同期形式の変更（保存データは `ex.id` と正誤 boolean のみで完結するため変更不要）。

---

## アーキテクチャとモジュール構成

既存の `js/grammar-drill.js`（509行）の肥大化を防ぎ、単体テスト容易性と保守性を高めるため、以下の3層に責務を分離する（検討した3案のうち「案1」を採用）：

| ファイル | 役割 | 依存 |
| :--- | :--- | :--- |
| `src/grammar-question.js`（新規） | DOM・`localStorage` に触れない純粋ロジック。形式判定、バッジ名、正解文字列生成、問題文装飾、`order` の配列状態遷移と採点、`input` の正規化と採点。ブラウザでは `StudyCore.*`、Node では `module.exports` に公開 | なし |
| `js/grammar-order-ui.js`（新規） | Duolingo 風の語句整序ウィジェット（`window.GrammarOrderUI`）。解答スロット・空枠保持バンク・Pointer Events によるドラッグ並び替え＆割り込み挿入・回答後の正誤色分け表示のみを担当 | `StudyCore`（`src/grammar-question.js`） |
| `js/grammar-drill.js`（更新） | 演習全体の司会進行。問題形式に応じた描画分岐、`choice` / `input` のイベント配線、`skip` 処理、解説内の「苦手に残す」トグル、見直し表示、苦手リスト描画 | `StudyCore`, `GrammarOrderUI`, 既存 `js/*.js` |

併せて以下の既存ファイルを最小限更新する：
- `index.html` / `sw.js`：`src/grammar-question.js` と `js/grammar-order-ui.js` の読み込み・`ASSETS` 登録（`CACHE` 版数更新）、`.action-bar` への `#skip-btn` 追加。
- `js/vocab-filter.js`：`resetActionBar()` で `#skip-btn` を非表示にリセット。
- `js/labels-ui.js`：ラベル内問題一覧の正解表示を `StudyCore.formatGrammarAnswer(ex)` に統一。
- `js/keyboard.js`：`order` 回答前のキー操作（`1〜9` でバンク選択、`Backspace` で末尾返却、`Enter` で答え合わせ）を追加。
- `css/app.css` / `css/theme-ios.css`：整序スロット・チップ・ドラッグゴースト・挿入インジケータ・スキップボタン・苦手トグルのスタイル（ライト/ダーク両対応）。

---

## データスキーマと採点仕様（`src/grammar-question.js`）

全形式共通フィールド：`{ id, b, ch, ch_title, th_title, q, exp, v, rule?, badge? }`

### 1. `type: 'choice'`（省略時既定：2〜5択・誤り箇所選択・○×判定）
- **追加フィールド**：
  - `c: string[]`：選択肢テキスト配列（2〜5件）。誤り箇所選択でも単なる `'①'` ではなく該当下線部テキスト（または `'誤りなし'`）を入れる。
  - `a: number`：正解インデックス（`0` 始まり）。
  - `fix?: string`：誤り訂正問題における訂正後の正しい語句（任意）。
- **正解文字列 `formatGrammarAnswer(ex)`**：
  - `fix` なし：`"(B) can be contacted"`（従来どおり `(${grammarChoiceLabel(ex.a)}) ${ex.c[ex.a]}`）
  - `fix` あり：`"(B) How often → How many times"`
- **問題文フォーマット `formatGrammarQuestionHtml(q)`**：
  - HTML 特殊文字をエスケープした上で、`-------`（3文字以上のハイフン）を空所下線 `_______` に変換し、誤り箇所選択用の下線記法 `<u>...</u>` のみ安全な下線ハイライト `<span class="grammar-underlined">...</span>` として許可する。

### 2. `type: 'order'`（語句整序・不要語あり対応）
- **追加フィールド**：
  - `tokens: string[]`：語句バンクに並べるチップ一覧（不要語がある場合もそのまま含む）。
  - `ans: string[]`：正解の語順配列。
  - `ansAlt?: string[][]`：別解の語順配列リスト（任意）。
- **状態表現**：
  - 選択状態はバンク内の添字配列 `picked: number[]`（各要素は `0 <= idx < tokens.length`、重複なし）として保持する。これにより同じ単語（例: `'to'` が2個）がバンクにあっても個別のチップとして区別して出し入れできる。
  - 純粋操作関数：
    - `orderPick(picked, bankIdx, totalTokens)`：末尾に追加
    - `orderInsertAt(picked, bankIdx, insertPos, totalTokens)`：バンクの未使用チップを `insertPos`（`0..picked.length`）へ割り込み挿入
    - `orderMove(picked, fromPos, toPos)`：解答スロット内の `fromPos` のチップを `toPos` へ並び替え移動
    - `orderRemoveAt(picked, slotPos)`：解答スロットの `slotPos` のチップをバンクへ返却
- **採点ルール `checkOrderAnswer(ex, selectedTokens)`**：
  - 各トークンを `s => String(s).replace(/[’‘]/g, "'").trim().toLowerCase()` で正規化し、並べた配列が `ex.ans`（または `ex.ansAlt` のいずれか）と長さ・全要素とも一致すれば正解とする。
  - これにより同一単語チップの入れ替えや文頭の大文字・小文字の差で不正解にならない。
  - チップごとの正誤判定 `diffOrderTokens(ex, selectedTokens)`：最も近い正解配列（一致数最大、同数なら `ex.ans`）と位置ごとに比較し、`boolean[]` を返す（回答後のチップ色分け用）。
- **正解文字列 `formatGrammarAnswer(ex)`**：`ex.ans.join(' ')`

### 3. `type: 'input'`（記述・空所補充・書き換え）
- **追加フィールド**：
  - `ans: string | string[]`：正解文字列、または別解を含む文字列配列。
  - `prompt?: string`：入力欄のプレースホルダ（省略時は `'英語で入力'`）。
- **採点ルール `checkInputAnswer(ex, rawInput)`**：
  - 正規化関数 `normalizeGrammarInput(s)`：NFKC 正規化 → アポストロフィ統一（`[’‘]`→`'`）→ 末尾の句点類（`[.?!]+$`）除去 → 連続空白を単一半角スペースに圧縮＆前後 trim → `toLowerCase()`。
  - 正規化後の入力が空文字列の場合は未入力とみなし採点しない（呼び出し側で送信無視）。
  - `ex.ans`（配列化）のいずれかを同じ関数で正規化した文字列と完全一致すれば正解。
- **正解文字列 `formatGrammarAnswer(ex)`**：`Array.isArray(ex.ans) ? ex.ans[0] : ex.ans`（別解が2つ以上ある場合は解説欄では `' / '` 区切りも補助表示可能、基本表示は代表解）。

### 4. カード左上のバッジ文言 `questionBadge(ex)`
- `ex.badge` が明示されていればその文字列を返す。
- 省略時は、`type === 'order'` なら `'語句整序'`、`type === 'input'` なら `'記述'`、`type === 'choice'` で `ex.fix` があれば `'正誤'`、それ以外の `'choice'` は既存互換の `'Part 5'` を返す（演習ヘッダーの `#practice-eyebrow` は既存どおり `'Part 5'` のまま変えない）。

---

## UI・インタラクション・状態遷移

### 1. Duolingo 風 語句整序ウィジェット（`js/grammar-order-ui.js`）
`GrammarOrderUI.mount(container, opts)` で `#choices-container` 内に描画する。

- **DOM 構造**：
  - `.order-answer-zone`（上段・解答スロット）：最小高さ付きの折り返しフレックスコンテナ。0語のときはプレースホルダ「語句をタップまたはドラッグして並べる」を表示。
  - `.order-bank-zone`（下段・語句バンク）：`tokens` と同じ個数の `.order-bank-slot` を並べる。選択済みのスロットは `.is-used` クラスでチップを不可視化しつつ枠の幅・高さを維持し、周囲のチップが動かないようにする。未使用チップには先頭から `1`〜`9` のキー番号バッジを振る。
  - `.order-controls`：「リセット」ボタン（`picked.length === 0` のとき disabled）と「答え合わせ」ボタン（`picked.length === 0` のとき disabled）。
- **タップ操作**：
  - 下段の未使用チップをタップ → `orderPick` で上段末尾へ追加。
  - 上段のチップをタップ → `orderRemoveAt` で下段の元のスロットへ返却。
- **ドラッグ操作（Pointer Events）**：
  - 上段チップまたは下段の未使用チップで `pointerdown` を受け、移動距離が `6px` を超えたらドラッグ開始（`6px` 未満の `pointerup` は通常のタップとして扱う）。
  - ドラッグ中は指・カーソル位置に追従するフローティングゴースト（`.order-drag-ghost`）を表示し、元のチップは半透明プレースホルダにする。
  - `pointermove` ごとに `.order-answer-zone` 内の各チップの矩形（行ごとの Y 範囲と中心 X 座標）から挿入インデックス `insertPos`（`0..N`）を求め、該当位置にドロップインジケータ（`.order-drop-caret`）を表示する。
  - `pointerup` 時：
    - ポインターが `.order-answer-zone`（およびその上下近傍マージン）内にある場合：下段からのドラッグなら `orderInsertAt` で割り込み挿入、上段からのドラッグなら `orderMove` で並び替え移動。
    - 上段からのドラッグで `.order-bank-zone` 側へドロップした場合：`orderRemoveAt` で下段へ返却。
    - それ以外の領域や `pointercancel` 時：元の状態に戻す。
  - イベントリスナーは `mount` 単位で管理し、再描画や `destroy()` 時に確実に解除する（ドラッグ直後の誤クリック防止も内包する）。
- **回答後・見直し表示（`readOnly: true`）**：
  - スキップで回答なしのときは自分のチップ欄を空（「スキップ」または「未回答」）とし、「わからない」のときも同様にする。
  - 回答があるときは `diffOrderTokens` の結果に従い、上段の各チップに `.is-ok`（緑）または `.is-ng`（赤）を付与し、バンクと操作ボタンは非表示（または disabled）にする。

### 2. 記述入力 UI（`js/grammar-drill.js`）
- `#choices-container` に `<div class="type-input-container grammar-input-container">` を描画し、`<input type="text" id="grammar-type-input" class="type-input">` と `<button id="grammar-type-check" class="type-check-btn">答え合わせ</button>` を置く（`autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"`）。
- `keydown` で `e.key === 'Enter'` かつ `!e.isComposing && e.keyCode !== 229` のとき、`e.preventDefault(); e.stopPropagation();` して答え合わせを実行する（同じ Enter で `keyboard.js` の「次へ」が発火しないようにする）。
- 回答後は入力欄を `readOnly = true` にし、不正解時は解説内の `#grammar-your-ans` に `あなたの回答: <入力値>` を表示する。

### 3. 「スキップ」と「わからない」の動作
- **アクションバーの表示**：
  - `resetActionBar()` で `#skip-btn`・`#dont-know-btn`・`#next-btn` をすべて非表示に初期化する。
  - 回答前の文法問題では、`#dont-know-btn` は全形式で表示し、`#skip-btn` は `type === 'order' || type === 'input'` のときだけ表示する。
- **`handleGrammarSkip()`（スキップ押下時）**：
  - `if (state.grammarAnswered) return;`
  - バナー表示・効果音再生・解説展開はいずれも行わない。
  - **学習記録の不変保証**：`state.grammarScore`、`state.grammarAnsweredCount`、`state.grammarStats`、`state.grammarWeakData`、`state.grammarSeen`、および日別学習数のいずれも一切変更・保存しない。
  - `state.grammarLog[state.currentGrammarIndex] = { ok: false, skipped: true }` をメモリ上に記録し、`state.currentGrammarIndex++` → `renderCurrentGrammar()`（末尾の `updateFooter()` 経由でセッションの現在位置のみ更新）で即座に次の問題へ進む。
- **見直し（`reviewBack`）時の表示**：
  - `review.skipped === true` の問題に「← 前へ」で戻った場合は、カード先頭に `addReviewBadge('スキップ', 'ng')` を付け、正解と解説ボックスを開いた状態で閲覧できるようにする（見直しなので記録は一切変えない）。

### 4. 解説内の「苦手に残す / 苦手に登録中」トグルボタン
- `#grammar-exp-box` 内の正解行の隣（または直下）に `<button type="button" class="grammar-weak-toggle" id="grammar-weak-toggle">` を配置する。
- 表示と動作：
  - 現在 `state.grammarWeakData[ex.id]` が存在しない場合：文言 `📌 苦手に残す`（非アクティブ見た目）。クリックすると `{ streak: 0, added: now, due: now, u: now }` を `state.grammarWeakData[ex.id]` に登録し、`delete state.weakDeleted['g:' + ex.id]`（もしあれば）＆ `saveJSON(WEAK_DELETED_KEY, state.weakDeleted)`、`saveGrammarWeakData()` を呼んで表示を `📌 苦手に登録中 ✓` に更新する。
  - 現在 `state.grammarWeakData[ex.id]` が存在する場合：文言 `📌 苦手に登録中 ✓`（アクティブ見た目）。クリックすると `delete state.grammarWeakData[ex.id]`、`markWeakDeleted('g:' + ex.id)`、`saveGrammarWeakData()` を呼んで解除する。
- 正誤統計（`state.grammarStats`）やスコア（`state.grammarScore`）は事実の記録として変更しない。

### 5. 見直しログ `state.grammarLog[idx]` の形
形式ごとに自分の回答を再現できるよう以下を保持する（メモリのみ、`localStorage` 保存対象外）：
- `choice`：`{ ok: boolean, sel: number | null }`（`sel === null` は「わからない」）
- `order`：`{ ok: boolean, picked: number[] | null, skipped?: boolean }`
- `input`：`{ ok: boolean, typed: string | null, skipped?: boolean }`

---

## エラーハンドリングとエッジケース

- **不正・欠損データの防御**：`order` で `tokens` や `ans` が空配列の場合や、`input` で `ans` が空の場合でも例外で画面が真っ白にならないよう、`src/grammar-question.js` 側で型を正規化して安全にフォールバックする。
- **ドラッグ中の画面外離脱・タブ切替**：`setPointerCapture` と `pointercancel` ハンドラでゴースト要素の残留を防ぐ。
- **狭いスマホ画面での折り返し**：解答スロット・バンクとも複数行折り返しに対応し、ドラッグ時の挿入位置判定は「まずポインター Y 座標が属する行（チップ群）を選び、その行内で X 座標を比較する」2次元判定にする（複数行に折り返した整序問題でも狙った行の隙間に正確に入る）。
- **別タブ同期・シート開閉との共存**：シート（フィルター・苦手リスト・ラベル）が開いている間は `keyboard.js` の既存ガードにより背後の整序・記述ショートカットを発火させない。

---

## テスト計画

1. **単体テスト（`tests/unit/grammar-question.test.js`）**
   - `questionType` / `questionBadge` / `formatGrammarAnswer` / `formatGrammarQuestionHtml`（XSS エスケープと `<u>`・`-------` 変換の両立）
   - `order` 配列操作（追加・先頭/中間/末尾への割り込み挿入・前後への並び替え移動・返却・範囲外ガード）
   - `checkOrderAnswer` / `diffOrderTokens`（通常一致、不要語あり、同一単語2個、文頭大文字・小文字差、`ansAlt` 別解）
   - `checkInputAnswer`（大文字小文字、連続空白、アポストロフィ揺れ、末尾ピリオド有無、複数別解、空文字拒否）
2. **ブラウザ結合テスト（`tests/grammar-formats.test.js` / Playwright）**
   - `choice`（`fix` 付き誤り箇所選択）：選択肢タップ → 正解に訂正語句 `→ ...` が表示されること → 正解後に「苦手に残す」ボタンで苦手追加・再クリックで解除（`toeic_weak_deleted` 記録含む）できること。
   - `order`：タップ追加・タップ返却・上段チップのドラッグ並び替え・下段チップを上段のチップ間へ直接ドラッグして割り込み挿入・不要語を余らせて正解判定になること・数字キー操作。
   - `input`：タイピング＋Enter で正解/不正解判定になること、空欄 Enter で誤送信しないこと。
   - `skip`：`order` と `input` で「スキップ」が表示され（`choice` では非表示）、押すと即座に次の問題へ進み、`grammarScore`・`grammarAnsweredCount`・`toeic_grammar_stats`・`toeic_weak_grammar`・`toeic_seen_grammar` が一切変化しないこと、「← 前へ」で戻るとスキップした問題を見直せること。
   - 苦手リスト・ラベル一覧で `order` / `input` / `fix` 付き `choice` の正解表示が崩れないこと。
3. **既存回帰テスト全件**
   - `node tools/run_tests.mjs`（`test_file_lists.py`、`storage-writes.test.js`、`shell.test.js` 等すべて通過）。
