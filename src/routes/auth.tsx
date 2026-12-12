import { createFileRoute } from "@tanstack/react-router";
import { AuthScreen } from "@/components/auth-screen";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign in · BriefReady" },
    { name: "description", content: "Create an account or sign in to BriefReady." },
    { property: "og:title", content: "Sign in · BriefReady" },
    { property: "og:description", content: "Create an account or sign in to BriefReady." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AuthScreen,
});