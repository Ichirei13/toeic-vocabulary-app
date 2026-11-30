"""トップレベル英語（全24講）のパッチ作成用ヘルパー。"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
GRAMMAR_JS = ROOT / "data" / "grammar.js"
PATCH_DIR = ROOT / "tools" / "grammar_patches"
ID_MAP_PATH = Path(__file__).resolve().parent / "toplevel_id_map.json"
DRILL_PATH = Path("/Users/reiji/projects/English_study/toplevel_grammar_drill.json")
MARK = "ⒶⒷⒸⒹⒺⒻ"

LECTURE_TITLES = {
    1: "時制⑴", 2: "時制⑵", 3: "仮定法⑴", 4: "仮定法⑵",
    5: "助動詞⑴", 6: "助動詞⑵", 7: "不定詞⑴", 8: "不定詞⑵",
    9: "動名詞", 10: "分詞", 11: "分詞構文", 12: "受動態",
    13: "関係詞⑴", 14: "関係詞⑵", 15: "比較⑴", 16: "比較⑵",
    17: "冠詞・名詞", 18: "代名詞", 19: "形容詞", 20: "副詞・語法⑴",
    21: "前置詞", 22: "接続詞", 23: "文型⑴・語法⑵", 24: "文型⑵",
}

VAULT2ID = (
    {d["id"]: 3001 + i for i, d in enumerate(json.loads(DRILL_PATH.read_text(encoding="utf-8")))}
    if DRILL_PATH.exists()
    else {}
)
_NEW = {}
_META = {}

# 本の「復習テスト」などで同じ問題が 2 回出るもの: 再掲側のアプリ ID → 残す方のアプリ ID。
# 既存 ID（3001〜3348）は学習記録のキーなので消さず、再掲側に dup を付けて通常の出題と件数から外す
# （新規 3349〜 では重複そのものを登録しない）。dup の正しさは apply_grammar_patches.py が検査する
REPEAT_OF = {
    3039: 3028, 3050: 3044, 3067: 3054, 3068: 3060, 3069: 3062, 3097: 3091, 3172: 3170,
    3226: 3225, 3244: 3229, 3260: 3245, 3283: 3266,
    3295: 3286, 3296: 3288,
}


def circ(s):
    """解説文中の丸数字①〜⑥を Ⓐ〜Ⓕ に置き換える。"""
    return re.sub("[①-⑥]", lambda m: MARK[ord(m.group()) - ord("①")], s)


def cur():
    s = GRAMMAR_JS.read_text(encoding="utf-8")
    raw = json.loads(re.search(r"const RAW_GRAMMAR = (\[.*?\]);\s*\n\s*const KIN_PHASES", s, re.DOTALL).group(1))
    return {q["id"]: q for q in raw}


def _disk_new():
    out = {}
    for f in sorted(PATCH_DIR.glob("toplevel_batch*.json")):
        for q in json.loads(f.read_text(encoding="utf-8")):
            if q["id"] >= 3349 and isinstance(q.get("seq"), int):
                out[(q["ch"], q["seq"])] = q["id"]
    return out


def new_id(ch, seq):
    disk = _disk_new()
    key = (ch, seq)
    if key in disk:
        return disk[key]
    if key in _NEW:
        return _NEW[key]
    _NEW[key] = max([3348, *disk.values(), *_NEW.values()]) + 1
    return _NEW[key]


def _format_exp(point, heading, body, trans=None, note=None, answer_line=None):
    exp = circ(f"▶ ポイント【{point}】{heading}\n{body}")
    if note:
        exp += circ(f"\n【補足】{note}")
    if trans:
        exp += f"\n\n和訳: {trans}"
    if answer_line:
        exp += f"\n\n正解: {answer_line}"
    return exp


def _build(vault_id, ch, seq, point, heading, body_dict):
    ch_title = LECTURE_TITLES[ch]
    rule = {"number": point, "title": f"{ch_title} ポイント【{point}】", "category": ch_title}
    existing_id = VAULT2ID.get(vault_id) if vault_id else None
    if existing_id is not None:
        item = {
            "id": existing_id,
            "seq": seq,
            "th_title": heading,
            "rule": rule,
            **body_dict,
        }
    else:
        item = {
            "id": new_id(ch, seq),
            "b": "toplevel",
            "ch": ch,
            "ch_title": ch_title,
            "th_title": heading,
            "seq": seq,
            "v": [],
            **body_dict,
            "rule": rule,
        }
    if item["id"] in REPEAT_OF:
        item["dup"] = REPEAT_OF[item["id"]]
    _META[item["id"]] = (vault_id, ch, seq)
    return item


def TL_CHOICE(vault_id, ch, seq, point, q, c, ans, heading, body, trans=None, note=None, badge=None, fix_ans=False, fix=None):
    existing_id = VAULT2ID.get(vault_id) if vault_id else None
    if existing_id is not None and not fix_ans:
        old = cur()[existing_id]
        assert old.get("a") == ans - 1, f"{vault_id}(ID {existing_id}): 本の正解 {ans} と既存 a={old.get('a')} が不一致"
    d = {"type": "choice", "q": q, "c": c, "a": ans - 1, "exp": _format_exp(point, heading, body, trans=trans, note=note)}
    if badge:
        d["badge"] = badge
    if fix:
        d["fix"] = fix
    return _build(vault_id, ch, seq, point, heading, d)


def TL_ORDER(vault_id, ch, seq, point, instr, jp, frame, tokens, ans, heading, body, trans=None, note=None, ansAlt=None):
    q_parts = [p for p in (instr, jp, frame) if p]
    d = {
        "type": "order",
        "q": "\n".join(q_parts),
        "tokens": tokens,
        "ans": ans,
        "exp": _format_exp(point, heading, body, trans=trans, note=note, answer_line=" ".join(ans)),
    }
    if ansAlt:
        d["ansAlt"] = ansAlt
    return _build(vault_id, ch, seq, point, heading, d)


def TL_INPUT(vault_id, ch, seq, point, q, ans, heading, body, trans=None, note=None, prompt=None):
    ans_line = ans if isinstance(ans, str) else " / ".join(ans)
    d = {
        "type": "input",
        "q": q,
        "ans": ans,
        "exp": _format_exp(point, heading, body, trans=trans, note=note, answer_line=ans_line),
    }
    if prompt:
        d["prompt"] = prompt
    return _build(vault_id, ch, seq, point, heading, d)


def write_tl(name, items, id_map_entries=None):
    seen_ids = set()
    seen_seq = set()
    for q in items:
        assert q["id"] not in seen_ids, f"重複 ID: {q['id']}"
        seen_ids.add(q["id"])
        ch = q.get("ch") or _META.get(q["id"], (None, None, None))[1]
        seq_key = (ch, q["seq"])
        assert seq_key not in seen_seq, f"重複 (ch, seq): {seq_key}"
        seen_seq.add(seq_key)

    out_path = PATCH_DIR / name
    out_path.write_text(json.dumps(items, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    if id_map_entries is None:
        id_map_entries = [
            (q["id"], *_META[q["id"]]) for q in items if q["id"] in _META
        ]
    existing_map = json.loads(ID_MAP_PATH.read_text(encoding="utf-8")) if ID_MAP_PATH.exists() else {}
    for app_id, vault_id, ch, seq in id_map_entries:
        existing_map[str(app_id)] = {"vault_id": vault_id, "ch": ch, "seq": seq}
    ordered = {str(k): existing_map[str(k)] for k in sorted((int(x) for x in existing_map))}
    ID_MAP_PATH.write_text(json.dumps(ordered, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("wrote", out_path.name, len(items))
