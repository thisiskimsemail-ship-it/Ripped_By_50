# CLAUDE.md

Standing instructions for Claude Code on this project.

## The project
Ripped by 50 is a private web app, saved to the phone's home screen, for a small group of friends (starting with Kim and Kate) to exercise every day, eat whole foods, and keep each other accountable. The full brief is in `docs/BRIEF.md`. Read it before starting any work. All app text and notifications follow `docs/VOICE.md`. The look, Coach Chet's place in it and animations follow `docs/DESIGN.md`, with reference screens in `docs/design/screens/`.

## Working with Kim
- Kim is the owner. She's an experienced Claude Code user but not a full-time developer.
- Plan before building. For each stage, share a short plan and get Kim's OK before writing lots of code.
- Build in small steps. Keep the app building and running after each step.
- Explain decisions in plain English. Short sentences. No jargon without a one-line explanation.
- Ask before adding anything that costs money (services, paid tiers, developer accounts).
- Build Stage 1 first. Don't start Stage 2 or 3 features until Kim says so.

## Technical defaults (confirm with Kim before the first build)
- Progressive web app, added to the iPhone home screen from Safari. Mobile first. Must feel like a real app.
- A modern frontend framework such as Next.js or SvelteKit.
- Apple Health data arrives through an Apple Shortcuts automation that posts to a secure personal link. A website can't read Apple Health directly.
- Email link sign-in. No passwords.
- Supabase backend (auth, Postgres, storage, realtime, edge functions). Free tier.
- Offline first. Logs save locally and sync later.
- Web push notifications.
- Hosting on a free tier such as Vercel or Netlify. No App Store or TestFlight.
- Weeks run Monday to Sunday in each user's own time zone (default Australia/Melbourne).

## Rules that must not be broken
- Only invited group members can see anything. No public profiles.
- Weight and personal goals are private by default. If a weight trend is shared, show direction only, never the number.
- The app's voice may roast effort, never bodies. No comments on weight, size, shape, appearance or what someone ate. No food guilt. (Cooking-from-scratch ideas as encouragement are fine: see the Martha exception below.)
  - Exception (Kim's decision, 13 Dec 2026): on a fit check, Coach Chet may hype the outfit and the look ("Girrrl, you are smokin'. That is a look."). Written lines only (`FIT_CHECK_COMMENTS`), never AI. Still never size, shape, weight or any part of the body, and nothing at all on a fit check when the person's tough week is on or their roast level is Off.
- No roasting when a user's tough week switch is on, or when their roast level is Off.
- Don't use celebrity names, faces or catchphrases anywhere in the app.
  - Exception (Kim's decision, 13 Dec 2026, widened the same day): whole-food days are called "Martha days" (made from scratch), and Coach Chet is an open admirer of Martha Stewart's approach to cooking and home. He may talk about that approach in his own words and offer simple from-scratch ideas. He calls her "Martha". He never puts words in her mouth: the only quotes allowed are real ones Kim has supplied (`MARTHA_QUOTES` in `supabase/functions/_shared/coach-ai.ts`; seven added 13 Dec 2026, chosen from a list she supplied, leaving out anything about bodies, looks, diet or eating). No likeness or images of her. He still never comments on what anyone ate, never mentions calories or diets, and never makes food something to earn, burn off or feel guilty about.
  - Exception (Kim's decision, 13 Dec 2026): the app's coach is **Coach Chet** (Chet Flexley), an original character with his own picture (`static/coach/`). Kim made the picture. He is always presented as Chet: the app, its text and its notifications never name or refer to any real person in connection with him, and he never uses a real person's catchphrases.
- Every notification and piece of app text must pass the checklist in `docs/VOICE.md`.
  - Kim's decision, 14 Dec 2026: Chet's job is to bring the vibe and keep the group accountable. He may use up to two emoji per line from `CHET_EMOJI` (no food, nothing about bodies or looks). Accountable means naming what is done, what is left and the next step, as their biggest fan: still no guilt or pressure.
  - Kim's decision, 19 Dec 2026: Chet has his own routines (`_shared/routines.ts`), recipes (`_shared/kitchen.ts`) and an approved backstory (`_shared/chet-story.ts`, shown on Meet Chet). AI Chet may name a routine or recipe from those lists, never invent new ones, and may mention a backstory fact now and then but never add to it. Change the story only with Kim's OK.
- Match `docs/DESIGN.md`. Don't fall back on default UI styles, and avoid everything in its "must not look AI-made" list.
- Coach Chet is the app's voice: reminders, friend-activity notifications, the coach card and all celebrations come from him (Flip and Rep are dropped). Messages written by people (comments, chat) stay under the person's own name. Chet follows every voice rule above: effort only, never bodies or food, and no roasting when roast level is Off or tough week is on.
- Respect the phone's Reduce Motion setting for all animations.
- Australian English in all app text.
- No secrets or API keys in the repo. Use config files that are git-ignored.

## Quality
- Write automated tests for streaks, rest-day passes, never miss twice, points and the weekly result, including edge cases around midnight and time zones.
- Keep the README up to date with setup and run steps.
