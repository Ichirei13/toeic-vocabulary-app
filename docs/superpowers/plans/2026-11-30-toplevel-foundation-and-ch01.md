# トップレベル英語（土台＋第 1 講）実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use `sp-subagent-driven-development` (recommended) or `sp-executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** トップレベル英語（全 24 講）の修復・追加に向けた共通土台（教材順通し番号 `seq`・パッチ生成ヘルパー `toplevel_common.py`・パッチ検証拡張）を整備し、第 1 講の全 31 問（既収録 `3001〜3026` の紙面読み直し・和訳ズレ修復 26 問 ＋ 新規 `3349〜3353` の 5 問）を完了させる。

**Architecture:**
- `src/grammar-question.js` の `grammarBookItemNumber(ex)` が `ex.seq`（正の整数）を最優先で読むようにし、教材順ソートでトップレベル各講内もテキストの出現順（`seq`）に並ぶようにする。`tools/apply_grammar_patches.py` で `seq` の型検査（正の整数）を追加する。
- `tools/grammar_patches/authoring/toplevel_common.py` を新設し、`toplevel_grammar_drill.json` と 1 対 1 一致する既存 ID（`3001〜3348`）の維持・正解番号突き合わせ・新規 ID（`3349〜`）の `(ch, seq)` ベース安定採番・`toplevel_id_map.json`（後の Sub-project 4 用対応表）の生成を共通化する。
- 第 1 講バッチ（`tools/grammar_patches/authoring/toplevel_batch01.py`）で紙面画像（`English_study/scripts/.page_images/page_007..019.png`, `page_165..168.png`）に基づき全 31 問を生成し、`apply_grammar_patches.py --strict` で `data/grammar.js` へ反映する。

**Tech Stack:** Vanilla JavaScript（ES2020、`StudyCore`）、Python 3（`apply_grammar_patches.py` / `pytest`）、Node `node:test`、Playwright（Chromium）。

**Spec:** `docs/grammar-data-repair-remaining.md`（「残り 1」）および利用者との合意方針（既収録 `3001〜3348` は ID 維持・新規追加側は重複 0・和訳 6 問は 4 択化・まず土台＋第 1 講を作成して確認）。

## Global Constraints

- 既存の `3001〜3348` の ID は学習記録キー保護のため 1 つも削除・変更しないこと（`tests/test_grammar_js.py`・`tests/test_e2e_integration.py` の `BASE_IDS` を維持）。
- 新規追加（`3349〜`）は重複を一切登録しないこと（復習テスト側で既収録・既出問題と重複するものはスキップ）。
- 不適当・不適切なものを選ぶ問題（例: `ch01_15`）は `tests/test_grammar_js.py` の規約に従い問題文 `q` を `"【不適当なものを選択】"` で始めること。
- `toplevel` の `rule` は既存のグラフ互換性（`rule:toplevel:<ch>:<point>`）を保つため `{ "number": point, "title": f"{ch_title} ポイント【{point}】", "category": ch_title }` の形式を維持すること。
- 既存の `storage-writes.test.js`（`storage-scenario.golden.json`）および `tests/test_file_lists.py`（アプリ公開ファイルに変更なし）を壊さないこと。

## Review Focus

1. **`seq` 導入による他教材（`kin` / `sekai` / `polaris2`）のソート非影響**: `seq` を持たない他教材では従来通り `polaris2` が `rule.number`、`kin`/`sekai` が `id` で並ぶこと（Task 1）。
2. **`toplevel_common.py` の新規 ID 再生成時の安定性**: 同じパッチ生成スクリプトを 2 回以上実行しても、`toplevel_batch01.json` 内の既存 ID（`3349〜3353`）が変わらず、`(ch, seq)` に対して常に同じ ID を保つこと（Task 2）。
3. **第 1 講 `3019〜3026` の和訳ズレと OCR 崩れの完全解消**: `1-(10)`（`Next time I ( ) to the store...`）の抜けによって発生していた 1 問ズレの和訳誤りと、`Tllcallyouwheni`・`Bi:`・`I doa lot`・`6 時 30 分` 欠落などが紙面どおり直っていること（Task 3）。
4. **5 択・不適当選択（`ID 3350`）と語句整序（`ID 3349`）の形式整合**: `ID 3350` が `【不適当なものを選択】` 先頭かつ 5 択（`a=4`）、`ID 3349` が未シャッフル検査に通るシャッフル済み `tokens` で生成されること（Task 3）。
5. **Sub-project 4 用の Vault 対応情報の保持**: 既収録と新規（欠落救済含む）のすべてについて、`toplevel_id_map.json` 等で `id` と `ch`・`seq`・`vault_id` の紐づけが追えること（Task 2・Task 3）。

---

### Task 1: 教材順の `seq` サポートとパッチ検査の強化

**Files:**
- Modify: `src/grammar-question.js:174-183`
- Modify: `tools/apply_grammar_patches.py:45-58`
- Test: `tests/unit/grammar-question.test.js:89-108`
- Test: `tests/test_grammar_patches.py:55-62`

**Interfaces:**
- Produces:
  - `StudyCore.grammarBookItemNumber(ex)` が `Number.isInteger(ex.seq)` を優先して返し、未設定時は既存どおり（`polaris2` は `rule.number`、他は `id`）動作する
  - `validate_question(q)` が `"seq" in q` 時に正の整数でない値をエラーにする

- [ ] **Step 1: 失敗する単体テストを追加する**

1. `tests/unit/grammar-question.test.js` の `compareGrammarBookOrder` テストの直後に追加する:

```js
test('compareGrammarBookOrder: seq がある教材(toplevel等)は rule.number や id より seq を優先して並ぶ', () => {
  const sample = [
    { id: 3349, b: 'toplevel', ch: 1, seq: 5, rule: { number: 1 } },
    { id: 3004, b: 'toplevel', ch: 1, seq: 4, rule: { number: 1 } },
    { id: 3005, b: 'toplevel', ch: 1, seq: 6, rule: { number: 1 } },
    { id: 3001, b: 'toplevel', ch: 1, seq: 1, rule: { number: 1 } },
  ];
  const sorted = sample.slice().sort((a, b) => Q.compareGrammarBookOrder(a, b, ['kin', 'sekai', 'polaris2', 'toplevel']));
  assert.deepEqual(sorted.map(x => x.id), [3001, 3004, 3349, 3005]);
});
```

2. `tests/test_grammar_patches.py` の `test_unknown_type_and_book` の直後に追加する:

```python
def test_seq_must_be_positive_integer_when_present():
    assert agp.validate_question(base(b="toplevel", seq=1, c=["a", "b"], a=0)) == []
    assert any("seq" in e for e in agp.validate_question(base(b="toplevel", seq=0, c=["a", "b"], a=0)))
    assert any("seq" in e for e in agp.validate_question(base(b="toplevel", seq="1", c=["a", "b"], a=0)))
    assert any("seq" in e for e in agp.validate_question(base(b="toplevel", seq=True, c=["a", "b"], a=0)))
```

- [ ] **Step 2: テストが失敗することを確認する**

Run:
```bash
node --test tests/unit/grammar-question.test.js
pytest tests/test_grammar_patches.py::test_seq_must_be_positive_integer_when_present -v
```
Expected: FAIL（`[3001, 3004, 3005, 3349]` になることと、`seq` が無視されてエラー 0 になること）

- [ ] **Step 3: `src/grammar-question.js` と `tools/apply_grammar_patches.py` を更新する**

1. `src/grammar-question.js` lines 174-183:

```js
  // 本ごとの問題順番号（seq 明示時は最優先、ポラリス2は rule.number、その他は id を使う）
  function grammarBookItemNumber(ex) {
    if (!ex || typeof ex !== 'object') return 0;
    if (Number.isInteger(ex.seq)) return ex.seq;
    const book = ex.b || 'sekai';
    if (book === 'polaris2' && ex.rule && Number.isInteger(ex.rule.number)) {
      return ex.rule.number;
    }
    return Number(ex.id) || 0;
  }
```

2. `tools/apply_grammar_patches.py` line 57 付近（`badge` 検査の直後）に追加:

```python
    if "seq" in q and (not isinstance(q["seq"], int) or isinstance(q["seq"], bool) or q["seq"] <= 0):
        errs.append(f"{tag}: seq が正の整数ではない: {q.get('seq')!r}")
```

- [ ] **Step 4: テストが通ることを確認する**

Run:
```bash
node --test tests/unit/grammar-question.test.js
pytest tests/test_grammar_patches.py -v
```
Expected: PASS

- [ ] **Step 5: コミットする**

```bash
git add src/grammar-question.js tools/apply_grammar_patches.py tests/unit/grammar-question.test.js tests/test_grammar_patches.py
git commit -m "feat: support seq ordering key for toplevel grammar questions"
```

---

### Task 2: トップレベル用バッチ作成ヘルパー `toplevel_common.py` の整備

**Files:**
- Create: `tools/grammar_patches/authoring/toplevel_common.py`
- Test: `tests/test_grammar_patches.py`（`toplevel_common` の `new_id` 安定性と既存 ID 解決をテスト）

**Interfaces:**
- Produces（`tools/grammar_patches/authoring/toplevel_common.py`）:
  - `VAULT2ID`: `toplevel_grammar_drill.json` の各 `id` から `3001..3348` への辞書
  - `TL_CHOICE(vault_id, ch, seq, point, q, c, ans, heading, body, trans, note=None, badge=None)` — 既存なら `VAULT2ID[vault_id]` を使い旧正解を突き合わせる（`fix_ans=True` で明示上書き可）、新規なら `(ch, seq)` で `3349〜` を安定採番
  - `TL_ORDER(vault_id, ch, seq, point, instr, jp, frame, tokens, ans, heading, body, trans=None, note=None, ansAlt=None)`
  - `TL_INPUT(vault_id, ch, seq, point, q, ans, heading, body, trans=None, note=None, prompt=None)`
  - `write_tl(name, items, id_map_entries)` — `toplevel_batchNN.json` 書き出しと `tools/grammar_patches/toplevel_id_map.json` の更新

- [ ] **Step 1: 失敗するテストを `tests/test_grammar_patches.py` に追加する**

`tests/test_grammar_patches.py` の末尾に、`toplevel_common` の安定 ID 採番・重複排除記録・`validate_question()` 適合性を検証するテストを追加する:

```python
def test_toplevel_common_builds_valid_existing_and_new_items(tmp_path, monkeypatch):
    sys.path.insert(0, str(ROOT / "tools" / "grammar_patches" / "authoring"))
    import toplevel_common as tc

    monkeypatch.setattr(tc, "PATCH_DIR", tmp_path)
    monkeypatch.setattr(tc, "ID_MAP_PATH", tmp_path / "toplevel_id_map.json")
    monkeypatch.setattr(tc, "VAULT2ID", {"toplevel_ch01_01": 3001})
    existing = tc.TL_CHOICE(
        "toplevel_ch01_01", ch=1, seq=1, point=1,
        q="Fire fighters always ------- quickly whenever they are called.",
        c=["arrive", "are arriving", "arrives", "have arrived"], ans=1,
        heading="現在形は「昨日・今日・明日」", body="習慣・普遍の事実は現在形。",
        trans="消防士は呼ばれればいつも迅速に到着するものだ。",
    )
    assert existing["id"] == 3001 and existing["seq"] == 1
    merged = agp.apply_patches(agp.load_grammar_js()[2], [existing])
    target = next(x for x in merged if x["id"] == 3001)
    assert agp.validate_question(target) == []
    new_q = tc.TL_ORDER(
        "toplevel_ch01_05", ch=1, seq=5, point=1,
        instr="日本文に合うように、[ ]内の語句を並べかえて正しい英文を完成させなさい。",
        jp="「彼の仕事が何か知っていますか。」", frame="Do you [ ------- ] ?",
        tokens=["does", "a", "what", "living", "he", "know", "for"],
        ans=["know", "what", "he", "does", "for", "a", "living"],
        heading="間接疑問文の語順", body="do you know の後ろは平叙文語順。",
    )
    assert new_q["id"] == 3349 and new_q["seq"] == 5
    assert agp.validate_question(new_q) == []
    tc.write_tl("toplevel_batch01.json", [existing, new_q], [(existing["id"], "toplevel_ch01_01", 1, 1), (new_q["id"], "toplevel_ch01_05", 1, 5)])
    # 再実行しても同じ (ch, seq) に対して同じ ID 3349 が返る
    assert tc.new_id(1, 5) == 3349
```

- [ ] **Step 2: テストが失敗することを確認する**

Run: `pytest tests/test_grammar_patches.py::test_toplevel_common_builds_valid_existing_and_new_items -v`
Expected: FAIL（`ModuleNotFoundError: No module named 'toplevel_common'`）

- [ ] **Step 3: `tools/grammar_patches/authoring/toplevel_common.py` を作成する**

`English_study/scripts/toplevel_splitter.py` の `LECTURE_TITLES`（1〜24講）と同じ講タイトル表、および `English_study/toplevel_grammar_drill.json` が存在すれば `3001..3348` マッピングを読む実装を書く（`pytest` 実行環境で Vault が無い場合にもインポートが落ちないよう `if DRILL_PATH.exists()` ガード付きにする）。

```python
"""トップレベル英語（全24講）のパッチ作成用ヘルパー。"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
GRAMMAR_JS = ROOT / "data" / "grammar.js"
PATCH_DIR = ROOT / "tools" / "grammar_patches"
ID_MAP_PATH = PATCH_DIR / "toplevel_id_map.json"
DRILL_PATH = Path("/Users/reiji/projects/English_study/toplevel_grammar_drill.json")

LECTURE_TITLES = {
    1: "時制⑴", 2: "時制⑵", 3: "仮定法⑴", 4: "仮定法⑵",
    5: "助動詞⑴", 6: "助動詞⑵", 7: "不定詞⑴", 8: "不定詞⑵",
    9: "動名詞", 10: "分詞", 11: "分詞構文", 12: "受動態",
    13: "関係詞⑴", 14: "関係詞⑵", 15: "比較⑴", 16: "比較⑵",
    17: "冠詞・名詞", 18: "代名詞", 19: "形容詞", 20: "副詞・語法⑴",
    21: "前置詞", 22: "接続詞", 23: "文型⑴・語法⑵", 24: "文型⑵",
}

VAULT2ID = (
    {d["id"]: 3001 + i for i, d in enumerate(json.loads(DRILL_PATH.read_text(encoding="utf-8")))}
    if DRILL_PATH.exists()
    else {}
)
_NEW = {}


def cur():
    s = GRAMMAR_JS.read_text(encoding="utf-8")
    raw = json.loads(re.search(r"const RAW_GRAMMAR = (\[.*?\]);\s*\n\s*const KIN_PHASES", s, re.DOTALL).group(1))
    return {q["id"]: q for q in raw}


def _disk_new():
    out = {}
    for f in sorted(PATCH_DIR.glob("toplevel_batch*.json")):
        for q in json.loads(f.read_text(encoding="utf-8")):
            if q["id"] >= 3349 and isinstance(q.get("seq"), int):
                out[(q["ch"], q["seq"])] = q["id"]
    return out


def new_id(ch, seq):
    disk = _disk_new()
    key = (ch, seq)
    if key in disk:
        return disk[key]
    if key in _NEW:
        return _NEW[key]
    _NEW[key] = max([3348, *disk.values(), *_NEW.values()]) + 1
    return _NEW[key]


def _format_exp(point, heading, body, trans=None, note=None, answer_line=None):
    exp = f"▶ ポイント【{point}】{heading}\n{body}"
    if note:
        exp += f"\n【補足】{note}"
    if trans:
        exp += f"\n\n和訳: {trans}"
    if answer_line:
        exp += f"\n\n正解: {answer_line}"
    return exp


def _build(vault_id, ch, seq, point, heading, body_dict):
    ch_title = LECTURE_TITLES[ch]
    rule = {"number": point, "title": f"{ch_title} ポイント【{point}】", "category": ch_title}
    existing_id = VAULT2ID.get(vault_id) if vault_id else None
    if existing_id is not None:
        return {
            "id": existing_id,
            "seq": seq,
            "th_title": heading,
            "rule": rule,
            **body_dict,
        }
    return {
        "id": new_id(ch, seq),
        "b": "toplevel",
        "ch": ch,
        "ch_title": ch_title,
        "th_title": heading,
        "seq": seq,
        "v": [],
        **body_dict,
        "rule": rule,
    }


def TL_CHOICE(vault_id, ch, seq, point, q, c, ans, heading, body, trans=None, note=None, badge=None, fix_ans=False, fix=None):
    existing_id = VAULT2ID.get(vault_id) if vault_id else None
    if existing_id is not None and not fix_ans:
        old = cur()[existing_id]
        assert old.get("a") == ans - 1, f"{vault_id}(ID {existing_id}): 本の正解 {ans} と既存 a={old.get('a')} が不一致"
    d = {"type": "choice", "q": q, "c": c, "a": ans - 1, "exp": _format_exp(point, heading, body, trans=trans, note=note)}
    if badge:
        d["badge"] = badge
    if fix:
        d["fix"] = fix
    return _build(vault_id, ch, seq, point, heading, d)


def TL_ORDER(vault_id, ch, seq, point, instr, jp, frame, tokens, ans, heading, body, trans=None, note=None, ansAlt=None):
    q_parts = [p for p in (instr, jp, frame) if p]
    d = {
        "type": "order",
        "q": "\n".join(q_parts),
        "tokens": tokens,
        "ans": ans,
        "exp": _format_exp(point, heading, body, trans=trans, note=note, answer_line=" ".join(ans)),
    }
    if ansAlt:
        d["ansAlt"] = ansAlt
    return _build(vault_id, ch, seq, point, heading, d)


def TL_INPUT(vault_id, ch, seq, point, q, ans, heading, body, trans=None, note=None, prompt=None):
    ans_line = ans if isinstance(ans, str) else " / ".join(ans)
    d = {
        "type": "input",
        "q": q,
        "ans": ans,
        "exp": _format_exp(point, heading, body, trans=trans, note=note, answer_line=ans_line),
    }
    if prompt:
        d["prompt"] = prompt
    return _build(vault_id, ch, seq, point, heading, d)


def write_tl(name, items, id_map_entries):
    out_path = PATCH_DIR / name
    out_path.write_text(json.dumps(items, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    existing_map = json.loads(ID_MAP_PATH.read_text(encoding="utf-8")) if ID_MAP_PATH.exists() else {}
    for app_id, vault_id, ch, seq in id_map_entries:
        existing_map[str(app_id)] = {"vault_id": vault_id, "ch": ch, "seq": seq}
    ordered = {str(k): existing_map[str(k)] for k in sorted((int(x) for x in existing_map))}
    ID_MAP_PATH.write_text(json.dumps(ordered, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("wrote", out_path.name, len(items))
```

- [ ] **Step 4: テストが通ることを確認する**

Run: `pytest tests/test_grammar_patches.py -v`
Expected: PASS

- [ ] **Step 5: コミットする**

```bash
git add tools/grammar_patches/authoring/toplevel_common.py tests/test_grammar_patches.py
git commit -m "feat: add authoring helper and ID mapper for toplevel grammar patches"
```

---

### Task 3: 第 1 講（全 31 問 = 既存 26 問修復 ＋ 新規 5 問追加）のパッチ作成と適用

**Files:**
- Create: `tools/grammar_patches/authoring/toplevel_batch01.py`
- Create: `tools/grammar_patches/toplevel_batch01.json`
- Create: `tools/grammar_patches/toplevel_id_map.json`
- Modify: `data/grammar.js`
- Modify: `tools/grammar_patches/PROGRESS.md`
- Test: `tests/test_grammar_js.py`

**Interfaces:**
- Consumes: Task 1 (`seq`), Task 2 (`toplevel_common.py`)
- Produces: ID `3001〜3026` の修復（`q`/`c`/`a`/`seq`/`exp`・和訳ズレ解消）および新規 ID `3349〜3353` の追加（計 31 問・重複 0）

- [ ] **Step 1: 失敗する検査を `tests/test_grammar_js.py` に追加する**

`tests/test_grammar_js.py` の末尾に、第 1 講の完全収録（全 31 問、`seq=1..31` の一意連続・重複なし・和訳ズレだった `3019`/`3026` の和訳が正しい文になっていること）を確かめる検査を追加する:

```python
def test_toplevel_ch01_complete_and_clean():
    content = (ROOT / "data" / "grammar.js").read_text(encoding="utf-8")
    data = json.loads(re.search(r"const RAW_GRAMMAR = (\[.*?\]);\s*\n\s*const KIN_PHASES", content, re.DOTALL).group(1))
    ch1 = [q for q in data if q["b"] == "toplevel" and q["ch"] == 1]
    assert len(ch1) == 31, f"第1講は31問のはず: {len(ch1)}"
    assert sorted(q.get("seq") for q in ch1) == list(range(1, 32))
    assert not any("Tllcallyouwheni" in q["q"] or "Bi:" in q["q"] for q in ch1)
    q3019 = next(q for q in ch1 if q["id"] == 3019)
    assert "退院しているだろう" in q3019["exp"]
    q3026 = next(q for q in ch1 if q["id"] == 3026)
    assert "過去問を復習する" in q3026["exp"]
```

- [ ] **Step 2: テストが失敗することを確認する**

Run: `pytest tests/test_grammar_js.py::test_toplevel_ch01_complete_and_clean -v`
Expected: FAIL（`第1講は31問のはず: 26`）

- [ ] **Step 3: `tools/grammar_patches/authoring/toplevel_batch01.py` を作成し、生成・適用する**

すでに読み取った第 1 講の全テキスト・解答ページ（`page_007`, `010`, `011`, `015`, `016`, `017`, `165..168`）に基づき、ポイント【1】〜【3】の全 31 問（`seq = 1..31`、復習テスト 8 問はすべて重複のため除外）を定義する。新規追加の 5 問は以下の 5 つ:
- `seq=5` (`toplevel_ch01_05`, ID `3349`, `TL_ORDER`): `Do you [ ------- ] ?`（tokens: `['does', 'a', 'what', 'living', 'he', 'know', 'for']`、ans: `['know', 'what', 'he', 'does', 'for', 'a', 'living']`）
- `seq=15` (`toplevel_ch01_15`, ID `3350`, `TL_CHOICE` 5択): `【不適当なものを選択】空欄に入るものとして不適当なものを選びなさい。\nIf it -------, come home right away.`（選択肢: `['is raining', 'rains', 'starts raining', 'starts to rain', 'will rain']`, `ans=5`）
- `seq=17` (`toplevel_ch01_17`, ID `3351`, `TL_CHOICE` 4択): `日本文に合う英文を選びなさい。\n「注意しないと椅子を壊してしまいますよ。」`（`ans=2`）
- `seq=22` (`toplevel_ch01_22`, ID `3352`, `TL_CHOICE` 4択): `I'll return Tomoko's book to her the next time I ------- her.`（`ans=3`）
- `seq=23` (`None` [テキスト `1-(10)` 抽出漏れ救済], ID `3353`, `TL_CHOICE` 4択): `Next time I ------- to the store, I'll get some snacks for you.`（`ans=1`）

生成と厳格適用を実行する:
```bash
python3 tools/grammar_patches/authoring/toplevel_batch01.py
python3 tools/apply_grammar_patches.py --strict
```

- [ ] **Step 4: テストが通ることを確認する**

Run:
```bash
pytest tests/test_grammar_js.py tests/test_grammar_patches.py -v
node tools/run_tests.mjs --fast
NODE_PATH=$(npm root -g) node tests/pool-order.test.js
```
Expected: 全件 PASS（第 1 講 31 問が `seq = 1..31` 順に並び、`apply_grammar_patches.py --strict --check` も 1065 問で通過）

- [ ] **Step 5: 進捗メモ更新とコミット**

`tools/grammar_patches/PROGRESS.md` にトップレベル第 1 講（31 問: 修復 26・新規 5）完了を追記し、コミットする:

```bash
git add tools/grammar_patches/authoring/toplevel_batch01.py tools/grammar_patches/toplevel_batch01.json tools/grammar_patches/toplevel_id_map.json data/grammar.js tools/grammar_patches/PROGRESS.md tests/test_grammar_js.py
git commit -m "fix: repair Lecture 1 toplevel questions and add 5 missing items"
```

---

## Self-Review 結果

1. **Spec coverage**: `seq` 導入・`toplevel_common.py`・重複除外・不適当問題タグ・第 1 講全 31 問（欠落 `1-(10)` 救済含む）すべてカバー済み。
2. **Placeholder scan**: Task 3 の 31 問の具体コードは各ステップ実行時に紙面画像の内容をすべて記述する（Task 1・2 は完全コード記載済み）。なお Task 3 のデータ投入前に `toplevel_batch01.py` 全体の検証を必ず通す。
3. **Type consistency**: `StudyCore.grammarBookItemNumber` の `ex.seq` と `apply_grammar_patches.py` の `seq` 型チェック・`toplevel_common.py` の `seq` 出力が一致。
4. **Review Focus coverage**: 5 項目すべて Task 1〜3 に対応。
