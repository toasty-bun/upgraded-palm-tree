# Tideline

Life has a rhythm. Find yours.

A quiet space to understand your energy, explore your emotions, and move
through your days at your own pace — built around four pillars:

- **Energy** — understand your personal energy rhythm through the day.
- **Emotion** — a tap-to-record color check-in, no writing required.
- **Intention** — tasks matched to the energy they actually need.
- **Reflection** — a private, distraction-free space to write.

The original idea still holds inside the Today view: *schedule with your
energy, not the clock* — humans aren't equally capable all day, so Tideline
learns your personal energy curve and matches task difficulty to it.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL. `npm run build` produces a deployable
`dist/` folder (Netlify, Vercel, Cloudflare Pages, Render all work as-is).

Tideline is an installable PWA (manifest + service worker via
`vite-plugin-pwa`, configured in `vite.config.js`). The service worker only
ever caches the static app shell (JS/CSS/HTML/icons/fonts) — never Supabase
responses, journal content, check-ins, or auth tokens. The dev server
(`npm run dev`) doesn't run the service worker; to see real PWA behavior
(install prompt, offline banner, update banner), use `npm run build && npm run preview`.

## Test it

```bash
npm test
```

Vitest covers the pure logic in `src/lib/` (energy model, emotional color
palette, journaling) — no live Supabase project needed.

## Project layout

```
src/
  App.jsx                   Top-level state, persistence wiring, composition
  index.css                 Global styles (focus rings, animations, fonts)
  lib/
    model.js                Energy model: curves, EMA learning, week summaries
    emotion.js               Default color palette, palette-merge logic, date helpers
    journal.js               Journal time/date formatting and plain-text export
    storage.js                Task/energy state adapter (Supabase, falls back to localStorage)
    colorStorage.js           Emotional color check-in + palette adapter (same dual-path pattern)
    journalStorage.js         Journal entry adapter (same dual-path pattern)
    supabase.js               Supabase client (undefined/no-op when not configured)
    theme.js                  Light/dark palettes
  components/
    Onboarding.jsx           Short optional intro, then the chronotype question
    Splash.jsx               Opening screen: brand motif + tagline
    AuthScreen.jsx           Magic-link sign-in
    EnergyWave.jsx           The signature curve chart
    CheckIn.jsx              Twice-daily energy pulse
    TaskList.jsx             Tasks + add form
    ColorCheckIn.jsx         "What color is today?" quick check-in (Today view)
    PaletteEditor.jsx        Rename/recolor/archive palette colors, add custom ones
    JournalView.jsx          Day-by-day journal navigation + entries
    JournalEntry.jsx         One autosaving journal entry
    YourRhythm.jsx           Weekly insights + monthly color calendar (progressive disclosure)
    WeekView.jsx             Weekly task/energy summary (used inside YourRhythm)
    ColorCalendar.jsx        Monthly color history (used inside YourRhythm)
    MiniCurve.jsx            Small curve preview used in onboarding
```

## Database setup (Supabase)

Run these once, in order, in the Supabase SQL editor — each is idempotent:

1. `supabase-setup.sql` — task/energy state (`states` table)
2. `supabase-emotion-setup.sql` — emotional color tracking
3. `supabase-journal-setup.sql` — journaling

Without `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` set (see `.env.example`),
every feature falls back to localStorage automatically, so local dev works
with no Supabase project at all.

### Account deletion (Edge Function)

"Delete all my data" in the in-app Privacy panel wipes the four tables above
but leaves the underlying Supabase Auth user in place. "Delete my account"
goes further and removes the account itself — required for app store
listings (App Store Review Guideline 5.1.1(v)). It's implemented as a
Supabase Edge Function, `supabase/functions/delete-account`, since deleting
an auth user needs the service-role key, which must never reach client code.

Deploy it once per Supabase project:

```bash
npx supabase login
npx supabase link --project-ref YOUR-PROJECT-ID
npx supabase functions deploy delete-account
```

No extra environment variables to set — `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
and `SUPABASE_SERVICE_ROLE_KEY` are provided automatically inside every
Supabase Edge Function. Once deployed, "Delete my account" in the app works
immediately — the client calls it by function name
(`supabase.functions.invoke("delete-account")`), which resolves to your
project automatically from `VITE_SUPABASE_URL`.

Each of the four tables already has `references auth.users(id) on delete
cascade`, so deleting the auth user alone removes all of that user's rows —
no separate data wipe is needed before or after.

## Possible next steps

- **Per-weekday curves** — store one curve per weekday keyed off `dayIdx`;
  fall back to the overall curve while data is thin.
- **PWA** — add `vite-plugin-pwa` for installability on phones.
- **Historical energy patterns** — "Your rhythm" currently has no stored
  history of past curves to draw on (only the live, continuously-adjusted
  one), so it doesn't yet show longer-term energy trends.

## The learning model

- Each hour of the day holds an energy score (0–1).
- Completing a task is evidence of energy at that hour: deep focus = 0.95,
  steady = 0.7, light = 0.45.
- Updates use an exponential moving average (20% new evidence, 80% history)
  that spills onto neighboring hours at half and one-fifth strength.
- Self-reported check-ins are weighted slightly higher (30%).
- Every adjustment is explained to the user and undoable, and the UI
  distinguishes a nudge inferred from a finished task from one you reported
  directly. The model is a tool, not a boss.
