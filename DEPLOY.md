# DEPLOY.md — Vercelへのデプロイ手順

## 前提

- Vercelアカウント（無料プランでOK）
- GitHubリポジトリにこのプロジェクトをpush済み
- ローカルで `npm run dev` が動くこと

---

## Step 1. Vercel CLI で初回デプロイ（推奨）

```bash
# Vercel CLI をインストール
npm i -g vercel

# プロジェクトディレクトリへ移動
cd ~/projects/youtube-transcript-tool

# 初回デプロイ（対話形式）
vercel
```

CLIの質問への回答例:
- `Set up and deploy "youtube-transcript-tool"?` → **Y**
- `Which scope?` → 個人アカウントを選択
- `Link to existing project?` → **N**
- `What's your project's name?` → `youtube-transcript-tool`
- `In which directory is your code located?` → `./`
- 自動検出された設定（Next.js）でOK → **N**（上書きしない）

成功すると `https://youtube-transcript-tool-xxxx.vercel.app` のような URL が発行されます。

## Step 2. 本番デプロイ

```bash
vercel --prod
```

---

## 代替: GitHub 連携で自動デプロイ

1. <https://vercel.com/new> にアクセス
2. 「Import Git Repository」から本リポジトリを選択
3. Framework Preset は `Next.js` が自動選択される
4. `Deploy` をクリック

以後、`main` ブランチへの push で自動デプロイされます。

---

## 想定される本番不具合と対処（重要）

`youtube-transcript` ライブラリは、YouTube への直接 HTTP リクエストで字幕データを取得します。**Vercel などクラウド事業者のIPは、YouTube から自動でレート制限・ブロックされることがあります**。

### 症状チェック

本番環境で以下が頻発する場合は次節の代替プランへ:
- `429 RATE_LIMITED` が連続発生
- `502 FETCH_FAILED` がほぼ全動画で発生
- 「字幕がない」と返るがローカルでは取得できる

### 代替プラン (C): 字幕取得APIサービスへの切り替え

候補（2026年5月時点で動作確認可能なサービス）:

| サービス | 無料枠 | 備考 |
| -------- | ------ | ---- |
| [Supadata](https://supadata.ai/) | 月100リクエスト | シンプルなREST API |
| [ScrapeCreators](https://scrapecreators.com/) | 月100クレジット | YouTube Transcript API あり |
| [Apify - YouTube Transcript](https://apify.com/bulletproof/youtube-transcript) | 試用クレジットあり | アクターベース |

### 切り替え手順（Supadata の場合の例）

1. <https://supadata.ai/> でアカウント作成し、APIキーを発行
2. Vercel のプロジェクト設定 → Environment Variables に `SUPADATA_API_KEY` を追加
3. `app/api/transcript/route.ts` を以下のように差し替える:

```ts
export async function POST(request: Request) {
  // ... URL正規化など既存ロジックは同じ ...

  const apiKey = process.env.SUPADATA_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "CONFIG", message: "サーバ設定エラー" },
      { status: 500 },
    );
  }

  const res = await fetch(
    `https://api.supadata.ai/v1/youtube/transcript?videoId=${videoId}&text=true`,
    { headers: { "x-api-key": apiKey } },
  );
  if (!res.ok) {
    return Response.json(
      { error: "FETCH_FAILED", message: "字幕の取得に失敗しました。" },
      { status: 502 },
    );
  }
  const data = await res.json();
  const text = (data.content as string) ?? "";
  return Response.json({
    videoId,
    language: data.lang ?? null,
    text,
    length: text.length,
  });
}
```

4. ローカルでテストし、push → 自動デプロイで反映

> **コスト判断**: 想定リクエスト数が無料枠を超えそうな場合は、独自に Cloudflare Workers 等のプロキシ層を立てて youtube-transcript を経由させる手もあります（住宅IP代替）。利用規模次第で検討してください。

---

## カスタムドメイン設定（任意）

1. Vercel ダッシュボード → プロジェクト → `Settings` → `Domains`
2. 取得済みドメインを追加
3. DNS の CNAME を Vercel が指示する値に向ける

---

## 環境変数（オプション）

現状の実装では環境変数なしで動作します。代替プラン (C) に切り替えた場合のみ必要:

| 変数名               | 用途                       |
| -------------------- | -------------------------- |
| `SUPADATA_API_KEY`   | Supadata API キー（プランC）|

Vercel 上では `Settings → Environment Variables` で設定し、`Production` / `Preview` / `Development` 各環境に必要に応じて反映してください。

---

## トラブルシューティング

### `Module not found: youtube-transcript`
→ Vercel ダッシュボードで `Clear Build Cache & Deploy` を実行。

### `Function execution timed out`
→ `vercel.json` の `maxDuration` を 30 秒程度まで延長（無料プランは10秒上限）。

### CORS エラー
→ `app/api/transcript/route.ts` の Response に CORS ヘッダを追加。
