# すみません、降ります！

満員電車の奥から、乗り込んでくる人の波に逆らってホームに降りる、全5駅の3Dアクションゲーム。黄色い帽子の人がプレイヤー。押す方向と、体力を回復するために力を抜くタイミングが攻略の鍵になる。

公開URL：https://game.chozo.net/orimasu/

## Macで起動する

**`dist/` が編集対象のソース兼配信ディレクトリ。** ビルド生成物ではないので、削除や一括再生成をしない。HTML・CSS・JavaScript（ES Modules）と音声ファイルで完結し、パッケージのインストールやビルドは不要。

リポジトリのルートで、Python 3 の静的サーバーを起動する。

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Mac のブラウザでアドレス欄に `127.0.0.1:8080` と入力し、「新宿からスタート」を押す。停止はターミナルで **Control + C**。`index.html` のダブルクリックではモジュールの読み込みが制限されることがある。このコマンドは Mac 内からの接続だけを受け付ける。

## 操作とルール

|操作|方法|
|---|---|
|キーボード|方向キーまたは WASD で移動。移動中に Space で押し分ける。|
|片手・マウス|画面をドラッグして移動。開始位置から大きく引くと押し進み、戻すと力を抜く。|
|両手|左のスティックで移動しながら、右の「押す」を長押し。|
|一時停止・再開|画面右上のボタンまたは P / Esc。Enter で開始、再開、次の駅、再挑戦。|
|音声|右上のスピーカーボタンで放送と効果音をまとめて切り替える。|

停車演出は約0.9秒、その後の制限時間は各駅21秒。最後の1秒でドアが閉まる。ドアを通っただけではクリアにならないので、ホームの黄色い線まで進む。空いている所はふつうの速さ（秒速1.2 m）で歩け、人に囲まれるとすり足になる。押し続けると約1.4秒で体力が尽きる。1秒ほどで手を離し、次の人波の切れ目で押すのがコツ。

|駅|ホームで乗車を待つ人数|特徴|
|---|---:|---|
|1 新宿|2人 × 3波|女性客が多く、押し分けやすい乗客が中心。|
|2 御茶ノ水|3人 × 4波|男性客と乗車人数が増え、押し返しが強まる。|
|3 秋葉原|4人 × 4波|車内の奥から出発。列が寄った側の反対を狙う。|
|4 浅草橋|4人 × 5波|人波の間隔が短くなり、体力配分が重要になる。|
|5 両国|8人 × 5波|乗ってくるのは全員、浴衣姿の力士。入口に人が溜まっていく。|

**両国の40人は乗車待ちの総数で、必ず40人が乗り込むわけではない。** 先頭の力士はドアを越えたところで立ち止まり、車内奥へは歩いていかない。後続の列がホームから押し寄せ、接触で少しずつ位置が動く。待てば道が空くとは限らず、肩と肩の間を押し広げて進む必要がある。

失敗しても、それまでの記録を残して同じ駅・同じ初期配置から再挑戦できる。全駅クリア時の記録は、成功した5回のタイムの合計。「新宿からもう一周」では配置が変わり、タイトルに戻ると最初の配置に戻る。ブラウザに保存するのは自己ベストと消音設定のみ。途中の進行は再読み込みで失われる。

## 車内放送

スタート・次駅・再挑戦の操作に合わせて、チャイムと「○○に到着です」を1回再生する。初期設定は音あり。タイトルを開いただけでは鳴らない。一時停止や消音で放送を止め、再開時には繰り返さない。音声が出ない場合も到着字幕は表示する。

- `dist/pa/1.mp3` 〜 `5.mp3` は上の駅順。**両国の `5.mp3` は読みを「りょうごく」に直した音源**で、MP3 のタイトルタグも「りょうごくに到着です」。差し替え時は音声とタグを両方確認する。
- 再生開始前にエラーや遅延が発生した場合、`dist/pa.mjs` が駅名の読み仮名を使ってブラウザの日本語読み上げを試す。日本語音声が使えない環境では字幕のみになる。
- 声：HTS Voice “Mei” / MMDAgent Project Team（CC BY 3.0）。配信時も[音声クレジット](dist/pa/credits.txt)と[ライセンス](dist/pa/voice-license.txt)を音源と一緒に残す。

## 開発時に読むファイル

|変更したい箇所|ファイル|
|---|---|
|画面構成・縦横レイアウト|[index.html](dist/index.html)・[style.css](dist/style.css)|
|入力、進行、記録、効果音、放送の呼び出し|[main.mjs](dist/main.mjs)|
|各駅の設定 `STAGES`、群衆の移動・衝突、体力、ドア判定|[sim.mjs](dist/sim.mjs)|
|人物・浴衣・車両・ホームの形状とカメラ|[scene.mjs](dist/scene.mjs)|
|透視投影、奥行き判定、描画|[render.mjs](dist/render.mjs)|
|到着放送の準備・再生・停止と読み上げ|[pa.mjs](dist/pa.mjs)|
|favicon・OGP画像（原本）|[public/favicon.svg](public/favicon.svg)・[public/ogp.png](public/ogp.png)|
|OGP画像の生成|[tools/ogp/make-ogp.mjs](tools/ogp/make-ogp.mjs)・[tools/ogp/scene.html](tools/ogp/scene.html)|

設計の詳細は [DESIGN.md](DESIGN.md) と [SIMULATION.md](SIMULATION.md) を参照。物理は床面上の連続座標で、右が +X、ホーム方向が −Z。`createSim(seed, stage)` で初期配置を作り、`advance(sim, {x, z, push}, dtSeconds)` で進める。内部計算は1/60秒刻み。表示は3Dで、WebGL が利用できない場合は同じ三角形を CPU で描画して Canvas に転送する。

## 公開（Cloudflare Workers）

Cloudflare Workers の静的アセットとして、`https://game.chozo.net/orimasu/` に公開している（Worker 名 `orimasu`、ゾーン `chozo.net`、workers.dev は使わない）。設定は [wrangler.jsonc](wrangler.jsonc)。リポジトリのルートで次を実行する（初回だけ `npm install`、wrangler のログインが必要）。

```sh
npm run deploy
```

`npm run build`（[tools/build-dist.mjs](tools/build-dist.mjs)）が `build/` を空にしてから、`dist/` の中身と `public/` の favicon・OGP 画像を `build/orimasu/` にコピーし、それを `wrangler deploy` で公開する。`dist/` は消さない。`build/` は生成物なので Git に入れない。末尾のスラッシュが無い `/orimasu` は `/orimasu/` に転送される。

## favicon と OGP 画像

`public/` が原本で、配信用に `dist/favicon.svg`・`dist/ogp.png` へ同じファイルをコピーしている（このゲームにはビルドが無いため）。公開時は `https://game.chozo.net/orimasu/favicon.svg` と `.../ogp.png` で取れる想定で、`dist/index.html` の OGP メタタグもこの URL を指す。

- `public/favicon.svg`：開いたドアの間に立つ黄色い帽子の人と、ホームの黄色い線。16px でも帽子と線が見分けられることを確認済み。
- `public/ogp.png`（1200×630）：浅草橋駅で乗客がドアから乗り込んでくる場面を背景に、タイトル・遊び方・公開 URL・「あなた」の目印を重ねたもの。**両国の力士は最終駅まで進んだ人が驚くネタなので、OGP には文字でも絵でも出さない。**

favicon を直したときや OGP を作り直すときは、リポジトリのルートで次を実行する（初回だけ `npm install`。インストール済みの Google Chrome を使う）。`public/ogp.png` を作り直し、favicon とあわせて `dist/` にコピーする。

```sh
npm run ogp
```

背景はゲームのコードを変えずに、`tools/ogp/scene.html` が `dist/` の `sim.mjs`・`scene.mjs`・`render.mjs` を読み込み、浅草橋（stage 4, seed 1）を決まった操作で3.2秒進めて描く。初期配置と操作が固定なので、ゲーム側の描画や配置を変えない限り毎回同じ絵になる。`public/` の画像を手で差し替えた場合も、`dist/` に同じファイルを置く。

## 告知動画

縦型（1080×1920、30fps、約30秒）の告知動画を、実際のゲーム画面を1コマずつ撮って作る。リポジトリのルートで次を実行する（インストール済みの Google Chrome を使う）。

```sh
npm run promo
```

- 出力はアプリのフォルダの隣の `../video/`：`orimasu-promo.mp4`（本編）、`orimasu-promo-cover.jpg`（表紙）、`orimasu-promo-sheet.jpg`（2秒おきの一覧）。途中のファイルは `../video/work/`。動画はリポジトリに入れない。
- `PROMO_EVERY=15 npm run promo`：15コマおきに撮って構成だけ確かめる（`../video/orimasu-promo-preview.jpg`）。
- `PROMO_ENCODE_ONLY=1 node tools/promo/record.mjs`：撮り直さずに音だけ書き出し直す（BGM の音量を変えたときなど）。
- 台本は [tools/promo/scenario.js](tools/promo/scenario.js)。秋葉原のスローで始まり、タイトル、新宿で操作の説明、御茶ノ水で押しっぱなしの失敗と再挑戦、浅草橋のクリア、エンドカードの順。**両国（最終駅）の中身は映さない・書かない。** 浅草橋クリア後の結果画面のヒントは動画の中だけ隠している。
- 撮影は `dist/main.mjs` の `window.__game`（`manual` / `step` / `state` / `goto` / `stick` / `press` / `drainEvents` / `audio`）を使う。操作は画面のスティックと「押す」ボタンと同じ状態を通り、遊び方は変えない。
- 音はゲームの効果音・到着放送（`dist/pa/*.mp3`）と、[tools/promo/make-bgm.mjs](tools/promo/make-bgm.mjs) で一から合成した BGM（BPM168、ヘ長調、発車メロディ風の前奏。外部音源なし）。BGM の音量は 0.04（効果音より約14.5 dB 小さい）。全体は -14 LUFS。

## テストと次の確認

Node.js 24 で、リポジトリのルートから実行する。サーバーは不要。

```sh
node --test sim-test.mjs integration-test.mjs pa-test.mjs
```

`npm test` でも同じテストを実行できる。

- `sim-test.mjs`：接触、体力、時間切れ、駅ごとの混雑、両国での滞留と突破可能性。
- `integration-test.mjs`：仮想 DOM と実際の CPU 描画で、操作、全駅クリア、再挑戦、記録、二周目を確認。
- `pa-test.mjs`：音源の存在、再生順、読み仮名、失敗時の切り替え、遅れて届くイベントによる二重再生の防止。

変更前後に同じテストを実行する。自動操作の成功率は人間の難易度評価ではなく、模擬音声のテストでは実際の発音も確認できない。次に Mac の Safari と実機の iPhone で、以下を確認するとよい。

1. 初回開始、消音、再挑戦、途中の一時停止で放送が意図した回数だけ鳴るか。特に両国の読みを耳で確かめる。
2. 縦画面で両手操作中も主人公と出口が見え、両国で力士が溜まっても操作が重くならないか。
3. 難易度を変える場合は、駅・初期配置・入力を揃えて比較する。開発者ツールで `#game` の `data-stage`、`data-seed`、`data-renderer` を控えると再現しやすい。

公開版（https://game.chozo.net/orimasu/）は 2026-12-15 にスマホ実機で動作を確認した。

## ライセンス

[MIT License](./LICENSE)（Copyright (c) 2026 chozo）です。改変・再配布・商用利用ができます。利用するときは、著作権表示とライセンス文を残してください。

車内放送の声（`dist/pa/*.mp3`）は HTS Voice “Mei”（MMDAgent Project Team、[CC BY 3.0](dist/pa/voice-license.txt)）で合成しています。再配布するときは[音声クレジット](dist/pa/credits.txt)を残してください。グラフィックはコードで描画し、効果音・告知動画の BGM は一から合成しています。外部の画像・フォント・ライブラリは使っていません。

「すみません、降ります！」「chozo」の名前やロゴを、作者が関わっているように見える形で使わないでください。
