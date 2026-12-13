import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { runAnalyse, runFillSection } from "./analyse.server";

export const sharpenQuestions = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ text: z.string().min(1).max(6000) }).parse(d))
  .handler(async ({ data }) => {
    const r = await runAnalyse(data.text);
    if (!r.ok) return { error: "The AI could not answer right now." as string, result: null };
    return { error: null, result: r.data };
  });

export const fillSection = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ title: z.string().min(1).max(120), facts: z.string().min(1).max(6000) }).parse(d))
  .handler(async ({ data }) => {
    const r = await runFillSection(data.title, data.facts);
    if (!r.ok) return { error: "The AI could not fill this section right now." as string, result: null };
    return { error: null, result: r.data };
  });
