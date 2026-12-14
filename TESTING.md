# Testing

Two layers: an automated suite on the analysis, the brief and the accounts, and journeys run by hand in a browser.

```bash
npm install
npm test           # Vitest, 38 tests in 4 files
npx tsc --noEmit   # type check
npm run build      # production build
```

Results on commit `c507361` (14 December 2026): **38 tests in 4 files, all passing**, about three seconds. Type check clean, production build completes.

## Automated tests

Vitest 4 with Testing Library in jsdom.

| File                               | Tests | What it pins down                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/lib/analysis.test.ts`         | 23    | Vague words make a point Unclear and the reason quotes the word; a word the user adds ("snazzy") is picked up on the next request. Hinglish is detected and "jaldi" / "thoda" are flagged; a Hinglish budget stays Confirmed while "Paisa kam hai" produces a budget question. Devanagari input is detected and "जल्दी" / "थोड़ा" are flagged. A label change is applied, the reason says the user changed it, and the same vague word in a different sentence is corrected too; a settled point stops generating a question; empty overrides are a no-op. Deadline extraction takes the delivery, not a dependency. The brief writer keeps "because of a winter sale" as "Context: A winter sale" and an unstated budget as "not given". Answer links round-trip a question set and a reply's answers, drop empty answers and return null on junk payloads. |
| `src/test/auth-screen.test.tsx`    | 7     | Sign in, sign up, reset, the demo box, and the confirmation email note on the sign-up screen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/test/brief-sections.test.tsx` | 7     | Custom sections, the export, the written date ("13 December 2026"), and the exact facts handed to the AI, including that a placeholder is never handed to it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/test/app-routing.test.tsx`    | 1     | The app renders and routes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

## Journeys run by hand

Re-checked on the live site (`briefreadyio.lovable.app`) on 14 December 2026:

| #   | Journey                        | Result                                                                                                                                                                                                              |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Load the example brief         | 58 words, 3 confirmed, 4 unclear, 3 never mentioned, 11 deliverables, 8 questions. Pass                                                                                                                             |
| 2   | Analyse a Hinglish message     | Detected as Hinglish with the note that Hinglish and Hindi vague words are checked as well as English; "jaldi" (deadline), "thoda" and "kam" (budget), "accha" (look and brand) flagged, areas marked from it. Pass |
| 3   | Add a section on the Brief tab | Section added, editable, removable, included in the brief; unknowns read "To be confirmed". Pass                                                                                                                    |
| 4   | Edit the box after analysing   | The page says the results are for the message that was analysed and the box holds a newer draft. Pass                                                                                                               |
| 5   | Sign-in screen                 | Demo account with a fill button, Continue with Google, Continue with Lovable, email and password, forgot password. Pass                                                                                             |
| 6   | Client answer link panel       | "Ask the client without an account" offers a link to create and a path to add their answers, with the note that nothing is stored on a server. Pass, but the generated link itself was not opened in this pass      |

Run in earlier rounds on earlier builds, kept for the record and **not re-run for this submission**, so the counts measured then do not apply to the current build:

- Paste a Hinglish message and analyse; click a label button and watch the counts, questions and deliverables rebuild; add a vague word and re-analyse.
- Hard refresh after analysing and answering: analysis, source text, answers and final brief restored from `briefready.session.v2`.
- Create a client answer link, open it in a second tab, answer the questions, create the reply link, paste it back into the final brief.
- Wording: the winter-sale context line; an empty input refused with "Paste a longer message first."; junk input analysed without a crash; a 120 sentence paste completing; a script-injection string rendered as text with no script run; a double-click on Analyse producing one analysis.
- Mobile at 390px: saved-request chips, the tab strip, the label buttons and the share box, and the background cubes hidden below 560px.
- Accounts: sign in as the demo account; save a request and a correction while signed in and reload; the signed-out journey start to final brief; a client answer link opened signed out.

## Not covered yet

- No automated end-to-end suite. The journeys above are run by hand, not committed as a test run.
- Safari and Firefox were not exercised.
- The AI second opinion was not re-tested against the live gateway in this round.
