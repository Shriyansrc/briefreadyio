// @ts-nocheck
import { createFileRoute } from "@tanstack/react-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useServerFn } from "@tanstack/react-start";
import { sharpenQuestions, fillSection } from "@/lib/analyse.functions";
import { AccountControl } from "@/components/auth-provider";
import {
  analyse,
  analyseWithOverrides,
  questionsFor,
  briefFor,
  deliverablesFor,
  extractFor,
  finalFor,
  suggestTitle,
  EXAMPLE,
  SAMPLES,
  loadOverrides,
  saveOverrides,
  pointKey,
  EMPTY_OVERRIDES,
} from "@/lib/analysis";
import { addCustomSection, removeSection, updateSection, briefToText, formatDate, factsFor } from "@/lib/brief-text";
import { answerLink, replyLink, decodePayload, payloadFromInput, answersToReplies } from "@/lib/share";
import type { AnswerPayload, ReplyPayload } from "@/lib/share";
import { pullAccountData, pushAccountData, mergeOverrides, mergeRequests, isDemoAccount } from "@/lib/account";
import type { Analysis, Point, Status, Question, FinSec, Deliv, Overrides } from "@/lib/analysis";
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
const SKEY = "briefready.session.v2";
function loadSession(): any | null {
  try {
    const raw = localStorage.getItem(SKEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function saveSession(s: any) {
  try {
    localStorage.setItem(SKEY, JSON.stringify(s));
  } catch {
    /* storage blocked or full */
  }
}
function clearSession() {
  try {
    localStorage.removeItem(SKEY);
  } catch {
    /* ignore */
  }
}
const STATUSES: Status[] = ["Confirmed", "Unclear", "Missing"];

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
  // What the client signed off: the date, and a fingerprint of the brief as it
  // stood, so an edit after approval is visible instead of silently passed off.
  const [approval, setApproval] = useState<{ at: string; sig: string } | null>(null);
  const [sid, setSid] = useState(0);
  const [hist, setHist] = useState<any[]>([]);
  const [ov, setOv] = useState<Overrides>(EMPTY_OVERRIDES);
  const [newVague, setNewVague] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [replyIn, setReplyIn] = useState("");
  const [imported, setImported] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [acct, setAcct] = useState<string | null>(null);
  const [demoSession, setDemoSession] = useState(false);
  const briefGen = useRef<{ area: string; text: string }[]>([]);
  // Index of the section that should take focus after "Add a custom section".
  const focusSec = useRef<number | null>(null);
  const nid = useRef(1);
  useEffect(() => {
    setHist(loadHist());
  }, []);
  // A hard refresh must not lose the session: restore the last analysis, answers and brief.
  useEffect(() => {
    const o = loadOverrides();
    setOv(o);
    const s = loadSession();
    if (s && typeof s.source === "string" && s.source.trim()) {
      const a = analyseWithOverrides(s.source, o);
      setAnalysis(a);
      setSource(s.source);
      setText(typeof s.text === "string" ? s.text : s.source);
      const b = Array.isArray(s.brief) && s.brief.length ? s.brief : briefFor(a);
      setBrief(b);
      briefGen.current = Array.isArray(s.briefGen) && s.briefGen.length ? s.briefGen : briefFor(a);
      setQs(
        Array.isArray(s.qs)
          ? s.qs
          : questionsFor(a)
              .slice(0, 8)
              .map((q) => ({ ...q, id: nid.current++ })),
      );
      setDl(Array.isArray(s.dl) ? s.dl : deliverablesFor(s.source, a).map((d) => ({ ...d, id: nid.current++ })));
      setDone(s.done && typeof s.done === "object" ? s.done : {});
      setReplies(Array.isArray(s.replies) ? s.replies : []);
      setFin(Array.isArray(s.fin) ? s.fin : null);
      setFtitle(typeof s.ftitle === "string" ? s.ftitle : null);
      setApproval(s.approval && typeof s.approval.at === "string" ? s.approval : null);
      setName(typeof s.name === "string" ? s.name : "");
      setSid(typeof s.sid === "number" ? s.sid : Date.now());
      setTab(s.tab && typeof s.tab === "string" ? s.tab : "review");
    }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated || !source) return;
    saveSession({
      text,
      source,
      name,
      qs,
      dl,
      done,
      replies,
      fin,
      ftitle,
      tab,
      sid,
      brief,
      briefGen: briefGen.current,
      approval,
    });
  }, [hydrated, text, source, name, qs, dl, done, replies, fin, ftitle, tab, sid, brief, approval]);
  // A signed-in account carries the saved requests and the remembered corrections,
  // so they follow the person to another browser. Signed out, nothing changes.
  useEffect(() => {
    let alive = true;
    (async () => {
      const acctData = await pullAccountData();
      if (!alive || !acctData) return;
      setAcct(acctData.email);
      // The demo login is shared with everyone who opens the page, so its session
      // never reads from or writes to the account: one visitor's text can never
      // appear for the next one.
      if (isDemoAccount(acctData.email)) {
        setDemoSession(true);
        return;
      }
      const mergedOv = mergeOverrides(loadOverrides(), acctData.data.overrides);
      setOv(mergedOv);
      saveOverrides(mergedOv);
      const mergedHist = mergeRequests(loadHist(), acctData.data.requests);
      if (mergedHist.length) {
        saveHist(mergedHist);
        setHist(mergedHist);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (!acct || demoSession) return;
    const t = setTimeout(() => {
      void pushAccountData({ requests: hist, overrides: ov });
    }, 1200);
    return () => clearTimeout(t);
  }, [acct, demoSession, hist, ov]);
  useEffect(() => {
    if (!sid || !analysis) return;
    const rec = {
      id: sid,
      ts: Date.now(),
      name,
      text: source,
      qs: qs.map((q) => q.text),
      replies,
      fin,
      ftitle,
      approval,
    };
    const sameText = (x: any) => (x.text || "").trim() === (rec.text || "").trim();
    const h = [rec, ...loadHist().filter((x: any) => x.id !== sid && !sameText(x))];
    saveHist(h);
    setHist(h.slice(0, 12));
  }, [qs, replies, fin, name, sid, ftitle, approval]); // eslint-disable-line
  function restore(h: any) {
    const a = analyseWithOverrides(h.text, ov);
    setText(h.text);
    setAnalysis(a);
    setSource(h.text);
    setBrief(briefFor(a));
    briefGen.current = briefFor(a);
    setDone({});
    setName(h.name || "");
    setQs(
      (h.qs || []).map((t: string) => ({ area: "Saved", priority: "Medium", text: t, why: "", id: nid.current++ })),
    );
    setDl(deliverablesFor(h.text, a).map((d) => ({ ...d, id: nid.current++ })));
    setReplies(h.replies || []);
    setFin(h.fin || null);
    setFtitle(h.ftitle ?? null);
    setApproval(h.approval && typeof h.approval.at === "string" ? h.approval : null);
    setSid(h.id);
    setTab("review");
    setRunId((r) => r + 1);
  }
  function forget(id: number) {
    const h = loadHist().filter((x: any) => x.id !== id);
    saveHist(h);
    setHist(h);
  }
  // One click from a cold page to a finished brief, for anyone evaluating it.
  function runExample() {
    const t = EXAMPLE;
    setText(t);
    run(t, () => {
      setFin(finalFor(t, []));
      setEditFin(false);
      setTab("final");
    });
  }
  // The title is the question, so a new title means the section has to be answered
  // again. The reply is cached per title, so retyping a title costs nothing.
  function refillOnTitle(i: number) {
    const sec = (fin ?? [])[i];
    if (!sec || !sec.custom) return;
    const title = (sec.area || "").trim();
    if (!title || title === fillTitle.current[i]) return;
    void fillInto(fin ?? [], i);
  }
  function addSection() {
    const next = addCustomSection(fin ?? []);
    focusSec.current = next.length - 1;
    setFin(next);
    setEditFin(true);
    // Nothing to answer yet: the section still carries its placeholder title, so no
    // call is made until the person names it. Naming it is what asks the question.
  }
  // The section fills itself when it is added. One AI call per section: the reply
  // is kept by title and facts, so the same section is never asked twice.
  const filled = useRef<Record<string, string>>({});
  const fillTitle = useRef<Record<number, string>>({});
  const [fillIdx, setFillIdx] = useState<number | null>(null);
  const [fillErr, setFillErr] = useState("");
  const fillFn = useServerFn(fillSection);
  async function fillInto(list: FinSec[], i: number) {
    const sec = list[i];
    if (!sec) return;
    const title = (sec.area || "").trim() || "Custom section";
    const facts = factsFor(list, i);
    if (!facts) {
      setFillErr("There is nothing established in this brief yet for the section to use.");
      return;
    }
    const key = title + "|" + facts.length + "|" + facts.slice(0, 40);
    fillTitle.current[i] = title;
    const had = filled.current[key];
    if (had) {
      setFin((prev) => updateSection(prev && prev.length === list.length ? prev : list, i, { text: had }));
      return;
    }
    setFillIdx(i);
    setFillErr("");
    try {
      const r = await fillFn({ data: { title, facts } });
      const t = r?.result?.text;
      if (t) {
        filled.current[key] = t;
        setFin((prev) => updateSection(prev && prev.length === list.length ? prev : list, i, { text: t }));
      } else {
        setFillErr(r?.error || "The AI could not fill this section right now.");
      }
    } catch {
      setFillErr("The AI could not fill this section right now.");
    }
    setFillIdx(null);
  }
  function addReply() {
    if (!draft.trim()) return;
    const n = [...replies, draft.trim()];
    setReplies(n);
    setDraft("");
    setFin(finalFor(source, n));
    setApproval(null);
    setEditFin(false);
  }
  const finTitle = (ftitle ?? "").trim() || name.trim() || suggestTitle(source);
  const approved = !!approval && approval.sig === JSON.stringify(fin);
  const editing = editFin && !approved;
  const finText = () => briefToText(finTitle, fin, new Date(), approved && approval ? new Date(approval.at) : null);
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
  function run(t = text, then?: () => void) {
    if (t.trim().length < 15) {
      setHint("Paste a longer message first.");
      return;
    }
    setHint("");
    setBusy(true);
    setAnalysis(null);
    setTimeout(() => {
      const a = analyseWithOverrides(t, ov);
      setAnalysis(a);
      setSource(t);
      const gen = briefFor(a);
      setBrief(gen);
      briefGen.current = gen;
      setDone({});
      setReplies([]);
      setFin(null);
      setFtitle(null);
      setApproval(null);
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
      then?.();
    }, 600);
  }
  // One path for every correction: save it, re-run the analysis, refresh what depends on it.
  function reanalyse(next: Overrides) {
    if (!source) return;
    const a = analyseWithOverrides(source, next);
    setAnalysis(a);
    const fresh = briefFor(a);
    setBrief((cur) => {
      const out = cur.map((b, i) => {
        const gen = briefGen.current[i];
        const untouched = !gen || b.text === gen.text;
        return untouched ? (fresh[i] ?? b) : b;
      });
      return out.length ? out : fresh;
    });
    briefGen.current = fresh;
    setQs((cur) => {
      const mine = cur.filter((q) => q.area === "Added" && q.text.trim());
      return [
        ...questionsFor(a)
          .slice(0, 8)
          .map((q) => ({ ...q, id: nid.current++ })),
        ...mine,
      ];
    });
    setDl((cur) => {
      const fresh2 = deliverablesFor(source, a);
      const kept = cur.map((d) => {
        const f = fresh2.find((x) => x.label === d.label);
        return f ? { ...d, ok: f.ok } : d;
      });
      const added = fresh2
        .filter((f) => !cur.some((d) => d.label === f.label))
        .map((f) => ({ ...f, id: nid.current++ }));
      return [...kept, ...added];
    });
  }
  function setLabel(p: Point, status: Status) {
    const next: Overrides = { labels: { ...ov.labels, [pointKey(p, analysis ?? undefined)]: status }, vague: ov.vague };
    setOv(next);
    saveOverrides(next);
    reanalyse(next);
  }
  function addVagueWord() {
    const w = newVague.trim().toLowerCase();
    if (w.length < 2) return;
    const next: Overrides = { labels: ov.labels, vague: Array.from(new Set([...ov.vague, w])) };
    setOv(next);
    saveOverrides(next);
    setNewVague("");
    reanalyse(next);
  }
  function resetOverrides() {
    setOv(EMPTY_OVERRIDES);
    saveOverrides(EMPTY_OVERRIDES);
    reanalyse(EMPTY_OVERRIDES);
  }
  function makeAnswerLink() {
    const q = qs.map((x) => x.text.trim()).filter(Boolean);
    if (!q.length) return;
    setShareUrl(answerLink(location.origin + location.pathname, { v: 1, t: finTitle, q }));
  }
  function importReply() {
    const code = payloadFromInput(replyIn);
    const p = decodePayload<ReplyPayload>(code);
    if (!p || !Array.isArray(p.a)) {
      setImported("That link is not a BriefReady answer link. Ask the client to copy the whole link.");
      return;
    }
    const got = answersToReplies(p);
    if (!got.length) {
      setImported("That reply has no answers in it yet.");
      return;
    }
    const all = [...replies, ...got.filter((g) => !replies.includes(g))];
    setReplies(all);
    setFin(finalFor(source, all));
    setReplyIn("");
    setImported(
      got.length +
        (got.length === 1 ? " answer added from the client's link." : " answers added from the client's link."),
    );
    setTab("final");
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
            <span className="mono">
              {acct && !demoSession
                ? "Past requests, saved to this browser and your account"
                : demoSession
                  ? "Past requests, saved in this browser (demo session)"
                  : "Past requests, saved in this browser"}
            </span>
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
            <button className="link" onClick={runExample} disabled={busy}>
              Load an example brief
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
            {text.trim() !== source.trim() && (
              <p className="staleNote" role="status">
                These results are for the message you analysed. The box above holds a newer draft that has not been
                analysed, so nothing below reflects it yet.
              </p>
            )}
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
            <p className="lang mono" data-testid="lang">
              Detected language: {analysis.lang}
              {analysis.lang === "English" ? "" : " - Hinglish and Hindi vague words are checked as well as English"}
            </p>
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
                          <div
                            className="lbl"
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => e.stopPropagation()}
                            role="group"
                            aria-label={"Change the label for " + p.area}
                          >
                            {STATUSES.map((st) => (
                              <button
                                key={st}
                                type="button"
                                className={"lb " + st.toLowerCase() + (p.status === st ? " on" : "")}
                                aria-pressed={p.status === st}
                                onClick={() => setLabel(p, st)}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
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
                    <div className="memo">
                      <h2>Your corrections</h2>
                      <p className="hint">
                        Change any label above with the three buttons under it. Your changes are saved in this browser
                        and used on later requests. Marking a "never mentioned" area as settled means it stops being
                        asked about in future.
                      </p>
                      <div className="row act">
                        <input
                          value={newVague}
                          onChange={(e) => setNewVague(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && addVagueWord()}
                          placeholder="Add a vague word it missed, e.g. snazzy"
                          aria-label="Add a vague word"
                        />
                        <button
                          className="link"
                          type="button"
                          onClick={addVagueWord}
                          disabled={newVague.trim().length < 2}
                        >
                          Add vague word
                        </button>
                        {(Object.keys(ov.labels).length > 0 || ov.vague.length > 0) && (
                          <button className="link" type="button" onClick={resetOverrides}>
                            Reset {Object.keys(ov.labels).length + ov.vague.length} remembered
                          </button>
                        )}
                      </div>
                      {ov.vague.length > 0 && <p className="hint">Your vague words: {ov.vague.join(", ")}</p>}
                      <p className="hint">
                        {acct && demoSession
                          ? "Signed in as the demo account. This is a sample session: your requests and corrections stay in this browser and are not saved to the account."
                          : acct
                            ? "Signed in as " +
                              acct +
                              ". Your corrections and past requests are saved to this account, so they follow you to another browser."
                            : "Saved in this browser. Sign in from the header to keep them with your account instead."}
                      </p>
                    </div>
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
                        rows={Math.max(2, b.text.split("\n").length + 1)}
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
                            setApproval(null);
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
                  <div className="sharebox">
                    <h3>Ask the client without an account</h3>
                    <p className="hint">
                      This makes a link holding the {qs.filter((q) => q.text.trim()).length} questions above. The client
                      opens it, answers, and sends back a reply link. No sign-up, and nothing is stored on a server: the
                      questions and answers travel inside the link.
                    </p>
                    <div className="row act">
                      <button className="go" type="button" onClick={makeAnswerLink}>
                        Create client answer link
                      </button>
                      {shareUrl && (
                        <button className="link" type="button" onClick={() => copy(shareUrl, () => flash("a"))}>
                          {copied === "a" ? "Copied" : "Copy link"}
                        </button>
                      )}
                      {shareUrl && (
                        <a className="link" href={shareUrl} target="_blank" rel="noreferrer">
                          Open it
                        </a>
                      )}
                    </div>
                    {shareUrl && (
                      <input
                        className="shareinput"
                        readOnly
                        value={shareUrl}
                        aria-label="Client answer link"
                        onFocus={(e) => e.currentTarget.select()}
                      />
                    )}
                    <div className="row act">
                      <input
                        value={replyIn}
                        onChange={(e) => setReplyIn(e.target.value)}
                        placeholder="Paste the client's reply link here"
                        aria-label="Client reply link"
                      />
                      <button className="go" type="button" onClick={importReply} disabled={!replyIn.trim()}>
                        Add their answers
                      </button>
                    </div>
                    {imported && <p className="hint">{imported}</p>}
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
                      {approval && approved && (
                        <p className="stamp">Approved by the client on {formatDate(new Date(approval.at))}</p>
                      )}
                      {approval && !approved && (
                        <p className="stamp changed">
                          This brief changed after it was approved. Approve it again to re-stamp it.
                        </p>
                      )}
                      {fin.map((b, i) => (
                        <section className={"fs" + (b.custom ? " fsc" : "")} key={i}>
                          {editing && b.custom ? (
                            <input
                              className="fsh"
                              aria-label={"Section title " + (i + 1)}
                              value={b.area}
                              placeholder="Section title"
                              ref={(el) => {
                                if (el && focusSec.current === i) {
                                  focusSec.current = null;
                                  el.focus();
                                  el.select();
                                }
                              }}
                              onChange={(e) => setFin(updateSection(fin, i, { area: e.target.value }))}
                              onBlur={() => refillOnTitle(i)}
                            />
                          ) : (
                            <h3>{b.area}</h3>
                          )}
                          {editing ? (
                            <textarea
                              aria-label={"Edit " + (b.area || "section " + (i + 1))}
                              rows={Math.max(3, b.text.split("\n").length + 1)}
                              value={b.text}
                              placeholder="To be confirmed"
                              onChange={(e) => setFin(updateSection(fin, i, { text: e.target.value }))}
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
                          {editing && b.custom && (
                            <div className="row act noprint">
                              <button className="link" onClick={() => setFin(removeSection(fin, i))}>
                                Remove this section
                              </button>
                            </div>
                          )}
                          {editing && b.custom && fillIdx === i && (
                            <p className="hint">Filling this section from the brief...</p>
                          )}
                          {editing && b.custom && fillErr && fillIdx === null && <p className="hint">{fillErr}</p>}
                        </section>
                      ))}
                      {!approved && (
                        <button className="fsadd noprint" type="button" onClick={addSection}>
                          <span aria-hidden="true">+</span> Add a custom section
                        </button>
                      )}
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
                        {!approved && (
                          <button className="link" onClick={() => setEditFin(!editFin)}>
                            {editFin ? "Done editing" : "Edit the brief"}
                          </button>
                        )}
                        {!approved && (
                          <button
                            className="link"
                            onClick={() => {
                              setApproval({ at: new Date().toISOString(), sig: JSON.stringify(fin) });
                              setEditFin(false);
                            }}
                          >
                            Client approved
                          </button>
                        )}
                        {approved && (
                          <button
                            className="link"
                            onClick={() => {
                              setApproval(null);
                              setEditFin(false);
                            }}
                          >
                            Withdraw approval
                          </button>
                        )}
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
function AnswerPage({ mode, payload }: { mode: "answer" | "reply"; payload: string }) {
  const ask = decodePayload<AnswerPayload>(payload);
  const sent = decodePayload<ReplyPayload>(payload);
  const [answers, setAnswers] = useState<string[]>(() => (ask?.q ?? []).map(() => ""));
  const [who, setWho] = useState("");
  const [out, setOut] = useState("");
  const [copied, setCopied] = useState(false);
  const done = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  if (mode === "reply") {
    return (
      <main className="ans">
        <p className="mono step">Client answers</p>
        <h1>{sent?.t || "Answers"}</h1>
        {sent && sent.a.length ? (
          <>
            <p className="hint">These came back through a BriefReady answer link.</p>
            <ol>
              {sent.a.map((x, i) => (
                <li key={i}>
                  <p className="q">{x.q}</p>
                  <p className="qa">
                    <b>Answer</b>
                    {x.a || "Not answered"}
                  </p>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="hint">This reply link has no answers in it.</p>
        )}
      </main>
    );
  }
  if (!ask) {
    return (
      <main className="ans">
        <p className="mono step">BriefReady</p>
        <h1>This link is incomplete.</h1>
        <p className="hint">
          The answer link looks cut off. Ask for the whole link again, or answer the questions in a normal message.
        </p>
      </main>
    );
  }
  const make = () => {
    const body: ReplyPayload = {
      v: 1,
      t: ask.t,
      a: ask.q.map((q, i) => ({ q, a: (answers[i] || "").trim() })),
    };
    setOut(replyLink(location.origin + location.pathname, body));
  };
  return (
    <main className="ans">
      <p className="mono step">Questions about {ask.t}</p>
      <h1>A few quick questions</h1>
      <p className="hint">
        Answer what you can. Nothing to install and no account: your answers stay in the link you send back.
      </p>
      <ol>
        {ask.q.map((q, i) => (
          <li key={i}>
            <span className="qn">{i + 1}</span>
            <p className="q">{q}</p>
            <textarea
              rows={2}
              aria-label={"Answer to question " + (i + 1)}
              value={answers[i] || ""}
              onChange={(e) => setAnswers(answers.map((x, j) => (j === i ? e.target.value : x)))}
              placeholder="Your answer"
            />
          </li>
        ))}
      </ol>
      <div className="row act">
        <input
          value={who}
          onChange={(e) => setWho(e.target.value)}
          placeholder="Your name (optional)"
          aria-label="Your name"
        />
      </div>
      <button className="go" type="button" onClick={make}>
        Create my reply link
      </button>
      {out && (
        <>
          <p className="hint">Send this link back. It holds your answers{who.trim() ? " from " + who.trim() : ""}.</p>
          <p className="got">{out}</p>
          <div className="row act">
            <button className="go" type="button" onClick={() => copy(out, done)}>
              {copied ? "Copied" : "Copy reply link"}
            </button>
            <a className="link" href={out} target="_blank" rel="noreferrer">
              Check it
            </a>
            <button
              className="link"
              type="button"
              onClick={() => copy(ask.q.map((q, i) => i + 1 + ". " + q + "\n" + (answers[i] || "")).join("\n\n"), done)}
            >
              Copy as plain text
            </button>
          </div>
        </>
      )}
    </main>
  );
}
function App() {
  const [view, setView] = useState<"home" | "tool" | "answer" | "reply">("home");
  const [payload, setPayload] = useState("");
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
    const read = () => {
      const m = (location.hash || "").match(/^#\/(answer|reply)\/([A-Za-z0-9\-_]+)/);
      if (m) {
        setView(m[1] as "answer" | "reply");
        setPayload(m[2]);
        window.scrollTo(0, 0);
        return;
      }
      setPayload("");
      setView(location.hash === "#/tool" ? "tool" : "home");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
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
      {view !== "answer" && view !== "reply" && <Scene />}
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
          <AccountControl />
        </nav>
      </header>
      {view === "answer" || view === "reply" ? (
        <AnswerPage mode={view} payload={payload} />
      ) : view === "home" ? (
        <Home go={go} />
      ) : (
        <Tool auto={auto} key={String(auto)} />
      )}
      {view !== "answer" && view !== "reply" && <Footer go={go} jump={jump} />}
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
.top{max-width:780px;margin:0 auto;padding:14px 22px;display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid var(--line);gap:12px;background:var(--paper)}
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
.fsc{border-top:1px dashed #BDB8A8}
.fsh{display:block;width:100%;font-family:var(--head);font-weight:400;font-size:22px;letter-spacing:-.01em;margin:0 0 8px;padding:2px 0;background:transparent;border:0;border-bottom:1px dashed var(--line);color:var(--ink);border-radius:0;outline:none}
.fsh:hover{border-bottom-color:#FFB401}.fsh:focus{border-bottom:1px solid #FFB401}
.fsadd{display:block;width:100%;margin:18px 0 0;padding:15px 16px;border:1.5px dashed #BDB8A8;background:transparent;color:#6F6E68;font:inherit;font-size:16px;font-weight:600;text-align:center;cursor:pointer;border-radius:0}
.fsadd span{font-size:19px;line-height:1;margin-right:5px}
.fsadd:hover{border-color:#FFB401;color:var(--ink);background:#FFB40114}
.fsadd:focus-visible{outline:2px solid #FFB401;outline-offset:3px}
.stamp{display:inline-block;margin:2px 0 18px;padding:9px 14px;border:2px solid var(--moss);color:var(--moss);font-size:15px;font-weight:700;transform:rotate(-1deg)}
.stamp.changed{border-color:#8A5E00;color:#8A5E00}
.staleNote{margin:0 0 20px;padding:11px 14px;border-left:4px solid #FFB401;background:#FFB4011a;font-size:16px;font-weight:600;line-height:1.4}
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
.cwrap,.mover,.cube,.face{pointer-events:none}
.lbl{grid-column:2;display:flex;gap:6px;flex-wrap:wrap;margin-top:9px}
.lb{font:inherit;font-family:var(--mono);font-size:11px;letter-spacing:.06em;text-transform:uppercase;font-weight:600;background:transparent;border:1px solid #B9B4A6;color:#4a4a45;padding:5px 9px;cursor:pointer;border-radius:0}
.lb:hover{border-color:var(--ink);color:var(--ink)}
.lb.on{background:var(--ink);border-color:var(--ink);color:var(--paper)}
.lb.confirmed.on{background:var(--moss);border-color:var(--moss);color:#fff}
.lb.unclear.on{background:#8A5E00;border-color:#8A5E00;color:#fff}
.lb.missing.on{background:var(--terra);border-color:var(--terra);color:#fff}
.lang{margin:18px 0 0;font-size:11px;letter-spacing:.06em;color:#3d3d38;opacity:.85}
.memo{margin-top:26px;border-top:1px solid var(--ink);padding-top:18px}
.memo input{max-width:340px}
.sharebox{margin:26px 0 6px;border:1px solid var(--ink);background:var(--panel);padding:18px 20px}
.sharebox h3{font-family:var(--head);font-size:20px;font-weight:400;margin:0 0 6px;letter-spacing:-.01em}
.sharebox .row{margin-top:12px}
.sharebox .shareinput{font-family:var(--mono);font-size:12px;border-bottom:1px solid var(--line);margin-top:10px}
.ans{max-width:760px;margin:0 auto;padding:0 22px 60px}
.ans h1{font-size:clamp(30px,5vw,46px);margin:8px 0 14px}
.ans ol{list-style:none;padding:0;margin:26px 0 0}
.ans li{border-top:1px solid var(--line);padding:18px 0}
.ans .qn{font-family:var(--head);font-size:20px;color:var(--terra);display:block;margin-bottom:4px}
.ans p.q{font-weight:700;font-size:19px;margin:0 0 8px;line-height:1.35}
.ans textarea{width:100%;font:inherit;font-size:18px;background:#fff;border:1px solid var(--line);padding:10px;resize:vertical;border-radius:0}
.ans .go{margin-top:22px}
.ans .got{background:#fff;border:1px solid var(--ink);padding:14px 16px;margin:14px 0 0;word-break:break-all;font-family:var(--mono);font-size:12px;line-height:1.5}
.ans .qa{margin:0;font-size:18px}
.ans .qa b{display:block;font-family:var(--mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#4a4a45;margin-bottom:2px}
@media(max-width:560px){
  .past{flex-direction:column;align-items:stretch;gap:10px}
  .past .pi{display:flex;width:100%;justify-content:space-between;align-items:baseline;gap:10px}
  .past .pi .link{text-align:left;word-break:break-word}
  .past .x{margin-left:auto}
  .tabs{flex-wrap:wrap;gap:10px 18px;overflow:visible;border-bottom:1px solid var(--line);padding-bottom:6px}
  .tabs button{font-size:15px;padding:4px 0 7px}
  .scene{display:none}
  .fdoc{padding:22px 16px}
  .fsadd{font-size:15px;padding:13px 10px}
  .notes li{padding:14px 0;grid-template-columns:1fr}
  .lbl{grid-column:1}
  .sharebox{padding:14px 14px}
  .memo input{max-width:100%}
}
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
      { property: "og:title", content: "BriefReady" },
      { property: "og:description", content: "Turn a vague client message into a clear brief." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
