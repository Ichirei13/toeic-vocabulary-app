"""tools/vault_sync/merge_analysis.py（1 問分析の統合）のテスト（Vault 不要）。"""
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "vault_sync"))
import merge_analysis as ma  # noqa: E402

CONCEPTS = ["関係代名詞・関係副詞", "比較級・最上級"]
TRAPS = ["Trap_12_関係詞の完全文・不完全文と先行詞", "Trap_15_比較構文の対象一致・強調語・慣用表現"]
RAW = [
    {"id": 3001, "b": "toplevel", "q": "I live in Chiba, ------- is near Tokyo.", "c": ["where", "which"], "a": 1},
    {"id": 3002, "b": "toplevel", "type": "order", "q": "並べかえ", "tokens": ["b", "a"], "ans": ["happier", "than"]},
]
MAP = {"3001": {"vault_id": "toplevel_ch13_01"}, "3002": {"vault_id": "toplevel_ch15_app3002"}}
PATHS = {"toplevel_ch13_01": "03_Questions/T/toplevel_ch13_01_Q001.md", "toplevel_ch15_app3002": "03_Questions/T/toplevel_ch15_app3002_Q002.md"}


def rec(i, pc, point, **kw):
    return {"app_id": i, "primary_concept": pc, "secondary_concepts": [], "traps": [], "solve_type": "文構造", "point": point, **kw}


def base():
    return {"concepts": CONCEPTS, "traps": TRAPS, "solve_types": ma.SOLVE_TYPES,
            "questions": {"3001": {"app_id": 3001, "book": "toplevel", "vault_file": "old.md", "vault_practice_id": 2001,
                                   "primary_concept": "関係代名詞・関係副詞", "secondary_concepts": [], "traps": [],
                                   "solve_type": "文構造", "point": "古い着眼点の文をここに置いておく"}}}


def test_merge_adds_and_refreshes_vault_file():
    a = base()
    stats = ma.merge(a, [rec(3002, "比較級・最上級", "比べる二者がそろうように比較の形を組み立てる")], RAW, MAP, PATHS)
    assert stats == {"replaced": 0, "added": 1}
    q = a["questions"]
    assert q["3001"]["vault_file"] == PATHS["toplevel_ch13_01"] and q["3001"]["vault_practice_id"] == 3001
    assert q["3002"]["vault_file"] == PATHS["toplevel_ch15_app3002"] and q["3002"]["book"] == "toplevel"


@pytest.mark.parametrize("bad, msg", [
    (rec(3002, "比較級・最上級", "短い"), "長さ"),
    (rec(3002, "比較級・最上級", "(A) を選ぶために比較の形を確かめておく必要"), "ネタバレ"),
    (rec(3002, "比較級・最上級", "happier を使って比べる二者をそろえる形を作る"), "正解の語"),
    (rec(3002, "比較級・最上級", "比べる二者がそろうように比較の形を組み立てる", traps=[TRAPS[0]]), "Trap_12"),
    (rec(3002, "存在しない概念", "比べる二者がそろうように比較の形を組み立てる"), "primary_concept"),
])
def test_merge_rejects_bad_records(bad, msg):
    with pytest.raises(ValueError, match=msg):
        ma.merge(base(), [bad], RAW, MAP, PATHS)


def test_merge_requires_every_question():
    with pytest.raises(ValueError, match="分析の無い問題"):
        ma.merge(base(), [], RAW, MAP, PATHS)
