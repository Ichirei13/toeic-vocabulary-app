# CLAUDE.md — toeic_practice

TOEIC・英文法・単語の PWA ドリル（TOEIC Drill）。ビルド処理のない静的サイトで、GitHub Pages で公開している（公開の仕組みは下の「公開」）。
機能の説明と収録データは `README.md`、設計の経緯は `docs/superpowers/`（specs が設計、plans が実装計画。日付つき）。

## 構成

- 本体: `index.html` ＋ `home.js` / `home.css`（ホーム・復習・設定・グラフの画面）＋ `js/*.js`（ドリル、フィルター、バックアップ、Google ドライブ同期 など）＋ `css/`。
- `src/*.js`: DOM にも localStorage にも触れない純粋ロジック（ブラウザでは `StudyCore.*`、Node では `require`）。単体テストは `tests/unit/`。
  今日の復習の出題計画は `src/today-review.js`（約束事 17）。
- `vendor/`: d3-force 3.0.0 とその依存（UMD、無改変）。グラフを開いたときだけ読む。配置の力の定義は `src/graph-force.js` で、
  ビルド（`tools/lib/layout.mjs`）とアプリ（`js/graph-view.js`）が共有する。`GRAPH_LAYOUT` を変えると生成物 `data/grammar_graph.js` の座標が変わる
  （`tests/build_graph.test.js` がコミット済みの座標の再現を確かめる）。実行時の調整は教材軸が `GRAPH_RUNTIME`、文法軸（16 概念の円周配置）は `GRAPH_GRAMMAR` で行う。
- レーダー: ページ `radar`（`#radar-page`）の中身は `js/radar-view.js`（`RadarView`）。グラフ本体（`js/graph-view.js`）・`graph-filter` / `graph-geometry` / `graph-near`・d3・`src/graph-force.js` は読まない
  （開いたときに `home.js` の `RADAR_SCRIPTS` を差し込む。概念の並び順は `src/graph-report.js` の `DEFAULT_CONCEPT_ORDER` で、`GRAMMAR_CONCEPT_ORDER` と同じことを `tests/unit/graph-report.test.js` が確かめる）。
  下から出る詳細シートは `js/graph-sheet.js`（`GraphSheet`）をグラフと共用する。入口はホーム（文法）のカード・復習・グラフの見出し。2026-11-23 まではグラフの 3 つ目のモードだった。
- 解説の全画面ビュー（読書レイヤー）: 回答画面の「📖 解説」ボタンで開く。中身は `js/explain-reader.js`、見た目は `css/reader.css`、設定の純粋ロジックは `src/reader-prefs.js`（約束事 18）。
- 解説の太字（H1）: 解説の中の「判断の決め手」を 1〜2 か所だけ太字にする。語句の表 `data/grammar_emphasis.js`（問題 ID → 本文に現れる文字列）は**生成物**。手で直さない。
  元データは `docs/emphasis/results/emphasis.json`、生成は `tools/build_grammar_emphasis.mjs`（全問の作り方・基準は `docs/emphasis/annotate-prompt.md`、バッチ分けは `tools/emphasis_batches.mjs`）。
  語句の探し方と描画の合成は `src/emphasis.js`（約束事 19）、ドリルを始めるときの遅延読み込みは `js/grammar-emphasis.js`。
- テスターレポートの記録（改善用の解答ログなど。端末の中だけ）: `src/tester-report.js`（純粋ロジック）と `js/tester-log.js`（記録）。書き出しの画面と分析のスクリプトは未実装（設計書のフェーズ 2・3）。約束事 20。
- 文法の絞り込み（絞り込みシートの文法の部分）: 条件の判定・選択の足し引きは `src/grammar-filter.js`（`StudyCore.makeMatcher` など。単体テストあり）、画面は `js/grammar-filter-ui.js`。
  本の定義は `js/grammar-drill.js` の `GRAMMAR_BOOKS`（定義の順が本の順。`field` が TOEIC 用 / 大学入試用、`groupOf` が章の区分）。本を足すときは、足す場所を `tests/test_book_config.py` が検出する。
- カラーテーマ: `css/app.css` の `[data-theme="…"]`（iOS だけ `css/theme-ios.css`）。選択は `js/theme-audio.js` の `setAppTheme`、設定画面のカードは `home.js` の `themes`。
  配色指示書のパレットから作ったテーマ（ID が `pal-` で始まる 9 つ）は、`app.css` の末尾で共通の上書き（`[data-theme^="pal-"]`。`--c-*` の変数だけで書く）とテーマごとの変数に分けてある。
  変数の値は `tools/palette_theme_colors.mjs` が 3 色から作る（手で貼る）。テーマを足したら `home.js`・`css/graph.css` の明暗の塊・`tests/theme-palettes.test.js`・`tests/graph-view.test.js` の `APP_THEMES`・`tests/radar-view.test.js` の一覧に足す。
  設計は `docs/superpowers/specs/2026-12-10-palette-themes-design.md`。
- `data/`: `words.js` / `grammar.js`（2027 件・出題 2014 問。教材ごとに ID 範囲が分かれる: 1〜、1001〜、2001〜、3001〜、4001〜、5001〜）/ `tips.js` / `grammar_graph.js` / `grammar_concepts.js`。
- 本の復習テストの再掲など、別の ID と同じ問題には `dup`（残す方の ID）を付け、通常の出題・章の一覧・件数・進み具合から外す（`js/grammar-drill.js` の `uniqueGrammar`。苦手リストに入っていれば出題する）。
  ID は学習記録のキーなので消さない。印の正しさは `tools/apply_grammar_patches.py` の `validate_duplicates` が検査する。出題の続きの署名（`js/settings.js`）は再掲も含めた `RAW_GRAMMAR.length` のまま。
- `data/grammar_graph.js` と `data/grammar_concepts.js`（問題 ID → 主概念。絞り込みの「文法テーマ」が起動時に同期で引く小さな表）は**生成物**。手で直さない。`tools/build_grammar_graph.mjs` が 2 つを一緒に Obsidian Vault（`/Users/reiji/projects/English_study`）から作る（`VAULT_DIR` か引数で Vault を指定。初回は `cd tools && npm ci` で d3-force を入れる）。
  本の配置は 6 冊で、TOEIC 用 2 冊を左、大学入試用 4 冊を上から時計回り（`src/graph-force.js` の `anchors` / `bookCorners`）。`tests/unit/grammar-concepts.test.js` が、概念の表とグラフ・問題データの一致を確かめる。
  アプリの問題と Vault のノードの対応は `<Vault>/app_question_map.json`（`tools/vault_sync/app_question_map.py` が作る）が正典で、Vault への書き戻し・1 問分析の統合も `tools/vault_sync/` にある。
  データを直したら対応表 → 書き戻し → Vault の生成器 → グラフの順に作り直す（手順は `docs/grammar-data-repair-remaining.md`）。グラフに再掲（`dup`）は入れない。
- 英文法記号（文法ドリルの解説の「🔤 英文法記号」）: 注釈データ `data/grammar_notation.js`（問題 ID → タグ付きの英文。約 0.23MB）は**生成物**。手で直さない。`tools/build_grammar_notation.mjs` が `docs/notation-prototype/results/final3.json` から作る（直したら流し直す。件数・完成文との一致は `tests/unit/grammar-notation-data.test.js` が確かめる）。
  **文法データ（`data/grammar.js`）の英文を直したら、注釈も合わせる。** タグを外した文が、問題から作る完成文と 1 文字でも違うと、そのテストが落ちて（CI の `--fast` に入っている）公開が止まる。`tools/build_grammar_notation.mjs` を流し直すだけでは直らない（元の `final3.json` の `sentence` と比べるため）。
  手順: `docs/notation-prototype/results/final3.json` の該当 ID の `sentence` と `tagged` を、直した文に合わせて直す（タグは外すと `sentence` に戻ること）→ `node tools/build_grammar_notation.mjs` → `node --test tests/unit/grammar-notation-data.test.js`。注釈を付け直したくなければ、その ID の `tagged` を `null` にすれば表から外れる（ボタンを押すと「まだ記号がありません」）。
  タグの解析・描画は `src/notation.js`（`StudyCore.renderNotation`。DOM に触れない）、ボタン・段階・読み込みは `js/grammar-notation.js`、見た目は `css/notation.css`。注釈の付け方は `docs/notation-prototype/annotate-prompt.md`、設計は `docs/superpowers/specs/2026-12-06-grammar-notation-design.md`。
- 試用版「Study Desk」（`next/`）は、機能を現行版へ移植し終えたので 2026-11-23 に削除した（git の履歴には残る）。
  端末に残る試用版の保存キー `toeic_next_v1` は現行版が読まないので、消す処理も入れていない。試用版のキャッシュ（`toeic-next-*`）は `sw.js` の掃除で消える。
- `archive/`・`*.bak`・`_site/`・`.claude/`・`.superpowers/` は Git の対象外（手元だけ）。

## 守ること（壊れやすい約束事）

1. **JS の読み込み順に意味がある。** `js/*.js` は通常の `<script>` で、全ファイルがグローバルを共有する。並びは `index.html` が正。
   最上位で実行されるコードが使う関数は、先に読む `js/util.js` に置く。`js/boot.js` は `home.js` より前に読まれ、
   `home.js` が `closeSheet` / `closeFilterSheet` / `reloadRecordsFromStorage` を後から包んで上書きしている。この関数の名前や呼び方を変えるときは `home.js` の末尾付近も見る。
2. **ファイルを足したら 2 か所の手書き一覧に足す:** `index.html` → `sw.js` の `ASSETS`。`ASSETS` は公開するファイルの一覧も兼ねる（ほかに公開するのは `tools/collect_site.py` の `EXTRA_FILES` だけ）。
   グラフ用のファイルのように `index.html` に書かないものも `ASSETS` には入れる。食い違いは `tests/test_file_lists.py` が検出する。
3. **学習記録は `saveJSON` / `loadJSON`（`js/util.js`）経由で保存する。** 値が変わらなければ書かない作りで、書いたときだけ `onStorageSaved` の受け手（同期など）に通知が行く。
   保存に失敗しても学習は止めず、失敗は `onStorageSaveFailed` の受け手が知らせる。保存まわりを触る前後で内容が同一になることを
   `tests/storage-writes.test.js`（比較用: `tests/fixtures/storage-scenario.golden.json`）と `tests/storage-subscribe.test.js` で確かめる。
4. **バックアップの形式を変えたら版を上げる。** `js/backup-core.js` の `BACKUP_FORMAT`（今は 7。版 7 でラベル `toeic_labels_v1` が入った）を上げ、`BACKUP_MIGRATIONS` に前の版からの変換を足し、`tests/grammar-seen.test.js` などで確かめる。
   Google ドライブ同期用ファイルは `BACKUP_FORMAT_DRIVE`（5）に固定しており、`BACKUP_FORMAT` とは連動させない（更新していない端末が読めるように）。
   同期の対象は `RECORD_KEYS` だけ（ラベルも含む。端末どうしでそろえる）で、日別記録・表示設定・ポモドーロ（`EXTRA_KEYS`）は同期しない。バックアップファイルと復元の取り消しには含める。
5. **統合（マージ）の規則は意図した仕様。** 苦手リストは更新時刻 `u`（なければ streak）が新しい方、問題ごとの正誤カウントと日別記録は「より進んでいる方」を残し、端末どうしの合算はしない（設定画面の説明文にもそう書いてある）。変えるときはこの説明文も直す。
6. **Google ドライブの自動同期は止めている**（`js/gdrive.js` の `GDRIVE_AUTOSYNC_AVAILABLE = false`）。手動の「今すぐ同期」と復元は使える。
   理由と経緯は `docs/performance-investigation-2026-11-08.md`。再開するときは、通信の回数と待ち時間を設計し直してから。
7. **どのタブも、メモリの記録を丸ごと書き戻す。** だから別のタブが保存したら読み込み直す（`js/boot.js` の `reloadRecordsSavedElsewhere`。`storage` イベントと、画面に戻ってきたとき）。
   対象は `CROSS_TAB_KEYS`（`RECORD_KEYS` から作るので、ラベルも入る）。設定・出題の続き・ポモドーロの設定は対象外（タブごとの画面の状態。ポモドーロは、止めているタイマーの残り時間を戻さないため）。
   保存できていないキーがあるタブ（`failedSaveKeys`）は読み込み直さない（メモリにしかない回答を捨てないため）。新しい記録のキーを足したら、ここに入れるかを決める。
8. **同期は、怪しいときは統合も保存もせずに止める**（`js/gdrive.js`）。時計のずれ（`driveClockProblem`。Google 側の時刻と 5 分以上違う、
   またはクラウドの記録にこの端末の「今」より先の時刻がある）と、取得後にほかの端末がクラウドを書き換えたとき（保存の直前に確かめ、3 回までやり直す）。
   止めても手元とクラウドの記録は変わらない。この 2 つは偽のドライブでしか確かめていない（本物の Google ドライブでは未確認）。
9. **`replaceRecords` の巻き戻しは、書けたキーだけを逆順で戻す**（`js/backup-io.js`）。同じ順で戻すと、容量不足のときに戻せなくなる。
10. **壊れて読めない記録は、上書きされる前に `元のキー.broken` に残す**（`js/word-stats.js` の `keepBrokenRecords`）。このキーはバックアップにも同期にも含めない。

11. **グラフの「近い問題を解く」は、通常の出題の続きを書き換えない。** 出題中（`state.nearDrill`）は `SESSION_KEY` と本ごとの続きに触れず、
    続きはこの端末だけのキー `toeic_near_drill_v1` に置く（バックアップ・同期・別のタブへの反映の対象外。`RECORD_KEYS` / `EXTRA_KEYS` / `CROSS_TAB_KEYS` に足さない）。
    通常の出題に戻る経路（`applyGrammarFilters`・`restoreSession`・`restoreBookSessionSnapshot`）は `clearNearDrill()` を呼ぶ。
    記録の読み込み直し（`js/backup-io.js` の `refreshPoolAfterRecordSync`）でも出題を作り直さない（出題中は先頭で戻る）。`tests/graph-drill.test.js` で確かめる。
    レーダーのページからの「テーマの問題を解く」も同じ仕組みで、`state.nearDrill.kind`（と保存した続きの `kind`）が `'theme'` のときは表示が「〈テーマ〉の N 問」になり、
    解き終えたときのボタンが「レーダーに戻る」（レーダーのページへ）になる（近い問題は「グラフに戻る」）。
12. **グラフは、力学が収まった後と移動のアニメーションが終わった後は描かない。** `requestAnimationFrame` を呼び続けるのは、
    開いたときの力学（`GRAPH_RUNTIME.ticks` 回。文法軸は `GRAPH_GRAMMAR.ticks` 回）と移動（約 0.3 秒）の間だけ。`tests/graph-view.test.js` が、その後の呼び出しが 0 回であることを確かめる。
    レーダーのページ（`js/radar-view.js`）は `requestAnimationFrame` もタイマーも使わない（`tests/radar-view.test.js`）。
13. **グラフの「文法軸」のモード選択と計算キャッシュは端末限定で扱う。** 選択中の配置軸は `toeic_graph_mode_v1`、計算済み座標キャッシュは
    `toeic_graph_grammar_cache_v1` に置き、どちらもバックアップ・同期・別タブ再読込の対象外（`RECORD_KEYS` / `EXTRA_KEYS` / `CROSS_TAB_KEYS` に足さない）。
    どちらも学習記録ではないので `saveJSON`（`failedSaveKeys`）に乗せず、`localStorage.setItem` を直接書いて失敗は無視する
    （`failedSaveKeys` に残ると、そのタブが別タブの保存を読み込み直さなくなるため。モードは次回教材軸で開き、キャッシュは再計算に戻るだけ）。
    配置軸は `'book' | 'grammar'`。前の版で覚えた `'radar'` は教材軸で開く（値は次にモードを選ぶまで残る）。
    キャッシュの署名（`grammarLayoutSignature`）はノードの id とエッジの中身まで含める。グラフを作り直して件数が同じでも、古い座標を出さないため。
    `tests/graph-entry.test.js` と `tests/graph-view.test.js`、`tests/unit/graph-force.test.js` で確かめる。

14. **下から出るシートの高さは端末限定で扱う。** つまみ（アプリ共通のシートは `.sheet-grab`、グラフの詳細シートは `.graph-sheet-grab` と見出し）で変えた高さを、
    シートの種類ごとに容器に対する割合で `toeic_sheet_heights_v1` に覚える（`js/settings.js` の `readSheetHeight` / `writeSheetHeight`。計算は `src/sheet-size.js`）。
    学習記録ではないので `saveJSON` に乗せず、`RECORD_KEYS` / `EXTRA_KEYS` / `CROSS_TAB_KEYS` に足さない。グラフの画面は `deps.getSheetHeight` / `setSheetHeight` 経由で、`localStorage` に直接触れない。
    `tests/sheet-resize.test.js`・`tests/graph-view.test.js`・`tests/unit/sheet-size.test.js` で確かめる。

15. **文法の絞り込みの状態は、前の版の保存の形を保つ。** 本は `state.grammarBooks`（配列。空 = すべて）で、保存の `grammarBook` は 0・1 冊のときだけ前の版と同じ `'all'` / 本の id、
    2 冊以上のときだけ `grammarBooks` も書く。文法テーマ（`grammarConcepts`）・形式（`grammarFormats`）も、選んでいるときだけ書き、出題の続きの署名（`sessionSignature`）にも選んでいるときだけ足す
    （使っていないあいだは前の版と同じ値で、保存済みの続きを使える。`tests/grammar-filter-ui.test.js` が確かめる）。1 冊だけ選んでいればその本、それ以外は `'all'` を返す `grammarBookKey()` を、ホームの続き・本ごとのプリセット・復習の数え方の枠に使う。
    保存の形を変えるときは `tests/storage-writes.test.js` のゴールデンが動かないことを確かめる（データを足したときに作り直すのは、出題の中身が変わるため）。

16. **英文法記号のデータは、ボタンを押すまで読まず、保存に触れない。** `data/grammar_notation.js` は `index.html` に書かず、`sw.js` の `ASSETS` にだけ入れ、解説の「🔤 英文法記号」を初めて押したときに `insertGraphAsset`（`home.js`）で読む。
    段階（①節 ②主節 ③全部）はメモリだけで覚え、保存キーは作らない（`RECORD_KEYS` / `EXTRA_KEYS` / `CROSS_TAB_KEYS` に足さない）。注釈は AI が付けたもので誤りがありうるので、画面に注意書きを出す。
    注釈が無い・壊れているときは、解説の画面を壊さずメッセージだけ出す。ラベルの目印（`.ntn-lb`）は inline のままにする（inline-block にすると、折り返した行の先頭の要素のラベルが前の行に出る）。
    `tests/grammar-notation-ui.test.js`・`tests/unit/notation.test.js`・`tests/unit/grammar-notation-data.test.js` で確かめる。

17. **「今日の復習」は、通常の出題の続きを書き換えない。** 復習画面のカードから始め、今日の目標の残り（目標 0・達成済みなら 30 問）を、単語の続き 4 割・文法の続き 3 割・要復習の苦手 3 割で組む
    （計画の作り方は `src/today-review.js`、候補集め・ブロックの進行は `js/today-drill.js`、設計は `docs/superpowers/specs/2026-12-06-todays-review-design.md`）。単語 → 文法の 2 ブロックで解く。
    出題中（`state.todayDrill`。今のブロックの種類と `state.app` が同じとき `todayDrillActive()`）は `SESSION_KEY` と本ごとの続きに触れず、続きはこの端末だけのキー `toeic_today_drill_v1` に置く
    （バックアップ・同期・別のタブへの反映の対象外。`RECORD_KEYS` / `EXTRA_KEYS` / `CROSS_TAB_KEYS` に足さない。`saveJSON` に乗せず `localStorage` を直接書き、失敗は無視する）。
    通常の続きに触れてはいけない判定は `customDrillActive()`（近い問題 + 今日の復習）に 1 本化してある。通常の出題に戻る経路（`applyFilters`・`applyGrammarFilters`・`restoreSession`・`restoreBookSessionSnapshot`）は
    `clearTodayDrillFor(app)` で、そのアプリのブロックの印を消す。別のアプリのブロックは残る（`setApp` が戻ったときに `restoreTodayDrill` で続きから）。近い問題を始めると今日の復習は終わる。
    保存した計画は読み込むときに形・日付・問題の実在を確かめ（`StudyCore.sanitizePlan`）、合わなければ捨てる。`tests/today-drill.test.js` と `tests/unit/today-review.test.js` で確かめる。

18. **解説の読書レイヤーは、解説の枠を複製せず「移す」。** ドリルから開くときは `#grammar-exp-box` の要素そのものをレイヤーの中へ移し、閉じる・次の問題へ進むときに元の位置へ戻す
    （蛍光ペンと英文法記号がこの枠を id で探すため。複製すると両方が壊れる）。`renderCurrentGrammar` は最初に `closeExplainReader()` を呼ぶ（移したままカードを作り直すと、枠が孤立する）。
    `position: fixed` で広げる案は採らない（`.card` の `shake` アニメーションが終了後も `transform` を残し、`fixed` がカードの中に閉じ込められるため）。
    ラベル一覧からは id が重なるので移さず、読み取り専用に描き直す（保存済みの線は見えるが、新しく引けない）。
    設定（文字サイズ・回答したら自動で開く）はこの端末だけのキー `toeic_reader_prefs_v1` に置き、`saveJSON` に乗せず `localStorage` を直接書いて失敗は無視する
    （バックアップ・同期・別タブへの反映の対象外。`RECORD_KEYS` / `EXTRA_KEYS` / `CROSS_TAB_KEYS` に足さない。約束事 14 と同じ扱い）。開閉だけでは `localStorage` を書かない。
    Esc は、蛍光ペンの操作中ならそれを先に解き、なければレイヤーを閉じる（`js/keyboard.js`）。`tests/explain-reader.test.js` と `tests/unit/reader-prefs.test.js` で確かめる。

19. **解説の太字は、本文（`ex.exp`）を書き換えず、語句の文字列で持つ。** 位置の数字で持たないのは、蛍光ペンが本文の文字位置（`s`/`e`）を覚えているため（本文は 1 文字も変えない）。
    描画は `renderGrammarExpHtml` で、蛍光ペンの区間（`<mark>`）の中に `<strong class="exp-em">` を入れ子にする（`StudyCore.layoutExplanation`）。区間の境界をまたぐ太字は区間ごとに割る。
    データはドリルを始めるとき（`renderCurrentGrammar`）とラベル一覧を開くときに 1 回だけ遅延で読み、起動のリクエストは増やさない。読み込みが遅れたら、終わった時点で `refreshHighlightViews` で描き直す。失敗しても太字が付かないだけ。
    保存キーは作らない（`RECORD_KEYS` / `EXTRA_KEYS` / `CROSS_TAB_KEYS` に足さない）。再掲（`dup`）の問題には付けず、残す方の ID を引く。
    **文法データの解説を直して語句が一致しなくなると、`tests/unit/grammar-emphasis-data.test.js` が落ちて公開が止まる。** `node tools/build_grammar_emphasis.mjs --prune` で、一致しない語句を取り除いて作り直す。
    `tests/unit/emphasis.test.js`・`tests/unit/grammar-emphasis-data.test.js`・`tests/grammar-emphasis-ui.test.js` で確かめる。

20. **テスターレポートの記録（解答ログ・機能の利用回数・不具合の兆候）は、端末の中だけに置く。** 設計は `docs/superpowers/specs/2026-12-08-tester-report-design.md`、純粋ロジックは `src/tester-report.js`、記録は `js/tester-log.js`（`TesterLog`。`js/util.js` の次に読むので、ほかの js から素直に呼べる）。
    解答ログは 200 件ずつの塊（`toeic_alog_v1_<番号>`、今の番号は `toeic_alog_meta_v1`）に分け、最新 3000 件だけ残す。書き込みは今の塊だけ（全体を書き直さない。負荷の実測は設計書）。
    **1 回答ごとには書かない。** メモリに溜め、20 件ごと・タブを離れるとき（`visibilitychange`）・閉じるとき（`pagehide`）に書く。機能の利用回数（`toeic_usage_v1`）も同じで、**開く操作では書かない**（約束事 16・18。`TesterLog.bump` はメモリに数えるだけ）。
    不具合の兆候（`toeic_diag_v1`）は、エラー・保存失敗の発生時に書く（1 回の表示で 20 件まで）。`saveJSON` に乗せず `localStorage` を直接書き、失敗しても学習は止めない（書けなければその表示のあいだは記録を止める）。`failedSaveKeys` に残さない。
    バックアップ・同期・別タブへの反映の対象外（`RECORD_KEYS` / `EXTRA_KEYS` / `CROSS_TAB_KEYS` に足さない。`BACKUP_FORMAT` は変えない）。記録を止めるキーは `toeic_tester_log_off_v1`（`'1'` で止まる）。数える機能の名前は `StudyCore.USAGE_FEATURES` の一覧だけ。
    `tests/tester-log.test.js` と `tests/unit/tester-report.test.js` で確かめる。

7〜10 と保存まわりの消失・巻き戻りは `tests/data-safety.test.js` で確かめる（経緯: 2026-11-10 の調査。番号 1〜5 のシナリオ）。

## 方針（利用者と合意済み）

- 機能を減らす軽量化はしない。構造を整えて軽くする。保存・同期の設計はデータが消えないことを最優先にする。
- 進め方は「精査 → 案 → 承認 → テストを書いて実装 → コミット」。コードを書き換える前に案を出して承認を取る。
- 性能は実機（iPhone）では未計測。計測値はデスクトップ Chromium のもので、結論に使うときはそう断る。

## テストの実行

`tools/run_tests.mjs` で全部まとめて流す。ファイルごとの成否と所要時間を表示し、失敗したものはログの末尾を出す（全文は `_test-logs/`）。

```bash
node tools/run_tests.mjs                 # 全部。ブラウザのテストは 4 本ずつ並列で約 2 分（shell.test.js だけで約 2 分）
node tools/run_tests.mjs --fast          # ブラウザを使わないもの（pytest・tests/unit/・build_*）。数秒
node tools/run_tests.mjs graph labels    # 名前に graph か labels を含むものだけ
node tools/run_tests.mjs --list          # 流すテストの一覧
```

- テストは自動で探す（`tests/*.test.{js,mjs,cjs}`・`tests/unit/`・`tests/test_*.py`）。新しいテストは一覧に足さなくてよい。
  Playwright か `tests/labels-harness.cjs` を読み込むファイルがブラウザのテスト。成否は終了コードで決める（`node:test` のファイルも、独自の小さなランナーで PASS/FAIL を出すファイルも、失敗すれば 0 以外で終わる）。
- 1 本だけ直接流すときは `NODE_PATH=$(npm root -g) node tests/<名前>.test.js`（Playwright はグローバルに導入済み。スクリプトは `NODE_PATH` を自分で補う）。
- `python3` が Python 3.15 で pytest を持っていないので、スクリプトは Homebrew の `pytest` コマンドを使う（無ければ `python3 -m pytest`）。
- 並列で落ちたブラウザのテストは最後に 1 本ずつ流し直し、通れば「不安定」と表示する（全体は成功扱い。並列のときのログは `*.parallel.log`）。
  待ち時間に頼るテストが、CPU が混むと落ちることがあるため。「不安定」が続くテストは直す。流し直さないときは `--no-retry`、並列にしないときは `-j 1`。
- 既知の失敗は `tools/run_tests.mjs` の `KNOWN_FAILURES` に理由と一緒に書く（全体の成否に数えない）。今は無い。
- **CI**: `main` に push すると、Actions（`.github/workflows/pages.yml`）が配信の前に `--fast` を流し、落ちたら配信しない。ブラウザのテストは CI では流さないので、push の前に手元で全部流す。
  CI には Obsidian の Vault が無いので、`tests/test_e2e_integration.py` の同期の対応表のテストは飛ばされる。Python のテストに `/Users/reiji/...` の絶対パスを書かない。
- Obsidian との同期の互換テストは `English_study` 側（`/Users/reiji/projects/English_study/tests`）にある。

## 公開（outward-facing）

**`git push` で `main` を GitHub（`Ichirei13/toeic-vocabulary-app`。公開リポジトリ）に上げると、そのまま Pages で公開される。**
GitHub Actions（`.github/workflows/pages.yml`）が `tools/collect_site.py` で公開するファイルだけを `_site/` に集めて配信する。リポジトリには開発用のファイル（テスト・設計書・この CLAUDE.md）も上がるが、Pages には出ない。

- push する前に利用者の許可を取る。途中の作業は手元のコミットかブランチに置き、push しない。
- 公開される中身は `python3 tools/collect_site.py --list` で確かめられる。
- `--force` は使わない。
- 2026-11-22 までは `upload.py` が GitHub の API で公開ファイルだけを直接コミットしていて、手元の履歴と GitHub の履歴が二重になっていた。いまの方式に一本化した（`upload.py` は削除済み。履歴には残っている）。

## 開発サーバー

`.claude/launch.json`（Git の対象外）に 2 つある: `toeic-static`（8765）と、キャッシュを無効にする `toeic-nocache`（8766）。
`toeic-static` はキャッシュ用のヘッダーを付けないので、変更が反映されない・古い版が見えるときは `toeic-nocache` を使う。

## 書き方

コードのコメントとドキュメントは日本語。コミットメッセージは英語で `feat:` / `fix:` / `docs:` / `perf:` の形。
