import { describe, it, expect } from "vitest";
import {
  analyse,
  analyseWithOverrides,
  applyOverrides,
  questionsFor,
  finalFor,
  pointKey,
  detectLanguage,
  EMPTY_OVERRIDES,
} from "./analysis";
import { encodePayload, decodePayload, payloadFromInput, answersToReplies } from "./share";

describe("vague-word detection", () => {
  it("marks an English vague word as unclear and asks for the exact detail", () => {
    const a = analyse("We need a modern website for our clothing brand.");
    expect(a.lang).toBe("English");
    expect(a.vague.map((v) => v.word.toLowerCase())).toContain("modern");
    const p = a.points.find((x) => x.quote.includes("modern"));
    expect(p?.status).toBe("Unclear");
    expect(p?.reason).toContain("modern");
  });

  it("picks up a vague word the user added", () => {
    const text = "We want it snazzy and also pretty.";
    expect(analyse(text).vague.length).toBe(0);
    const a = analyse(text, { customVague: ["snazzy"] });
    expect(a.vague.map((v) => v.word.toLowerCase())).toContain("snazzy");
  });
});

describe("Hinglish and Hindi", () => {
  it("detects Hinglish and flags its vague words", () => {
    const text = "Hume ek website chahiye jaldi. Budget 25k tak hai. Thoda sasta karo.";
    const a = analyse(text);
    expect(a.lang).toBe("Hinglish");
    const words = a.vague.map((v) => v.word.toLowerCase());
    expect(words).toContain("jaldi");
    expect(words).toContain("thoda");
  });

  it("keeps a Hinglish budget with a number as confirmed, and asks about a vague one", () => {
    const firm = analyse("Budget 25 hazar tak hai.");
    const budget = firm.points.find((p) => p.area === "Budget");
    expect(budget?.status).toBe("Confirmed");

    const vague = analyse("Paisa kam hai, jaldi chahiye.");
    const asked = questionsFor(vague).map((q) => q.text.toLowerCase()).join(" ");
    expect(asked).toContain("budget");
  });

  it("detects Devanagari Hindi and its vague words", () => {
    const a = analyse("हमें एक वेबसाइट चाहिए जल्दी। बजट थोड़ा कम है।");
    expect(a.lang).toBe("Hindi");
    const words = a.vague.map((v) => v.word);
    expect(words).toContain("जल्दी");
    expect(words).toContain("थोड़ा");
  });

  it("leaves ordinary English as English", () => {
    expect(detectLanguage("We need a website live by 15 January 2027.")).toBe("English");
  });
});

describe("corrections and memory", () => {
  const text = "We need a modern website. Budget is around 25k.";
  it("changes a label and remembers it for a later request", () => {
    const a = analyse(text);
    const p = a.points.find((x) => x.status === "Unclear")!;
    const o = { labels: { [pointKey(p, a)]: "Confirmed" as const }, vague: [] };
    const b = applyOverrides(a, o);
    expect(b.points.find((x) => x.id === p.id)?.status).toBe("Confirmed");
    expect(b.points.find((x) => x.id === p.id)?.reason).toContain("You marked");
    const c = analyseWithOverrides("We need a modern website for a bakery.", o);
    expect(c.points.find((x) => x.quote.includes("modern"))?.status).toBe("Confirmed");
  });

  it("drops the question for a point the user settled", () => {
    const a = analyse(text);
    const before = questionsFor(a).length;
    const o = { labels: { [pointKey(a.points[0]!, a)]: "Confirmed" as const }, vague: [] };
    expect(questionsFor(applyOverrides(a, o)).length).toBeLessThan(before);
  });

  it("treats empty overrides as a no-op", () => {
    const a = analyse(text);
    expect(applyOverrides(a, EMPTY_OVERRIDES)).toEqual(a);
  });
});

describe("final brief wording", () => {
  it("lifts the reason without the connector", () => {
    const fin = finalFor("We need it live by 15 January 2027 because of a winter sale.", []);
    const all = fin.map((f) => f.text).join("\n");
    expect(all).toContain("A winter sale");
    expect(all).not.toContain("Of a winter sale");
  });

  it("says not given instead of guessing", () => {
    const fin = finalFor("We need a website for our bakery.", []);
    const budget = fin.find((f) => f.area === "Budget and exact timeline")!;
    expect(budget.text).toContain("Budget: not given");
  });

  it("feeds a pasted answer into the brief", () => {
    const fin = finalFor("We need a website.", ["Budget is 40,000 rupees."]);
    expect(fin.find((f) => f.area === "Budget and exact timeline")!.text).toContain("40,000");
  });
});

describe("client answer links", () => {
  it("round-trips a question set and a reply", () => {
    const code = encodePayload({ v: 1, t: "Bakery site", q: ["What is your budget?", "Which date?"] });
    const back = decodePayload<{ t: string; q: string[] }>(code)!;
    expect(back.t).toBe("Bakery site");
    expect(back.q).toHaveLength(2);
    expect(payloadFromInput("https://briefreadyio.lovable.app/#/answer/" + code)).toBe(code);
    const replies = answersToReplies({ v: 1, t: "x", a: [{ q: "Budget?", a: "40,000 rupees" }, { q: "Date?", a: "  " }] });
    expect(replies).toEqual(["40,000 rupees"]);
  });

  it("returns null for a junk payload", () => {
    expect(decodePayload("not-a-real-payload")).toBeNull();
  });
});
