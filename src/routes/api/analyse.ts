import { createFileRoute } from "@tanstack/react-router";
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";

const Body = z.object({ text: z.string().min(1).max(20000) });

export const Route = createFileRoute("/api/analyse")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) {
          return Response.json({ error: "Expected { text: string }" }, { status: 400 });
        }
        try {
          const stream = await streamResponse({
            model: "openai/gpt-6.1-sol",
            text: { format: { type: "json_object" } },
            input: [
              {
                role: "user",
                content:
                  "Turn this vague client message into a clear project brief. Reply only with a JSON object.\n\nClient message:\n" +
                  parsed.data.text,
              },
            ],
          });
          let out = "";
          for await (const event of stream) {
            if (event.type === "response.output_text.delta") out += event.delta;
          }
          return Response.json(JSON.parse(out));
        } catch (err) {
          console.error("analyse failed", err);
          const status = err instanceof GatewayError && err.httpStatus ? err.httpStatus : 500;
          return Response.json({ error: "Analysis failed" }, { status });
        }
      },
    },
  },
});
