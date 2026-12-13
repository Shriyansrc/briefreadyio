# BriefReady — what it does today

Everything below is built and working in this repository. Nothing here is planned or partial.

## Capture the request

- Paste a client message from WhatsApp, email or a form. No fields to fill in first.
- Three built-in samples (clothing brand, logo for a cafe, booking app), each one click from a finished brief.
- **Load an example brief** goes from a cold page to a finished brief in one click, for anyone evaluating the product.

## Read it honestly

- Every sentence is marked **confirmed**, **unclear** or **missing**, with the reason for the mark.
- Vague words ("modern", "premium", "ASAP", and Hinglish equivalents such as "jaldi", "thoda") are underlined with the exact question to ask.
- Nine areas are tracked: budget, deadline, audience, scope, look and brand, platform, content and assets, decision maker, success measure.
- You can overrule any mark. The correction is remembered and applied to later messages.
- Greetings, self-introductions and sign-offs are recognised and never treated as requirements.
- Sentences are split without breaking on titles and abbreviations ("Dr.", "Mr.", "e.g.", "a.m.") or on decimals ("1.2 lakh").

## Send the questions back

- A ready message with the biggest gaps first, editable, with any question removable.
- **Client answer link**: the questions travel inside a link, the client answers with no account, and sends back a reply link. Nothing is stored on a server.
- Paste the client's answer, or their reply link, and the brief rebuilds with it.

## Write the brief

- The project brief is written only from what was confirmed. Anything else says "To be confirmed", so nothing is guessed.
- A final brief built from the request plus every answer, in six sections.
- Deadlines come from the delivery, not from a dependency: "our photographer sends photos by 5 January" does not become the deadline when the client also said "live by 20 January".
- The client is named once per sentence, then "they", "their" or "them".
- No approval line is invented when the message names nobody.
- **Add a custom section**: a titled section of your own, editable, removable, and included in the export.
- **Client approved** stamps the brief with the date, locks that version, and carries the approval into the exported file. Any later edit is flagged rather than silently passed off as approved.
- Export as `.txt` or print to PDF. The export carries the same sections, in the same order, as the screen.

## Keep the work

- Requests, answers and briefs survive a refresh and a closed tab.
- A saved-request strip reopens any earlier request, with its brief and answers.
- If the message box holds a newer draft than the results on screen, the page says so instead of showing two different messages as if they matched.
- Signed in, saved requests and remembered corrections follow the person to another browser. Signed out, everything stays in the browser.
- The demo login is a sample session: it never writes to the account, so the next visitor starts clean.

## Accounts

- Email and password sign-in, sign-up, password reset, sign out.
- Google and Lovable sign-in.
- A demo account printed on the sign-in screen, with a fill button, and the same box kept on the sign-up screen because a new account needs a confirmation email first.

## Languages

- English, Hinglish and Devanagari Hindi are detected and handled. Detection only: the product does not translate.

## Deliberate limits

- No model writes the numbers. Budget, deadline and money lines are extracted by rules, so the same message always gives the same brief.
- Nothing is invented to fill a gap: an unknown says "To be confirmed".
- The brief is a document, not a contract. Sign-off is recorded as a date and a locked version, not a legal signature.
