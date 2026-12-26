# ミニゲーム

ブラウザで遊べる小さなゲーム集です。1つのゲームを1ページ（`docs/<名前>/`）にしています。

https://tak-623.github.io/mini-games/

| ゲーム | フォルダ | 内容 |
| --- | --- | --- |
| 損切りサバイバル | `docs/songiri/` | 陰線を避け、利確の玉を拾う1分のアクション |

## 作り

- 外部のライブラリは使わず、HTML・CSS・JavaScript だけで動く
- `docs/common/`：全ページ共通の色・部品（保存、共有、メッセージ）
- `docs/<名前>/js/game.js`：ゲームの中身（画面に触らない計算）。`js/app.js`：描画・操作・音
- 成績はその端末のブラウザ内（localStorage）だけに保存する
- CSS・JS の URL の `__V__` は、公開するときにコミットIDへ置き換わる（古いファイルが残らないように）

手元で試すとき：`python -m http.server 8000 --directory docs` を実行して http://localhost:8000/ を開く。

## 公開

`main` に push すると、`.github/workflows/pages.yml` が `docs/` を GitHub Pages に公開します（Settings → Pages → Source は GitHub Actions）。

## 損切りサバイバルの調整

数値は `game.js` の先頭にまとめてあります。狙いは次の3つです。

- 決済せずに玉を取り続けるほど1つの価値が上がる（すぐ利確するだけでは伸びない）
- 速報のあと半分くらいの割合で暴落し、含み益がほぼ消える（持ち続けるだけでは勝てない）
- 含み損は放っておくと膨らみ、30万円で強制ロスカットになる（損切りに意味がある）
