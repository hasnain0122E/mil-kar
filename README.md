<div align="center">

<img src="docs/media/banner.jpg" alt="Mil Kar مل کر. One family. One verified case. Many hands." width="100%">

### We don't ask organisations to share their lists.<br>We ask them to share the gap.

**[Open the live demo](https://mil-kar.vercel.app)** · **[Watch the 48-second film](docs/media/mil-kar.mp4)** · **[Read the specs](specs/requirements.md)**

*Built for CodeStorm Hack Day Karachi 2026, Khidmat track*

</div>

---

## Nine days

A mother in Karachi has nine days to pay for her child's surgery. The estimate is **Rs 3,50,000**.

One welfare organisation can give Rs 1,50,000. The rest may exist in the same city, but no one can see that Rs 2,00,000 is missing. So she tells her story again, at another office, to another stranger.

**Mil Kar** (مل کر, "together") lets her tell it once, and lets everyone fund the same gap.

<img src="docs/media/fund-together.gif" alt="Four organisations fill one funding bar until it is fully funded" width="100%">

## One case, three screens

| The family tells it once | Organisations see only the gap | The family sees it happen |
|:---:|:---:|:---:|
| <img src="docs/media/tell.png" alt="Request page with voice, photo and text" width="250"> | <img src="docs/media/gap.png" alt="Partner page with amount, date and pledge form, and no name" width="250"> | <img src="docs/media/fam3.png" alt="Status page saying the treatment is arranged" width="250"> |
| Voice, photo or text. AI drafts, she checks | The need, the amount, the date. No name | Live, on a private link |

## How it works

1. **Tell it once.** Gemini turns Urdu voice, a photo or text into a draft. The family checks every field. If the microphone or Gemini fails, the form opens for typing.
2. **Verify once.** A caseworker sees possible duplicates with reasons, calls the hospital, then decides.
3. **Share the gap.** Every case starts private. Only what the family agreed to can be shared, with a preview of exactly what partners will see.
4. **Fund it together.** Organisations join with a QR code and pledge. The total can never pass the amount needed, even when two pledge at the same moment.
5. **Ilaaj ka intezam ho gaya ❤️** The bar fills on the family's phone.

**Who it is for:** families who need treatment, ration or food · caseworkers who verify them · organisations that can each give a part · kitchens planning tomorrow's meals.

## Promises the code keeps

| Promise | How |
|---|---|
| People decide, not AI | AI only drafts. It never verifies, rejects or ranks a family |
| No name before consent and a pledge | Partners get case data only through [`partnerView()`](src/core/visibility.ts) |
| Never over-funded | Every pledge runs [the same rules](src/core/rules.ts) inside one database transaction |
| CNIC numbers are never stored | Only a keyed hash, to spot duplicates |
| Every look is remembered | A partner opening a full case is written to the access log |

## Under the hood

```mermaid
flowchart LR
  F[Family] -->|voice, photo, text| A[Next.js on Vercel]
  A <-->|draft only| G[Google Gemini]
  C[Caseworker] -->|verify, share| A
  A -->|the gap, no name| O[Organisations]
  O -->|pledge| A
  A <-->|transactions| D[(Firestore)]
```

Next.js, TypeScript, Tailwind CSS, Google Gemini, Firestore, Zod, qrcode and Vitest. Fonts: Figtree and Noto Nastaliq Urdu.

## Run it

    npm install
    cp .env.example .env.local   # then fill it in
    npm run dev

Tests: `npm test`. Deployment: [docs/DEPLOY.md](docs/DEPLOY.md).

## How we used AI

- **In the product:** Google Gemini turns Urdu voice, photos and text into a draft case. People confirm, verify and decide.
- **While building:** we used Claude to plan the project and write the specs, starter code and deploy scripts. We used Claude Code to write and test most of the rest with us, and to make the film.

## Honest limits

- This is a demo with made-up people, hospitals and organisations. **No real payments are made**
- Anyone with the join link can join as an organisation. Real use needs checked accounts
- Caseworkers share one PIN
- Reading a voice note can take up to 45 seconds. After that the form opens for typing

## Team

HASNAIN ALI - FULLSTACK AI/ML ENGINEER

<div align="center"><br><b>مل کر · Together</b></div>
