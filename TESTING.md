# Testing

Two layers: unit tests on the analysis path (`npm test`), and the journeys below, run by hand in a browser against the dev server at desktop width and at 390px.

```bash
npm install
npm test          # Vitest, 15 tests
npm run dev       # http://localhost:8080
```

## Unit tests - `src/lib/analysis.test.ts`

All passing (15 tests, `npx vitest run`, Node 22.23.5).

| Area | What it pins down |
| --- | --- |
| Vague words | "modern" in a sentence makes that point Unclear and the reason quotes the word; a word the user added (`snazzy`) is picked up on the next request. |
| Hinglish | A Hinglish message is detected as Hinglish, "jaldi" and "thoda" are flagged, and "Budget 25 hazar" stays a Confirmed budget while "Paisa kam hai" produces a budget question. |
| Hindi | Devanagari input is detected as Hindi and "जल्दी" / "थोड़ा" are flagged. |
| Corrections | A label change is applied, the reason says the user changed it, and the same vague word in a *different* sentence is corrected too. A settled point stops generating a question. Empty overrides are a no-op. |
| Final brief | "because of a winter sale" produces "Context: A winter sale", never "Of a winter sale"; an unstated budget says "not given"; a pasted answer lands in the brief. |
| Answer links | A question set round-trips through the link, a reply's answers come back in order, empty answers are dropped, junk payloads return null. |

## Journeys run in the browser (Chromium, dev server)

| # | Journey | Result |
| --- | --- | --- |
| 1 | Paste a Hinglish message, Analyse | Detected language: Hinglish; 2 confirmed, 2 unclear, 6 missing; "jaldi" and "thoda" flagged. Pass |
| 2 | Click "Confirmed" on the unclear Deadline point | Label flips, counts move to 2/2/6, questions and deliverables rebuild, `briefready.overrides.v1` holds `deadline|jaldi`. Pass |
| 3 | Add a vague word ("snazzy") | Stored in the override list, re-analysis keeps the earlier correction. Pass |
| 4 | Hard refresh after analysing and answering | Analysis, source text, answers and final brief all restored from `briefready.session.v2`. Pass |
| 5 | Create client answer link, open it in a second tab | Question page renders all 7 questions, no account, no server call. Pass |
| 6 | Answer the questions, create the reply link, paste it back | "7 answers added from the client's link"; budget 40,000 rupees, audience and assets appear in the final brief. Pass |
| 7 | Winter-sale wording | Brief shows "Context: A winter sale." Pass |
| 8 | Empty input / "hi" | Refused with "Paste a longer message first." Pass |
| 9 | Junk input ("asdkj qwpoe zxcmn") | Analyses to 1 unclear + 9 missing, no crash. Pass |
| 10 | Very long paste (120 sentences) | Completes, 120 unclear, no freeze. Pass |
| 11 | Script-injection string in the message | Rendered as text, `window.__pwned` never set. Pass |
| 12 | Double-click Analyse | One analysis, no duplicate state. Pass |
| 13 | Mobile 390px: saved-request chips | Stacked, no overlap, Forget buttons reachable, no horizontal scroll. Pass |
| 14 | Mobile 390px: tab strip | Wraps to two rows, "Deliverables 15" and "Final brief" fully visible, nothing clipped. Pass |
| 15 | Mobile 390px: label buttons and share box | Label buttons fit inside the viewport (right edge 378 of 390), share box readable. Pass |
| 16 | Mobile 390px: background cubes | Hidden below 560px and `pointer-events: none` at every width. Pass |

## Accounts (12 Dec 2026)

| # | Journey | Result |
| --- | --- | --- |
| 17 | Sign in as the demo account from the sign-in screen | Signs in, header shows the email, tool unchanged. Pass |
| 18 | Save a request and a correction while signed in, reload | Request and correction come back from the account. Pass |
| 19 | Signed-out journey, start to final brief | Identical to before, no wall, no prompt. Pass |
| 20 | Client answer link opened signed out | Opens and answers with no account. Pass |

## Not covered yet

- No automated end-to-end suite; the journeys above are scripted with Puppeteer but not committed as a test run.
- Safari and Firefox were not exercised.
- The AI second opinion was not re-tested against the live gateway in this round.
