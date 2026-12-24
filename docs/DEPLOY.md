# Deploy to Vercel

1. At https://console.firebase.google.com create a project, then open Firestore Database and create a database in production mode, location `asia-south1` (Mumbai)
2. In Project settings, Service accounts, choose "Generate new private key". Keep the file private and out of this folder
3. At https://vercel.com/new import the GitHub repository and add these environment variables:
   - `STORE`: `firestore`
   - `FIREBASE_SERVICE_ACCOUNT`: everything in the key file
   - `GEMINI_API_KEY`, `GEMINI_MODEL`, `SESSION_SECRET` and `STAFF_PIN`: as in `.env.local`
4. Press Deploy. Every push to `main` deploys again. The first visit loads the demo data

Never use `STORE=memory` on Vercel: requests reach different copies of the app, so cases and pledges would disappear.

---

# Backup: deploy to Google Cloud Run

Do this at the start, while Claude Code runs Prompt 0. A late first deploy is the biggest risk of the night.
On Windows, run these in Git Bash or WSL, or use Cloud Shell in the Google Cloud console.

## Once

1. Install the gcloud CLI, then run `gcloud auth login`
2. Use a Google Cloud project with billing or hackathon credits active
3. Copy `.env.example` to `.env.local` and fill in:
   - `GEMINI_API_KEY`: the key you were given
   - `SESSION_SECRET`: the output of `openssl rand -hex 32`
   - `STAFF_PIN`: at least 6 digits
4. Run `PROJECT_ID=your-project bash scripts/setup-gcp.sh`
5. Wait about two minutes, then run `PROJECT_ID=your-project bash scripts/deploy.sh`

## Every later deploy

    PROJECT_ID=your-project bash scripts/deploy.sh

## If it fails

| Problem | Fix |
|---|---|
| Permission error during the build | Wait two minutes and run it again. New permissions take time |
| You may not grant roles | Your account is not a project owner. Ask an organiser or mentor now |
| "allow-unauthenticated" is refused | The organisation blocks public services. Ask a Google Cloud mentor or use a personal project |
| Firestore will not work | `STORE=memory PROJECT_ID=... bash scripts/deploy.sh`. Data is lost on restart or redeploy, so press "Reset demo" before presenting |
| Gemini says the model was not found | List the models your key can use at https://aistudio.google.com, then set `GEMINI_MODEL` when you deploy |
| Gemini rate limit | Wait a minute. The manual form still works |

After the event, remove the service so it stops costing money, because one instance is always on:
`gcloud run services delete mil-kar --region asia-south1`
