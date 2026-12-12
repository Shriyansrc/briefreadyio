import { createFileRoute } from "@tanstack/react-router";
import { AuthScreen } from "@/components/auth-screen";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Reset password · BriefReady" },
    { name: "description", content: "Set a new password for your BriefReady account." },
    { property: "og:title", content: "Reset password · BriefReady" },
    { property: "og:description", content: "Set a new password for your BriefReady account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: () => <AuthScreen reset />,
});