# RHLL AA Lineup Manager

Smart Little League lineups in seconds — every kid plays, every rule respected.

Built for Rochester Hills Little League AA (ages 8-10), but adaptable to any league.

## Features

- Auto-generates batting order and inning-by-inning positions (equity, competitive, or hybrid strategies)
- Tracks pitch counts and rest days per Little League rules
- Balances positions across the whole season (not just one game)
- Handles last-minute absences — toggle players, regenerate, share as image
- GameChanger CSV import for stats-based skill ratings
- Print-ready lineup cards for the dugout

## Deploy to Vercel (recommended)

### Easiest path: deploy without installing anything

1. Create a free GitHub account at [github.com](https://github.com) if you don't have one
2. Create a new repository (call it `lineup-manager` or whatever you like). Make it public or private — doesn't matter.
3. Upload all the files from this folder to the repo:
   - On GitHub.com, click **"uploading an existing file"**
   - Drag every file/folder from this project into the upload area
   - Click **Commit changes**
4. Go to [vercel.com](https://vercel.com) and click **Sign up with GitHub**
5. Click **Add New → Project**, find your repo, and click **Import**
6. Click **Deploy** (no settings to change — Vercel auto-detects Vite + React)
7. After ~30 seconds, you'll get a URL like `lineup-manager-xyz.vercel.app`. That's it.

Total time: ~10 minutes once you have a GitHub account.

### Updating the app later

Edit any file directly on GitHub.com (click the pencil icon, change, commit). Vercel automatically redeploys within ~30 seconds. No CLI tools needed.

## Run locally (optional)

If you want to test or develop locally:

```bash
npm install
npm run dev
```

Then open http://localhost:5173

## Data storage

All data is stored in your browser's `localStorage`. That means:

- Data persists across sessions on the same browser/device
- Data does NOT sync between devices (your phone and tablet will have separate data)
- Clearing browser data will erase the roster
- Other coaches who visit the URL will start with an empty app

For your use case (one coach manages the roster and shares lineup images via text), this works great. If you ever need true multi-coach sync, that requires adding a backend like Supabase or Firebase.

## League rules baked in

- **Pitch counts**: Age 8 = 50/day max, ages 9-10 = 75/day max
- **Rest days**: 0 days (1-20 pitches), 1 day (21-35), 2 days (36-50), 3 days (51-65), 4 days (66+)
- **Catcher restriction**: Catching 4+ innings disqualifies a player from pitching that day
- **Continuous batting order**: Everyone bats
- **10 fielders**: P, C, 1B, 2B, 3B, SS + 4 outfielders (LF, LCF, RCF, RF)
- **Minimum 3 defensive innings** per player flagged in the fairness summary
- **Pitcher removal rule**: Once removed as pitcher, cannot return to pitching the same game

## Customizing for other divisions

Edit the constants at the top of `src/App.jsx`:

- `PITCH_LIMITS` — change pitch counts per age
- `REST_DAYS` — change rest day brackets
- `POSITIONS`, `INFIELD`, `OUTFIELD` — change for 9-fielder leagues
- `DEFAULT_INNINGS` — change default game length
