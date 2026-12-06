"""公開版の番号（sw.js の CACHE）を、公開するファイルの内容から決めることのテスト（tools/collect_site.py）。

設計: docs/superpowers/specs/2026-12-05-sw-cache-versioning-design.md
- 版は内容のハッシュ（toeic-drill-<12 桁の 16 進>）。同じ内容なら同じ版、内容が変われば別の版。
- 配信用の _site/sw.js の CACHE の行だけを書き換える。リポジトリの sw.js は変えない。
- 見つからない・2 行以上あるときは失敗させる（旧い版のまま黙って配らない）。
"""
import importlib.util
import re
import shutil
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent

_spec = importlib.util.spec_from_file_location("collect_site", ROOT / "tools" / "collect_site.py")
collect_site = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(collect_site)

VERSION_RE = re.compile(r"^const CACHE = 'toeic-drill-([0-9a-f]{12})';$", re.M)


def _sw_cache_lines(text: str) -> list[str]:
    return re.findall(r"^const CACHE = .*$", text, re.M)


def _build(tmp_path: Path, name: str = "_site") -> Path:
    out = tmp_path / name
    collect_site.collect(out)
    return out


def test_published_sw_gets_a_hashed_cache_name(tmp_path):
    out = _build(tmp_path)
    lines = _sw_cache_lines((out / "sw.js").read_text(encoding="utf-8"))
    assert len(lines) == 1
    assert VERSION_RE.fullmatch(lines[0]), lines[0]


def test_repository_sw_is_not_rewritten(tmp_path):
    before = (ROOT / "sw.js").read_bytes()
    _build(tmp_path)
    assert (ROOT / "sw.js").read_bytes() == before
    repo_lines = _sw_cache_lines((ROOT / "sw.js").read_text(encoding="utf-8"))
    assert len(repo_lines) == 1
    assert not VERSION_RE.fullmatch(repo_lines[0]), "リポジトリの sw.js は仮の版のまま（配信用だけ書き換える）"


def test_same_content_gives_the_same_version(tmp_path):
    a = _build(tmp_path, "a")
    b = _build(tmp_path, "b")
    assert (a / "sw.js").read_text(encoding="utf-8") == (b / "sw.js").read_text(encoding="utf-8")


def test_changing_a_published_file_changes_the_version(tmp_path):
    base = _build(tmp_path, "base")
    changed = tmp_path / "changed"
    shutil.copytree(base, changed)
    (changed / "css" / "app.css").write_text("/* 変更 */\n", encoding="utf-8")
    v_base = collect_site.content_version(base, collect_site.site_files())
    v_changed = collect_site.content_version(changed, collect_site.site_files())
    assert v_base != v_changed


def test_changing_sw_logic_changes_the_version(tmp_path):
    base = _build(tmp_path, "base")
    changed = tmp_path / "changed"
    shutil.copytree(base, changed)
    sw = (changed / "sw.js").read_text(encoding="utf-8")
    (changed / "sw.js").write_text(sw + "\n// 処理だけ変えた\n", encoding="utf-8")
    v_base = collect_site.content_version(base, collect_site.site_files())
    v_changed = collect_site.content_version(changed, collect_site.site_files())
    assert v_base != v_changed


def test_version_does_not_depend_on_the_cache_line_itself(tmp_path):
    # sw.js の版の行を書き換えても、ハッシュは変わらない（自分の版と循環しない）
    base = _build(tmp_path, "base")
    other = tmp_path / "other"
    shutil.copytree(base, other)
    text = (other / "sw.js").read_text(encoding="utf-8")
    (other / "sw.js").write_text(VERSION_RE.sub("const CACHE = 'toeic-drill-000000000000';", text), encoding="utf-8")
    assert collect_site.content_version(base, collect_site.site_files()) == \
        collect_site.content_version(other, collect_site.site_files())


def test_stamp_refuses_a_missing_cache_line(tmp_path):
    sw = tmp_path / "sw.js"
    sw.write_text("// 版の行がない\n", encoding="utf-8")
    with pytest.raises(SystemExit):
        collect_site.stamp_sw(sw, "abcdef012345")


def test_stamp_refuses_two_cache_lines(tmp_path):
    sw = tmp_path / "sw.js"
    sw.write_text("const CACHE = 'a';\nconst CACHE = 'b';\n", encoding="utf-8")
    with pytest.raises(SystemExit):
        collect_site.stamp_sw(sw, "abcdef012345")


def test_stamp_writes_the_given_version(tmp_path):
    sw = tmp_path / "sw.js"
    sw.write_text("const CACHE = 'toeic-drill-dev';\nconst ASSETS = [];\n", encoding="utf-8")
    collect_site.stamp_sw(sw, "abcdef012345")
    assert sw.read_text(encoding="utf-8") == "const CACHE = 'toeic-drill-abcdef012345';\nconst ASSETS = [];\n"


def test_published_sw_never_keeps_the_dev_cache_name(tmp_path):
    # 開発用の仮の版（toeic-drill-dev）のまま配信すると、版が変わらず更新されなくなる
    out = _build(tmp_path)
    assert "toeic-drill-dev" not in (out / "sw.js").read_text(encoding="utf-8")


def test_install_bypasses_the_http_cache():
    # 公開先は max-age=600。HTTP キャッシュ越しに取ると、前の版の写しが新しい版の名前で固定される
    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    assert "cache: 'reload'" in sw
