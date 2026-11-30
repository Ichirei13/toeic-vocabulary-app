"""tools/vault_sync/write_back.py（修復済みデータを Vault の教材 JSON に書き戻す）のテスト（Vault 不要）。"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "vault_sync"))
import write_back as wb  # noqa: E402


def test_split_exp_separates_translation_and_drops_answer_line():
    assert wb.split_exp("▶ ポイント【1】見出し\n本文\n\n和訳: 訳文\n\n正解: a b c") == ("▶ ポイント【1】見出し\n本文", "訳文")
    assert wb.split_exp("本文だけ") == ("本文だけ", "")


def test_app_content_per_type():
    choice = {"q": "He -------.", "c": ["go", "goes"], "a": 1, "exp": "解説\n\n和訳: 彼は行く。", "fix": "went"}
    c = wb.app_content(choice)
    assert c["choices"] == ["go", "goes"] and c["answer"] == 1
    assert c["answer_text"] == "goes → went" and c["translation"] == "彼は行く。"
    order = {"type": "order", "q": "並べかえ\n[ ------- ].", "tokens": ["b", "a"], "ans": ["a", "b"], "exp": "解説\n\n正解: a b"}
    o = wb.app_content(order)
    assert o["choices"] == [] and o["answer"] == -1 and o["answer_text"] == "a b"
    assert o["question"].endswith("語句: [ b / a ]") and o["explanation"] == "解説"
    inp = wb.app_content({"type": "input", "q": "英作文", "ans": ["A.", "B."], "exp": "解説"})
    assert inp["answer_text"] == "A. ／ B."


def test_write_back_updates_adds_and_copies_review_notes():
    raw = [
        {"id": 2001, "b": "polaris2", "q": "Q1 -------.", "c": ["x", "y"], "a": 0, "exp": "e1", "rule": {"number": 1, "title": "r1"}},
        {"id": 2335, "b": "polaris2", "q": "Q11 -------.", "c": ["x", "y"], "a": 1, "exp": "e11", "rule": {"number": 11, "title": "r11"}},
        {"id": 3001, "b": "toplevel", "ch": 1, "ch_title": "時制⑴", "q": "T1 -------.", "c": ["p", "q"], "a": 1, "exp": "t1",
         "rule": {"number": 1, "title": "x"}},
    ]
    app_map = {"2001": {"vault_id": "polaris2_001"}, "2335": {"vault_id": "polaris2_011"}, "3001": {"vault_id": "toplevel_ch01_01"}}
    polaris = [{"id": "polaris2_001", "number": 1, "rule_title": "Vault のルール名", "question": "OCR ごみ", "choices": ["①", "②"], "answer": 1}]
    toplevel = [
        {"id": "toplevel_ch01_01", "chapter": 1, "rule_number": 1, "rule_title": "時制⑴ ポイント【1】", "question": "ごみ"},
        {"id": "toplevel_ch01_31", "chapter": 1, "rule_number": 1, "rule_title": "時制⑴ ポイント【1】", "question": "ごみ（復習）"},
    ]
    stats = wb.write_back(raw, app_map, polaris, toplevel, [("toplevel_ch01_01", "toplevel_ch01_31")])
    assert stats == {"updated": 2, "added": 1, "copied_review": 1}
    p1 = polaris[0]
    assert p1["question"] == "Q1 -------." and p1["choices"] == ["x", "y"] and p1["practice_id"] == 2001
    assert p1["rule_title"] == "Vault のルール名"  # 講・ルールの情報は Vault のもの
    added = polaris[1]
    assert added["id"] == "polaris2_011" and added["number"] == 11 and added["chapter"] == 1 and added["practice_id"] == 2335
    review = toplevel[1]
    assert review["question"] == "T1 -------." and "practice_id" not in review  # 復習テスト側は内容だけ写す
