import {
  YoutubeTranscript,
  YoutubeTranscriptDisabledError,
  YoutubeTranscriptNotAvailableError,
  YoutubeTranscriptNotAvailableLanguageError,
  YoutubeTranscriptTooManyRequestError,
  YoutubeTranscriptVideoUnavailableError,
} from "youtube-transcript";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

function extractVideoId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  if (VIDEO_ID_RE.test(raw)) return raw;

  let url: URL;
  try {
    url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\.|^m\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0];
    return VIDEO_ID_RE.test(id) ? id : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const v = url.searchParams.get("v");
    if (v && VIDEO_ID_RE.test(v)) return v;
    const segs = url.pathname.split("/").filter(Boolean);
    for (const key of ["shorts", "embed", "live", "v"]) {
      const i = segs.indexOf(key);
      if (i !== -1 && segs[i + 1] && VIDEO_ID_RE.test(segs[i + 1])) {
        return segs[i + 1];
      }
    }
  }
  return null;
}

function joinText(
  segments: { text: string; lang?: string }[],
): { text: string; lang: string | null } {
  const text = segments
    .map((s) => s.text)
    .map((t) =>
      t
        .replace(/\[.*?\]/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean)
    .join(" ")
    .trim();
  const lang = segments.find((s) => s.lang)?.lang ?? null;
  return { text, lang };
}

export async function POST(request: Request) {
  let body: { url?: unknown; lang?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "INVALID_BODY", message: "リクエスト本文を解析できませんでした。" },
      { status: 400 },
    );
  }

  const rawUrl = typeof body.url === "string" ? body.url : "";
  const requestedLang = typeof body.lang === "string" ? body.lang : undefined;
  const videoId = extractVideoId(rawUrl);
  if (!videoId) {
    return Response.json(
      { error: "INVALID_URL", message: "YouTube URLを入力してください。" },
      { status: 400 },
    );
  }

  // 言語の試行順：明示指定 → 日本語 → 英語 → 自動(無指定)
  const tryOrder = [requestedLang, "ja", "en", undefined].filter(
    (v, i, a) => v !== "" && a.indexOf(v) === i,
  ) as (string | undefined)[];

  let lastError: unknown = null;
  for (const lang of tryOrder) {
    try {
      const segments = await YoutubeTranscript.fetchTranscript(
        videoId,
        lang ? { lang } : undefined,
      );
      const { text, lang: detectedLang } = joinText(segments);
      if (!text) continue;

      return Response.json({
        videoId,
        language: detectedLang ?? lang ?? null,
        text,
        length: text.length,
      });
    } catch (err) {
      lastError = err;
      if (err instanceof YoutubeTranscriptNotAvailableLanguageError) {
        // この言語が無いだけ。次の言語を試す
        continue;
      }
      // 致命的エラーはループを抜けてエラー応答
      break;
    }
  }

  if (
    lastError instanceof YoutubeTranscriptDisabledError ||
    lastError instanceof YoutubeTranscriptNotAvailableError ||
    lastError instanceof YoutubeTranscriptNotAvailableLanguageError
  ) {
    return Response.json(
      { error: "NO_TRANSCRIPT", message: "この動画には字幕がありません。" },
      { status: 404 },
    );
  }
  if (lastError instanceof YoutubeTranscriptVideoUnavailableError) {
    return Response.json(
      {
        error: "VIDEO_UNAVAILABLE",
        message: "動画が見つからない、または非公開です。URLを確認してください。",
      },
      { status: 404 },
    );
  }
  if (lastError instanceof YoutubeTranscriptTooManyRequestError) {
    return Response.json(
      {
        error: "RATE_LIMITED",
        message:
          "YouTube側からのリクエスト制限により取得できませんでした。少し時間をおいて再度お試しください。",
      },
      { status: 429 },
    );
  }

  const detail = lastError instanceof Error ? lastError.message : String(lastError);
  return Response.json(
    {
      error: "FETCH_FAILED",
      message:
        "字幕の取得に失敗しました。時間をおいてもう一度お試しください。",
      detail,
    },
    { status: 502 },
  );
}
