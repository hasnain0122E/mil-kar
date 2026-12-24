# Mil Kar: rules for coding agents

Mil Kar (مل کر, "together") lets several welfare organisations fund one family's treatment before the surgery date.
Main line: **"We don't ask organisations to share their lists. We ask them to share the gap."**

This is a hackathon MVP. **Submission deadline: 5:00 AM PKT, 25 December 2026.** Feature freeze: 4:05 AM.

## Read before coding

1. `specs/requirements.md`: what to build, with acceptance checks
2. `specs/design.md`: data, API, screens, visual design
3. `specs/tasks.md`: order of work. Tick each box when its check passes

The specs win over your own ideas. If a spec is wrong or impossible, change the spec in the same commit and say so in one line.

## Commands

- `npm run dev`: local app at http://localhost:3000
- `npm test`: core logic tests
- `npm run typecheck`, `npm run lint`, `npm run build`
- `PROJECT_ID=... bash scripts/deploy.sh`: deploy to Cloud Run

Before saying a phase is done, run test, typecheck and build, and try the flow in the running app.

## Stack (do not change)

- Next.js 16 App Router, TypeScript, Tailwind CSS 4, one repo and one service
- Gemini through `@google/genai`, server side only
- Hosted on Vercel, with Cloud Run as the backup. Firestore when hosted, in-memory store for local work, both behind one `Store` interface
- Live updates by polling every 2 seconds. No websockets and no Firebase client SDK
- No new dependency unless a spec needs it

## Already written and tested: use it, do not rewrite it

- `src/core/types.ts`: all data shapes
- `src/core/split.ts`: funding split suggestion
- `src/core/duplicates.ts`: duplicate flags
- `src/core/visibility.ts`: what partners may see
- `src/core/meals.ts`: tomorrow's meals
- `src/server/gemini.ts`: voice, photo and text into a draft case

## Rules that must never break

1. **People decide.** AI only drafts. It never verifies, rejects, ranks or scores a family.
2. **Partners get case data only through `partnerView()`.** Never return a raw `Case` from an `/api/org/*` route.
3. **Sharing starts private** and needs the family's consent flag, checked on the server.
4. **Never store or log a raw CNIC.** Store only its HMAC. Never log request bodies.
5. **Total pledges never exceed the amount needed.** Enforce this inside one store transaction.
6. **No real payments.** Show statuses only, and show the "Demo data, no real payments" label on every page.
7. **Every full-case view by a partner is written to the access log**, at most once per organisation, per case, per 10 minutes, so that polling does not flood it.
8. **Every API route checks its session on the server** and validates input with Zod.
9. **If Gemini fails, the manual form opens** with everything typed so far. The demo must never dead-end.
10. Demo data uses made-up people, hospitals and organisations only. Never use a real organisation's name or logo.
11. Secrets live in `.env.local` or Secret Manager. Never put them in code, client bundles or git.

## Style

- Small files and plain names. No abstraction that is used only once.
- Mobile first: check every page at 375 px wide.
- UI text is short and simple. Urdu text uses `lang="ur"` and `dir="rtl"`.
- Money shows as `Rs 3,50,000` using `Intl.NumberFormat("en-IN")`.
- Commit after each working phase with a clear message.

## Next.js

This version may differ from your training data. When unsure, read the matching guide in `node_modules/next/dist/docs/`. In particular, `params`, `cookies()` and `headers()` are async.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
