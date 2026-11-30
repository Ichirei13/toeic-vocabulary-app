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
- `python3 tools/apply_grammar_patches.py --strict` が通る。全テストが通る（`graph-view` は並列だと不安定、単独なら成功）。
- `data/grammar.js` は 1060 問（世界一 141・金の文法 160・ポラリス2 411・トップレベル 348）。

## 残り 1: トップレベルの既存 348 問修復と未収録分の追加

- **未収録分の追加（ID `3349` 以降）**:
  - 対象: Vault の `toplevel_grammar.json`（664 件）にあって、アプリ用の `toplevel_grammar_drill.json`（348 件）に無い 316 問。
  - **重複 109 組の扱い（重要）**: `docs/toplevel_duplicate_questions.md` の 109 組（218 問）は、すべて「片方が既存 348 問（`3001〜3348`）に収録済み ＆ もう片方が未収録 316 問側」の組み合わせ（未収録 316 問どうしの重複は 0 組）。したがって重複を省く方針なら、**未収録 316 問から既存収録済みの 109 問を丸ごと除外し、残りの純粋な未収録 207 問だけを追加する**（誤って未収録側で片方残すと既存 348 問とダブる）。**着手前に本人に方針を確認する**。
- **既存の収録済み 348 問（ID `3001〜3348`）の紙面読み直し・整形（ID 維持のまま上書き）**:
  - 既存の 348 問も壊れた PDF 文字層から抽出されたままで、以下の崩れが残っているため、同じ講義の紙面を読む際に併せて直す：
    - 単語の癒着・文字欠け・アポストロフィ欠落（24 問以上。例: `ID 3015` `"Tllcallyouwheni------- my homework."`、`ID 3014` `"sorryifyou-------"`、`ID 3043` `"IfI-------acomputer last year, Td still be using"` / 選択肢 `"hadnt bought"`、`ID 3045` `"Ifthe sun-------torise"`）
    - 空所直前・直後のスペース欠落（348 問中 157 問: `"He------- for Kyoto"` など）
    - 日本語指示・和訳の不自然なスペース混入（`"「 も し 招待 され た ら , 彼 は 来 た だ ろう 。」"` など）
- **手順・共通仕様**:
  - 元の PDF（`/Users/reiji/projects/English_study/高3 トップレベル英語＜文法編＞-テキスト.pdf`、453 ページ）は文字層が壊れているため、紙面を画像にして読む（`pdftoppm -r 60` など）。答え・解説は解答ページから起こす。
  - 形式は `choice` / `order` / `input` に変換する。`（` 型の OCR ゴミを取り除く。章・テーマ（`ch` / `ch_title` / `th_title`）は講義の構成に合わせる（通し番号・並び順キーも持たせて教材順で各 Lecture 内に正しく並ぶようにする）。
  - 進め方はポラリス2と同じ: 20〜30 問ずつ `tools/grammar_patches/authoring/` で作る → `tools/grammar_patches/*.json` → 検査 → 本人が確認 → コミット。
  - 終わったら: 全テストを流す。`tests/test_grammar_js.py` のトップレベルの検査（`id <= 3348` の固定前提など）と `tests/test_e2e_integration.py` を新しい内容に合わせる。`PROGRESS.md` を更新する。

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
