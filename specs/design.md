# Design

## Architecture

One Next.js service on Cloud Run:

    Browser -> Next.js pages and /api routes -> Gemini (draft only)
                                             -> Store interface -> Firestore or memory

## Folders

    src/core/             pure logic and types (done, tested)
    src/server/gemini.ts  Gemini call (done)
    src/server/store.ts   Store interface, memory store, picks one from STORE
    src/server/firestore-store.ts
    src/server/session.ts signed cookies, CNIC hash
    src/server/seed.ts    demo data
    src/app/              pages and api routes
    src/components/       shared UI

## Data

Types are in `src/core/types.ts`. Firestore collections: `orgs`, `cases`, `pledges`, `accessLogs`, `mealLogs`, `files`.
- Pledge ID is `${caseId}_${orgId}`. A second pledge from the same organisation replaces its first
- `files` holds the estimate photo as a base64 JPEG. Shrink it in the browser to 1280 px at most and keep the base64 under 700,000 characters, because a Firestore document is limited to 1 MiB
- Voice is sent to Gemini and never stored
- Filter and sort in code after reading a collection, so no composite index is needed at demo size
- Create Firestore with `ignoreUndefinedProperties: true`

## Store interface

    listCases(), getCase(id), getCaseByToken(token), createCase(c), updateCase(id, patch)
    listOrgs(), getOrg(id), createOrg(o)
    listPledges(caseId?), setPledgeStatus(id, status)
    pledge(caseId, org, amount) -> { ok: true } | { ok: false, reason, remaining }
    addAccessLog(entry), listAccessLogs(caseId)
    listMealLogs(), saveFile(id, base64), getFile(id)
    reset(seed)

`pledge()` runs in one transaction. It reads the case and all its pledges, checks the case is verified and shared (or the pledger is the host), and leaves out this organisation's old pledge when working out the remaining gap. It then writes the pledge, and sets status `funded` and `fundedAt` when the gap reaches 0. If a changed pledge reopens the gap, it goes back to `verified`.
In Firestore, do every read before any write. The memory store lives on `globalThis` so it survives hot reload.

## Sessions

- Cookie `mk_session`: base64url JSON plus an HMAC-SHA256 signature using SESSION_SECRET. HttpOnly, SameSite=Lax, Secure in production, 12 hours. Compare signatures with `timingSafeEqual`
- Payload: `{ role: "staff" | "partner", orgId }`. Staff always use orgId `host`
- The family uses only the token in its link: 24 random bytes, base64url
- CNIC hash: HMAC-SHA256 of the 13 digits. Reject any other length

## API

All errors return `{ error: "short message" }` with a correct status code.

| Route | Who | Does |
|---|---|---|
| POST /api/intake/extract | public | multipart text, audio, image. Returns a DraftCase. Max 60 s audio and 8 MB in total. On failure returns 502 so the form opens |
| POST /api/cases | public | creates a `submitted`, `private` case. Returns `{ token }` |
| GET /api/family/[token] | token | status, amounts and pledge total. No staff notes and no organisation limits |
| POST /api/staff/login | public | PIN to session. Wait 500 ms after a wrong PIN |
| GET /api/staff/cases | staff | queue |
| GET, PATCH /api/staff/cases/[id] | staff | details, photo, duplicates, split, logs. Edit fields |
| POST /api/staff/cases/[id]/decision | staff | `verify` or `reject` |
| POST /api/staff/cases/[id]/sharing | staff | `private`, `gap` or `full`, checked against consent |
| POST /api/staff/cases/[id]/pledge | staff | pledge as the host |
| POST /api/staff/pledges/[id]/status | staff | move a pledge status forward |
| GET /api/staff/meals, GET /api/staff/impact | staff | forecast, numbers |
| POST /api/staff/reset | staff | reload the seed data |
| POST /api/org/join | public | creates a partner and a session |
| GET /api/org/cases, GET /api/org/cases/[id] | partner | only `partnerView()` output, plus my pledge and my suggested share |
| POST /api/org/cases/[id]/pledge | partner | returns 409 with `remaining` when the amount is too high |

A partner's split covers itself and the other organisations that have not pledged yet. Return only this partner's share, never the limits of others.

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
| /org/join | Organisation name and limit |
| /org | Shared gaps, live |
| /org/cases/[id] | Gap, my suggested share, pledge |

Every page needs loading, empty and error states. Use the current host for links and the QR code. On Cloud Run, read `x-forwarded-host` and `x-forwarded-proto`, or build links from `window.location.origin`.

## Visual design

Calm, warm and trustworthy. Not a typical dashboard template.
- Background `#FBF8F3`, ink `#14213D`, main action `#0F6B5C`, funding bar `#F2A71B`, danger `#B3261E`
- Latin text in Figtree and Urdu in Noto Nastaliq Urdu, both already bundled and set up in `layout.tsx` and `globals.css`, with the colours as Tailwind tokens (`bg-paper`, `text-ink`, `bg-action`, `bg-fund`, `text-danger`, `font-urdu`). Do not use `next/font/google`, because the build would need the internet. Give Urdu a line height of at least 2
- The **funding bar is the signature element**. It is one thick bar, and each organisation's pledge is a separate segment that slides in. Use it on the family, staff and partner pages
- Buttons are at least 48 px tall. Visible focus rings. Respect `prefers-reduced-motion`
- No gradients, no emoji as icons except the heart in the final message

## Seed data

All made up. Organisations: host "Demo Welfare A" (limit 1,50,000), "Demo Welfare B" (1,00,000), "Demo Welfare C" (60,000), "Demo Welfare D" (40,000). All support every need type.
Cases:
1. Verified, gap shared, both consents given: child surgery, Rs 3,50,000, needed 9 days from today, no pledges
2. Submitted: same patient name and hospital as case 1 with a different phone, so the duplicate flag shows
3. Submitted: ration request, Rs 12,000
4. Closed: Rs 80,000, fully funded and confirmed, with believable timestamps
Meal logs: three made-up locations, the last 28 days.
