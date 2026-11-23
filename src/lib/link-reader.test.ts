import test from "node:test";
import assert from "node:assert/strict";
import { extractUrls, oembedEndpoint, parseHtmlMeta, linkContextNote } from "./link-reader";

test("extracts at most two unique urls and trims punctuation", () => {
  assert.deepEqual(extractUrls("xem nè https://a.com/x, https://a.com/x và https://b.vn! https://c.io"), ["https://a.com/x", "https://b.vn"]);
});
test("youtube and tiktok use oembed, others do not", () => {
  assert.match(oembedEndpoint("https://youtu.be/abc")!, /youtube\.com\/oembed/);
  assert.match(oembedEndpoint("https://www.tiktok.com/@a/video/1")!, /tiktok\.com\/oembed/);
  assert.equal(oembedEndpoint("https://vnexpress.net/a"), null);
});
test("prefers og tags and decodes entities", () => {
  const m = parseHtmlMeta(`<title>Fallback</title><meta property="og:title" content="Phở &amp; Bún"><meta name="description" content="Ngon">`);
  assert.deepEqual(m, { title: "Phở & Bún", description: "Ngon" });
});
test("no links gives no prompt note", () => {
  assert.equal(linkContextNote([]), "");
  assert.match(linkContextNote([{ url: "u", title: "Song" }]), /"Song"/);
});
