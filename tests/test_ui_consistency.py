from _sources import ROOT, read_app_source
import json
from pathlib import Path
import re
import subprocess


def test_index_html_has_all_book_badges_and_selectors():
    html = read_app_source()

    # Check segment buttons
    assert 'data-gbook="polaris2"' in html
    assert 'data-gbook="toplevel"' in html
    assert 'data-gbook="polaris3"' in html
    assert 'data-gbook="tokkou"' in html
    assert '🧭 ポラリス2' in html
    assert '🎓 トップレベル' in html

    # Check CSS classes
    assert '.badge-polaris' in html
    assert '.badge-toplevel' in html
    assert '.badge-polaris3' in html
    assert '.badge-tokkou' in html
    assert 'id="grammar-book-segments"' in html
    # 参考書は複数選択のグリッド（TOEIC 用・大学入試用の 2 区分）。章は本ごとの開閉
    assert 'data-gfield="toeic"' in html and 'data-gfield="univ"' in html
    assert 'id="grammar-concept-fold"' in html and 'id="grammar-format-fold"' in html

    # 本の定義表に 6 冊とも入っている（保存した設定の検証もこの表の id を使う）
    assert "polaris2: {" in html and "toplevel: {" in html
    assert "polaris3: {" in html and "tokkou: {" in html
    assert "GRAMMAR_BOOK_IDS" in html

    # Check 6-choice support and keyboard shortcuts
    assert "'F'" in html or '"F"' in html
    assert "Digit[1-6]" in html
    assert "Numpad[1-6]" in html
    assert "a-fA-F" in html

    # Check getBookBadge and getGrammarChapters
    assert 'getBookBadge' in html
    assert 'getGrammarChapters' in html


def test_grammar_ui_functions_execution():
    html = read_app_source()
    grammar_js = (ROOT / "data" / "grammar.js").read_text(encoding="utf-8")

    func_match = re.search(r"const GRAMMAR_BOOKS = \{.*?\nconst getGrammarChapters = getGrammarChaptersList;", html, re.DOTALL)
    assert func_match is not None, "Could not find getBookBadge / getGrammarChapters in index.html"
    func_code = func_match.group(0)

    test_js = f"""
    {grammar_js}
    const state = {{ grammarBook: 'all', grammarChapter: 'all', grammarWeakData: {{}}, grammarStats: {{}} }};
    {func_code}

    const results = {{
        badgeKin: getBookBadge('kin'),
        badgePolaris: getBookBadge('polaris2'),
        badgeToplevel: getBookBadge('toplevel'),
        badgePolaris3: getBookBadge('polaris3'),
        badgeTokkou: getBookBadge('tokkou'),
        badgeSekai: getBookBadge('sekai'),
        choice0: grammarChoiceLabel(0),
        choice4: grammarChoiceLabel(4),
        choice5: grammarChoiceLabel(5),
        polarisChCount: getGrammarChapters('polaris2').length,
        toplevelChCount: getGrammarChapters('toplevel').length,
        polaris3ChCount: getGrammarChapters('polaris3').length,
        tokkouChCount: getGrammarChapters('tokkou').length,
        allChCount: getGrammarChapters('all').length
    }};
    console.log(JSON.stringify(results));
    """

    res = subprocess.run(["node"], input=test_js, text=True, capture_output=True)
    assert res.returncode == 0, f"Node execution failed: {res.stderr}"

    data = json.loads(res.stdout)
    assert "badge-kin" in data["badgeKin"]
    assert "badge-polaris" in data["badgePolaris"]
    assert "badge-toplevel" in data["badgeToplevel"]
    assert "badge-sekai" in data["badgeSekai"]
    assert "badge-polaris3" in data["badgePolaris3"]
    assert "badge-tokkou" in data["badgeTokkou"]
    assert data["choice0"] == "A"
    assert data["choice4"] == "E"
    assert data["choice5"] == "F"
    assert data["polarisChCount"] == 7  # 'all' + 6 units
    assert data["toplevelChCount"] == 25  # 'all' + 24 lectures
    assert data["polaris3ChCount"] == 37  # 'all' + 36 units
    assert data["tokkouChCount"] == 83  # 'all' + 82 themes
    # 「すべて」は、6 冊の章を本をまたいで選べるよう並べる: 全問 + 7 + 14 + 6 + 36 + 24 + 82
    assert data["allChCount"] == 170
