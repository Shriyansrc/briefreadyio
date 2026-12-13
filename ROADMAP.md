# Roadmap

Dated, smallest-first. Nothing here is a promise of a date; the dates are when each step is worth starting.

## Accounts (12 Dec 2026)

- Email and password sign-up, sign-in, sign-out and password reset, on the project's built-in backend.
- One demo account, printed on the sign-in screen with a one-click fill, holding sample data only.
- A signed-in account keeps its saved requests and its remembered corrections in its own Supabase user_metadata, so they follow the person to another browser. No new table, no migration.
- Signed-out visitors keep the whole tool, and the client answer link stays account-free.

## Done before the Round 3 submission (Dec 2026)

- Click-to-change review labels, remembered across requests (`briefready.overrides.v1`).
- Hinglish and Devanagari Hindi detection with a vague-word lexicon.
- Client answer page: shareable question link, reply link, answers feed the final brief.
- Session survives a hard refresh (`briefready.session.v2`); mobile layout fixed at 390px.
- Final brief no longer lifts "because of" / "due to" / "of" into the context line.
- Unit tests on the analysis path, README, TESTING and this roadmap.

## 12-20 Dec 2026 - the first week after the final

- **12 Dec:** watch the first ten real requests (the "Past requests" list) for wrong labels and add the missing words to the lexicon, not to the code.
- **15 Dec:** make the brief builder handle plurals and page lists it currently misses ("6 page site", "a 5 page and 2 blog pages"). Add the failing sentence to the tests first.
- **18 Dec:** put the analysis behind a version tag (`analysis.v1`) so a saved correction can be replayed against a newer lexicon without surprises.
- **20 Dec:** a short in-app "how to read the labels" line for first-time users, dismissible, once.

## Jan 2027 - make the corrections worth keeping

- Export and import the correction store as a small JSON file, so a freelancer can move browsers or machines.
- Per-area override counts ("you have corrected Budget 6 times") so the app can suggest a lexicon change instead of a silent override.
- Better `finalFor` clause lifting: reasons, conditions and approvals ("if the payment clears", "subject to my partner's OK").
- A second AI opinion that only ever proposes, never replaces, and is diffed against the rule-based result.

## Feb 2027 - the client side

- The answer page becomes resumable: keep answers in `localStorage` keyed by the link payload so a half-filled page survives a refresh.
- Optional Supabase storage for teams that want a dashboard of outstanding questions, off by default and never for links created by the public build.
- Question ordering learned from which answers clients actually give.

## Mar 2027 - hardening

- Playwright end-to-end suite over the same journeys listed in TESTING.md, run on every push.
- Localisation of the interface strings (Hindi first), not only of the lexicon.
- Accessibility pass with a screen reader over the review list and the label buttons.
- Split `src/routes/index.tsx` (still one file) into route components once the interaction model stops changing weekly.
