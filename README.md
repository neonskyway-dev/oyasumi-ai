# おやすみ、AI / GOODNIGHT, AI

一人称視点の3D心理ホラー。全5章・5つの結末・約20〜25分。

遊ぶ: https://neonskyway-dev.github.io/oyasumi-ai/

> 暗い場面、大きな音、画面の点滅があります。設定の「驚かせる演出」「点滅・ゆれ」で弱められます。イヤホン推奨。

## 起動

ビルドは不要です。ブラウザの制限で index.html の直接ダブルクリックでは動かないため、簡易サーバー経由で開きます。

```
python3 -m http.server 8000      # または npx serve .
```

ブラウザで http://localhost:8000/ を開いてください（WebGL2対応のChrome / Edge / Safari / Firefox）。

## 操作

| | PC | スマホ |
|---|---|---|
| 歩く | W A S D（Shiftで速く） | 画面の左側をなぞる |
| 見まわす | マウス | 画面の右側をなぞる |
| 調べる・台詞を送る | E / クリック | 右下のボタン / 字幕を押す |
| 返事を選ぶ | 1〜4 / クリック | 押す |
| 一度聞いた話を早送り | F | 右上の「早送り」 |
| メニュー | Esc | 右上のボタン |

## 構成

- `js/endings.js` 結末の到達条件（ここだけで管理）
- `js/lines.js` 全台詞　`js/texts.js` 部屋で読む文章　`js/story.js` 進行と演出
- `js/game.js` 操作・UI・セーブ　`js/world.js` 部屋の描画　`js/screen.js` NEMUの画面　`js/audio.js` 音　`js/post.js` 画面効果

## 素材と権利表示

- NEMUの声　VOICEVOX:九州そら　／　ハルの声　VOICEVOX:白上虎太郎
  - 音声を別の用途に使う場合は、VOICEVOXと各音声ライブラリの利用規約に従ってください（九州そら https://zunko.jp/con_ongen_kiyaku.html ／ 白上虎太郎 https://www.virvoxproject.com/voicevoxの利用規約 ）
- 質感と一部の小物　Poly Haven（CC0）
- three.js（MIT、`vendor/three-LICENSE.txt`）
- 書体　Zen Maru Gothic・Zen Old Mincho・Klee One・DotGothic16（SIL OFL 1.1、`licenses/`）
- 部屋、NEMUの姿、効果音、音楽、台詞は自作
