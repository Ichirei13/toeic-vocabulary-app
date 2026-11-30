"""新しい 2 冊（ポラリス3・世界一 特別講座）の Unit / テーマの一覧とページ範囲。

Vault の目次（docs/extracted/*/00_toc.md）から作る。書籍ページ → PDF ページ・ページ画像の対応は
  左ページ = 書籍 p.(2*P-off)、右ページ = +1（P は PDF ページ番号。off は本・範囲ごと。下の OFFSETS）。
ページ画像は Vault の scripts/.page_images_<本>/page_NNN_left.png / _right.png。
"""
import re
import sys
from pathlib import Path

VAULT = Path("/Users/reiji/projects/English_study")
TOC = {
    "polaris3": VAULT / "docs/extracted/polaris3/00_toc.md",
    "tokkou": VAULT / "docs/extracted/sekaiichi_tokubetsu/00_toc.md",
}
IMG_DIR = {
    "polaris3": VAULT / "scripts/.page_images_polaris3",
    "tokkou": VAULT / "scripts/.page_images_sekaiichi_tokubetsu",
}
# 左ページの書籍ページ = 2*P - off（右ページは +1）。off は PDF ページ P の範囲ごとに違う
# （特別講座は巻頭・途中に番号の飛びがある）。ページ画像の下端の印字ページ番号を OCR して確かめた値
OFFSETS = {
    "polaris3": [(999, 4)],
    "tokkou": [(9, 4), (192, 6), (204, 8), (999, 10)],
}
PDF_PAGES = {"polaris3": 138, "tokkou": 236}


def _off(book, p):
    return next(off for upto, off in OFFSETS[book] if p <= upto)


def book_page_map(book):
    """書籍ページ → (PDF ページ, 'left'|'right')。"""
    m = {}
    for p in range(1, PDF_PAGES[book] + 1):
        left = 2 * p - _off(book, p)
        m.setdefault(left, (p, "left"))
        m.setdefault(left + 1, (p, "right"))
    return m


LAST_BOOK_PAGE = {b: 2 * PDF_PAGES[b] - _off(b, PDF_PAGES[b]) + 1 for b in PDF_PAGES}


def pdf_page(book, book_page):
    """書籍ページ → (PDF ページ, 'left'|'right')。範囲外は直後のページ。"""
    m = book_page_map(book)
    while book_page not in m and book_page < 10_000:
        book_page += 1
    return m[book_page]


def polaris3_units():
    """[{ch, chapter, chapter_title, unit_title, start, end}]  ch は Unit の通し番号 1〜36。"""
    out, chap, chap_title = [], 0, ""
    for line in TOC["polaris3"].read_text(encoding="utf-8").splitlines():
        m = re.match(r"### Chapter (\d+): (.+)", line)
        if m:
            chap, chap_title = int(m.group(1)), m.group(2).strip()
            continue
        m = re.match(r"- (?:UNIT \d+ )?(.+?) — p\.(\d+)", line)
        if m:
            out.append({"ch": len(out) + 1, "chapter": chap, "chapter_title": chap_title,
                        "unit_title": m.group(1).strip(), "start": int(m.group(2))})
    for i, u in enumerate(out):
        u["end"] = (out[i + 1]["start"] - 1) if i + 1 < len(out) else LAST_BOOK_PAGE["polaris3"]
    return out


def tokkou_themes():
    """[{ch, section, section_title, theme_title, start, end}]  ch はテーマ番号 1〜82。"""
    out = []
    sec = sec_title = None
    for line in TOC["tokkou"].read_text(encoding="utf-8").splitlines():
        m = re.match(r"- \*\*SECTION (\d+) (.+?)\*\*", line)
        if not m:
            continue
        sec, sec_title = int(m.group(1)), m.group(2).strip()
        body = line.split("テーマ", 1)[1]
        parts = re.split(r"\((\d+)\),?\s*", body)
        for text, page in zip(parts[0::2], parts[1::2]):
            m2 = re.match(r"\s*(\d{1,2})\s*(.+?)\s*$", text)
            if m2:
                out.append({"ch": int(m2.group(1)), "section": sec, "section_title": sec_title,
                            "theme_title": m2.group(2).strip(), "start": int(page)})
    out.sort(key=lambda t: t["ch"])
    for i, t in enumerate(out):
        t["end"] = (out[i + 1]["start"] - 1) if i + 1 < len(out) else LAST_BOOK_PAGE["tokkou"]
    return out


def image_paths(book, start, end):
    """書籍ページ範囲のページ画像のパス（左右の半ページ画像。無ければ見開き全体）。"""
    paths, seen = [], set()
    for bp in range(start, end + 1):
        p, side = pdf_page(book, bp)
        if (p, side) in seen:
            continue
        seen.add((p, side))
        f = IMG_DIR[book] / f"page_{p:03d}_{side}.png"
        if not f.exists():
            f = IMG_DIR[book] / f"page_{p:03d}.png"
        paths.append(str(f))
    return paths


def job(book, spec):
    """担当の指示（Haiku に見せる）: 範囲の Unit / テーマ・書籍ページ・読む画像・書き出し先。spec は '5' か '3-5'。"""
    lo, hi = (int(x) for x in (spec.split("-") + [spec])[:2]) if "-" in spec else (int(spec), int(spec))
    items = polaris3_units() if book == "polaris3" else tokkou_themes()
    sel = [u for u in items if lo <= u["ch"] <= hi]
    lines = []
    for u in sel:
        name = f"unit{u['ch']:02d}" if book == "polaris3" else f"theme{u['ch']:02d}"
        title = u.get("unit_title") or u["theme_title"]
        label = "Unit" if book == "polaris3" else "テーマ"
        lines.append(f"{label} {u['ch']} 「{title}」 書籍 p.{u['start']}〜{u['end']} → 書き出し先: "
                     f"{READS_DIR}/{book}/{name}.json")
    imgs = image_paths(book, sel[0]["start"], sel[-1]["end"])
    return lines, imgs


READS_DIR = "/Users/reiji/myapps/toeic_practice/.claude/worktrees/new-books/tools/grammar_patches/authoring/reads"

if __name__ == "__main__" and len(sys.argv) >= 4 and sys.argv[1] == "job":
    ls, im = job(sys.argv[2], sys.argv[3])
    print("担当（1 つの Unit / テーマにつき 1 つの JSON ファイルを書く）:")
    print("\n".join(ls))
    print("\n読む画像（この順に 1 枚ずつ Read。範囲の前後のテーマが混ざることがある）:")
    print("\n".join(im))
    raise SystemExit(0)

if __name__ == "__main__":
    for b, fn in (("polaris3", polaris3_units), ("tokkou", tokkou_themes)):
        us = fn()
        print(b, len(us), "件")
        for u in us:
            print(" ", u["ch"], u.get("unit_title") or u["theme_title"], u["start"], u["end"], len(image_paths(b, u["start"], u["end"])))
