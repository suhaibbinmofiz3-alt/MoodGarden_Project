# Mood Garden
![CI](https://github.com/suhaibbinmofiz3-alt/MoodGarden_Project/actions/workflows/ci.yml/badge.svg)

Every mood becomes a flower. Run a 10-second face scan and the garden fills with flowers that match the moods it sees. Built with React and Supabase.

## Project structure
```
MoodGarden_Project/
├─ frontend/   React app (Vite): pages, components, canvas garden, face scan
├─ backend/    Supabase: database schema, security rules, functions, storage rules
├─ .github/    CI pipeline (GitHub Actions)
└─ vercel.json Deployment settings for Vercel
```
- **Frontend** is everything that runs in the browser, including the face analysis (MediaPipe) and the animated canvas garden.
- **Backend** is Supabase. There is no separate server.

## Run it locally
```bash
cd frontend
npm install
npm run setup:face
npm run dev
```
Open `http://localhost:5173`. The first time, the app asks for your Supabase project URL and publishable key and remembers them in this browser. You can also create `frontend/.env` from `frontend/.env.example` instead. Then create an account on the sign-in screen. Set up the database first by following `backend/README.md`.

## Features
- Four visual themes: Dawn, Dusk, Midnight, Glasshouse.
- Sign in with email and password, magic link or Google. Every garden is private to its owner. Private photo storage.
- Animated canvas garden: growth, wind, weather that follows your recent moods, day and night, butterflies, petal bursts, "Save picture". The weather changes with your recent moods, such as rain for sad days and sun for happy days.
- Face mood scan: 10 seconds, live mood label, then 40 flowers split between the moods it saw. The garden starts empty.
- Community feed: share a plant (name and note only), report posts.
- "Remove garden" clears all your plants so you can start over.

## Phase map
| Phase | Where |
|---|---|
| 1 Interface and themes | `frontend/src/components`, `frontend/src/styles` |
| 2 Data and backend routes | `backend/supabase`, `frontend/src/lib/api.js` |
| 3 Authentication and image storage | `frontend/src/context/AuthContext.jsx`, `AuthPanel.jsx`, storage rules in `backend/supabase` |
| 4 Garden canvas and animations | `frontend/src/components/GardenCanvas.jsx`, `frontend/src/lib/garden`, `FaceScan.jsx`, `frontend/src/lib/faceMood.js` |
| 5 Testing, deployment and documentation | in progress |

## CI/CD
- CI: `.github/workflows/ci.yml` runs on every pull request and every push to `main`: install, test (if any), build, save `frontend/dist`.
- CD: Vercel deploys a preview for every pull request and production for every merge into `main`, using `vercel.json`.
- Vercel environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (the publishable key).
- Workflow: branch, commit, pull request, CI passes, merge, Vercel deploys.

  
## Roadmap
- Map feature: show where moods were logged (in progress).

## Troubleshooting
If the face scan buffer does not load, allow camera permission in your browser and refresh the page.