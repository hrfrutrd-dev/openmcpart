# Design System — Paper & Ink（完全仕様）

Agent が UI を組むときの**値の出典**。ルールの理由つき版は [AGENTS.md](../AGENTS.md)、
実例は [examples/design/](../examples/design/)。この仕様の完成形が [web/](../web/) のサイト。
部品の参照実装は `web/css/style.css` の **§5b Reference components**（card / table / badge /
report / stat / prose）にあり、examples の After 側はすべてそのクラスを消費する。

> Paper & Ink は**選択可能なプロファイル**。ブランドがこの配色でない場合は、
> 構造・タイポグラフィ・モーション・検証の規則はそのまま、色だけ差し替える。

---

## 1. カラー

### 基本（コントラスト実測値は紙色 #fdfcfa 基準）

| Token | Value | 用途 | コントラスト |
| --- | --- | --- | --- |
| `--paper` | `#fdfcfa` | ページ背景 | — |
| `--paper-2` | `#f5f3ef` | 置き換える面（パネル・帯） | — |
| `--paper-3` | `#ebe8e2` | もう一段深い面 | — |
| `--ink` | `#121212` | 本文・主ボタン背景 | 18.3:1 |
| `--ink-2` | `#57544e` | 補助本文 | 7.4:1 |
| `--ink-3` | `#716d64` | ラベル・mono註記 | 5.0:1（`--paper-2` 上 4.7:1） |
| `--hairline` | `#e3ded6` | 罫線 | — |
| `--hairline-2` | `#cdc7bd` | 強い罫線・入力枠 | — |
| `--accent` | `#c45a3c` | スウォッチ・マーク（小さな文字に使わない） | 4.2:1 |
| `--accent-ink` | `#a34a32` | アクセントを**文字に**使う場合 | 5.7:1 |

### ルール

- 文字に色をつけるときは `--ink-2` / `--ink-3` / `--accent-ink` のみ。`--accent` は面と記号専用。
- 同一ルールで `color` と `background` を併記する場合、4.5:1 以上を満たす組み合わせだけにする
  （`openmcpart audit` はこの組み合わせを静的に検査する）。
- 紫・青系グラデーションは既定で使わない。使うなら理由を書き、1ページ1か所まで。

### プロファイル（`generate_sophisticated_ui` と同値）

| プロファイル | 主な値 | 性格 |
| --- | --- | --- |
| `paper_ink` | paper `#fdfcfa` / ink `#121212` / accent `#c45a3c` | 紙とインク。60/30/10 |
| `clay_moss` | paper `#faf8f5` / clay `#c4a484` / moss `#5a6b5d` / ink `#1a1a18` | 土と苔。工芸・和・建築 |
| `editorial` | paper `#ffffff` / ink `#0a0a0a` / accent `#ff3b30` | モノクロ＋vivid1色 |
| `atelier` | canvas `#f0ede8` / charcoal `#2b2b2b` / rust `#a0522d` | 制作現場。正確な hairline |

---

## 2. タイポグラフィ

### 書体スタック

```css
--font-display: 'Instrument Serif', 'Shippori Mincho', 'Hiragino Mincho ProN', 'Yu Mincho', serif;
--font-body:    'Inter Tight', 'Noto Sans JP', 'Hiragino Kaku Gothic ProN', 'Yu Gothic', system-ui, sans-serif;
--font-mono:    'Fragment Mono', 'IBM Plex Mono', ui-monospace, monospace;
```

- 欧文見出しは Instrument Serif、**日本語見出しが同じ行に来たら Shippori Mincho に継がせる**
  （スタックの順で自動的に継ぐ。Georgia 等の OS 既定に落とさない）。
- 読み込みはページ head で `preconnect` ＋1本の stylesheet リクエスト（`display=swap`）。
  CSS の `@import` でフォントを読み込まない。
- ウェイトは **400 と 500 の2つだけ**。Bold・Synthetic Bold を使わない。

### スケール

| Token | 値 | 行間 | 字間 |
| --- | --- | --- | --- |
| h1 / display | `clamp(44px, 7.5vw, 84px)` | 1.16（日本語安全） | -0.01em |
| h2 | `clamp(36px, 5vw, 56px)` | 1.2 | -0.01em |
| h3 | 22px | 1.3 | 0 |
| lede | 17px | 1.7 | 0 |
| body | 15px | 1.75 | 0 |
| small | 13px | 1.6–1.7 | 0 |
| mono / label | 11–12px、uppercase、tracking 0.06em | 1.5 | — |

- 見出しは `text-wrap: balance`。日本語の行間を 1.0 以下に詰めない。
- 本文の推奨 measure は **34em 前後**（`.measure`）。

---

## 3. スペーシングとレイアウト

- 基本単位 **8px**（4px の半歩だけ補助に使う）:
  `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96, 128`
- セクション上下: `clamp(72px, 9vw, 128px)`。ヒーローは前後 56–112px。
- コンテナ: max `1280px`、ガター 24px（≥1024px で 48px）。
- グリッド: 12カラム、ギャップ 24px。**均等割りを避け、非対称を既定にする**
  （例: 5/7、7/5、8/4）。モバイル（≤768px）で1カラムに畳む。
- セクション区切り: 影ではなく **0.5px のヘアライン**（`--rule: 0.5px`）。

---

## 4. 角丸・影・エレベーション

```css
--radius: 0;   /* 既定。例外は部品単位で理由付き */
```

| 要素 | 角丸 | 影 |
| --- | --- | --- |
| ボタン・入力・カード・パネル | 0 | なし |
| バッジ・チップ | 0（枠で区別） | なし |
| アバター等、本当に丸いものだけ | 50% | なし |

- 階層の優先順位: **(1) ヘアライン → (2) 面の明暗（paper vs paper-2 vs ink）→ (3) 余白**。
  影は「浮かせた理由」を説明できるときだけ、ぼかし24px未満・無彩色に限定。

---

## 5. コンポーネント仕様

### ボタン

| Variant | 仕様 |
| --- | --- |
| Primary | 背景 `--ink`、文字 `--paper`、高さ 44px、横 padding 24px、13px / 500、hover で背景 `#2c2c2c`（120ms ease-out）。scale しない |
| Secondary | 背景透明、枠 `--hairline-2` の 0.5px、hover で枠 `--ink` ＋背景 `--paper-2` |
| Tertiary | 枠なし・下線（0.5px）、mono 11px uppercase、hover で下線が `--ink` |
| 反転面（ink band）上 | Primary は背景 `--paper`／文字 `--ink`。hover は `--paper-3` |

- 全 variant に `:focus-visible` の 2px アウトライン（offset 2px）。`outline: none` は禁止。

### 入力

- 高さ 44px、背景 `--paper`、枠 `--hairline-2` の 0.5px、角0。
- hover で枠 `--ink-3`、focus で枠 `--ink`。
- select は `appearance: none` ＋ 自前のシャボン（data-URI SVG）、右 padding 34px。
- placeholder は `--ink-3`（4.5:1 を満たす）。

### パネル（コード・レポート）

- 枠 `--hairline-2` 0.5px、背景 `--paper`。
- 見出し帯: 背景 `--paper-2`、下線 hairline、高さ36px、左にファイル名（mono 11px）、右に copy ボタン。
- 本体: `pre` mono 12px / 行間 1.7、overflow-x auto。角丸・影なし。

### カード

- 背景 `--paper`、枠 hairline 0.5px、padding 32px。hover は枠を `--ink` に（位置は動かさない）。

### ヘッダー

- 高さ 64px、sticky、背景 `--paper`、下線 0.5px。スクロール後は下線を `--hairline-2` に（状態を線で伝える）。
- ナビは mono 11px uppercase。現在地は下線（`aria-current="page"`）。

### テーブル／索引行

- 行の高さは padding 12–14px、区切り hairline。
- hover は背景だけ `--paper-2`。**余白や幅を変えない（レイアウトシフト禁止）**。

---

## 6. モーション

| 項目 | 値 |
| --- | --- |
| 即時反応 | 120ms ease-out |
| 状態遷移 | 180ms ease-out |
| 使う場面 | 色・罫線・透明度の変化、スクロール時のヘアライン強調 |
| 禁止 | scale、bounce、parallax、scrolljacking、全要素フェードアップ |
| 必須 | `@media (prefers-reduced-motion: reduce)` で全遷移を抑制 |

---

## 7. アクセシビリティ（検証項目）

- 本文 4.5:1 以上、大きな文字でも 3:1 以上（`check_color_contrast` で実測）。
- 全操作要素に `:focus-visible` リング。skip-link（`本文へスキップ`）。
- `html lang`、空でない `title`、h1→h2→h3 の順、画像 alt、フォーム label。
- 絵文字をアイコンに使わない（スクリーンリーダーの読み上げと一貫性の両面から）。
- 検証: `openmcpart audit <path> --fail-on high` が0件であること。

---

## 8. コピー

- 具体的な動詞: 組む／編む／削る／測る。抽象語（elevate、supercharge、seamless）を避ける。
- 実数を書く: 「19ツール」「0.5px」「120ms」「4.65:1」。形容詞より数値。
- 絵文字を見出しや箇条書きに使わない。
- 自己言及の排除: 「AIっぽくないこと」を自慢せず、**出力と検証結果で示す**。

---

## 9. 検証コマンド（完了条件）

```bash
openmcpart audit <path> --fail-on high   # 欠陥候補（必須0件）
openmcpart slop  <path> --max-score 20   # AI-tell 密度（超えたら waive 理由を書く）
```

このリポジトリ自身の `web/` は audit 0 findings・slop 0点。基準として参照できる。
