# 文法データ修復（Sub-project 2）— 残りの作業

最終更新: 2026-11-30（第 13〜24 講まで）／ ブランチ: `feat/grammar-data-repair`（push・main へのマージはまだ）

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
- トップレベル Part 2（第 13〜24 講）完了（2026-11-30）: 既収録 `3173〜3348` 176 問をすべて修復し、新規 `3432〜3530` 99 問を追加（講ごとの内訳は `PROGRESS.md`）。
  - 紙面の読み取りは Haiku のサブエージェントが講ごとに書き出し、既収録データの正解との突き合わせ（`TL_CHOICE`）と、解説の正解記号とデータの正解の自動突き合わせ（選択式 227 問で食い違い 0）で確かめた。
  - 紙面にも解答ページにも答えが無い設問（「考えてみましょう」「●問」「予習課題」など）は登録していない。第 22 講ポイント【3】(1) は第 14 講に追加した問題と同一なので二重に登録していない。
- 本の復習テストの再掲で、既存 ID（学習記録のキー）どうしが同じ問題になっていた 13 組は、再掲側に `dup`（残す ID）を付けて、通常の出題・章の一覧・件数・進み具合から外した（`js/grammar-drill.js` の `uniqueGrammar`。苦手リストに入っていれば出題する）。
  一覧は `tools/grammar_patches/authoring/toplevel_common.py` の `REPEAT_OF`、正しさは `tools/apply_grammar_patches.py` の `validate_duplicates` が検査する。
- フィルタードロワーの本ごとの件数は、`index.html` に数字を書かず起動時に数える（`tests/test_grammar_js.py` が空であることを確かめる）。
- `data/grammar.js` は 1242 件（世界一 141・金の文法 160・ポラリス2 411・トップレベル 530）。再掲 13 件を除いて出題されるのは 1229 問（トップレベル 517）。

## （完了）トップレベル Part 2 第 13〜24 講の修復・追加（既収録 `3173〜3348` 修復 ＋ 未収録追加）

- **合意済みの方針（2026-11-30）**:
  - 重複はアプリに 1 つだけ登録する（既収録 `3001〜3348` の ID は学習記録キー保護のため維持し、新規追加 `3349〜` では `docs/toplevel_duplicate_questions.md` 109 組＋追加重複すべてを登録しない）。
  - 和訳問題（第 15, 16, 21, 24 講等の残り、および紙面精査で見つかった抽出漏れ和訳問題）は、正訳 1 つ＋誤訳 3 つの 4 択選択問題（`badge: '英文和訳'`）に変換して収録する。
  - 既存 `3173〜3348` も紙面と解答ページから全件読み直し、`q`/`c`/`a`/`exp`（和訳ズレ含む）と `seq` を整える。
  - 1 講ずつ `tools/grammar_patches/authoring/toplevel_batchNN.py` で原稿作成（複数講の並列作成可）→ 親が 1〜2 講（20〜35 問）ずつ直列適用 → 検査 → コミット。
- **完了**（2026-11-30）。`tests/test_grammar_js.py` に全 24 講の `seq` と確定件数の検査を足した。`tests/test_e2e_integration.py` は件数を「以上」で見ているので変更不要だった。

## 残り 2: ドキュメント・品質確認

- **ドキュメント更新**: 済み（`README.md` の収録データの表・ID 範囲、`CLAUDE.md` の件数表記と `dup` の約束事）。
- **抜き取り・表示・実機確認**:
  - ポラリス2の約 410 問は AI が紙面から起こしたため、本人が見たい番号の範囲を指定して抜き取り確認する。
  - トップレベル第 13〜24 講の新規 99 問も同様（読み取りは Haiku。整序・記述・和訳 4 択の誤訳の選択肢は Claude が作った）。
  - 画面（ブラウザ）で整序・記述・誤り箇所選択・6 択・改行表示を、追加分も含めて数問ずつ確認する。
  - 実機（iPhone）での表示と性能は未確認。

## （完了）Sub-project 4: Vault 同期・1 問分析・グラフ v4（2026-11-30）

Vault（`/Users/reiji/projects/English_study`。ローカルの git）とアプリの両方でコミット済み。手順は段ごと:

0. Vault の未コミットだった 1 問分析の作業を、基準点として 1 コミットにした（作業用の画像キャッシュは未追跡のまま）。
1. **対応表**: `tools/vault_sync/app_question_map.py` がアプリ全 1242 問と Vault のノード id を 1 対 1 で結び、`<Vault>/app_question_map.json` に書く。
   ポラリス2は本の番号、トップレベルは既収録を目印に講の中の本の順番で埋め、決まらないものは本文で確かめて固定した（`TOPLEVEL_OVERRIDES`・`TOPLEVEL_NEW_NOTES`）。
   再掲（`dup`）は復習テスト側のノードに結ぶ。Vault の `scripts/sync_status.py` とグラフの対応づけ（`tools/lib/match.mjs` の手順 ⓪）はこの表を最初に使う。
2. **書き戻し**: `tools/vault_sync/write_back.py` が修復済みデータを `polaris2_grammar.json`・`toplevel_grammar.json` に書き、Vault の生成器（`scripts/build_kin_vault.py`）でノートを作り直した。
   ポラリス2 77・トップレベル 6 のノードを新しく作り、トップレベルの復習テスト側のノード 108 件には演習側の内容を写した。解説はアプリのものに置き換え、ステータス・講義テキストへのリンクは保った。
3. **1 問分析**: 分析の無い 259 問と、修復で本文・選択肢・正解が変わった 254 問を Sonnet のサブエージェントが分析し、`tools/vault_sync/merge_analysis.py` で検査して `question_analysis.json` に統合（全 1242 問）。
4. **グラフ v4**: `data/grammar_graph.js` を作り直した（出題する 1229 問。再掲 13 件は入れない）。テストの「983 問限定」を外した。

データを直したら、次の順で Vault とグラフを作り直す（Vault の固定パスのスクリプト `link_lecture_texts_to_vault.py` は、ダッシュボード以外の関数だけを使う）:

```bash
python3 tools/vault_sync/app_question_map.py        # 対応表（新しい問題があれば TOPLEVEL_* を見直す）
python3 tools/vault_sync/write_back.py              # Vault の JSON へ書き戻す
# Vault で: python3 scripts/build_kin_vault.py → link_lecture_texts_to_vault の update_chapter_hubs / update_rules / update_questions / update_lecture_headers
python3 tools/vault_sync/merge_analysis.py <分析結果のフォルダ>   # 新しい問題の 1 問分析を足すとき
node tools/build_grammar_graph.mjs /Users/reiji/projects/English_study
```

- Vault 側のテストのうち `tests/test_toplevel_drill.py` は、Sub-project 4 の前から落ちている（旧ドリル JSON の件数の想定が古い。対応表に置き換わったので、直すか消すかは未定）。
- main へのマージ・push（= そのまま Pages で公開）は、本人の許可を取ってから。

## 範囲外（Sub-project 3）

- 新しい本（ポラリス3・世界一特別講座）の取り込み。
