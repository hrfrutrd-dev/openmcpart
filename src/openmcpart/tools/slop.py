"""
AI-tell source scanner — static, read-only heuristics.

Detects the visual patterns that community analysis of "AI-generated" UI
flags over and over (purple gradients, oversized radius, soft shadows on
everything, emoji as icons, glassmorphism, bouncy hovers, ...), scoring
them the way de-slopping tools do: a single tell is a note, the template
bundle is the finding.

These are **aesthetic heuristics, not defects**. They are deliberately
separated from `audit_project` (accessibility facts): a pattern that fits
the brand stays. The report always says so.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from .project_audit import (
    MAX_FINDINGS,
    _extract_css_rules,
    _read_project_files,
)

# ---------------------------------------------------------------------------
# Pattern catalogue
# ---------------------------------------------------------------------------

PURPLE_HEXES = {
    "#8b5cf6",
    "#7c3aed",
    "#6d28d9",
    "#5b21b6",
    "#a855f7",
    "#9333ea",
    "#7e22ce",
    "#6366f1",
    "#4f46e5",
    "#4338ca",
    "#818cf8",
    "#a5b4fc",
    "#c4b5fd",
    "#7c5cff",
    "#8a63f6",
    "#6e56cf",
    "#d946ef",
    "#e879f9",
    "#a21caf",
}

PURPLE_WORDS = ("purple", "violet", "indigo")

GRADIENT_CALL_RE = re.compile(r"(?:linear|radial|conic)-gradient\s*\(", re.IGNORECASE)
HEX_RE = re.compile(r"#[0-9a-f]{6}\b", re.IGNORECASE)
RGBA_RE = re.compile(
    r"rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*[\d.]+)?\s*\)",
    re.IGNORECASE,
)
LENGTH_RE = re.compile(r"(-?\d*\.?\d+)(px|rem|em)\b", re.IGNORECASE)
CUBIC_BEZIER_RE = re.compile(
    r"cubic-bezier\(\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*\)",
    re.IGNORECASE,
)

# Emoji as UI: modern emoji blocks, supplemental symbols carrying the emoji
# presentation selector, plus the specific glyphs the reports name (✨ is
# *the* AI glyph). Bare text symbols such as U+2713 CHECK MARK or arrows
# are intentionally not flagged.
EMOJI_RE = re.compile(
    "[\U0001F000-\U0001FAFF]"
    "|[☀-➿⬀-⯿]\uFE0F"
    "|[\u2728\u2705\u274c\u2b50\u26a1]"
    "|\u2764\uFE0F"
)

# Families that read as "untouched default sans stack" when nothing else
# is used anywhere in the project.
SANS_ONLY_FAMILIES = {
    "inter",
    "inter tight",
    "geist",
    "roboto",
    "system-ui",
    "-apple-system",
    "segoe ui",
    "helvetica",
    "helvetica neue",
    "arial",
    "sans-serif",
    "sf pro",
    "sf pro text",
    "sf pro display",
}

# code, base score, density-weighted?, message, instead-fix
RULES: Dict[str, Dict[str, Any]] = {
    "purple-gradient": {
        "base": 4,
        "density": True,
        "message": "紫〜藍のグラデーションが使われています。",
        "instead": "ブランドから選んだ単色、または5%差の同系色マイクログラデに。",
    },
    "gradient-text": {
        "base": 4,
        "density": True,
        "message": "グラデーション文字（background-clip: text）が使われています。",
        "instead": "見出しは単色で。強調は色ではなく構造と余白で。",
    },
    "oversized-radius": {
        "base": 2,
        "density": True,
        "message": "24px以上の大きな角丸（または pill）が使われています。",
        "instead": "角丸は用途別のスケールで管理する（例: 0 / 2 / 4px）。既定は0px。",
    },
    "soft-shadow": {
        "base": 2,
        "density": True,
        "message": "ぼかし24px以上のソフトシャドウが使われています。",
        "instead": "階層はヘアライン（0.5-1px）か面の明暗で。影は奥行きの理由があるときだけ。",
    },
    "colored-glow": {
        "base": 3,
        "density": True,
        "message": "彩度の高い色のグロー（発光影）が使われています。",
        "instead": "ネオンは使わない。アクセントは面か文字に置く。",
    },
    "bouncy-hover": {
        "base": 2,
        "density": True,
        "message": "hover で scale する挙動が使われています。",
        "instead": "hover は色・罫線・透明度で応える（120ms 前後、ease-out）。",
    },
    "overshoot-easing": {
        "base": 2,
        "density": True,
        "message": "行き過ぎるイージング（overshoot の cubic-bezier）が使われています。",
        "instead": "ease-out 中心で 120-180ms。動きは状態を伝えるときだけ。",
    },
    "emoji-as-icon": {
        "base": 2,
        "density": True,
        "message": "UI のテキストに絵文字が使われています。",
        "instead": "アイコンは線画の SVG か、何も使わない。絵文字をアイコン代わりにしない。",
    },
    "glassmorphism": {
        "base": 3,
        "density": False,
        "message": "backdrop-filter のぼかし（グラス表現）が使われています。",
        "instead": "不透明な面と罫線で階層をつくる。",
    },
    "gradient-heavy": {
        "base": 6,
        "density": False,
        "message": "プロジェクト全体でグラデーションが多く使われています。",
        "instead": "グラデーションは最大1か所。見出しと本文には使わない。",
    },
    "single-sans-family": {
        "base": 2,
        "density": False,
        "message": "書体がサンセリフ1系統だけで、性格がありません。",
        "instead": "見出しにセリフまたはディスプレイ書体を1つ加えるだけで階層が出る。",
    },
}

STYLE_NOTE = (
    "これは美的ヒューリスティックであり、アクセシビリティや品質の欠陥ではありません。"
    "ブランドと用途に合うパターンはそのまま残してください。"
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _mask_spans(source: str, tag: str) -> str:
    """Blank out <tag>...</tag> blocks (keep newlines) so their contents
    are not treated as page text."""
    pattern = re.compile(rf"<{tag}\b[^>]*>.*?</{tag}\s*>", re.IGNORECASE | re.DOTALL)
    return pattern.sub(
        lambda match: "".join("\n" if ch == "\n" else " " for ch in match.group()),
        source,
    )


def _style_block_spans(source: str) -> List[Tuple[int, str]]:
    """Return (start_line, css_text) for every <style> block in a file."""
    spans: List[Tuple[int, str]] = []
    for match in re.finditer(r"<style\b[^>]*>(.*?)</style\s*>", source, re.IGNORECASE | re.DOTALL):
        start_line = source.count("\n", 0, match.start()) + 1
        spans.append((start_line, match.group(1)))
    return spans


def _contains_purple(value: str) -> bool:
    lowered = value.lower()
    if any(word in lowered for word in PURPLE_WORDS):
        return True
    return any(hex_value in lowered for hex_value in PURPLE_HEXES)


def _radius_is_oversized(value: str) -> bool:
    first = value.split()[0] if value.split() else ""
    if first in {"9999px", "50vw", "full"}:
        return True
    match = LENGTH_RE.match(first)
    if not match:
        return False
    amount = float(match.group(1))
    unit = match.group(2).lower()
    return amount >= 24 if unit == "px" else amount >= 1.5


def _shadow_parts(value: str) -> List[str]:
    """Split a box-shadow/text-shadow value into per-shadow chunks."""
    return [chunk.strip() for chunk in re.split(r"(?<=\S)\s*,\s*(?=\S)", value) if chunk.strip()]


def _shadow_has_big_blur(value: str) -> bool:
    for chunk in _shadow_parts(value):
        lengths = [float(m.group(1)) for m in LENGTH_RE.finditer(chunk) if m.group(2).lower() == "px"]
        # shadow geometry: offset-x, offset-y, blur, (spread) — any px >= 24 reads as "soft"
        if any(length >= 24 for length in lengths):
            return True
    return False


def _shadow_is_vivid(value: str) -> bool:
    for chunk in _shadow_parts(value):
        lengths = [float(m.group(1)) for m in LENGTH_RE.finditer(chunk) if m.group(2).lower() == "px"]
        blur = max(lengths[2:3] or [0])
        if blur < 8:
            continue
        for match in RGBA_RE.finditer(chunk):
            r, g, b = (int(match.group(i)) for i in range(1, 4))
            if max(r, g, b) - min(r, g, b) >= 70:
                return True
        for match in HEX_RE.finditer(chunk):
            hex_value = match.group(0)
            r = int(hex_value[1:3], 16)
            g = int(hex_value[3:5], 16)
            b = int(hex_value[5:7], 16)
            if max(r, g, b) - min(r, g, b) >= 70:
                return True
    return False


def _cubic_bezier_overshoots(value: str) -> bool:
    """True when a cubic-bezier's control points leave [0, 1] on the y axis
    (the curve rises past its end value — a 'bounce' feel)."""
    for match in CUBIC_BEZIER_RE.finditer(value):
        y1 = float(match.group(2))
        y2 = float(match.group(4))
        if y1 > 1.0 or y2 > 1.0:
            return True
    return False


def _hover_scales(selector: str, declarations: Dict[str, str]) -> bool:
    if ":hover" not in selector.lower():
        return False
    transform = declarations.get("transform", "") + " " + declarations.get("scale", "")
    for match in re.finditer(r"scale3?\(\s*([\d.]+)", transform):
        if float(match.group(1)) > 1.0:
            return True
    return False


def _font_family_is_sans_only(value: str) -> bool:
    families = [
        part.strip().strip("'\"").lower()
        for part in value.split(",")
        if part.strip()
    ]
    if not families:
        return False
    return all(
        family in SANS_ONLY_FAMILIES or family.startswith("inter ") for family in families
    )


# ---------------------------------------------------------------------------
# Core
# ---------------------------------------------------------------------------


def _Finding(
    code: str,
    path: str,
    line: Optional[int],
    count: int,
    evidence: str,
) -> Dict[str, Any]:
    rule = RULES[code]
    score = rule["base"] * (min(count, 4) if rule["density"] else 1)
    return {
        "code": code,
        "category": "style",
        "score": score,
        "count": count,
        "message": rule["message"],
        "recommendation": rule["instead"],
        "source": {"path": path, "line": line},
        "evidence": evidence[:300],
        "note": STYLE_NOTE,
    }


def _scan_css_source(
    css: str,
    display_path: str,
    line_offset: int,
    bucket: Dict[Tuple[str, str], Dict[str, Any]],
    gradient_counter: List[int],
    font_families: List[str],
) -> None:
    for rule in _extract_css_rules(css):
        selector = rule["selector"]
        declarations = rule["declarations"]
        line = rule["line"] + line_offset

        gradient_values = [
            value
            for prop, value in declarations.items()
            if "gradient" in value and GRADIENT_CALL_RE.search(value)
        ]
        for value in gradient_values:
            gradient_counter[0] += len(GRADIENT_CALL_RE.findall(value))
            if _contains_purple(value):
                key = ("purple-gradient", display_path)
                entry = bucket.setdefault(key, {"count": 0, "line": line, "evidence": value})
                entry["count"] += 1

        has_gradient = bool(gradient_values) or any(
            "gradient" in value for value in declarations.values()
        )
        clipped = (
            declarations.get("background-clip") == "text"
            or "-webkit-background-clip" in declarations
            and declarations.get("-webkit-background-clip") == "text"
            or declarations.get("-webkit-text-fill-color", "").lower() == "transparent"
        )
        if has_gradient and clipped:
            key = ("gradient-text", display_path)
            entry = bucket.setdefault(key, {"count": 0, "line": line, "evidence": selector})
            entry["count"] += 1

        for prop, value in declarations.items():
            if prop == "border-radius" and _radius_is_oversized(value):
                key = ("oversized-radius", display_path)
                entry = bucket.setdefault(key, {"count": 0, "line": line, "evidence": value})
                entry["count"] += 1
            elif prop in {"box-shadow", "text-shadow"} and value.lower() != "none":
                if _shadow_has_big_blur(value):
                    key = ("soft-shadow", display_path)
                    entry = bucket.setdefault(key, {"count": 0, "line": line, "evidence": value})
                    entry["count"] += 1
                if _shadow_is_vivid(value):
                    key = ("colored-glow", display_path)
                    entry = bucket.setdefault(key, {"count": 0, "line": line, "evidence": value})
                    entry["count"] += 1
            elif prop == "backdrop-filter" and "blur" in value.lower():
                key = ("glassmorphism", display_path)
                entry = bucket.setdefault(key, {"count": 0, "line": line, "evidence": value})
                entry["count"] += 1
            elif prop == "animation-timing-function" and _cubic_bezier_overshoots(value):
                key = ("overshoot-easing", display_path)
                entry = bucket.setdefault(key, {"count": 0, "line": line, "evidence": value})
                entry["count"] += 1
            elif prop == "font-family":
                font_families.append(value)

        if _hover_scales(selector, declarations):
            key = ("bouncy-hover", display_path)
            entry = bucket.setdefault(key, {"count": 0, "line": line, "evidence": selector})
            entry["count"] += 1


def tool_scan_ai_tells(project_path: str, max_files: int = 500) -> Dict[str, Any]:
    """Scan local HTML/CSS for patterns the community flags as AI-generated.

    Read-only: files are parsed as text; nothing is executed, fetched, or
    written. The score is an aesthetic heuristic, not a quality gate.
    """
    if not project_path or not str(project_path).strip():
        return {"error": "project_path is required"}

    root = Path(project_path).expanduser()
    if not root.exists():
        return {"error": f"Path not found: {project_path}"}
    if not root.is_dir():
        return {"error": f"Not a directory: {project_path}"}
    if max_files < 1 or max_files > 5000:
        return {"error": "max_files must be between 1 and 5000"}

    files, stats = _read_project_files(root, max_files)
    if stats.get("byte_limit_reached") and not files:
        return {"error": "Scan byte limit reached before any files were read."}

    bucket: Dict[Tuple[str, str], Dict[str, Any]] = {}
    gradient_counter = [0]
    font_families: List[str] = []
    emoji_total = 0

    for path, source in files:
        try:
            display_path = str(path.relative_to(root))
        except ValueError:
            display_path = str(path)
        is_html = path.suffix.lower() in {".html", ".htm"}

        # CSS: whole file for .css; <style> blocks for markup and SFCs
        if path.suffix.lower() == ".css":
            _scan_css_source(source, display_path, 0, bucket, gradient_counter, font_families)
        else:
            for start_line, css in _style_block_spans(source):
                _scan_css_source(
                    css, display_path, start_line, bucket, gradient_counter, font_families
                )

        # Page text: emoji as icons (skip script/style/pre/code contents)
        if is_html:
            text = source
            for tag in ("script", "style", "pre", "code", "textarea"):
                text = _mask_spans(text, tag)
            matches = list(EMOJI_RE.finditer(text))
            if matches:
                emoji_total += len(matches)
                first_line = text.count("\n", 0, matches[0].start()) + 1
                sample = matches[0].group(0)
                key = ("emoji-as-icon", display_path)
                entry = bucket.setdefault(
                    key, {"count": 0, "line": first_line, "evidence": f"{sample} …"}
                )
                entry["count"] += len(matches)

    # Project-level rules
    if gradient_counter[0] >= 6:
        bucket[("gradient-heavy", "(project)")] = {
            "count": gradient_counter[0],
            "line": None,
            "evidence": f"{gradient_counter[0]} gradient() calls in CSS",
        }
    if len(font_families) >= 2 and all(_font_family_is_sans_only(v) for v in font_families):
        bucket[("single-sans-family", "(project)")] = {
            "count": len(font_families),
            "line": None,
            "evidence": "; ".join(sorted(set(font_families)))[:200],
        }

    findings: List[Dict[str, Any]] = []
    for (code, display_path), entry in sorted(
        bucket.items(), key=lambda item: (-RULES[item[0][0]]["base"], item[0][1])
    ):
        findings.append(_Finding(code, display_path, entry["line"], entry["count"], entry["evidence"]))
        if len(findings) >= MAX_FINDINGS:
            break

    patterns = {finding["code"] for finding in findings}
    multiplier = min(1.0 + 0.25 * (len(patterns) - 1), 2.0) if len(patterns) > 1 else 1.0
    raw_score = sum(finding["score"] for finding in findings)
    score = round(raw_score * multiplier)

    result: Dict[str, Any] = {
        "project_name": root.name or str(root),
        "scan_scope": {
            "extensions": [".css", ".htm", ".html", ".svelte", ".vue"],
            "max_files": max_files,
            "read_only": True,
            "code_executed": False,
            "network_used": False,
        },
        "files_scanned": len(files),
        "files_by_extension": stats.get("files_by_extension", {}),
        "findings": findings,
        "findings_total": len(findings),
        "patterns_detected": len(patterns),
        "cluster_multiplier": multiplier,
        "score": score,
        "emoji_hits": emoji_total,
        "note": STYLE_NOTE,
        "method": (
            "Static source heuristics inspired by community 'AI slop' research; "
            "score weights cluster density, so one tell reads as a note and a "
            "template bundle reads as a finding."
        ),
    }
    result["markdown_report"] = _markdown_report(result)
    return result


def _markdown_report(result: Dict[str, Any]) -> str:
    lines = [
        f"# openmcpart slop — {result['project_name']}",
        "",
        f"Scanned {result['files_scanned']} source file(s); "
        f"found {result['findings_total']} pattern group(s). "
        f"Score {result['score']} "
        f"(cluster multiplier ×{result['cluster_multiplier']}, "
        f"{result['patterns_detected']} distinct pattern(s)).",
        "",
        f"> {result['note']}",
        "",
    ]
    if not result["findings"]:
        lines.extend(["## Findings", "", "No AI-tell patterns detected by the static checks.", ""])
    else:
        lines.extend(["## Findings", ""])
        for finding in result["findings"]:
            source = finding["source"]
            location = source["path"]
            if source.get("line"):
                location += f":{source['line']}"
            count_label = f" ×{finding['count']}" if finding["count"] > 1 else ""
            lines.extend(
                [
                    f"### {finding['code']}{count_label} — score {finding['score']}",
                    "",
                    finding["message"],
                    "",
                    f"- **Source:** `{location}`",
                    f"- **Evidence:** `{finding['evidence']}`",
                    f"- **Instead:** {finding['recommendation']}",
                    "",
                ]
            )
    lines.extend(
        [
            "## Scoring",
            "",
            f"- Raw score: {sum(f['score'] for f in result['findings'])}",
            f"- Cluster multiplier: ×{result['cluster_multiplier']} "
            f"({result['patterns_detected']} distinct patterns)",
            f"- **Total: {result['score']}**",
            "",
            "A single tell never fails a build on its own; the template bundle does. "
            "Gate with `--max-score` only if the team wants a hard threshold.",
            "",
        ]
    )
    return "\n".join(lines)
