# Claude Code prompts

Open Claude Code inside this folder. Paste one prompt at a time and wait for it to finish. Commit after each one.
If the chat gets long, run `/clear` between phases. The specs hold everything it needs.

---

## Prompt 0. Check the setup (2 minutes)

```
Read AGENTS.md, then specs/requirements.md, specs/design.md and specs/tasks.md.
Run npm install, npm test, npm run typecheck and npm run build. Fix only what fails.
Check that .env.local exists and is ignored by git. Do not print its values.
Then make the first git commit. Do not build any features yet.
Finish with a short list: what passed, and anything in the specs that is unclear or contradictory.
```

**While it runs, a teammate should do the Google Cloud setup in `docs/DEPLOY.md`.**

---

## Prompt 1. Backend

```
Do Phase 1 in specs/tasks.md. Follow specs/design.md exactly.

Order:
1. src/server/session.ts, src/server/store.ts with the memory store, and src/server/seed.ts
2. Tests for the pledge rules, written before the pledge code
3. Every API route in the design table, with Zod validation and a session check in each
4. src/server/firestore-store.ts with the same behaviour, using a transaction for pledge()

Reuse src/core and src/server/gemini.ts. Do not rewrite them.
Partner routes may only return partnerView() output, the partner's own pledge and its own suggested share.

Then start the app with STORE=memory and use curl to prove this path works:
create a case, staff login, verify, share the gap, join as a partner, pledge, read the family status.
Also prove these fail: a staff route without a session, sharing without consent, a pledge above the remaining gap.
Run test, typecheck and build. Tick the finished tasks and commit.
```

---

## Prompt 2. The main path screens

```
Do Phase 2 in specs/tasks.md. Read the Screens and Visual design sections of specs/design.md first.

Build in this order, and check each at 375 px wide before the next:
1. The shared FundingBar component and the page layout with the "Demo data, no real payments" label
2. /request: record voice with MediaRecorder, or photo, or text. Then an editable form. Then consent
3. /staff and /staff/cases/[id]
4. /org/join, /org and /org/cases/[id]
5. /c/[token] with polling every 2 seconds and the final message

If the microphone is refused or /api/intake/extract fails, open the manual form with a short friendly message.
Shrink photos in the browser before upload.

Then run the full demo path in docs/DEMO.md in the running app and fix what breaks.
Run test, typecheck, lint and build. Tick the finished tasks and commit.
```

**Now deploy:** `PROJECT_ID=your-project bash scripts/deploy.sh`

---

## Prompt 3. Complete the product

```
Do Phase 3 in specs/tasks.md, in this order: QR code and reset, meals page, pledge statuses,
access log, landing page. Build the impact panel only if I say there is time.

Keep the same visual style. Every number on screen must come from stored data.
Run test, typecheck, lint and build. Tick the finished tasks and commit.
```

**Deploy again.**

---

## Prompt 4. Try to break it

```
Act as a strict reviewer who did not write this code. The live URL is: PASTE_URL_HERE

Check each rule under "Rules that must never break" in AGENTS.md by testing it, not by reading only.
In particular:
- Call every /api/org route as a partner that has not pledged. Search the raw JSON for a patient name,
  phone, hospital, area, applicant name, CNIC hash and family token. None may appear
- Send two pledges at the same moment that together pass the gap
- Try staff routes with no cookie, a partner cookie and an edited cookie
- Set a wrong GEMINI_API_KEY locally and confirm the manual form still works
- Search the built client files for secrets

Fix only real failures, with the smallest change. No new features and no refactoring.
Report each check as passed, or failed and fixed.
```

---

## Prompt 5. Prepare the submission

```
Complete README.md for the Devpost judges. Describe only features that work on the live URL.
Fill in the live link, run steps, architecture, AI use and limits. Leave team names for me.
Remove unused code and files. Check that git history and files contain no secrets.
Run test, typecheck, lint and build, then commit.
Finally, write a Devpost description of under 300 words with the same facts.
```

---

## When something breaks

```
This is broken: [what you did, what you expected, what happened, exact error].
Find the cause before changing anything. Make the smallest fix, prove it works, then commit.
Do not refactor.
```

For a failed deploy, paste the output of:
`gcloud run services logs read mil-kar --region asia-south1 --limit 50`

## If two people use Claude Code at the same time

Run Prompt 1 alone first. After it is committed and pushed, split Prompt 2 on separate git branches:
one person takes steps 1 and 2, then 5. The other pulls the finished FundingBar after step 1, then takes steps 3 and 4.
Merge before Prompt 3.
