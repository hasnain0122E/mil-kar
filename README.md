# Mil Kar (مل کر)

**One family. One verified case. Many hands.**

Mil Kar helps several welfare organisations fund one family's treatment before the surgery date.
We don't ask organisations to share their lists. We ask them to share the gap.

Built for CodeStorm Hack Day Karachi 2026, Khidmat track.

- Live demo: https://mil-kar.vercel.app
- Video: TODO
- Team and contributions: TODO

All people, hospitals and organisations in the demo are made up. No real payments are made.

## How it works

1. **Tell it once.** A family records its voice, adds a photo or types. Gemini drafts a form, and the family checks every field. If the microphone or Gemini fails, the form opens for typing.
2. **Verify once.** A caseworker sees possible duplicates with reasons, calls the hospital, then verifies or rejects.
3. **Share the gap.** Cases start private. The caseworker can share only what the family agreed to, and previews exactly what partners will see.
4. **Fund together.** Organisations join with a QR code, see the need, amount and date without a name, and pledge. The total can never pass the amount needed, even when two pledge at once.
5. **Live status.** The family follows a private link. The funding bar fills as pledges arrive.

Caseworkers can also follow each pledge until the hospital confirms it, see which partner opened a full case, and see a forecast of tomorrow's meals.

## Run it

    npm install
    cp .env.example .env.local   # then fill it in
    npm run dev

Tests: `npm test`. Deployment: see `docs/DEPLOY.md`.

## Technology

Next.js, TypeScript, Tailwind CSS, Google Gemini and Firestore, hosted on Vercel.
Other libraries: Zod, qrcode, Vitest. Fonts: Figtree and Noto Nastaliq Urdu.

    Browser -> Next.js pages and /api routes -> Gemini (draft only)
                                             -> Firestore

- The rules for pledges, sharing and status are in `src/core/rules.ts` and run inside one database transaction
- Partners get case data only through `partnerView()` in `src/core/visibility.ts`
- A CNIC is never stored, only a keyed hash of it
- Pages update by asking the server every 2 seconds

## How we used AI

- **In the product:** Google Gemini turns Urdu voice, photos and text into a draft case. It never verifies, rejects or ranks a family. People confirm, verify and decide.
- **While building:** we used Claude to plan the project and write the specs, starter code and deploy scripts. We used Claude Code to write and test most of the rest with us.

## Limits

- This is a demo. Pledges are statuses only, and no money moves
- Anyone with the join link can join as an organisation. Real use needs checked accounts
- Caseworkers share one PIN
- Reading a voice note can take up to 45 seconds. After that the form opens for typing
- Duplicate flags compare only cases inside Mil Kar
