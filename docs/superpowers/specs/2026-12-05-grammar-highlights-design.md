# 文法解説の蛍光ペン機能 — 設計

作成: 2026-12-05 ／ 状態: **設計案（レビュー待ち）**

## 1. 目的・背景と合意した要件

文法ドリルの解説（`.grammar-exp-text`）の大事な箇所に蛍光ペンで線を引き、後から「蛍光ペンが引かれている問題」だけを検索・見直し・解き直しできるようにする。

| 項目 | 合意した仕様 |
|---|---|
| 対象 | まずは文法ドリルの解説テキスト（`.grammar-exp-text`）のみ |
| 色の数 | **複数色 3 色**（黄・ピンク・青）。最後に使った色を記憶する |
| 引き方 | 解説上の **「🖍 蛍光ペン」ボタン ON 中**にテキストを選択して引く（PC マウスはドラッグ終了で即確定、タッチ時は選択後の「✓ 引く」タップで確定） |
| キーボード | **`H` キー単体**でペン ON/OFF（入力欄やシート開閉中は無効。`Cmd + H` は macOS 標準の「隠す」と競合するため使わない） |
| ラベル連携 | 「🖍 蛍光ペン（すべて）」と色別（黄・ピンク・青）の専用ラベルを並べる。色別は **1 問以上引かれている色（または選択中）** のみ表示 |
| 保存と同期 | `localStorage` ＋ 手動バックアップ（JSON）＋ Google ドライブ同期 ＋ 別タブ即反映 |

## 2. 非ゴール・失敗とみなすこと（アンチゴール）

### 非ゴール
- 単語ドリルの例文・豆知識（`.tip-box`）、文法の問題文・選択肢・ルールカードへのマーキング（将来の拡張余地は残すが今回は文法解説のみ）。
- ラベル一覧シート内の折りたたみ解説からの新規マーキング操作（一覧シートではマーカー付き表示と、問題単位の削除のみ）。
- Obsidian 連携（`exportObsidianGrammarSync`）への蛍光ペン書き出し。

### アンチゴール（失敗とみなすこと）
- 元の問題データ（`data/grammar.js`）や Vault 対応表に手を加えてしまうこと。
- スマホで消した蛍光ペンが、Google ドライブ同期によって PC の古い記録から復活すること。
- iPhone（iOS Safari / PWA）で長押しした直後の「1 語選択」の時点で勝手に線が引かれてしまい、青い選択ハンドルで範囲調整できなくなること。
- `Cmd + H` を横取りしようとしてブラウザや OS のショートカットと衝突すること。
- 蛍光ペンを使っていない通常学習のあいだに、不要な `localStorage` 書き込みが増えて既存の保存テスト（`tests/storage-writes.test.js`）の冗長書き込みチェックに引っかかること。

## 3. データ設計と位置補正（`src/grammar-highlights.js`）

DOM にも `localStorage` にも触れない純粋ロジックを `src/grammar-highlights.js`（`StudyCore.*` / Node `require` 両対応）に置く。

### 保存キーとデータ形
- 保存キー: `toeic_grammar_highlights_v1`（定数 `GRAMMAR_HIGHLIGHTS_KEY`）
- データ構造:
```js
{
  items: {
    "h_a1b2c3d4e5": {
      qid: 1023,          // 文法問題 ID（1〜999999999）
      s: 12,              // ex.exp 上の開始インデックス（UTF-16 コード単位、0 <= s < e）
      e: 28,              // ex.exp 上の終了インデックス
      c: "y",             // 色: "y"（黄）| "p"（ピンク）| "b"（青）
      t: "抜粋テキスト",   // 引いた文字列（1〜1000 文字）
      pre: "直前の文字",   // 開始位置直前の最大 12 文字
      post: "直後の文字",  // 終了位置直後の最大 12 文字
      u: 1733371200000,   // 最終更新時刻（ミリ秒）
      deleted: true       // 削除時のみ付与
    }
  }
}
```
- `id`: `h_` + ランダム英数字 10 桁（`crypto.getRandomValues`、ラベル ID と同様に 2 台同時に作っても衝突しない長さ）。サニタイズ時は `/^h_[a-z0-9]{6,16}$/` を許容する。
- `t`・`pre`・`post`: `RAW_GRAMMAR` の解説文は最大 979 文字のため、通常の選択範囲（数十文字）をそのまま保持しても容量はごく小さい（1 箇所約 100〜150 バイト）。`t` が 1〜1000 文字でない項目や、`pre` / `post` が 12 文字を超える項目はサニタイズ時に不正値として除外する（`pre` / `post` は保存時に最大 12 文字に切り出す）。

### 解説文修正時の位置補正（`resolveHighlightRange`）
`data/grammar.js` の誤字修正などで後から `ex.exp` がわずかに変わっても正しい位置に追従させるため、描画時は次の順で区間 `[s, e]` を解決する。
1. `expText.slice(s, e) === t` ならそのまま `[s, e]` を使う。
2. 一致しない場合、`pre + t + post` で `expText` 内を検索し、見つかれば `t` 部分を採る（複数箇所ヒットした場合は `s` に最も近い位置）。
3. それでも無ければ `t` 単体で `expText` 内を検索し、`s` に最も近い位置を採る。
4. どこにも無ければ（文自体が削除・大幅改稿された場合）そのマーカーは描画対象から外す（データ自体は消さずに残す）。

### 重なりの扱い（追加時と描画時）
- **追加・上書き時（`addHighlight`）**: 同じ `qid` の生存（`!deleted`）マーカーと区間が交差する場合（および同色で区間が隣接・接する場合）、既存の交差／隣接マーカーは `deleted: true, u: now` にして残る断片または同色結合した区間を新しい ID で作り直す。これにより同一端末内では常に「重なりのない整列済み区間」が保たれる。
- **描画時（`buildHighlightSegments`）**: 2 台同時に同じ問題の重なる位置に線を引いて同期した直後は、重なりを持つ 2 つの生存マーカーが併存し得る。描画時は全生存マーカーの位置を解決したあと、境界点ごとに区間を分割し、重複部分には `u` が新しい方（同じ `u` なら ID が辞書順で後ろの方）の色を採用する。結果として DOM 上の `<mark>` は常に入れ子なし・左から昇順の非重複列になる。

### サニタイズ・統合・時計ずれ対策
- `sanitizeHighlightStore(raw)`: 形が不正な項目だけを取り除き、有効な項目を残す。
- `mergeHighlightStores(a, b)`: ID ごとに `u` が新しい方を採用し、同じ `u` なら `deleted: true` を優先する（`src/labels.js` の `mergeMap` と同じ規則）。
- `clampHighlightStoreTimes(store, now)` / `latestHighlightTime(store)`: 他端末の進んだ時計で上書きされ続けないよう、読み込み時に未来の `u` を `now` に丸め、`latestRecordTime` に組み込む。

## 4. 既存システムとの連携・バックアップ・Google ドライブ同期

- **保存の窓口**: `js/grammar-highlights.js` に `state.grammarHighlights` を持ち、`saveJSON(GRAMMAR_HIGHLIGHTS_KEY, state.grammarHighlights)` で読み書きする。**最初にマーカーを引く（または復元／同期で書き込まれる）までキーは作らない**。
- **前回色設定**: `state.highlightColor`（`'y' | 'p' | 'b'`、初期 `'y'`）を `js/word-stats.js` / `js/settings.js` に持たせる。`settingsSnapshot()` では `'y'` 以外のときだけ `highlightColor` を書き出し、`restoreSettings()` で `'y' | 'p' | 'b'` のみ受け入れる（未変更時は既存の `toeic_settings` と同一内容を維持）。
- **学習記録登録（`js/backup-core.js`）**:
  - `RECORD_KEYS` に `grammarHighlights: GRAMMAR_HIGHLIGHTS_KEY` を追加する。これにより `LOCAL_BACKUP_KEYS`（手動バックアップ・取り消し）、`CROSS_TAB_KEYS`（別タブ即反映）、Google ドライブ同期の対象に自動的に入る。
  - `BACKUP_FORMAT` を **`7 → 8`** に上げ、`BACKUP_MIGRATIONS[7]`（旧版のまま項目を足さずに `format: 8` へ進める）を追加する。
  - **`BACKUP_FORMAT_DRIVE` は `5` のまま据え置き**、`buildBackup({ forDrive: true })` に `grammarHighlights` を同梱する。相手側のファイルに `grammarHighlights` が無ければ（未更新端末が同期した直後など）、`mergeBackupRecords` でこの端末の `localRec.grammarHighlights` をそのまま維持する。
- **バックアップ読み込み・復元・取り消し（`js/backup-io.js`, `js/backup-ui.js`）**:
  - `parseBackup` に `d.grammarHighlights` の型検証（`isPlainObject`）・サニタイズ・`clampHighlightStoreTimes`・`invalid` 加算・`latestRecordTime` 連携を追加する。
  - `loadUndo` / `runUndo`: `LABELS_KEY` と同じく、版 7 以前の取り消し記録に `GRAMMAR_HIGHLIGHTS_KEY` が `undefined` でも有効とみなし、取り消し時はそのキーに触れない（復元後に引いた線を消さない）。
  - `reloadRecordsFromStorage`: `state.grammarHighlights = loadGrammarHighlights()` を読み直し、表示中の文法解説やラベル一覧・ホーム／復習の件数を再描画する。
  - バックアップ確認・取り消し画面（`backup-ui.js`）の比較表にも `文法の蛍光ペン` の件数（有効マーカー数 `N箇所`）を表示する（版 7 以前で記録が無い場合は `0箇所` 表示）。
- **`home.js` のフォールバック（`STUDY_CORE_FALLBACK`）**:
  - `sanitizeHighlightStore` / `mergeHighlightStores` は空で上書きしないよう例外を投げる関数を補い、描画・集計系は安全な空結果を返すフォールバックを定義する。

## 5. 「蛍光ペン」専用ラベルとの統合

### 組み込み仮想ラベル ID
`toeic_labels_v1` の通常ラベル（`default`, `l_*`）には混ぜず、`hl:` プレフィックスの予約 ID として扱う。

| ラベル ID | 表示名 | 対象になる文法問題 |
|---|---|---|
| `hl:all` | `🖍 蛍光ペン（すべて）` | `GRAMMAR_BY_ID` に存在し、生存マーカーが 1 箇所以上ある問題 |
| `hl:y` | `🟡 蛍光ペン（黄）` | 生存マーカーのうち色 `'y'` が 1 箇所以上ある問題 |
| `hl:p` | `🩷 蛍光ペン（ピンク）` | 生存マーカーのうち色 `'p'` が 1 箇所以上ある問題 |
| `hl:b` | `🔵 蛍光ペン（青）` | 生存マーカーのうち色 `'b'` が 1 箇所以上ある問題 |

- **表示条件**: `hl:all` は常に表示。色別（`hl:y` / `hl:p` / `hl:b`）は **該当問題が 1 問以上ある色のみ** 表示する。ただし絞り込みシートでは、その色が 0 問でも **いま `state.grammarLabel` に選択中であれば解除できるよう表示を残す**。
- **設定画面と `🏷` ボタン**: 手動で付け外し・改名・削除するものではないため、設定画面の「ラベル」セクションと演習中の `🏷` ボタン／ピッカーには表示しない。

### 各画面での振る舞い
- **絞り込みシート（`js/labels-ui.js` `renderLabelFilterChip`）**: `state.app === 'grammar'` のとき、通常ラベルチップの後ろに蛍光ペンラベルチップを並べる（`vocab` のときは出さない）。
- **ラベル一覧シート（`js/labels-ui.js`）**:
  - 一覧（`renderLabelList`）: 通常ラベル行の後ろに、区切りを挟んで蛍光ペンラベル行（名前・`文法 N問`）を並べる。
  - 中身（`renderLabelContents`）: `isHighlightLabelId(labelId)` のときは文法問題のみ（タブ切り替えなし）とし、「このラベルで解く（文法 N）」で `startLabelDrill('grammar', labelId)` を呼べる。各問題の解説折りたたみ（`<details class="label-item-exp">`）の中もマーカー付き HTML で描画し、右上の削除ボタンでその問題の該当蛍光ペン（`hl:all` なら全色、色別ならその色）をまとめて消せる。中身を全部消して 0 問になった場合は「このラベルの文法の問題はありません。」を出して一覧へ戻れる。
- **ホーム・復習画面（`labelSummaryHtml(kind)`）**: `kind === 'grammar'` のときだけ通常ラベルの下に並べる（`kind === 'vocab'` には出さない）。既存の「すべて 0 件ならヒントを出す」判定は蛍光ペンラベルの件数も含めて行う。
- **出題絞り込みと設定保存（`js/grammar-drill.js`, `js/settings.js`, `js/labels.js`）**:
  - `restoreSettings` は `state.grammarLabel` について `activeLabels` ID **または** `StudyCore.isHighlightLabelId(v)` を有効値とみなす（`vocabLabel` / `lastLabelId` には許可しない）。
  - `dropStaleLabelSettings` は `isHighlightLabelId(state.grammarLabel)` を削除済み扱いせず維持する。
  - `filteredGrammar()` は `isHighlightLabelId(state.grammarLabel)` のとき `StudyCore.highlightItemKeys(state.grammarHighlights, state.grammarLabel, GRAMMAR_BY_ID)` で対象問題のキー集合を取得する。

## 6. 解説欄での操作と描画 UI（`js/grammar-highlights.js` / `css/`）

### ツールバーとペン状態
- `js/grammar-drill.js` の `#grammar-exp-box` 内、`.grammar-exp-text` の直前にツールバー（`.grammar-hl-toolbar`）を置く。
  - **`🖍 蛍光ペン` トグルボタン**（`#grammar-hl-toggle`、`aria-pressed`、PC 向け `title` に `(H)` 表記）。このボタンだけがペンの ON/OFF を切り替える。
  - **色ドット 3 つ**（黄・ピンク・青、`data-hl-color="y|p|b"`、`aria-label`・選択中マーク）。色ドットを押すと `state.highlightColor` をその色に変更＆保存し、ペンが OFF なら ON にし、すでに ON なら ON のまま色だけ切り替える。
  - ペン ON 中の短いヒント表示（`PC`: 「なぞって引く」／`タッチ`: 「選択して『✓ 引く』」）。
- **ペン ON 状態の維持範囲**: 誤って次の問題で文字選択した瞬間に線が引かれるのを防ぐため、`renderCurrentGrammar()`（問題切り替え・見直し移動）ごとにペンは OFF にリセットする（色選択 `state.highlightColor` だけは保持）。

### 選択範囲から線を引く（PC・タッチ両対応）
- **DOM テキストオフセット変換**: `.grammar-exp-text` 内に `<mark>` が混在していても、`TreeWalker` 等で配下のテキストノードを走査して元の `ex.exp` 上の文字インデックス `(s, e)` を計算・復元する。もし選択の一端が `.grammar-exp-text` の外側に出ていても、`.grammar-exp-text` に交差する範囲（先頭／末尾にクランプ）で取得する。
- **PC（マウス）**: `.grammar-exp-text` 内の `pointerdown`（`e.pointerType === 'mouse'`）を記録し、ペン ON 中に `pointerup` した時点で非空の有効範囲（`s < e`）があれば即 `addGrammarHighlight(...)` を実行して再描画し、選択を解除する。
- **タッチ（iOS Safari / PWA）および非マウス選択**:
  - `selectionchange` を監視し、ペン ON 中に `.grammar-exp-text` 内に非空の選択範囲があるときは、選択範囲の下側（iOS OS メニューと重ならない位置、ビューポート端クランプ付き）にフローティング確定ボタン **`[✓ 引く]`**（`#grammar-hl-apply`）を出す。
  - ボタンを押した瞬間に `window.getSelection()` が消えて失敗するのを防ぐため、表示／選択更新時点で計算した確定候補 `{ qid, s, e }` を保持し、ボタン側は `pointerdown` の既定動作を抑止した上でクリック時に保存＆再描画する。

### 既存マーカーの編集・削除ポップオーバー
- `.grammar-exp-text` 内の `mark[data-hl-id]` をクリック／タップしたとき（かつテキストが選択中でない＝幅 0 のとき）、その `<mark>` の近くに小さなポップオーバー `#grammar-hl-popover`（**色ドット 3 つ ＋ `🗑 消す`**）を表示する。色ドットはそのマーカーの色だけを変更し、次回引くペンの色（`state.highlightColor`）は変えない。
- 画面外タップ／`Esc` キー／別問題への移動／ペン操作開始で閉じる。

### キーボード操作（`js/keyboard.js`）
- 既存の条件（修飾キーなし、モーダル・ドロワー・ボトムシート閉、入力欄外、`currentAppPage === 'practice'`）を満たし、`state.app === 'grammar'` かつ `#grammar-exp-box` が表示されている（`state.grammarAnswered || state.reviewIndex !== null` で 0 件・完了画面でない）とき：
  - **`H` / `h` / `Ｈ` / `ｈ`**: 蛍光ペン ON/OFF を切り替え、ポップオーバーが開いていれば閉じる。
  - **`Escape`**: ポップオーバーが開いていれば閉じ、そうでなくペン ON 中ならペン OFF にする（シートやモーダル開閉時は従来どおりそちらが優先）。

### テーマ配色（`css/app.css`, `css/theme-ios.css`）
- `ink`・`duolingo`・`ios`（ライト／ダーク）それぞれで文字の可読性を落とさない半透明の CSS 変数（`--hl-y`, `--hl-p`, `--hl-b`）を定義し、`mark.grammar-hl` に適用する（角丸・わずかなパディングで自然な蛍光ペン風に）。

## 7. 配線・公開ファイル・テスト計画

- **新規ファイル**:
  - `src/grammar-highlights.js`（純粋ロジック）
  - `js/grammar-highlights.js`（保存・同期連携・描画・選択／ポップオーバー UI）
  - `tests/unit/grammar-highlights.test.js`（純粋ロジックの単体テスト）
  - `tests/grammar-highlights.test.js`（Playwright ブラウザテスト：描画、PC ドラッグ引き・色変更・削除、タッチ想定の選択ボタン確定、`H` キー、`hl:*` ラベル検索・絞り込み・出題、別タブ同期、バックアップ版 8・復元・取り消し・Drive 同期）
- **変更予定の既存ファイル**:
  - `index.html`: `src/grammar-highlights.js`（`src/labels.js` 付近）と `js/grammar-highlights.js`（`js/labels.js` の後、`js/grammar-drill.js` より前）を読み込み順に追加。`js/grammar-highlights.js` は最上位で `state.grammarHighlights = loadGrammarHighlights()` を読み込み、UI イベントのバインドは `document` 委譲または `boot.js` から初期化する。
  - `sw.js`: 上記 2 ファイルを `ASSETS` に追加し、`CACHE` の版を上げる。
  - `js/word-stats.js`, `js/settings.js`, `js/labels.js`, `js/grammar-drill.js`, `js/labels-ui.js`, `js/backup-core.js`, `js/backup-io.js`, `js/backup-ui.js`, `js/keyboard.js`, `home.js`, `css/app.css`, `css/theme-ios.css`。
  - 版数や golden を確認する既存テストの更新: `tests/test_port_wiring.py`, `tests/backup-extras.test.js`, `tests/grammar-seen.test.js`, `tests/storage-writes.test.js`（golden の更新内容も検証）。
- **全体検証**: `node tools/run_tests.mjs` を全件実行し、パスすることを確認する。
