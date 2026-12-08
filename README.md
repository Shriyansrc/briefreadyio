# BriefReady

Turn a vague client message into a clear brief.

Paste what the client sent. BriefReady marks what is settled, what is vague and what nobody said, then writes the brief and the questions to send back.

Live app: https://briefreadyio.lovable.app

## What it does

1. **Review**: highlights the client's message. Specific details are marked as confirmed, vague words ("modern", "simple", "fast") as unclear, and areas nobody mentioned (budget, deadline, audience, scope, look and brand, platform, content and assets, decision maker, success measure) as missing.
2. **Brief**: a draft brief built only from what the client wrote. Anything unknown says "To be confirmed". Nothing is invented.
3. **Questions**: a ranked list of questions to send back, each with a reason. Add, edit or remove them.
4. **Deliverables**: a checklist of what to build, with the client's own wording as evidence.
5. **Final brief**: paste the client's answers and get a structured brief (summary and goals, deliverables, target audience, budget and exact timeline, brand and competitor context, constraints). Each fact appears once, missing items say "Not given". Editable title, Download .txt, Save as PDF, Copy.
6. **AI second opinion (optional)**: one button sends the message to an AI service to sharpen the questions. It only runs when pressed. The rule-based result is complete without it.

Past requests are saved in the browser (localStorage). Nothing is sent anywhere unless the AI button is pressed.

## How it works

The analysis is rule-based and runs in the browser: vague-word detection, detail detection (numbers, dates, names, lists), area matching and a slot-based brief builder. The optional AI step calls a TanStack Start server function (`src/lib/analyse.functions.ts`) that uses the Lovable AI gateway.

## Stack

- TanStack Start (React, Vite, TypeScript)
- Lovable Cloud and the Lovable AI gateway for the optional AI step
- Main route: `src/routes/index.tsx`

## Run locally

```bash
npm install
npm run dev
```

Build: `npm run build`.

## Project structure

```
src/routes/index.tsx          landing page, tool, final brief builder, footer
src/routes/api/analyse.ts     HTTP endpoint for external callers
src/lib/analyse.functions.ts  server function for the AI second opinion
src/lib/analyse.server.ts     AI gateway call
```

## Environment

The repository holds only public client values (project URL and publishable key). The AI gateway key is held server side by Lovable and is not in this repository.

## Built for

CodeCrafters India, Round 2. Built with [Lovable](https://lovable.dev).
