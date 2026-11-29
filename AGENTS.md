# AGENTS.md — openmcpart で UI を作る Agent へ

このリポジトリは「AI agent に渡したら、その agent が作る UI の見た目が AI らしくなくなる」ための道具箱です。
あなた（agent）がこのファイルを読んだ時点で、以降の UI 作業は以下のルールと手順に従ってください。

> **MCP・pip なしでも成立する（リポジトリを読むだけ）**
> 入口はこのファイル → [examples/design/](examples/design/)（Before/After の実例を読む・見る）→
> [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)（値を引く）。これだけで規範は伝わる。
> MCP サーバーも CLI も「検証を速くする道具」にすぎない。無い環境では
> [§1b インストールなし検証](#1b-インストールなし検証mcp-も-pip-も使わない場合)（bare Python / grep）で代替する。

---

## 0. このリポジトリのゴール

- **目的**: 生成物から「誰も選んでいないデフォルト」（AI slop）を取り除き、**選ばれた、手入れされた** UI を作る。
- **シンプル化ではない**: 詰めるべき密度は詰める。細部まで手入れされた状態が目標。削って薄くするのが脱 AI ではない。
- **好みと欠陥を分ける**: 色・角丸・影の好みは品質基準ではない。ブランドと用途に合うなら、それらは正解のまま残す。

---

## 1. 作業手順（build の前後で必ず）

1. **このファイルを読む**（今読んでいる。以降のセクションを適用する）。
2. **方向を決める**: 既存ブランド／デザインシステムがあればそれに従う。なければ質問するか、[docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) の Paper & Ink を出発点にする。**デフォルトで紫グラデや Tailwind 標準トークンを当てにいかない。**
3. **例を参照する**: [examples/design/](examples/design/) の before/after と完成ページを読み、コードを転用する。ゼロから freestyle しない。
4. **組む**: ルール（セクション3）に従って実装する。
5. **検証する**（以下を実行し、指摘を潰してから完了と報告する）:

   ```bash
   openmcpart audit <対象> --fail-on high    # アクセシビリティ（根拠と行番号つき）
   openmcpart slop  <対象> --max-score 20    # AIっぽさの密度スコア
   ```

   - `audit` の findings は**欠陥候補**。high 以上は必ず直す。
   - `slop` の findings は**美的ヒューリスティック**。ブランド適合を優先し、該当しない指摘は理由付きで waive してよい（無視ではなく判断）。
   - MCP クライアント経由なら同名ツール（`audit_project` / `scan_ai_tells` / `critique_ai_look`）を使う。
   - **CLI/MCP が無い（リポジトリを見せるだけの）環境**では §1b の bare Python / grep 検証で代替する。検証なしで完了としない。
6. **コントラストを測る**: 本文色は AA（4.5:1）、大きい見出しでも 3:1 以上。`check_color_contrast` か実測で確認する。

---

## 1b. インストールなし検証（MCP も pip も使わない場合）

このリポジトリは **clone しただけの bare Python（標準ライブラリのみ）** で検証できる。
ツール実装（`src/openmcpart/tools/`）は標準ライブラリだけで動く。pip install は不要。

```bash
# 対象パス（web/ や成果物のディレクトリ）を差し替えて実行
PYTHONPATH=src python3 - <<'PY'
from openmcpart.tools.slop import tool_scan_ai_tells
from openmcpart.tools.project_audit import tool_audit_project

target = "web"                       # ← 検証したいパス
score = tool_scan_ai_tells(target)["score"]
findings = tool_audit_project(target)["findings"]
print("slop score:", score, "(目標 0〜20)")
for f in findings:
    print(f["severity"], f["code"], f["source"])   # high 以上は0件が目標
PY
```

1行だけ欲しい場合:

```bash
PYTHONPATH=src python3 -c "from openmcpart.tools.slop import tool_scan_ai_tells as s; print(s('web')['score'])"
```

**Python も使わない場合**は grep で主要ルールだけ見る（粗い・誤検出あり。正式版は上記 scanner）:

```bash
# 紫グラデ / グラデ文字
grep -rniE "linear-gradient\([^)]*(8b5cf6|7c3aed|6366f1|3b82f6|a855f7)" --include='*.css' --include='*.html' .
grep -rni "background-clip" --include='*.css' --include='*.html' .
# 過大角丸（≥24px / ≥1.5rem）と pill
grep -rniE "border-radius: *(9999px|[2-9][0-9]px|[1-9][0-9]{2,}px|1\.[5-9]rem|[2-9][0-9]*rem)" --include='*.css' .
# グラス表現
grep -rni "backdrop-filter" --include='*.css' .
# overshoot イージング（y > 1）
grep -rniE "cubic-bezier\([^)]*, *1\.[0-9]+" --include='*.css' .
# 絵文字のアイコン利用（GNU grep。macOS は上記 Python 検証を使う）
grep -rnP "[\x{1F300}-\x{1FAFF}\x{2728}\x{2705}\x{274C}\x{2B50}\x{26A1}]" --include='*.html' --include='*.vue' .
```

**読み方**: 単発ヒットはノート、複数の tell が同居して初めて直す（§4 の密度ルール）。
コントラストは [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) §1 の実測ペア表をそのまま流用してよい。
`examples/design/` の Before ペインと `_example.css`（`.gx-*`）は**意図的にヒットする教材**なので、
スキャン対象から外すか、対象を `web/` と成果物に絞る。

---

## 2. プロンプトから始める場合

[examples/prompts/](examples/prompts/) に貼り付け用プロンプトがある:

| プロンプト | 用途 |
| --- | --- |
| `prompt-sophisticated-ui.md` | 新規 UI を「脱AI」の手順つきで組む |
| `prompt-design-renewal.md` | 既存デザインを全体刷新する（Before/After 数値の報告つき） |
| `prompt-redesign-from-ai.md` | AIっぽい UI を Before → After に変換する |
| `prompt-design-review.md` | 計測→指摘→修正案まで書かせて再計測させる |

MCP サーバー経由の場合はサーバーの prompts（`design_critique_prompt` ほか3件）も使える。

---

## 3. ルール（例外は「理由を書けば」許可）

出典: コミュニティ調査で「AIっぽい」と繰り返し指摘されたパターンの集計
（[unslop](https://github.com/SalvatoreCampagnese/unslop-skill) 系の研究と本リポジトリの `critique_ai_look` / `scan_ai_tells` に実装済み）。

### 色

| やらない | する |
| --- | --- |
| 紫・藍（#8b5cf6, #6366f1 系）を主色に | ブランドから選んだ色。紙・インク・土・苔など素材に由来する色 |
| 紫→青グラデを装飾に当てずらす | 単色、または 5% 差の同系色マイクログラデを最大1か所 |
| 見出しにグラデ文字（background-clip: text） | 見出しは単色。強調は色ではなく構造と余白で |

### 形

| やらない | する |
| --- | --- |
| 24px 以上の角丸を全要素に | 角丸はスケールで管理（0 / 2 / 4px）。既定は 0px |
| pill（9999px）をボタン全般に | 角丸はバッジ等、丸める理由がある部品だけ |
| 影で浮かせる（ぼかし 24px 以上、色付きグロー） | 階層はヘアライン（0.5-1px）か面の明暗。影は奥行きの理由があるときだけ |
| backdrop-filter のグラス表現 | 不透明な面と罫線 |

### 書体

| やらない | する |
| --- | --- |
| Inter / Geist 等のサンセリフ1系統で全ページ | 見出しにセリフかディスプレイ書体を1つ（例: Instrument Serif + Shippori Mincho）、本文は中立サンセリフ |
| Bold を多用 | ウェイトは 400 / 500 の2つまで |
| 日本語見出しを行間 1.0 以下で詰める | 日本語の見出し行間は 1.15 以上。欧文と日文を別書体で継がせる |

### 動き

| やらない | する |
| --- | --- |
| hover で scale(1.05) / バウンス | hover は色・罫線・透明度で応える（120ms 前後、ease-out） |
| overshoot の cubic-bezier（y > 1） | ease-out 中心、120-180ms |
| スクロールで全要素がフェードアップ | 動きは状態を伝えるときだけ。`prefers-reduced-motion` を必ず実装 |

### 構成

| やらない | する |
| --- | --- |
| 中央寄せヒーロー＋等間隔3カラム＋CTA | 非対称（例: 左5カラムに内容、右7カラムに余白）。セクションごとに形を変える |
| 絵文字をアイコンや箇条書きに（✨特に） | アイコンは線画 SVG か、何も使わない |
| 「Elevate your workflow」「Supercharge」系の語 | 具体的な動詞（組む・編む・削る）と実数（19ツール、0.5px、120ms） |

### アクセシビリティ（ここは好みではない）

- 本文コントラスト 4.5:1 以上、フォーカスリングを全操作要素に（`outline: none` だけは禁止）。
- 絵文字・スケールアニメの禁止と同様、**装飾ではなく検証項目**として `audit` で確認する。

---

## 4. 密度のルール（unslop の原則）

- **単発はノート、束が指摘**: 紫グラデが1つあっても、角丸・影・絵文字が揃って初めて「テンプレート」。`scan_ai_tells` はクラスタ倍率でこれを採点する。
- **薄くするのではなく選ばせる**: 余白・密度・角丸はすべて「なぜこれか」を説明できれば OK。説明できないデフォルトだけが slop。
- **復元もする**: AIっぽさを消しただけで削り切った文章・UIは物足りない。具体的な数値、実データ、不揃いなリズム、本来の情報密度を戻す。

---

## 5. このリポジトリの地図

| 場所 | 内容 |
| --- | --- |
| `AGENTS.md`（本ファイル） | 手順とルール。最初に読む |
| `docs/DESIGN_SYSTEM.md` | トークン値・書体・余白・部品仕様の完全な設計書 |
| `examples/design/` | before/after のコード例（components/）と完成ページ（pages/） |
| `examples/prompts/` | 貼り付け用プロンプト4種 |
| `src/openmcpart/tools/` | MCP ツール実装（19 tools） |
| `web/` | この設計の完成例サイト。`audit` と `slop` ともに0点 |
| `openmcpart audit <path>` | アクセシビリティ静的監査（読み取り専用、根拠つき） |
| `openmcpart slop <path>` | AI-tell 密度スコア（美的ヒューリスティック） |
| `openmcpart tokens <path>` | 既存 CSS からトークン候補を抽出 |

**スコアの適用範囲**: `slop` のゲートは「作る成果物」と `web/`（0点）に対して使う。
`examples/design/` の Before ペインと `_example.css`（`.gx-*`）は**意図的にスロップを含む教材**なので、
リポジトリルート全体の `openmcpart slop .` は高くなるのが正常。ここを0にしようと思わない。

---

## 6. 完了条件

（MCP/CLI が無い環境では各項目を §1b の bare Python / grep 検証で代替する。**検証なしで完了にしない。**）

- [ ] `openmcpart audit <対象> --fail-on high` が0件
- [ ] `openmcpart slop <対象> --max-score 20` を超えない（超えた指摘は waive 理由を報告に書いた）
- [ ] 本文コントラスト 4.5:1 以上を実測済み
- [ ] フォーカスリング・`prefers-reduced-motion`・skip-link がある
- [ ] 見出しだけでページの構造が読める（h1→h2→h3 の順、飛びなし）
- [ ] 「なぜこのデザインか」を1〜2文で説明できる（デフォルトの寄せ集めでないと説明できる）
