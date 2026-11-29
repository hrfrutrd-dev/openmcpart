"""
openmcpart - design tools and local audit MCP server
MCP対応クライアント向けのデザイン支援・ローカル監査ツール

`mcp` / `main` は必要になったときだけ server を読み込む（lazy）。
これにより、**依存パッケージなしの bare Python でも**ツール実装
（`openmcpart.tools.*` — すべて標準ライブラリのみ）に直接アクセスでき、
リポジトリを clone しただけで監査と AI-tell スキャンを実行できる。
"""

from __future__ import annotations

from typing import Any

__version__ = "0.3.0"
__description__ = "Design tools and read-only local project audit over MCP"

__all__ = ["mcp", "main"]


def __getattr__(name: str) -> Any:
    """PEP 562 lazy export: `from openmcpart import mcp, main` keeps working."""
    if name in ("mcp", "main"):
        from .server import main, mcp

        return {"mcp": mcp, "main": main}[name]
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


def __dir__() -> list[str]:
    return sorted(__all__)
