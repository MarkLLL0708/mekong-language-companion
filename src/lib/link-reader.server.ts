import { extractUrls, oembedEndpoint, parseHtmlMeta, type LinkInfo } from "./link-reader";

async function timedFetch(url: string, ms = 2500) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { signal: ctrl.signal, headers: { "User-Agent": "Mozilla/5.0 (compatible; TanGPTLinkReader/1.0)", Accept: "text/html,application/json" } }); }
  finally { clearTimeout(t); }
}

function isPublicHttpUrl(raw: string) {
  try {
    const u = new URL(raw);
    if (!/^https?:$/.test(u.protocol)) return false;
    return !/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[)/i.test(u.hostname) && u.hostname.includes(".");
  } catch { return false; }
}

async function readOne(url: string): Promise<LinkInfo | null> {
  if (!isPublicHttpUrl(url)) return null;
  try {
    const oembed = oembedEndpoint(url);
    if (oembed) {
      const r = await timedFetch(oembed);
      if (r.ok) {
        const j = (await r.json()) as { title?: string; author_name?: string };
        if (j.title) return { url, title: j.title.slice(0, 200), ...(j.author_name ? { author: j.author_name } : {}) };
      }
    }
    const r = await timedFetch(url);
    if (!r.ok || !(r.headers.get("content-type") ?? "").includes("html")) return null;
    const reader = r.body?.getReader();
    if (!reader) return null;
    let html = ""; const dec = new TextDecoder();
    while (html.length < 100_000) { const { value, done } = await reader.read(); if (done) break; html += dec.decode(value, { stream: true }); }
    reader.cancel().catch(() => {});
    const meta = parseHtmlMeta(html);
    return meta.title ? { url, title: meta.title, ...(meta.description ? { description: meta.description } : {}) } : null;
  } catch { return null; }
}

/** Reads titles/descriptions of up to 2 links in a message; never throws. */
export async function readLinks(text: string): Promise<LinkInfo[]> {
  const urls = extractUrls(text);
  if (!urls.length) return [];
  return (await Promise.all(urls.map(readOne))).filter((x): x is LinkInfo => Boolean(x));
}
