<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- The "analyse" endpoint is a TanStack server route at POST /api/analyse (src/routes/api/analyse.ts), not a Supabase Edge Function: this stack does not use new Edge Functions.
- AI calls use @lovable.dev/ai-gateway on the server only, with the workspace default text model.
- The app's own UI calls the AI through the sharpenQuestions server function (src/lib/analyse.functions.ts), not fetch('/api/analyse'): raw fetches to /api routes are rejected (401) inside the Lovable preview. /api/analyse stays for outside callers; both share src/lib/analyse.server.ts.
- AuthProvider owns the single Cloud Auth session subscription and cache invalidation; header account controls consume it so login state stays consistent.
- Authentication screens live at public /auth and /reset-password; existing tool and share links remain public because authentication does not imply an access restriction.
- Social sign-in uses the generated Lovable broker, not direct OAuth calls, so the editor preview works; password recovery requires a recovery session and signs out after updating.
