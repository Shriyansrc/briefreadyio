import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { runAnalyse } from "@/lib/analyse.server";

const Body = z.object({ text: z.string().min(1).max(6000) });

export const Route = createFileRoute("/api/analyse")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) {
          return Response.json({ error: "Expected { text: string }" }, { status: 400 });
        }
        const r = await runAnalyse(parsed.data.text);
        if (!r.ok) return Response.json({ error: "Analysis failed" }, { status: r.status });
        return Response.json(r.data);
      },
    },
  },
});
