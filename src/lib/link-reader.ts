// Pure helpers for reading links users share in chat (tested in link-reader.test.ts).
export type LinkInfo = { url: string; title: string; description?: string; author?: string };

export function extractUrls(text: string, max = 2): string[] {
  const found = text.match(/https?:\/\/[^\s<>"')]+/gi) ?? [];
  return Array.from(new Set(found.map((u) => u.replace(/[.,!?;:]+$/, "")))).slice(0, max);
}

export function oembedEndpoint(url: string): string | null {
  const host = (() => { try { return new URL(url).hostname.replace(/^www\.|^m\./, ""); } catch { return ""; } })();
  if (host === "youtube.com" || host === "youtu.be" || host === "music.youtube.com") return `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`;
  if (host.endsWith("tiktok.com")) return `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;
  return null;
}

function decode(s: string) {
  return s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
}

export function parseHtmlMeta(html: string): { title?: string; description?: string } {
  const meta = (name: string) => {
    const re = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*>`, "i");
    const tag = re.exec(html)?.[0];
    const content = tag && /content=["']([^"']*)["']/i.exec(tag)?.[1];
    return content ? decode(content) : undefined;
  };
  const title = meta("og:title") ?? (/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ? decode(/<title[^>]*>([^<]*)<\/title>/i.exec(html)![1]!) : undefined);
  const description = meta("og:description") ?? meta("description");
  return { ...(title ? { title: title.slice(0, 200) } : {}), ...(description ? { description: description.slice(0, 300) } : {}) };
}

export function linkContextNote(links: LinkInfo[]): string {
  if (!links.length) return "";
  const lines = links.map((l) => `- "${l.title}"${l.author ? ` (${l.author})` : ""}${l.description ? ` — ${l.description}` : ""}`);
  return `\n\n[Nội dung link người ấy vừa gửi (ứng dụng đã đọc giúp bạn):\n${lines.join("\n")}\nHãy phản ứng tự nhiên với nội dung này như đã xem: cảm nhận, trêu, hỏi lại. Đừng nhắc tới "link", "metadata" hay việc không mở được.]`;
}
