"""Tests for the AI-tell source scanner (aesthetic heuristics only)."""

from pathlib import Path

from openmcpart.server import main
from openmcpart.tools.slop import tool_scan_ai_tells


def _write(path: Path, source: str) -> None:
    path.write_text(source, encoding="utf-8")


def test_clean_project_scores_zero(tmp_path: Path):
    _write(tmp_path / "index.html", "<!doctype html><html lang=\"en\"><head><title>x</title></head><body><p>hi</p></body></html>")
    _write(tmp_path / "site.css", ":root { --ink: #121212; } body { color: var(--ink); font-family: Georgia, serif; }")

    result = tool_scan_ai_tells(str(tmp_path))

    assert "error" not in result
    assert result["findings"] == []
    assert result["score"] == 0
    assert result["scan_scope"]["read_only"] is True
    assert result["scan_scope"]["network_used"] is False


def test_purple_gradient_and_oversized_radius_are_scored(tmp_path: Path):
    _write(
        tmp_path / "a.css",
        ".hero { background: linear-gradient(135deg, #8b5cf6, #3b82f6); border-radius: 32px; }",
    )

    result = tool_scan_ai_tells(str(tmp_path))
    codes = {finding["code"] for finding in result["findings"]}

    assert {"purple-gradient", "oversized-radius"} <= codes
    assert result["score"] > 0
    for finding in result["findings"]:
        assert finding["category"] == "style"
        assert finding["recommendation"]
        assert "美的ヒューリスティック" in finding["note"]


def test_soft_shadow_hover_scale_and_glass(tmp_path: Path):
    _write(
        tmp_path / "b.css",
        """
.card { box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15); }
.btn:hover { transform: scale(1.05); transition: transform 300ms; }
.panel { backdrop-filter: blur(12px); }
""",
    )

    result = tool_scan_ai_tells(str(tmp_path))
    codes = {finding["code"] for finding in result["findings"]}

    assert {"soft-shadow", "bouncy-hover", "glassmorphism"} <= codes


def test_emoji_in_html_is_flagged_but_code_blocks_are_ignored(tmp_path: Path):
    _write(
        tmp_path / "index.html",
        '<!doctype html><html lang="en"><head><title>t</title></head>'
        "<body><button>✨ Magic</button><pre>✨ kept</pre></body></html>",
    )

    result = tool_scan_ai_tells(str(tmp_path))
    emoji = [f for f in result["findings"] if f["code"] == "emoji-as-icon"]

    assert len(emoji) == 1
    assert emoji[0]["count"] == 1  # the one inside <pre> is masked out


def test_cluster_multiplier_increases_bundled_tells(tmp_path: Path):
    _write(
        tmp_path / "bundle.css",
        """
.a { background: linear-gradient(135deg, #7c3aed, #3b82f6); }
.b { border-radius: 28px; }
.c { box-shadow: 0 12px 40px rgba(0, 0, 0, 0.2); }
.d:hover { transform: scale(1.08); }
.e { background: linear-gradient(90deg, #6366f1, #a855f7); }
""",
    )

    result = tool_scan_ai_tells(str(tmp_path))

    assert result["patterns_detected"] >= 4
    assert result["cluster_multiplier"] > 1.0
    raw = sum(finding["score"] for finding in result["findings"])
    assert result["score"] == round(raw * result["cluster_multiplier"])


def test_single_sans_family_project_rule(tmp_path: Path):
    _write(
        tmp_path / "c.css",
        "body { font-family: Inter, system-ui, sans-serif; }\nh1 { font-family: Inter, sans-serif; }",
    )

    result = tool_scan_ai_tells(str(tmp_path))

    assert any(f["code"] == "single-sans-family" for f in result["findings"])


def test_path_is_required_and_validated(tmp_path: Path):
    assert "error" in tool_scan_ai_tells("")
    assert "error" in tool_scan_ai_tells(str(tmp_path / "missing"))
    file_path = tmp_path / "a.txt"
    file_path.write_text("x", encoding="utf-8")
    assert "error" in tool_scan_ai_tells(str(file_path))


def test_cli_slop_exit_code_honors_max_score(tmp_path: Path):
    _write(tmp_path / "a.css", ".x { border-radius: 40px; }")

    assert main(["slop", str(tmp_path), "--max-score", "0"]) == 1
    assert main(["slop", str(tmp_path), "--max-score", "999"]) == 0
    assert main(["slop", str(tmp_path), "--format", "json"]) == 0
