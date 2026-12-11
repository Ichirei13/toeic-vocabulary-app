# パレットテーマ 8 つの追加 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use sp-subagent-driven-development (recommended) or sp-executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 配色指示書の 8 パレットをテーマとして足し、ビジネスを含む 9 テーマを「共通の上書き + テーマごとの変数」の形にそろえる。

**Architecture:** `css/app.css` の末尾に `[data-theme^="pal-"]` の共通の上書きを 1 組置き、各テーマは `[data-theme="pal-…"]` に `--c-*` 変数の値だけを書く。値は `tools/palette_theme_colors.mjs` が 3 色から計算した 16 進。JS はテーマカードの一覧だけ変える。

**Tech Stack:** 素の CSS（カスタムプロパティ）、Node（依存なし）、Playwright（ブラウザのテスト）、`node:test`。

**Spec:** `docs/superpowers/specs/2026-12-10-palette-themes-design.md`

## Global Constraints

- テーマ ID は `pal-` で始める: `pal-business` `pal-retro` `pal-asagi` `pal-jouhin` `pal-natsuzora` `pal-ai` `pal-natural` `pal-aonibi` `pal-pastel`。
- 起動時のリクエスト数は 72 のまま（CSS のファイルを増やさない。`tests/graph-entry.test.js`）。
- テーマの定義の色は 16 進で書く（`color-mix()` を値に残さない。グラフの Canvas が値をそのまま使う）。
- 本文のコントラスト 4.5 以上、枠線・ボタンの輪郭 3 以上。ページの背景は真っ白にしない。
- JS の `setAppTheme`・保存キー・バックアップ・同期は変えない。
- `tests/graph-view.test.js` の `APP_THEMES` では `ios` を最後に置く。
- push しない。ファイルの移動・削除は利用者に確認してから。

## Review Focus

1. 暗いパレット（藍・青鈍）で、ページの上に直接出る文字（ホームの見出し・ナビ・苦手の数など）が読める — ページの文字色が明るい色になっていること。
2. 暗いパレットで、設定画面・下から出るシート・上から出るシートの文字が読める — `--fd-*`・`--sheet-*`・`--top-sheet-*` の組み合わせ。
3. 淡いパレット（上品・パステル）で、選択中のタブ・チップ・主ボタンの形が見える — 枠線の比 3 以上。
4. ビジネスの見た目が移す前と変わらない — 移す前の計算後の色と同じ。
5. グラフを開いたとき、9 テーマとも背景が明暗に合い、Canvas が色を読める（16 進が届く）。

---

### Task 1: 色を作る道具

**Files:**
- Create: `tools/palette_theme_colors.mjs`
- Test: `tests/unit/palette-theme-colors.test.js`

**Interfaces:**
- Produces: `mixOklab(a, b, t)`（a を t の割合で b と混ぜた 16 進）、`contrast(a, b)`（比）、`themeVars({ base, sub, accent, tone })`（`--c-*` の名前 → 16 進 / rgba の表）、`toCss(id, vars, tone)`。CLI: `node tools/palette_theme_colors.mjs <id> <base> <accent> <sub> <light|dark>` で CSS の塊を出す。

- [ ] 混色（白と黒の 50% が灰色になる、同じ色の混色が同じ色）とコントラスト比（白黒 21、同色 1）のテストを書き、失敗を確かめる。
- [ ] 実装する。足りない比は、同じ色相のまま oklab の L をずらして基準に届く値を探す（`ensureContrast(fg, bg, min)`）。
- [ ] ビジネスの 3 色で、今の `--c-bg #D4D4D1`・`--c-surface #EBEAE9`・`--c-text #312A22` が出ることをテストする（±1 の丸め差は許す）。
- [ ] `node --test tests/unit/palette-theme-colors.test.js` が通ることを確かめ、コミットする。

### Task 2: ビジネスを共通の上書き + 変数の形に移す

**Files:**
- Modify: `css/app.css`（末尾のビジネスの塊）、`css/graph.css`、`home.js:1090`、`tests/graph-view.test.js`、`tests/radar-view.test.js`
- Create: `tests/theme-palettes.test.js`（`tests/theme-business.test.js` の中身をパレット全体用に広げたもの。元のファイルを消すのは利用者の確認後）

- [ ] 移す前に、ビジネスで主要な要素（ページ・カード・選択中のタブ・主ボタン・設定のカード・本のバッジ）の計算後の色を記録しておく（スクラッチのスクリプト）。
- [ ] `tests/theme-palettes.test.js` を書く。`PALETTE_THEMES = ['pal-business']` から始め、各テーマで: コントラストの約束（設計書の表）・設定画面の走査・背景が白でない・暗いテーマは背景が暗い。`pal-business` がまだ無いので失敗を確かめる。
- [ ] `css/app.css`: 共通の上書き `[data-theme^="pal-"]` と `[data-theme="pal-business"]` の変数に分ける。
- [ ] `css/graph.css`・`home.js`・グラフとレーダーのテストの `business` を `pal-business` に直す。
- [ ] 記録した色と同じになることを確かめる。`node tools/run_tests.mjs theme graph radar` が通ることを確かめ、コミットする。

### Task 3: 8 テーマを足す

**Files:**
- Modify: `css/app.css`、`css/graph.css`、`home.js`、`tests/theme-palettes.test.js`、`tests/graph-view.test.js`、`tests/radar-view.test.js`

- [ ] `PALETTE_THEMES` に 8 つを足し、失敗を確かめる。
- [ ] 道具で 8 つの塊を作り、`css/app.css` に貼る。淡いパレットの手当て（設計書 ③）が足りなければ、道具の側を直して作り直す。
- [ ] `css/graph.css` の明るい塊・暗い塊に名前を足し、`home.js` のテーマカードに 8 つを足す。グラフ・レーダーのテストの一覧にも足す。
- [ ] `node tools/run_tests.mjs theme graph radar` が通ることを確かめ、コミットする。

### Task 4: 目での確認・文書・全体のテスト

**Files:**
- Modify: `README.md`、`CLAUDE.md`

- [ ] 開発サーバー（ワークツリーを配信）で 9 テーマのホーム・ドリル・設定を開き、スクリーンショットを撮って崩れを探す。直したらテストを流し直す。
- [ ] `README.md`（9 → 17 種類）と `CLAUDE.md`（パレットテーマの仕組み）を直す。
- [ ] `node tools/run_tests.mjs` を全部流して通ることを確かめ、コミットする。スクリーンショットを利用者に送る。
