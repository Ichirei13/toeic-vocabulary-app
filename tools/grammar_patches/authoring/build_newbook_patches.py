#!/usr/bin/env python3
"""新しい 2 冊（ポラリス3・世界一 特別講座）の書き起こし（reads/<本>/*.json）から、
アプリ用のパッチ（tools/grammar_patches/<本>_<名前>.json）を作る。

  python3 tools/grammar_patches/authoring/build_newbook_patches.py              # 全部
  python3 tools/grammar_patches/authoring/build_newbook_patches.py polaris3     # 本ごと
  python3 tools/grammar_patches/authoring/build_newbook_patches.py polaris3 unit01 unit02

書き起こしの形は reads/EXTRACT_GUIDE.md。ここで形式の変換・ID と seq の割り当て・形式ごとの検査を行い、
問題があれば（要確認の印・答えの範囲外・整序の語の不一致など）一覧を出して、そのファイルのパッチは書かない。

ID: ポラリス3 = 4000 + 本の問題番号（4001〜4292）。特別講座 = 5000 + (テーマ番号-1)*20 + テーマ内の位置（5001〜6640）。
    どちらも書き起こしの順序に依らないので、作り直しても同じ ID になる（ID は学習記録のキー）。
"""
import json
import random
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from newbook_units import polaris3_units, tokkou_themes  # noqa: E402

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PATCH_DIR = ROOT / "tools" / "grammar_patches"
READS = HERE / "reads"
MARK = "ⒶⒷⒸⒹⒺⒻ"
CIRC = "①②③④⑤⑥"


def circ(s):
    """解説文中の丸数字①〜⑥を Ⓐ〜Ⓕ に置き換える（アプリの選択肢ラベルに合わせる）。"""
    return re.sub("[①-⑥]", lambda m: MARK[ord(m.group()) - ord("①")], s)


def meta_for(book):
    if book == "polaris3":
        return {f"unit{u['ch']:02d}": u for u in polaris3_units()}
    return {f"theme{t['ch']:02d}": t for t in tokkou_themes()}


def _s(x):
    return x.strip() if isinstance(x, str) else ""


def make_exp(r, answer_line=None):
    heading, body, note, trans = _s(r.get("heading")), _s(r.get("body")), _s(r.get("note")), _s(r.get("trans"))
    exp = (f"▶ {heading}\n" if heading else "") + body
    if note:
        exp += f"\n【補足】{note}"
    if trans:
        exp += f"\n\n和訳: {trans}"
    if answer_line:
        exp += f"\n\n正解: {answer_line}"
    return circ(exp.strip())


def order_frame(r):
    """語句整序の英文フレームを作る。frame が空なら q の [語句 / …] や空括弧を空欄に置き換える。"""
    raw = _s(r.get("frame")) or _s(r.get("q"))
    if not raw:
        return ""
    out = re.sub(r"\[[^\[\]]*/[^\[\]]*\]", "[ ------- ]", raw)
    out = re.sub(r"\[\s*\]", "[ ------- ]", out)
    out = re.sub(r"\(\s*\)", "( ------- )", out)
    return out


def question_text(r, body):
    parts = [p for p in (_s(r.get("instr")), _s(r.get("jp")), body) if p]
    return "\n".join(parts)


def shuffled(tokens, ans, seed):
    """tokens が正解順のままなら、決まった乱数で並べ替える（作り直しても同じ並びになる）。"""
    norm = lambda xs: [str(x).replace("’", "'").strip().lower() for x in xs]
    if norm(tokens) != norm(ans):
        return list(tokens)
    rng = random.Random(seed)
    out = list(tokens)
    for _ in range(20):
        rng.shuffle(out)
        if norm(out) != norm(ans):
            return out
    return out[1:] + out[:1]


ERR_RE = re.compile(r"\[\[([①-⑥])\|(.*?)\]\]")


def convert_one(book, r, idx, meta):
    """書き起こし 1 問 → (アプリの問題, 問題リスト)。"""
    probs = []
    kind = r.get("kind")
    no = r.get("no")
    if book == "polaris3":
        if not isinstance(no, int):
            return None, ["no が整数ではない"]
        sub = r.get("sub")
        if isinstance(sub, int) and sub > 1:
            return None, [f"no {no} の枝番 {sub}: ID の割り当てを決めてから対応"]
        qid, seq = 4000 + no, no
        ch, ch_title, category = meta["ch"], meta["unit_title"], meta["chapter_title"]
        b = "polaris3"
        number = no
    else:
        if idx > 19:
            return None, [f"テーマ内の問題が 19 問を超えた（{idx}）: ID の割り当てを決めてから対応"]
        qid, seq = 5000 + (meta["ch"] - 1) * 20 + idx, idx
        ch, ch_title, category = meta["ch"], meta["theme_title"], meta["section_title"]
        b = "tokkou"
        number = idx
    heading = _s(r.get("heading")) or ch_title
    item = {
        "id": qid, "b": b, "ch": ch, "ch_title": ch_title, "th_title": heading, "seq": seq, "v": [],
    }
    if _s(r.get("badge")):
        item["badge"] = _s(r["badge"])
    if r.get("needs_review"):
        probs.append(f"要確認: {_s(r.get('review_note')) or '(理由なし)'}")

    if kind == "choice":
        c = [_s(x) for x in (r.get("choices") or [])]
        a = r.get("answer")
        if not (2 <= len(c) <= 6) or not all(c):
            probs.append(f"選択肢が不正: {c}")
        if not (isinstance(a, int) and 1 <= a <= len(c)):
            probs.append(f"answer が範囲外: {a!r}（選択肢 {len(c)} 件）")
        item.update({"type": "choice", "q": question_text(r, _s(r.get("q"))), "c": c, "a": (a - 1) if isinstance(a, int) else 0,
                     "exp": make_exp(r)})
    elif kind == "error":
        q = _s(r.get("q"))
        marks = ERR_RE.findall(q)
        nums = [CIRC.index(m[0]) + 1 for m in marks]
        a = r.get("answer")
        if len(marks) < 2:
            probs.append(f"下線部の記法 [[①|…]] が 2 つ未満: {q[:60]}")
        if nums != sorted(nums):
            probs.append(f"下線部の番号が昇順でない: {nums}")
        c = [m[1].strip() for m in marks]
        if not (isinstance(a, int) and 1 <= a <= len(c)):
            probs.append(f"answer が範囲外: {a!r}（選択肢 {len(c)} 件）")

        def sub_marker(m):
            n = CIRC.index(m.group(1))
            text = m.group(2).strip()
            if text == "誤りなし":
                return ""
            return f"{MARK[n]}<u>{text}</u>"
        q_out = ERR_RE.sub(sub_marker, q).strip()
        q_out = re.sub(r"[ \t]{2,}", " ", q_out)
        item.update({"type": "choice", "q": question_text(r, q_out), "c": c, "a": (a - 1) if isinstance(a, int) else 0,
                     "exp": make_exp(r)})
        if _s(r.get("fix")):
            item["fix"] = _s(r["fix"])
    elif kind == "order":
        tokens = [_s(t) for t in (r.get("tokens") or [])]
        ans = [_s(t) for t in (r.get("ans_tokens") or [])]
        alts = [[_s(t) for t in al] for al in (r.get("ans_alt") or [])]
        frame = order_frame(r)
        if len(tokens) < 2 or not ans:
            probs.append("tokens / ans_tokens が不足")
        if not frame or not any(m in frame for m in ("---", "___")):
            probs.append(f"order の空所付き英文（frame / q）が不正: {frame!r}")
        item.update({"type": "order", "q": question_text(r, frame), "tokens": shuffled(tokens, ans, qid),
                     "ans": ans, "exp": make_exp(r, answer_line=" ".join(ans))})
        if alts:
            item["ansAlt"] = alts
    elif kind == "input":
        ans = r.get("ans_text")
        if isinstance(ans, list):
            ans = [_s(x) for x in ans if _s(x)]
        else:
            ans = _s(ans)
        if not ans:
            probs.append("ans_text が空")
        line = ans if isinstance(ans, str) else " / ".join(ans)
        item.update({"type": "input", "q": question_text(r, _s(r.get("q"))), "ans": ans,
                     "exp": make_exp(r, answer_line=line)})
    else:
        return None, [f"kind が不正: {kind!r}"]

    item["rule"] = {"number": number, "title": heading, "category": category}
    return item, probs


def build_file(book, name, meta):
    raw_path = READS / book / f"{name}.json"
    raws = json.loads(raw_path.read_text(encoding="utf-8"))
    items, report = [], []
    for i, r in enumerate(raws, 1):
        item, probs = convert_one(book, r, i, meta)
        label = f"{name} #{i} (no={r.get('no')}, step={r.get('step')!r}, sub={r.get('sub')})"
        report += [f"{label}: {p}" for p in probs]
        if item is not None:
            items.append(item)
    ids = [q["id"] for q in items]
    dup_ids = sorted({i for i in ids if ids.count(i) > 1})
    if dup_ids:
        report.append(f"{name}: ID が重複: {dup_ids}")
    return items, report


def main(argv):
    books = [a for a in argv if a in ("polaris3", "tokkou")] or ["polaris3", "tokkou"]
    names = [a for a in argv if a not in ("polaris3", "tokkou")]
    total, bad = 0, 0
    for book in books:
        meta_all = meta_for(book)
        for f in sorted((READS / book).glob("*.json")):
            if names and f.stem not in names:
                continue
            items, report = build_file(book, f.stem, meta_all[f.stem])
            if report:
                bad += 1
                print(f"[{book}/{f.stem}] 問題 {len(report)} 件（パッチは書きません）")
                for line in report:
                    print("   ", line)
                continue
            out = PATCH_DIR / f"{book}_{f.stem}.json"
            out.write_text(json.dumps(items, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            total += len(items)
            print(f"wrote {out.name} {len(items)}")
    print(f"合計 {total} 問を書きました。問題のあったファイル {bad} 本")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
