# BriefReady

Turn a vague client message into a clear brief.

Paste what the client sent. BriefReady marks what is settled, what is vague and what nobody said, then writes the brief and the questions to send back.

Live app: https://briefreadyio.lovable.app

## What it does

1. **Review**: highlights the client's message. Specific details are marked as confirmed, vague words ("modern", "simple", "fast") as unclear, and areas nobody mentioned (budget, deadline, audience, scope, look and brand, platform, content and assets, decision maker, success measure) as missing.
2. **Brief**: a draft brief built only from what the client wrote. Anything unknown says "To be confirmed". Nothing is invented. You can edit any section, add a section of your own, or remove one, and the export carries the same sections in the same order.
3. **Questions**: a ranked list of questions to send back, each with a reason. Add, edit or remove them.
4. **Deliverables**: a checklist of what to build, with the client's own wording as evidence.
5. **Final brief**: paste the client's answers and get a structured brief (summary and goals, deliverables, target audience, budget and exact timeline, brand and competitor context, constraints). Each fact appears once, missing items say "Not given". Editable title, Download .txt, Save as PDF, Copy. **Client approved** stamps the brief with the date and locks that version; a later edit is flagged rather than passed off as approved.
6. **AI second opinion (optional)**: one button sends the message to an AI service to sharpen the questions. It only runs when pressed. The rule-based result is complete without it.

### Accounts

The tool works with no account. Signing in is optional and adds one thing: your saved requests and your remembered corrections are stored on your account (in Supabase `user_metadata`, no new table) instead of only in that browser.

- Sign in or sign up from the header. Email and password, with a password reset by email.
- A demo account is printed on the sign-in screen, with a button that fills it in. It holds sample data only.
- The client answer link never asks anyone to sign in.

### The three improvements

1. **Corrections that stick.** Every review point carries three buttons, Confirmed / Unclear / Missing. Click one and the label, the questions, the deliverables and the brief all update. Changes are saved in `localStorage` (`briefready.overrides.v1`) and applied inside the analysis path on later requests: a correction is keyed by the area plus the vague word that caused it, so "modern" corrected once stays corrected in a different sentence. You can also add a vague word the lexicon missed.
2. **Hinglish and Hindi.** The app detects the language of the message (English, Hinglish or Devanagari Hindi) and checks a Hinglish/Hindi lexicon next to the English one: jaldi, kal, parso, thoda, kam, zyada, kuch, simple sa, bana do, paisa, paise, rupaye, sasta, plus Devanagari equivalents. Detection and a lexicon, not a translation layer. Numbers still count as firm ("25 hazar", "25k", "₹25,000").
3. **Client answer page.** From the final step you can create a shareable link holding the prioritised questions. The client opens it, answers with no account, and gets a reply link that the freelancer pastes back; the answers feed straight into the final brief. The questions and answers travel inside the link (base64url in the URL hash), so nothing is stored on a server. Use a synthetic brief when testing: a real client's message should not be put in a link you share.

Everything is saved in the browser, including the whole session, so a refresh does not lose the analysis, the pasted answers or the final brief (`briefready.session.v2`). Nothing is sent anywhere unless the AI button is pressed.

## How it works

The analysis is rule-based and runs in the browser: vague-word detection, detail detection (numbers, dates, names, lists), area matching and a slot-based brief builder. The optional AI step calls a TanStack Start server function (`src/lib/analyse.functions.ts`) that uses the Lovable AI gateway.

The analysis itself is pure TypeScript in `src/lib/analysis.ts` (no React, no DOM), which is what most of the unit tests exercise; the rest cover the auth screens, the brief sections and routing. See `TESTING.md` for the current numbers. Link encoding for the client answer page lives in `src/lib/share.ts`.

## Stack

- TanStack Start (React, Vite, TypeScript)
- Lovable Cloud and the Lovable AI gateway for the optional AI step
- Main route: `src/routes/index.tsx`

## Run locally

Node 20 or newer (tested on Node 22.23.5).

```bash
npm install
npm run dev
```

The committed `.npmrc` sets `legacy-peer-deps=true`, because this dependency tree carries peer ranges npm 10 will not resolve on its own (without it, `npm install` stops with "Cannot read properties of null (reading 'edgesOut')"). If you prefer bun, `bun install && bun run dev` works with the committed `bun.lock`.

Build: `npm run build`. Tests: `npm test` (Vitest, jsdom). Type check: `npx tsc --noEmit`. See [TESTING.md](./TESTING.md) for what is covered and [ROADMAP.md](./ROADMAP.md) for what comes next.

## Project structure

```
src/routes/index.tsx          landing page, tool, review, final brief, client answer page
src/lib/analysis.ts           rule-based analysis: lexicon, areas, brief builder, corrections
src/lib/share.ts              client answer link encode/decode
src/lib/analysis.test.ts      unit tests for the analysis path
src/routes/api/analyse.ts     HTTP endpoint for external callers
src/lib/analyse.functions.ts  server function for the AI second opinion
src/lib/analyse.server.ts     AI gateway call
```

## Environment

The repository holds only public client values (project URL and publishable key). The AI gateway key is held server side by Lovable and is not in this repository.

## Built for

CodeCrafters India, Round 3 final. Built with [Lovable](https://lovable.dev).
