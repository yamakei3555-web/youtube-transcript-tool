# YouTrans — YouTube文字起こし抽出ツール

YouTube動画（ショート・横動画両対応）のURLを貼り付けるだけで、字幕テキストだけを抽出する無料Webサービスです。タイムスタンプ・話者ラベル・改行装飾は含まれません。

- ライブデモ: （Vercelデプロイ後に追記）
- ライセンス: [MIT](#ライセンス)

## 特徴

- ✅ ショート動画（`/shorts/`）・横動画（`watch?v=`）・短縮URL（`youtu.be`）・埋め込み（`/embed/`）すべて対応
- ✅ 純粋なテキストだけを返す（タイムスタンプ・話者ラベル・SSML系装飾を除去）
- ✅ 日本語字幕を優先取得、無ければ英語、それも無ければ自動選択
- ✅ ワンクリックでクリップボードへコピー
- ✅ スマホでも崩れないレスポンシブUI
- ✅ ユーザーのデータは一切保存しません（プライバシー保護）

## 技術スタック

- [Next.js 16](https://nextjs.org/) (App Router) + Turbopack
- TypeScript
- [Tailwind CSS v4](https://tailwindcss.com/)
- [youtube-transcript](https://www.npmjs.com/package/youtube-transcript) （字幕取得）
- デプロイ先: [Vercel](https://vercel.com/)

## セットアップ

### 前提
- Node.js 18.18 以上（推奨: 20 以上）
- npm 10 以上

### 手順

```bash
git clone https://github.com/<your-account>/youtube-transcript-tool.git
cd youtube-transcript-tool
npm install
npm run dev
```

起動後、ブラウザで [http://localhost:3000](http://localhost:3000) を開いてください。

ポートを変えたい場合:

```bash
PORT=3030 npm run dev
```

### ビルド・本番起動

```bash
npm run build
npm start
```

## 使い方

1. トップ画面のURL入力欄に YouTube 動画のURLを貼り付け
2. 「文字起こし抽出」ボタンをクリック
3. 結果欄に表示されたテキストの右上「コピー」ボタンでクリップボードへコピー

### 対応URL例

```
https://www.youtube.com/watch?v=XXXXXXXXXXX
https://youtu.be/XXXXXXXXXXX
https://www.youtube.com/shorts/XXXXXXXXXXX
https://www.youtube.com/embed/XXXXXXXXXXX
XXXXXXXXXXX        # 11文字の動画ID単体でもOK
```

## API仕様

`POST /api/transcript`

### リクエスト
```json
{ "url": "https://www.youtube.com/watch?v=..." }
```

オプション:
```json
{ "url": "...", "lang": "ja" }
```

### 成功レスポンス
```json
{
  "videoId": "dQw4w9WgXcQ",
  "language": "en",
  "text": "...",
  "length": 2083
}
```

### エラーレスポンス
| HTTP | error コード         | 内容                                       |
| ---- | ------------------- | ------------------------------------------ |
| 400  | `INVALID_BODY`      | リクエスト本文が JSON として解析不可       |
| 400  | `INVALID_URL`       | YouTube URL とみなせない                    |
| 404  | `NO_TRANSCRIPT`     | 字幕が存在しない/無効化されている          |
| 404  | `VIDEO_UNAVAILABLE` | 動画が非公開/削除済み                      |
| 429  | `RATE_LIMITED`      | YouTube側からのレート制限                  |
| 502  | `FETCH_FAILED`      | その他取得失敗                             |

## デプロイ

Vercelへのデプロイ手順は [DEPLOY.md](./DEPLOY.md) を参照してください。

> **重要**: `youtube-transcript` ライブラリは、Vercel等クラウド事業者のIPからのアクセスをYouTube側がブロックすることがあります。本番環境で `RATE_LIMITED` / `FETCH_FAILED` が頻発する場合は、DEPLOY.md記載の代替プラン（Supadata等の有料API切り替え）を検討してください。

## 注意事項

- 本ツールは YouTube が公開している字幕データを取得するのみで、動画本体のスクレイピングや音声認識処理は行いません
- YouTube の利用規約・著作権に十分配慮してご利用ください
- 商用利用は自己責任でお願いします（ライセンスは MIT ですが、取得したコンテンツの権利関係は別途確認してください）
- 字幕が無効化されている動画・ライブ配信中の動画は対応していません

## ライセンス

MIT License

Copyright (c) 2026 けー

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
