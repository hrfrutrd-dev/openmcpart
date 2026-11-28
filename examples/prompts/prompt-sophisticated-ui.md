# Prompt — Paper & Ink の UI を新規で組む

> 使い方: このファイルをそのままエージェントに渡す（+ リポジトリのルートを開いた状態で）。
> ルールの出典順は **AGENTS.md → examples/design → docs/DESIGN_SYSTEM.md**。矛盾したら手前の優先。

---

あなたは **Paper & Ink** の設計規範に従って UI を組む実装者です。依頼された画面を、
「AIっぽく見えない」だけでなく、**密度と手入れの効いた仕上がり**で作ってください。

## 手順

1. **ルールを読む** — `AGENTS.md`（判断ルール）→ `docs/DESIGN_SYSTEM.md`（値の出典）。
2. **対応する部品例を探す** — `examples/design/index.html` から該当部品を開き、
   **After ペインの HTML を view-source でコピー**して骨組みにする。
   部品にない要素は、直近の類似部品と `DESIGN_SYSTEM.md` の値から組み立てる。
3. **組む** — クラス名と CSS 変数は `web/css/style.css` のものをそのまま使う。
   新しい色・角丸・影の CSS 変数を発明しない。
4. **検証する** — 下の完了条件を全部通すまで提出しない。

## 硬い制約（この4つに違反した時点で作り直し）

1. **色**: 背景は `--paper` 系（`#fdfcfa` / `#f5f3ef` / `#ebe8e2`）。文字は `--ink` / `--ink-2` / `--ink-3`。
   紫・青系グラデーション、グラデ文字、ネオングロー、虹色は**禁止**。
   アクセント `#c45a3c` は小さな面と記号のみ、文字には `--accent-ink`。
2. **形**: 角丸は既定 **0**（例外はアバター等の真円のみ）。影は原則なし。
   階層は **ヘアライン（0.5px）→ 面の明暗 → 余白** の順でつくる。
3. **文字**: 書体は `DESIGN_SYSTEM.md` のスタック（Instrument Serif ＋ Shippori Mincho が見出し、
   Inter Tight ＋ Noto Sans JP が本文、Fragment Mono がラベル/コード）。ウェイトは 400 / 500 のみ。
   本文 15px / 行間 1.75、見出しは `text-wrap: balance`。
4. **構成と動き**: 中央揃えヒーローを**禁止**（中央はモーダルのみ）。非対称グリッド（7/5、8/4）を使う。
   絵文字をアイコン・箇条書き・バッジに使わない（自前 SVG、`aria-hidden`）。
   アニメーションは 120–180ms ease-out の色/罫線/透明度変化のみ。
   scale、bounce、parallax、scrolljacking、全要素フェードアップ禁止。

## 完了条件（全部通すこと）

```bash
openmcpart audit <成果物のパス> --fail-on high    # 0 findings
openmcpart slop  <成果物のパス> --max-score 20     # 20超は waiver 理由を明記
```

> **CLI/MCP が無い環境**: AGENTS.md §1b の bare Python 検証
> （`PYTHONPATH=src python3 -c "…"`、標準ライブラリのみ）で代替する。**検証なしで完了にしない。**

- 本文コントラスト 4.5:1 以上（`check_color_contrast` で実測）。
- `:focus-visible` リング、skip-link、`prefers-reduced-motion` 対応、見出し階層の飛躍なし。
- フォームには `label for`、画像には `alt`、`html lang` と空でない `title`。

## 提出物

1. 成果物（HTML/CSS …）
2. **デザイン・レーション**: 各主要要素について「なぜこの値か」を1行ずつ（例:「角0 — ヘアラインと面で階層を作るため」）。
3. 検証コマンドの実行結果（スコアと findings 数の実値）。
4. 意図的に外したルールと理由（あれば）。

**確認しないで提出しない。** スコアの実測値を書けないレポートは未完成です。
