# BriefReady — product roadmap

BriefReady turns a vague client message into a brief that says what is settled, what is vague and what nobody mentioned. It is built for small studios: one person selling, one person building, and every project starting with a message on WhatsApp.

This roadmap is ordered by the problem it removes, not by how interesting it is to build.

---

## Next: the change request (message two)

**The problem.** The brief is not where studios lose money. The second message is. Three days after approval the client says "also can we add a booking page, and can the colours be warmer". Now the studio either eats the work or has an awkward conversation about money. Most small studios eat it, because they have no record of what was agreed and no quick way to price the difference.

**What it does.** Paste the later message. BriefReady compares it against the approved brief and answers three questions in one screen:

1. What is genuinely new — a page, a feature, an audience that was not in the approved brief.
2. What changed — a date moved, a budget moved, a section that used to say "To be confirmed" is now answered.
3. What it costs to say yes — a draft change request with the new items listed and a price line, ready to send.

**Why it is the right next build.** It uses the engine that already exists: the same nine areas, the same confirmed/unclear/missing marks, the same approved-and-locked brief as the reference point. The approval stamp shipped in this build is the anchor the comparison needs: without a locked version there is nothing to compare against.

**What it needs.** The approved brief as a versioned record (partly built: the stamp and the lock), a diff between two analyses, and a rate card the studio fills in once so the price line is theirs, not ours.

**What it must not do.** Invent a price. It drafts a line from the studio's own rate card and leaves the number for a person to confirm.

---

## Then: a record of what was agreed

**The problem.** "I never agreed to that" ends arguments only if there is a record.

**What it does.** Every approved brief keeps its date, its version and the message it came from. When the client asks what was agreed in March, the answer is one link, not a search through WhatsApp.

**Why it follows the change request.** A comparison is only as good as the version it compares to. Versioning turns the single stamp into a history.

---

## Then: the price line without a rate card

**The problem.** A studio that has never written down its prices cannot price a change request in ten seconds.

**What it does.** Build a simple rate card from the studio's own past briefs: what a page costs them, what a booking flow costs them. The change request then prices itself from that.

**Why it is later.** It needs a few approved briefs to be useful, and it is the first feature that asks the studio to type numbers. It should come after the change request proves the demand.

---

## Then: more than one message at a time

**The problem.** Real projects arrive as a thread: a WhatsApp message, a call, an email with a floor plan, a voice note. Today BriefReady reads one message at a time and the user has to paste the important parts.

**What it does.** Add messages to the same request. Each one is analysed, and the brief accumulates, showing which message settled which gap.

**Why it is not first.** It makes capture easier but does not remove a money problem. It is a convenience until the change request exists.

---

## Later: a place the client can look

**The problem.** The client asks "what did we agree" and the studio forwards a PDF that is already out of date.

**What it does.** A read-only page per approved brief, with the change requests attached. The client sees the same document the studio does.

**Why it is last.** It is a hosting and permissions product on top of a document product. Worth doing once studios are sending change requests regularly.

---

## What this product will not do

- **No model in the numbers.** Budget, deadline and money lines are extracted by rules, so the same message gives the same brief every time, and every line can be traced to the sentence it came from. Interpretation (reading an image, judging a creative) is where a model belongs, and that is not the job here.
- **No invented detail.** A gap says "To be confirmed". A brief that looks complete but is guessed is worse than a brief with holes in it, because the holes are the questions worth asking.
- **No silent edits after approval.** Once a brief is approved it is stamped and locked. If it changes, the change is visible.
