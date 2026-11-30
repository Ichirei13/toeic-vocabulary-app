"""文法の本の設定（GRAMMAR_BOOKS）と、本の一覧を持つ各所が 6 冊分そろっているかを確かめる。

設計: docs/superpowers/specs/2026-11-30-filter-drawer-six-books-design.md の §5。
本を足すときに、足し忘れる場所（絞り込みのボタン・バッジの CSS・ホームのコース一覧・タイルの色・ポモドーロの教材名）を
ここで検出する。ブラウザは使わない（node で定義の表だけ評価する）。
"""
import json
import re
import subprocess

from _sources import ROOT

# 定義の順が、出題の「教材順」と苦手リストの本の順になる
EXPECTED_ORDER = ["kin", "sekai", "polaris2", "polaris3", "toplevel", "tokkou"]
TOEIC = {"kin", "sekai"}
UNIV = {"polaris2", "polaris3", "toplevel", "tokkou"}


def _books():
    src = (ROOT / "js" / "grammar-drill.js").read_text(encoding="utf-8")
    block = src[src.index("const GRAMMAR_BOOKS = {"):src.index("const GRAMMAR_BOOK_IDS")]
    js = f"""
    {block}
    const ex = {{ ch: 3, rule: {{ number: 7, title: 'T', category: 'C' }} }};
    const out = Object.entries(GRAMMAR_BOOKS).map(([id, b]) => ({{
      id, name: b.name, icon: b.icon, field: b.field, badgeClass: b.badgeClass,
      unit: b.chapterUnit, prefix: b.chapterPrefix(3), short: b.chapterShort(3),
      ruleBadge: b.ruleBadgeText(ex), hasWeakRule: !!b.weakRule,
      weakText: b.weakRule ? b.weakRule.text(ex) : null,
    }}));
    console.log(JSON.stringify(out));
    """
    res = subprocess.run(["node"], input=js, text=True, capture_output=True, check=True)
    return json.loads(res.stdout)


def test_book_order_and_fields():
    books = _books()
    assert [b["id"] for b in books] == EXPECTED_ORDER
    for b in books:
        assert b["field"] == ("toeic" if b["id"] in TOEIC else "univ"), b
    assert {b["id"] for b in books if b["field"] == "toeic"} == TOEIC
    assert {b["id"] for b in books if b["field"] == "univ"} == UNIV


def test_new_books_have_own_names_icons_and_badges():
    by_id = {b["id"]: b for b in _books()}
    # 名前・バッジのクラスは本ごとに別（新しい本が世界一などの表示に紛れない）
    assert len({b["name"] for b in by_id.values()}) == 6
    assert len({b["badgeClass"] for b in by_id.values()}) == 6
    assert by_id["polaris3"]["name"] == "ポラリス3"
    assert by_id["tokkou"]["name"] == "世界一 特別講座"
    assert by_id["polaris3"]["badgeClass"] == "badge-polaris3"
    assert by_id["tokkou"]["badgeClass"] == "badge-tokkou"
    # 章の呼び方
    assert by_id["polaris3"]["prefix"] == "Unit 3" and by_id["polaris3"]["unit"] == "Unit"
    assert by_id["tokkou"]["prefix"] == "テーマ 3" and by_id["tokkou"]["unit"] == "テーマ"
    # ルールカードの見出し
    assert by_id["polaris3"]["ruleBadge"] == "Unit 3 ポイント"
    assert by_id["tokkou"]["ruleBadge"] == "テーマ 3"
    # 苦手リストではルール名に色を付ける
    assert by_id["polaris3"]["hasWeakRule"] and by_id["tokkou"]["hasWeakRule"]
    assert "T" in by_id["polaris3"]["weakText"] and "T" in by_id["tokkou"]["weakText"]


def test_every_data_book_is_defined():
    data = (ROOT / "data" / "grammar.js").read_text(encoding="utf-8")
    used = set(re.findall(r'"b":\s*"(\w+)"', data))
    assert used <= set(EXPECTED_ORDER), used - set(EXPECTED_ORDER)


def test_filter_segments_follow_book_order():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    block = re.search(r'<div class="gbook-picker" id="grammar-book-segments".*?<div class="filter-section-label">章', html, re.DOTALL).group(0)
    # 何も選ばない = すべて。「すべて」のボタンは置かない。TOEIC 用 → 大学入試用の順に、本の定義の順で並ぶ
    assert re.findall(r'data-gbook="(\w+)"', block) == EXPECTED_ORDER
    assert "🧭 ポラリス3" in block and "📚 特別講座" in block


def test_badge_css_exists_for_each_book():
    css = (ROOT / "css" / "app.css").read_text(encoding="utf-8")
    for b in _books():
        assert re.search(r"\." + re.escape(b["badgeClass"]) + r"\s*\{", css), b["badgeClass"]


def test_home_course_list_and_tiles():
    home = (ROOT / "home.js").read_text(encoding="utf-8")
    block = re.search(r"grammar: \[\n(.*?)\n  \],\n\};", home, re.DOTALL).group(1)
    ids = re.findall(r"\{ id: '(\w+)'", block)
    assert ids == EXPECTED_ORDER + ["all"], ids
    # 特別講座の見出しが既存の「世界一わかりやすい英文法」と紛れない
    titles = re.findall(r"title: '([^']+)'", block)
    assert len(set(titles)) == len(titles)
    css = (ROOT / "home.css").read_text(encoding="utf-8")
    for bid in EXPECTED_ORDER:
        assert f'.home-book-tile[data-book="{bid}"]' in css, bid


def test_pomodoro_names_cover_every_book():
    src = (ROOT / "js" / "pomodoro.js").read_text(encoding="utf-8")
    block = src[src.index("const map = {"):src.index("return map[grammarBookKey()]")]
    for bid in EXPECTED_ORDER + ["all"]:
        assert re.search(rf"\b{bid}:", block), bid


def test_home_preset_summary_uses_book_definition():
    """ホームの「前回の絞り込み」の要約は、本の定義（chapterShort）から作る。本ごとの分岐を書かない。"""
    home = (ROOT / "home.js").read_text(encoding="utf-8")
    assert "chapterShort" in home
    assert "'Lec.'" not in home
