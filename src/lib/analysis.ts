// @ts-nocheck
// Extracted from the page module, which is also @ts-nocheck. Covered by analysis.test.ts.
// BriefReady: rule-based analysis of a client message.
// Pure functions only: no React, no DOM (storage helpers guard for SSR).
export type Status = "Confirmed" | "Unclear" | "Missing";
export type Lang = "English" | "Hinglish" | "Hindi";
export interface Point {
  id: string;
  area: string;
  status: Status;
  quote: string;
  reason: string;
  start: number;
  end: number;
}
export interface Analysis {
  points: Point[];
  vague: { word: string; start: number; end: number; ask: string }[];
  lang: Lang;
}
const VAGUE: Record<string, string> = {
  modern: "Which sites or styles count as modern to you? Can you share 2 examples?",
  clean: "What does clean mean here: few colours, lots of space, minimal text?",
  nice: "What would make it nice for you? Any examples you like?",
  good: "What does good look like in measurable terms?",
  simple: "Simple in what way: fewer pages, fewer features, easier to use?",
  quickly: "What is the exact date you need this by?",
  quick: "What is the exact date you need this by?",
  asap: "What is the exact date you need this by?",
  soon: "What is the exact date you need this by?",
  urgent: "What is the exact date you need this by?",
  cheap: "What is the maximum budget you can spend?",
  affordable: "What is the maximum budget you can spend?",
  "low cost": "What is the maximum budget you can spend?",
  "a few": "How many exactly?",
  several: "How many exactly?",
  some: "How many or which ones exactly?",
  many: "How many exactly?",
  etc: "What else is included? Please list everything.",
  "something like": "Which exact thing should we match?",
  "like amazon": "Which parts of that site should we match?",
  professional: "What does professional mean for your brand: tone, colours, examples?",
  attractive: "What would make it attractive to your customers?",
  "user friendly": "Who are the users and what must be easy for them?",
  "user-friendly": "Who are the users and what must be easy for them?",
  fast: "How fast: a load time or a delivery date?",
  big: "How big, in pages, users or size?",
  small: "How small, in pages, users or size?",
  easy: "Easy for whom, and for which task?",
  interactive: "Which interactions do you want exactly?",
  premium: "What does premium mean to you? Any examples?",
  "the usual": "What is the usual? Please list it.",
  "you know": "Please spell it out, we do not want to guess.",
  unique: "Unique compared to which competitors?",
  creative: "What kind of creative? Any references?",
};
// Hinglish and Hindi words that are just as vague as "modern" or "ASAP".
// Keys are matched case-insensitively; the ask is written the way the client writes.
export const HINGLISH_VAGUE: Record<string, string> = {
  jaldi: "Kis exact date tak chahiye? Date bata dijiye (DD/MM).",
  "jaldi se": "Kis exact date tak chahiye? Date bata dijiye (DD/MM).",
  turant: "Kis exact date tak chahiye? Date bata dijiye (DD/MM).",
  abhi: "Kis exact date tak chahiye? Date bata dijiye (DD/MM).",
  kal: "Kal se aapka matlab kis date se hai? Exact date bataiye.",
  parso: "Parso se aapka matlab kis date se hai? Exact date bataiye.",
  thoda: "Thoda kitna? Number ya range mein bataiye.",
  "thoda sa": "Thoda kitna? Number ya range mein bataiye.",
  zyada: "Zyada kitna? Number ya range mein bataiye.",
  bahut: "Bahut kitna? Number ya range mein bataiye.",
  kam: "Kam kitna? Number ya range mein bataiye.",
  "kam se kam": "Kam se kam kitna, exact number bataiye.",
  kuch: "Kuch exactly kya? List bana dijiye.",
  "kuch bhi": "Kya kya chahiye? Poori list bhejiye.",
  "koi bhi": "Kaunsa exactly? Naam ya example bhejiye.",
  accha: "Accha ka matlab aapke liye kya hai? 2 example bhejiye.",
  badhiya: "Badhiya ka matlab kya hai? 2 example bhejiye.",
  theek: "Theek ka matlab kya hai? Exact detail bataiye.",
  "simple sa": "Simple ka matlab kya hai: kam pages, kam features, ya easy use?",
  "bana do": "Kya kya banana hai? Page aur feature ki list bhejiye.",
  banao: "Kya kya banana hai? Page aur feature ki list bhejiye.",
  banana: "Kya kya banana hai? Page aur feature ki list bhejiye.",
  paisa: "Budget kitna hai? Number ya range bataiye.",
  paise: "Budget kitna hai? Number ya range bataiye.",
  kharcha: "Budget kitna hai? Number ya range bataiye.",
  sasta: "Sasta matlab kitne tak? Maximum budget bataiye.",
  mehnga: "Maximum budget kitna hai? Number bataiye.",
  rupaye: "Kitne rupaye exactly? Number bataiye.",
  "achha sa": "Achha sa matlab kya? 2 example bhejiye.",
  // Devanagari
  जल्दी: "किस तारीख तक चाहिए? सही तारीख बताइए।",
  कल: "कल का मतलब कौन सी तारीख? सही तारीख बताइए।",
  परसों: "परसों का मतलब कौन सी तारीख? सही तारीख बताइए।",
  थोड़ा: "थोड़ा कितना? नंबर या रेंज बताइए।",
  ज़्यादा: "ज़्यादा कितना? नंबर या रेंज बताइए।",
  बहुत: "बहुत कितना? नंबर या रेंज बताइए।",
  कुछ: "कुछ क्या exactly? पूरी लिस्ट भेजिए।",
  अच्छा: "अच्छा का मतलब क्या है? 2 उदाहरण भेजिए।",
  सस्ता: "सस्ता मतलब कितने तक? अधिकतम बजट बताइए।",
  पैसा: "बजट कितना है? नंबर या रेंज बताइए।",
  पैसे: "बजट कितना है? नंबर या रेंज बताइए।",
  "बना दो": "क्या क्या बनाना है? पेज और फीचर की लिस्ट भेजिए।",
  सिंपल: "सिंपल का मतलब क्या है: कम पेज, कम फीचर, या आसान इस्तेमाल?",
};
const HINGLISH_MARKERS = [
  "hai",
  "hain",
  "ho",
  "hoga",
  "hogi",
  "ka",
  "ki",
  "ke",
  "ko",
  "mein",
  "me",
  "nahi",
  "nhi",
  "kya",
  "kar",
  "karna",
  "karo",
  "kijiye",
  "chahiye",
  "chaiye",
  "hum",
  "hume",
  "humein",
  "aap",
  "aapka",
  "apna",
  "apni",
  "aur",
  "se",
  "bhi",
  "toh",
  "to",
  "wala",
  "wali",
  "kuch",
  "abhi",
  "jaldi",
  "kal",
  "thoda",
  "paisa",
  "paise",
  "rupaye",
  "hazar",
  "hazaar",
  "bana",
  "banao",
  "banana",
  "accha",
  "achha",
  "theek",
  "thik",
  "bahut",
  "zyada",
  "kam",
  "matlab",
  "liye",
  "saath",
  "kaam",
  "kitna",
  "kaise",
  "kab",
  "kahan",
  "sasta",
  "mehnga",
  "kharcha",
  "bhai",
  "yaar",
  "bhej",
  "bhejo",
  "dijiye",
  "batao",
  "bataiye",
];
export interface Area {
  name: string;
  ask: string;
  priority: "High" | "Medium" | "Low";
  hit: RegExp;
  weak: RegExp;
}
const AREAS: Area[] = [
  {
    name: "Budget",
    priority: "High",
    ask: "What is your budget, as a number or a range?",
    hit: /(?:₹|rs\.?|inr|\$|usd|£|eur|€)\s?\d[\d,.]*\s?(?:k|lakh|lakhs|l)?|\d[\d,.]*\s?(?:k|lakh|lakhs|rupees|dollars|usd|inr|hazar|hazaar|hajar)\b/i,
    weak: /\b(budget|cheap|affordable|low cost|price|pay|cost|paisa|paise|kharcha|bajet|sasta|mehnga)\b/i,
  },
  {
    name: "Deadline",
    priority: "High",
    ask: "By what exact date do you need it live?",
    hit: /\b(?:by|before|on|until)\s+(?:the\s+)?(?:\d{1,2}(?:st|nd|rd|th)?\s+\w+|\w+\s+\d{1,2}(?:st|nd|rd|th)?|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week|end of (?:the )?month)|\b\d{1,2}[\/-]\d{1,2}(?:[\/-]\d{2,4})?\b|\bwithin\s+\d+\s+(?:days?|weeks?|months?)\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}\b/i,
    weak: /\b(asap|soon|quick(?:ly)?|urgent|fast|deadline|launch|ready|jaldi|turant|abhi|kal|parso|date)\b/i,
  },
  {
    name: "Audience",
    priority: "High",
    ask: "Who are your customers or users, and where are they?",
    hit: /\b(?:(?:our|my|the)\s+(?:customers?|users?|clients?|audience)\s+(?:are|is)\s+\w+|(?:for|target(?:ing)?|aimed at)\s+(?:our\s+|my\s+|the\s+)?(?:students?|teachers?|parents?|women|men|kids|children|freelancers?|startups?|small business(?:es)?|owners?|doctors?|patients?|gen z|millennials|(?:\w+\s)?(?:customers|clients|users|shoppers|buyers)))\b/i,
    weak: /\b(audience|customers?|users?|people|clients?|everyone|anyone|public|grahak|log)\b/i,
  },
  {
    name: "Scope: pages and features",
    priority: "High",
    ask: "Please list every page and feature you need, one by one.",
    hit: /\b\d+\s*(?:pages?|screens?|sections?|products?|features?|languages?)\b|\b(?:login|sign[- ]?up|checkout|cart|payment|booking|blog|gallery|contact form|admin|dashboard|search|catalog(?:ue)?|whatsapp)\b|\b(?:bana\s*do|banao|banana)\b/i,
    weak: /\b(website|site|app|platform|store|portal|page|pages|features?)\b/i,
  },
  {
    name: "Look and brand",
    priority: "Medium",
    ask: "Do you have a logo, colours, fonts or 2 sites you like the look of?",
    hit: /#[0-9a-f]{3,6}\b|\b(?:logo|brand guidelines?|brand book|figma|colou?rs? (?:are|is)|palette)\b|https?:\/\/\S+|www\.\S+/i,
    weak: /\b(modern|clean|nice|professional|premium|attractive|creative|design|look|style|vibe)\b/i,
  },
  {
    name: "Platform and tech",
    priority: "Medium",
    ask: "Which platform or tools must it use (Shopify, WordPress, custom, mobile app, hosting)?",
    hit: /\b(?:shopify|wordpress|wix|webflow|squarespace|react|next\.?js|android|ios|play store|app store|woocommerce|razorpay|stripe|upi)\b/i,
    weak: /\b(platform|hosting|domain|app|mobile|tech|integrat\w+)\b/i,
  },
  {
    name: "Content and assets",
    priority: "Medium",
    ask: "Who provides the text, photos and videos, and are they ready?",
    hit: /\b(?:we will provide|i will provide|i(?:'| wi)ll send|we(?:'| wi)ll send|photos? (?:are|is) ready|content (?:is|are) ready|you write|you will write)\b/i,
    weak: /\b(content|text|copy|photos?|images?|videos?|assets?|tasveer)\b/i,
  },
  {
    name: "Decision maker",
    priority: "Low",
    ask: "Who gives the final approval, and who is your point of contact?",
    hit: /\b(?:i (?:will )?approve|final (?:say|approval)|my (?:partner|manager|boss|team) (?:will )?(?:approve|decide)|point of contact)\b/i,
    weak: /\b(approve|approval|decide|partner|boss|manager|team)\b/i,
  },
  {
    name: "Success measure",
    priority: "Low",
    ask: "How will we both know the project is done and working?",
    hit: /\b(?:goal is|aim is|so that|in order to|to (?:get|increase|sell|reach|book))\s+[^.]{6,}/i,
    weak: /\b(goal|sales|traffic|growth|results?|leads)\b/i,
  },
];
const escapeRe = (k: string) => k.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const B_START = "(?<![\\p{L}\\p{N}])";
const B_END = "(?![\\p{L}\\p{N}])";

/**
 * A full stop after one of these is not the end of a sentence. Without this,
 * "This is Dr. Menon from Smile Dental" became two fragments, the name was
 * marked unclear, and that became a question sent back to the client.
 */
const ABBREV_END =
  /(?:\b(?:dr|mr|mrs|ms|mx|prof|rev|sr|jr|st|rd|ave|blvd|no|vs|etc|inc|ltd|pvt|co|corp|dept|fig|approx|est|min|max|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\.|\b(?:e\.g|i\.e|viz|a\.m|p\.m|u\.s|u\.k)\.)$/i;

/** Split text into sentences, keeping the offsets, without breaking on titles and abbreviations. */
export function splitSentences(text: string): { s: string; start: number; end: number }[] {
  const out: { s: string; start: number; end: number }[] = [];
  const re = /[^.!?\n\u0964]+[.!?\u0964]?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const raw = m[0];
    const t = raw.trim();
    if (!t) continue;
    const start = m.index + raw.indexOf(t);
    const prev = out[out.length - 1];
    // merge across a decimal point too, so "1.2 lakh" stays one sentence
    const decimal = !!prev && /\d\.$/.test(prev.s) && /^\d/.test(t);
    if (prev && (decimal || ABBREV_END.test(prev.s))) {
      prev.s = (prev.s + (decimal ? "" : " ") + t).replace(/\s+/g, " ").trim();
      prev.end = start + t.length;
    } else out.push({ s: t, start, end: start + t.length });
  }
  return out;
}

/**
 * A greeting, a self-introduction or a sign-off says nothing about the work.
 * It must never become the project summary or a question for the client.
 */
export function isNoiseSentence(sentence: string): boolean {
  const t = sentence
    .trim()
    .replace(/^(?:hi|hiya|hello|hey|dear|namaste|namaskar|good (?:morning|afternoon|evening))[\s,!.]*/i, "")
    .trim();
  if (!t) return true;
  if (/^(?:this is|i am|i'm|my name is|we are called|we're called)\b/i.test(t)) return true;
  if (
    /^(?:thanks?(?: you)?|thank you|many thanks|regards|best regards|warm regards|kind regards|cheers|bye|talk soon|looking forward|please let (?:me|us) know|let (?:me|us) know|get back to (?:me|us)|please (?:share|send|give)(?: (?:me|us))?(?: a| your| the)? (?:quote|quotation|proposal|estimate|pricing|price))\b/i.test(
      t,
    )
  )
    return true;
  return false;
}
/** Build the vague-word matcher. Devanagari has no \\b, so boundaries are letter-based lookarounds. */
export function buildVagueRe(extra: string[] = []) {
  const keys = [
    ...Object.keys(VAGUE),
    ...Object.keys(HINGLISH_VAGUE),
    ...extra.map((w) => w.trim().toLowerCase()).filter(Boolean),
  ].sort((a, b) => b.length - a.length);
  if (!keys.length) return new RegExp("$^", "giu");
  return new RegExp(B_START + "(" + keys.map(escapeRe).join("|") + ")" + B_END, "giu");
}
export const vagueRe = buildVagueRe();
export function analyse(text: string, opts: { customVague?: string[] } = {}): Analysis {
  const vague: Analysis["vague"] = [];
  const custom = (opts.customVague ?? []).map((w) => w.trim()).filter(Boolean);
  const re = custom.length ? buildVagueRe(custom) : vagueRe;
  let m: RegExpExecArray | null;
  re.lastIndex = 0;
  while ((m = re.exec(text))) {
    const w = m[1].toLowerCase();
    vague.push({
      word: m[1],
      start: m.index,
      end: m.index + m[1].length,
      ask: VAGUE[w] ?? HINGLISH_VAGUE[w] ?? "You flagged this as vague. What exact detail should we get?",
    });
  }
  const points: Point[] = [];
  let n = 0;
  for (const { s: q, start, end } of splitSentences(text)) {
    if (q.length < 4) continue;
    if (isNoiseSentence(q)) continue;
    const vs = vague.filter((v) => v.start >= start && v.end <= end);
    const area = AREAS.find((a) => a.hit.test(q));
    n++;
    if (area && vs.length === 0)
      points.push({
        id: "p" + n,
        area: area.name,
        status: "Confirmed",
        quote: q,
        reason: "Specific detail stated: " + area.name.toLowerCase() + ".",
        start,
        end,
      });
    else if (vs.length)
      points.push({
        id: "p" + n,
        area: AREAS.find((a) => a.weak.test(q))?.name ?? "General",
        status: "Unclear",
        quote: q,
        reason:
          "Vague word: " +
          vs.map((v) => '"' + v.word + '"').join(", ") +
          ". It means different things to different people.",
        start,
        end,
      });
    else if (area)
      points.push({
        id: "p" + n,
        area: area.name,
        status: "Confirmed",
        quote: q,
        reason: "Specific detail stated: " + area.name.toLowerCase() + ".",
        start,
        end,
      });
    else
      points.push({
        id: "p" + n,
        area: AREAS.find((a) => a.weak.test(q))?.name ?? "General",
        status: "Unclear",
        quote: q,
        reason: "Stated, but no concrete detail (number, date, name or list) we can build from.",
        start,
        end,
      });
  }
  const covered = new Set(points.filter((p) => p.status === "Confirmed").map((p) => p.area));
  const touched = new Set(points.map((p) => p.area));
  for (const a of AREAS) {
    if (covered.has(a.name)) continue;
    if (touched.has(a.name)) continue;
    points.push({
      id: "m-" + a.name,
      area: a.name,
      status: "Missing",
      quote: "",
      reason: "Nothing in the message about " + a.name.toLowerCase() + ".",
      start: -1,
      end: -1,
    });
  }
  return { points, vague, lang: detectLanguage(text) };
}
export interface Question {
  area: string;
  priority: "High" | "Medium" | "Low";
  text: string;
  why: string;
}
export function questionsFor(a: Analysis): Question[] {
  const out: Question[] = [];
  const seen = new Set<string>();
  for (const p of a.points) {
    if (p.status === "Confirmed") continue;
    const area = AREAS.find((x) => x.name === p.area);
    const vs = a.vague.filter((v) => v.start >= p.start && v.end <= p.end && p.start >= 0);
    const texts = vs.length ? vs.map((v) => v.ask) : [area?.ask ?? "Can you give us one concrete detail for this?"];
    for (const t of texts) {
      if (seen.has(t)) continue;
      seen.add(t);
      out.push({
        area: p.area,
        priority: area?.priority ?? "Medium",
        text: t,
        why:
          p.status === "Missing"
            ? "Missing from the message"
            : 'Unclear: "' + (vs[0]?.word ?? p.quote.slice(0, 40)) + '"',
      });
    }
  }
  const o = { High: 0, Medium: 1, Low: 2 };
  return out.sort((x, y) => o[x.priority] - o[y.priority]);
}
const SCOPE_AREA = "Scope: pages and features";
const SCOPE_PROBLEM =
  /\b(?:outdated|old one|keeps? calling|keep calling|same questions?|problem|broken|slow|cheap|bad|not working)\b/i;
/** Turn confirmed scope sentences into the list of things to build, not the raw paragraph. */
export function scopeItems(quotes: string[]): string[] {
  const out: string[] = [];
  for (const q of quotes) {
    let t = q.trim();
    const w = t.match(
      /\b(?:we|i)(?:\s+also)?(?:\s+would)?\s+(?:want|need|would like|'d like|are looking for|require)\s+(?:to\s+)?(.+)$/i,
    );
    if (w) t = w[1];
    const items = t
      .split(/[,;]|\s+and\s+|\s+plus\s+/i)
      .map((x) =>
        x
          .replace(/^(?:also|plus|including|with|and|a|an|the|our|their)\s+/i, "")
          .replace(/[.!?]+$/, "")
          .trim(),
      )
      .filter((x) => x.length > 2 && !SCOPE_PROBLEM.test(x));
    for (const it of items) {
      const line = cap(it);
      if (!out.some((y) => y.toLowerCase() === line.toLowerCase())) out.push(line);
    }
  }
  return out;
}
export function briefFor(a: Analysis): { area: string; text: string }[] {
  const by = new Map<string, string[]>();
  for (const p of a.points) if (p.status === "Confirmed") by.set(p.area, [...(by.get(p.area) ?? []), p.quote]);
  const rows = AREAS.map((ar) => ({ area: ar.name, text: (by.get(ar.name) ?? []).join(" ") }));
  const scope = rows.find((r) => r.area === SCOPE_AREA);
  if (scope) {
    const items = scopeItems(by.get(SCOPE_AREA) ?? []);
    if (items.length) scope.text = items.map((i) => "- " + i).join("\n");
  }
  return rows;
}
export interface Deliv {
  label: string;
  src: string;
  ok: boolean;
}
const DELIV_RULES: { re: RegExp; items: string[] }[] = [
  {
    re: /\b(websites?|web ?site|web ?pages?|landing page|web app|portfolio|site)\b/i,
    items: [
      "Designed and built pages, with the exact page list agreed",
      "Layouts that work on phone and desktop",
      "Contact form or enquiry button that reaches the client",
      "Domain and hosting set up and live",
      "Page titles and descriptions for search",
    ],
  },
  {
    re: /\b(logo|branding|brand identity|brand kit)\b/i,
    items: ["Logo options, number agreed up front", "Final logo files (PNG, SVG, PDF)", "Colour and font list"],
  },
  {
    re: /\b(posters?|flyers?|brochures?|banners?|print|menu cards?|packaging|visiting cards?|business cards?)\b/i,
    items: ["Designs for each print item, sizes agreed", "Print-ready PDF files", "Editable source files"],
  },
  {
    re: /\b(mobile app|android|ios|app)\b/i,
    items: [
      "Working app build the client can install",
      "Test on at least one real phone",
      "Store listing or install steps",
    ],
  },
  {
    re: /\b(book(?:ing|ings)?|appointments?|reservations?|table)\b/i,
    items: ["Booking flow from choosing a slot to confirmation", "Booking list the client can see"],
  },
  {
    re: /\b(payments?|upi|checkout|cart|stripe|razorpay|online store|e-?commerce|shop|store|shopify|woocommerce)\b/i,
    items: [
      "Payment set up and one real test payment",
      "Product or service listing with prices",
      "Order or payment notification to the client",
    ],
  },
  {
    re: /\b(logins?|sign[- ]?up|accounts?|members?)\b/i,
    items: ["Sign up and log in working", "Password reset working"],
  },
  {
    re: /\b(admin|dashboard|cms|edit(?:able)? (?:the )?(?:content|text))\b/i,
    items: ["Way for the client to edit content without us", "Short how-to for editing"],
  },
  {
    re: /\b(photos?|images?|videos?|content|copy|text|write|blog)\b/i,
    items: [
      "Written copy, photos and videos collected from the client",
      "Clear note of who supplies each piece and by when",
    ],
  },
  {
    re: /\b(social media|instagram|facebook|reels?|posts?|linkedin|youtube)\b/i,
    items: ["Social posts or profile assets, count agreed", "Sizes for each platform"],
  },
  {
    re: /\b(seo|google ranking|ads?|campaign)\b/i,
    items: ["Search or ad set-up checklist done", "First report to the client"],
  },
];
const DELIV_STANDARD = [
  "Revision rounds agreed in writing, with the number",
  "Named person who gives the final approval",
  "Final files and logins handed over",
  "Short handover note: what was built and how to use it",
];
export function deliverablesFor(text: string, a: Analysis): Deliv[] {
  const out: Deliv[] = [];
  const seen = new Set<string>();
  for (const r of DELIV_RULES) {
    const m = r.re.exec(text);
    if (!m) continue;
    const sent = (text.match(/[^.!?\n]+[.!?]?/g) || []).find((x) => x.includes(m[0])) || m[0];
    const pt = a.points.find((p) => p.start >= 0 && p.quote.includes(sent.trim()));
    for (const it of r.items)
      if (!seen.has(it)) {
        seen.add(it);
        out.push({ label: it, src: '"' + sent.trim().slice(0, 90) + '"', ok: pt?.status === "Confirmed" });
      }
  }
  for (const it of DELIV_STANDARD)
    out.push({ label: it, src: "Not stated in the message. A usual item to agree.", ok: false });
  return out;
}
const MONX = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";
const EXTRACT: { key: string; label: string; re: RegExp }[] = [
  {
    key: "deliv",
    label: "Deliverables",
    re: new RegExp(
      DELIV_RULES.map((r) => r.re.source)
        .slice(0, 4)
        .join("|"),
      "i",
    ),
  },
  {
    key: "feat",
    label: "Features",
    re: /\b(logins?|sign[- ]?up|payments?|upi|booking|book|search|cart|checkout|admin|dashboard|whatsapp|blog|gallery|contact form|notifications?|chat|reviews?|filters?)\b/i,
  },
  {
    key: "cons",
    label: "Constraints",
    re: /\b(must|only|cannot|can't|no more than|at least|not too|without|budget|within|shopify|wordpress|wix|webflow|react|android|ios)\b|(?:₹|rs\.?|inr|\$|usd)\s?\d/i,
  },
  {
    key: "date",
    label: "Dates",
    re: new RegExp(
      "\\b\\d{1,2}(?:st|nd|rd|th)?\\s+" +
        MONX +
        "|\\b" +
        MONX +
        "\\s+\\d{1,2}|\\b(?:by|before|on|until)\\s+(?:next\\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month)|\\bend of (?:the )?month|\\bin \\d+ (?:days?|weeks?)|\\b\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?\\b",
      "i",
    ),
  },
  {
    key: "resp",
    label: "Responsibilities",
    re: /\b(?:we|i|you)(?:'ll| will| shall)\s+(?:provide|send|write|handle|share|give|pay|approve|supply|prepare)|\b(?:you|we) (?:should|need to|have to) (?:send|provide|write)|\bwill be (?:provided|sent|supplied)|\bour (?:team|partner) will\b/i,
  },
];
export function extractFor(a: Analysis): { label: string; quotes: { q: string; status: Status }[] }[] {
  return EXTRACT.map((e) => ({
    label: e.label,
    quotes: a.points.filter((p) => p.start >= 0 && e.re.test(p.quote)).map((p) => ({ q: p.quote, status: p.status })),
  }));
}
export const EXAMPLE = `Hi, we want a modern website for our clothing brand. It should look clean and professional, like Zara but cheaper. We need a few pages and it should be easy to use for our customers. We want it quickly, ASAP if possible. Budget is around 25k. Our customers are college students in Kolkata. We will provide the photos.`;
export const SAMPLES: { label: string; text: string }[] = [
  { label: "Clothing brand site", text: EXAMPLE },
  {
    label: "Logo for a cafe",
    text: "Hey, we are opening a cafe next month and need a nice logo and some posters. Something fun but classy, you know. We have a few ideas. Please send options soon, budget is not a problem but dont go crazy.",
  },
  {
    label: "Booking app",
    text: "We need an app where customers can book a table at our restaurant. It should be simple and fast. Payment through UPI. We want it live by 20 January. Our budget is Rs 60,000. Our customers are families in Pune.",
  },
];

export interface FinSec {
  area: string;
  text: string;
  /** A section the person added themselves, so it can be renamed and removed. */
  custom?: boolean;
}
const MONTHS = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";
const BUDGET_RE =
  /budget|₹|\brs\.?\s?\d|\binr\b|\$\s?\d|\b\d[\d,.]*\s?(?:k|lakh|lakhs|lac|thousand)\b|price|cost|afford|pay\b|payment/i;
const DATE_RE = new RegExp(
  "deadline|\\bdate\\b|\\bweeks?\\b|\\bmonths?\\b|\\bdays?\\b|asap|urgent|launch|\\bby\\s+(?:\\d|next|end|the|mon|tue|wed|thu|fri|sat|sun|" +
    MONTHS +
    ")|\\b" +
    MONTHS +
    "\\b|\\b\\d{1,2}(?:st|nd|rd|th)\\b|\\b20\\d\\d\\b",
  "i",
);
const MONEY_RE =
  /budget|₹|\brs\.?\s?\d|\binr\b|\$\s?\d|\b\d[\d,.]*\s?(?:k|lakh|lakhs|lac|thousand|rupees)\b|\bprice|\bcost|afford|spend/i;
const FIN_AREAS: { area: string; re: RegExp }[] = [
  { area: "Project summary and goals", re: /./ },
  {
    area: "Deliverables",
    re: /\bpages?\b|\bscreens?\b|website|\bsite\b|\bapp\b|features?|login|sign.?up|payments?|booking|\bbook\b|\bshop\b|\bcart\b|\bblog\b|\bform\b|dashboard|admin|checkout|catalog|gallery|menu|reservations?/i,
  },
  {
    area: "Target audience",
    re: /customers?|users?|members?|audience|students?|clients?|visitors|buyers|target|demographic|parents|professionals|workers|adults|diners|guests|patients|\bage[ds]?\b|people/i,
  },
  { area: "Budget and exact timeline", re: new RegExp(MONEY_RE.source + "|" + DATE_RE.source, "i") },
  {
    area: "Brand and competitor context",
    re: /brand|colou?rs?|\bfonts?\b|logo|style|\blook\b|similar|competitors?|reference|inspired|tone|vibe|feel|photos?|images?|premium|minimal|bold|clean|slang|friendly|confident/i,
  },
  { area: "Constraints or rules", re: /\bmust\b|only|rules?|require|language|legal|\bgst\b/i },
];
const DATE_PICK = new RegExp(
  "\\b(\\d{1,2}(?:st|nd|rd|th)?\\s+" +
    MONX +
    "(?:,?\\s+\\d{4})?|" +
    MONX +
    "\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?|(?:in|by|before|end of)\\s+" +
    MONX +
    "(?:\\s+\\d{4})?|" +
    MONX +
    "\\s+\\d{4}|in\\s+\\d+\\s+(?:days?|weeks?|months?))\\b",
  "i",
);
const COLOR_RE =
  /\b(?:(?:dark|light|deep|bright|pastel)\s+)?(?:black|white|green|blue|red|yellow|orange|purple|pink|grey|gray|brown|cream|beige|terracotta|gold|silver|navy|teal|maroon)\b/gi;
/**
 * A date in the message is not automatically the delivery deadline. "Our
 * photographer sends photos by 5 January" is a dependency, not the deadline.
 * Score each clause and only accept one that is about the delivery itself.
 */
const DATE_DEP =
  /\b(?:sends?|send|shares?|share|suppl(?:y|ies)|provides?|gives?|receives?|gets? back|photo(?:s|grapher)?|logo|content|copy|assets?|feedback|approv\w*|sign[ -]?off|invoice|deposit|payment)\b/i;
const DATE_STRONG =
  /\b(?:live|launch(?:es|ed|ing)?|go[ -]?live|deadline|due|ready|deliver(?:y|ed|s)?|finish(?:ed)?|complet(?:e|ed|ion)|hand[ -]?over|sign[ -]?off|opening)\b/i;
const DATE_MED = /\b(?:need(?:ed|s)?|want(?:ed|s)?|requir(?:e|ed|es)|must be|should be)\b/i;
export function deadlineIn(sentence: string): { text: string; score: number } | null {
  let best: { text: string; score: number } | null = null;
  for (const clause of sentence.split(/\s*(?:,|;|\band\b|\bso\b|\bbut\b|\bthen\b)\s*/i)) {
    const m = clause.match(DATE_PICK);
    if (!m) continue;
    if (/^\s*\d+\s*k\b/i.test(m[1])) continue;
    let score = DATE_STRONG.test(clause) ? 2 : DATE_MED.test(clause) ? 1 : 0;
    if (DATE_DEP.test(clause)) score -= 2;
    const text = cap(
      m[1]
        .replace(/^(?:in|by|before)\s+(?=\d{1,2}\s|[a-z]+\s+\d)/i, "")
        .replace(/^(by|before|end of)\s+/i, "$1 ")
        .replace(/^in\s+(?=[a-z]{3,}\b)/i, "")
        .trim(),
    );
    if (!best || score > best.score) best = { text, score };
  }
  return best && best.score > 0 ? best : null;
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const VERB_S: Record<string, string> = {
  run: "runs",
  want: "wants",
  need: "needs",
  have: "has",
  are: "is",
  do: "does",
  like: "likes",
  sell: "sells",
  offer: "offers",
  provide: "provides",
  will: "will",
  would: "would",
  can: "can",
  plan: "plans",
  open: "opens",
  launch: "launches",
  make: "makes",
  own: "owns",
};
const VERB_BASE: Record<string, string> = {
  wants: "want",
  needs: "need",
  has: "have",
  is: "are",
  does: "do",
  offers: "offer",
  runs: "run",
  owns: "own",
  sells: "sell",
  plans: "plan",
  opens: "open",
  launches: "launch",
  makes: "make",
  likes: "like",
  keeps: "keep",
  gets: "get",
  looks: "look",
  provides: "provide",
};
const AUX_AFTER_CLIENT = /^(?:will|would|can|could|should|may|might|must|also|only|just|really|still|now|then)$/i;
/**
 * "The client wants a new website, the client's old one is outdated and patients
 * keep calling the client" says the same thing three times. After the first
 * mention in a sentence, the client becomes they, their or them.
 */
function oneClient(t: string): string {
  let seen = 0;
  return t.replace(/\b(the client)(?:('s)|(\u2019s))?(?:(\s+)([A-Za-z]+))?/gi, (m, base, s1, s2, sp, word) => {
    seen++;
    if (seen === 1) return m;
    if (s1 || s2) return "their" + (sp || "") + (word || "");
    const w = (word || "").toLowerCase();
    if (sp && VERB_BASE[w]) return "they " + VERB_BASE[w];
    if (sp && AUX_AFTER_CLIENT.test(word || "")) return "they " + word;
    return "them" + (sp || "") + (word || "");
  });
}
function third(t: string) {
  let r = t
    .replace(/\bwe're\b/gi, "the client is")
    .replace(/\bwe've\b/gi, "the client has")
    .replace(/\bour\b/gi, "the client's")
    .replace(/\bwe\b/gi, "the client")
    .replace(/\bus\b/gi, "the client")
    .replace(/\bthey\b/gi, "users")
    .replace(/\bmy\b/gi, "the client's");
  r = r.replace(
    /\bthe client (?:(?:will|would|can) )?(?:(?:also|just|really|only|still) )?(run|want|need|have|are|do|like|sell|offer|provide|plan|open|launch|make|own)\b/gi,
    (m, v) => m.replace(new RegExp(v + "$", "i"), VERB_S[v.toLowerCase()] || v),
  );
  r = r.replace(
    /(the client (?:runs|has|is|wants|needs|owns|sells|offers)\b[^.]*?) and (want|need|have|plan|offer|sell|open|own)\b/i,
    (m, a, v) => a + " and " + (VERB_S[v.toLowerCase()] || v),
  );
  r = oneClient(r);
  return cap(r.trim().replace(/[.!?]+$/, "")) + ".";
}
const PROBLEM_CLAUSE =
  /\b(?:old|outdated|currently|right now|looks?|looked|keeps?|gets?|isn't|is not|doesn't|does not|no longer|but|because|since)\b/i;
const list = (a: string[]) => (a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0] || "");
const uniq = (a: string[]) => a.filter((x, i) => a.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i);
function sentencesOf(t: string, from: string) {
  return splitSentences(t.replace(/\r/g, ""))
    .map((x) => x.s.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "").trim())
    .filter((x) => x.length > 3)
    .map((x) => ({ s: x, from }));
}
export function suggestTitle(text: string) {
  const biz = text.match(
    /\b(?:our|a|an|the|my)\s+((?:[A-Za-z-]+\s){0,2}?(?:brand|business|restaurant|gym|shop|store|studio|clinic|salon|school|startup|company|cafe|café|hotel|agency|bakery|academy|fitness|firm|boutique|institute|platform))\b/i,
  );
  const med = text.match(
    /\b(online store|e-?commerce|landing page|web ?site|app|dashboard|portal|booking system|platform)\b/i,
  );
  if (!biz && !med) return "Untitled project";
  const m = med
    ? med[1]
        .toLowerCase()
        .replace(/^web site$/, "website")
        .replace(/^e-?commerce$/, "online store")
    : "website";
  const b = biz ? biz[1].trim().replace(/^(?:small|new|little)\s+/i, "") : "";
  return cap(b ? b + " " + m : m);
}
export function finalFor(req: string, replies: string[]): FinSec[] {
  const F = {
    goal: "",
    flows: [] as string[],
    ctx: [] as string[],
    pages: [] as string[],
    platform: "",
    domain: false,
    devices: [] as string[],
    mobile: false,
    aud: [] as string[],
    budget: "",
    deadline: "",
    firm: false,
    refs: [] as string[],
    comps: [] as string[],
    cheaper: false,
    style: [] as string[],
    colors: [] as string[],
    assets: [] as string[],
    approver: "",
    contact: "",
    other: FIN_AREAS.map(() => [] as string[]),
  };
  const refTokens = (t: string) =>
    uniq(
      (t.match(/[A-Z][\w.]*(?:\s[A-Z][\w.]*)*/g) || [])
        .map((x) => x.replace(/^(?:The|And|But|We|Our|It|They|I)\s+/, ""))
        .filter((x) => x && !/^(?:The|And|But|We|Our|It|They|I|With|Like)$/.test(x)),
    );
  const styleFrom = (label: string, y: string) => {
    let r = y
      .replace(/,?\s*(?:and\s+)?(?:our|the client's)\s+logo colou?r is [^,.]*/i, "")
      .replace(/^like\s+[^,]*,?\s*/i, "")
      .replace(/^with\s+/i, "")
      .trim();
    r = r.replace(/\bour\b/gi, "the client's").replace(/[.!?]+$/, "");
    if (r.length > 2) F.style.push((label ? cap(label) + ": " : "Style: ") + r);
  };
  const colors = (t: string) => {
    const m = t.match(COLOR_RE) || [];
    m.forEach((c) => F.colors.push(c.toLowerCase()));
    return m.length > 0;
  };
  const queue: { s: string; from: string }[] = [];
  const dropped: { s: string; from: string }[] = [];
  [
    ["request", [req]],
    ["client answer", replies],
  ].forEach(([from, texts]) =>
    (texts as string[]).forEach((tx) =>
      sentencesOf(tx, from as string).forEach((x) => {
        if (isNoiseSentence(x.s)) {
          // "This is Dr. Menon from Smile Dental in Koramangala." is not a goal,
          // but who the client is belongs in the brief.
          const intro = x.s.match(
            /\bfrom\s+((?:[A-Z][\w&.'-]*\s*){1,4}?)(?:\s+in\s+([A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*)?))?[.!?]*$/,
          );
          if (intro && x.from === "request") {
            const biz = intro[1].trim().replace(/[.,]$/, "");
            const place = intro[2] ? intro[2].trim().replace(/[.,]$/, "") : "";
            F.ctx.push("Context: The client is " + biz + (place ? " in " + place : "") + ".");
          }
          dropped.push(x);
          return;
        }
        const parts = x.s.split(/,\s*(?=(?:like|similar to|inspired by)\b)/i);
        parts.forEach((p) => queue.push({ s: p.trim(), from: x.from }));
      }),
    ),
  );
  if (!queue.length && dropped.length) queue.push(dropped[0]);
  const vre = new RegExp(vagueRe.source, "i");
  const answerText = replies.join(" ").toLowerCase();
  let first = true;
  let deadlineScore = 0;
  const leftovers: { s: string; from: string }[] = [];
  for (const q of queue) {
    let s = q.s.replace(/^(?:hi|hello|hey)\b[,!]?\s*/i, "").replace(/^(?:ok(?:ay)?|sure|also)[,]?\s+/i, "");
    if (!s) continue;
    let claimed = false;
    let m: RegExpMatchArray | null;
    const isReq = q.from === "request";
    if (first && isReq) {
      first = false;
      const g = s.match(/^(?:we|i)\s+(?:want|need|would like|'d like|are looking for)\s+(?:to\s+)?(.*)$/i);
      if (g) {
        // "a new website, our old one looks very outdated" is a want plus a
        // complaint. The want is the goal; the complaint is context.
        const cut = g[1].split(/,\s*/);
        const rest = cut.slice(1).join(", ");
        const problem = cut.length > 1 && PROBLEM_CLAUSE.test(rest);
        F.goal = "Deliver " + third(problem ? cut[0] : g[1]);
        F.goal = F.goal.replace(/^Deliver (\w)/, (_, c) => "Deliver " + c.toLowerCase());
        if (problem) leftovers.push({ s: cap(rest.replace(/[.!?]+$/, "")) + ".", from: q.from });
      } else F.goal = third(s);
      // budget, date and other facts may also sit in the same sentence; keep going
      claimed = true;
    }
    // pages / screens
    if (
      (m = s.match(/(?:\b(?:about|around|approximately|roughly)\s+)?(\d+)?\s*\b(pages|screens)\b[^.:]*:\s*([^.]+)/i)) ||
      (m = s.match(/^(pages|screens):\s*(.+)$/i))
    ) {
      const n = m.length === 4 ? m[1] : "";
      const kind = (m.length === 4 ? m[2] : m[1]).toLowerCase();
      const items = (m.length === 4 ? m[3] : m[2])
        .split(/,\s*(?:and\s+)?|\s+and\s+/)
        .map((x) => cap(x.trim()))
        .filter(Boolean);
      F.pages = [(n ? n + " " + kind + ": " : cap(kind) + ": ") + items.join(", ")];
      claimed = true;
    } else if ((m = s.match(/\b(\d+)\s+(pages|screens)\b/i))) {
      F.pages = [m[1] + " " + m[2].toLowerCase()];
      claimed = true;
    }
    // platform and domain
    if ((m = s.match(/\b(shopify|wordpress|wix|squarespace|webflow|woocommerce)\b/i))) {
      F.platform = cap(m[1].toLowerCase());
      claimed = true;
    }
    if (/\bdomain\b/i.test(s) && /\b(?:have|own|already|existing)\b/i.test(s)) {
      F.domain = true;
      claimed = true;
    }
    // devices
    const dv = s.match(/\b(iphone|android|ios|mobile|phones?|desktop|tablet)\b/gi);
    if (dv) {
      dv.forEach((d) => {
        const l = d.toLowerCase();
        if (l === "iphone") F.devices.push("iPhone");
        else if (l === "android") F.devices.push("Android");
        else if (l === "ios") F.devices.push("iOS");
        else if (l === "desktop") F.devices.push("desktop");
        else if (l === "tablet") F.devices.push("tablet");
        else F.mobile = true;
      });
      if (/iphone|android|ios|mobile|phone/i.test(s)) F.mobile = true;
      claimed = true;
    }
    // budget
    if (MONEY_RE.test(s)) {
      if (
        /\b(?:no|not)\s+(?:fixed\s+)?budget|budget\s+(?:is\s+)?(?:not|flexible|undecided)|not decided|not sure/i.test(s)
      ) {
        if (!F.firm) F.budget = "not fixed yet";
        claimed = true;
      } else if (
        (m = s.match(
          /(around|about|approximately|up to|under|max(?:imum)?(?: of)?|fixed at|at most)?\s*((?:₹|rs\.?\s?|inr\s?|\$)?\s?\d[\d,.]*\s?(?:k|lakhs?|lacs?|thousand|rupees|inr|usd|dollars)?)/i,
        )) &&
        /\d/.test(m[2])
      ) {
        const qual = (m[1] || "").trim().toLowerCase().replace("fixed at", "fixed at");
        F.budget = ((qual ? qual + " " : "") + m[2].trim()).replace(/\s+/g, " ");
        F.firm = true;
        claimed = true;
      }
    }
    // deadline: only a date about the delivery itself, and never a later,
    // weaker date overwriting a stronger one already found
    const dl = deadlineIn(s);
    if (dl && dl.score > deadlineScore) {
      deadlineScore = dl.score;
      F.deadline = dl.text;
      claimed = true;
    }
    if (!F.deadline && /\basap\b|as soon as possible|urgent|quickly/i.test(s)) {
      F.deadline = "As soon as possible";
      claimed = true;
    }
    if ((m = s.match(/\b(?:because(?:\s+of)?|due\s+to)\s+(.+?)[.!?]*$/i))) {
      // lift the reason, not the connector: "because of a winter sale" -> "Context: A winter sale."
      const clause = m[1].replace(/^(?:of|because of|due to|that)\s+/i, "").trim();
      if (clause.length > 2) F.ctx.push("Context: " + third(clause).replace(/\.$/, "") + ".");
    }
    // approval, contact
    if (/approv|sign(?:s|ed)?[ -]?off|final say|\bdecides?\b/i.test(s)) {
      const nm =
        s.match(/(?:I'm|I am|this is|it's)\s+([A-Z][a-z]+)/) ||
        s.match(/,\s*([A-Z][a-z]+),/) ||
        s.match(/\b(?:is|by)\s+([A-Z][a-z]+)\b/);
      const role = s.match(/\b(founder|owner|manager|director|ceo|head|partner|chef)\b/i);
      // "I will approve the final design" names nobody, so there is no one to
      // write down. Better to leave the line out than to print "The client."
      if (nm) F.approver = nm[1] + (role ? " (" + role[1].toLowerCase() + ")" : "");
      else if (role) F.approver = "the " + role[1].toLowerCase();
      claimed = true;
    }
    if (/\breach (?:me|us)|contact (?:me|us)|message (?:me|us)|call (?:me|us)|email (?:me|us)/i.test(s)) {
      const c = s.match(/\b(whatsapp|email|phone|telegram|call|instagram)\b/i);
      F.contact = c ? "via " + (c[1].toLowerCase() === "whatsapp" ? "WhatsApp" : c[1].toLowerCase()) : "";
      if (F.contact) claimed = true;
    }
    // assets
    if (
      (m = s.match(
        /\b(?:we|i)(?:\s+will|'ll|\s+can|\s+shall)?\s+(?:provide|supply|send|share)\s+(?:you\s+)?(?:the\s+|our\s+|all\s+)?(.+?)[.!?]*$/i,
      ))
    ) {
      F.assets.push(m[1].replace(/\bour\b/gi, "the client's"));
      claimed = true;
    }
    // references, competitors
    if (
      (m = s.match(/\bcompetitors?\s+(?:are|is|include)\s+(.+?)[.!?]*$/i)) ||
      (m = s.match(/\bcompet(?:e|es|ing)\s+with\s+(.+?)[.!?]*$/i))
    ) {
      F.comps.push(...refTokens(m[1]));
      claimed = true;
    } else if ((m = s.match(/\b(?:like|similar to|inspired by|in the style of)\s+(.+)$/i)) && !/\bmeans\b/i.test(s)) {
      const tail = m[1];
      const [head, ...rest] = tail.split(/,\s*/);
      const toks = refTokens(head);
      if (toks.length) {
        F.refs.push(...toks);
        if (/\b(?:cheaper|lower price|more affordable)\b/i.test(head)) F.cheaper = true;
        if (rest.length) styleFrom("Style", rest.join(", "));
        claimed = true;
      }
    }
    // "X means Y"
    if ((m = s.match(/^([A-Za-z][\w -]{1,24}?)(?:\s+for us)?\s+means\s+(.+)$/i))) {
      const y = m[2];
      const toks = /\b(?:like|similar to)\s/i.test(y)
        ? refTokens(y.replace(/^.*?\b(?:like|similar to)\s+/i, "").split(/,/)[0])
        : [];
      F.refs.push(...toks);
      colors(y);
      if (!/\b(?:pages|screens)\b/i.test(y)) styleFrom(m[1], y);
      claimed = true;
    }
    // user flows
    if (/\b(?:should|must|can|could|need to) be able to\b/i.test(s) || /\bso that\b/i.test(s)) {
      F.flows.push(third(s.replace(/^people\b/i, "users")));
      claimed = true;
    }
    // audience
    if (
      (m = s.match(
        /\b(customers|users|members|guests|visitors|clients|patients|buyers|diners|students|audience)\s+(?:are|is)\s+(.+?)[.!?]*$/i,
      ))
    ) {
      F.aud.push(cap(m[1].toLowerCase()) + ": " + m[2].replace(/\bour\b/gi, "the client's"));
      claimed = true;
    }
    // palette (only from sentences already about colour)
    if (!claimed || /colou?r|palette/i.test(s)) {
      if (/colou?r|palette|logo|black|white/i.test(s) && colors(s)) claimed = true;
    }
    if (!claimed) leftovers.push({ s, from: q.from });
  }
  // unclaimed leftovers go to one slot each, thirded; vague client lines are replaced by answers
  const order = [
    "Constraints or rules",
    "Budget and exact timeline",
    "Brand and competitor context",
    "Target audience",
    "Deliverables",
  ].map((n) => FIN_AREAS.findIndex((x) => x.area === n));
  const seen = new Set<string>();
  for (const x of leftovers) {
    const v = x.s.match(vre);
    if (v && x.from === "request" && answerText.includes(v[0].toLowerCase())) continue;
    if (
      v &&
      x.from === "request" &&
      replies.length &&
      /^(?:it|we|they)\b.*\b(?:want|should|need|be)\b/i.test(x.s) &&
      !/\d/.test(x.s) &&
      answerText.length > 0
    )
      continue;
    const to = order.find((i) => FIN_AREAS[i].re.test(x.s)) ?? 0;
    const t = third(x.s);
    const key = t.toLowerCase().replace(/[^a-z0-9]+/g, " ");
    if (seen.has(key)) continue;
    seen.add(key);
    F.other[to].push(t);
  }
  const A = (n: string) => FIN_AREAS.findIndex((x) => x.area === n);
  const mobile = F.mobile || F.devices.length > 0;
  const devs = uniq(F.devices);
  const palette = uniq(F.colors);
  const L: string[][] = FIN_AREAS.map(() => []);
  if (F.goal) L[0].push(F.goal);
  L[0].push(...F.flows, ...F.ctx, ...F.other[0]);
  const dl: string[] = [...F.pages];
  if (mobile) dl.push("Mobile-first layout" + (devs.length ? ", checked on " + list(devs) : ""));
  if (F.platform) dl.push(F.platform + (F.domain ? " setup on the client's existing domain" : " build"));
  L[1].push(...dl, ...F.other[1]);
  L[2].push(...F.aud);
  if (mobile) L[2].push("Device: " + (devs.length ? "mobile, including " + list(devs) : "mobile phones"));
  L[2].push(...F.other[2]);
  L[3].push("Budget: " + (F.budget || "not given"));
  L[3].push("Deadline: " + (F.deadline || "not given"));
  const refsOnly = uniq(F.refs).filter((r) => !F.comps.some((c) => c.toLowerCase() === r.toLowerCase()));
  if (refsOnly.length) L[4].push("Design references: " + list(refsOnly));
  if (F.cheaper) L[4].push("Positioning: priced below the references");
  if (uniq(F.comps).length) L[4].push("Competitors: " + list(uniq(F.comps)));
  L[4].push(...F.style);
  const styleTxt = F.style.join(" ").toLowerCase();
  if (palette.length && !palette.every((c) => styleTxt.includes(c))) L[4].push("Palette: " + list(palette));
  L[4].push(...F.other[4], ...F.other[3]);
  F.assets.forEach((a) => L[5].push("Client provides " + a + "."));
  if (F.approver) L[5].push("Final approval: " + F.approver + ".");
  if (F.contact) L[5].push("Contact: " + F.contact + ".");
  if (F.domain && !F.platform) L[5].push("The client already owns a domain.");
  L[5].push(...F.other[5]);
  return FIN_AREAS.map(({ area }, i) => ({
    area,
    text: (L[i].length ? L[i] : ["Not given."]).map((l) => "- " + l).join("\n"),
  }));
}

/** Which language the client wrote in. Detection only, no translation. */
export function detectLanguage(text: string): Lang {
  const devanagari = (text.match(/[\u0900-\u097F]/g) || []).length;
  const letters = (text.match(/\p{L}/gu) || []).length || 1;
  if (devanagari > 0 && devanagari / letters > 0.15) return "Hindi";
  const words = (text.toLowerCase().match(/[\p{L}']+/gu) || []) as string[];
  const roman = words.filter((w) => /[a-z]/.test(w)).length || 1;
  const hits = words.filter((w) => HINGLISH_MARKERS.includes(w)).length;
  if (hits >= 2 && hits / roman > 0.04) return "Hinglish";
  return "English";
}

export interface Overrides {
  labels: Record<string, Status>;
  vague: string[];
}
export const OVERRIDES_KEY = "briefready.overrides.v1";
export const EMPTY_OVERRIDES: Overrides = { labels: {}, vague: [] };

/**
 * Stable key for a review point, so a correction applies again on a later request.
 * An unclear point is keyed by the vague word that made it unclear, so "modern" corrected
 * once stays corrected in a different sentence. Anything else is keyed by its own wording.
 */
export function pointKey(p: { area: string; quote: string; start?: number; end?: number }, a?: Analysis) {
  if (a && typeof p.start === "number" && p.start >= 0) {
    const words = a.vague
      .filter((v) => v.start >= p.start! && v.end <= p.end!)
      .map((v) => v.word.toLowerCase())
      .sort();
    if (words.length) return (p.area + "|" + words.join("+")).toLowerCase();
    return (p.area + "|" + p.quote).toLowerCase().replace(/\s+/g, " ").trim();
  }
  if (!p.quote) return (p.area + "|missing").toLowerCase();
  return (p.area + "|" + p.quote).toLowerCase().replace(/\s+/g, " ").trim();
}

/** Apply the user's saved label changes to a fresh analysis. */
export function applyOverrides(a: Analysis, o: Overrides): Analysis {
  const labels = (o && o.labels) || {};
  if (!Object.keys(labels).length) return a;
  const points = a.points.map((p) => {
    const set = labels[pointKey(p, a)];
    if (!set || set === p.status) return p;
    const reason =
      set === "Confirmed"
        ? "You marked this as settled."
        : set === "Missing"
          ? "You marked this as not covered."
          : "You marked this as unclear.";
    return { ...p, status: set, reason };
  });
  return { ...a, points };
}

/** Full analysis path used by the app: analyse, then re-apply the user's corrections. */
export function analyseWithOverrides(text: string, o: Overrides = EMPTY_OVERRIDES): Analysis {
  return applyOverrides(analyse(text, { customVague: o.vague }), o);
}

export function loadOverrides(): Overrides {
  try {
    if (typeof localStorage === "undefined") return { labels: {}, vague: [] };
    const raw = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || "null");
    if (!raw || typeof raw !== "object") return { labels: {}, vague: [] };
    return {
      labels: (raw.labels && typeof raw.labels === "object" ? raw.labels : {}) as Record<string, Status>,
      vague: Array.isArray(raw.vague) ? raw.vague.filter((w: unknown) => typeof w === "string") : [],
    };
  } catch {
    return { labels: {}, vague: [] };
  }
}

export function saveOverrides(o: Overrides) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(OVERRIDES_KEY, JSON.stringify(o));
  } catch {
    /* storage blocked or full */
  }
}
