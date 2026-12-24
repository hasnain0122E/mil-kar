# Mil Kar (مل کر)

**One family. One verified case. Many hands.**

Mil Kar helps several welfare organisations fund one family's treatment before the surgery date.
Built for CodeStorm Hack Day Karachi 2026, Khidmat track.

- Live demo: TODO
- Video: TODO
- Team and contributions: TODO

All people, hospitals and organisations in the demo are made up. No real payments are made.

## Run it

    npm install
    cp .env.example .env.local   # then fill it in
    npm run dev

Tests: `npm test`. Deployment: see `docs/DEPLOY.md`.

## How it works

TODO: describe only what works on the live URL.

## Technology

Next.js, TypeScript, Tailwind CSS, Google Gemini, Firestore and Google Cloud Run.
Other libraries: Zod, qrcode, Vitest. Fonts: Figtree and Noto Nastaliq Urdu.

## How we used AI

- **In the product:** Google Gemini turns Urdu voice, photos and text into a draft case. People confirm, verify and decide.
- **While building:** we used Claude to plan the project and write the specs, the starter code in `src/core` and `src/server/gemini.ts`, and the deploy scripts. We used Claude Code to write the rest with us.

## Limits

TODO
