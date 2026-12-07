import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { runAnalyse } from "./analyse.server";

export const sharpenQuestions = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ text: z.string().min(1).max(6000) }).parse(d))
  .handler(async ({ data }) => {
    const r = await runAnalyse(data.text);
    if (!r.ok) return { error: "The AI could not answer right now." as string, result: null };
    return { error: null, result: r.data };
  });
