# Design examples — Before / After 参照実装

AI の既定（Before）と Paper & Ink（After）を1ページに並べ、**判断の理由**まで書いた部品カタログ。
開いて動く HTML がそのままコード例で、view-source でコピーできる。

- **index.html** — カタログ（全ページへの入口）
- **components/** — 部品10種（button / card / navigation / hero / form / table / badge / empty-state / pricing / modal）
- **pages/** — フルページ3種（landing / dashboard / editorial）
- **_example.css** — 共有レイアウト ＋ **`.gx-*` = 意図的な「Before」スタイル集**

## 前提（重要）

- **Before ペインの `.gx-*` は「使ってはいけない側」**。紫グラデ・pill・絵文字・グラスを意図的に再現している。
  このファイル単体で `openmcpart slop` をかけると意図的に減点されるのが正。
- **After ペインは `web/css/style.css` だけ**で描画されている。追加スタイルは入れない。
- 全ページはアクセシビリティ要件を満たしたまま「格好の悪さ」を再現する
  （AIっぽさ ≠ アクセシビリティ違反。Before 側にも lang / title / label / 見出し順は完備）。
- CI の `openmcpart audit .` はリポジトリ全体を見るため、Before 側も監査0件に保つ。
  理由: 見た目の悪い例を「壊れた例」にはしない。

## 部品の読み方（各ページ共通）

1. **Before ペイン** — 何が駄目か（スロップの指名と、理由）
2. **After ペイン** — こうしたか（値・根拠・検証方法）
3. **rules 表** — 仕様 / 優先順位 / 例外 / 検証コマンド

## 使い方（エージェントへ）

```text
1. examples/design/index.html から対象の部品/ページを開く
2. After 側の HTML を view-source でコピー（クラス名・変数名は web/css/style.css に紐づく）
3. 値の意味が分からない → docs/DESIGN_SYSTEM.md
4. 判断ルール（なぜ左揃え、なぜ角0） → AGENTS.md
5. 出力したら検証:
   openmcpart audit <成果物> --fail-on high
   openmcpart slop  <成果物> --max-score 20
```

## 検証

```bash
openmcpart audit . --fail-on high    # 0 findings が基準（Before 側もアクセシビリティは崩さない）
openmcpart slop web/ --max-score 0    # サイト本体は0点
```

`openmcpart slop .`（リポジトリ全体）は**高くなるのが正常** — Before ペインと `.gx-*` が意図的な教材。
スコアのゲートは成果物と `web/` に対して使う。

CLI が無い（リポジトリを見せるだけの）環境では AGENTS.md §1b の bare Python 検証
（`PYTHONPATH=src python3 -c "…"`、標準ライブラリのみ）で同じことを確認できる。
