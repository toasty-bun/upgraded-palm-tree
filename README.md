# Tideline

Schedule with your energy, not the clock.

A productivity app built around one idea: humans aren't equally capable all
day. Tideline learns your personal energy curve and matches task difficulty
to it.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL. `npm run build` produces a deployable
`dist/` folder (Netlify, Vercel, Cloudflare Pages all work as-is).

## Project layout

```
src/
  App.jsx                 Top-level state, persistence wiring, composition
  index.css               Global styles (focus rings, animations, fonts)
  lib/
    model.js              Energy model: curves, EMA learning, week summaries
                          (pure functions — easy to unit test)
    storage.js            Storage adapter (localStorage today, swap for
                          Supabase/Firebase later without touching the app)
    theme.js              Light/dark palettes
  components/
    Onboarding.jsx        Chronotype question -> starting curve
    EnergyWave.jsx        The signature curve chart
    TaskList.jsx          Tasks + add form
    CheckIn.jsx           Twice-daily energy pulse
    WeekView.jsx          Weekly rhythm summary
    DemoClock.jsx         DEMO ONLY — delete when wiring real time
    MiniCurve.jsx         Small curve preview used in onboarding
```

## Going to production

1. **Real time** — delete `DemoClock.jsx` and derive `nowIdx`/`dayIdx` from
   `new Date()` (sample code is in a comment at the top of that file).
2. **Accounts + sync** — replace the three functions in `lib/storage.js`
   with Supabase or Firebase calls. Nothing else changes.
3. **Per-weekday curves** — store one curve per weekday keyed off `dayIdx`;
   fall back to the overall curve while data is thin.
4. **PWA** — add `vite-plugin-pwa` for installability on phones.

## The learning model

- Each hour of the day holds an energy score (0–1).
- Completing a task is evidence of energy at that hour: deep focus = 0.95,
  steady = 0.7, light = 0.45.
- Updates use an exponential moving average (20% new evidence, 80% history)
  that spills onto neighboring hours at half and one-fifth strength.
- Self-reported check-ins are weighted slightly higher (30%).
- Every adjustment is explained to the user and undoable. The model is a
  tool, not a boss.
