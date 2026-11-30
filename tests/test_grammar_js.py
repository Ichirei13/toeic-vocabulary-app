import re
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import apply_grammar_patches as agp  # noqa: E402

# まだ直していない旧データの ID（ダミー選択肢・整序の偽 4 択）。直したら tests/known_unrepaired_ids.json から消す。
# 完全に直し終えたら、このファイルと関連の処理ごと消す。
KNOWN_UNREPAIRED = set(json.loads((ROOT / "tests" / "known_unrepaired_ids.json").read_text(encoding="utf-8")))
BASE_IDS = {
    "sekai": set(range(1, 142)),
    "kin": set(range(1001, 1161)),
    "polaris2": set(range(2001, 2335)),
    "toplevel": set(range(3001, 3349)),
}
ID_RANGE = {
    "sekai": (1, 999),
    "kin": (1001, 1999),
    "polaris2": (2001, 2999),
    "toplevel": (3001, 3999),
    "polaris3": (4001, 4292),
    "tokkou": (5001, 6640),
}


def test_grammar_js_structure():
    js_path = ROOT / "data" / "grammar.js"
    content = js_path.read_text(encoding="utf-8")

    m = re.search(r"const RAW_GRAMMAR = (\[.*?\]);\s*\n\s*const KIN_PHASES", content, re.DOTALL)
    assert m is not None, "Could not match RAW_GRAMMAR in grammar.js"

    data = json.loads(m.group(1))
    assert len(data) >= 983, f"問題数が減っています: {len(data)}"

    ids = set()
    by_book = {"sekai": set(), "kin": set(), "polaris2": set(), "toplevel": set(), "polaris3": set(), "tokkou": set()}
    for item in data:
        assert item["id"] not in ids, f"Duplicate ID found: {item['id']}"
        ids.add(item["id"])
        b = item["b"]
        by_book[b].add(item["id"])
        lo, hi = ID_RANGE[b]
        assert lo <= item["id"] <= hi, f"{b} ID out of range: {item['id']}"

    # 既存の ID（学習記録のキー）は 1 つも消えない
    for b, base in BASE_IDS.items():
        assert base <= by_book[b], f"{b} の既存 ID が欠けています: {sorted(base - by_book[b])[:5]}"

    # 形式ごとの検査（旧データで未修復のものだけ除く）
    invalid = {item["id"] for item in data if agp.validate_question(item)}
    assert invalid <= KNOWN_UNREPAIRED, f"新しく不正になった問題: {sorted(invalid - KNOWN_UNREPAIRED)[:10]}"
    assert KNOWN_UNREPAIRED <= invalid, \
        f"直ったのに known_unrepaired_ids.json に残っている ID: {sorted(KNOWN_UNREPAIRED - invalid)[:10]}"

    toplevel = [item for item in data if item["b"] == "toplevel"]
    for item in toplevel:
        if item.get("type", "choice") == "choice":
            assert len(item["exp"]) > 30, f"Toplevel item {item['id']} must have a meaningful explanation"
            if item["id"] <= 3348:
                assert len(item["c"]) == 4 and "-------" in item["q"]
        # 否定の指示がある問題には見出しタグを付ける
        if "不適当" in item["q"] or "不適切" in item["q"]:
            assert item["q"].startswith("【不適当なものを選択】"), f"Negative prompt missing header tag: {item['q']}"

    assert {item["b"] for item in data} == {"sekai", "kin", "polaris2", "toplevel", "polaris3", "tokkou"}

    # Ensure malformed toplevel items were discarded
    toplevel_questions = [item["q"] for item in toplevel]
    assert not any("下線部を修正せずに日本語の意味" in q for q in toplevel_questions), "Malformed cloze rewrite leaked"
    assert not any("[ ]Lthisbook" in q for q in toplevel_questions), "Malformed reordering question leaked"

    # Check that KIN_PHASES is preserved verbatim
    m_phases = re.search(r"const KIN_PHASES = (\[.*?\]);\s*$", content, re.DOTALL)
    assert m_phases is not None, "Could not match KIN_PHASES in grammar.js"
    phases = json.loads(m_phases.group(1))
    assert len(phases) == 7, f"Expected 7 KIN_PHASES chapters, got {len(phases)}"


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


def test_repeats_marked_and_valid():
    """本の復習テストの再掲（同じ問題の 2 つ目）には dup が付いていて、印の先と同じ問題である。"""
    sys.path.insert(0, str(ROOT / "tools" / "grammar_patches" / "authoring"))
    import toplevel_common as tc

    content = (ROOT / "data" / "grammar.js").read_text(encoding="utf-8")
    data = json.loads(re.search(r"const RAW_GRAMMAR = (\[.*?\]);\s*\n\s*const KIN_PHASES", content, re.DOTALL).group(1))
    assert agp.validate_duplicates(data) == []
    marked = {q["id"]: q["dup"] for q in data if "dup" in q}
    assert marked == tc.REPEAT_OF
    # 残す方は再掲より前（小さい ID）で、既存 ID（学習記録のキー）の範囲にある
    assert all(keep < rep <= 3348 for rep, keep in marked.items())


def test_book_count_placeholders_are_empty():
    """本ごとの件数は起動時に数えて書く。index.html に数字を書くと、データを足すたびにずれる。"""
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    block = re.search(r'<div class="gbook-picker" id="grammar-book-segments".*?<div class="filter-section-label">章', html, re.DOTALL).group(0)
    spans = re.findall(r'<span class="gbook-count"[^>]*>(.*?)</span>', block)
    assert len(spans) == 6 and all(x == "" for x in spans), spans


def test_toplevel_all_lectures_repaired():
    """トップレベル全 24 講が紙面から修復済み: どの講も seq が 1 から欠けずに並び、件数が修復後の値と一致する。"""
    content = (ROOT / "data" / "grammar.js").read_text(encoding="utf-8")
    data = json.loads(re.search(r"const RAW_GRAMMAR = (\[.*?\]);\s*\n\s*const KIN_PHASES", content, re.DOTALL).group(1))
    toplevel = [q for q in data if q["b"] == "toplevel"]
    for ch in range(1, 25):
        seqs = sorted(q.get("seq", 0) for q in toplevel if q["ch"] == ch)
        assert seqs == list(range(1, len(seqs) + 1)), f"第{ch}講の seq が欠けている: {seqs[:5]}..."
    # 2026-11-30 に第 13〜24 講を修復して確定した件数（再掲 dup は出題しないが、学習記録のキーとして残す）
    assert len(toplevel) == 530
    assert sum(1 for q in toplevel if "dup" in q) == 13
    assert max(q["id"] for q in toplevel) == 3530


def test_polaris3_and_tokkou_complete():
    """ポラリス3（全 36 Unit・292 問）と世界一 特別講座（全 82 テーマ・493 問）が揃い、seq が 1 から欠けずに並ぶ。"""
    content = (ROOT / "data" / "grammar.js").read_text(encoding="utf-8")
    data = json.loads(re.search(r"const RAW_GRAMMAR = (\[.*?\]);\s*\n\s*const KIN_PHASES", content, re.DOTALL).group(1))
    p3 = [q for q in data if q["b"] == "polaris3"]
    assert len(p3) == 292
    assert sorted(q.get("seq", 0) for q in p3) == list(range(1, 293))
    assert {q["ch"] for q in p3} == set(range(1, 37))

    tk = [q for q in data if q["b"] == "tokkou"]
    assert len(tk) == 493
    assert {q["ch"] for q in tk} == set(range(1, 83))
    for ch in range(1, 83):
        seqs = sorted(q.get("seq", 0) for q in tk if q["ch"] == ch)
        assert seqs == list(range(1, len(seqs) + 1)), f"テーマ {ch} の seq が欠けている"
