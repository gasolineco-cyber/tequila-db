# Tequila DB｜テキーラ図鑑

日本で買えるテキーラを、産地・蒸留所・NOM・熟成樽・味で引けるポケット図鑑です。
飲んだ記録・評価・メモは、それぞれのスマホの中だけに保存されます。

**アプリ：** https://gasolineco-cyber.github.io/tequila-db/
（スマホで開いて「ホーム画面に追加」するとアプリとして使えます）

## 中身
- `index.html` … アプリ本体
- `data/brands.json` … 銘柄データ
- `img/` … ボトル写真
- `tools/` … 更新用の道具（アプリの動作には使いません）

## 更新のしかた
1. claude.ai の Tequila DB で「アプリ用にデータを書き出す」を押し、`tequila-db-export.json` を保存する
2. `python3 tools/build.py tequila-db-export.json out` で作り直し、`out/` の中身でこのリポジトリを置き換える

味の傾向は目安です。「要確認」の付いた項目は、購入前にラベルや輸入元で確かめてください。
