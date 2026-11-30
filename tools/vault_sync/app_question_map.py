#!/usr/bin/env python3
"""アプリの文法問題（data/grammar.js）と Obsidian Vault の問題ノートの対応表を作る（Sub-project 4）。

出力: <Vault>/app_question_map.json
  {"version": 1, "questions": {"<アプリの id>": {"vault_id": "...", "book": "...", ["new_note": true], ["dup_of": <id>]}}}
  - vault_id はノードの front matter の id（例: sekai_1 / kin_1 / polaris2_001 / toplevel_ch01_01）。
  - new_note: Vault にまだノードが無い（段 2 の書き戻しで作る。作った後に作り直すと印は消える）。
  - dup_of: アプリで再掲の印（dup）が付いた問題。ノードは本の復習テスト側のものに結ぶ。
  - 1 つのノードに結ぶアプリの問題は 1 つだけ（同期の往復が崩れないように）。

対応のつけ方:
  - 世界一: sekai_<id>、金の文法: kin_<id-1000>（番号がそのまま）。
  - ポラリス2: 修復済みデータの本の番号（rule.number）→ polaris2_<3 桁>。Vault に無い番号は new_note。
  - トップレベル: 既収録 3001〜3348 は原稿の対応表（toplevel_id_map.json）。新規 3349〜 は、講の中で
    既収録の問題を目印にして、目印と目印の間を本の順番どおりに埋める（Vault の番号は講の中の本の順番）。
    順番で決まらない・Vault の抽出で漏れているものは TOPLEVEL_OVERRIDES と TOPLEVEL_NEW_NOTES で決める
    （2026-11-30 に本文を突き合わせて決めた）。

使い方:
  python3 tools/vault_sync/app_question_map.py [Vault のパス]          # 検査して書き出す
  python3 tools/vault_sync/app_question_map.py [Vault のパス] --check  # 書き出さずに検査だけ
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
import apply_grammar_patches as agp  # noqa: E402

DEFAULT_VAULT = Path("/Users/reiji/projects/English_study")
TOPLEVEL_ID_MAP = ROOT / "tools" / "grammar_patches" / "authoring" / "toplevel_id_map.json"
MAP_NAME = "app_question_map.json"

# 原稿の対応表は「旧ドリル JSON の並び」で決めたもので、次の 3 問は復習テスト側のノードを指していた。
# アプリでは入試問題演習の位置（seq）に置いたので、演習側のノードに結ぶ
TOPLEVEL_FIX = {3079: "toplevel_ch05_12", 3084: "toplevel_ch06_05", 3348: "toplevel_ch24_18"}
# 順番だけでは決まらない新規問題（目印の間のノード数が問題数より多い所）。本文で決めた
TOPLEVEL_OVERRIDES = {
    3403: "toplevel_ch09_10",  # ch09_09 は指示文だけの壊れたノード
    3509: "toplevel_ch22_21",  # ch22_20 は第 14 講と同一の問題（アプリでは第 14 講だけに登録）
    3513: "toplevel_ch23_04",  # justice の 3 文。Vault では 04〜06 の 3 ノードに分かれている（先頭に結ぶ）
    3514: "toplevel_ch23_07",
    3515: "toplevel_ch23_08",
}
# Vault の抽出で漏れていてノードが無い問題（段 2 で作る）。3378 は Vault の 1 ノード（ch05_13）を
# アプリで 2 問に分けたもので、ch05_13 は 3377 に結び、3378 には専用のノードを作る
TOPLEVEL_NEW_NOTES = {3353, 3378, 3431, 3456, 3486, 3487}


def new_toplevel_note_id(q):
    return f"toplevel_ch{q['ch']:02d}_app{q['id']}"


def note_number(vault_id):
    return int(vault_id.rsplit("_", 1)[1])


def load_vault_note_ids(vault_dir):
    """03_Questions の全ノードの id（front matter）を集める。"""
    ids = set()
    for f in (Path(vault_dir) / "03_Questions").glob("*/*.md"):
        m = re.search(r"^id:\s*(\S+)\s*$", f.read_text(encoding="utf-8"), re.MULTILINE)
        if m:
            ids.add(m.group(1))
    return ids


def map_toplevel(raw, vault_ids, tl_idmap):
    """トップレベルの対応（app id → (vault_id, new_note)）。"""
    out = {}
    tl = [q for q in raw if q["b"] == "toplevel"]
    for ch in sorted({q["ch"] for q in tl}):
        app = sorted((q for q in tl if q["ch"] == ch), key=lambda q: q["seq"])
        prefix = f"toplevel_ch{ch:02d}_"
        numbers = sorted(note_number(v) for v in vault_ids if v.startswith(prefix) and "_app" not in v)
        used = set()
        anchors = []
        for q in app:
            if q["id"] > 3348:
                continue
            vid = TOPLEVEL_FIX.get(q["id"]) or tl_idmap[str(q["id"])]["vault_id"]
            out[q["id"]] = (vid, False)
            used.add(note_number(vid))
            if not q.get("dup"):  # 再掲は復習テスト側のノードなので目印にしない
                anchors.append((q["seq"], note_number(vid)))
        for q in app:
            if q["id"] in TOPLEVEL_NEW_NOTES:
                vid = new_toplevel_note_id(q)
                out[q["id"]] = (vid, vid not in vault_ids)
            elif q["id"] in TOPLEVEL_OVERRIDES:
                vid = TOPLEVEL_OVERRIDES[q["id"]]
                out[q["id"]] = (vid, False)
                used.add(note_number(vid))
        bounds = [(0, 0)] + sorted(anchors) + [(10 ** 9, (numbers[-1] + 1) if numbers else 1)]
        for (sa, na), (sb, nb) in zip(bounds, bounds[1:]):
            gap = [q for q in app if sa < q["seq"] < sb and q["id"] not in out]
            free = [n for n in numbers if na < n < nb and n not in used]
            if len(gap) > len(free):
                raise ValueError(f"第{ch}講 seq {[q['seq'] for q in gap]}: 順番で結べるノードが足りない（{free}）")
            for q, n in zip(gap, free):
                out[q["id"]] = (f"{prefix}{n:02d}", False)
                used.add(n)
    return out


def build_map(raw, vault_ids, tl_idmap):
    """全問の対応表を作り、規則違反があれば ValueError。"""
    entries = {}
    for q in raw:
        b, i = q["b"], q["id"]
        if b == "sekai":
            vid, new = f"sekai_{i}", False
        elif b == "kin":
            vid, new = f"kin_{i - 1000}", False
        elif b == "polaris2":
            vid = f"polaris2_{q['rule']['number']:03d}"
            new = vid not in vault_ids
        elif b == "polaris3":
            vid = f"polaris3_{q['rule']['number']:03d}"
            new = vid not in vault_ids
        elif b == "tokkou":
            vid = f"tokkou_ch{q['ch']:02d}_{q['seq']:02d}"
            new = vid not in vault_ids
        else:
            continue
        entries[i] = {"vault_id": vid, "book": b, **({"new_note": True} if new else {})}
    for i, (vid, new) in map_toplevel(raw, vault_ids, tl_idmap).items():
        entries[i] = {"vault_id": vid, "book": "toplevel", **({"new_note": True} if new else {})}
    for q in raw:
        if "dup" in q:
            entries[q["id"]]["dup_of"] = q["dup"]
    check_map(raw, entries, vault_ids)
    return {"version": 1, "questions": {str(k): entries[k] for k in sorted(entries)}}


def check_map(raw, entries, vault_ids):
    errs = []
    missing = [q["id"] for q in raw if q["id"] not in entries]
    if missing:
        errs.append(f"対応の無いアプリの問題: {missing[:10]}")
    seen = {}
    for i, e in entries.items():
        vid = e["vault_id"]
        if vid in seen:
            errs.append(f"ノード {vid} に 2 問が結ばれている: {seen[vid]} と {i}")
        seen[vid] = i
        if not e.get("new_note") and vid not in vault_ids:
            errs.append(f"{i}: ノード {vid} が Vault に無い")
    # トップレベル: 講の中で、本の順番（seq）とノードの番号が同じ向きに並ぶ（再掲・新ノードを除く）
    by_ch = {}
    for q in raw:
        e = entries.get(q["id"])
        # アプリから作ったノード（_app 付き）は本の順番の番号を持たないので外す
        if q["b"] == "toplevel" and e and "_app" not in e["vault_id"] and "dup" not in q:
            by_ch.setdefault(q["ch"], []).append((q["seq"], note_number(e["vault_id"])))
    for ch, pairs in by_ch.items():
        nums = [n for _, n in sorted(pairs)]
        if any(b <= a for a, b in zip(nums, nums[1:])):
            errs.append(f"第{ch}講: 本の順番とノードの番号の並びが食い違う")
    if errs:
        raise ValueError("\n".join(errs))


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    vault = Path(args[0]) if args else DEFAULT_VAULT
    _, _, raw = agp.load_grammar_js()
    tl_idmap = json.loads(TOPLEVEL_ID_MAP.read_text(encoding="utf-8"))
    result = build_map(raw, load_vault_note_ids(vault), tl_idmap)
    qs = result["questions"].values()
    new = sum(1 for e in qs if e.get("new_note"))
    print(f"対応表: {len(result['questions'])} 問（新しく作るノード {new}・再掲 {sum(1 for e in qs if 'dup_of' in e)}）")
    if "--check" in argv:
        return 0
    out = vault / MAP_NAME
    out.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"書き出し: {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
