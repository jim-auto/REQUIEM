# REQUIEM — 白の余白 / Three.js WebGPU Prototype

雪の大聖堂を歩き、三つの残響を集め、最後に「保存・継承・鎮送」を選ぶ短い縦切り試作です。

## 2つの版

| 版 | 入口 | 描画 |
|---|---|---|
| **3D版** | `index.html` | Three.js WebGPU / WebGL 2 |
| **2Dドット絵版** | `index-2d.html` | Canvas 2D（320×180、Three.js不要） |

2D版は同じストーリー・操作・音響を、見下ろし型ドット絵で遊べます。柱・壁の当たり判定、Yソート、ミニマップ（M）、聴祷の視覚ガイド、結末ごとの雨/雪演出を含みます。

![REQUIEM 2Dドット絵版 — 雪の大聖堂](./docs/2d-screenshot.png)

*2D版のゲーム画面。中央通路、残響、ミニマップ、忘れ雪が確認できます。*

- 外部3Dモデル・画像・音源なし
- Three.js `WebGPURenderer`（3D版）
- WebGPUが使えない環境ではWebGL 2へフォールバック（3D版）
- 鐘・ドローン・簡易合唱はWeb Audio APIで実時間生成
- ビルド工程なし
- GitHub Pagesへそのまま配置可能

## 操作

- `W A S D`：移動
- マウス：視点
- `Q`長押し：聴祷。雪の流れと反響で残響の方角を聴く
- `E`：残響・祭壇に触れる。残響では《綴り合わせ》を行う
- `Shift`：少し速く歩く
- `Esc`：マウスカーソルを戻す

ヘッドフォン推奨です。

## ローカルで遊ぶ

ES Modulesを使うため、`index.html`を直接ダブルクリックせず、簡易HTTPサーバーから開いてください。

```bash
cd requiem-threejs-prototype
python3 -m http.server 8080
```

ブラウザで次を開きます。

```text
http://localhost:8080          # 3D版
http://localhost:8080/index-2d.html  # 2Dドット絵版
```

Node.jsがある場合は、任意の静的サーバーでも動きます。

2D版スクリーンショットを更新する場合:

```bash
python -m http.server 8080
node scripts/capture-2d-screenshot.mjs
```

## GitHub Pagesへ公開する

1. GitHubで新しい公開リポジトリを作る
2. このフォルダーの中身をリポジトリ直下へアップロードする
3. リポジトリの `Settings` → `Pages` を開く
4. `Build and deployment` の Sourceを `Deploy from a branch` にする
5. Branchを `main`、Folderを `/(root)` にする
6. 保存後、表示された `https://ユーザー名.github.io/リポジトリ名/` を開く

相対パスだけを使っているため、プロジェクトページのサブディレクトリでも動作します。

## 内容

- `index.html` / `index-2d.html`：UIと画面構造（3D版 / 2D版）
- `styles.css`：タイトル、HUD、字幕、選択画面
- `main.js`：3D大聖堂、雪、移動、記憶イベント、音、三つの結末
- `main-2d.js`：2Dドット絵大聖堂、同上のゲームプレイ
- `docs/2d-screenshot.png`：README用の2D版スクリーンショット
- `scripts/capture-2d-screenshot.mjs`：上記画像の再生成スクリプト
- `vendor/`：Three.js 0.184.0の配布ファイルとライセンス
- `REQUIEM_GDD_JA.md`：世界観、ゲームシステム、イベント20件、ラスト5案、制作スコープ
- `.nojekyll`：GitHub Pagesで静的ファイルをそのまま扱うための空ファイル

## 試作で検証していること

1. 雪・ゴシック建築・鐘・合唱だけで「美しく悲しい」感情を作れるか
2. 記憶の収集がログ回収ではなく、空間を歩く理由になるか
3. 選択が説明文だけでなく、雪、霧、光、音の変化として返ってくるか
4. 《聴祷》で答えを光らせず、雪の流れと反響だけで探索方向を伝えられるか
5. 《綴り合わせ》で、名・縁・行いのどれを最後の記憶にするか選ばせられるか

## 次の実装候補

- 章ごとの合唱ステムと最終曲生成
- glTF製のモジュール式大聖堂
- キーボード設定、字幕サイズ、視覚波形、低負荷モード
- `localStorage`による選択保存

## 注意

これはコンセプト検証用の短い一人称試作です。商用版の本編構想では、建築を見せるため三人称探索を推奨しています。モバイル操作は未実装です。

Three.jsはMIT Licenseです。ライセンス全文は `vendor/THREE_LICENSE.txt` にあります。
