# Ripped by 50

A private web app, saved to the phone's home screen, for friends to exercise every day, eat whole foods and keep each other accountable. Built for Kim and Kate's summer 2026–27 challenge, with room to add more friends.

- **The brief:** [docs/BRIEF.md](docs/BRIEF.md)
- **Voice and notifications:** [docs/VOICE.md](docs/VOICE.md)
- **Design:** [docs/DESIGN.md](docs/DESIGN.md) and reference screens in [docs/design/screens](docs/design/screens)
- **Instructions for Claude Code:** [CLAUDE.md](CLAUDE.md)

## Status

Stage 1 in progress.

- [x] App shell: home-screen install (manifest, icons), offline caching, design tokens, fonts, flip tiles, stripes, Breaking ticker
- [x] Core rules with tests: streaks, rest-day passes, never miss twice, points, weekly result, time zones and midnight
- [x] Supabase: sign-in with an emailed code, profile, group and invites (link + QR), Season 1, weekly targets, group banner
- [x] Log a session (offline first), daily check-in with Martha days, rest days and the live Home screen
- [x] Feed, photos, reactions, comments, Sweaty wall and Fit Check wall
- [x] Notifications, quiet hours and mute
- [x] Group chat
- [x] Coach Chet on Home and in notifications, with 6pm and 8pm evening reminders and roast level
- [x] Apple Health via Shortcuts
- [x] Home-screen app updates itself when a new version is out
- [ ] Confetti, streak flip on logging, and the milestone celebration with Coach Chet

## Tech

| Part | Choice | Why |
|---|---|---|
| App | [SvelteKit](https://svelte.dev/docs/kit) + TypeScript | Small and fast on a phone, built-in offline support |
| Data, sign-in, photos | [Supabase](https://supabase.com) (free tier) | One service for database, email-link sign-in, storage, realtime and scheduled jobs |
| Hosting | [Vercel](https://vercel.com) (free Hobby plan) | Deploys from GitHub automatically |
| Tests | [Vitest](https://vitest.dev) | Fast unit tests for the rules |

The app runs entirely in the browser and is pre-built as a static shell, which is what the phone caches for offline use.

## Project layout

```
src/lib/core/        The rules: dates, streaks, passes, points, weekly result (+ tests)
src/lib/components/  FlipTile, FlipNumber, Stepper, Stripes, Ticker, Wordmark, NeonButton, Screen, Avatar, Banner
src/lib/             Supabase client, app state (who's signed in, their group), targets, image shrinking
src/lib/styles/      Design tokens and global styles (from docs/DESIGN.md)
src/routes/          Screens
src/service-worker/  Offline caching
static/              App manifest and icons
supabase/            Database migrations, privacy tests, sign-in config and email
```

## Supabase setup (once)

The database tables and privacy rules live in `supabase/migrations/`. Sign-in settings and the sign-in email live in `supabase/config.jsonc` and `supabase/templates/`.

1. Copy `.env.example` to `.env` (already done if `.env` exists) and paste in the **publishable key** from the Supabase dashboard: Project Settings → API Keys. Never use the secret key here.
2. Connect this folder to the Supabase project. The first command opens a browser to approve; the second asks for the database password you chose when making the project.

```bash
npx supabase login
```

```bash
npx supabase link --project-ref lwpghlojlcuyykjjrnsk
```

3. Send the tables and privacy rules, then the sign-in settings. Each shows what it will change and asks before doing it.

```bash
npx supabase db push
```

```bash
npx supabase config push
```

Why a code, not just a link: on iPhone, a sign-in link opens Safari, not the app on the home screen, so the app never sees the sign-in. The email has a 6-digit code to type into the app, and a link for computers.

**Logging (step 4):** migrations `…0300_table_grants` and `…0400_activities_checkins` are applied the same way. They add sessions, daily check-ins, rest days and a private `log-photos` bucket. Sessions can only be added or changed for today and the two days before, in your own time zone. On the phone, changes wait in an outbox (IndexedDB) and send when there's signal.

**Feed and walls (step 5):** migration `…0500_feed_social` adds fit checks, reactions and comments, and switches on live updates for the logging and feed tables. The Feed, the Sweaty wall and the Fit Check wall need a connection; logging still works offline.

**Done so far (13 Dec):** the tables and privacy rules were applied through the dashboard's SQL editor instead of `db push`, and recorded as applied. The site address and redirect URL are set in Authentication → URL Configuration. The custom sign-in email (with the code) needs custom SMTP, such as a free Resend account, before Supabase lets you edit it.

### Preset photos

To load someone's profile photo, or the group banner, before they sign in:

1. Upload the image to the private **presets** bucket (Supabase → Storage).
2. In the SQL editor, link it to their sign-in email:

```sql
insert into public.preset_photos (email, kind, path)
values ('someone@gmail.com', 'avatar', 'someone-avatar.jpg');
```

`kind` is `avatar` (shown on their first Welcome screen) or `banner` (added to the group they create). Each person can see only their own presets. Loaded so far: Kim's and Kate's avatars and Kim's banner.

### Notifications (once)

Push notifications need a key pair: a public half the app uses, and a private half only Supabase holds.

1. In your own terminal, make the pair:

   ```bash
   npx web-push generate-vapid-keys
   ```

2. Put the **public** key in `.env` as `PUBLIC_VAPID_KEY=` and restart the dev server.
3. In Supabase → Edge Functions → Secrets, add:
   - `VAPID_PUBLIC_KEY`: the public key
   - `VAPID_PRIVATE_KEY`: the private key. This is the secret. It goes nowhere else.
   - `VAPID_SUBJECT`: `mailto:` and a contact email address
4. Sign the command-line tool in (`npx supabase login`), then upload the sending function:

   ```bash
   npx supabase functions deploy notify --project-ref lwpghlojlcuyykjjrnsk
   ```

5. In the app, go to **Me** and tap **Turn on notifications**. On an iPhone this only works once the app is online and added to the home screen.

How it works: after a session, reaction or comment is saved, the app tells the `notify` function (`supabase/functions/notify`). The function checks the row itself, picks who in the group should hear, skips anyone muted or in quiet hours, and sends each thing once. The wording and quiet-hours rules live in `supabase/functions/_shared/rules.ts` and are covered by `src/lib/notify-rules.test.ts`.

### Group chat

One running conversation per group, on the Chat tab. Messages and photos are visible to group members only (`supabase/migrations/20261213000800_chat.sql`). You can delete your own messages. A burst of messages buzzes each person once; the next buzz comes after they've opened the chat. Sending needs a connection.

### Coach Chet and evening reminders

Coach Chet is the app's voice (rules in `CLAUDE.md`, lines in `src/lib/coach.ts` and `supabase/functions/_shared/rules.ts`).

Reminders: the database runs a job every 15 minutes (`pg_cron`, set up in `supabase/migrations/20261213000900_reminders.sql`) that calls the `remind` function. It sends up to two reminders an evening (6pm and 8pm by default, each person's own time zone) to anyone who hasn't done ten minutes and isn't resting. Mute, quiet hours and roast level are respected. Each person can change the times or turn them off on the Me screen. The same job sends the "gone quiet for two days" messages at 9am: a gentle word to anyone whose last two days were both missed (once per quiet stretch, never before the season starts), and a heads-up to each friend in their group. The job proves itself to the function with a key kept only in the database.

### This week, side by side

Home shows everyone's week in columns: a percentage of their own weekly targets (the score, from `summariseWeek` in `src/lib/core/points.ts`), dots for each target, and their streak. Coach Chet adds one line on where the week stands (`standingLine` in `src/lib/coach.ts`); it compares consistency only, and makes no comparison for anyone with roast level Off. Points are still worked out but no longer shown.

### AI Coach Chet

Optional, and off until each person switches it on (Me screen). With it on, Chet's line on Home is written by an AI model through the `coach` function, at most three times a day per person, and saved in `coach_lines` so it is written once and reused. The written line always shows first and stays if anything goes wrong.

- The rules are in `supabase/functions/_shared/coach-ai.ts`, with tests: what facts may be sent (numbers and fixed words only, names from the database), Chet's instructions, and the check every line must pass before it is shown.
- Never used in a tough week, with roast level Off, or on Christmas or New Year's Day.
- A friend is only mentioned if they have switched AI Chet on too.
- It needs one secret in Supabase, `ANTHROPIC_API_KEY` (Edge Functions, Secrets). This costs money: it is a pay-as-you-go Anthropic account. Without the key the function answers "not set up" and the app carries on with written lines.

### Special days

On Christmas Day, Home gets a string of tinsel (`Tinsel.svelte`) and Coach Chet says Merry Christmas; on New Year's Day he says Happy New Year. Logging on either day gets the big confetti shower. Both go by the person's own date (`occasionOn` in `supabase/functions/_shared/rules.ts`). The lines are the same at every roast level, and the evening reminders use the gentle list on those days. `/?day=2026-12-25` previews it while developing.

### Tough week switch

On the Me screen. It saves a date on the person's profile (`tough_week_until`, seven days including today) and switches itself off after that. While it is on, Coach Chet uses his gentle lines everywhere, reminders come from a softer list, there is no confetti, and friends are not sent the "gone quiet" heads-up about that person. The app never shows the switch to anyone else. `isGentle` in `supabase/functions/_shared/rules.ts` is the one rule the server uses; `gentleNow` in `src/lib/app-state.svelte.ts` is the app's.

### Weekly recap

`/recap` shows a week's result: each person's percentage of their own targets on flip tiles, who took the week (a tie means everyone tied wins), streaks, team goal, the side quest if finished, and the session photo with the most reactions. On a Sunday it shows the week so far; from Monday it is final, and earlier weeks can be paged through. The reminder job sends "your recap is ready" at 7pm on Sunday. Chet's verdict (`recapLine` in `src/lib/coach.ts`) never names a loser and says nothing about winning for anyone with roast level Off.

### Weekly email from Coach Chet
On Sunday at 7pm (each person's own time zone) Chet sends his Sunday letter. It's the same email for everyone in the group: his letter for that week of the season (13 written letters in `supabase/functions/_shared/chet-letters.ts`, changed only with Kim's OK), a small practice for the week, the two most-cheered photos from the week, everyone's numbers, a next step for each person, a routine, a recipe and a Martha quote. It's sent by the `remind` run; the rest of the code is in `weekly-email.ts` (the email), `weekly-email-send.ts` (reading the week and photos) and `mail.ts` (sending). Photo links in the email last 60 days.

It goes through a Gmail account with an app password (free). Set up once:
1. In the Gmail account (2-step verification must be on), go to Google Account → Security → App passwords and make one called "Ripped by 50".
2. In the Supabase dashboard → Edge Functions → Secrets, add `GMAIL_USER` (the Gmail address) and `GMAIL_APP_PASSWORD` (the 16 letters). Never put them in the repo.
3. On the Me page, tap "Email me a test".

Each person can turn the email off on the Me page (Notifications). Deploy: `remind` and `weekly-email`.

### Side quests

One quest a week from Coach Chet, the same for the whole group. The list and wording are in `supabase/functions/_shared/quests.ts` (shared by the app and the notification code); the rules that work out progress are in `src/lib/core/quests.ts`, with tests. Which quest is on comes from the week of the season, and progress comes from the logs, check-ins and reactions, so nothing extra is stored. The reminder job announces the quest at 9am on Monday; the first phone to see it finished asks `notify` to tell the others (once per group per week). The quest log is at `/quests`. While developing, `/?day=2026-12-16` previews Home on another day.

### Celebrations (step 8)

- Logging a session: a one-second confetti burst and the streak tile flips to the new number.
- Streak milestones (7, 14, 30, 50, 100 days): a full screen with Coach Chet (`src/lib/components/Celebration.svelte`). "Tell Kate" sends a notification from Chet through the `notify` function. The feed posts its own "Breaking" banner from the logs.
- A friend's milestone shows as a card on Home with a "Send a clap" button.
- Each phone remembers the streak it last showed (in the browser's local storage), which is how it knows the number went up. Nothing extra is stored in the database.
- Reduce Motion: no confetti, flip or bob. A comeback gets Chet's gentle line and no confetti.
- While developing, `http://localhost:5173/?celebrate=7` previews the milestone screen.

### Apple Health (step 7)

A website can't read Apple Health, so each person's iPhone sends workouts with an Apple Shortcut.

- In the app: **Me → Apple Health** makes a private key (shown once) and lists the Shortcut steps.
- The Shortcut posts to the `health` function (`supabase/functions/health`). Upload it with:

  ```bash
  npx supabase functions deploy health --remote=lwpghlojlcuyykjjrnsk
  ```

- A Shortcut can't sign in, so Supabase's sign-in check is off for this one function (`supabase/config.jsonc`). The function checks the private key itself. Only a scrambled copy of the key is stored.
- Only workouts are accepted: type, start, duration, distance. No weight.
- No double counting: the same workout sent twice is saved once, and one already logged by hand (same day and type, similar length) is skipped. Rules are in `supabase/functions/_shared/health.ts`, tested by `src/lib/health-rules.test.ts`.
- The group hears about a Health workout at most once per person per day.

### Hosting (Vercel)

The live app is at https://rippedby50.vercel.app, on Vercel's free Hobby plan.

- Vercel rebuilds the live site every time `main` changes on GitHub.
- The three `PUBLIC_` settings from `.env` are set in Vercel under Settings → Environment Variables (Production). They're built into the app, so a change there needs a redeploy.
- Supabase → Authentication → URL Configuration lists the live address (Site URL and a redirect URL) so sign-in can return to it. `http://localhost:5173/**` stays for local work.

### Google sign-in (once)

Google Cloud is free for this. No billing account is needed.

1. In [Google Cloud Console](https://console.cloud.google.com), make a project called "Ripped by 50".
2. **APIs & Services → OAuth consent screen** (also called Google Auth Platform → Branding):
   - App name "Ripped by 50", your email as the support and developer contact.
   - Audience: **External**, left in **Testing**. Add each member's Google email under **Test users**. Only those people can sign in with Google, which suits a private group.
3. **Credentials → Create credentials → OAuth client ID**, type **Web application**:
   - Authorised JavaScript origins: `http://localhost:5173` (add the Vercel address later).
   - Authorised redirect URI: `https://lwpghlojlcuyykjjrnsk.supabase.co/auth/v1/callback`
4. Google shows a **Client ID** and **Client secret**. In Supabase, open **Authentication → Sign In / Providers → Google**, switch it on, paste both, and save. The secret goes only into Supabase, never into this repo or `.env`.

Someone who signs in with Google and also uses email sign-in with the same address ends up as one person, not two.

### Privacy tests

`supabase/tests/rls_test.py` checks the privacy rules on a throwaway local database (no Docker needed): strangers can't see a group, nobody can edit someone else's profile, old invite codes stop working, and so on.

```bash
pip3 install pgserver
```

```bash
python3 supabase/tests/rls_test.py
```

## Run it on your Mac

You need [Node.js](https://nodejs.org) 22 or later.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173. To see it at phone size, use your browser's device mode.

## Check it

```bash
npm test
```

```bash
npm run check
```

```bash
npm run build
```

`npm test` runs the rules tests. `npm run check` type-checks the code. `npm run build` makes the production version.

Note: offline caching (the service worker) only runs in a full browser like Chrome or Safari. The Claude app's built-in browser can't run it, so it shows a "Failed to register a ServiceWorker" warning there. That's expected.

## Rules decisions to confirm

The core rules follow BRIEF.md. Where the brief left a choice open, these are the defaults (marked ★ in the code):

1. A missed day is covered **automatically** by that week's rest pass, if one is left.
2. A rest day keeps the streak alive but doesn't add to the count.
3. A missed day with no pass resets the streak to 0.
4. Only a "yes" on whole foods scores a point. "Partly" doesn't.
5. A "longer session" is 30 minutes or more. Two weekly goals count them: cardio (walk, run, swim, ride, row) and weights. Yoga and "other" count for neither.
6. Rest-pass days count towards your active-days target, but don't earn the active-day point.
7. The week's percentage is the average of your targets, each capped at 100%.

**Simpler layout, Chet in the chat, weekly banners (13 Dec 2026):** four tabs (Home, Feed, Chat, Me); the walls are views inside the Feed; the ticker is no longer on Home. Migrations `…1400_notify_level` (how much each person hears about) and `…1500_chet_in_chat` (Coach Chet's own chat messages, server only). Chet's chat replies come from the `coach` function; his written chat posts come from `notify`, `remind` and `health` via `_shared/chet-chat.ts`. Weekly banners are files named `weekly-N.jpg` in the group's folder in the private `group-media` bucket; the rotation rule is `src/lib/core/banners.ts`.

**Chet's comments on posts (13 Dec 2026):** migration `…1600_chet_comments` lets the server comment as Coach Chet. The app asks the `coach` function about each new session (`src/lib/chet-comments.svelte.ts`) and each fit check; the function decides whether it is a moment (`momentsFor` in `_shared/coach-ai.ts`) and posts the comment. Written lines are in `_shared/rules.ts`.

**Badges (13 Dec 2026):** the list and wording are in `supabase/functions/_shared/badges.ts`, the counting rules in `src/lib/core/badges.ts` (tested), the shelf at `src/routes/badges`. Preview the unlock screen while developing with `/?badge=long-haul:2`. The `notify` function has a `badge` kind so Coach Chet can mention a new level in the chat.

**Scores (13 Dec 2026):** `src/routes/scores` is the scoreboard tab. Home keeps only today.

**Team goal (Kim's decision, 13 Dec 2026):** the season's goal number is active days *each*. The team bar adds everyone's days together against that number times the group size (90 each for two people is 180).

Rest days count towards the team goal too (Kim's decision, 13 Dec 2026): a day is counted if it was active or covered by a rest pass, the same way the weekly targets count it.

### From Chet
`chet_notes` (migration `20261213001700`) keeps a copy of each notification per person. `deliver()` in `supabase/functions/_shared/send.ts` saves it unless called with `{ keep: false }`; `tell()` saves it without a push when the person is muted or in quiet hours. Preview the list with made-up rows at `/from-chet?sample` (dev only).

**Morning check-in and Martha days (14 Dec 2026):** Home asks for energy in the morning and shows Chet's plan for the day (`src/lib/morning.ts`, tested). Martha days are logged on the Log screen's Martha tab (`/log?martha`). The `remind` function sends the morning energy ask and the 7:30pm Martha ask.

**Videos (14 Dec 2026):** migration `…2000_videos` adds a private `videos` bucket. Clips are 30 seconds and 50 MB at most, uploads stop at 0.8 GB used, and `remind` deletes videos older than 60 days (`src/lib/video.ts`).

**Badge pictures and award show (14 Dec 2026):** Kim's pictures of Chet are in `static/badges/`, mapped in `src/lib/badge-pictures.ts`. Locked badges show "?". The award show is `src/lib/components/BadgeUnlock.svelte`. Preview it with `/?badge=early-bird:1` (dev only; any badge id and level 1 to 3).

**Chet's comments and emoji (14 Dec 2026):** every session of 30+ minutes gets a comment; Martha days get a recipe idea or garden tip (`_shared/martha-tips.ts`). Chet may use up to two emoji from `CHET_EMOJI` in `_shared/coach-ai.ts`; `checkLine` enforces it. Reactions show as emoji, and comments have quick emoji buttons.

**Checks before a release:** `npm test`, `npx svelte-check --threshold warning`, `npm run build`, and `python3 supabase/tests/rls_test.py` (the privacy tests; needs `pip install pgserver`).

**Chet's routines and Kitchen (19 Dec 2026):** 30 routines in `supabase/functions/_shared/routines.ts` (page `/routines`; Home's morning plan suggests one by energy and what the week needs) and 28 recipes in `_shared/kitchen.ts` (page `/kitchen`). Martha day comments name a Kitchen recipe. AI Chet may suggest them by name but never invents new ones. Everything in both lists must pass `breaksVoice` (tested).
