"use client";

import { useState } from "react";

type ApiSuccess = {
  videoId: string;
  language: string | null;
  availableLanguages: string[];
  text: string;
  length: number;
};

type ApiError = {
  error: string;
  message: string;
};

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ApiSuccess | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    setCopied(false);
    try {
      const res = await fetch("/api/transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data: ApiSuccess | ApiError = await res.json();
      if (!res.ok || "error" in data) {
        setError("message" in data ? data.message : "取得に失敗しました。");
        return;
      }
      setResult(data);
    } catch {
      setError("通信に失敗しました。ネットワークを確認してください。");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!result?.text) return;
    try {
      await navigator.clipboard.writeText(result.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("クリップボードへのコピーに失敗しました。");
    }
  }

  return (
    <div className="flex-1 flex flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-block h-7 w-7 rounded-md bg-[#0b2a52]" aria-hidden />
            <h1 className="text-xl font-bold tracking-tight text-[#0b2a52]">
              YouTrans
            </h1>
          </div>
          <span className="text-xs text-slate-500">
            YouTube字幕テキスト抽出ツール
          </span>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-4 pt-10 pb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-[#0b2a52]">
            URLを貼るだけで、字幕テキストだけを抽出
          </h2>
          <p className="mt-2 text-center text-sm text-slate-600">
            ショート・横動画どちらも対応。タイムスタンプや話者ラベルなしの純粋なテキストを取り出します。
          </p>

          <form onSubmit={handleSubmit} className="mt-8 flex flex-col sm:flex-row gap-3">
            <label htmlFor="yt-url" className="sr-only">
              YouTube URL
            </label>
            <input
              id="yt-url"
              type="url"
              required
              inputMode="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm shadow-sm outline-none focus:border-[#0b2a52] focus:ring-2 focus:ring-[#0b2a52]/20"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#0b2a52] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0a2347] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "抽出中..." : "文字起こし抽出"}
            </button>
          </form>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
              <div className="mt-1 text-xs text-red-600/80">
                ※ 取得に失敗する場合は、字幕がオフ／自動字幕未生成の動画である可能性があります。少し時間をおいて再度お試しください。
              </div>
            </div>
          )}
        </section>

        {result && (
          <section className="mx-auto max-w-3xl px-4 pb-12">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                <div className="text-xs text-slate-500">
                  {result.length.toLocaleString()}文字
                  {result.language && <> ・ 言語: {result.language}</>}
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="rounded-md border border-[#0b2a52] px-3 py-1.5 text-xs font-semibold text-[#0b2a52] transition hover:bg-[#0b2a52] hover:text-white"
                >
                  {copied ? "コピーしました" : "コピー"}
                </button>
              </div>
              <pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-words px-4 py-4 text-sm leading-relaxed text-slate-800">
                {result.text}
              </pre>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-4 text-center text-xs text-slate-500">
          Powered by Claude Code / Created by けー
        </div>
      </footer>
    </div>
  );
}
