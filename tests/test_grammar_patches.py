"""tools/apply_grammar_patches.py の検査とパッチ当てのテスト（Vault 不要）。"""
import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import apply_grammar_patches as agp  # noqa: E402


def base(**kw):
    q = {"id": 9001, "b": "polaris2", "ch": 1, "ch_title": "時制", "th_title": "現在形",
         "q": "He ------- to school every day.", "exp": "解説", "v": []}
    q.update(kw)
    return q


def test_choice_ok_and_two_choice():
    assert agp.validate_question(base(c=["go", "goes", "going", "gone"], a=1)) == []
    assert agp.validate_question(base(c=["正しい", "誤り"], a=0)) == []


def test_choice_rejects_dummy_and_bad_answer():
    assert any("ダミー" in e for e in agp.validate_question(base(c=["①", "②", "③", "④"], a=1)))
    assert any("範囲外" in e for e in agp.validate_question(base(c=["a", "b"], a=2)))
    assert any("選択肢は" in e for e in agp.validate_question(base(c=["a"], a=0)))


def test_choice_rejects_ocr_noise():
    errs = agp.validate_question(base(c=["go", "© RECRUIT HOLDINGS", "x", "y"], a=0))
    assert any("ゴミ" in e for e in errs)


def test_order_allows_extra_distractor_and_duplicates():
    q = base(type="order", tokens=["to", "want", "to", "go", "not"], ans=["want", "to", "go"])
    assert agp.validate_question(q) == []
    q2 = base(type="order", tokens=["a", "b"], ans=["a", "c"])
    assert any("tokens に無い" in e for e in agp.validate_question(q2))
    q3 = base(type="order", tokens=["a", "b"], ans=["a", "a"])  # 個数超過
    assert any("tokens に無い" in e for e in agp.validate_question(q3))


def test_order_alt_answers_checked():
    q = base(type="order", tokens=["a", "b", "c"], ans=["a", "b", "c"], ansAlt=[["a", "x", "c"]])
    assert any("ansAlt[0]" in e for e in agp.validate_question(q))


def test_order_rejects_unshuffled_tokens():
    q_same = base(type="order", tokens=["The", "moment", "without"], ans=["the", "moment", "without"])
    assert any("同じ並び順" in e for e in agp.validate_question(q_same))
    q_alt = base(
        type="order",
        tokens=["without", "the", "moment"],
        ans=["the", "moment", "without"],
        ansAlt=[["without", "the", "moment"]],
    )
    assert any("同じ並び順" in e for e in agp.validate_question(q_alt))
    q_ok = base(type="order", tokens=["moment", "without", "the"], ans=["the", "moment", "without"])
    assert agp.validate_question(q_ok) == []


def test_input_variants():
    assert agp.validate_question(base(type="input", ans="goes")) == []
    assert agp.validate_question(base(type="input", ans=["goes", "does go"])) == []
    assert agp.validate_question(base(type="input", ans=[])) != []
    assert agp.validate_question(base(type="input", ans="  ")) != []


def test_unknown_type_and_book():
    assert agp.validate_question(base(type="essay")) != []
    assert agp.validate_question(base(b="other", c=["a", "b"], a=0)) != []


def test_seq_must_be_positive_integer_when_present():
    assert agp.validate_question(base(b="toplevel", seq=1, c=["a", "b"], a=0)) == []
    assert any("seq" in e for e in agp.validate_question(base(b="toplevel", seq=0, c=["a", "b"], a=0)))
    assert any("seq" in e for e in agp.validate_question(base(b="toplevel", seq="1", c=["a", "b"], a=0)))
    assert any("seq" in e for e in agp.validate_question(base(b="toplevel", seq=True, c=["a", "b"], a=0)))


def test_duplicates_ok_when_same_question():
    a = base(id=9001, c=["go", "goes"], a=1)
    b = base(id=9002, c=["go", "goes"], a=1, exp="別の解説", seq=9, dup=9001)
    assert agp.validate_duplicates([a, b]) == []


@pytest.mark.parametrize("dup, change, msg", [
    (9999, {}, "無い"),
    (9002, {}, "dup が不正"),
    (9001, {"a": 0}, "a が違う"),
    (9001, {"ch": 2}, "ch が違う"),
    (9001, {"q": "She ------- to work."}, "q が違う"),
    ("9001", {}, "dup が不正"),
])
def test_duplicates_rejects_wrong_target(dup, change, msg):
    a = base(id=9001, c=["go", "goes"], a=1)
    b = base(**{"id": 9002, "c": ["go", "goes"], "a": 1, "dup": dup, **change})
    errs = agp.validate_duplicates([a, b])
    assert errs and msg in errs[0], errs


def test_duplicates_rejects_chain():
    a = base(id=9001, c=["go", "goes"], a=1)
    b = base(id=9002, c=["go", "goes"], a=1, dup=9001)
    c = base(id=9003, c=["go", "goes"], a=1, dup=9002)
    errs = agp.validate_duplicates([a, b, c])
    assert len(errs) == 1 and "ID 9003" in errs[0] and "dup 付き" in errs[0]


def test_apply_patches_replaces_adds_and_sorts():
    raw = [base(id=2, c=["a", "b"], a=0), base(id=1, c=["a", "b"], a=0)]
    patches = [base(id=2, c=["x", "y"], a=1), base(id=3, c=["p", "q"], a=0)]
    out = agp.apply_patches(raw, patches)
    assert [q["id"] for q in out] == [1, 2, 3]
    assert out[1]["c"] == ["x", "y"]


def test_patch_on_existing_id_keeps_unlisted_fields():
    raw = [base(id=7, c=["a", "b"], a=0, rule={"number": 1})]
    out = agp.apply_patches(raw, [{"id": 7, "exp": "新しい解説"}])
    assert out[0]["exp"] == "新しい解説" and out[0]["ch_title"] == "時制" and out[0]["rule"] == {"number": 1}


def test_patch_to_order_drops_old_choice_fields():
    raw = [base(id=7, c=["a b", "b a"], a=0, fix="x")]
    out = agp.apply_patches(raw, [{"id": 7, "type": "order", "tokens": ["b", "a"], "ans": ["a", "b"]}])
    assert "c" not in out[0] and "a" not in out[0] and "fix" not in out[0]
    assert agp.validate_question(out[0]) == []


def test_six_choices_allowed():
    assert agp.validate_question(base(c=list("abcdef"), a=4)) == []
    assert agp.validate_question(base(c=list("abcdefg"), a=4)) != []


def test_apply_patches_rejects_duplicate_in_patch():
    with pytest.raises(SystemExit):
        agp.apply_patches([], [base(id=5, c=["a", "b"], a=0), base(id=5, c=["a", "b"], a=0)])


def test_write_roundtrip_without_patches_is_identity():
    """パッチなしで書き戻しても data/grammar.js の本文が 1 バイトも変わらない。"""
    text, m, raw = agp.load_grammar_js()
    body = json.dumps(raw, ensure_ascii=False)
    assert text[: m.start(2)] + body + text[m.end(2):] == text


def test_toplevel_common_builds_valid_existing_and_new_items(tmp_path, monkeypatch):
    sys.path.insert(0, str(ROOT / "tools" / "grammar_patches" / "authoring"))
    import toplevel_common as tc

    assert tc.ID_MAP_PATH.resolve().parent != tc.PATCH_DIR.resolve(), "ID map must stay outside patch glob dir"
    id_map_out = tmp_path / "authoring" / "toplevel_id_map.json"
    id_map_out.parent.mkdir(parents=True, exist_ok=True)
    monkeypatch.setattr(tc, "PATCH_DIR", tmp_path)
    monkeypatch.setattr(tc, "ID_MAP_PATH", id_map_out)
    monkeypatch.setattr(tc, "VAULT2ID", {"toplevel_ch01_01": 3001})
    monkeypatch.setattr(tc, "_NEW", {})
    monkeypatch.setattr(tc, "_META", {})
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
    # id_map_entries 省略時（_META 自動収集）も正しく保存され、PATCH_DIR には配列 JSON だけが出力される
    tc.write_tl("toplevel_batch01.json", [existing, new_q])
    assert tc.new_id(1, 5) == 3349
    assert json.loads(id_map_out.read_text(encoding="utf-8")) == {
        "3001": {"vault_id": "toplevel_ch01_01", "ch": 1, "seq": 1},
        "3349": {"vault_id": "toplevel_ch01_05", "ch": 1, "seq": 5},
    }
    assert agp.load_patches(tmp_path) == [existing, new_q]
