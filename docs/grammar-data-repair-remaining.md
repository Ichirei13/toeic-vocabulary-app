# 文法データ修復（Sub-project 2）— 残りの作業

最終更新: 2026-11-30 ／ ブランチ: `feat/grammar-data-repair`（push・main へのマージはまだ）

設計の親: `docs/superpowers/specs/2026-11-29-multi-format-grammar-design.md`（Sub-project 1〜4 のうちの 2）。
進捗の細かい経緯は `tools/grammar_patches/PROGRESS.md`。

## 済んだこと（現状）

- ポラリス2: 本の番号 1〜415 を紙面の画像から読み直し済み。アプリは 411 問（選択式 320・語句整序 89・記述 2。うち誤り箇所選択の訂正語句 `fix` 付き 53）。
  - ※ 415 問ではなく 411 問なのは、原本 PDF 側で書籍 p.144–145（**問題 182〜185**）の見開き自体がスキャン欠落しているため（415 − 4 = 411 問。作業漏れではない）。
  - 取り込みから抜けていた 77 問を ID 2335 以降で追加。崩れた旧データは 0 件（`tests/known_unrepaired_ids.json` は `[]`）。
- 旧データの答えの誤り（165・196 番）と、選択肢に残った OCR 記号 5 件は修正済み。
- ポラリス2・アプリ表示まわりの手直し（旧「残り 0」の 4 点＋フィルタードロワー件数表示）を完了:
  - ポラリス2 Q240（ID `2183`）の `tokens` をシャッフルし、`tools/apply_grammar_patches.py` に未シャッフル検出を追加。
  - 6 択問題（ID `2011`, `2296`, `2357`）のラベル `F` とキー操作（`6` / `F` / 全角 `６`）に対応。
  - `.grammar-question`・`.grammar-weak-q`・`.label-item-q` に `white-space: pre-line` を適用し改行を保持。
  - 「教材順」ソート（出題・苦手リスト・ラベル一覧）を `StudyCore.compareGrammarBookOrder`（本順 → `ch` → 本の問題番号、ポラリス2は `rule.number`・他本は `id`）に統一。
  - フィルタードロワー（`#grammar-book-segments`）の本別問題数を起動時に `RAW_GRAMMAR` から動的反映。
- `python3 tools/apply_grammar_patches.py --strict` が通る。全テストが通る（`graph-view`・`pomeranian-animation` 等は並列時にまれに不安定、単独なら成功）。
- トップレベルの土台と Part 1（第 1〜12 講）完了:
  - `src/grammar-question.js` に通し番号 `seq` 優先ソート、`tools/apply_grammar_patches.py` に `seq` 検査、`tools/grammar_patches/authoring/toplevel_common.py` を整備。
  - 第 1〜8 講完了（176 問：`3001〜3124` 修復 124 問＋新規 `3349〜3400` 追加 52 問、重複 46 問除外）。
  - 第 9 講（動名詞）34 問（既収録 `3125〜3147` 修復 23 問＋新規 `3401〜3411` 追加 11 問、重複 8 問除外）。
  - 第 10 講（分詞）11 問（既収録 `3148〜3152` 修復 5 問＋新規 `3412〜3417` 追加 6 問、重複 5 問除外）。
  - 第 11 講（分詞構文）19 問（既収録 `3153〜3165` 修復 13 問＋新規 `3418〜3423` 追加 6 問、重複 6 問除外）。
  - 第 12 講（受動態）15 問（既収録 `3166〜3172` 修復 7 問＋新規 `3424〜3431` 追加 8 問［和訳 4 択化 `ch12_04` 含む］、重複 4 問除外）。
- `data/grammar.js` は 1143 問（世界一 141・金の文法 160・ポラリス2 411・トップレベル 431）。

## 残り 1: トップレベル Part 2 第 13〜24 講の修復・追加（既収録 `3173〜3348` 修復 ＋ 未収録追加）

- **合意済みの方針（2026-11-30）**:
  - 重複はアプリに 1 つだけ登録する（既収録 `3001〜3348` の ID は学習記録キー保護のため維持し、新規追加 `3349〜` では `docs/toplevel_duplicate_questions.md` 109 組＋追加重複すべてを登録しない）。
  - 和訳問題（第 15, 16, 21, 24 講等の残り、および紙面精査で見つかった抽出漏れ和訳問題）は、正訳 1 つ＋誤訳 3 つの 4 択選択問題（`badge: '英文和訳'`）に変換して収録する。
  - 既存 `3173〜3348` も紙面と解答ページから全件読み直し、`q`/`c`/`a`/`exp`（和訳ズレ含む）と `seq` を整える。
  - 1 講ずつ `tools/grammar_patches/authoring/toplevel_batchNN.py` で原稿作成（複数講の並列作成可）→ 親が 1〜2 講（20〜35 問）ずつ直列適用 → 検査 → コミット。
- **未了**: 第 13 講〜第 24 講。終わったら `tests/test_grammar_js.py` の `id <= 3348` 固定前提（必要に応じて）と `tests/test_e2e_integration.py` を新しい内容に合わせ、`PROGRESS.md` を更新する。

## 残り 2: ドキュメント・品質確認

- **ドキュメント更新**:
  - 最終件数が確定したら `README.md`（収録データの表・ID 範囲）と `CLAUDE.md`（`grammar.js` の問題数表記）を更新する。
- **抜き取り・表示・実機確認**:
  - ポラリス2の約 410 問は AI が紙面から起こしたため、本人が見たい番号の範囲を指定して抜き取り確認する。
  - 画面（ブラウザ）で整序・記述・誤り箇所選択・6 択・改行表示を、追加分も含めて数問ずつ確認する。
  - 実機（iPhone）での表示と性能は未確認。

## 残り 3: Sub-project 4（Vault 同期・グラフ）— 本ブランチを main に入れる前の前提

- グラフ（`data/grammar_graph.js`）と Vault 側の ID 対応表（`scripts/sync_status.py`）は、ID 2335 以降・3349 以降をまだ知らない。
  今は `tests/build_graph.test.js`・`tests/test_e2e_integration.py` の対応表検査を、元の 983 問に限定して通している（Sub-project 4 で外す）。
- 修復したデータを Vault の JSON（`polaris2_grammar.json`・`toplevel_grammar.json` など）へ書き戻す作業。
  Vault の番号には欠番と、Q175 付近の 1 ずれがある（アプリ ID = 2001 + Vault 項目の並び順）。
- `question_analysis.json` と、グラフ v4 の再生成（`tools/build_grammar_graph.mjs`）。
- このため、**Sub-project 4 が終わるまで main へマージしない**ことを推奨。マージ・push（= そのまま Pages で公開）は、本人の許可を取ってから。

## 範囲外（Sub-project 3）

- 新しい本（ポラリス3・世界一特別講座）の取り込み。
