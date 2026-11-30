"""tools/vault_sync/app_question_map.py（アプリの問題と Vault のノードの対応表）のテスト。"""
import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "vault_sync"))
import apply_grammar_patches as agp  # noqa: E402
import app_question_map as aqm  # noqa: E402

from test_e2e_integration import ENGLISH_STUDY_DIR  # noqa: E402


def tq(i, ch, seq, **kw):
    return {"id": i, "b": "toplevel", "ch": ch, "seq": seq, **kw}


def test_sekai_kin_polaris_rules():
    raw = [{"id": 5, "b": "sekai"}, {"id": 1003, "b": "kin"},
           {"id": 2001, "b": "polaris2", "rule": {"number": 1}},
           {"id": 2335, "b": "polaris2", "rule": {"number": 11}},
           {"id": 4001, "b": "polaris3", "rule": {"number": 1}},
           {"id": 5001, "b": "tokkou", "ch": 1, "seq": 1}]
    vault = {"sekai_5", "kin_3", "polaris2_001", "polaris3_001"}
    q = aqm.build_map(raw, vault, {})["questions"]
    assert q["5"] == {"vault_id": "sekai_5", "book": "sekai"}
    assert q["1003"]["vault_id"] == "kin_3"
    assert q["2001"] == {"vault_id": "polaris2_001", "book": "polaris2"}
    assert q["2335"] == {"vault_id": "polaris2_011", "book": "polaris2", "new_note": True}
    assert q["4001"] == {"vault_id": "polaris3_001", "book": "polaris3"}
    assert q["5001"] == {"vault_id": "tokkou_ch01_01", "book": "tokkou", "new_note": True}


def test_toplevel_fills_gaps_between_anchors_in_book_order():
    # 既存 3001・3002 が目印（ノード 01・05）。新規 seq 2〜4 は間の 02〜04 に順に入る。再掲は目印にしない
    raw = [tq(3001, 1, 1), tq(3990, 1, 2), tq(3991, 1, 3), tq(3992, 1, 4), tq(3002, 1, 5),
           tq(3003, 1, 6, dup=3001), tq(3993, 1, 7)]
    vault = {f"toplevel_ch01_{n:02d}" for n in range(1, 10)}
    idmap = {"3001": {"vault_id": "toplevel_ch01_01"}, "3002": {"vault_id": "toplevel_ch01_05"},
             "3003": {"vault_id": "toplevel_ch01_09"}}
    q = aqm.build_map(raw, vault, idmap)["questions"]
    assert [q[str(i)]["vault_id"][-2:] for i in (3990, 3991, 3992, 3993)] == ["02", "03", "04", "06"]
    assert q["3003"] == {"vault_id": "toplevel_ch01_09", "book": "toplevel", "dup_of": 3001}


def test_rejects_two_questions_on_one_note_and_missing_notes():
    with pytest.raises(ValueError, match="2 問"):
        aqm.check_map([], {1: {"vault_id": "sekai_1"}, 2: {"vault_id": "sekai_1"}}, {"sekai_1"})
    with pytest.raises(ValueError, match="Vault に無い"):
        aqm.check_map([{"id": 1, "b": "sekai"}], {1: {"vault_id": "sekai_1"}}, set())


def test_rejects_toplevel_order_mismatch():
    raw = [tq(3001, 1, 1), tq(3002, 1, 2)]
    entries = {3001: {"vault_id": "toplevel_ch01_05"}, 3002: {"vault_id": "toplevel_ch01_02"}}
    with pytest.raises(ValueError, match="並び"):
        aqm.check_map(raw, entries, {"toplevel_ch01_05", "toplevel_ch01_02"})


@pytest.mark.skipif(not ENGLISH_STUDY_DIR.exists(), reason="English_study の Vault が無い環境（CI など）")
def test_vault_map_is_up_to_date():
    """Vault の app_question_map.json が、今の grammar.js から作り直した対応表と同じ（データを変えたら作り直す）。"""
    _, _, raw = agp.load_grammar_js()
    tl_idmap = json.loads(aqm.TOPLEVEL_ID_MAP.read_text(encoding="utf-8"))
    # new_note（ノードがまだ無い）の印は、段 2 でノードを作ると消えるので比べない
    strip = lambda m: {k: {kk: vv for kk, vv in v.items() if kk != "new_note"} for k, v in m["questions"].items()}
    saved = json.loads((ENGLISH_STUDY_DIR / aqm.MAP_NAME).read_text(encoding="utf-8"))
    built = aqm.build_map(raw, aqm.load_vault_note_ids(ENGLISH_STUDY_DIR), tl_idmap)
    assert strip(built) == strip(saved)
    assert len(saved["questions"]) == len(raw)
