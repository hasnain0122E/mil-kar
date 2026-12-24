# Tasks

Times are PKT. If a phase runs 10 minutes late, cut from the list at the bottom. Do not move the freeze.

## Phase 0. Setup and first deploy (2:10 to 2:25)
- [x] `npm install`, `npm test` and `npm run build` pass
- [ ] Public GitHub repo created and first commit pushed. `.env.local` is not in it
- [ ] `setup-gcp.sh` and `deploy.sh` run. The live URL opens on a phone

## Phase 1. Backend (2:25 to 2:55)
- [x] Session, CNIC hash, Store interface, memory store, seed
- [x] Every API route in `design.md`
- [x] Firestore store
- [x] Tests for the pledge rules: too much is refused, a second pledge replaces the first, funded is set at 0, two pledges at once stay within the total

## Phase 2. Main path (2:55 to 3:30)
- [x] /request with voice, photo, text and manual form
- [x] /staff login, queue and case page with verify and sharing
- [x] /org/join, /org and /org/cases/[id] with pledge
- [x] /c/[token] live status and final message
- [ ] Whole demo path works locally, then deploy

## Phase 3. Complete it (3:30 to 3:50)
- [ ] QR code, reset, meals, pledge statuses, access log
- [ ] Landing page
- [ ] Impact panel, only if there is time
- [ ] Deploy

## Phase 4. Test on real phones (3:50 to 4:05)
- [ ] Android Chrome and iPhone Safari: voice, photo, pledge, live update
- [ ] Privacy checks from PROMPTS.md pass on the live URL
- [ ] **4:05 feature freeze.** Only fix what breaks the demo

## Phase 5. Submit (4:05 to 4:40)
- [ ] Demo video, screenshots, README completed
- [ ] Devpost form submitted by 4:40

## Cut in this order
1. Impact panel
2. Access log screen (keep writing the log)
3. Landing page extras
4. Pledge statuses

Never cut: verify, sharing levels, consent, pledges, live bar, meals.
