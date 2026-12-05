// @ts-nocheck
import { createFileRoute } from "@tanstack/react-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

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

type Tab = "review" | "brief" | "questions";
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
  const [copied, setCopied] = useState("");
  const [hint, setHint] = useState("");
  const [runId, setRunId] = useState(0);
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
  const questions = useMemo(() => (analysis ? questionsFor(analysis) : []), [analysis]);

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
    brief.map((b) => `${b.area.toUpperCase()}\n${b.text.trim() || "[still to confirm with client]"}`).join("\n\n");
  const wa = () =>
    `Hi${name ? " " + name : ""}, thanks for the details. Before we start, a few quick questions so we build exactly what you want:\n\n` +
    questions.map((q, i) => `${i + 1}. ${q.text}`).join("\n") +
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
        <h1>What did the client actually say?</h1>
        <p className="sub">
          Paste the message. BriefReady separates what is settled from what is vague and from what nobody mentioned,
          then drafts the brief and the questions to send back.
        </p>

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
                  ["questions", "Questions " + questions.length],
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
                <motion.div key="review" {...fade}>
                  <p className="orig">
                    <Marked text={source} a={analysis} active={active} />
                  </p>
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
                </motion.div>
              )}
              {tab === "brief" && (
                <motion.div key="brief" className="doc" {...fade}>
                  <h2>Project brief</h2>
                  <p className="hint">
                    Only what the client confirmed. Blank means we do not know yet, so nothing is guessed. Edit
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
                        {!b.text.trim() && <span className="todo">not confirmed</span>}
                      </label>
                      <textarea
                        id={"b" + i}
                        rows={2}
                        value={b.text}
                        placeholder="Ask the client."
                        onChange={(e) => setBrief(brief.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
                      />
                    </motion.div>
                  ))}
                  <div className="row act">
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
                  <p className="hint">Biggest gaps first.</p>
                  <ol className="qs">
                    {questions.map((q, i) => (
                      <motion.li
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.07 }}
                      >
                        <span className="qn">{i + 1}</span>
                        <div>
                          <b>{q.text}</b>
                          <small>
                            {q.priority} priority. {q.why}.
                          </small>
                        </div>
                      </motion.li>
                    ))}
                  </ol>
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
  useEffect(() => {
    setSt("idle");
    setRes(null);
  }, [text]);
  const ask = async () => {
    setSt("busy");
    try {
      const r = await fetch("/api/analyse", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!r.ok) throw new Error("bad");
      const j = await r.json();
      if (!Array.isArray(j.questions)) throw new Error("shape");
      setRes(j);
      setSt("done");
    } catch {
      setSt("err");
    }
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
      {st === "err" && <p className="hint">The AI could not answer right now. Everything above still works.</p>}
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

function Home({ go }: { go: (auto: boolean) => void }) {
  const a = useMemo(() => analyse(HOME_MSG), []);
  const qs = useMemo(() => questionsFor(a).slice(0, 3), [a]);
  const rise = {
    initial: { opacity: 0, y: 16 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-60px" },
    transition: { duration: 0.5 },
  };
  return (
    <main className="wrap home">
      <motion.section
        className="intro"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <p className="eyebrow">For freelancers and small studios</p>
        <h1>Clients send vague messages. Get a clear brief back.</h1>
        <p className="sub">
          BriefReady reads a client request, shows what is settled, what is vague and what nobody said, then writes the
          brief and the questions to send back. You stop guessing what "modern" means.
        </p>
        <div className="row act">
          <button className="go big" onClick={() => go(false)}>
            <TextRoll>Start with a client message</TextRoll>
          </button>
          <button className="link" onClick={() => go(true)}>
            Or see it with an example
          </button>
        </div>
      </motion.section>

      <motion.section className="sect" {...rise}>
        <h2 className="sh">A real example</h2>
        <p className="lead">This is the engine running on a real message, not a picture.</p>
        <div className="ba">
          <div className="label">The client wrote</div>
          <p className="orig small">
            <Marked text={HOME_MSG} a={a} />
          </p>
          <div className="label">BriefReady asks</div>
          <ol className="qs compact">
            {qs.map((q, i) => (
              <li key={i}>
                <span className="qn">{i + 1}</span>
                <div>
                  <b>{q.text}</b>
                  <small>{q.why}</small>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </motion.section>

      <motion.section className="sect" {...rise}>
        <h2 className="sh">How it works</h2>
        <ol className="how">
          {STEPS.map(([t, d], i) => (
            <li key={t}>
              <span className="qn">{i + 1}</span>
              <div>
                <b>{t}</b>
                <p>{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </motion.section>

      <motion.section className="sect" {...rise}>
        <h2 className="sh">Why it helps</h2>
        <p className="lead wide">
          Most project problems start with a message that sounded clear and was not. Writing the questions down before
          you quote means fewer revisions, fewer arguments about scope and a brief the client has actually agreed to.
          The analysis runs in your browser. An optional AI step sends the text out only if you press its button.
        </p>
        <div className="row act">
          <button className="go" onClick={() => go(false)}>
            <TextRoll>Try it now</TextRoll>
          </button>
        </div>
      </motion.section>
    </main>
  );
}

function App() {
  useEffect(() => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Archivo+Black&family=Instrument+Sans:wght@400;600&display=swap";
    document.head.appendChild(l);
    setView(location.hash === "#/tool" ? "tool" : "home");
  }, []);
  const [view, setView] = useState<"home" | "tool">("home");
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    const f = () => setView(location.hash === "#/tool" ? "tool" : "home");
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  const go = (a: boolean) => {
    setAuto(a);
    location.hash = "#/tool";
    window.scrollTo(0, 0);
  };
  return (
    <div className="page">
      <header className="top">
        <a className="logo" href="#/">
          briefready
        </a>
        <nav>
          <a href="#/" className={view === "home" ? "cur" : ""}>
            Home
          </a>
          <a href="#/tool" className={view === "tool" ? "cur" : ""} onClick={() => setAuto(false)}>
            Tool
          </a>
        </nav>
      </header>
      {view === "home" ? <Home go={go} /> : <Tool auto={auto} key={String(auto)} />}
      <footer className="wrap">
        The analysis runs in your browser and nothing is stored. Text is sent anywhere only if you press the AI button.
        Letter roll adapted from <a href="https://skiper-ui.com">Skiper UI</a>.
      </footer>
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
