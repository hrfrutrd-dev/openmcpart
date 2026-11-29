# Prompt examples — AI エージェントに渡すプロンプト

このリポジトリのルール（`AGENTS.md`）と実例（`examples/design/`）を、
**そのまま渡して成果物を作るための完成プロンプト集**です。

| ファイル | 用途 | 入力 |
| --- | --- | --- |
| [prompt-sophisticated-ui.md](prompt-sophisticated-ui.md) | Paper & Ink の UI を**新規**で組む | 画面の依頼文 |
| [prompt-design-renewal.md](prompt-design-renewal.md) | 既存デザインを**刷新**する（全体改修） | 対象リポジトリ |
| [prompt-redesign-from-ai.md](prompt-redesign-from-ai.md) | AIっぽいUIを Before → After に**変換**する | スロップを含むコード |
| [prompt-design-review.md](prompt-design-review.md) | **レビュー**して指摘＋修正案まで書かせる | 対象コード |

## 共通の構造（4本すべてが守っている）

1. **出典の順序** — `AGENTS.md`（判断）→ `examples/design`（実例）→ `docs/DESIGN_SYSTEM.md`（値）。
   矛盾したら手前を優先。エージェントが勝手に新しい値を作らせない。
2. **硬い制約** — 紫グラデ / 角丸 / 絵文字 / 中央揃えなどの禁止事項を明文化。
   「AIっぽさ」を感覚ではなく**列挙**で封じる。
3. **完了条件** — `openmcpart audit --fail-on high` と `openmcpart slop --max-score 20` の実測。
   数値を書けない提出物は未完成と宣言する。
4. **提出物フォーマット** — レーション（理由）と Before/After 数値を必須にする。
   理由を書かせることで、次のタスクにも知識が残る。

## 使い方

```bash
# リポジトリのルートで、対象プロンプトを渡す
$AGENT examples/prompts/prompt-sophisticated-ui.md "オンボーディング画面を作る"
```

- 対象リポジトリにこのリポジトリが**同梱**されていれば、相対パスの参照がそのまま通る。
- 同梱しない場合は、`AGENTS.md` ＋ `examples/design/` ＋ `docs/DESIGN_SYSTEM.md` の3点を
  一緒に渡すこと（プロンプトはこの3点を前提に書かれている）。
- **コマンドが無い環境でも回る**: `openmcpart` CLI / MCP が使えない場合、各プロンプトの完了条件は
  AGENTS.md §1b の bare Python 検証（`PYTHONPATH=src python3 …`、標準ライブラリのみ）に
  置き換えてよい。**検証なしで完了にしない**点は同じ。
