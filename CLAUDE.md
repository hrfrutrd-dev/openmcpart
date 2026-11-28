# CLAUDE.md

このリポジトリの UI / デザイン作業は **[AGENTS.md](./AGENTS.md)** に従う。**最初にそれを読むこと。**

MCP サーバーも pip も要らない。このリポジトリを**読むだけで**規範が伝わる:

1. `AGENTS.md` — 判断ルールと手順（本体）
2. `examples/design/` — Before（AI の既定）/ After（Paper & Ink）の実例。After 側を転用する
3. `docs/DESIGN_SYSTEM.md` — 色・型・間・動きの値の出典

## 本当に外せない5点（読み飛ばしても守る）

1. 紫グラデ・グラデ文字・絵文字アイコン・過大角丸（≥24px）・pill・グラス表現を**足さない**
2. 中央揃えヒーロー禁止（中央はモーダルだけ）。非対称グリッドで組む
3. 見出しは単色（Instrument Serif + Shippori Mincho）、ウェイト 400/500、本文 15px / 行間 1.75
4. hover は 120ms の色変化のみ。scale・bounce・parallax なし、`prefers-reduced-motion` 必須
5. 形容詞ではなく**実数**を書く（19ツール / 0.5px / 120ms）。削らず、密度を足す

## 検証（インストール不要）

```bash
PYTHONPATH=src python3 -c "from openmcpart.tools.slop import tool_scan_ai_tells as s; print(s('web')['score'])"
PYTHONPATH=src python3 -c "from openmcpart.tools.project_audit import tool_audit_project as a; print(len(a('.')['findings']), 'findings')"
```

CLI がある環境なら `openmcpart audit <path> --fail-on high` / `openmcpart slop <path> --max-score 20`。
詳細と grep 版チェックは AGENTS.md §1b。
