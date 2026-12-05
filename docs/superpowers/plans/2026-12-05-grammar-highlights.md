# 文法解説の蛍光ペン機能 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use sp-subagent-driven-development (recommended) or sp-executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 文法ドリルの解説（`.grammar-exp-text`）に複数色（黄・ピンク・青）の蛍光ペンを引き、問題単位で自動連動する専用ラベルとして絞り込み・一覧閲覧・解き直しができ、Google ドライブ同期およびバックアップで端末間に揃えられるようにする。

**Architecture:** 位置解決・重なり整理・サニタイズ・統合マージ・専用ラベル集計の純粋ロジックを `src/grammar-highlights.js`（`StudyCore` 兼 Node UMD）に置き、保存・同期配線・解説描画・DOM オフセット変換・選択確定・ポップオーバー編集を `js/grammar-highlights.js` に分離する。ラベル一覧・絞り込み・ホーム/復習の UI 統合は既存の `js/labels-ui.js` と `js/grammar-drill.js` に組み込み、設定保存・同期は既存の `RECORD_KEYS` / `BACKUP_FORMAT`（8 へ更新、Drive は 5 維持）の枠組みに乗せる。

**Tech Stack:** Vanilla JavaScript（グローバル共有 `<script>`）、localStorage、Node 標準テスト（`node --test`）、Playwright（Chromium）、pytest（ファイル配線チェック）。

**Spec:** `docs/superpowers/specs/2026-12-05-grammar-highlights-design.md`

## Global Constraints

- 保存キーは `toeic_grammar_highlights_v1`（`GRAMMAR_HIGHLIGHTS_KEY`）。最初のマーカーを引くまで（または復元・同期で書かれるまで）キーを作成しない。
- ペンの色は 3 色 `'y'`（黄）・`'p'`（ピンク）・`'b'`（青）。前回使った色 `state.highlightColor` を記憶し、初期値 `'y'` のときは `settingsSnapshot()` に出力しない。
- 仮想ラベル ID は `'hl:all'`（`🖍 蛍光ペン（すべて）`）・`'hl:y'`（`🟡 蛍光ペン（黄）`）・`'hl:p'`（`🩷 蛍光ペン（ピンク）`）・`'hl:b'`（`🔵 蛍光ペン（青）`）。`hl:all` は常時表示、色別は該当問題が 1 問以上ある色のみ表示（絞り込みシートでは現在 `state.grammarLabel` に選択中の色も表示を維持）。
- 設定画面のラベル管理および演習中の `🏷` ボタン／ピッカーには `hl:*` を出さない。単語側（`vocab`）にも出さない。
- `BACKUP_FORMAT` を `7 → 8` に上げ、`BACKUP_MIGRATIONS[7]` を追加する。`BACKUP_FORMAT_DRIVE = 5` は据え置き、`buildBackup({ forDrive: true })` に `grammarHighlights` を同梱し、無いファイルとの統合では手元を保つ。
- 解説欄の引き方: ペン ON 中（問題切り替えごとに自動 OFF）の選択について、PC マウス（`pointerType === 'mouse'`）は `pointerup` で即時確定、タッチ／非マウス時は `selectionchange` に合わせて選択範囲の下に `[✓ 引く]` ボタンを表示してタップで確定。
- ショートカットは `H` キー単体（修飾キーなし、入力欄外・モーダル/シート閉・文法解説表示中のみ）でペン ON/OFF。`Cmd + H` は奪わない。
- 新規スクリプトは `index.html` と `sw.js` の `ASSETS` の両方に追加し、`sw.js` の `CACHE` を `toeic-drill-v25` に上げる。コードのコメントは日本語、コミットメッセージは英語（`feat:` / `fix:` / `test:` / `docs:`）。

## Review Focus

1. **解説文の誤字修正後にオフセットがズレた状態での再描画**（`expText.slice(s, e) !== t`）→ 前後文脈 `pre + t + post` と元の位置からの近さで再解決し、一致するテキストが見つからなければエラーを出さずスキップする（元データは保持）。→ Task 1 `resolve_highlight_range_handles_edits_duplicates_and_removal`
2. **2 台同時に同じ問題の重なる位置に異なる色で線を引き、Drive 同期で統合した直後の描画** → `buildHighlightSegments` が境界で分割し、`u` が新しい方（同値なら ID 辞書順で後）を優先して、入れ子の `<mark>` を作らない。→ Task 1 `build_highlight_segments_resolves_concurrent_overlaps_without_nesting`
3. **ブラウザ上で選択範囲の片端が `.grammar-exp-text` 外にはみ出たまま引いた／既存の `<mark>` をまたいで引いた** → DOM 範囲を `.grammar-exp-text` にクランプし、既存 `<mark>` の有無に関わらずテキストノード合算オフセットを正しく解決する。→ Task 4 `highlight_clamps_selection_to_exp_text_and_handles_existing_marks`
4. **色別の蛍光ペン（例: `hl:p`）で絞り込み中に最後のピンクを消して 0 問になった後の絞り込みシートとリロード** → `state.grammarLabel` が `'hl:p'` を維持し、絞り込みシートには 0 問でも選択中チップが残って「すべて」に戻せる（リロードでも消えない）。→ Task 3 `clearing_last_highlight_of_filtered_color_keeps_unlockable_filter_chip`
5. **版 7 以前のバックアップや蛍光ペン項目を含まない Drive 同期での復元・取り消し、および未利用時の書き込み** → 旧データ復元・未更新 Drive 同期で手元の蛍光ペンを失わず、未利用時の通常学習では冗長書き込み 0 回を保つ。→ Task 2 `restore_v7_and_drive_without_highlights_keeps_local_and_undo_works`

---

## File Structure

| ファイル | 種別 | 責務 |
|---|---|---|
| `src/grammar-highlights.js` | 新規 | 蛍光ペンデータの検証・位置解決・重なり統合・分割・同期マージ・`hl:*` ラベル集計の純粋ロジック |
| `js/grammar-highlights.js` | 新規 | `toeic_grammar_highlights_v1` の読込・保存・同期リフレッシュ・解説 HTML レンダリング・DOM オフセット変換・ツールバー／`[✓ 引く]`／ポップオーバー UI |
| `tests/unit/grammar-highlights.test.js` | 新規 | `src/grammar-highlights.js` の単体テスト |
| `tests/grammar-highlights-sync.test.js` | 新規 | バックアップ版 8・取り消し・Drive 同期・別タブ反映の Playwright テスト |
| `tests/grammar-highlights-labels.test.js` | 新規 | `hl:*` 専用ラベルの絞り込み・一覧・中身削除・ホーム/復習表示・設定維持の Playwright テスト |
| `tests/grammar-highlights-ui.test.js` | 新規 | 解説ツールバー・マウス即時引き・タッチ確認ボタン・ポップオーバー編集削除・`H` キー・テーマ表示の Playwright テスト |
| `index.html`, `sw.js` | 修正 | スクリプト読み込み順と `ASSETS`・`CACHE` 更新 |
| `js/word-stats.js`, `js/settings.js`, `home.js` | 修正 | `brokenRecordKeys`・`state.highlightColor` 保存復元・`STUDY_CORE_FALLBACK`・画面更新連携 |
| `js/backup-core.js`, `js/backup-io.js`, `js/backup-ui.js` | 修正 | `RECORD_KEYS`・`BACKUP_FORMAT = 8`・`BACKUP_MIGRATIONS[7]`・検証/統合/比較表更新 |
| `js/labels.js`, `js/labels-ui.js`, `js/grammar-drill.js` | 修正 | `hl:*` 専用ラベル統合・解説欄ツールバー出力・`renderGrammarExpHtml` 利用・ペン状態リセット |
| `js/keyboard.js`, `css/app.css`, `css/theme-ios.css` | 修正 | `H`/`Esc` ショートカット、8 テーマ対応蛍光ペン CSS とツールバー/ポップオーバー/確定ボタン CSS |
| `tests/test_port_wiring.py`, `tests/backup-extras.test.js`, `tests/grammar-seen.test.js`, `tests/fixtures/storage-scenario.golden.json` | 修正 | 版 8 および `RECORD_KEYS` 追加に合わせた既存検証テストと golden の更新 |

---

### Task 1: 純粋ロジック `src/grammar-highlights.js` と単体テスト

**Files:**
- Create: `src/grammar-highlights.js`
- Test: `tests/unit/grammar-highlights.test.js`

**Interfaces:**
- Produces（すべて純粋関数・`module.exports` と `StudyCore` の両方に公開）:
  - 定数: `HIGHLIGHT_COLORS = ['y', 'p', 'b']`, `HIGHLIGHT_TEXT_MAX = 1000`, `HIGHLIGHT_CONTEXT_MAX = 12`, `HIGHLIGHT_LABEL_ALL = 'hl:all'`, `HIGHLIGHT_LABEL_BY_COLOR = { y: 'hl:y', p: 'hl:p', b: 'hl:b' }`, `HIGHLIGHT_LABEL_META`
  - `emptyHighlightStore() -> { items: {} }`
  - `isHighlightId(id) -> boolean`（`/^h_[a-z0-9]{6,16}$/`）
  - `isHighlightColor(c) -> boolean`
  - `isHighlightLabelId(id) -> boolean`（`'hl:all' | 'hl:y' | 'hl:p' | 'hl:b'`）
  - `highlightColorOfLabel(labelId) -> 'y' | 'p' | 'b' | null`
  - `sanitizeHighlightStore(raw) -> { data: Store, invalid: number }`
  - `mergeHighlightStores(a, b) -> Store`
  - `clampHighlightStoreTimes(store, now) -> Store`
  - `latestHighlightTime(store) -> number`
  - `resolveHighlightRange(expText, entry) -> [number, number] | null`
  - `buildHighlightSegments(expText, store, qid) -> Array<{ id: string, s: number, e: number, c: string, u: number }>`
  - `addHighlight(store, opts: { qid, s, e, c, expText, now, newId }) -> Store`
  - `updateHighlightColor(store, id, c, now) -> Store`
  - `deleteHighlight(store, id, now) -> Store`
  - `deleteHighlightsForQuestion(store, qid, colorOrNull, now) -> Store`
  - `activeHighlightItems(store, qid?) -> Array<{ id, ...entry }>`
  - `highlightItemKeys(store, labelId, byId?) -> string[]`（`'g:<qid>'` の配列、新しい `u` 順）
  - `activeHighlightLabels(store, byId?, selectedLabelId?) -> Array<{ id, name, color, count }>`
  - `countHighlightItems(store) -> number`

- [ ] **Step 1: 失敗する単体テスト `tests/unit/grammar-highlights.test.js` を書く**

```js
const test = require('node:test');
const assert = require('node:assert');
const H = require('../../src/grammar-highlights.js');

const makeId = (() => {
  let n = 0;
  return () => `h_test${String(++n).padStart(4, '0')}`;
})();

test('empty_store_and_label_helpers', () => {
  assert.deepStrictEqual(H.emptyHighlightStore(), { items: {} });
  assert.strictEqual(H.isHighlightLabelId('hl:all'), true);
  assert.strictEqual(H.isHighlightLabelId('hl:y'), true);
  assert.strictEqual(H.isHighlightLabelId('hl:x'), false);
  assert.strictEqual(H.isHighlightLabelId('default'), false);
  assert.strictEqual(H.highlightColorOfLabel('hl:all'), null);
  assert.strictEqual(H.highlightColorOfLabel('hl:p'), 'p');
});

test('add_highlight_splits_overlap_and_merges_adjacent_same_color', () => {
  const expText = '0123456789abcdefghij';
  let s = H.emptyHighlightStore();
  // [2, 10) を黄で引く
  s = H.addHighlight(s, { qid: 1, s: 2, e: 10, c: 'y', expText, now: 100, newId: makeId });
  // [6, 14) をピンクで上書き → [2, 6) 黄 と [6, 14) ピンク に整理される
  s = H.addHighlight(s, { qid: 1, s: 6, e: 14, c: 'p', expText, now: 200, newId: makeId });
  let segs = H.buildHighlightSegments(expText, s, 1);
  assert.deepStrictEqual(segs.map(x => [x.s, x.e, x.c]), [[2, 6, 'y'], [6, 14, 'p']]);
  assert.strictEqual(H.activeHighlightItems(s, 1).length, 2);

  // [14, 18) を隣接同色のピンクで引く → [6, 18) ピンクに結合
  s = H.addHighlight(s, { qid: 1, s: 14, e: 18, c: 'p', expText, now: 300, newId: makeId });
  segs = H.buildHighlightSegments(expText, s, 1);
  assert.deepStrictEqual(segs.map(x => [x.s, x.e, x.c]), [[2, 6, 'y'], [6, 18, 'p']]);
  assert.strictEqual(H.activeHighlightItems(s, 1).length, 2);
});

test('resolve_highlight_range_handles_edits_duplicates_and_removal', () => {
  const orig = '前置詞 in の後ろと前置詞 in の前に注目します。';
  const start = orig.lastIndexOf('前置詞 in');
  const end = start + '前置詞 in'.length;
  const s = H.addHighlight(H.emptyHighlightStore(), {
    qid: 5, s: start, e: end, c: 'b', expText: orig, now: 100, newId: makeId,
  });
  const item = H.activeHighlightItems(s, 5)[0];

  // 先頭に追記されて位置がずれても、前後文脈と近さから2番目の「前置詞 in」を特定する
  const edited = '【重要】' + orig;
  assert.deepStrictEqual(H.resolveHighlightRange(edited, item), [start + 4, end + 4]);

  // 前後の文字が変わっても本文が残っていれば近いほうを再特定する
  const reworded = '【重要】前置詞 in のうしろと前置詞 in に注目する。';
  const r2 = H.resolveHighlightRange(reworded, item);
  assert.strictEqual(reworded.slice(r2[0], r2[1]), '前置詞 in');
  assert.strictEqual(r2[0], reworded.lastIndexOf('前置詞 in'));

  // 該当テキスト自体が消えたら null（例外にせずスキップ）
  assert.strictEqual(H.resolveHighlightRange('全く別の文章になりました。', item), null);
});

test('build_highlight_segments_resolves_concurrent_overlaps_without_nesting', () => {
  const expText = '0123456789abcdefghij';
  const baseA = H.addHighlight(H.emptyHighlightStore(), {
    qid: 10, s: 2, e: 12, c: 'y', expText, now: 100, newId: () => 'h_aaaaaa',
  });
  const baseB = H.addHighlight(H.emptyHighlightStore(), {
    qid: 10, s: 6, e: 16, c: 'b', expText, now: 200, newId: () => 'h_bbbbbb',
  });
  const merged = H.mergeHighlightStores(baseA, baseB);
  const segs = H.buildHighlightSegments(expText, merged, 10);
  // [2, 6) は h_aaaaaa(y), [6, 16) は新しい u=200 の h_bbbbbb(b) が勝つ
  assert.deepStrictEqual(segs.map(x => [x.s, x.e, x.c, x.id]), [
    [2, 6, 'y', 'h_aaaaaa'],
    [6, 16, 'b', 'h_bbbbbb'],
  ]);
  // 同じ u でも ID が後のものが優先され、区間同士が交差しない
  const sameU = {
    items: {
      h_111111: { qid: 10, s: 0, e: 10, c: 'y', t: expText.slice(0, 10), pre: '', post: '', u: 300 },
      h_222222: { qid: 10, s: 4, e: 8, c: 'p', t: expText.slice(4, 8), pre: '', post: '', u: 300 },
    },
  };
  const segsSame = H.buildHighlightSegments(expText, sameU, 10);
  assert.deepStrictEqual(segsSame.map(x => [x.s, x.e, x.c]), [
    [0, 4, 'y'],
    [4, 8, 'p'],
    [8, 10, 'y'],
  ]);
});

test('merge_respects_tombstone_and_newer_u', () => {
  const expText = 'abcdefghij';
  const a = H.addHighlight(H.emptyHighlightStore(), {
    qid: 1, s: 0, e: 5, c: 'y', expText, now: 100, newId: () => 'h_111111',
  });
  const b = H.deleteHighlight(a, 'h_111111', 200);
  assert.strictEqual(H.activeHighlightItems(H.mergeHighlightStores(a, b)).length, 0);
  assert.strictEqual(H.activeHighlightItems(H.mergeHighlightStores(b, a)).length, 0);

  // 同時刻 u なら deleted が勝つ
  const c = H.updateHighlightColor(a, 'h_111111', 'p', 200);
  assert.strictEqual(H.activeHighlightItems(H.mergeHighlightStores(c, b)).length, 0);
  assert.strictEqual(H.activeHighlightItems(H.mergeHighlightStores(b, c)).length, 0);
});

test('sanitize_and_clamp_and_active_labels', () => {
  const raw = {
    items: {
      h_valid1: { qid: 1001, s: 0, e: 3, c: 'y', t: 'abc', pre: '', post: 'def', u: 5000 },
      h_valid2: { qid: 999999, s: 0, e: 2, c: 'p', t: 'xy', pre: '', post: '', u: 3000 },
      h_bad_id: { qid: 1001, s: 0, e: 2, c: 'y', t: 'ab', pre: '', post: '', u: 10 },
      h_bad_range: { qid: 1001, s: 5, e: 5, c: 'y', t: 'a', pre: '', post: '', u: 10 },
      h_bad_color: { qid: 1001, s: 0, e: 2, c: 'z', t: 'ab', pre: '', post: '', u: 10 },
      h_bad_t: { qid: 1001, s: 0, e: 2, c: 'y', t: '', pre: '', post: '', u: 10 },
      h_bad_pre: { qid: 1001, s: 0, e: 2, c: 'y', t: 'ab', pre: 'x'.repeat(13), post: '', u: 10 },
    },
  };
  const s = H.sanitizeHighlightStore(raw);
  assert.deepStrictEqual(Object.keys(s.data.items), ['h_valid1', 'h_valid2']);
  assert.strictEqual(s.invalid, 5);
  assert.strictEqual(H.latestHighlightTime(s.data), 5000);
  assert.strictEqual(H.latestHighlightTime(H.clampHighlightStoreTimes(s.data, 4000)), 4000);

  // byId に存在する問題（1001）だけを数え、0 問の色（p, b）は出さない（ただし selected が 'hl:p' なら維持）
  const byId = new Map([[1001, { id: 1001 }]]);
  assert.deepStrictEqual(H.highlightItemKeys(s.data, 'hl:all', byId), ['g:1001']);
  assert.deepStrictEqual(H.activeHighlightLabels(s.data, byId).map(l => [l.id, l.count]), [
    ['hl:all', 1],
    ['hl:y', 1],
  ]);
  assert.deepStrictEqual(H.activeHighlightLabels(s.data, byId, 'hl:p').map(l => [l.id, l.count]), [
    ['hl:all', 1],
    ['hl:y', 1],
    ['hl:p', 0],
  ]);

  // deleteHighlightsForQuestion は対象色または全色を削除し、deleted 印を残す
  const afterDelY = H.deleteHighlightsForQuestion(s.data, 1001, 'y', 6000);
  assert.strictEqual(H.countHighlightItems(afterDelY), 1);
  assert.strictEqual(afterDelY.items.h_valid1.deleted, true);
});
```

- [ ] **Step 2: テストを実行して失敗することを確認する**

Run: `node --test tests/unit/grammar-highlights.test.js`
Expected: FAIL (`Cannot find module '../../src/grammar-highlights.js'`)

- [ ] **Step 3: `src/grammar-highlights.js` を実装する**

```js
// 文法解説の蛍光ペン機能の純粋ロジック（DOM にも localStorage にも触れない）。
// 記録の形: { items: { ID: { qid, s, e, c, t, pre, post, u, deleted? } } }
// 削除は deleted: true として残し、Google ドライブ同期・統合で復活させない。
// 関数はすべて引数を書き換えず、新しいオブジェクトを返す。
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root.StudyCore = root.StudyCore || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  const HIGHLIGHT_COLORS = ['y', 'p', 'b'];
  const HIGHLIGHT_ID_RE = /^h_[a-z0-9]{6,16}$/;
  const HIGHLIGHT_TEXT_MAX = 1000;
  const HIGHLIGHT_CONTEXT_MAX = 12;

  const HIGHLIGHT_LABEL_ALL = 'hl:all';
  const HIGHLIGHT_LABEL_BY_COLOR = { y: 'hl:y', p: 'hl:p', b: 'hl:b' };
  const HIGHLIGHT_LABEL_META = {
    'hl:all': { id: 'hl:all', name: '🖍 蛍光ペン（すべて）', color: null },
    'hl:y': { id: 'hl:y', name: '🟡 蛍光ペン（黄）', color: 'y' },
    'hl:p': { id: 'hl:p', name: '🩷 蛍光ペン（ピンク）', color: 'p' },
    'hl:b': { id: 'hl:b', name: '🔵 蛍光ペン（青）', color: 'b' },
  };
  const HIGHLIGHT_LABEL_ORDER = ['hl:all', 'hl:y', 'hl:p', 'hl:b'];

  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const isTime = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const isQid = v => Number.isInteger(v) && v > 0 && v <= 999999999;

  function emptyHighlightStore() {
    return { items: {} };
  }

  function isHighlightId(id) {
    return typeof id === 'string' && HIGHLIGHT_ID_RE.test(id);
  }

  function isHighlightColor(c) {
    return HIGHLIGHT_COLORS.includes(c);
  }

  function isHighlightLabelId(id) {
    return typeof id === 'string' && Object.prototype.hasOwnProperty.call(HIGHLIGHT_LABEL_META, id);
  }

  function highlightColorOfLabel(labelId) {
    return isHighlightLabelId(labelId) ? HIGHLIGHT_LABEL_META[labelId].color : null;
  }

  function sanitizeHighlightStore(raw) {
    const data = { items: {} };
    if (!isObj(raw)) return { data, invalid: raw == null ? 0 : 1 };
    let invalid = 0;
    if (isObj(raw.items)) {
      Object.entries(raw.items).forEach(([id, it]) => {
        const ok = isHighlightId(id)
          && isObj(it)
          && isQid(it.qid)
          && Number.isInteger(it.s) && Number.isInteger(it.e) && it.s >= 0 && it.s < it.e
          && isHighlightColor(it.c)
          && typeof it.t === 'string' && it.t.length >= 1 && it.t.length <= HIGHLIGHT_TEXT_MAX
          && typeof it.pre === 'string' && it.pre.length <= HIGHLIGHT_CONTEXT_MAX
          && typeof it.post === 'string' && it.post.length <= HIGHLIGHT_CONTEXT_MAX
          && isTime(it.u)
          && (it.deleted === undefined || it.deleted === true);
        if (!ok) { invalid++; return; }
        data.items[id] = {
          qid: it.qid, s: it.s, e: it.e, c: it.c,
          t: it.t, pre: it.pre, post: it.post, u: it.u,
          ...(it.deleted ? { deleted: true } : {}),
        };
      });
    } else if (raw.items !== undefined) {
      invalid++;
    }
    return { data, invalid };
  }

  // u が新しい方を採る。同じ u なら deleted: true（消した方）を優先する
  const newerItem = (x, y) => (!x ? y : !y ? x : x.u !== y.u ? (x.u > y.u ? x : y) : (y.deleted ? y : x));

  function mergeHighlightStores(a, b) {
    const out = {};
    const ia = (a && a.items) || {};
    const ib = (b && b.items) || {};
    new Set([...Object.keys(ia), ...Object.keys(ib)]).forEach(id => {
      out[id] = { ...newerItem(ia[id], ib[id]) };
    });
    return { items: out };
  }

  function clampHighlightStoreTimes(store, now) {
    const items = {};
    Object.entries((store && store.items) || {}).forEach(([id, it]) => {
      items[id] = { ...it, u: Math.min(it.u, now) };
    });
    return { items };
  }

  function latestHighlightTime(store) {
    let latest = 0;
    Object.values((store && store.items) || {}).forEach(it => {
      if (it && Number.isFinite(it.u) && it.u > latest) latest = it.u;
    });
    return latest;
  }

  function findNearestMatch(text, needle, targetPos) {
    if (!needle) return -1;
    let best = -1;
    let bestDist = Infinity;
    let idx = text.indexOf(needle);
    while (idx !== -1) {
      const dist = Math.abs(idx - targetPos);
      if (dist < bestDist) {
        best = idx;
        bestDist = dist;
      }
      idx = text.indexOf(needle, idx + 1);
    }
    return best;
  }

  // 解説文が編集されていても元の文脈や文字列一致から範囲を再特定する。見失ったら null
  function resolveHighlightRange(expText, entry) {
    if (typeof expText !== 'string' || !expText || !entry || entry.deleted) return null;
    if (entry.s >= 0 && entry.e <= expText.length && expText.slice(entry.s, entry.e) === entry.t) {
      return [entry.s, entry.e];
    }
    const ctx = (entry.pre || '') + entry.t + (entry.post || '');
    if (entry.pre || entry.post) {
      const targetCtxStart = Math.max(0, entry.s - (entry.pre || '').length);
      const ctxIdx = findNearestMatch(expText, ctx, targetCtxStart);
      if (ctxIdx !== -1) {
        const s = ctxIdx + (entry.pre || '').length;
        return [s, s + entry.t.length];
      }
    }
    const tIdx = findNearestMatch(expText, entry.t, entry.s);
    if (tIdx !== -1) return [tIdx, tIdx + entry.t.length];
    return null;
  }

  function activeHighlightItems(store, qid) {
    return Object.entries((store && store.items) || {})
      .filter(([, it]) => it && !it.deleted && (qid == null || it.qid === qid))
      .map(([id, it]) => ({ id, ...it }));
  }

  // 指定問題に対する重なりなしの描画区間リスト（開始昇順）。
  // 同期直後などに重なりが残っていても u が新しい方（同値なら ID 後順）で上書きし、入れ子を作らない
  function buildHighlightSegments(expText, store, qid) {
    if (typeof expText !== 'string' || !expText) return [];
    const resolved = [];
    activeHighlightItems(store, qid).forEach(it => {
      const range = resolveHighlightRange(expText, it);
      if (!range || range[0] >= range[1]) return;
      resolved.push({ id: it.id, s: range[0], e: range[1], c: it.c, u: it.u });
    });
    if (resolved.length === 0) return [];

    const points = new Set();
    resolved.forEach(r => { points.add(r.s); points.add(r.e); });
    const sortedPoints = [...points].sort((a, b) => a - b);

    const out = [];
    for (let i = 0; i < sortedPoints.length - 1; i++) {
      const a = sortedPoints[i];
      const b = sortedPoints[i + 1];
      if (a >= b) continue;
      let winner = null;
      for (const r of resolved) {
        if (r.s <= a && r.e >= b) {
          if (!winner || r.u > winner.u || (r.u === winner.u && r.id > winner.id)) winner = r;
        }
      }
      if (!winner) continue;
      const prev = out[out.length - 1];
      if (prev && prev.e === a && prev.id === winner.id) {
        prev.e = b;
      } else {
        out.push({ id: winner.id, s: a, e: b, c: winner.c, u: winner.u });
      }
    }
    return out;
  }

  function makeEntry(qid, s, e, c, expText, now) {
    return {
      qid,
      s,
      e,
      c,
      t: expText.slice(s, e),
      pre: expText.slice(Math.max(0, s - HIGHLIGHT_CONTEXT_MAX), s),
      post: expText.slice(e, Math.min(expText.length, e + HIGHLIGHT_CONTEXT_MAX)),
      u: now,
    };
  }

  // 新しいマーカーを追加する。同一 qid 内の交差・同色隣接は古いものを deleted にして切り抜き/結合する
  function addHighlight(store, { qid, s, e, c, expText, now, newId }) {
    if (!isQid(qid) || !isHighlightColor(c) || typeof expText !== 'string') return store;
    const cs = Math.max(0, Math.min(s, expText.length));
    const ce = Math.max(0, Math.min(e, expText.length));
    if (!Number.isInteger(cs) || !Number.isInteger(ce) || cs >= ce || ce - cs > HIGHLIGHT_TEXT_MAX) return store;

    const items = { ...((store && store.items) || {}) };
    let nextS = cs;
    let nextE = ce;
    const remnants = [];

    activeHighlightItems(store, qid).forEach(it => {
      const range = resolveHighlightRange(expText, it);
      if (!range) return;
      const [os, oe] = range;
      const overlaps = os < ce && oe > cs;
      const touchesSameColor = it.c === c && (oe === cs || os === ce);
      if (!overlaps && !touchesSameColor) return;

      items[it.id] = { ...items[it.id], deleted: true, u: now };
      if (it.c === c) {
        nextS = Math.min(nextS, os);
        nextE = Math.max(nextE, oe);
      } else {
        if (os < cs) remnants.push({ s: os, e: cs, c: it.c });
        if (oe > ce) remnants.push({ s: ce, e: oe, c: it.c });
      }
    });

    remnants.forEach(r => {
      items[newId()] = makeEntry(qid, r.s, r.e, r.c, expText, now);
    });

    if (nextE - nextS > HIGHLIGHT_TEXT_MAX) {
      nextS = cs;
      nextE = ce;
    }
    items[newId()] = makeEntry(qid, nextS, nextE, c, expText, now);
    return { items };
  }

  function updateHighlightColor(store, id, c, now) {
    const cur = store && store.items && store.items[id];
    if (!cur || cur.deleted || !isHighlightColor(c) || cur.c === c) return store;
    return { items: { ...store.items, [id]: { ...cur, c, u: now } } };
  }

  function deleteHighlight(store, id, now) {
    const cur = store && store.items && store.items[id];
    if (!cur || cur.deleted) return store;
    return { items: { ...store.items, [id]: { ...cur, deleted: true, u: now } } };
  }

  function deleteHighlightsForQuestion(store, qid, colorOrNull, now) {
    const items = { ...((store && store.items) || {}) };
    let changed = false;
    Object.entries(items).forEach(([id, it]) => {
      if (!it || it.deleted || it.qid !== qid) return;
      if (colorOrNull && it.c !== colorOrNull) return;
      items[id] = { ...it, deleted: true, u: now };
      changed = true;
    });
    return changed ? { items } : store;
  }

  function highlightItemKeys(store, labelId, byId) {
    if (!isHighlightLabelId(labelId)) return [];
    const targetColor = highlightColorOfLabel(labelId);
    const latestByQid = new Map();
    Object.values((store && store.items) || {}).forEach(it => {
      if (!it || it.deleted) return;
      if (targetColor && it.c !== targetColor) return;
      if (byId && !byId.has(it.qid)) return;
      const prev = latestByQid.get(it.qid) || -1;
      if (it.u > prev) latestByQid.set(it.qid, it.u);
    });
    return [...latestByQid.entries()]
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .map(([qid]) => `g:${qid}`);
  }

  function activeHighlightLabels(store, byId, selectedLabelId) {
    const out = [];
    HIGHLIGHT_LABEL_ORDER.forEach(id => {
      const meta = HIGHLIGHT_LABEL_META[id];
      const count = highlightItemKeys(store, id, byId).length;
      if (id === HIGHLIGHT_LABEL_ALL || count > 0 || selectedLabelId === id) {
        out.push({ id: meta.id, name: meta.name, color: meta.color, count });
      }
    });
    return out;
  }

  function countHighlightItems(store) {
    let n = 0;
    Object.values((store && store.items) || {}).forEach(it => {
      if (it && !it.deleted) n++;
    });
    return n;
  }

  return {
    HIGHLIGHT_COLORS,
    HIGHLIGHT_TEXT_MAX,
    HIGHLIGHT_CONTEXT_MAX,
    HIGHLIGHT_LABEL_ALL,
    HIGHLIGHT_LABEL_BY_COLOR,
    HIGHLIGHT_LABEL_META,
    emptyHighlightStore,
    isHighlightId,
    isHighlightColor,
    isHighlightLabelId,
    highlightColorOfLabel,
    sanitizeHighlightStore,
    mergeHighlightStores,
    clampHighlightStoreTimes,
    latestHighlightTime,
    resolveHighlightRange,
    buildHighlightSegments,
    addHighlight,
    updateHighlightColor,
    deleteHighlight,
    deleteHighlightsForQuestion,
    activeHighlightItems,
    highlightItemKeys,
    activeHighlightLabels,
    countHighlightItems,
  };
});
```

- [ ] **Step 4: テストを実行して通ることを確認する**

Run: `node --test tests/unit/grammar-highlights.test.js`
Expected: PASS (6/6)

- [ ] **Step 5: コミットする**

```bash
git add src/grammar-highlights.js tests/unit/grammar-highlights.test.js
git commit -m "feat(highlights): add pure highlight store, range resolver, and label logic"
```

---

### Task 2: 記録保存・バックアップ版 8・Google ドライブ同期・別タブ同期の配線

**Files:**
- Create: `js/grammar-highlights.js`
- Modify: `index.html:284-290`
- Modify: `sw.js:4,16-51`
- Modify: `js/word-stats.js:235-238,285-290`
- Modify: `js/settings.js:28-31,77-80`
- Modify: `js/backup-core.js:6-9,66-86,176-216`
- Modify: `js/backup-io.js:6-17,101-110,199-251,366-396,451-476`
- Modify: `js/backup-ui.js:16-70,128-134,172-180`
- Modify: `home.js:6-51`
- Modify: `tests/test_port_wiring.py:30-45`, `tests/backup-extras.test.js:89,109`, `tests/grammar-seen.test.js:192,500`, `tests/fixtures/storage-scenario.golden.json`
- Test: `tests/grammar-highlights-sync.test.js`

**Interfaces:**
- Consumes: `StudyCore`（Task 1 の関数群）
- Produces（`js/grammar-highlights.js` がグローバルに公開）:
  - `GRAMMAR_HIGHLIGHTS_KEY = 'toeic_grammar_highlights_v1'`
  - `state.grammarHighlights`
  - `loadGrammarHighlights() -> Store`
  - `saveGrammarHighlights() -> void`
  - `newHighlightId() -> string`
  - `applyHighlightChange(nextStore) -> void`
  - `renderGrammarExpHtml(ex) -> string`
  - `refreshHighlightViews() -> void`

- [ ] **Step 1: テスト `tests/grammar-highlights-sync.test.js` を作成し、版数テストを更新する**

`tests/grammar-highlights-sync.test.js`:

```js
// 文法解説の蛍光ペンの保存・バックアップ（版8）・統合復元・取り消し・Drive同期・別タブ反映の検証。
// 実行: NODE_PATH=$(npm root -g) node tests/grammar-highlights-sync.test.js
const assert = require('assert');
const { test, withPage, openPage, run } = require('./labels-harness.cjs');

const addHl = (page, qid, s, e, c = 'y') => page.evaluate(([id, start, end, color]) => {
  const ex = GRAMMAR_BY_ID.get(id);
  const next = StudyCore.addHighlight(state.grammarHighlights, {
    qid: id, s: start, e: end, c: color, expText: ex.exp, now: Date.now(), newId: newHighlightId,
  });
  applyHighlightChange(next);
}, [qid, s, e, c]);

const hlCount = (page, qid) => page.evaluate(id => StudyCore.activeHighlightItems(state.grammarHighlights, id).length, qid);

async function restore(page, backup, mode) {
  return page.evaluate(([text, m]) => {
    backupView = { step: 'confirm', pending: parseBackup(text), restoreMode: m, fileName: 'test.json' };
    runRestore();
    return backupView.error || null;
  }, [JSON.stringify(backup), mode]);
}

test('highlights_not_written_until_used_and_survive_reload', () => withPage({}, async page => {
  assert.strictEqual(await page.evaluate(() => localStorage.getItem(GRAMMAR_HIGHLIGHTS_KEY)), null);
  await addHl(page, 1001, 0, 5, 'p');
  assert.notStrictEqual(await page.evaluate(() => localStorage.getItem(GRAMMAR_HIGHLIGHTS_KEY)), null);
  await page.reload();
  assert.strictEqual(await hlCount(page, 1001), 1);
  assert.strictEqual(await page.evaluate(() => StudyCore.activeHighlightItems(state.grammarHighlights, 1001)[0].c), 'p');
}));

test('backup_file_is_format_8_and_drive_stays_format_5', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 4, 'b');
  const r = await page.evaluate(() => ({ file: buildBackup(), drive: buildBackup({ forDrive: true }) }));
  assert.strictEqual(r.file.format, 8);
  assert.strictEqual(StudyCore.countHighlightItems(r.file.data.grammarHighlights), 1);
  assert.strictEqual(r.drive.format, 5);
  assert.strictEqual(StudyCore.countHighlightItems(r.drive.data.grammarHighlights), 1);
}));

test('restore_v7_and_drive_without_highlights_keeps_local_and_undo_works', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 5, 'y');
  const v7 = await page.evaluate(() => {
    const b = buildBackup();
    delete b.data.grammarHighlights;
    b.format = 7;
    return b;
  });
  assert.strictEqual(await restore(page, v7, 'overwrite'), null);
  assert.strictEqual(await hlCount(page, 1001), 1);

  const merged = await page.evaluate(() => {
    const remote = parseBackup(JSON.stringify((b => { delete b.data.grammarHighlights; return b; })(buildBackup({ forDrive: true })))).records;
    return mergeBackupRecords(getCurrentLocalRecords(), remote).grammarHighlights;
  });
  assert.strictEqual(StudyCore.activeHighlightItems(merged, 1001).length, 1);

  // 版 8 導入前の undo 記録でも取り消し可能で、その間に付けた蛍光ペンを消さない
  const undoRes = await page.evaluate(() => {
    const records = Object.fromEntries(RECORD_STORAGE_KEYS.filter(k => k !== GRAMMAR_HIGHLIGHTS_KEY).map(k => [k, localStorage.getItem(k)]));
    localStorage.setItem(BACKUP_UNDO_KEY, JSON.stringify({ savedAt: Date.now(), records }));
    const ok = !!loadUndo();
    runUndo();
    return { ok, err: backupView.error || null, n: StudyCore.activeHighlightItems(state.grammarHighlights, 1001).length };
  });
  assert.deepStrictEqual(undoRes, { ok: true, err: null, n: 1 });
}));

test('merge_restore_combines_highlights_and_respects_deletion', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 5, 'y');
  const otherFile = await page.evaluate(() => {
    const b = buildBackup();
    const id = Object.keys(b.data.grammarHighlights.items)[0];
    b.data.grammarHighlights = StudyCore.deleteHighlight(b.data.grammarHighlights, id, Date.now() + 500);
    const ex2 = GRAMMAR_BY_ID.get(1002);
    b.data.grammarHighlights = StudyCore.addHighlight(b.data.grammarHighlights, {
      qid: 1002, s: 0, e: 4, c: 'p', expText: ex2.exp, now: Date.now() + 500, newId: () => 'h_remote01',
    });
    return b;
  });
  assert.strictEqual(await restore(page, otherFile, 'merge'), null);
  assert.strictEqual(await hlCount(page, 1001), 0);
  assert.strictEqual(await hlCount(page, 1002), 1);
}));

test('broken_highlights_record_is_kept_aside', () => withPage({ toeic_grammar_highlights_v1: '{broken' }, async page => {
  const r = await page.evaluate(() => ({
    kept: localStorage.getItem('toeic_grammar_highlights_v1.broken'),
    n: StudyCore.countHighlightItems(state.grammarHighlights),
  }));
  assert.strictEqual(r.kept, '{broken');
  assert.strictEqual(r.n, 0);
}));

test('other_tab_highlight_change_is_picked_up', () => withPage({}, async (page, context) => {
  const other = await openPage(context);
  await addHl(other, 1001, 0, 4, 'b');
  await page.waitForFunction(() => StudyCore.countHighlightItems(state.grammarHighlights) === 1, null, { timeout: 5000 });
}));

test('parse_rejects_bad_highlights_and_tracks_future_time', () => withPage({}, async page => {
  const bad = await page.evaluate(() => {
    const b = buildBackup();
    b.data.grammarHighlights = [];
    return parseBackup(JSON.stringify(b));
  });
  assert.strictEqual(bad.ok, false);
  assert(/蛍光ペン/.test(bad.error), bad.error);

  const futureCheck = await page.evaluate(() => {
    const future = Date.now() + 24 * 3600 * 1000;
    const ex = GRAMMAR_BY_ID.get(1001);
    const b = buildBackup();
    b.data.grammarHighlights = StudyCore.addHighlight(StudyCore.emptyHighlightStore(), {
      qid: 1001, s: 0, e: 3, c: 'y', expText: ex.exp, now: future, newId: () => 'h_future01',
    });
    const p = parseBackup(JSON.stringify(b));
    return { future, clamped: p.records.grammarHighlights.items.h_future01.u, latest: p.latestTime, now: Date.now() };
  });
  assert(futureCheck.clamped <= futureCheck.now);
  assert.strictEqual(futureCheck.latest, futureCheck.future);
}));

run();
```

既存版数チェックの更新：
- `tests/test_port_wiring.py`（30-41行）：
```python
def test_backup_format_8_is_wired_and_drive_is_untouched():
    assert "const BACKUP_FORMAT = 8;" in HTML
    assert "const EXTRA_KEYS = {" in HTML
    assert "const LOCAL_BACKUP_KEYS =" in HTML
    # Drive 同期の対象（RECORD_KEYS）に日別記録・表示設定は入れない。ラベルと蛍光ペンは入れる（端末どうしでそろえる）
    start = HTML.index("const RECORD_KEYS = {")
    end = HTML.index("};", start)
    block = HTML[start:end]
    assert "toeic_prefs_v1" not in block
    assert "toeic_daily_activity_v1" not in block
    assert "labels: LABELS_KEY" in block
    assert "grammarHighlights: GRAMMAR_HIGHLIGHTS_KEY" in block
```
- `tests/backup-extras.test.js`（89行目 `8`、109行目 `format: 9`）
- `tests/grammar-seen.test.js`（192行目 `8`、500行目 `8`）

- [ ] **Step 2: テストを実行して失敗することを確認する**

Run: `NODE_PATH=$(npm root -g) node tests/grammar-highlights-sync.test.js`
Expected: FAIL (`GRAMMAR_HIGHLIGHTS_KEY is not defined`)

- [ ] **Step 3: 基礎スクリプトと同期配線を実装する**

1. Create `js/grammar-highlights.js`:
```js
// ==================== 文法解説の蛍光ペン機能（保存・描画・操作） ====================
// 解説文（.grammar-exp-text）に複数色の蛍光ペンを引き、問題ごとのラベル検索と同期ができるようにする。
// 前提: src/grammar-highlights.js（StudyCore）と js/word-stats.js（state）のあとに読み込む。
const GRAMMAR_HIGHLIGHTS_KEY = 'toeic_grammar_highlights_v1';

function loadGrammarHighlights() {
  const raw = loadJSON(GRAMMAR_HIGHLIGHTS_KEY, null);
  return raw === null ? StudyCore.emptyHighlightStore() : StudyCore.sanitizeHighlightStore(raw).data;
}

function saveGrammarHighlights() {
  saveJSON(GRAMMAR_HIGHLIGHTS_KEY, state.grammarHighlights);
}

// 2 台で同時に作っても重ならないランダム ID
function newHighlightId() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  return 'h_' + Array.from(bytes, b => chars[b % chars.length]).join('');
}

// 解説 HTML を描画する（保存済みの蛍光ペンがあれば <mark> で囲む）
function renderGrammarExpHtml(ex) {
  const text = (ex && ex.exp) || '';
  if (!text) return '';
  const segs = StudyCore.buildHighlightSegments(text, state.grammarHighlights, ex.id);
  if (!segs.length) return escapeHtml(text);
  let out = '';
  let pos = 0;
  segs.forEach(seg => {
    if (seg.s > pos) out += escapeHtml(text.slice(pos, seg.s));
    out += `<mark class="grammar-hl grammar-hl-${escapeHtml(seg.c)}" data-hl-id="${escapeHtml(seg.id)}" data-hl-color="${escapeHtml(seg.c)}">${escapeHtml(text.slice(seg.s, seg.e))}</mark>`;
    pos = seg.e;
  });
  if (pos < text.length) out += escapeHtml(text.slice(pos));
  return out;
}

function refreshGrammarExpHighlights() {
  const box = document.getElementById('grammar-exp-box');
  if (!box) return;
  const qid = Number(box.dataset.hlQid);
  if (!qid) return;
  const ex = GRAMMAR_BY_ID.get(qid);
  const el = box.querySelector('.grammar-exp-text');
  if (ex && el) el.innerHTML = renderGrammarExpHtml(ex);
}

function refreshHighlightViews() {
  refreshGrammarExpHighlights();
  if (typeof renderLabelFilterChip === 'function') renderLabelFilterChip();
  if (typeof refreshLabelSummaries === 'function') refreshLabelSummaries();
  if (typeof isSheetOpen === 'function' && isSheetOpen() && typeof activeSheetRender === 'function' && typeof renderLabelList === 'function' && activeSheetRender === renderLabelList) {
    renderLabelList();
  }
}

function applyHighlightChange(nextStore) {
  state.grammarHighlights = nextStore;
  saveGrammarHighlights();
  refreshHighlightViews();
}

state.grammarHighlights = loadGrammarHighlights();
```

2. `index.html`（284行と289行の後）:
```html
<script src="src/grammar-filter.js"></script>
<script src="src/grammar-highlights.js"></script>
...
<script src="js/labels.js"></script>
<script src="js/grammar-highlights.js"></script>
```
3. `sw.js`: `CACHE = 'toeic-drill-v25'`、および `ASSETS` に `'js/grammar-highlights.js'` と `'src/grammar-highlights.js'` を追加。
4. `js/word-stats.js`:
   - `keepBrokenRecords()` 内（236行 `['toeic_labels_v1', false],` の後ろ）に `['toeic_grammar_highlights_v1', false],` を追加。
   - `state` 内（288行付近）に `highlightColor: 'y',` を追加。
5. `js/settings.js`:
   - `settingsSnapshot()`（29行付近）:
     ```js
     ['vocabOrder', 'grammarOrder'].forEach(k => { if (state[k] === 'book') snapshot[k] = 'book'; });
     if (state.highlightColor && state.highlightColor !== 'y') snapshot.highlightColor = state.highlightColor;
     ```
   - `restoreSettings()`（80行付近）:
     ```js
     const hlColors = (typeof StudyCore !== 'undefined' && Array.isArray(StudyCore.HIGHLIGHT_COLORS)) ? StudyCore.HIGHLIGHT_COLORS : ['y', 'p', 'b'];
     state.highlightColor = pick(saved.highlightColor, hlColors, 'y');
     ```
6. `js/backup-core.js`:
   - `BACKUP_FORMAT = 8`、`BACKUP_MIGRATIONS[7] = backup => ({ ...backup, format: 8 })`
   - `RECORD_KEYS` に `grammarHighlights: GRAMMAR_HIGHLIGHTS_KEY,`
   - `getCurrentLocalRecords()` に `grammarHighlights: state.grammarHighlights,`
   - `mergeBackupRecords()` 戻り値に:
     ```js
     grammarHighlights: remoteRec.grammarHighlights === undefined
       ? localRec.grammarHighlights
       : StudyCore.mergeHighlightStores(localRec.grammarHighlights, remoteRec.grammarHighlights),
     ```
7. `js/backup-io.js`:
   - `buildBackup` の `data` に `grammarHighlights: state.grammarHighlights,`
   - `latestRecordTime` に `if (isPlainObject(d.grammarHighlights)) see(StudyCore.latestHighlightTime(d.grammarHighlights));`
   - `parseBackup`:
     ```js
     if (d.grammarHighlights !== undefined && !isPlainObject(d.grammarHighlights)) return fail('蛍光ペンの記録の形が正しくありません。');
     // ...
     const grammarHighlights = d.grammarHighlights === undefined ? null : StudyCore.sanitizeHighlightStore(d.grammarHighlights);
     // records 内:
     grammarHighlights: grammarHighlights ? StudyCore.clampHighlightStoreTimes(grammarHighlights.data, Date.now()) : undefined,
     // invalid 合算:
     + (grammarHighlights ? grammarHighlights.invalid : 0)
     ```
   - `reloadRecordsFromStorage`: `state.grammarHighlights = loadGrammarHighlights();` と `if (typeof refreshHighlightViews === 'function') refreshHighlightViews();`
   - `loadUndo` / `runUndo`:
     ```js
     // loadUndo:
     const valid = RECORD_STORAGE_KEYS.every(k => undo.records[k] === null || typeof undo.records[k] === 'string'
       || ((k === GRAMMAR_SEEN_KEY || k === WEAK_DELETED_KEY || k === LABELS_KEY || k === GRAMMAR_HIGHLIGHTS_KEY) && undo.records[k] === undefined));
     // runUndo:
     const restoreKeys = [...RECORD_STORAGE_KEYS.filter(k => (k !== LABELS_KEY && k !== GRAMMAR_HIGHLIGHTS_KEY) || undo.records[k] !== undefined),
       ...EXTRA_STORAGE_KEYS.filter(k => undo.records[k] !== undefined)];
     ```
8. `js/backup-ui.js`:
   - `currentCounts()`: `highlights: StudyCore.countHighlightItems(state.grammarHighlights),`
   - `countsFromRaw(records)`:
     ```js
     const hl = parse(records[RECORD_KEYS.grammarHighlights]);
     // 戻り値:
     highlights: isPlainObject(hl) ? StudyCore.countHighlightItems(hl) : 0,
     ```
   - `backupConfirmHtml` の `fileCounts`: `highlights: r.grammarHighlights ? StudyCore.countHighlightItems(r.grammarHighlights) : 0,`
   - `compareTable`: `<tr><td>文法の蛍光ペン</td><td>${left.highlights || 0}箇所</td><td>${right.highlights || 0}箇所</td></tr>`
   - `backupHomeHtml` テーブル: `<tr><td>文法の蛍光ペン</td><td>${c.highlights}箇所</td></tr>`
9. `home.js` (`STUDY_CORE_FALLBACK`):
   ```js
   HIGHLIGHT_COLORS: ['y', 'p', 'b'],
   isHighlightLabelId: () => false,
   highlightColorOfLabel: () => null,
   buildHighlightSegments: () => [],
   activeHighlightLabels: () => [],
   highlightItemKeys: () => [],
   countHighlightItems: () => 0,
   sanitizeHighlightStore: () => { throw new Error('src/grammar-highlights.js を読み込めていません'); },
   mergeHighlightStores: () => { throw new Error('src/grammar-highlights.js を読み込めていません'); },
   ```

- [ ] **Step 4: 同期関連テストとゴールデン更新・検証を実行する**

Run: `NODE_PATH=$(npm root -g) node tests/grammar-highlights-sync.test.js`
Expected: PASS

Run: `node tools/run_tests.mjs backup-extras grammar-seen labels-sync test_file_lists test_port_wiring`
Expected: PASS

Run: `UPDATE_GOLDEN=1 NODE_PATH=$(npm root -g) node --test tests/storage-writes.test.js && git diff tests/fixtures/storage-scenario.golden.json && NODE_PATH=$(npm root -g) node --test tests/storage-writes.test.js`
Expected: PASS（差分が `toeic_grammar_highlights_v1` 追加と `format: 8` 等の意図された内容のみであること）

- [ ] **Step 5: コミットする**

```bash
git add js/grammar-highlights.js index.html sw.js js/word-stats.js js/settings.js js/backup-core.js js/backup-io.js js/backup-ui.js home.js tests/grammar-highlights-sync.test.js tests/test_port_wiring.py tests/backup-extras.test.js tests/grammar-seen.test.js tests/fixtures/storage-scenario.golden.json
git commit -m "feat(highlights): wire storage, backup v8, Drive sync, and cross-tab reload"
```

---

### Task 3: 「🖍 蛍光ペン」専用ラベル統合（絞り込み・一覧・ホーム/復習・出題）

**Files:**
- Modify: `js/labels.js:29-40`
- Modify: `js/settings.js:77-80`
- Modify: `js/grammar-drill.js:178-194,339-349`
- Modify: `js/labels-ui.js:194-275,297-316,337-366,527-569`
- Test: `tests/grammar-highlights-labels.test.js`

**Interfaces:**
- Consumes: `StudyCore.isHighlightLabelId`, `StudyCore.activeHighlightLabels`, `StudyCore.highlightItemKeys`, `StudyCore.highlightColorOfLabel`, `StudyCore.deleteHighlightsForQuestion`, `renderGrammarExpHtml`, `applyHighlightChange`
- Produces: `filteredGrammar()`, 絞り込みチップ・ラベル一覧・中身・ホーム/復習サマリーでの `hl:*` サポート

- [ ] **Step 1: ラベル統合テスト `tests/grammar-highlights-labels.test.js` を書く**

```js
// 「🖍 蛍光ペン」専用ラベル（絞り込み・一覧・解説内表示・削除・ホーム/復習・設定復元）の検証。
// 実行: NODE_PATH=$(npm root -g) node tests/grammar-highlights-labels.test.js
const assert = require('assert');
const { test, withPage, run } = require('./labels-harness.cjs');

const addHl = (page, qid, s, e, c = 'y') => page.evaluate(([id, start, end, color]) => {
  const ex = GRAMMAR_BY_ID.get(id);
  applyHighlightChange(StudyCore.addHighlight(state.grammarHighlights, {
    qid: id, s: start, e: end, c: color, expText: ex.exp, now: Date.now(), newId: newHighlightId,
  }));
}, [qid, s, e, c]);

const poolIds = page => page.evaluate(() => state.grammarPool.map(e => e.id).sort((a, b) => a - b));

test('highlight_labels_absent_from_settings_picker_and_vocab', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 5, 'y');
  await page.evaluate(() => switchAppPage('settings'));
  const secText = await page.textContent('#label-settings-section');
  assert(!secText.includes('蛍光ペン'), secText);

  await page.evaluate(() => { switchAppPage('practice'); setApp('vocab'); applyFilters(); });
  await page.evaluate(() => openFilterSheet());
  assert.strictEqual(await page.locator('#label-filter-chip [data-label-filter^="hl:"]').count(), 0);
  await page.evaluate(() => closeFilterSheet());
  await page.evaluate(() => openLabelPicker());
  assert(!(await page.textContent('#weak-list-content')).includes('蛍光ペン'));
}));

test('filter_sheet_shows_all_and_only_used_colors_and_combines_with_books', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 5, 'y');
  await addHl(page, 2005, 0, 5, 'p');
  await page.evaluate(() => { setApp('grammar'); state.grammarBooks = []; applyGrammarFilters(); openFilterSheet(); });
  const ids = await page.$$eval('#label-filter-chip [data-label-filter]', els => els.map(e => e.dataset.labelFilter));
  assert(ids.includes('hl:all') && ids.includes('hl:y') && ids.includes('hl:p') && !ids.includes('hl:b'), ids.join(','));

  // 「すべて」の蛍光ペン × 「金の文法」で AND 絞り込み
  await page.click('#label-filter-chip [data-label-filter="hl:all"]');
  assert.deepStrictEqual(await poolIds(page), [1001, 2005]);
  await page.click('#grammar-book-segments [data-gbook="kin"]');
  assert.deepStrictEqual(await poolIds(page), [1001]);
}));

test('clearing_last_highlight_of_filtered_color_keeps_unlockable_filter_chip', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 5, 'p');
  await page.evaluate(() => { setApp('grammar'); startLabelDrill('grammar', 'hl:p'); });
  assert.deepStrictEqual(await poolIds(page), [1001]);
  await page.reload();
  assert.strictEqual(await page.evaluate(() => state.grammarLabel), 'hl:p');

  // ピンクを全消しすると 0 問になるが、選択中なので解除用チップが残る
  await page.evaluate(() => applyHighlightChange(StudyCore.deleteHighlightsForQuestion(state.grammarHighlights, 1001, 'p', Date.now())));
  await page.evaluate(() => openFilterSheet());
  assert.strictEqual(await page.locator('#label-filter-chip [data-label-filter="hl:p"]').count(), 1);
  await page.click('#label-filter-chip [data-label-filter=""]');
  assert.strictEqual(await page.locator('#label-filter-chip [data-label-filter="hl:p"]').count(), 0);
}));

test('label_list_contents_show_highlighted_exp_clear_and_solve', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 6, 'b');
  await addHl(page, 1002, 0, 6, 'y');
  // 単語側の状態から開いても hl:* では必ず文法として解けること
  await page.evaluate(() => { setApp('vocab'); toggleLabelList(); });
  assert.strictEqual(await page.locator('[data-label-open="hl:all"]').count(), 1);
  assert.strictEqual(await page.locator('[data-label-open="hl:b"]').count(), 1);
  assert.strictEqual(await page.locator('[data-label-open="hl:p"]').count(), 0);

  await page.click('[data-label-open="hl:all"]');
  assert.strictEqual(await page.locator('[data-label-tab="vocab"]').count(), 0);
  assert.strictEqual(await page.locator('#weak-list-content mark.grammar-hl').count(), 2);

  await page.click('[data-label-solve]');
  assert.strictEqual(await page.evaluate(() => state.app), 'grammar');
  assert.deepStrictEqual(await poolIds(page), [1001, 1002]);

  await page.evaluate(() => openLabelContents('hl:b', 'grammar'));
  await page.click('[data-hl-clear="1001"]');
  assert.strictEqual(StudyCore.countHighlightItems(await page.evaluate(() => state.grammarHighlights)), 1);
  assert((await page.textContent('#weak-list-content')).includes('このラベルの文法の問題はありません'));
}));

test('home_and_review_show_highlight_labels_for_grammar_only', () => withPage({}, async page => {
  await addHl(page, 1001, 0, 5, 'y');
  await page.evaluate(() => { switchAppPage('home'); homeCategory = 'vocab'; renderHomePage(); });
  assert.strictEqual(await page.locator('#home-page [data-label-view^="hl:"]').count(), 0);
  await page.evaluate(() => { homeCategory = 'grammar'; renderHomePage(); });
  assert((await page.textContent('#home-page .label-summary')).includes('🖍 蛍光ペン（すべて）'));
  assert((await page.textContent('#home-page .label-summary')).includes('🟡 蛍光ペン（黄）'));

  await page.evaluate(() => switchAppPage('review'));
  assert.strictEqual(await page.locator('#review-page .label-summary[data-kind="vocab"] [data-label-view^="hl:"]').count(), 0);
  assert.strictEqual(await page.locator('#review-page .label-summary[data-kind="grammar"] [data-label-view="hl:y"]').count(), 1);
}, { viewport: { width: 1280, height: 800 } });

run();
```

- [ ] **Step 2: テストを実行して失敗することを確認する**

Run: `NODE_PATH=$(npm root -g) node tests/grammar-highlights-labels.test.js`
Expected: FAIL

- [ ] **Step 3: ラベル統合コードを実装する**

1. `js/labels.js` (`dropStaleLabelSettings`, 30-40行):
```js
function dropStaleLabelSettings() {
  const ids = new Set(StudyCore.activeLabels(state.labels).map(l => l.id));
  let changed = false;
  ['lastLabelId', 'grammarLabel', 'vocabLabel'].forEach(k => {
    if (k === 'grammarLabel' && StudyCore.isHighlightLabelId(state[k])) return;
    if (state[k] !== null && !ids.has(state[k])) {
      state[k] = null;
      changed = true;
    }
  });
  return changed;
}
```

2. `js/settings.js` (`restoreSettings`, 77-80行):
```js
  // ラベルは、今あるラベルの ID（文法は蛍光ペン専用ラベルも含む）のときだけ戻す
  const labelIds = StudyCore.activeLabels(state.labels).map(l => l.id);
  state.grammarLabel = (labelIds.includes(saved.grammarLabel) || StudyCore.isHighlightLabelId(saved.grammarLabel))
    ? saved.grammarLabel : null;
  ['vocabLabel', 'lastLabelId'].forEach(k => { state[k] = labelIds.includes(saved[k]) ? saved[k] : null; });
```

3. `js/grammar-drill.js`:
- `filteredGrammar()`（180-185行）:
```js
  const labelKeys = !state.grammarLabel ? null : new Set(
    StudyCore.isHighlightLabelId(state.grammarLabel)
      ? StudyCore.highlightItemKeys(state.grammarHighlights, state.grammarLabel, GRAMMAR_BY_ID)
      : StudyCore.itemsOf(state.labels, state.grammarLabel).map(x => x.key)
  );
```
- `renderCurrentGrammar()`（339-348行）:
```html
      <div class="grammar-exp-container" id="grammar-exp-box" data-hl-qid="${ex.id}" style="display:none;">
        ...
        <div class="grammar-exp-text">${renderGrammarExpHtml(ex)}</div>
```

4. `js/labels-ui.js`:
- `labelEntries(labelId)`（194-207行）:
```js
function labelEntries(labelId) {
  const grammar = [];
  const words = [];
  const keys = StudyCore.isHighlightLabelId(labelId)
    ? StudyCore.highlightItemKeys(state.grammarHighlights, labelId, GRAMMAR_BY_ID).map(key => ({ key }))
    : StudyCore.itemsOf(state.labels, labelId);
  keys.forEach(({ key }) => {
    if (key.startsWith('g:')) {
      const ex = GRAMMAR_BY_ID.get(Number(key.slice(2)));
      if (ex) grammar.push({ key, ex });
    } else {
      const word = WORD_BY_HEADWORD.get(key.slice(2));
      if (word) words.push({ key, word });
    }
  });
  return { grammar, words };
}
```
- `renderLabelList()`（209-228行）:
```js
function renderLabelList() {
  if (labelListView.labelId !== null) {
    if (StudyCore.activeLabels(state.labels).some(l => l.id === labelListView.labelId) || StudyCore.isHighlightLabelId(labelListView.labelId)) {
      return renderLabelContents(labelListView.labelId);
    }
    labelListView.labelId = null; // 開いていたラベルが（別のタブなどで）削除された
  }
  document.getElementById('sheet-title').innerText = 'ラベル';
  const rows = StudyCore.activeLabels(state.labels).map(l => {
    const { grammar, words } = labelEntries(l.id);
    return `
      <button type="button" class="label-row" data-label-open="${escapeHtml(l.id)}">
        <span class="label-row-name">🏷 ${escapeHtml(l.name)}</span>
        <span class="label-row-count">文法 ${grammar.length}問・単語 ${words.length}語</span>
      </button>`;
  }).join('');
  const hlRows = StudyCore.activeHighlightLabels(state.grammarHighlights, GRAMMAR_BY_ID).map(hl => `
    <button type="button" class="label-row label-row-hl" data-label-open="${escapeHtml(hl.id)}">
      <span class="label-row-name">${escapeHtml(hl.name)}</span>
      <span class="label-row-count">文法 ${hl.count}問</span>
    </button>`).join('');
  document.getElementById('weak-list-content').innerHTML = `
    <div class="label-list">
      ${rows || '<p class="label-empty">ラベルがありません。</p>'}
      ${hlRows}
      ${typeof openLabelSettings === 'function' ? '<button type="button" class="label-edit-link" data-label-edit>ラベルを編集 →</button>' : ''}
    </div>`;
}
```
- `renderLabelContents(labelId)`（230-274行）:
```js
function renderLabelContents(labelId) {
  const isHl = StudyCore.isHighlightLabelId(labelId);
  const name = isHl
    ? StudyCore.HIGHLIGHT_LABEL_META[labelId].name
    : StudyCore.activeLabels(state.labels).find(l => l.id === labelId).name;
  document.getElementById('sheet-title').innerText = isHl ? name : `ラベル: ${name}`;
  const { grammar, words } = labelEntries(labelId);
  const isGrammar = isHl || labelListView.tab === 'grammar';
  if (labelListView.sort === 'order') {
    grammar.sort((a, b) => StudyCore.compareGrammarBookOrder(a.ex, b.ex, GRAMMAR_BOOK_IDS));
    words.sort((a, b) => a.word.w.localeCompare(b.word.w, 'en', { sensitivity: 'base' }));
  }
  const list = isGrammar ? grammar : words;
  const chip = (attr, value, on, text) => `<button type="button" class="chip ${on ? 'active' : ''}" ${attr}="${value}">${text}</button>`;
  const remove = (key, ex) => isHl
    ? `<button type="button" class="del-btn" data-hl-clear="${ex.id}">${StudyCore.highlightColorOfLabel(labelId) ? 'この色を消す' : '蛍光ペンを消す'}</button>`
    : `<button type="button" class="del-btn" data-label-remove="${escapeHtml(key)}">ラベルを外す</button>`;
  const items = list.map(isGrammar
    ? ({ key, ex }) => `
      <div class="weak-item label-item">
        <div class="label-item-head">
          <span class="label-item-book">${getBookBadge(ex.b)} ${escapeHtml(getChapterLabel(ex.b, ex.ch, ex.ch_title))}</span>
          ${remove(key, ex)}
        </div>
        <div class="label-item-q">${StudyCore.formatGrammarQuestionHtml(ex.q)}</div>
        <div class="label-item-answer">正解: ${escapeHtml(StudyCore.formatGrammarAnswer(ex))}</div>
        ${ex.exp ? `<details class="label-item-exp"><summary>解説</summary><div class="grammar-exp-text">${renderGrammarExpHtml(ex)}</div></details>` : ''}
      </div>`
    : ({ key, word }) => `
      <div class="weak-item label-item">
        <div class="label-item-head">
          <span class="weak-word">${escapeHtml(word.w)}</span>
          ${remove(key)}
        </div>
        <div class="weak-meaning">${escapeHtml(word.m)}</div>
        ${word.e ? `<div class="label-item-example">${word.e}</div>` : ''}
      </div>`).join('');
  document.getElementById('weak-list-content').innerHTML = `
    <button type="button" class="label-back" data-label-back>← ラベル一覧</button>
    ${isHl ? '' : `
      <div class="filter-row" style="flex-wrap:wrap;margin-bottom:4px;">
        ${chip('data-label-tab', 'grammar', isGrammar, `文法 ${grammar.length}`)}
        ${chip('data-label-tab', 'vocab', !isGrammar, `単語 ${words.length}`)}
      </div>`}
    <button type="button" class="filter-apply-btn label-solve-btn" data-label-solve${list.length ? '' : ' disabled'}>このラベルで解く（${isGrammar ? '文法' : '単語'} ${list.length}）</button>
    <div class="filter-row" style="flex-wrap:wrap;margin:8px 0 4px;">
      ${chip('data-label-sort', 'added', labelListView.sort === 'added', isHl ? '引いた順' : '付けた順')}
      ${chip('data-label-sort', 'order', labelListView.sort === 'order', isGrammar ? '本・章順' : 'ABC順')}
    </div>
    ${items || `<p class="label-empty">このラベルの${isGrammar ? '文法の問題' : '単語'}はありません。</p>`}`;
}
```
- `renderLabelFilterChip()`（298-315行）:
```js
function renderLabelFilterChip() {
  const el = document.getElementById('label-filter-chip');
  if (!el) return;
  const kind = state.app === 'grammar' ? 'grammar' : 'vocab';
  const current = state[labelFilterKey(kind)];
  const labels = StudyCore.activeLabels(state.labels);
  const hlLabels = kind === 'grammar' ? StudyCore.activeHighlightLabels(state.grammarHighlights, GRAMMAR_BY_ID, current) : [];
  el.hidden = labels.length === 0 && hlLabels.length === 0;
  const chip = (id, text) => `<button type="button" class="chip ${(current || '') === id ? 'active' : ''}" data-label-filter="${escapeHtml(id)}">${text}</button>`;
  el.innerHTML = el.hidden ? '' : `
    <div class="filter-section-label">ラベル</div>
    <div class="filter-row" style="flex-wrap:wrap;">
      ${chip('', 'すべて')}
      ${labels.map(l => {
        const { grammar, words } = labelEntries(l.id);
        return chip(l.id, `🏷 ${escapeHtml(l.name)} <span class="label-chip-count">${kind === 'grammar' ? grammar.length : words.length}</span>`);
      }).join('')}
      ${hlLabels.map(hl => chip(hl.id, `${escapeHtml(hl.name)} <span class="label-chip-count">${hl.count}</span>`)).join('')}
    </div>`;
}
```
- クリック委譲ハンドラ（337-366行）に `[data-hl-clear]` と `data-label-solve` の文法強制を追加：
```js
  const open = e.target.closest('[data-label-open]');
  if (open) {
    const lid = open.dataset.labelOpen;
    labelListView = { ...labelListView, labelId: lid, tab: StudyCore.isHighlightLabelId(lid) ? 'grammar' : labelListView.tab, sort: 'added' };
    return renderLabelList();
  }
  ...
  const clearHl = e.target.closest('[data-hl-clear]');
  if (clearHl) {
    const qid = Number(clearHl.dataset.hlClear);
    const color = StudyCore.highlightColorOfLabel(labelListView.labelId);
    applyHighlightChange(StudyCore.deleteHighlightsForQuestion(state.grammarHighlights, qid, color, Date.now()));
    return renderLabelList();
  }
  const solve = e.target.closest('[data-label-solve]');
  if (solve && !solve.disabled) {
    const kind = StudyCore.isHighlightLabelId(labelListView.labelId) ? 'grammar' : labelListView.tab;
    return startLabelDrill(kind, labelListView.labelId);
  }
```
- `labelSummaryHtml(kind)`（530-550行）:
```js
function labelSummaryHtml(kind) {
  const labels = StudyCore.activeLabels(state.labels);
  const counted = labels.map(l => {
    const { grammar, words } = labelEntries(l.id);
    return { ...l, n: kind === 'grammar' ? grammar.length : words.length };
  });
  if (kind === 'grammar') {
    StudyCore.activeHighlightLabels(state.grammarHighlights, GRAMMAR_BY_ID).forEach(hl => {
      counted.push({ id: hl.id, name: hl.name, n: hl.count });
    });
  }
  const unit = kind === 'grammar' ? '問' : '語';
  const kindName = kind === 'grammar' ? '文法' : '単語';
  const rows = counted.map(l => `
      <button type="button" class="label-summary-row" data-label-view="${escapeHtml(l.id)}" data-kind="${kind}">
        <span class="label-row-name">${escapeHtml(l.name)}</span>
        <span class="label-row-count">${kindName} ${l.n}${unit} ›</span>
      </button>`).join('');
  const nothing = counted.every(l => l.n === 0);
  return `
    <div class="label-summary" data-kind="${kind}">
      <div class="label-summary-title">🏷 ラベル</div>
      ${rows}
      ${nothing ? '<p class="label-summary-hint">演習中の 🏷 で付けられます。</p>' : ''}
    </div>`;
}
```
- `openLabelContents(labelId, kind)`（553-556行）: 既に `tab: kind === 'grammar' ? 'grammar' : 'vocab'` を受け取り、かつ `isHl` なら `renderLabelContents` が文法固定で開くためそのまま安全。

- [ ] **Step 4: テストを実行して通ることを確認する**

Run: `NODE_PATH=$(npm root -g) node tests/grammar-highlights-labels.test.js && node tools/run_tests.mjs labels`
Expected: PASS

- [ ] **Step 5: コミットする**

```bash
git add js/labels.js js/settings.js js/grammar-drill.js js/labels-ui.js tests/grammar-highlights-labels.test.js
git commit -m "feat(highlights): integrate highlight virtual labels into filters, list, and home"
```

---

### Task 4: 解説欄での引き方・消し方・色替え・`H` キー・テーマ CSS

**Files:**
- Modify: `js/grammar-highlights.js`
- Modify: `js/grammar-drill.js:265-268,339-349`
- Modify: `js/keyboard.js:26-48`
- Modify: `css/app.css:2-422,2838`
- Modify: `css/theme-ios.css:6-102`
- Test: `tests/grammar-highlights-ui.test.js`

**Interfaces:**
- Consumes: `StudyCore.addHighlight`, `StudyCore.updateHighlightColor`, `StudyCore.deleteHighlight`, `applyHighlightChange`, `saveSettings`, `#grammar-exp-box`
- Produces（`js/grammar-highlights.js` に追加）:
  - `highlightToolbarHtml() -> string`
  - `resetHighlightPen() -> void`
  - `toggleHighlightPen() -> boolean`
  - `closeHighlightFloatingUI() -> void`
  - `isHighlightFloatingOpen() -> boolean`
  - `isHighlightPenActive() -> boolean`

- [ ] **Step 1: UI 操作テスト `tests/grammar-highlights-ui.test.js` を書く**

```js
// 解説欄の蛍光ペンツールバー・マウス即時引き・タッチ選択確定ボタン・ポップオーバー編集/削除・Hキーの検証。
// 実行: NODE_PATH=$(npm root -g) node tests/grammar-highlights-ui.test.js
const assert = require('assert');
const { test, withPage, run } = require('./labels-harness.cjs');

const startKin = page => page.evaluate(() => { setApp('grammar'); state.grammarBooks = ['kin']; applyGrammarFilters(); });
const answerFirst = page => page.evaluate(() => document.querySelector('#choices-container .choice-btn').click());

async function selectRange(page, selector, startOffset, endOffset) {
  await page.evaluate(([sel, s, e]) => {
    const root = document.querySelector(sel);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let pos = 0, sn = null, so = 0, en = null, eo = 0, node;
    while ((node = w.nextNode())) {
      const len = node.nodeValue.length;
      if (!sn && s <= pos + len) { sn = node; so = s - pos; }
      if (!en && e <= pos + len) { en = node; eo = e - pos; break; }
      pos += len;
    }
    const range = document.createRange();
    range.setStart(sn, so);
    range.setEnd(en, eo);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  }, [selector, startOffset, endOffset]);
}

test('toolbar_toggles_remembers_color_and_resets_on_next_question', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  assert.strictEqual(await page.locator('#grammar-hl-toggle').count(), 1);
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), false);

  // 色ドット（ピンク）を押すと、色が変わり自動でペン ON になる
  await page.click('.grammar-hl-color[data-hl-color="p"]');
  const r1 = await page.evaluate(() => ({ pen: isHighlightPenActive(), color: state.highlightColor, saved: JSON.parse(localStorage.getItem('toeic_settings')).highlightColor }));
  assert.deepStrictEqual(r1, { pen: true, color: 'p', saved: 'p' });

  // 別の色ドットを押しても OFF にならず ON のまま色だけ切り替わる
  await page.click('.grammar-hl-color[data-hl-color="b"]');
  assert.deepStrictEqual(await page.evaluate(() => [isHighlightPenActive(), state.highlightColor]), [true, 'b']);

  // 次の問題に進むとペンは OFF に戻るが色は記憶されたまま
  await page.click('#next-btn');
  await answerFirst(page);
  assert.deepStrictEqual(await page.evaluate(() => [isHighlightPenActive(), state.highlightColor]), [false, 'b']);
}));

test('mouse_selection_applies_immediately_and_touch_shows_confirm_button', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);

  // マウス想定: ペン ON でテキスト選択し mouse pointerup で即確定
  await page.click('#grammar-hl-toggle');
  await page.evaluate(() => {
    document.querySelector('#grammar-exp-box .grammar-exp-text')
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }));
  });
  await selectRange(page, '#grammar-exp-box .grammar-exp-text', 2, 10);
  await page.evaluate(() => {
    document.querySelector('#grammar-exp-box .grammar-exp-text')
      .dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0 }));
  });
  assert.strictEqual(await page.locator('#grammar-exp-box mark.grammar-hl').count(), 1);

  // タッチ想定: pointerType === 'touch' のときは即確定せず「✓ 引く」ボタンが出る
  await page.click('.grammar-hl-color[data-hl-color="p"]');
  await page.evaluate(() => {
    document.querySelector('#grammar-exp-box .grammar-exp-text')
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
  });
  await selectRange(page, '#grammar-exp-box .grammar-exp-text', 12, 20);
  await page.evaluate(() => {
    document.querySelector('#grammar-exp-box .grammar-exp-text')
      .dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' }));
  });
  await page.waitForSelector('#grammar-hl-apply:not([hidden])');
  assert.strictEqual(await page.locator('#grammar-exp-box mark.grammar-hl').count(), 1);
  await page.click('#grammar-hl-apply');
  assert.strictEqual(await page.locator('#grammar-exp-box mark.grammar-hl').count(), 2);
  assert.strictEqual(await page.locator('#grammar-hl-apply[hidden]').count(), 1);
}));

test('highlight_clamps_selection_to_exp_text_and_handles_existing_marks', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await page.click('#grammar-hl-toggle');

  await page.evaluate(() => {
    document.querySelector('#grammar-exp-box .grammar-exp-text')
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }));
  });
  await selectRange(page, '#grammar-exp-box .grammar-exp-text', 5, 10);
  await page.evaluate(() => {
    document.querySelector('#grammar-exp-box .grammar-exp-text')
      .dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0 }));
  });

  // 左端が解説外（.grammar-theme-revealed）から始まり、右端が既存 mark を越えて 14 まで伸びた選択
  await page.evaluate(() => {
    const theme = document.querySelector('#grammar-exp-box .grammar-theme-revealed');
    const exp = document.querySelector('#grammar-exp-box .grammar-exp-text');
    const w = document.createTreeWalker(exp, NodeFilter.SHOW_TEXT);
    let pos = 0, en = null, eo = 0, node;
    while ((node = w.nextNode())) {
      if (14 <= pos + node.nodeValue.length) { en = node; eo = 14 - pos; break; }
      pos += node.nodeValue.length;
    }
    const range = document.createRange();
    range.setStart(theme.firstChild, 0);
    range.setEnd(en, eo);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    exp.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }));
    exp.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0 }));
  });
  const segs = await page.evaluate(() => {
    const ex = state.grammarPool[state.currentGrammarIndex];
    return StudyCore.buildHighlightSegments(ex.exp, state.grammarHighlights, ex.id);
  });
  assert.deepStrictEqual(segs.map(s => [s.s, s.e, s.c]), [[0, 14, 'y']]);
}));

test('mark_tap_opens_popover_to_recolor_without_changing_pen_or_delete', () => withPage({}, async page => {
  await startKin(page);
  await answerFirst(page);
  await page.evaluate(() => {
    const ex = state.grammarPool[state.currentGrammarIndex];
    applyHighlightChange(StudyCore.addHighlight(state.grammarHighlights, {
      qid: ex.id, s: 0, e: 8, c: 'y', expText: ex.exp, now: Date.now(), newId: newHighlightId,
    }));
  });
  await page.click('#grammar-exp-box mark.grammar-hl');
  await page.waitForSelector('#grammar-hl-popover:not([hidden])');
  // ポップオーバーでピンクに色替えしても、次回ペン色 state.highlightColor は 'y' のまま
  await page.click('#grammar-hl-popover [data-hl-pop-color="p"]');
  const afterRecolor = await page.evaluate(() => ({
    markColor: document.querySelector('#grammar-exp-box mark.grammar-hl').dataset.hlColor,
    penColor: state.highlightColor,
  }));
  assert.deepStrictEqual(afterRecolor, { markColor: 'p', penColor: 'y' });

  await page.click('#grammar-exp-box mark.grammar-hl');
  await page.click('#grammar-hl-popover [data-hl-pop-delete]');
  assert.strictEqual(await page.locator('#grammar-exp-box mark.grammar-hl').count(), 0);
}));

test('h_key_toggles_pen_only_when_exp_shown_and_without_cmd', () => withPage({}, async page => {
  await startKin(page);
  // 回答前は H を押しても反応しない
  await page.keyboard.press('h');
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), false);

  await answerFirst(page);
  // Cmd+H は無視
  await page.keyboard.press('Meta+h');
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), false);

  // H 単体で ON → Esc で OFF → H 単体で ON
  await page.keyboard.press('h');
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), true);
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), false);
  await page.keyboard.press('H');
  assert.strictEqual(await page.evaluate(() => isHighlightPenActive()), true);
}));

run();
```

- [ ] **Step 2: テストを実行して失敗することを確認する**

Run: `NODE_PATH=$(npm root -g) node tests/grammar-highlights-ui.test.js`
Expected: FAIL (`isHighlightPenActive is not defined`)

- [ ] **Step 3: 解説ツールバー・選択確定・ポップオーバー・ショートカット・CSS を実装する**

1. `js/grammar-highlights.js` の末尾に以下を追加する（`state.grammarHighlights = loadGrammarHighlights();` の後）：

```js
let highlightPenOn = false;
let lastHighlightPointer = 'touch';
let pendingTouchHighlight = null; // { qid, s, e }
let activePopoverMarkId = null;

function isHighlightPenActive() {
  return highlightPenOn;
}

function isHighlightFloatingOpen() {
  const pop = document.getElementById('grammar-hl-popover');
  const apply = document.getElementById('grammar-hl-apply');
  return (!!pop && !pop.hidden) || (!!apply && !apply.hidden);
}

function highlightToolbarHtml() {
  const colors = [['y', '黄'], ['p', 'ピンク'], ['b', '青']];
  const dots = colors.map(([c, label]) =>
    `<button type="button" class="grammar-hl-color grammar-hl-dot-${c}${state.highlightColor === c ? ' is-selected' : ''}" data-hl-color="${c}" aria-label="蛍光ペン ${label}" aria-pressed="${state.highlightColor === c}"></button>`
  ).join('');
  const hint = highlightPenOn ? (lastHighlightPointer === 'mouse' ? 'なぞって引く' : '選択して「✓ 引く」') : '';
  return `
    <div class="grammar-hl-toolbar" id="grammar-hl-toolbar">
      <button type="button" class="grammar-hl-toggle${highlightPenOn ? ' is-active' : ''}" id="grammar-hl-toggle" aria-pressed="${highlightPenOn}" title="蛍光ペン (H)">🖍 蛍光ペン</button>
      <div class="grammar-hl-colors" role="group" aria-label="蛍光ペンの色">${dots}</div>
      <span class="grammar-hl-hint" id="grammar-hl-hint">${escapeHtml(hint)}</span>
    </div>`;
}

function refreshHighlightToolbar() {
  const bar = document.getElementById('grammar-hl-toolbar');
  if (!bar) return;
  const toggle = document.getElementById('grammar-hl-toggle');
  if (toggle) {
    toggle.classList.toggle('is-active', highlightPenOn);
    toggle.setAttribute('aria-pressed', String(highlightPenOn));
  }
  bar.querySelectorAll('.grammar-hl-color[data-hl-color]').forEach(btn => {
    const on = btn.dataset.hlColor === state.highlightColor;
    btn.classList.toggle('is-selected', on);
    btn.setAttribute('aria-pressed', String(on));
  });
  const hint = document.getElementById('grammar-hl-hint');
  if (hint) hint.textContent = highlightPenOn ? (lastHighlightPointer === 'mouse' ? 'なぞって引く' : '選択して「✓ 引く」') : '';
}

function ensureHighlightFloatingUI() {
  const host = document.getElementById('app') || document.body;
  let applyBtn = document.getElementById('grammar-hl-apply');
  if (!applyBtn) {
    applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.id = 'grammar-hl-apply';
    applyBtn.className = 'grammar-hl-apply';
    applyBtn.textContent = '✓ 引く';
    applyBtn.hidden = true;
    host.appendChild(applyBtn);
  }
  let pop = document.getElementById('grammar-hl-popover');
  if (!pop) {
    pop = document.createElement('div');
    pop.id = 'grammar-hl-popover';
    pop.className = 'grammar-hl-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', '蛍光ペンの編集');
    pop.hidden = true;
    pop.innerHTML =
      '<button type="button" class="grammar-hl-color grammar-hl-dot-y" data-hl-pop-color="y" aria-label="黄に変更"></button>' +
      '<button type="button" class="grammar-hl-color grammar-hl-dot-p" data-hl-pop-color="p" aria-label="ピンクに変更"></button>' +
      '<button type="button" class="grammar-hl-color grammar-hl-dot-b" data-hl-pop-color="b" aria-label="青に変更"></button>' +
      '<button type="button" class="grammar-hl-pop-del" data-hl-pop-delete>🗑 消す</button>';
    host.appendChild(pop);
  }
  return { applyBtn, pop };
}

function hideApplyButton() {
  pendingTouchHighlight = null;
  const btn = document.getElementById('grammar-hl-apply');
  if (btn) btn.hidden = true;
}

function closeHighlightFloatingUI() {
  hideApplyButton();
  activePopoverMarkId = null;
  const pop = document.getElementById('grammar-hl-popover');
  if (pop) pop.hidden = true;
}

function resetHighlightPen() {
  highlightPenOn = false;
  closeHighlightFloatingUI();
  refreshHighlightToolbar();
}

function toggleHighlightPen() {
  highlightPenOn = !highlightPenOn;
  closeHighlightFloatingUI();
  refreshHighlightToolbar();
  return highlightPenOn;
}

function setHighlightColorAndEnable(color) {
  if (!StudyCore.isHighlightColor(color)) return;
  if (state.highlightColor !== color) {
    state.highlightColor = color;
    saveSettings();
  }
  highlightPenOn = true;
  activePopoverMarkId = null;
  const pop = document.getElementById('grammar-hl-popover');
  if (pop) pop.hidden = true;
  refreshHighlightToolbar();
}

function positionFloatingBox(el, anchorRect, preferBelow = true) {
  el.hidden = false;
  const w = el.offsetWidth || 120;
  const h = el.offsetHeight || 36;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const left = Math.max(8, Math.min(vw - w - 8, anchorRect.left + anchorRect.width / 2 - w / 2));
  let top = preferBelow ? anchorRect.bottom + 8 : anchorRect.top - h - 8;
  if (preferBelow && top + h > vh - 8) top = Math.max(8, anchorRect.top - h - 8);
  if (!preferBelow && top < 8) top = Math.min(vh - h - 8, anchorRect.bottom + 8);
  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(top)}px`;
}

// 選択範囲を expEl 内にクランプし、expEl 配下のテキストオフセット (s, e) を返す
function getClampedExpOffsets(expEl) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
  const raw = sel.getRangeAt(0);
  const full = document.createRange();
  full.selectNodeContents(expEl);

  const clamped = raw.cloneRange();
  if (clamped.compareBoundaryPoints(Range.START_TO_START, full) < 0) clamped.setStart(full.startContainer, full.startOffset);
  if (clamped.compareBoundaryPoints(Range.END_TO_END, full) > 0) clamped.setEnd(full.endContainer, full.endOffset);
  if (clamped.collapsed) return null;

  const startMeasure = document.createRange();
  startMeasure.selectNodeContents(expEl);
  startMeasure.setEnd(clamped.startContainer, clamped.startOffset);
  const s = startMeasure.toString().length;

  const endMeasure = document.createRange();
  endMeasure.selectNodeContents(expEl);
  endMeasure.setEnd(clamped.endContainer, clamped.endOffset);
  const e = endMeasure.toString().length;

  if (s >= e) return null;
  return { s, e, rect: clamped.getBoundingClientRect() };
}

function commitHighlightRange(qid, s, e) {
  const ex = GRAMMAR_BY_ID.get(qid);
  if (!ex || !ex.exp) return;
  const next = StudyCore.addHighlight(state.grammarHighlights, {
    qid, s, e, c: state.highlightColor, expText: ex.exp, now: Date.now(), newId: newHighlightId,
  });
  applyHighlightChange(next);
  try { window.getSelection()?.removeAllRanges(); } catch (err) { /* ignore */ }
  closeHighlightFloatingUI();
}

function syncTouchApplyButton() {
  const box = document.getElementById('grammar-exp-box');
  const expEl = box && box.querySelector('.grammar-exp-text');
  if (!highlightPenOn || !box || box.style.display === 'none' || !expEl) return hideApplyButton();
  const qid = Number(box.dataset.hlQid);
  const info = qid ? getClampedExpOffsets(expEl) : null;
  if (!info || info.rect.width === 0 && info.rect.height === 0) return hideApplyButton();
  pendingTouchHighlight = { qid, s: info.s, e: info.e };
  const { applyBtn } = ensureHighlightFloatingUI();
  positionFloatingBox(applyBtn, info.rect, true);
}

(function bindHighlightEvents() {
  document.addEventListener('pointerdown', e => {
    if (e.target.closest && e.target.closest('#grammar-hl-apply')) {
      e.preventDefault(); // タッチ時の選択消失を防ぐ
      return;
    }
    if (e.target.closest && (e.target.closest('#grammar-exp-box .grammar-exp-text') || e.target.closest('#grammar-hl-toolbar'))) {
      lastHighlightPointer = e.pointerType || 'touch';
    }
    if (!e.target.closest || (!e.target.closest('#grammar-hl-popover') && !e.target.closest('#grammar-exp-box mark[data-hl-id]'))) {
      activePopoverMarkId = null;
      const pop = document.getElementById('grammar-hl-popover');
      if (pop) pop.hidden = true;
    }
  }, true);

  document.addEventListener('pointerup', e => {
    if (!highlightPenOn || (e.pointerType || lastHighlightPointer) !== 'mouse') return;
    const box = document.getElementById('grammar-exp-box');
    const expEl = box && box.querySelector('.grammar-exp-text');
    if (!box || box.style.display === 'none' || !expEl) return;
    const qid = Number(box.dataset.hlQid);
    const info = qid ? getClampedExpOffsets(expEl) : null;
    if (info) commitHighlightRange(qid, info.s, info.e);
  });

  document.addEventListener('selectionchange', () => {
    if (!highlightPenOn || lastHighlightPointer === 'mouse') return;
    syncTouchApplyButton();
  });

  document.addEventListener('click', e => {
    if (e.target.closest('#grammar-hl-toggle')) {
      toggleHighlightPen();
      return;
    }
    const colorBtn = e.target.closest('.grammar-hl-color[data-hl-color]');
    if (colorBtn) {
      setHighlightColorAndEnable(colorBtn.dataset.hlColor);
      return;
    }
    if (e.target.closest('#grammar-hl-apply')) {
      if (pendingTouchHighlight) commitHighlightRange(pendingTouchHighlight.qid, pendingTouchHighlight.s, pendingTouchHighlight.e);
      return;
    }
    const popColor = e.target.closest('#grammar-hl-popover [data-hl-pop-color]');
    if (popColor && activePopoverMarkId) {
      const next = StudyCore.updateHighlightColor(state.grammarHighlights, activePopoverMarkId, popColor.dataset.hlPopColor, Date.now());
      applyHighlightChange(next);
      closeHighlightFloatingUI();
      return;
    }
    if (e.target.closest('#grammar-hl-popover [data-hl-pop-delete]') && activePopoverMarkId) {
      const next = StudyCore.deleteHighlight(state.grammarHighlights, activePopoverMarkId, Date.now());
      applyHighlightChange(next);
      closeHighlightFloatingUI();
      return;
    }
    const mark = e.target.closest('#grammar-exp-box .grammar-exp-text mark[data-hl-id]');
    if (mark) {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) return; // 選択ドラッグ後ならポップオーバーは開かない
      activePopoverMarkId = mark.dataset.hlId;
      const { pop } = ensureHighlightFloatingUI();
      pop.querySelectorAll('[data-hl-pop-color]').forEach(b => b.classList.toggle('is-selected', b.dataset.hlPopColor === mark.dataset.hlColor));
      positionFloatingBox(pop, mark.getBoundingClientRect(), false);
    }
  });
})();
```

2. `js/grammar-drill.js`:
- `renderCurrentGrammar()` 先頭（266行付近）:
  `if (typeof resetHighlightPen === 'function') resetHighlightPen();`
- `#grammar-exp-box` 内（348行直前）:
  `${typeof highlightToolbarHtml === 'function' ? highlightToolbarHtml() : ''}`

3. `js/keyboard.js`:
- 26行付近（モーダル・ドロワー・シート閉チェック後、入力欄チェック後、`currentAppPage !== 'practice'` チェック後、43行付近に配置）:
```js
  // Escape: 蛍光ペンポップオーバーやペンモードを解除（シート閉は上で処理済み）
  if (e.key === 'Escape' && state.app === 'grammar') {
    if (typeof isHighlightFloatingOpen === 'function' && isHighlightFloatingOpen()) {
      e.preventDefault();
      closeHighlightFloatingUI();
      return;
    }
    if (typeof isHighlightPenActive === 'function' && isHighlightPenActive()) {
      e.preventDefault();
      resetHighlightPen();
      return;
    }
  }

  // H: 解説欄が見えているときだけ蛍光ペン ON/OFF
  if (/^[hHｈＨ]$/.test(e.key) && state.app === 'grammar' && isShown(document.getElementById('grammar-exp-box')) && typeof toggleHighlightPen === 'function') {
    e.preventDefault();
    toggleHighlightPen();
    return;
  }
```

4. `css/app.css` & `css/theme-ios.css`:
- `css/app.css` `:root`（明るいカード＆シート用既定）:
  `--hl-y: rgba(250, 204, 21, 0.38); --hl-p: rgba(244, 114, 182, 0.30); --hl-b: rgba(56, 189, 248, 0.28);`
  `--hl-dot-y: #facc15; --hl-dot-p: #f472b6; --hl-dot-b: #38bdf8;`
- `css/app.css` `[data-theme="duolingo"]` および `[data-theme="quizlet"]`、さらに `css/theme-ios.css` `@media (prefers-color-scheme: dark) { [data-theme="ios"] { ... } }` に暗い背景用変数:
  `--hl-y: rgba(234, 179, 8, 0.34); --hl-p: rgba(236, 72, 153, 0.34); --hl-b: rgba(59, 130, 246, 0.36);`
- `css/app.css` 末尾:
```css
/* ==================== 文法解説の蛍光ペン ==================== */
mark.grammar-hl {
  color: inherit;
  border-radius: 3px;
  padding: 0 2px;
  cursor: pointer;
}
mark.grammar-hl-y { background: var(--hl-y); }
mark.grammar-hl-p { background: var(--hl-p); }
mark.grammar-hl-b { background: var(--hl-b); }
.grammar-hl-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}
.grammar-hl-toggle {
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
.grammar-hl-toggle.is-active {
  background: var(--hl-y);
  border-color: var(--accent);
  color: var(--text-card);
}
.grammar-hl-colors {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.grammar-hl-color {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 2px solid transparent;
  padding: 0;
  cursor: pointer;
}
.grammar-hl-dot-y { background: var(--hl-dot-y); }
.grammar-hl-dot-p { background: var(--hl-dot-p); }
.grammar-hl-dot-b { background: var(--hl-dot-b); }
.grammar-hl-color.is-selected {
  border-color: var(--text-card, var(--text-page));
  box-shadow: 0 0 0 1px var(--bg-card, var(--bg-page));
}
.grammar-hl-hint {
  font-size: 11px;
  color: var(--text-card-muted, var(--muted));
}
.grammar-hl-apply,
.grammar-hl-popover {
  position: fixed;
  z-index: 1200;
  background: var(--bg-card, #fff);
  color: var(--text-card, #000);
  border: 1px solid var(--ui-border);
  border-radius: 999px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.24);
}
.grammar-hl-apply {
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
}
.grammar-hl-popover {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
}
.grammar-hl-popover[hidden],
.grammar-hl-apply[hidden] {
  display: none !important;
}
.grammar-hl-pop-del {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--wrong);
  font-size: 12px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  padding: 2px 6px;
}
.label-row-hl {
  border-style: dashed;
}
```

- [ ] **Step 4: UI テストと全体テストスイートを実行してすべて通ることを確認する**

Run: `NODE_PATH=$(npm root -g) node tests/grammar-highlights-ui.test.js`
Expected: PASS

Run: `node tools/run_tests.mjs`
Expected: 全テスト PASS（0 failed）

- [ ] **Step 5: コミットする**

```bash
git add js/grammar-highlights.js js/grammar-drill.js js/keyboard.js css/app.css css/theme-ios.css tests/grammar-highlights-ui.test.js
git commit -m "feat(highlights): add explanation highlighter toolbar, selection UX, popover, and H shortcut"
```
