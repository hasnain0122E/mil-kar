# Design

## Architecture

One Next.js service on Vercel (Cloud Run is the backup). Hosted copies must use `STORE=firestore`, because Vercel runs several copies that do not share memory:

    Browser -> Next.js pages and /api routes -> Gemini (draft only)
                                             -> Store interface -> Firestore or memory

## Folders

    src/core/             pure logic and types (done, tested)
    src/core/rules.ts     every rule that changes a case or pledge, shared by both stores
    src/server/gemini.ts  Gemini call (done)
    src/server/store.ts   Store interface, memory store, picks one from STORE
    src/server/firestore-store.ts
    src/server/session.ts signed cookies, CNIC hash
    src/server/http.ts    errors, Zod validation and session checks for routes
    src/server/fields.ts  Zod rules for case fields
    src/server/partner.ts what one partner gets for one case
    src/server/dates.ts   today's date in Karachi
    src/server/seed.ts    demo data
    src/app/              pages and api routes
    src/components/       shared UI

## Data

Types are in `src/core/types.ts`. Firestore collections: `orgs`, `cases`, `pledges`, `accessLogs`, `mealLogs`, `files`.
- Pledge ID is `${caseId}_${orgId}`, and neither part contains `_`. A second pledge from the same organisation replaces its first and keeps its place in the bar
- `Org.joinedAt` is null until the organisation joins. The host counts as joined from the start
- Access log ID is `${caseId}_${orgId}_${window}`, where window is the time in ms divided by 600,000 and rounded down. Adding an ID that exists does nothing, so polling cannot create extra entries
- `files` holds the estimate photo as a base64 JPEG. Shrink it in the browser to 1280 px at most and keep the base64 under 700,000 characters, because a Firestore document is limited to 1 MiB
- Voice is sent to Gemini and never stored
- Filter and sort in code after reading a collection, so no composite index is needed at demo size
- Create Firestore with `ignoreUndefinedProperties: true`

## Store interface

    listCases(), getCase(id), getCaseByToken(token), createCase(c), updateCase(id, rule)
    listOrgs(), getOrg(id), createOrg(o), joinOrg(id, at)
    listPledges(caseId?), setPledgeStatus(id, status)
    pledge(caseId, org, amount) -> { ok: true } | { ok: false, reason, error, remaining? }
    addAccessLog(entry), listAccessLogs(caseId)
    listMealLogs(), saveFile(id, base64), getFile(id)
    reset(seed)

`updateCase()`, `pledge()` and `setPledgeStatus()` each run in one transaction. It reads the case and all its pledges, then calls a pure rule from `src/core/rules.ts`, which returns the changes or a refusal.

`pledge()` checks the case is verified or funded, and shared (or the pledger is the host). It refuses to change a pledge that is already paid. It leaves out this organisation's old pledge when working out the remaining gap. It then writes the pledge, and sets status `funded` and `fundedAt` when the gap reaches 0. If a changed pledge reopens the gap, it goes back to `verified` and `fundedAt` is cleared.

`setPledgeStatus()` moves one step forward only, while the case is verified or funded. When the gap is 0 and every pledge is `hospital_confirmed`, the case becomes `closed`. There is no route for closing.

Changing `amountNeeded` refuses a value below the pledged total, then works out the status again: `verified` while there is a gap, `funded` at 0 (or `closed` if every pledge is already confirmed). It never changes the status of a submitted, rejected or closed case.

In Firestore, do every read before any write. The memory store lives on `globalThis` so it survives hot reload. An empty Firestore loads the seed data on first use. `store.test.ts` also runs against Firestore when `FIRESTORE_EMULATOR_HOST` is set.

## Sessions

- Cookie `mk_session`: base64url JSON plus an HMAC-SHA256 signature using SESSION_SECRET. HttpOnly, SameSite=Lax, Secure in production, 12 hours. Compare signatures with `timingSafeEqual`
- Payload: `{ role: "staff" | "partner", orgId, exp }`. The server checks `exp`. Staff always use orgId `host`
- A partner session stops working when its organisation no longer exists or is no longer joined, for example after a reset. The partner joins again
- The family uses only the token in its link: 24 random bytes, base64url
- CNIC hash: HMAC-SHA256 of the 13 digits. Reject any other length

## API

All errors return `{ error: "short message" }` with a correct status code.

| Route | Who | Does |
|---|---|---|
| POST /api/intake/extract | public | multipart text, audio, image. Returns a DraftCase. Max 60 s audio and 8 MB in total. On failure returns 502 so the form opens. The browser stops recording at 60 s, and the server enforces the size |
| POST /api/cases | public | creates a `submitted`, `private` case. Name, phone, need type and amount are required. Returns `{ token }`. 400 for full consent without gap consent |
| GET /api/family/[token] | token | need type, status, amounts, pledge total and `segments`. No staff notes, organisation names or limits |
| POST /api/staff/login | public | PIN to session. Wait 500 ms after a wrong PIN |
| GET /api/staff/cases | staff | queue |
| GET, PATCH /api/staff/cases/[id] | staff | details, photo, duplicates, split, pledges, the host's name and limit, partner previews, logs. `?photo=0` leaves out the photo, for polling. Edit fields, but never consent |
| POST /api/staff/cases/[id]/decision | staff | `verify` or `reject`, for submitted cases only |
| POST /api/staff/cases/[id]/sharing | staff | `private`, `gap` or `full`, checked against consent. Only for verified or funded cases |
| POST /api/staff/cases/[id]/pledge | staff | pledge as the host |
| POST /api/staff/pledges/[id]/status | staff | move a pledge status forward |
| GET /api/staff/meals, GET /api/staff/impact | staff | forecast, numbers |
| POST /api/staff/reset | staff | reload the seed data |
| GET /api/org/join | public | the one-tap choices: ID and name of Demo Welfare B, C and D |
| POST /api/org/join | public | `{ orgId }` signs in as one of those three only and sets `joinedAt`. `{ name, maxPerCase }` creates a partner, or returns 409 if the name is taken. Both start a session |
| GET /api/org/cases, GET /api/org/cases/[id] | partner | only `partnerView()` output, plus my pledge, my suggested share, and my own name and limit. The list always uses the gap level, so only the single-case route can show a full case, and it writes the log first |
| POST /api/org/cases/[id]/pledge | partner | returns 409 with `remaining` when the amount is too high |

The split covers the remaining gap and counts only organisations that have joined and not pledged on this case. Return only this partner's share, never the limits of others. "Cover the rest" fills in the remaining gap plus this organisation's own unpaid pledge, because a new pledge replaces the old one.

`segments: number[]` holds pledge amounts only, oldest first, with no names or organisation IDs. The family API and `partnerView()` both return it for the funding bar.

A limit is only a guide: the form shows a short note above it and the server does not block.

Phone recordings arrive as `audio/webm` (Chrome) or `audio/mp4` (iPhone). Remove any `;codecs=` part. Send `audio/mp4` to Gemini as `audio/m4a`. Test this on a real iPhone.

## Screens

| Path | Purpose |
|---|---|
| / | What Mil Kar is, one main button "Madad chahiye", small links for staff and partners |
| /request | Three steps: tell, check, consent and send |
| /c/[token] | Family status, live |
| /staff | Login, then queue with status filters, QR code, reset, link to meals |
| /staff/cases/[id] | Verify, share, split, pledges, log |
| /staff/meals | Tomorrow's meals |
| /org/join | One tap for Demo Welfare B, C or D, or a new organisation's name and limit |
| /org | Shared gaps, live |
| /org/cases/[id] | Gap, my suggested share, "Cover the rest", pledge |

Rejected cases on /c/[token] say: "ہم اس درخواست کی تصدیق نہیں کر سکے۔ براہ کرم اپنے کیس ورکر سے بات کریں۔" and "We could not verify this request. Please speak to your caseworker." No reason is shown.

Pledge steps are labelled Pledged, Paid to hospital, Hospital confirmed for medical cases, and Pledged, Handed over, Confirmed for ration and food. The stored values are the same.

Every page needs loading, empty and error states. Use the current host for links and the QR code. On Cloud Run, read `x-forwarded-host` and `x-forwarded-proto`, or build links from `window.location.origin`.

## Visual design

Calm, warm and trustworthy. Not a typical dashboard template.
- Background `#FBF8F3`, ink `#14213D`, main action `#0F6B5C`, funding bar `#F2A71B`, danger `#B3261E`
- Latin text in Figtree and Urdu in Noto Nastaliq Urdu, both already bundled and set up in `layout.tsx` and `globals.css`, with the colours as Tailwind tokens (`bg-paper`, `text-ink`, `bg-action`, `bg-fund`, `text-danger`, `font-urdu`). Do not use `next/font/google`, because the build would need the internet. Give Urdu a line height of at least 2
- The **funding bar is the signature element**. It is one thick bar, and each organisation's pledge is a separate segment that slides in. Use it on the family, staff and partner pages
- Buttons are at least 48 px tall. Visible focus rings. Respect `prefers-reduced-motion`
- No gradients, no emoji as icons except the heart in the final message

## Seed data

All made up. Organisations: host "Demo Welfare A" (limit 1,50,000), "Demo Welfare B" (1,00,000), "Demo Welfare C" (60,000), "Demo Welfare D" (40,000). All support every need type. Only the host starts as joined.
Cases:
1. Verified, gap shared, both consents given: child surgery, Rs 3,50,000, needed 9 days from today, no pledges
2. Submitted: same patient name and hospital as case 1 with a different phone, so the duplicate flag shows
3. Submitted: ration request, Rs 12,000
4. Closed: Rs 80,000, fully funded and confirmed, with believable timestamps
Meal logs: three made-up locations, the last 28 days.
