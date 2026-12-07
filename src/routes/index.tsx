// @ts-nocheck
import { createFileRoute } from "@tanstack/react-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useServerFn } from "@tanstack/react-start";
import { sharpenQuestions } from "@/lib/analyse.functions";
type Status = "Confirmed" | "Unclear" | "Missing";
interface Point {
  id: string;
  area: string;
  status: Status;
  quote: string;
  reason: string;
  start: number;
  end: number;
}
interface Analysis {
  points: Point[];
  vague: { word: string; start: number; end: number; ask: string }[];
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
interface Area {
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
    hit: /(?:₹|rs\.?|inr|\$|usd|£|eur|€)\s?\d[\d,.]*\s?(?:k|lakh|lakhs|l)?|\d[\d,.]*\s?(?:k|lakh|lakhs|rupees|dollars|usd|inr)\b/i,
    weak: /\b(budget|cheap|affordable|low cost|price|pay|cost)\b/i,
  },
  {
    name: "Deadline",
    priority: "High",
    ask: "By what exact date do you need it live?",
    hit: /\b(?:by|before|on|until)\s+(?:the\s+)?(?:\d{1,2}(?:st|nd|rd|th)?\s+\w+|\w+\s+\d{1,2}(?:st|nd|rd|th)?|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week|end of (?:the )?month)|\b\d{1,2}[\/-]\d{1,2}(?:[\/-]\d{2,4})?\b|\bwithin\s+\d+\s+(?:days?|weeks?|months?)\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}\b/i,
    weak: /\b(asap|soon|quick(?:ly)?|urgent|fast|deadline|launch|ready)\b/i,
  },
  {
    name: "Audience",
    priority: "High",
    ask: "Who are your customers or users, and where are they?",
    hit: /\b(?:(?:our|my|the)\s+(?:customers?|users?|clients?|audience)\s+(?:are|is)\s+\w+|(?:for|target(?:ing)?|aimed at)\s+(?:our\s+|my\s+|the\s+)?(?:students?|teachers?|parents?|women|men|kids|children|freelancers?|startups?|small business(?:es)?|owners?|doctors?|patients?|gen z|millennials|(?:\w+\s)?(?:customers|clients|users|shoppers|buyers)))\b/i,
    weak: /\b(audience|customers?|users?|people|clients?|everyone|anyone|public)\b/i,
  },
  {
    name: "Scope: pages and features",
    priority: "High",
    ask: "Please list every page and feature you need, one by one.",
    hit: /\b\d+\s*(?:pages?|screens?|sections?|products?|features?|languages?)\b|\b(?:login|sign[- ]?up|checkout|cart|payment|booking|blog|gallery|contact form|admin|dashboard|search|catalog(?:ue)?|whatsapp)\b/i,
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
    weak: /\b(content|text|copy|photos?|images?|videos?|assets?)\b/i,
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
const VAGUE_KEYS = Object.keys(VAGUE).sort((a, b) => b.length - a.length);
const vagueRe = new RegExp(
  "\\b(" + VAGUE_KEYS.map((k) => k.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")).join("|") + ")\\b",
  "gi",
);
function analyse(text: string): Analysis {
  const vague: Analysis["vague"] = [];
  let m: RegExpExecArray | null;
  vagueRe.lastIndex = 0;
  while ((m = vagueRe.exec(text))) {
    const w = m[1].toLowerCase();
    vague.push({
      word: m[1],
      start: m.index,
      end: m.index + m[1].length,
      ask: VAGUE[w] ?? "Can you be more specific?",
    });
  }
  const points: Point[] = [];
  const sentRe = /[^.!?\n]+[.!?]?/g;
  let n = 0;
  while ((m = sentRe.exec(text))) {
    const raw = m[0];
    const q = raw.trim();
    if (q.length < 4) continue;
    const start = m.index + raw.indexOf(q);
    const end = start + q.length;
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
  return { points, vague };
}
interface Question {
  area: string;
  priority: "High" | "Medium" | "Low";
  text: string;
  why: string;
}
function questionsFor(a: Analysis): Question[] {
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
function briefFor(a: Analysis): { area: string; text: string }[] {
  const by = new Map<string, string[]>();
  for (const p of a.points) if (p.status === "Confirmed") by.set(p.area, [...(by.get(p.area) ?? []), p.quote]);
  const rows = AREAS.map((ar) => ({ area: ar.name, text: (by.get(ar.name) ?? []).join(" ") }));
  return rows;
}
interface Deliv {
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
function deliverablesFor(text: string, a: Analysis): Deliv[] {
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
  for (const ar of ["Budget", "Deadline", "Decision maker"]) {
    const p = a.points.find((x) => x.area === ar && x.status === "Confirmed");
    out.unshift({
      label: ar + ": " + (p ? p.quote : "To be confirmed"),
      src: p ? '"' + p.quote.slice(0, 90) + '"' : "Not stated in the message",
      ok: !!p,
    });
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
function extractFor(a: Analysis): { label: string; quotes: { q: string; status: Status }[] }[] {
  return EXTRACT.map((e) => ({
    label: e.label,
    quotes: a.points.filter((p) => p.start >= 0 && e.re.test(p.quote)).map((p) => ({ q: p.quote, status: p.status })),
  }));
}
const EXAMPLE = `Hi, we want a modern website for our clothing brand. It should look clean and professional, like Zara but cheaper. We need a few pages and it should be easy to use for our customers. We want it quickly, ASAP if possible. Budget is around 25k. Our customers are college students in Kolkata. We will provide the photos.`;
const SAMPLES: { label: string; text: string }[] = [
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
type Tab = "review" | "brief" | "questions" | "deliver" | "final";
const STAGGER = 0.03;
function TextRoll({ children }: { children: string }) {
  const chars = children.split("");
  const d = (i: number) => STAGGER * Math.abs(i - (chars.length - 1) / 2);
  return (
    <motion.span initial="initial" whileHover="hovered" className="roll">
      <span aria-hidden="false">
        {chars.map((l, i) => (
          <motion.span
            key={i}
            className="rc"
            variants={{ initial: { y: 0 }, hovered: { y: "-100%" } }}
            transition={{ ease: "easeInOut", delay: d(i) }}
          >
            {l === " " ? "\u00a0" : l}
          </motion.span>
        ))}
      </span>
      <span className="r2" aria-hidden="true">
        {chars.map((l, i) => (
          <motion.span
            key={i}
            className="rc"
            variants={{ initial: { y: "100%" }, hovered: { y: 0 } }}
            transition={{ ease: "easeInOut", delay: d(i) }}
          >
            {l === " " ? "\u00a0" : l}
          </motion.span>
        ))}
      </span>
    </motion.span>
  );
}
function Count({ to }: { to: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setV(to);
      return;
    }
    let f = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 700);
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) f = requestAnimationFrame(tick);
    };
    f = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(f);
  }, [to]);
  return <>{v}</>;
}
function Marked({ text, a, active }: { text: string; a: Analysis; active?: string | null }) {
  const spans = a.points.filter((p) => p.start >= 0).sort((x, y) => x.start - y.start);
  const out: React.ReactElement[] = [];
  let i = 0,
    n = 0;
  for (const p of spans) {
    if (p.start < i) continue;
    if (p.start > i) out.push(<span key={"t" + i}>{text.slice(i, p.start)}</span>);
    const inner: (string | React.ReactElement)[] = [];
    let j = p.start;
    for (const v of a.vague.filter((v) => v.start >= p.start && v.end <= p.end)) {
      if (v.start > j) inner.push(text.slice(j, v.start));
      inner.push(
        <u key={v.start} title={v.ask}>
          {text.slice(v.start, v.end)}
        </u>,
      );
      j = v.end;
    }
    inner.push(text.slice(j, p.end));
    out.push(
      <mark
        key={p.id}
        id={"q-" + p.id}
        style={{ ["--i" as string]: n++ }}
        className={p.status.toLowerCase() + (active === p.id ? " pulse" : "")}
      >
        {inner}
      </mark>,
    );
    i = p.end;
  }
  if (i < text.length) out.push(<span key="end">{text.slice(i)}</span>);
  return <>{out}</>;
}
const SEQ = 0.28;
interface FinSec {
  area: string;
  text: string;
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
    /\bthe client (?:(?:will|would|can) )?(run|want|need|have|are|do|like|sell|offer|provide|plan|open|launch|make|own)\b/gi,
    (m, v) => m.replace(new RegExp(v + "$", "i"), VERB_S[v.toLowerCase()] || v),
  );
  r = r.replace(
    /(the client (?:runs|has|is|wants|needs|owns|sells|offers)\b[^.]*?) and (want|need|have|plan|offer|sell|open|own)\b/i,
    (m, a, v) => a + " and " + (VERB_S[v.toLowerCase()] || v),
  );
  return cap(r.trim().replace(/[.!?]+$/, "")) + ".";
}
const list = (a: string[]) => (a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0] || "");
const uniq = (a: string[]) => a.filter((x, i) => a.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i);
function sentencesOf(t: string, from: string) {
  return t
    .replace(/\r/g, "")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((x) => x.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "").trim())
    .filter((x) => x.length > 3)
    .map((x) => ({ s: x, from }));
}
function suggestTitle(text: string) {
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
function finalFor(req: string, replies: string[]): FinSec[] {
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
  [
    ["request", [req]],
    ["client answer", replies],
  ].forEach(([from, texts]) =>
    (texts as string[]).forEach((tx) =>
      sentencesOf(tx, from as string).forEach((x) => {
        const parts = x.s.split(/,\s*(?=(?:like|similar to|inspired by)\b)/i);
        parts.forEach((p) => queue.push({ s: p.trim(), from: x.from }));
      }),
    ),
  );
  const vre = new RegExp(vagueRe.source, "i");
  const answerText = replies.join(" ").toLowerCase();
  let first = true;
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
      F.goal = g ? "Deliver " + third(g[1]) : third(s);
      if (g) F.goal = F.goal.replace(/^Deliver (\w)/, (_, c) => "Deliver " + c.toLowerCase());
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
    // deadline
    if ((m = s.match(DATE_PICK)) && !/^\s*\d+\s*(?:k)\b/i.test(m[1])) {
      F.deadline = m[1]
        .replace(/^(?:in|by|before)\s+(?=\d{1,2}\s|[a-z]+\s+\d)/i, "")
        .replace(/^(by|before|end of)\s+/i, "$1 ")
        .replace(/^in\s+(?=[a-z]{3,}\b)/i, "");
      F.deadline = cap(F.deadline.trim());
      claimed = true;
    } else if (/\basap\b|as soon as possible|urgent|quickly/i.test(s) && !F.deadline) {
      F.deadline = "As soon as possible";
      claimed = true;
    }
    if ((m = s.match(/\bbecause\s+(.+?)[.!?]*$/i))) F.ctx.push("Context: " + third(m[1]).replace(/\.$/, "") + ".");
    // approval, contact
    if (/approv|sign(?:s|ed)?[ -]?off|final say|\bdecides?\b/i.test(s)) {
      const nm =
        s.match(/(?:I'm|I am|this is|it's)\s+([A-Z][a-z]+)/) ||
        s.match(/,\s*([A-Z][a-z]+),/) ||
        s.match(/\b(?:is|by)\s+([A-Z][a-z]+)\b/);
      const role = s.match(/\b(founder|owner|manager|director|ceo|head|partner|chef)\b/i);
      F.approver = (nm ? nm[1] : "The client") + (role ? " (" + role[1].toLowerCase() + ")" : "");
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
const HKEY = "briefready.v1";
function loadHist(): any[] {
  try {
    return JSON.parse(localStorage.getItem(HKEY) || "[]");
  } catch {
    return [];
  }
}
function saveHist(h: any[]) {
  try {
    localStorage.setItem(HKEY, JSON.stringify(h.slice(0, 12)));
  } catch {
    /* storage full or blocked */
  }
}
function copy(t: string, done: () => void) {
  navigator.clipboard?.writeText(t).then(done, () => alert("Select the text and press Ctrl+C"));
}
function Tool({ auto }: { auto: boolean }) {
  const [text, setText] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [source, setSource] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("review");
  const [active, setActive] = useState<string | null>(null);
  const [brief, setBrief] = useState<{ area: string; text: string }[]>([]);
  const [name, setName] = useState("");
  const [ftitle, setFtitle] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  const [hint, setHint] = useState("");
  const [runId, setRunId] = useState(0);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [qs, setQs] = useState<(Question & { id: number })[]>([]);
  const [dl, setDl] = useState<{ id: number; label: string; src: string; ok: boolean }[]>([]);
  const [replies, setReplies] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [fin, setFin] = useState<FinSec[] | null>(null);
  const [editFin, setEditFin] = useState(false);
  const [sid, setSid] = useState(0);
  const [hist, setHist] = useState<any[]>([]);
  const nid = useRef(1);
  useEffect(() => {
    setHist(loadHist());
  }, []);
  useEffect(() => {
    if (!sid || !analysis) return;
    const rec = { id: sid, ts: Date.now(), name, text: source, qs: qs.map((q) => q.text), replies, fin, ftitle };
    const h = [rec, ...loadHist().filter((x: any) => x.id !== sid)];
    saveHist(h);
    setHist(h.slice(0, 12));
  }, [qs, replies, fin, name, sid, ftitle]); // eslint-disable-line
  function restore(h: any) {
    const a = analyse(h.text);
    setText(h.text);
    setAnalysis(a);
    setSource(h.text);
    setBrief(briefFor(a));
    setDone({});
    setName(h.name || "");
    setQs(
      (h.qs || []).map((t: string) => ({ area: "Saved", priority: "Medium", text: t, why: "", id: nid.current++ })),
    );
    setDl(deliverablesFor(h.text, a).map((d) => ({ ...d, id: nid.current++ })));
    setReplies(h.replies || []);
    setFin(h.fin || null);
    setFtitle(h.ftitle ?? null);
    setSid(h.id);
    setTab("review");
    setRunId((r) => r + 1);
  }
  function forget(id: number) {
    const h = loadHist().filter((x: any) => x.id !== id);
    saveHist(h);
    setHist(h);
  }
  function addReply() {
    if (!draft.trim()) return;
    const n = [...replies, draft.trim()];
    setReplies(n);
    setDraft("");
    setFin(finalFor(source, n));
    setEditFin(false);
  }
  const finTitle = (ftitle ?? "").trim() || name.trim() || suggestTitle(source);
  const finText = () =>
    `PROJECT BRIEF - ${finTitle}\n${new Date().toLocaleDateString()}\n\n` +
    (fin ?? []).map((b) => `${b.area.toUpperCase()}\n${b.text.trim() || "To be confirmed"}`).join("\n\n");
  function downloadFin() {
    const u = URL.createObjectURL(new Blob([finText()], { type: "text/plain" }));
    const l = document.createElement("a");
    l.href = u;
    l.download = "final-brief.txt";
    l.click();
    URL.revokeObjectURL(u);
  }
  const out = useRef<HTMLElement>(null);
  useEffect(() => {
    if (auto) {
      setText(EXAMPLE);
      run(EXAMPLE);
    } // eslint-disable-line
  }, []);
  const counts = useMemo(() => {
    const c = { Confirmed: 0, Unclear: 0, Missing: 0 };
    analysis?.points.forEach((p) => c[p.status]++);
    return c;
  }, [analysis]);
  const delivText = () =>
    `DELIVERABLES CHECKLIST${name ? " - " + name : ""}\n\n` +
    dl
      .filter((d) => d.label.trim())
      .map((d) => `[${done[d.id] ? "x" : " "}] ${d.label}${d.ok ? "" : " (To be confirmed)"}`)
      .join("\n") +
    "\n\nAgree this list with the client before starting.";
  function run(t = text) {
    if (t.trim().length < 15) {
      setHint("Paste a longer message first.");
      return;
    }
    setHint("");
    setBusy(true);
    setAnalysis(null);
    setTimeout(() => {
      const a = analyse(t);
      setAnalysis(a);
      setSource(t);
      setBrief(briefFor(a));
      setDone({});
      setReplies([]);
      setFin(null);
      setFtitle(null);
      setEditFin(false);
      setSid(Date.now());
      setQs(
        questionsFor(a)
          .slice(0, 8)
          .map((q) => ({ ...q, id: nid.current++ })),
      );
      setDl(deliverablesFor(t, a).map((d) => ({ ...d, id: nid.current++ })));
      setBusy(false);
      setTab("review");
      setRunId((x) => x + 1);
      setTimeout(() => out.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }, 600);
  }
  const flash = (k: string) => {
    setCopied(k);
    setTimeout(() => setCopied(""), 1800);
  };
  const briefText = () =>
    `PROJECT BRIEF${name ? " - " + name : ""}\n\n` +
    brief.map((b) => `${b.area.toUpperCase()}\n${b.text.trim() || "To be confirmed"}`).join("\n\n");
  const wa = () =>
    `Hi${name ? " " + name : ""}, thanks for the details. Before we start, a few quick questions so we build exactly what you want:\n\n` +
    qs
      .filter((q) => q.text.trim())
      .map((q, i) => `${i + 1}. ${q.text}`)
      .join("\n") +
    `\n\nOnce we have these, we will send you a written brief to approve.`;
  function download() {
    const u = URL.createObjectURL(new Blob([briefText()], { type: "text/plain" }));
    const l = document.createElement("a");
    l.href = u;
    l.download = "project-brief.txt";
    l.click();
    URL.revokeObjectURL(u);
  }
  const jump = (id: string) => {
    setActive(null);
    requestAnimationFrame(() => {
      setActive(id);
      document.getElementById("q-" + id)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };
  const shown = analysis?.points.filter((p) => p.status !== "Missing") ?? [];
  const fade = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -6 },
    transition: { duration: 0.25 },
  };
  return (
    <>
      <main className="wrap">
        <p className="mono step">Step 1 of 2</p>
        <h1>Paste what the client sent.</h1>
        <p className="sub">
          Paste the message. BriefReady separates what is settled from what is vague and from what nobody mentioned,
          then drafts the brief and the questions to send back.
        </p>
        {hist.length > 0 && (
          <div className="past">
            <span className="mono">Past requests, saved in this browser</span>
            {hist.map((h) => (
              <span className="pi" key={h.id}>
                <button className="link" onClick={() => restore(h)}>
                  {(h.name ? h.name + ": " : "") + (h.text || "").slice(0, 38)}...
                </button>
                <button className="x" aria-label="Forget this request" onClick={() => forget(h.id)}>
                  Forget
                </button>
              </span>
            ))}
          </div>
        )}
        <section className="input" aria-label="Client message">
          <div className="row">
            <label htmlFor="msg">Client message</label>
            <span className="samples">
              Try a sample:{" "}
              {SAMPLES.map((x) => (
                <button
                  key={x.label}
                  className="link"
                  onClick={() => {
                    setText(x.text);
                    run(x.text);
                  }}
                >
                  {x.label}
                </button>
              ))}
            </span>
          </div>
          <textarea
            id="msg"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            placeholder="Hi, I need a modern website quickly, not too expensive..."
          />
          <div className="row act">
            <button className="go" onClick={() => run()} disabled={busy}>
              {busy ? "Reading..." : <TextRoll>Analyse</TextRoll>}
            </button>
            {text && (
              <button
                className="link"
                onClick={() => {
                  setText("");
                  setAnalysis(null);
                }}
              >
                Clear
              </button>
            )}
            <span className="count" aria-live="polite">
              {hint || (text.trim() ? text.trim().split(/\s+/).length + " words" : "")}
            </span>
          </div>
          {busy && <div className="scan" aria-hidden="true" />}
        </section>
        {analysis && !busy && (
          <section className="results" ref={out} key={runId}>
            <div className="nums" role="status">
              <div className="n confirmed">
                <b>
                  <Count to={counts.Confirmed} />
                </b>
                <span>confirmed</span>
              </div>
              <div className="n unclear">
                <b>
                  <Count to={counts.Unclear} />
                </b>
                <span>unclear</span>
              </div>
              <div className="n missing">
                <b>
                  <Count to={counts.Missing} />
                </b>
                <span>never mentioned</span>
              </div>
            </div>
            <div className="tabs" role="tablist">
              {(
                [
                  ["review", "Review"],
                  ["brief", "Brief"],
                  ["questions", "Questions " + qs.length],
                  ["deliver", "Deliverables " + dl.length],
                  ["final", "Final brief"],
                ] as [Tab, string][]
              ).map(([k, l]) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={tab === k}
                  className={tab === k ? "on" : ""}
                  onClick={() => setTab(k)}
                >
                  <TextRoll>{l}</TextRoll>
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              {tab === "review" && (
                <motion.div key="review" className="rv" {...fade}>
                  <div className="rv-l">
                    <h2 className="sh">Original message</h2>
                    <p className="orig">
                      <Marked text={source} a={analysis} active={active} />
                    </p>
                  </div>
                  <div className="rv-r">
                    <ol className="notes">
                      {shown.map((p, i) => (
                        <motion.li
                          key={p.id}
                          className={p.status.toLowerCase()}
                          tabIndex={0}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.15 + i * SEQ, duration: 0.35 }}
                          onClick={() => jump(p.id)}
                          onKeyDown={(e) => e.key === "Enter" && jump(p.id)}
                        >
                          <span className="tag">{p.status}</span>
                          <span className="ar">{p.area}</span>
                          <q>{p.quote}</q>
                          <small>{p.reason}</small>
                        </motion.li>
                      ))}
                    </ol>
                    <motion.div
                      className="gone"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.3 + shown.length * SEQ }}
                    >
                      <h2>Nobody mentioned</h2>
                      <p>
                        {analysis.points
                          .filter((p) => p.status === "Missing")
                          .map((p) => p.area)
                          .join(", ") || "Everything important was covered."}
                      </p>
                    </motion.div>
                    <div className="pulled">
                      <h2>Pulled from the message</h2>
                      {extractFor(analysis).map((g) => (
                        <div className="pl" key={g.label}>
                          <span className="mono">{g.label}</span>
                          {g.quotes.length ? (
                            <ul>
                              {g.quotes.map((x, k) => (
                                <li key={k}>
                                  <q>{x.q}</q>
                                  <em className={x.status.toLowerCase()}>{x.status}</em>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="none">Not stated</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
              {tab === "brief" && (
                <motion.div key="brief" className="doc" {...fade}>
                  <h2>Project brief</h2>
                  <p className="hint">
                    Only what the client confirmed. Anything else says To be confirmed, so nothing is guessed. Edit
                    anything.
                  </p>
                  <input
                    aria-label="Client or project name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Client or project name"
                  />
                  {brief.map((b, i) => (
                    <motion.div
                      className="bf"
                      key={b.area}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <label htmlFor={"b" + i}>
                        {b.area}
                        {!b.text.trim() && <span className="todo">To be confirmed</span>}
                        <button
                          className="x"
                          aria-label={"Remove " + b.area}
                          onClick={() => setBrief(brief.filter((_, j) => j !== i))}
                        >
                          Remove
                        </button>
                      </label>
                      <textarea
                        id={"b" + i}
                        rows={2}
                        value={b.text}
                        placeholder="To be confirmed"
                        onChange={(e) => setBrief(brief.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
                      />
                    </motion.div>
                  ))}
                  <div className="row act">
                    <button
                      className="link"
                      onClick={() => setBrief([...brief, { area: "New section " + (brief.length + 1), text: "" }])}
                    >
                      Add a section
                    </button>
                    <button className="go" onClick={() => copy(briefText(), () => flash("b"))}>
                      {copied === "b" ? "Copied" : "Copy brief"}
                    </button>
                    <button className="link" onClick={download}>
                      Download .txt
                    </button>
                  </div>
                </motion.div>
              )}
              {tab === "questions" && (
                <motion.div key="questions" className="doc" {...fade}>
                  <h2>Send these back</h2>
                  <p className="hint">Biggest gaps first. Edit the wording, remove any, or add your own.</p>
                  <ol className="qs">
                    {qs.map((q, i) => (
                      <motion.li
                        key={q.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.07 }}
                      >
                        <span className="qn">{i + 1}</span>
                        <div className="ed">
                          <textarea
                            aria-label={"Question " + (i + 1)}
                            rows={2}
                            value={q.text}
                            onChange={(e) => setQs(qs.map((x) => (x.id === q.id ? { ...x, text: e.target.value } : x)))}
                          />
                          <small>{q.why ? q.priority + " priority. " + q.why + "." : ""}</small>
                        </div>
                        <button
                          className="x"
                          aria-label="Remove question"
                          onClick={() => setQs(qs.filter((x) => x.id !== q.id))}
                        >
                          Remove
                        </button>
                      </motion.li>
                    ))}
                  </ol>
                  <div className="row act">
                    <button
                      className="link"
                      onClick={() =>
                        setQs([...qs, { id: nid.current++, area: "Added", priority: "Medium", text: "", why: "" }])
                      }
                    >
                      Add a question
                    </button>
                  </div>
                  <div className="row act">
                    <button className="go" onClick={() => copy(wa(), () => flash("q"))}>
                      {copied === "q" ? "Copied" : "Copy as WhatsApp message"}
                    </button>
                    <a
                      className="link"
                      href={"https://wa.me/?text=" + encodeURIComponent(wa())}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open in WhatsApp
                    </a>
                  </div>
                </motion.div>
              )}
              {tab === "deliver" && (
                <motion.div key="deliver" className="doc" {...fade}>
                  <h2>Deliverables checklist</h2>
                  <p className="hint">
                    What the final work should include, taken from the client message. Edit any line, remove what does
                    not apply, add your own, and tick items off as you hand them over.
                  </p>
                  <ul className="dl">
                    {dl.map((d, i) => (
                      <motion.li
                        key={d.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04 }}
                      >
                        <div className="dr">
                          <input
                            type="checkbox"
                            aria-label={"Done: " + d.label}
                            checked={!!done[d.id]}
                            onChange={(e) => setDone({ ...done, [d.id]: e.target.checked })}
                          />
                          <input
                            type="text"
                            className={done[d.id] ? "dt on" : "dt"}
                            aria-label={"Deliverable " + (i + 1)}
                            value={d.label}
                            placeholder="Describe the deliverable"
                            onChange={(e) =>
                              setDl(dl.map((x) => (x.id === d.id ? { ...x, label: e.target.value } : x)))
                            }
                          />
                          <button
                            className="x"
                            aria-label="Remove deliverable"
                            onClick={() => setDl(dl.filter((x) => x.id !== d.id))}
                          >
                            Remove
                          </button>
                        </div>
                        <small>
                          {d.ok ? "Confirmed. " : "To be confirmed. "}
                          {d.src}
                        </small>
                      </motion.li>
                    ))}
                  </ul>
                  <div className="row act">
                    <button
                      className="link"
                      onClick={() => setDl([...dl, { id: nid.current++, label: "", src: "Added by you", ok: true }])}
                    >
                      Add a deliverable
                    </button>
                  </div>
                  <div className="row act">
                    <button className="go" onClick={() => copy(delivText(), () => flash("d"))}>
                      {copied === "d" ? "Copied" : "Copy checklist"}
                    </button>
                  </div>
                </motion.div>
              )}
              {tab === "final" && (
                <motion.div key="final" className="doc" {...fade}>
                  <h2>Answers and final brief</h2>
                  <p className="hint">
                    Send the questions, then paste each answer from the client here. The final brief is built from the
                    original request plus every answer. Anything still unknown says To be confirmed.
                  </p>
                  <div className="thread">
                    <div className="msg you">
                      <span className="mono">You sent the client</span>
                      <p>{wa()}</p>
                    </div>
                    {replies.map((r, i) => (
                      <div className="msg client" key={i}>
                        <span className="mono">Client reply {i + 1}</span>
                        <textarea
                          aria-label={"Client reply " + (i + 1)}
                          rows={3}
                          value={r}
                          onChange={(e) => setReplies(replies.map((x, j) => (j === i ? e.target.value : x)))}
                        />
                        <button
                          className="x"
                          onClick={() => {
                            const n = replies.filter((_, j) => j !== i);
                            setReplies(n);
                            setFin(finalFor(source, n));
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <div className="msg client">
                      <span className="mono">Paste the client's answer</span>
                      <textarea
                        id="ans"
                        aria-label="Paste the client's answer"
                        rows={4}
                        value={draft}
                        placeholder="Paste what the client wrote back..."
                        onChange={(e) => setDraft(e.target.value)}
                      />
                      <div className="row act">
                        <button className="go" onClick={addReply} disabled={!draft.trim()}>
                          Add answer and build brief
                        </button>
                        {!fin && (
                          <button className="link" onClick={() => setFin(finalFor(source, replies))}>
                            Build from the request only
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  {fin && (
                    <article className="fdoc" id="fdoc">
                      <p className="mono">Project brief</p>
                      <input
                        className="ftitle"
                        aria-label="Brief title, click to edit"
                        value={ftitle ?? (name.trim() || suggestTitle(source))}
                        onChange={(e) => setFtitle(e.target.value)}
                        placeholder="Brief title"
                      />
                      {fin.map((b, i) => (
                        <section className="fs" key={b.area + i}>
                          <h3>{b.area}</h3>
                          {editFin ? (
                            <textarea
                              aria-label={"Edit " + b.area}
                              rows={Math.max(3, b.text.split("\n").length + 1)}
                              value={b.text}
                              placeholder="To be confirmed"
                              onChange={(e) =>
                                setFin(fin.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))
                              }
                            />
                          ) : b.text.trim() ? (
                            <ul>
                              {b.text
                                .split("\n")
                                .filter((l) => l.trim())
                                .map((l, k) => {
                                  const t = l.replace(/^\s*-\s*/, "");
                                  return (
                                    <li key={k} className={/To be confirmed/.test(t) ? "tbc" : ""}>
                                      {t}
                                    </li>
                                  );
                                })}
                            </ul>
                          ) : (
                            <p className="tbc">To be confirmed</p>
                          )}
                        </section>
                      ))}
                      <div className="row act noprint">
                        <button className="go" onClick={downloadFin}>
                          Download .txt
                        </button>
                        <button className="go" onClick={() => window.print()}>
                          Save as PDF
                        </button>
                        <button className="link" onClick={() => copy(finText(), () => flash("f"))}>
                          {copied === "f" ? "Copied" : "Copy"}
                        </button>
                        <button className="link" onClick={() => setEditFin(!editFin)}>
                          {editFin ? "Done editing" : "Edit the brief"}
                        </button>
                        <button
                          className="link"
                          onClick={() => {
                            if (
                              confirm(
                                "Rebuild from the request and answers? Your edits to this brief will be replaced.",
                              )
                            )
                              setFin(finalFor(source, replies));
                          }}
                        >
                          Rebuild
                        </button>
                      </div>
                    </article>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        )}
        {analysis && !busy && text.trim() && <AiPanel text={text} />}
      </main>
    </>
  );
}
function AiPanel({ text }: { text: string }) {
  const [st, setSt] = useState<"idle" | "busy" | "done" | "err">("idle");
  const [res, setRes] = useState<any>(null);
  const sharpen = useServerFn(sharpenQuestions);
  useEffect(() => {
    setSt("idle");
    setRes(null);
  }, [text]);
  const [why, setWhy] = useState("");
  const ask = async () => {
    setSt("busy");
    setWhy("");
    let last = "";
    for (let k = 0; k < 3; k++) {
      try {
        const r = await sharpen({ data: { text } });
        const j = r?.result;
        if (j && Array.isArray(j.questions)) {
          setRes(j);
          setSt("done");
          return;
        }
        last = r?.error ? "AI error" : "unexpected reply";
        break;
      } catch (e) {
        last = "no connection";
      }
      await new Promise((res) => setTimeout(res, 1800));
    }
    setWhy(last);
    setSt("err");
  };
  return (
    <section className="ai" aria-label="AI second opinion">
      <h2 className="sh">AI second opinion</h2>
      <p className="hint">
        Optional. This sends the message above to an AI service. The result above is already complete without it.
      </p>
      {st !== "done" && (
        <button className="go" onClick={ask} disabled={st === "busy"}>
          {st === "busy" ? "Asking..." : "Ask the AI to sharpen the questions"}
        </button>
      )}
      {st === "err" && (
        <p className="hint">
          The AI could not answer right now{why ? " (" + why + ")" : ""}. Everything above still works. Try once more in
          a few seconds.
        </p>
      )}
      {st === "done" && res && (
        <div>
          {res.summary && <p className="lead">{String(res.summary)}</p>}
          <ol className="qs">
            {res.questions.slice(0, 10).map((q: any, i: number) => (
              <li key={i}>
                <b>{String(q.question || q.text || "")}</b>
                {q.why && <span className="why">{String(q.why)}</span>}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
const STEPS = [
  ["Paste", "Copy the client message from WhatsApp, email or a form. Nothing else to fill in."],
  [
    "Read",
    'Every sentence is marked as confirmed, unclear or missing. Vague words like "modern" and "ASAP" are underlined with the question to ask.',
  ],
  [
    "Send",
    "You get a brief written only from what was confirmed, and a ready list of questions to send back in one message.",
  ],
];
const HOME_MSG =
  "We want a modern website for our clothing brand. We need it ASAP. Budget is around 25k. Our customers are college students in Kolkata.";
const CUBES = [
  { x: 58, y: 6, s: 64, sp: 0.35, c: "cy", d: 26, b: 0 },
  { x: 76, y: 14, s: 170, sp: 0.12, c: "cw", d: 40, b: 0 },
  { x: 90, y: 3, s: 80, sp: 0.5, c: "cy", d: 22, b: 0 },
  { x: 84, y: 56, s: 120, sp: 0.8, c: "ck", d: 34, b: 5, m: 1 },
  { x: 66, y: 44, s: 90, sp: 0.3, c: "cy", d: 30, b: 0 },
  { x: 48, y: 74, s: 60, sp: 0.6, c: "cw", d: 24, b: 0 },
  { x: 92, y: 88, s: 190, sp: 1, c: "cw", d: 46, b: 7, m: 1 },
  { x: 4, y: 82, s: 74, sp: 0.45, c: "ck", d: 28, b: 2, m: 1 },
  { x: 30, y: 30, s: 46, sp: 0.7, c: "cy", d: 20, b: 3, m: 1 },
];
const FACES = [
  "rotateY(0deg) translateZ(calc(var(--s) / 2))",
  "rotateY(180deg) translateZ(calc(var(--s) / 2))",
  "rotateY(90deg) translateZ(calc(var(--s) / 2))",
  "rotateY(-90deg) translateZ(calc(var(--s) / 2))",
  "rotateX(90deg) translateZ(calc(var(--s) / 2))",
  "rotateX(-90deg) translateZ(calc(var(--s) / 2))",
];
function Scene() {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const draw = () => {
      raf = 0;
      const y = window.scrollY;
      CUBES.forEach((c, i) => {
        const el = refs.current[i];
        if (!el) return;
        const ty = Math.sin(y * 0.004 * c.sp + i * 1.7) * 160 * c.sp - y * 0.06 * c.sp;
        el.style.transform = "translate3d(0," + ty.toFixed(1) + "px,0) rotate(" + (y * 0.02 * c.sp).toFixed(1) + "deg)";
      });
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div className="scene" aria-hidden="true">
      {CUBES.map((c, i) => (
        <div
          key={i}
          className={"cwrap" + (c.m ? " hide-sm" : "")}
          style={{
            left: c.x + "vw",
            top: c.y + "vh",
            width: c.s,
            height: c.s,
            filter: c.b ? "blur(" + c.b + "px)" : undefined,
          }}
        >
          <div
            ref={(el) => {
              refs.current[i] = el;
            }}
            className="mover"
          >
            <div
              className={"cube " + c.c}
              style={{ animationDuration: c.d + "s", animationDelay: "-" + i * 4 + "s", ["--s" as any]: c.s + "px" }}
            >
              {FACES.map((t, k) => (
                <i key={k} className={"face f" + (k >> 1)} style={{ transform: t }} />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
function Circled({ children }: { children: React.ReactNode }) {
  return (
    <span className="circ">
      {children}
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
        <motion.path
          d="M6 22 C 4 6, 60 -2, 92 8 C 104 16, 88 38, 46 36 C 14 34, -2 22, 14 10"
          fill="none"
          stroke="#20201E"
          strokeWidth="1.6"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.5, ease: "easeInOut" }}
        />
      </svg>
    </span>
  );
}
function HomeMessage({ a }: { a: Analysis }) {
  const out: React.ReactNode[] = [];
  let at = 0;
  a.vague.forEach((v, i) => {
    if (v.start < at) return;
    out.push(HOME_MSG.slice(at, v.start));
    out.push(<Circled key={i}>{HOME_MSG.slice(v.start, v.end)}</Circled>);
    at = v.end;
  });
  out.push(HOME_MSG.slice(at));
  return <>{out}</>;
}
function Home({ go }: { go: (auto: boolean) => void }) {
  const a = useMemo(() => analyse(HOME_MSG), []);
  const qs = useMemo(() => questionsFor(a), [a]);
  const settled =
    a.points
      .filter((p) => p.status === "Confirmed")
      .map((p) => p.area)
      .join(", ") || "Nothing firm yet";
  const vague = a.vague.map((v) => v.word).join(", ") || "None";
  const missing =
    a.points
      .filter((p) => p.status === "Missing")
      .map((p) => p.area)
      .join(", ") || "Nothing";
  const rows: [string, string][] = [
    ["Settled", settled],
    ["Vague", vague],
    ["Nobody said", missing],
    [
      "Send back",
      qs
        .slice(0, 2)
        .map((q) => q.text)
        .join(" "),
    ],
  ];
  return (
    <main className="home">
      <section className="hero hwrap">
        <p className="mono eyebrow">For freelancers and small studios</p>
        <h1 className="hero-h">
          <span className="strike">Vague</span> client message in. <span className="hl">Clear brief out.</span>
        </h1>
        <p className="hero-p">
          Paste what the client sent. BriefReady marks what is settled, what is vague and what nobody said, then writes
          the brief and the questions to send back.
        </p>
        <div className="row act">
          <button className="go big" onClick={() => go(false)}>
            <TextRoll>Start with a client message</TextRoll>
          </button>
          <button className="link" onClick={() => go(true)}>
            See an example
          </button>
        </div>
        <p className="mono scrollhint">Scroll</p>
      </section>
      <section className="hwrap block" id="how">
        <p className="mono eyebrow">How it works</p>
        <ol className="steps">
          {STEPS.map(([t, d], i) => (
            <motion.li
              key={t}
              initial={{ opacity: 0, x: 60 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6, delay: i * 0.08 }}
            >
              <span className="bignum">0{i + 1}</span>
              <div>
                <h2>{t}</h2>
                <p>{d}</p>
              </div>
            </motion.li>
          ))}
        </ol>
      </section>
      <section className="hwrap block ex" id="example">
        <div className="ex-l">
          <p className="mono eyebrow">A real example</p>
          <h2 className="ex-h">Here is your brief.</h2>
          <motion.div
            className="paper"
            initial={{ opacity: 0, rotate: -6, y: 30 }}
            whileInView={{ opacity: 1, rotate: -2.2, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7 }}
          >
            <p>
              <HomeMessage a={a} />
            </p>
          </motion.div>
          <p className="note-hand">any message, any mess</p>
        </div>
        <div className="ex-r">
          {rows.map(([k, v], i) => (
            <motion.div
              className="xrow"
              key={k}
              initial={{ opacity: 0, x: 90 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55, delay: 0.25 + i * 0.12 }}
            >
              <span className="mono">{k}</span>
              <p>{v}</p>
            </motion.div>
          ))}
        </div>
      </section>
      <section className="hwrap block end">
        <h2 className="end-h">Stop guessing what "modern" means.</h2>
        <p className="hero-p">
          The analysis runs in your browser. An optional AI step sends the text out only if you press its button.
        </p>
        <div className="row act">
          <button className="go big" onClick={() => go(false)}>
            <TextRoll>Try it now</TextRoll>
          </button>
        </div>
      </section>
    </main>
  );
}
const FAV =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAACXBIWXMAAAAAAAAAAQCEeRdzAAADZElEQVR4nO1WS0/UUBjt7WvaGQbKwGiCPARNcAcu1BgXPpbqFuMfwIUbJSSoiIk7AxJNxGiQjYnGhQaV+FoaFBeIEB5BQzBmJLrwmWFgOtPePjydCoGZDhQSEhfeVXvb75zvdb57SU3NVmYjF7+h6P8J/m0ClmUJIbZtr2xvZ9Z6CFRVNQyTkBXhCREFUZIClmXlo/EmgMHO+jqlWDENk8lDgl2d0pmZmVhsJhQKchznyeFBgOSkUunzrWf37jtAtTlYupRL7ZE9/IbNRCLR+/Bxe0enaZqeHN4RwOl0Om0ZyJMKIOwEZZnjedce6Lquu58kSWo8cTIQEFvOtIbDYb8EDgrLunV2CYaGR5LJJJd5Nkyzprq6vHwLaOC4Ov/76JHDXddvfP/+QxCELA5fbQqalpZz4xMTwWAQ5jrVKysqXjzrUxTFMAwkyg0FD7m2fnWgKEWlpaWyLONZ07TKyopAIABnAVqoRMfH3n358lUUxTWkaNF5JtPsXdeuUkqJ80oAGo1GZVnCDnwfGx1qu3BR12kwKOcGsQrBYodWVVUyLNrJdZBQTUMX8DyPwty5e29wcCgcLlhPihYDnpqa1nSNJU6RTcssKiwsKytDkZG0zs4re3bvampukTJJWxsBs9CXp5qaJyffo8hwE69onp7um4cO7k/MzSXiPxuONdx/0Dsw8KagIDsOv0VOp9JJVWUyigMBdZa+ROT29m01L1/2kxzZ+y3y5Y5LyQXRwf1IpHhHbe38/DzUCyrIf3Y2AdnkAuQlsACDSYRZxDlZqq+vA/qikvEtlUq5/iqR0o/TU/2vXodCIb9dBCDonhMKiiM8Q7jM1jJLjA1RgiZsk9LhobeYE/F43K3Q6gRAx2zpvtXz5OkzJDo3rZl//k6kWOzz8MgI9IyBapr+2tTRp8096nsOMwd9heOEMJACHOd4Ka2ZAu+vBsCMRriyTZF8J0G2N+grRxxcPGHkngjLCABomkwoyN5ur95cIlBq+6Bw0iUI5Nsvevz0p6Rq4fhYSpMdgc3YwCwu5EsUXqeWZwFygxAFVqeOoe0kdJkJv/xXHGckrVuNbTGRJ5bN+AjAgYQAdMOGIcyzspQdAXG0yox+UFe7TmQvhCoHPJTmrYOQzK4NPrO8hmneW8U68L3Xht/s/gDWjr2ArhxgNQAAAABJRU5ErkJggg==";
function Footer({ go, jump }: { go: (a: boolean) => void; jump: (id: string) => void }) {
  return (
    <footer className="ft">
      <div className="ft-in">
        <motion.h2
          className="ft-big"
          initial={{ y: 70, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
        >
          <span className="ft-strike">Vague</span> in. <span className="ft-hl">Clear</span> out.
        </motion.h2>
        <div className="ft-row">
          <motion.button className="ft-cta" whileHover={{ y: -4 }} whileTap={{ y: 0 }} onClick={() => go(false)}>
            Start with a client message
          </motion.button>
          <nav className="ft-nav mono" aria-label="Footer">
            <button onClick={() => jump("how")}>How it works</button>
            <button onClick={() => jump("example")}>Example</button>
            <button onClick={() => go(false)}>Start</button>
            <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Back to top</button>
          </nav>
        </div>
        <div className="ft-bar mono">
          <span>BriefReady</span>
          <span>Paste. Read. Send.</span>
        </div>
      </div>
    </footer>
  );
}
function App() {
  const [view, setView] = useState<"home" | "tool">("home");
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href =
      "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Caveat:wght@600&family=JetBrains+Mono:wght@400;600&family=Instrument+Sans:wght@400;600&display=swap";
    document.head.appendChild(l);
    document.querySelectorAll('link[rel~="icon"]').forEach((n) => n.remove());
    const ic = document.createElement("link");
    ic.rel = "icon";
    ic.type = "image/png";
    ic.href = FAV;
    document.head.appendChild(ic);
    setView(location.hash === "#/tool" ? "tool" : "home");
    const f = () => setView(location.hash === "#/tool" ? "tool" : "home");
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  const go = (a: boolean) => {
    setAuto(a);
    location.hash = "#/tool";
    window.scrollTo(0, 0);
  };
  const jump = (id: string) => {
    const doit = () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    if (view !== "home") {
      location.hash = "#/";
      setTimeout(doit, 80);
    } else doit();
  };
  return (
    <div className="page">
      <Scene />
      <header className="top">
        <a className="logo mono" href="#/">
          BRIEFREADY
        </a>
        <nav className="mono">
          <button onClick={() => jump("how")}>How it works</button>
          <button onClick={() => jump("example")}>Example</button>
          <button onClick={() => go(false)} className={view === "tool" ? "cur" : ""}>
            Start
          </button>
        </nav>
      </header>
      {view === "home" ? <Home go={go} /> : <Tool auto={auto} key={String(auto)} />}
      <Footer go={go} jump={jump} />
    </div>
  );
}
const CSS = `
.ai{margin-top:56px;padding-top:26px;border-top:1px solid var(--line)}
.ai .why{display:block;font-weight:400;opacity:.7;font-size:15px}
:root{--ink:#222220;--paper:#F5F3ED;--panel:#FBFAF6;--line:#D9D5C8;--green:#C9E85A;--gtint:#E3EFB4;--atint:#F2DFA6;--amber:#8A5E00;--moss:#4F6A10;--terra:#A8503A;--head:'Archivo Black',sans-serif;--body:'Instrument Sans',sans-serif}
*{box-sizing:border-box}
html,body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--body);font-size:17px;line-height:1.55}
.wrap{max-width:780px;margin:0 auto;padding:0 22px}
.top{max-width:780px;margin:0 auto;padding:14px 22px;display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid var(--line);gap:12px}
.logo{font-family:var(--head);font-size:17px;letter-spacing:-.02em}
.tagline{font-size:13px;opacity:.6}
h1{font-family:var(--head);font-weight:400;font-size:clamp(30px,5vw,46px);line-height:1.05;letter-spacing:-.025em;margin:48px 0 14px}
.sub{max-width:34em;margin:0 0 30px;opacity:.85}
.input{position:relative;border:1px solid var(--ink);background:var(--panel);padding:18px 18px 16px;overflow:hidden}
label{font-weight:600}
.row{display:flex;align-items:center;gap:16px;flex-wrap:wrap;justify-content:space-between}
.act{justify-content:flex-start;margin-top:14px}
textarea,input{width:100%;font:inherit;color:var(--ink);background:transparent;border:0;border-bottom:1px solid var(--ink);padding:10px 0;margin-top:8px;resize:vertical;border-radius:0}
textarea{font-size:18px}
textarea:focus,input:focus,button:focus-visible,a:focus-visible,li:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
.go{font:inherit;font-weight:600;background:var(--ink);color:var(--paper);border:0;padding:11px 24px;cursor:pointer;border-radius:0}
.go:hover{background:#3a3a36}.go:disabled{opacity:.6;cursor:wait}
.link{font:inherit;font-weight:600;background:none;border:0;padding:0;text-decoration:underline;text-underline-offset:4px;cursor:pointer;color:var(--ink)}
.count{margin-left:auto;font-size:14px;opacity:.65}
.scan{position:absolute;left:0;bottom:0;height:3px;width:30%;background:var(--green);animation:scan .9s ease-in-out infinite}
@keyframes scan{from{transform:translateX(-100%)}to{transform:translateX(340%)}}
.results{margin-top:44px;scroll-margin-top:12px}
.nums{display:flex;gap:clamp(24px,6vw,56px);flex-wrap:wrap}
.n b{display:block;font-family:var(--head);font-weight:400;font-size:clamp(44px,8vw,68px);line-height:1;letter-spacing:-.03em}
.n span{display:inline-block;margin-top:6px;padding-bottom:2px;border-bottom:4px solid;font-weight:600;font-size:15px}
.n.confirmed span{border-color:var(--green)}.n.unclear span{border-color:#E8B93F}.n.missing span{border-color:#D98E78}
.tabs{display:flex;gap:26px;margin:34px 0 22px;border-bottom:1px solid var(--line);overflow-x:auto}
.tabs button{font:inherit;font-weight:600;background:none;border:0;border-bottom:3px solid transparent;padding:0 0 9px;cursor:pointer;color:var(--ink);opacity:.5;white-space:nowrap;transition:opacity .2s}
.tabs button:hover{opacity:.85}.tabs button.on{opacity:1;border-color:var(--ink)}
.orig{font-size:clamp(19px,2.6vw,23px);line-height:1.85;margin:0 0 30px}
mark{background-color:transparent;color:var(--ink);border-radius:0;padding:.05em 0;background-repeat:no-repeat;background-size:0 100%;background-position:left;
-webkit-box-decoration-break:clone;box-decoration-break:clone;animation:sweep .55s ease-out forwards;animation-delay:calc(var(--i) * .28s + .1s)}
mark.confirmed{background-image:linear-gradient(var(--gtint),var(--gtint))}
mark.unclear{background-image:linear-gradient(var(--atint),var(--atint))}
@keyframes sweep{to{background-size:100% 100%}}
mark.pulse{animation:sweep 0s forwards,pulse 1s ease-out}
@keyframes pulse{0%{outline:3px solid var(--ink);outline-offset:3px}100%{outline:3px solid transparent;outline-offset:6px}}
u{text-decoration:underline wavy var(--terra);text-underline-offset:5px;cursor:help}
.notes{list-style:none;margin:0;padding:0}
.notes li{padding:15px 0;border-top:1px solid var(--line);cursor:pointer;display:grid;grid-template-columns:96px 1fr;column-gap:16px}
.notes li:hover{background:#00000008}
.tag{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;grid-row:span 3;padding-top:3px}
.confirmed .tag{color:var(--moss)}.unclear .tag{color:var(--amber)}
.ar{font-weight:700}
q{font-style:italic;quotes:'"' '"';margin:1px 0}
small{display:block;opacity:.7;font-size:14.5px}
.gone{margin-top:26px;padding:16px 18px;border:1px solid var(--terra)}
.gone h2{color:var(--terra);margin:0 0 4px;font-size:18px}.gone p{margin:0}
h2{font-family:var(--head);font-weight:400;font-size:22px;letter-spacing:-.02em;margin:0 0 6px}
.hint{margin:0 0 18px;opacity:.75}
.bf{margin-top:16px}.bf label{font-size:12px;text-transform:uppercase;letter-spacing:.08em;font-weight:700}
.bf textarea{margin-top:2px}
.todo{color:var(--terra);margin-left:10px;text-transform:none;letter-spacing:0;font-weight:600}
.qs{list-style:none;margin:0 0 6px;padding:0}
.qs li{display:flex;gap:16px;padding:14px 0;border-top:1px solid var(--line)}
.qn{font-family:var(--head);font-size:26px;line-height:1;width:34px;color:var(--terra)}
.qs b{display:block}
footer{padding:60px 22px 28px;font-size:13px;opacity:.6}
@media(max-width:560px){.notes li{grid-template-columns:1fr}.tag{grid-row:auto;padding:0 0 3px}.tagline{display:none}h1{margin-top:32px}}
@media(prefers-reduced-motion:reduce){mark{animation:none;background-size:100% 100%}.scan{animation:none}*{transition:none!important}}
.roll{position:relative;display:inline-block;overflow:hidden;line-height:1.2;vertical-align:bottom}
.roll .r2{position:absolute;inset:0}
.rc{display:inline-block}
.top nav{display:flex;gap:20px;font-size:15px;font-weight:600}
.top a{color:var(--ink);text-decoration:none;opacity:.55}.top a.cur,.top a:hover,.top a.logo{opacity:1}
.eyebrow{font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;margin:56px 0 0;opacity:.6}
.intro h1{margin-top:12px;max-width:15em}
.big{padding:14px 28px;font-size:18px}
.sect{margin-top:70px;padding-top:26px;border-top:1px solid var(--line)}
.sh{font-size:24px;margin-bottom:6px}
.lead{margin:0 0 20px;opacity:.8}.lead.wide{max-width:36em;opacity:.9}
.ba{border:1px solid var(--ink);background:var(--panel);padding:20px}
.label{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;opacity:.6;margin-bottom:6px}
.orig.small{font-size:19px;margin:0 0 22px}
.qs.compact li:first-child{border-top:0}
.how{list-style:none;margin:0;padding:0}
.how li{display:flex;gap:18px;padding:16px 0;border-top:1px solid var(--line)}
.how li:first-child{border-top:0}
.how b{display:block;font-size:19px}.how p{margin:2px 0 0;opacity:.8;max-width:34em}
.home footer,.page>footer{margin-top:20px}
.samples{font-size:14px;display:flex;gap:6px 14px;flex-wrap:wrap;align-items:baseline}.samples .link{font-size:14px}
:root{--head:'Archivo',sans-serif;--paper:#EAE7DF;--panel:#F3F1EA;--line:#CFCABB;--ink:#20201E;--yel:#E9CD4B;--mono:'JetBrains Mono',monospace}
html,body{background:var(--paper)}
body::after{content:'';position:fixed;inset:0;pointer-events:none;z-index:50;opacity:.09;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")}
.page{position:relative;z-index:1;overflow-x:clip}
.mono{font-family:var(--mono);text-transform:uppercase;letter-spacing:.08em;font-size:12px;font-weight:600}
h1,h2,.logo,.n b,.qn,.bignum{font-family:var(--head);font-stretch:125%;font-weight:850}
.top{max-width:none;padding:22px clamp(20px,4vw,56px);border-bottom:0}
.top .logo{font-stretch:100%;font-weight:600;color:var(--ink);text-decoration:none;opacity:1}
.top nav{gap:28px;font-size:12px}
.top nav button{font:inherit;letter-spacing:inherit;text-transform:inherit;background:none;border:0;padding:0;color:var(--ink);opacity:.7;cursor:pointer}
.top nav button:hover,.top nav button.cur{opacity:1}
.scene{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}
.cwrap{position:absolute;perspective:700px}
.mover{width:100%;height:100%;will-change:transform}
.cube{position:relative;width:var(--s);height:var(--s);transform-style:preserve-3d;animation:spin linear infinite}
.face{position:absolute;inset:0;border:1px solid var(--ink);backface-visibility:visible}
.cube.cw{--a:#F3F1EA;--b:#E3DFD3;--c:#F8F6F0}
.cube.cy{--a:#FFB401;--b:#F3F1EA;--c:#D9BC36}
.cube.ck{--a:#20201E;--b:#F3F1EA;--c:#3A3A36}
.face.f0{background:var(--a)}.face.f1{background:var(--b)}.face.f2{background:var(--c)}
@keyframes spin{from{transform:rotateX(-20deg) rotateY(0deg) rotateZ(0deg)}to{transform:rotateX(340deg) rotateY(360deg) rotateZ(120deg)}}
.hwrap{max-width:1240px;margin:0 auto;padding:0 clamp(20px,4vw,56px)}
.hero{min-height:84vh;display:flex;flex-direction:column;justify-content:center;padding-top:30px;padding-bottom:60px;position:relative}
.eyebrow{margin:0 0 18px;opacity:.75}
.hero-h{font-size:clamp(40px,8.6vw,118px);line-height:.98;letter-spacing:-.035em;margin:0 0 30px;max-width:11em}
.hero-p{max-width:30em;font-size:clamp(17px,1.5vw,21px);margin:0 0 6px;opacity:.9}
.strike{position:relative;display:inline-block;animation:fadeg 1s .5s forwards}
.strike::after{content:'';position:absolute;left:-4%;right:-3%;top:54%;height:.1em;background:var(--ink);border-radius:.1em;transform-origin:left;transform:rotate(-2deg) scaleX(0);animation:strike .6s .5s cubic-bezier(.6,0,.2,1) forwards}
@keyframes strike{to{transform:rotate(-2deg) scaleX(1)}}
@keyframes fadeg{to{color:#8E8D86}}
.hl{background:linear-gradient(#FFB401,#FFB401) no-repeat 0 90%/0 .32em;-webkit-box-decoration-break:clone;box-decoration-break:clone;animation:hl .8s 1.2s ease-out forwards}
@keyframes hl{to{background-size:100% .32em}}
.scrollhint{position:absolute;bottom:18px;left:clamp(20px,4vw,56px);opacity:.5}
.scrollhint::after{content:'';display:block;width:1px;height:34px;background:var(--ink);margin-top:8px;animation:drip 1.8s ease-in-out infinite;transform-origin:top}
@keyframes drip{0%{transform:scaleY(0)}60%{transform:scaleY(1)}100%{transform:scaleY(1);opacity:0}}
.go.big{padding:16px 30px;font-size:18px}
.block{padding-top:clamp(60px,10vw,130px);padding-bottom:20px}
.steps{list-style:none;margin:0;padding:0}
.steps li{display:grid;grid-template-columns:clamp(70px,12vw,160px) 1fr;align-items:baseline;gap:20px;padding:26px 0;border-top:1px solid var(--ink)}
.steps li:nth-child(2){padding-left:clamp(0px,8vw,120px)}.steps li:nth-child(3){padding-left:clamp(0px,16vw,240px)}
.bignum{font-size:clamp(44px,8vw,110px);line-height:.9;color:var(--ink)}
.steps h2{font-size:clamp(24px,3.4vw,44px);margin:0 0 6px}.steps p{margin:0;max-width:30em;opacity:.85}
.ex{display:grid;grid-template-columns:1fr 1.1fr;gap:clamp(30px,6vw,90px);align-items:start}
.ex-h{font-size:clamp(34px,5.4vw,72px);line-height:1;letter-spacing:-.03em;margin:0 0 40px}
.paper{background:#DDD9CC;padding:24px 28px;font-size:clamp(17px,1.5vw,20px);line-height:1.9;max-width:30em}
.paper p{margin:0}
.circ{position:relative;display:inline-block}
.circ svg{position:absolute;left:-10%;top:-22%;width:120%;height:150%;overflow:visible;pointer-events:none}
.note-hand{font-family:'Caveat',cursive;font-size:30px;margin:26px 0 0 40px;transform:rotate(-4deg);font-weight:600}
.ex-r{padding-top:clamp(0px,6vw,90px)}
.xrow{border-top:1px solid var(--ink);padding:14px 0 22px}
.xrow .mono{opacity:.65;font-size:11px}
.xrow p{margin:6px 0 0;font-size:clamp(19px,2.2vw,28px);line-height:1.25;font-weight:600}
.end{padding-bottom:40px}
.end-h{font-size:clamp(32px,5.6vw,76px);line-height:1;letter-spacing:-.03em;margin:0 0 20px;max-width:12em}
.step{margin:50px 0 0;opacity:.7}
.input{background:var(--panel);transform:rotate(-.45deg);padding:22px 24px 18px}
.gone{border:0;border-top:2px solid var(--terra);padding:18px 0 0}
.wrap h1{font-size:clamp(34px,5.6vw,68px);line-height:1;margin:10px 0 18px}
footer{opacity:.6;font-size:11px}
.page>footer{position:relative}
@media(max-width:760px){.ex{grid-template-columns:1fr}.hide-sm{display:none}.top nav{gap:16px}.top nav button:first-child{display:none}.hero{min-height:78vh}}
@media(prefers-reduced-motion:reduce){.cube{animation:none}.strike::after{animation:none;transform:rotate(-2deg) scaleX(1)}.strike{animation:none;color:#8E8D86}.hl{animation:none;background-size:100% .32em}.scrollhint::after{animation:none}}
.page{position:relative;isolation:isolate}.page>*:not(.scene){position:relative;z-index:1}
.page>footer a{color:var(--ink)}
.page>.top{position:relative}
.dl{list-style:none;padding:0;margin:18px 0 0}
.dl li{border-top:1px solid var(--line);padding:14px 0}
.dl input[type=checkbox]{appearance:none;-webkit-appearance:none;width:22px;height:22px;flex:none;margin-top:3px;border:2px solid var(--ink);background:transparent;cursor:pointer;display:grid;place-content:center}
.dl input[type=checkbox]:checked{background:#E8CC4F}
.dl input[type=checkbox]:checked::after{content:"";width:6px;height:11px;border:solid var(--ink);border-width:0 2px 2px 0;transform:rotate(45deg) translate(-1px,-1px)}
.dl .ck.on{text-decoration:line-through;color:#8E8D86}
.dl small{display:block;margin:4px 0 0 36px;color:#6F6E68;font-size:13px}
.x{background:none;border:0;border-bottom:1px solid currentColor;color:#6F6E68;font:inherit;font-size:13px;padding:0;margin-left:auto;cursor:pointer}
.qs li{display:flex;gap:14px;align-items:flex-start}
.qs .ed{flex:1}
.qs .ed textarea,.dl .dt{width:100%;font:inherit;font-size:18px;color:var(--ink);background:transparent;border:0;border-bottom:1px dashed var(--line);padding:2px 0;resize:vertical;outline:none}
.qs .ed textarea:focus,.dl .dt:focus{border-bottom:1px solid var(--ink)}
.dl .dr{display:flex;gap:14px;align-items:flex-start}
.dl .dt.on{text-decoration:line-through;color:#8E8D86}
.bf label{display:flex;align-items:baseline;gap:10px}
.rv{display:grid;grid-template-columns:1fr;gap:28px;width:min(1120px,94vw);margin-left:calc(50% - min(1120px,94vw) / 2)}
.rv-l .orig{margin:0}
@media(min-width:900px){.rv{grid-template-columns:1fr 1fr;gap:48px}.rv-l{position:sticky;top:20px;align-self:start}}
.pulled{margin-top:36px;border-top:1px solid var(--ink);padding-top:18px}
.pl{display:grid;grid-template-columns:150px 1fr;gap:12px;border-top:1px solid var(--line);padding:12px 0}
.pl:first-of-type{border-top:0}
.pl ul{list-style:none;margin:0;padding:0}
.pl li{margin:0 0 8px}
.pl q{font-style:italic}
.pl em{font-style:normal;font-size:11px;letter-spacing:.08em;text-transform:uppercase;margin-left:10px;color:#6F6E68;font-family:var(--mono)}
.pl em.confirmed{color:var(--moss)}.pl em.unclear{color:var(--amber)}
.pl .none{margin:0;color:#8E8D86}
@media(max-width:640px){.pl{grid-template-columns:1fr}}
.past{margin:0 0 22px;padding:12px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line);display:flex;flex-wrap:wrap;gap:6px 18px;align-items:baseline}
.past .pi{display:inline-flex;gap:8px;align-items:baseline;font-size:16px;font-weight:600}
.thread{display:flex;flex-direction:column;gap:14px;margin:18px 0 8px}
.msg{padding:14px 16px;border-left:3px solid var(--ink);max-width:760px}
.msg.you{background:#0000000a}
.msg.client{border-left-color:#E8CC4F}
.msg .mono{display:block;margin-bottom:6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#4a4a45}
.msg p{margin:0;white-space:pre-wrap;font-size:17px;font-weight:600;line-height:1.45}
.msg textarea{width:100%;font:inherit;font-size:18px;font-weight:600;line-height:1.45;color:var(--ink);background:transparent;border:0;border-bottom:1px dashed var(--line);resize:vertical;outline:none;padding:2px 0}
.fdoc{margin-top:34px;padding:34px 38px;background:#F4F2EC;border:1px solid var(--ink);max-width:820px}
.ftitle{display:block;width:100%;font-family:var(--head);font-weight:400;font-size:clamp(30px,4vw,46px);line-height:1.05;letter-spacing:-.025em;margin:4px 0 22px;padding:0 0 6px;background:transparent;border:0;border-bottom:2px dashed #BDB8A8;color:var(--ink);border-radius:0;outline:none}
.ftitle:hover{border-bottom-color:#FFB401}.ftitle:focus{border-bottom:2px solid #FFB401}
@media print{.ftitle{border:0}}
.fdoc h1{font-size:clamp(30px,4vw,46px);margin:4px 0 22px}
.fs{padding:16px 0;border-top:1px solid var(--line)}
.fs h3{font-family:var(--head);font-weight:400;font-size:22px;margin:0 0 8px;letter-spacing:-.01em}
.fs ul{margin:0;padding-left:20px}.fs li{margin:0 0 7px;font-size:18px;font-weight:600;line-height:1.45}
.fs .tbc,.fs li.tbc{color:var(--terra)}
.fs textarea{width:100%;font:inherit;font-size:18px;font-weight:600;line-height:1.45;color:var(--ink);background:transparent;border:1px dashed var(--line);padding:8px;outline:none}
@media print{body *{visibility:hidden}#fdoc,#fdoc *{visibility:visible}#fdoc{position:absolute;left:0;top:0;width:100%;border:0;background:#fff;padding:0}.noprint{display:none!important}}
.notes li,.notes li q,.notes li blockquote,.notes li p{font-size:19px;font-weight:600;line-height:1.4;color:var(--ink)}
.notes li .tag,.notes li .tagline{font-weight:700}
.notes li small,.notes li .why{font-size:17px;font-weight:600;color:#2e2e2b;opacity:1}
.dl small,.qs small,.pl small{opacity:1}
.tag{font-size:13px}
.hint{opacity:1;font-size:18px;font-weight:500}
.qs li,.qs .ed textarea{font-size:20px;font-weight:600;line-height:1.4}
.dl .dt,.dl .dr,.dl li{font-size:20px;font-weight:600;line-height:1.4}
.dl .dt{font-size:20px}.dl small{font-size:17px;font-weight:600;color:#2e2e2b}
.pl li,.pl q{font-size:18px;font-weight:600;line-height:1.4;color:var(--ink)}
.pl .none{font-weight:600;color:#6F6E68;font-size:17px}
.pl>strong,.pl>b,.pl>h3{font-size:15px;font-weight:700}
.bf textarea{font-size:19px;font-weight:600;line-height:1.45}
.rv-l .orig{font-weight:600}
@media(max-width:560px){.notes li,.notes li q,.qs li,.qs .ed textarea,.dl .dt,.pl li,.pl q{font-size:18px}}
.page>footer.ft{opacity:1;font-size:17px;background:#1C1C1C;color:#EAE7DF;padding:clamp(56px,9vw,120px) 0 26px;margin-top:90px}
.ft-in{max-width:1240px;margin:0 auto;padding:0 clamp(20px,4vw,56px)}
.ft .ft-big{font-family:var(--head);font-weight:400;font-size:clamp(40px,8.4vw,126px);line-height:1;letter-spacing:-.03em;margin:0 0 48px;color:#EAE7DF;background:none;width:auto}
.ft-strike{position:relative;color:#8E8D86}
.ft-strike::after{content:'';position:absolute;left:-2%;right:-2%;top:54%;height:.09em;background:#EAE7DF}
.ft-hl{background:#FFB401;color:#1C1C1C;padding:0 .1em}
.ft-row{display:flex;flex-wrap:wrap;gap:28px 48px;align-items:center;justify-content:space-between;padding:30px 0;border-top:1px solid #3A3A36}
.ft-cta{font:inherit;font-weight:700;font-size:19px;background:#FFB401;color:#1C1C1C;border:0;padding:16px 28px;cursor:pointer;border-radius:0}
.ft-nav{display:flex;gap:30px;flex-wrap:wrap}
.ft-nav button{background:none;border:0;color:#EAE7DF;font:inherit;font-size:14px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;padding:6px 0;position:relative}
.ft-nav button::after{content:'';position:absolute;left:0;right:0;bottom:0;height:2px;background:#FFB401;transform:scaleX(0);transform-origin:left;transition:transform .25s}
.ft-nav button:hover::after,.ft-nav button:focus-visible::after{transform:scaleX(1)}
.ft-bar{display:flex;justify-content:space-between;gap:16px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#8E8D86;padding-top:20px;border-top:1px solid #3A3A36}
.page main p,.page main li,.page main .hint,.page main small,.page main h2,.page main .sub{background:var(--paper)}
.page main p,.page main h2{width:fit-content;max-width:100%}
.page main .fdoc p,.page main .fdoc li,.page main .fdoc h2,.page main .msg p,.page main .input p{background:transparent}
@media(max-width:560px){.ft-row{flex-direction:column;align-items:flex-start}.ft-bar{flex-direction:column}}
`;
function Page() {
  return (
    <>
      <style>{CSS}</style>
      <App />
    </>
  );
}
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BriefReady" },
      { name: "description", content: "Turn a vague client message into a clear brief." },
    ],
  }),
  component: Page,
});
