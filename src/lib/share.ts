// Client answer links. The question set (or the answers) is encoded in the URL hash,
// so the client needs no account and nothing is stored on a server.
export interface AnswerPayload {
  v: 1;
  t: string;
  q: string[];
}
export interface ReplyPayload {
  v: 1;
  t: string;
  a: { q: string; a: string }[];
}

function b64urlEncode(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
  const bin = atob(b64 + pad);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodePayload(o: AnswerPayload | ReplyPayload): string {
  return b64urlEncode(JSON.stringify(o));
}

export function decodePayload<T = AnswerPayload>(s: string): T | null {
  if (!s) return null;
  try {
    const o = JSON.parse(b64urlDecode(s));
    if (!o || o.v !== 1) return null;
    return o as T;
  } catch {
    return null;
  }
}

/** Pull the payload out of a full link, a hash, or a bare code. */
export function payloadFromInput(input: string): string {
  const t = (input || "").trim();
  const m = t.match(/#\/(?:answer|reply)\/([A-Za-z0-9\-_]+)/);
  if (m) return m[1] ?? "";
  const bare = t.match(/^[A-Za-z0-9\-_]{8,}$/);
  return bare ? (bare[0] ?? "") : "";
}

export function answerLink(base: string, p: AnswerPayload): string {
  return base.replace(/[#?].*$/, "").replace(/\/$/, "") + "/#/answer/" + encodePayload(p);
}

export function replyLink(base: string, p: ReplyPayload): string {
  return base.replace(/[#?].*$/, "").replace(/\/$/, "") + "/#/reply/" + encodePayload(p);
}

export function answersToReplies(p: ReplyPayload | null): string[] {
  if (!p || !Array.isArray(p.a)) return [];
  return p.a
    .filter((x) => x && typeof x.a === "string" && x.a.trim())
    .map((x) => x.a.trim());
}
