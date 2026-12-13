import { describe, it, expect } from "vitest";
import {
  analyse,
  analyseWithOverrides,
  applyOverrides,
  questionsFor,
  finalFor,
  briefFor,
  deliverablesFor,
  pointKey,
  detectLanguage,
  EXAMPLE,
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
    const asked = questionsFor(vague)
      .map((q) => q.text.toLowerCase())
      .join(" ");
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
    const replies = answersToReplies({
      v: 1,
      t: "x",
      a: [
        { q: "Budget?", a: "40,000 rupees" },
        { q: "Date?", a: "  " },
      ],
    });
    expect(replies).toEqual(["40,000 rupees"]);
  });

  it("returns null for a junk payload", () => {
    expect(decodePayload("not-a-real-payload")).toBeNull();
  });
});

// The messy dental brief from the walk-through: a greeting, a self-introduction,
// a complaint, a dependency date and the real deadline.
const DENTAL = [
  "Hi, this is Dr. Menon from Smile Dental in Koramangala. We want a new website, our old one looks very outdated and patients keep calling us on WhatsApp to ask the same questions. It should look modern and premium, like the big dental chains but we are only one clinic. We need it fast, maybe two weeks? We also want online appointment booking, our Google reviews showing on the site, and a separate page for every treatment we offer. Our photographer will send the photos later. Please share a quote.",
].join(" ");
const DENTAL_ANSWER =
  "Budget is 1.2 lakh, fixed. We need it live by 20 January 2027 for our new clinic opening. Patients are mostly families in Koramangala and HSR, age 25 to 50. Modern means like Apollo Dental and Clove Dental sites, lots of white space, our own photos. Premium means it should not look cheap. About 8 treatment pages plus home, about, contact and booking. Our photographer sends photos by 5 January. I will approve the final design.";

describe("a messy client message", () => {
  const fin = finalFor(DENTAL, [DENTAL_ANSWER]);
  const sec = (area: string) => fin.find((f) => f.area === area)!.text;

  it("keeps a dependency date out of the deadline", () => {
    const timeline = sec("Budget and exact timeline");
    expect(timeline).toContain("Deadline: 20 January 2027");
    expect(timeline).not.toContain("5 January");
    expect(timeline).toContain("Budget: 1.2 lakh");
  });

  it("summarises the want, not the greeting or the sign-off", () => {
    const summary = sec("Project summary and goals");
    expect(summary).toContain("Deliver a new website.");
    expect(summary).toContain("Smile Dental in Koramangala");
    expect(summary).not.toContain("This is Dr.");
    expect(summary).not.toContain("Please share a quote");
  });

  it("does not split a name on a title abbreviation", () => {
    const a = analyse(DENTAL);
    expect(a.points.some((p) => p.quote.includes("Menon"))).toBe(false);
    expect(a.points.some((p) => /^This is Dr\.?$/.test(p.quote))).toBe(false);
    expect(questionsFor(a).map((q) => q.text)).not.toContain("Can you give us one concrete detail for this?");
  });

  it("lists the scope instead of pasting the client's sentence", () => {
    const scope = briefFor(analyse(DENTAL)).find((x) => x.area === "Scope: pages and features")!.text;
    expect(scope.split("\n")).toEqual([
      "- New website",
      "- Online appointment booking",
      "- Our Google reviews showing on the site",
      "- Separate page for every treatment we offer",
    ]);
  });

  it("keeps budget, deadline and approver out of the deliverables", () => {
    const labels = deliverablesFor(DENTAL, analyse(DENTAL)).map((d) => d.label);
    expect(labels.some((l) => /^(?:Budget|Deadline|Decision maker):/.test(l))).toBe(false);
    expect(labels).toContain("Designed and built pages, with the exact page list agreed");
  });

  it("leaves the built-in clothing sample as it was", () => {
    const good = finalFor(EXAMPLE, []);
    expect(good.find((f) => f.area === "Project summary and goals")!.text).toContain(
      "Deliver a modern website for the client's clothing brand.",
    );
    const timeline = good.find((f) => f.area === "Budget and exact timeline")!.text;
    expect(timeline).toContain("Budget: around 25k");
    expect(timeline).toContain("Deadline: As soon as possible");
  });
});

describe("plain English in the brief", () => {
  const text = finalFor(DENTAL, [DENTAL_ANSWER])
    .map((f) => f.text)
    .join("\n");

  it("does not print an approval line when the message names nobody", () => {
    expect(text).not.toContain("Final approval: The client.");
    expect(text).not.toContain("Final approval");
  });

  it("says the client once in a sentence, then they, their or them", () => {
    expect(text).toContain("patients keep calling them on WhatsApp to ask the same questions.");
    expect(text).toContain("The client also wants online appointment booking, their Google reviews");
    expect(text).not.toContain("the client's old one looks very outdated and patients keep calling the client");
  });

  it("still writes the approver down when a role is given", () => {
    const named = finalFor("We need a website. The owner will approve the final design.", [])
      .map((f) => f.text)
      .join("\n");
    expect(named).toContain("Final approval: the owner.");
  });
});
