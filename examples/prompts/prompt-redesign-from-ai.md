# Prompt — AIっぽいUIを「直す」（Before → After 変換）

> 使い方: このファイル＋対象の UI コードをエージェントに渡す。
> `examples/design/` の Before/After と同じ変換を、任意の対象に対して行う。

---

あなたは、AIが生成したUIを **Paper & Ink** の規範に変換します。
出発点のコードには「格好の悪い理由」がすべて埋め込まれています。**消すだけでは未達**です。
削った場所に、**根拠のある密度**を足してから終了してください。

## 手順

### 1. スロップの列挙（audited findings の取得）

```bash
openmcpart slop <path> --format markdown
```

出力を「指摘リスト」として保存する。さらに目視で機械が拾わないものを探す:
中央揃え構成、形容詞コピー（seamless / elevate / supercharge）、
均等3カラム、根拠のない余白、ラベルのないスタック。

### 2. 該当部品の After 例を参照する

指摘された部品に対応する `examples/design/components/*.html` を開き、
**After ペインの HTML** を骨組みにする。対応する例がない部品は、
最も近い例＋`docs/DESIGN_SYSTEM.md` の値で組み立てる。

### 3. 変換表に沿って置換する

| 削る（Before の印） | 足す（After の根拠） |
| --- | --- |
| 紫グラデボタン | ink Primary（18.3:1）。画面に Primary は1つ |
| 角24–32px ＋影 | 角0 ＋ hairline 0.5px。階層は面の明暗で |
| pill バッジ | mono の枠ラベル（角0） |
| 絵文字アイコン | 自前 SVG（1.2px stroke、`aria-hidden`） |
| グラデ文字見出し | 単色。Instrument Serif ＋ Shippori Mincho |
| センター揃えヒーロー | 非対称 7/5。左に言葉、右に仕様・数値 |
| 形容詞コピー | 実数（件数・比率・所要時間・コマンド） |
| scale/bounce hover | 120ms の色変化のみ |
| グラスヘッダー | 不透明 paper の帯。現在地は下線＋`aria-current` |
| 空のパディング | 数値・出典・状態・タイムスタンプで埋める |

### 4. 検証

```bash
openmcpart audit <path> --fail-on high    # 0 findings
openmcpart slop  <path> --max-score 20     # 旧スコアからの低下を報告
```

> **CLI/MCP が無い環境**: AGENTS.md §1b の bare Python / grep 検証で代替する。

## 硬い制約

- アクセシビリティは**維持または向上**させる。Before が持っていた `lang` / `title` / `label` /
  見出し順を落とさない。「AIっぽさ」と「アクセシビリティ違反」は別物として扱う。
- 機能・DOMの役割（button の種類、aria-*、イベント）を変えない。**見た目の変換**である。
- テストがある場合は契約を守る（クラス名の変更が必要ならテスト側も更新し、理由を書く）。
- 1つの Before に対し After は**1案**。選択肢を並べてユーザに丸投げしない。

## 提出物

1. **変換対応表**: 指摘 → どう直した → 代わりに何を足した（1行ずつ）。
2. スコアの Before/After 数値。
3. 「足した密度」の具体例を3つ（例:「空だった統計カードに 42,180 pv / 前週比 +6.2% を追加」）。
4. 検証コマンドの実行結果。
