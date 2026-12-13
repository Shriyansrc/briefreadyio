import { describe, expect, it } from "vitest";

import { addCustomSection, briefToText, factsFor, removeSection, updateSection } from "@/lib/brief-text";
import type { FinSec } from "@/lib/analysis";

const base: FinSec[] = [
  { area: "Project summary and goals", text: "Sell 40 pieces online" },
  { area: "Deliverables", text: "" },
];

describe("Custom brief sections", () => {
  it("adds a titled section at the bottom and marks it custom", () => {
    const next = addCustomSection(base);

    expect(next).toHaveLength(3);
    expect(next[2]).toEqual({ area: "Custom section", text: "", custom: true });
    expect(base).toHaveLength(2);
  });

  it("renames and fills the added section without touching the others", () => {
    const list = updateSection(addCustomSection(base), 2, { area: "Launch notes", text: "Go live on the 20th" });

    expect(list[2]).toEqual({ area: "Launch notes", text: "Go live on the 20th", custom: true });
    expect(list[0]).toEqual(base[0]);
    expect(list[1]).toEqual(base[1]);
  });

  it("removes the added section again", () => {
    expect(removeSection(addCustomSection(base), 2)).toEqual(base);
  });

  it("carries the added section into the downloaded .txt, after the generated ones", () => {
    const list = updateSection(addCustomSection(base), 2, { area: "Launch notes", text: "Go live on the 20th" });

    const txt = briefToText("Zara site", list, new Date(2026, 11, 13));

    expect(txt).toContain("PROJECT BRIEF - Zara site");
    expect(txt).toContain("LAUNCH NOTES\nGo live on the 20th");
    expect(txt).toContain("DELIVERABLES\nTo be confirmed");
    expect(txt.indexOf("LAUNCH NOTES")).toBeGreaterThan(txt.indexOf("DELIVERABLES"));
  });

  it("stamps the approval date into the exported brief", () => {
    const txt = briefToText("Zara site", base, new Date(2026, 11, 13), new Date(2026, 11, 13));

    expect(txt.split("\n")[1]).toBe("13 December 2026");
    expect(txt.split("\n")[2]).toBe("Approved by the client on 13 December 2026");
    expect(briefToText("Zara site", base, new Date(2026, 11, 13))).not.toContain("Approved by the client");
  });

  it("still prints a custom section that was left empty as To be confirmed", () => {
    expect(briefToText("Zara site", addCustomSection(base))).toContain("CUSTOM SECTION\nTo be confirmed");
  });

  it("gives the AI only the facts the brief already established", () => {
    const list: FinSec[] = [
      { area: "Budget", text: "- 25k" },
      { area: "Platform", text: "- To be confirmed" },
      { area: "Deliverables", text: "- Not given." },
      { area: "Custom section", text: "", custom: true },
    ];
    const facts = factsFor(list, 2);
    expect(facts).toContain("Budget: 25k");
    expect(facts).not.toContain("To be confirmed");
    expect(facts).not.toContain("Not given");
    expect(facts).not.toContain("Custom section");
    expect(factsFor(list, 0)).not.toContain("Budget");
  });
});
