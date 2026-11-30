#!/usr/bin/env python3
"""修復済みの文法問題（data/grammar.js）を Vault の教材 JSON に書き戻す（Sub-project 4 の段 2）。

対象: <Vault>/polaris2_grammar.json と <Vault>/toplevel_grammar.json（Vault の生成器 scripts/build_kin_vault.py の入力）。
対応はアプリが作った <Vault>/app_question_map.json（tools/vault_sync/app_question_map.py）に従う。

  - 対応表に載っている問題: 問題・選択肢・正解・和訳・解説をアプリのデータで置き換え、practice_id をアプリの id にする。
    整序・記述は choices を空・answer を -1 にし、正解の文を answer_text に入れる。誤り箇所選択は answer_text に訂正を入れる。
  - ノードがまだ無い問題（ポラリス2の 77 問・トップレベルの 6 問）: 項目を JSON の末尾に足す
    （既存のノードのファイル名は JSON の並び順・本の番号で決まるので、末尾に足せば変わらない）。
  - トップレベルの復習テスト側のノードで、アプリと結ばれていないもの: docs/toplevel_duplicate_questions.md の
    組の相手（入試問題演習側）の内容を写す（OCR の崩れた本文を残さないため）。practice_id は付けない。
  - 講・ポイントの情報（chapter / rule_number / rule_title / section）は Vault の JSON のものを残す。

使い方:
  python3 tools/vault_sync/write_back.py [Vault のパス] [--check]   # --check は書き込まずに件数だけ出す
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
import apply_grammar_patches as agp  # noqa: E402

DEFAULT_VAULT = Path("/Users/reiji/projects/English_study")
CONTENT_KEYS = ("question", "choices", "answer", "answer_text", "translation", "explanation")


def split_exp(exp):
    """アプリの解説を（解説本文, 和訳）に分ける。末尾の「正解: …」（整序・記述）は解説から外す。"""
    body, _, rest = exp.partition("\n\n和訳: ")
    trans, _, _ = rest.partition("\n\n正解: ")
    body = body.partition("\n\n正解: ")[0]
    return body.strip(), trans.strip()


def app_content(q):
    """アプリの問題 1 件 → Vault の JSON の内容の項目。"""
    body, trans = split_exp(q.get("exp", ""))
    typ = q.get("type", "choice")
    out = {"question": q["q"], "translation": trans, "explanation": body, "answer_text": ""}
    if typ == "choice":
        out["choices"] = list(q["c"])
        out["answer"] = q["a"]
        if q.get("fix"):
            out["answer_text"] = f"{q['c'][q['a']]} → {q['fix']}"
    elif typ == "order":
        out["question"] = q["q"] + "\n語句: [ " + " / ".join(q["tokens"]) + " ]"
        out["choices"] = []
        out["answer"] = -1
        out["answer_text"] = " ".join(q["ans"])
    else:  # input
        ans = q["ans"]
        out["choices"] = []
        out["answer"] = -1
        out["answer_text"] = ans if isinstance(ans, str) else " ／ ".join(ans)
    return out


def duplicate_pairs(vault):
    """docs/toplevel_duplicate_questions.md の「### No.N [A & B]」の組。"""
    path = Path(vault) / "docs" / "toplevel_duplicate_questions.md"
    if not path.exists():
        return []
    return re.findall(r"^### No\.\d+ \[(toplevel_\S+) & (toplevel_\S+)\]", path.read_text(encoding="utf-8"), re.MULTILINE)


def new_toplevel_entry(q, items):
    """トップレベルの新しいノードの項目。講・ポイントの書式は同じ講の既存項目にそろえる。"""
    same = [x for x in items if x["chapter"] == q["ch"]]
    rule_no = q["rule"]["number"]
    rule_title = next((x["rule_title"] for x in same if x.get("rule_number") == rule_no), q["rule"]["title"])
    return {
        "id": None, "book": "toplevel", "chapter": q["ch"], "chapter_title": q["ch_title"],
        "section": "入試問題演習", "number": len(same) + 1,
        "rule_number": rule_no, "rule_title": rule_title, "vocabulary": [],
    }


def new_polaris_entry(q, number):
    from_items = {1: "時制・助動詞", 2: "仮定法・不定詞・動名詞", 3: "分詞・受動態",
                  4: "関係詞・比較", 5: "語法・名詞・代名詞", 6: "前置詞・接続詞・構文"}
    # Vault の scripts/models.py の get_polaris_unit と同じ区切り
    unit = 1 if number <= 60 else 2 if number <= 120 else 3 if number <= 180 else 4 if number <= 260 else 5 if number <= 350 else 6
    return {
        "id": None, "book": "polaris2", "chapter": unit, "chapter_title": from_items[unit],
        "section": f"UNIT {unit}", "number": number, "rule_number": number,
        "rule_title": q["rule"].get("title") or f"ポラリス ルール {number}", "vocabulary": [],
    }


def write_back(raw, app_map, polaris_items, toplevel_items, pairs):
    """JSON の項目（リスト）をその場で書き換え、件数の集計を返す。"""
    stats = {"updated": 0, "added": 0, "copied_review": 0}
    books = {"polaris2": polaris_items, "toplevel": toplevel_items}
    by_id = {b: {x["id"]: x for x in items} for b, items in books.items()}
    for q in raw:
        if q["b"] not in books:
            continue
        vid = app_map[str(q["id"])]["vault_id"]
        entry = by_id[q["b"]].get(vid)
        if entry is None:
            if q["b"] == "toplevel":
                entry = new_toplevel_entry(q, toplevel_items)
            else:
                entry = new_polaris_entry(q, int(vid.rsplit("_", 1)[1]))
            entry["id"] = vid
            books[q["b"]].append(entry)
            by_id[q["b"]][vid] = entry
            stats["added"] += 1
        else:
            stats["updated"] += 1
        entry.update(app_content(q))
        entry["practice_id"] = q["id"]
    mapped = {e["vault_id"] for e in app_map.values()}
    tl = by_id["toplevel"]
    for a, b in pairs:
        for src, dst in ((a, b), (b, a)):
            if src in mapped and dst not in mapped and src in tl and dst in tl:
                tl[dst].update({k: tl[src].get(k, "") for k in CONTENT_KEYS})
                stats["copied_review"] += 1
    return stats


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    vault = Path(args[0]) if args else DEFAULT_VAULT
    _, _, raw = agp.load_grammar_js()
    app_map = json.loads((vault / "app_question_map.json").read_text(encoding="utf-8"))["questions"]
    paths = {"polaris2": vault / "polaris2_grammar.json", "toplevel": vault / "toplevel_grammar.json"}
    items = {b: json.loads(p.read_text(encoding="utf-8")) for b, p in paths.items()}
    stats = write_back(raw, app_map, items["polaris2"], items["toplevel"], duplicate_pairs(vault))
    print(f"更新 {stats['updated']}・追加 {stats['added']}・復習テスト側へ写した {stats['copied_review']}"
          f"（ポラリス2 {len(items['polaris2'])} 件・トップレベル {len(items['toplevel'])} 件）")
    if "--check" in argv:
        return 0
    for b, p in paths.items():
        p.write_text(json.dumps(items[b], ensure_ascii=False, indent=2), encoding="utf-8")  # 元の書式（末尾の改行なし）
    print("書き込み: " + ", ".join(str(p) for p in paths.values()))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
