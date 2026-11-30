from _sources import ROOT, read_app_source
import json
from pathlib import Path
import re
import subprocess
import sys

import pytest

from test_grammar_js import KNOWN_UNREPAIRED  # noqa: E402

TOEIC_DIR = ROOT
GRAMMAR_JS = TOEIC_DIR / "data" / "grammar.js"
INDEX_HTML = TOEIC_DIR / "index.html"
# Obsidian の Vault（同期の互換テストだけが使う）。CI など Vault が無い環境ではそのテストを飛ばす
ENGLISH_STUDY_DIR = Path("/Users/reiji/projects/English_study")


def test_grammar_js_node_and_python_parsing():
    # 1. Python parsing
    content = GRAMMAR_JS.read_text(encoding="utf-8")
    m_raw = re.search(r"const RAW_GRAMMAR = (\[.*?\]);\s*\n\s*const KIN_PHASES", content, re.DOTALL)
    assert m_raw is not None, "Could not match RAW_GRAMMAR in grammar.js"
    raw_data = json.loads(m_raw.group(1))
    assert len(raw_data) >= 983, f"問題数が減っています: {len(raw_data)}"

    m_phases = re.search(r"const KIN_PHASES = (\[.*?\]);\s*$", content, re.DOTALL)
    assert m_phases is not None, "Could not match KIN_PHASES in grammar.js"
    phases_data = json.loads(m_phases.group(1))
    assert len(phases_data) == 7, f"Expected 7 KIN_PHASES, got {len(phases_data)}"

    # 2. Node.js native execution
    node_script = f"""
    const fs = require('fs');
    const code = fs.readFileSync('{GRAMMAR_JS}', 'utf8');
    eval(code + "\\n; if (!Array.isArray(RAW_GRAMMAR)) process.exit(1); if (!Array.isArray(KIN_PHASES)) process.exit(2); console.log(JSON.stringify({{ count: RAW_GRAMMAR.length, phases: KIN_PHASES.length }}));");
    """
    res = subprocess.run(["node", "-e", node_script], capture_output=True, text=True, check=True)
    parsed = json.loads(res.stdout)
    assert parsed["count"] == len(raw_data)
    assert parsed["phases"] == 7


def test_book_filtering_and_counts():
    content = GRAMMAR_JS.read_text(encoding="utf-8")
    m_raw = re.search(r"const RAW_GRAMMAR = (\[.*?\]);\s*\n\s*const KIN_PHASES", content, re.DOTALL)
    data = json.loads(m_raw.group(1))

    sekai = [q for q in data if q["b"] == "sekai"]
    kin = [q for q in data if q["b"] == "kin"]
    polaris2 = [q for q in data if q["b"] == "polaris2"]
    toplevel = [q for q in data if q["b"] == "toplevel"]
    polaris3 = [q for q in data if q["b"] == "polaris3"]
    tokkou = [q for q in data if q["b"] == "tokkou"]

    # 既存の ID（学習記録のキー）は残り、教材ごとの範囲を超えない。件数は増えてよい
    assert len(sekai) == 141 and len(kin) == 160
    assert len(polaris2) >= 334 and len(toplevel) >= 348
    assert len(polaris3) == 292 and len(tokkou) == 493
    assert len(sekai) + len(kin) + len(polaris2) + len(toplevel) + len(polaris3) + len(tokkou) == len(data)

    assert [q["id"] for q in sekai] == list(range(1, 142))
    assert [q["id"] for q in kin] == list(range(1001, 1161))
    assert set(range(2001, 2335)) <= {q["id"] for q in polaris2}
    assert set(range(3001, 3349)) <= {q["id"] for q in toplevel}
    assert all(2001 <= q["id"] <= 2999 for q in polaris2)
    assert all(3001 <= q["id"] <= 3999 for q in toplevel)
    assert [q["id"] for q in polaris3] == list(range(4001, 4293))
    assert all(5001 <= q["id"] <= 6640 for q in tokkou)


def test_all_questions_valid_fields_and_choices():
    content = GRAMMAR_JS.read_text(encoding="utf-8")
    m_raw = re.search(r"const RAW_GRAMMAR = (\[.*?\]);\s*\n\s*const KIN_PHASES", content, re.DOTALL)
    data = json.loads(m_raw.group(1))

    seen_ids = set()
    for item in data:
        # ID uniqueness and type
        qid = item["id"]
        assert isinstance(qid, int) and qid not in seen_ids
        seen_ids.add(qid)

        # Book
        b = item["b"]
        assert b in {"sekai", "kin", "polaris2", "toplevel", "polaris3", "tokkou"}

        # Chapter and theme
        assert isinstance(item["ch"], int) and item["ch"] > 0
        assert isinstance(item["ch_title"], str) and len(item["ch_title"].strip()) > 0
        assert isinstance(item["th_title"], str) and len(item["th_title"].strip()) > 0

        # Question prompt
        assert isinstance(item["q"], str) and len(item["q"].strip()) > 5

        # 形式ごとの中身（choice は 2〜6 択、order / input は tokens・ans）は tools/apply_grammar_patches.py の検査に任せる。
        # 未修復の旧データは test_grammar_js.py が一覧で管理している
        typ = item.get("type", "choice")
        assert typ in ("choice", "order", "input")
        if typ == "choice" and item["id"] not in KNOWN_UNREPAIRED:
            choices = item["c"]
            assert len(choices) in [2, 3, 4, 5, 6], f"Unexpected choice count in ID {qid}: {len(choices)}"
            for c in choices:
                assert isinstance(c, str) and len(c.strip()) > 0
                assert not re.search(r"BY EAT|ERA EA|POSEN|PERS", c)
            assert isinstance(item["a"], int) and 0 <= item["a"] < len(choices), f"Invalid answer index for ID {qid}"

        # Explanation
        assert isinstance(item["exp"], str)


def test_ui_functions_execution_for_all_books():
    html = read_app_source()
    grammar_js = GRAMMAR_JS.read_text(encoding="utf-8")

    func_match = re.search(r"const GRAMMAR_BOOKS = \{.*?\nconst getGrammarChapters = getGrammarChaptersList;", html, re.DOTALL)
    assert func_match is not None, "Could not find UI functions in index.html"
    func_code = func_match.group(0)

    test_js = f"""
    {grammar_js}
    const state = {{ grammarBook: 'all', grammarChapter: 'all', grammarWeakData: {{}}, grammarStats: {{}} }};
    {func_code}

    const books = ['sekai', 'kin', 'polaris2', 'toplevel', 'polaris3', 'tokkou'];
    const badgeChecks = {{}};
    const chapterCounts = {{}};

    for (const b of books) {{
        badgeChecks[b] = getBookBadge(b);
        chapterCounts[b] = getGrammarChapters(b).length;
    }}

    // Check choice labels
    const labels = [0, 1, 2, 3, 4, 5].map(grammarChoiceLabel);

    // Simulate sample rendering for each book
    const samplesRendered = [];
    for (const b of books) {{
        const sample = RAW_GRAMMAR.find(x => x.b === b);
        const badge = getBookBadge(sample.b);
        const choiceLabels = sample.c.map((choice, i) => `${{grammarChoiceLabel(i)}}: ${{choice}}`);
        samplesRendered.push({{
            book: b,
            id: sample.id,
            badgeLength: badge.length,
            choicesFormatted: choiceLabels.length
        }});
    }}

    console.log(JSON.stringify({{
        badgeChecks,
        chapterCounts,
        labels,
        samplesRendered,
        allChapterCount: getGrammarChapters('all').length
    }}));
    """

    res = subprocess.run(["node"], input=test_js, text=True, capture_output=True, check=True)
    out = json.loads(res.stdout)

    # Badges
    assert "badge-sekai" in out["badgeChecks"]["sekai"]
    assert "badge-kin" in out["badgeChecks"]["kin"]
    assert "badge-polaris" in out["badgeChecks"]["polaris2"]
    assert "badge-toplevel" in out["badgeChecks"]["toplevel"]
    assert "badge-polaris3" in out["badgeChecks"]["polaris3"]
    assert "badge-tokkou" in out["badgeChecks"]["tokkou"]

    # Chapters
    assert out["chapterCounts"]["sekai"] == 15    # all + 14 chapters
    assert out["chapterCounts"]["kin"] == 8        # all + 7 phases
    assert out["chapterCounts"]["polaris2"] == 7   # all + 6 units
    assert out["chapterCounts"]["toplevel"] == 25  # all + 24 lectures
    assert out["chapterCounts"]["polaris3"] == 37  # all + 36 units
    assert out["chapterCounts"]["tokkou"] == 83    # all + 82 themes
    # 「すべて」は、6 冊の章を本をまたいで選べるよう並べる: 全問 + 7 + 14 + 6 + 36 + 24 + 82
    assert out["allChapterCount"] == 170

    # Choice labels
    assert out["labels"] == ["A", "B", "C", "D", "E", "F"]

    # Sample renderings
    assert len(out["samplesRendered"]) == 6
    for s in out["samplesRendered"]:
        assert s["badgeLength"] > 10
        assert s["choicesFormatted"] in [3, 4, 5]


@pytest.mark.skipif(not ENGLISH_STUDY_DIR.exists(), reason="English_study の Vault が無い環境（CI など）")
def test_status_sync_id_mapping_compatibility():
    sys.path.insert(0, str(ENGLISH_STUDY_DIR))
    from scripts.sync_status import build_canonical_toeic_mapping

    qid_to_pid, pid_to_qid = build_canonical_toeic_mapping(ENGLISH_STUDY_DIR)

    content = GRAMMAR_JS.read_text(encoding="utf-8")
    m_raw = re.search(r"const RAW_GRAMMAR = (\[.*?\]);\s*\n\s*const KIN_PHASES", content, re.DOTALL)
    data = json.loads(m_raw.group(1))

    # grammar.js の全問が、Vault 側の対応表（app_question_map.json）で 1 対 1 に結ばれている
    assert len(pid_to_qid) == len(data) and len(qid_to_pid) == len(data)
    for item in data:
        pid = item["id"]
        assert pid in pid_to_qid, f"toeic_practice ID {pid} not found in sync_status mapping"
        qid = pid_to_qid[pid]
        assert qid_to_pid.get(qid) == pid, f"QID {qid} does not round-trip to PID {pid}"
