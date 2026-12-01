#!/usr/bin/env python3
"""文法問題データ（data/grammar.js の RAW_GRAMMAR）に、問題単位の修正パッチを当てる。

パッチは tools/grammar_patches/*.json（問題オブジェクトの配列）。
  - 同じ id が grammar.js にあれば、パッチのフィールドで上書きする（書いていないフィールドは元のまま。
    type が order / input のときは元の c / a / fix を消す）。無ければ追加する（全フィールドが要る）
  - 当てた後の全問題を validate_question() で検査し、1 件でも不正なら書き込まず終了する
  - 別の ID と同じ問題（本の復習テストの再掲など）には dup（残す方の ID）を付ける。validate_duplicates() が
    印の先が同じ本・同じ章・同じ問題かを確かめる（アプリは dup 付きを通常の出題と件数から外す）
  - KIN_PHASES など RAW_GRAMMAR 以外の部分は一切変えない

使い方:
  python3 tools/apply_grammar_patches.py            # 当てて書き込む
  python3 tools/apply_grammar_patches.py --check    # 書き込まず、検査だけ（パッチ当て後の内容）
  python3 tools/apply_grammar_patches.py --strict   # パッチ以外の問題に不正が残っていても失敗にする（仕上げ用）
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GRAMMAR_JS = ROOT / "data" / "grammar.js"
PATCH_DIR = ROOT / "tools" / "grammar_patches"
BOOKS = {"sekai", "kin", "polaris2", "toplevel", "polaris3", "tokkou"}
RAW_PATTERN = re.compile(r"(const RAW_GRAMMAR = )(\[.*?\])(;\s*\n\s*const KIN_PHASES)", re.DOTALL)
# 選択肢が同じ語の並べ替えだけでも、本当に語順を問う 4 択問題（偽の 4 択ではない）。紙面で確かめたものだけ足す
LEGIT_PERMUTATION_CHOICE_IDS = {2076, 2146, 2154, 2236, 4058, 4197, 5144, 5862, 5946}
DUMMY_CHOICE = re.compile(r"^[①-④]$")


def norm_token(s):
    """src/grammar-question.js の整序の正規化と同じ（アポストロフィ統一・trim・小文字化）。"""
    return str(s).replace("’", "'").replace("‘", "'").strip().lower()


def validate_question(q):
    """問題 1 件の不正を日本語の文字列リストで返す（空なら正常）。"""
    errs = []
    qid = q.get("id")
    if not isinstance(qid, int) or isinstance(qid, bool):
        return [f"id が整数ではない: {qid!r}"]
    tag = f"ID {qid}"
    if q.get("b") not in BOOKS:
        errs.append(f"{tag}: b が不正: {q.get('b')!r}")
    if not (isinstance(q.get("ch"), int) and q["ch"] > 0):
        errs.append(f"{tag}: ch が正の整数ではない")
    for key in ("ch_title", "th_title"):
        if not (isinstance(q.get(key), str) and q[key].strip()):
            errs.append(f"{tag}: {key} が空")
    if not (isinstance(q.get("q"), str) and len(q["q"].strip()) > 5):
        errs.append(f"{tag}: q が短すぎる/文字列でない")
    if not isinstance(q.get("exp"), str):
        errs.append(f"{tag}: exp が文字列でない")
    if not isinstance(q.get("v", []), list):
        errs.append(f"{tag}: v がリストでない")
    if "badge" in q and not isinstance(q["badge"], str):
        errs.append(f"{tag}: badge が文字列でない")
    if "seq" in q and (not isinstance(q["seq"], int) or isinstance(q["seq"], bool) or q["seq"] <= 0):
        errs.append(f"{tag}: seq が正の整数ではない: {q.get('seq')!r}")

    typ = q.get("type", "choice")
    if typ == "choice":
        c = q.get("c")
        if not (isinstance(c, list) and 2 <= len(c) <= 6):
            errs.append(f"{tag}: 選択肢は 2〜6 件")
        else:
            if not all(isinstance(x, str) and x.strip() for x in c):
                errs.append(f"{tag}: 空の選択肢がある")
            if all(isinstance(x, str) and DUMMY_CHOICE.match(x) for x in c):
                errs.append(f"{tag}: 選択肢がダミー（①〜④のみ）")
            if len(c) >= 3 and all(isinstance(x, str) for x in c):
                bags = {tuple(sorted(x.lower().replace("[", "").replace("]", "").split())) for x in c}
                if len(bags) == 1 and len(next(iter(bags))) >= 3 and qid not in LEGIT_PERMUTATION_CHOICE_IDS:
                    errs.append(f"{tag}: 選択肢が同じ語の並べ替えだけ（整序問題の偽 4 択）")
            if any(isinstance(x, str) and re.search(r"BY EAT|ERA EA|POSEN|PERS|RECRUIT|無断複製", x) for x in c):
                errs.append(f"{tag}: 選択肢に OCR のゴミが混ざっている")
            a = q.get("a")
            if not (isinstance(a, int) and not isinstance(a, bool) and 0 <= a < len(c)):
                errs.append(f"{tag}: a が範囲外: {a!r}")
        if "fix" in q and not (isinstance(q["fix"], str) and q["fix"].strip()):
            errs.append(f"{tag}: fix が空")
    elif typ == "order":
        q_lines = [ln.strip() for ln in (q.get("q") or "").splitlines() if ln.strip()]
        has_blank = any(m in (q_lines[-1] if q_lines else "") for m in ("---", "___", "[", "("))
        if len(q_lines) < 2 and not has_blank:
            errs.append(f"{tag}: order 問題に英文フレームも日本文もありません（指示文のみ）")
        tokens = q.get("tokens")
        if not (isinstance(tokens, list) and len(tokens) >= 2 and all(isinstance(t, str) and t.strip() for t in tokens)):
            errs.append(f"{tag}: tokens は空でない文字列 2 件以上")
        else:
            norm_tokens = [norm_token(t) for t in tokens]
            bank = sorted(norm_tokens)
            answers = [q.get("ans")] + list(q.get("ansAlt", []))
            for i, ans in enumerate(answers):
                label = "ans" if i == 0 else f"ansAlt[{i - 1}]"
                if not (isinstance(ans, list) and ans and all(isinstance(t, str) for t in ans)):
                    errs.append(f"{tag}: {label} が文字列の配列でない")
                    continue
                norm_ans = [norm_token(t) for t in ans]
                if norm_tokens == norm_ans:
                    errs.append(f"{tag}: tokens が {label} と同じ並び順（未シャッフル）です")
                used = sorted(norm_ans)
                # 不要語があってもよいので、正解の語がバンクに（個数込みで）含まれることだけ確かめる
                remaining = list(bank)
                for t in used:
                    if t in remaining:
                        remaining.remove(t)
                    else:
                        errs.append(f"{tag}: {label} の語 {t!r} が tokens に無い")
                        break
    elif typ == "input":
        ans = q.get("ans")
        items = ans if isinstance(ans, list) else [ans]
        if not (items and all(isinstance(x, str) and x.strip() for x in items)):
            errs.append(f"{tag}: ans は空でない文字列または文字列の配列")
    else:
        errs.append(f"{tag}: type が不正: {typ!r}")
    return errs


# dup（同じ問題の印）で一致を確かめる項目。解説（exp）や seq は違ってよい
DUP_SAME_KEYS = ("b", "ch", "type", "q", "c", "a", "fix", "tokens", "ans", "ansAlt")


def validate_duplicates(questions):
    """dup の印が正しいか（印の先があり、印の先自身は dup でなく、同じ本・章・問題か）を検査する。"""
    by_id = {q["id"]: q for q in questions}
    errs = []
    for q in questions:
        if "dup" not in q:
            continue
        tag = f"ID {q['id']}"
        target_id = q["dup"]
        if not isinstance(target_id, int) or isinstance(target_id, bool) or target_id == q["id"]:
            errs.append(f"{tag}: dup が不正: {target_id!r}")
            continue
        target = by_id.get(target_id)
        if target is None:
            errs.append(f"{tag}: dup の先 ID {target_id} が無い")
            continue
        if "dup" in target:
            errs.append(f"{tag}: dup の先 ID {target_id} も dup 付き（残す方を直接指す）")
            continue
        for key in DUP_SAME_KEYS:
            mine = q.get(key, "choice") if key == "type" else q.get(key)
            theirs = target.get(key, "choice") if key == "type" else target.get(key)
            if mine != theirs:
                errs.append(f"{tag}: dup の先 ID {target_id} と {key} が違う")
                break
    return errs


def load_grammar_js(path=GRAMMAR_JS):
    text = path.read_text(encoding="utf-8")
    m = RAW_PATTERN.search(text)
    if not m:
        raise SystemExit("data/grammar.js の RAW_GRAMMAR が見つかりません")
    return text, m, json.loads(m.group(2))


def load_patches(patch_dir=PATCH_DIR):
    patches = []
    for f in sorted(patch_dir.glob("*.json")):
        data = json.loads(f.read_text(encoding="utf-8"))
        if not isinstance(data, list):
            raise SystemExit(f"{f.name}: 配列ではありません")
        patches.extend(data)
    return patches


def apply_patches(raw, patches):
    """id で上書き・追加し、id 昇順にそろえて返す。"""
    by_id = {q["id"]: q for q in raw}
    seen = set()
    for p in patches:
        if p["id"] in seen:
            raise SystemExit(f"パッチ内で ID {p['id']} が重複しています")
        seen.add(p["id"])
        if p["id"] in by_id:
            merged = dict(by_id[p["id"]])
            merged.update(p)
            if merged.get("type", "choice") != "choice":
                for k in ("c", "a", "fix"):
                    if k not in p:
                        merged.pop(k, None)
            by_id[p["id"]] = merged
        else:
            by_id[p["id"]] = p
    return [by_id[i] for i in sorted(by_id)]


def main(argv):
    check_only = "--check" in argv
    text, m, raw = load_grammar_js()
    patches = load_patches() if PATCH_DIR.exists() else []
    merged = apply_patches(raw, patches)
    patched_ids = {p["id"] for p in patches}
    errors = [e for q in merged if q["id"] in patched_ids or "--strict" in argv for e in validate_question(q)]
    errors += validate_duplicates(merged)
    leftover = [e for q in merged if q["id"] not in patched_ids for e in validate_question(q)]
    if errors:
        print(f"不正な問題が {len(errors)} 件あります（書き込みません）:")
        for e in errors[:50]:
            print("  -", e)
        return 1
    if leftover:
        print(f"注意: パッチ対象外の問題に、まだ不正が {len(leftover)} 件残っています（--strict で失敗にできます）")
    print(f"パッチ {len(patches)} 件を当てた結果: {len(merged)} 問（元は {len(raw)} 問）")
    if check_only:
        return 0
    body = json.dumps(merged, ensure_ascii=False)
    new_text = text[: m.start(2)] + body + text[m.end(2):]
    GRAMMAR_JS.write_text(new_text, encoding="utf-8")
    print("data/grammar.js を更新しました")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
