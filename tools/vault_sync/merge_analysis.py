#!/usr/bin/env python3
"""1 問分析の結果を Vault の question_analysis.json に統合する（Sub-project 4 の段 3）。

  - 結果（JSON 配列。要素は app_id / primary_concept / secondary_concepts / traps / solve_type / point）を検査し、
    その app_id の分析を置き換える（無ければ足す）。
  - 全項目の vault_file と vault_practice_id を、対応表（app_question_map.json）と今のノードから付け直す
    （書き戻しで practice_id はアプリの id になり、一部の対応も演習側のノードに直したため）。
  - 統合後、アプリの全問題に分析があり、16 概念のどれも主概念の問題が 0 件でないことを確かめる。

使い方:
  python3 tools/vault_sync/merge_analysis.py <結果のフォルダ（batch_*.json）> [Vault のパス] [--check]
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
import apply_grammar_patches as agp  # noqa: E402

DEFAULT_VAULT = Path("/Users/reiji/projects/English_study")
SOLVE_TYPES = ["品詞・語形", "文構造", "語法・コロケーション", "意味・文脈"]
STOP = {"that", "this", "have", "been", "with", "from", "into", "were", "will", "would", "could", "should", "what",
        "which", "where", "when", "whose", "whom", "than", "more", "most", "much", "many", "both", "either", "neither", "only"}
RELATIVE = "関係代名詞・関係副詞"
TRAP_12 = "Trap_12_関係詞の完全文・不完全文と先行詞"


def answer_words(q):
    """正解の内容語（4 文字以上）。着眼点に出てはいけない。"""
    typ = q.get("type", "choice")
    if typ == "choice":
        text = q["c"][q["a"]] + " " + (q.get("fix") or "")
    elif typ == "order":
        text = " ".join(q["ans"])
    else:
        text = q["ans"] if isinstance(q["ans"], str) else " ".join(q["ans"])
    return [w.lower() for w in re.findall(r"[A-Za-z]{4,}", text) if w.lower() not in STOP]


def check_record(rec, q, concepts, traps):
    """分析 1 件の不正を文字列のリストで返す。"""
    i = rec.get("app_id")
    pc, sc, tr = rec.get("primary_concept"), rec.get("secondary_concepts", []), rec.get("traps", [])
    pt = (rec.get("point") or "").strip()
    errs = []
    if pc not in concepts:
        errs.append(f"{i}: primary_concept が不正: {pc}")
    if not isinstance(sc, list) or len(sc) > 2 or pc in sc or len(set(sc)) != len(sc) or any(s not in concepts for s in sc):
        errs.append(f"{i}: secondary_concepts が不正: {sc}")
    if not isinstance(tr, list) or len(tr) > 2 or len(set(tr)) != len(tr) or any(t not in traps for t in tr):
        errs.append(f"{i}: traps が不正: {tr}")
    if rec.get("solve_type") not in SOLVE_TYPES:
        errs.append(f"{i}: solve_type が不正: {rec.get('solve_type')}")
    if not (12 <= len(pt) <= 65):
        errs.append(f"{i}: point の長さ {len(pt)}: {pt}")
    if re.search(r"\([A-F]\)|[①-⑥Ⓐ-Ⓕ]|正解は|が正解", pt):
        errs.append(f"{i}: point にネタバレの記号: {pt}")
    for w in answer_words(q):
        if re.search(r"(?<![A-Za-z])" + re.escape(w) + r"(?![A-Za-z])", pt, re.I):
            errs.append(f"{i}: 正解の語 '{w}' が point に出ている: {pt}")
            break
    if TRAP_12 in tr and pc != RELATIVE and RELATIVE not in sc:
        errs.append(f"{i}: Trap_12 には関係詞の概念が要る")
    return errs


def note_paths(vault):
    """ノードの id → Vault からの相対パス。"""
    out = {}
    for f in (Path(vault) / "03_Questions").glob("*/*.md"):
        m = re.search(r"^id:\s*(\S+)\s*$", f.read_text(encoding="utf-8"), re.MULTILINE)
        if m:
            out[m.group(1)] = str(f.relative_to(vault))
    return out


def merge(analysis, results, raw, app_map, paths):
    """analysis（question_analysis.json の中身）をその場で更新し、置き換え・追加の件数を返す。"""
    by_id = {q["id"]: q for q in raw}
    concepts, traps = analysis["concepts"], analysis["traps"]
    qs = analysis["questions"]
    errs = []
    for rec in results:
        q = by_id.get(rec.get("app_id"))
        if q is None:
            errs.append(f"アプリに無い app_id: {rec.get('app_id')}")
            continue
        errs += check_record(rec, q, concepts, traps)
    if errs:
        raise ValueError("\n".join(errs[:30]))
    replaced = sum(1 for r in results if str(r["app_id"]) in qs)
    for rec in results:
        qs[str(rec["app_id"])] = {
            "app_id": rec["app_id"], "book": by_id[rec["app_id"]]["b"],
            "primary_concept": rec["primary_concept"], "secondary_concepts": rec.get("secondary_concepts", []),
            "traps": rec.get("traps", []), "solve_type": rec["solve_type"], "point": rec["point"].strip(),
        }
    for k, e in qs.items():
        vid = app_map[k]["vault_id"]
        e["vault_file"] = paths[vid]
        e["vault_practice_id"] = int(k)
    order = ("app_id", "book", "vault_file", "vault_practice_id", "primary_concept", "secondary_concepts", "traps", "solve_type", "point")
    analysis["questions"] = {k: {f: qs[k][f] for f in order} for k in sorted(qs, key=int)}
    missing = [q["id"] for q in raw if str(q["id"]) not in analysis["questions"]]
    if missing:
        raise ValueError(f"分析の無い問題が {len(missing)} 問: {missing[:10]}")
    zero = [c for c in concepts if not any(e["primary_concept"] == c for e in analysis["questions"].values())]
    if zero:
        raise ValueError(f"主概念の問題が 0 件の概念: {zero}")
    return {"replaced": replaced, "added": len(results) - replaced}


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    results_dir = Path(args[0])
    vault = Path(args[1]) if len(args) > 1 else DEFAULT_VAULT
    _, _, raw = agp.load_grammar_js()
    path = vault / "question_analysis.json"
    analysis = json.loads(path.read_text(encoding="utf-8"))
    app_map = json.loads((vault / "app_question_map.json").read_text(encoding="utf-8"))["questions"]
    results = [r for f in sorted(results_dir.glob("batch_*.json")) for r in json.loads(f.read_text(encoding="utf-8"))]
    stats = merge(analysis, results, raw, app_map, note_paths(vault))
    print(f"分析: 置き換え {stats['replaced']}・追加 {stats['added']}（合計 {len(analysis['questions'])} 問）")
    if "--check" in argv:
        return 0
    path.write_text(json.dumps(analysis, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"書き込み: {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
