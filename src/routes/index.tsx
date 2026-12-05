import { createFileRoute } from "@tanstack/react-router";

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
  component: Index,
});

function Index() {
  return (
    <main className="p-8">
      <h1 className="text-3xl font-bold">BriefReady</h1>
    </main>
  );
}
