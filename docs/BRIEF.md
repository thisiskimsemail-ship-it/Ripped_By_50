# Ripped by 50: Dev Brief

**Owner:** Kim Howells
**Version:** Draft 2, 13 December 2026 (changed to a web app)
**Live copy for comments:** Google Doc "3. Dev Brief for Claude Code" in Kim's Summer Fitness App folder. If this file and the Google Doc disagree, ask Kim which is current.

## Decisions since Draft 2 (13 December 2026)

Kim made these calls while Stage 1 was being built. Where they differ from the sections below, these win.

- **Sign-in uses a 6-digit code sent by email**, plus a link for computers. On iPhone a sign-in link opens Safari, not the home-screen app, so a code is more reliable.
- **Coach Chet is the app's voice.** An original character (Chet Flexley) with his own picture, which Kim made. Reminders, friend-activity notifications and the Home coach card come from him. Messages written by people stay under their own names. He follows every rule in VOICE.md. He is never linked to any real person.
- **Whole-food days are called "Martha days"** (made from scratch). First name only, with no surname, picture or catchphrases.
- **Group chat** added to Stage 1: one live conversation per group, with photos.
- **Two photo walls** added to Stage 1: the **Sweaty wall** (every session photo) and the **Fit Check wall** (outfit photos, posted on purpose, never prompted).
- **Evening reminders** (6pm and 8pm, roast level respected) moved forward from Stage 2 into Stage 1.
- **Coach Chet does it all**, including milestones and celebrations. The mascots Flip and Rep are dropped.

## 1. What we're building

A private web app, saved to the phone's home screen, that helps a small group of friends exercise every day and eat well, and keeps them accountable to each other. It starts with two people, Kim and Kate. It must be easy to add more friends later.

The app should be fun. It keeps the warmth of texting a friend, and handles the things texting can't: remembering progress, holding plans, noticing when someone goes quiet, and giving the nudge so friends don't have to nag.

## 2. The people and what they want

### Kim
- Wants lots of energy, a daily exercise habit, and connection with friends.
- Personal goals: lose 10 to 15 kg (summer is the first leg) and run 10 km.
- Wears an Apple Watch. Has a Withings scale that syncs to Apple Health.
- All-or-nothing pattern: goes hard for about four weeks, then stops. Sticks with it when accountable to someone else.
- Wants a kick when she slips. Does not want space.
- On leave for five weeks, then back to work.

### Kate
- Wants to feel strong, have energy, keep up on hikes and swims, and fit last spring's clothes. Not weight or shape driven.
- Does daily yoga and weights. Wants to add cardio.
- Has an Apple Watch but doesn't wear it, so manual logging must be quick and count the same.
- Welcomes pep talks, kicks and "a bit of friendly shaming". Wants space only when things are going badly.

### Both agree
- Something every day, even just 10 minutes. The streak is the goal.
- Showing up for someone else is what works.
- Eating well means whole foods. No calorie counting.

## 3. Design principles

Every feature should support at least one of these.

1. **Show progress.** Streaks, calendars and team totals make small progress visible.
2. **Plan ahead.** Each person sets a weekly plan. The app holds it and checks in on the day.
3. **Make silence visible.** The app shows who hasn't logged and sends the nudge, so friends don't have to.
4. **Protect the streak, forgive the slip.** Rest-day passes and "never miss twice" stop one bad day becoming a quit.
5. **Fresh starts.** Weekly rounds. A bad week ends on Sunday.
6. **Small, frequent wins.** Reactions, milestones and weekly wins beat one big prize.
7. **Consistency over intensity.** Points come from hitting your own targets, never from being fitter or doing more than someone else.
8. **Mostly encouragement, a bit of competition.**
9. **Fast.** Logging takes under 10 seconds. The daily check-in takes under a minute.

## 4. Platform and technical approach

These are recommendations. Confirm the stack with Kim before building, and flag anything that adds cost or complexity.

- **Web app** (progressive web app) that people add to their iPhone home screen from Safari. It must look and feel like a real app: full screen, app icon, fast. Mobile first, but works on Android and desktop too. Frontend: a modern framework such as Next.js or SvelteKit.
- **Apple Health:** a website can't read Apple Health directly. Instead, provide an Apple Shortcuts automation that runs daily (e.g. 9pm), reads that day's workouts (and optionally body mass from Kim's Withings scale), and sends them to the app through a secure personal link. Include step-by-step setup instructions in the app. Kate will log by hand.
- **Sign-in:** a 6-digit code sent by email, plus a link for computers (no passwords).
- **Backend:** Supabase (Postgres, auth, photo storage, realtime updates, edge functions for scheduled jobs and push notifications). Should stay on the free tier at this size. Keeps the door open for a native iPhone app later.
- **Web push notifications** (iPhones support these for web apps added to the home screen). The app should guide each person through adding it to the home screen and turning on notifications.
- **Offline first:** logs save on the phone and sync when there's reception.
- **Hosting:** a free tier (e.g. Vercel or Netlify) with a simple web address. No App Store, TestFlight or Apple developer account needed.
- **Time:** each person's week runs Monday to Sunday in their own time zone. Default Australia/Melbourne.

## 5. Key ideas and rules

| Idea | Rule |
|---|---|
| Group | A private set of friends. Everything is shared only within the group. Start with one group (Kim and Kate). Support several groups per person later. |
| Season | A challenge with a start and finish date. Season 1: Monday 14 December 2026 to Sunday 14 March 2027 (13 weeks). Dates editable. Wrap-up at the end. A new season can start any time. |
| Active day | At least 10 minutes of exercise, from Apple Health or logged by hand. Any type counts: walk, run, yoga, weights, swim, push-ups. |
| Streak | Consecutive active days. The main number on the home screen. |
| Rest-day pass | One per person per week (setting: 0 to 2). Using one keeps the streak alive. Unused passes don't roll over. |
| Never miss twice | One missed day (with no pass) is fine. Two missed days in a row triggers a message to the other group members suggesting they check in. |
| Weekly plan | Set on Sunday evening for the week ahead: which days, what kind of session, optional time. Visible to the group. |
| Weekly targets | Each person sets their own, e.g. 7 active days, 4 longer sessions, 5 whole-food days. Changes take effect the following week. |
| Slow start | For the first three weeks of a season, the app suggests modest targets and warns if someone sets targets far above their starting level. Guards against burning out by week 4. |
| Busy week mode | Drops that week's targets to a floor (default 3 sessions). No penalty. For work weeks, travel, illness. |
| Tough week switch | Softens nudges and turns off roasting for that person for 7 days. |
| Shared session | A session done together, logged by one and confirmed by the other. Counts double. |

### Points and the weekly result
- 1 point per active day.
- 1 point per whole-foods day.
- 3 bonus points for hitting all your weekly targets.
- Shared sessions count double.
- The weekly result compares each person's percentage of their own targets, not raw points. The higher percentage "wins the week". A tie means both win.
- Optional stakes, set by the group, e.g. "Loser buys the coffee". The app records who owes what.
- A shared team goal for the season, e.g. "150 active days between us", shown as a progress bar.

## 6. Features by stage

### Stage 1: get it on our phones (target: within two weeks)
- Sign in with an email link. Simple profile (name, photo). Guided setup: add to home screen and turn on notifications.
- Create a group, invite by link or QR code.
- Create Season 1 with dates and a team goal.
- Set weekly targets.
- Log a workout by hand in under 10 seconds: type, minutes, optional note and photo. Log for today or the previous two days. Edit or delete.
- Import workouts from Apple Health through the Shortcuts automation. Avoid double counting if the same workout is also logged by hand.
- Daily check-in: energy (1 to 5) and "mostly whole foods today?" (yes / partly / no), with optional meal photo.
- Home screen: my streak, today's status for each group member, team goal progress, this week's progress against targets.
- Feed: logs, photos and check-ins from the group. Reactions (at least 🔥 💪 👏 😂) and comments.
- Notifications: when a friend logs ("Kate just did 30 minutes of yoga. Your move."), reactions and comments.
- Streak, rest-day passes, and never miss twice.
- Quiet hours and mute.
- Small confetti burst and streak flip animation when you log (see DESIGN.md).
- Milestone celebration screen with Coach Chet.

### Stage 2: make it stick
- Sunday weekly plan, visible to the group, with day-of reminders.
- Escalating nudges: gentle at 6pm, cheekier at 8pm if not logged (times adjustable).
- **This week, side by side** (built): Home shows each person's percentage of their own weekly targets next to their friends', with one line from Chet on where the week stands. Points are worked out but not shown.
- Sunday recap card: who won the week, streaks, team progress, best photo, who owes coffee. Easy to screenshot. (Built, except the coffee stakes.)
- Busy week mode and tough week switch. (Tough week switch built 13 December 2026; busy week mode not yet.)
- Slow start target guidance.
- Shared sessions (count double), including a standing weekly session.
- Stakes.
- Roast level setting per person.
- Milestone badges (7, 30, 50 and 100-day streaks; first 5 km).
- A reward each person sets in advance for week 4.
- Celebrations for winning the week, the friend's milestones and comebacks (see DESIGN.md).
- **Hall of Fame and eras.** Unlockable eras, each with a theme, a trading card of the group, and Chet's lines to match the era. Locked cards show as silhouettes with a hint. Eras and triggers: 80s Neon Aerobics (first log), 70s Stadium (14-day streak), Beach Gym (10 whole-foods days), Strongman Circus (weights session over 30 minutes), 8-Bit Arcade (a full week of daily logs), 90s Step Class (first shared session), Y2K Chrome (50-day streak), Space Walk (10 km run in total), Gold Medal Podium (finish the season). Card images are made by Kim in ChatGPT using `docs/design/CARD_PROMPTS.md` and stay private to the group.
- **AI Coach Chet** (Kim's decision, 13 December 2026; built, waiting on a key). Each person can switch on AI-written lines from Chet on Home. Opt-in per person, capped at three lines a day each, effort facts only, every line checked against the voice rules before it is shown, and the written lines remain the fallback. It uses a paid Anthropic account, which Kim approved.
- **Side quests from Coach Chet** (Kim's decision, 13 December 2026; built). One small, optional quest a week for the whole group, set each Monday of the season and checked automatically from the logs. Mostly won together. A finished quest earns a badge in the quest log and nothing else: it never changes the weekly percentage, and an unfinished quest gets no comment. Quests are about showing up, never bodies or what anyone ate; they never compare fitness; and they never ask for a fit check. The list is in `supabase/functions/_shared/quests.ts`.
- **Hidden easter eggs.** Sunrise mode (log before 6am), Christmas Day tinsel, New Year's Day fireworks, tapping the wordmark five times, "Synchronised" badge when two friends log in the same minute, and a "Hardcore" badge for logging on a rainy day. (Built so far: Christmas Day tinsel and New Year's Day fireworks.)

### Stage 3: personal goals and the long game
- Personal goals, each private by default:
  - **Distance goal** (e.g. run 10 km), tracked from Apple Health runs, with an optional walk-run plan that builds to 5 km then 10 km.
  - **Weight trend** from Apple Health. Private by default. If shared, show only the direction of the trend, never the number.
  - **Custom goal** in the person's own words (e.g. "keep up on hikes"), checked off monthly.
- Monthly check-in day: optional weigh-in, progress run and private progress photo. The group sees only "check-in done".
- Energy chart over the season.
- End-of-season wrap-up.
- "Back to work" plan: a prompt to set a work-week routine before leave ends.
- Multiple groups, adding new friends.
- Option to rebuild as a native iPhone app for automatic Apple Health sync and an Apple Watch quick-log (later).

## 7. Voice and tone

**The full guide is in [VOICE.md](VOICE.md): a big-hearted hype coach, cheering not joking (Kim's decision, 13 Dec 2026). It takes priority over this section, including where this section mentions a dry roast.**

The app's voice is a **big-hearted hype coach with a dry roast**. Kim's picks were The Rock, Arnold Schwarzenegger and Jason Momoa. Kate's was Colin Jost. Use this as a guide to tone only. Never use their names, faces or catchphrases in the app.

- Loud, cheerful and over the top when someone wins.
- Dry and cheeky when someone slacks off.
- Short. One or two lines.
- Australian English (kilometres, colour; "mate" is fine in moderation).

### Roast level (per person setting)
- **Off:** encouragement only.
- **Mild** (default): gentle cheek.
- **Spicy:** proper ribbing.

### Hard rules
- Roast effort only, never bodies. No comments on weight, size, shape, appearance or what someone ate.
- Never guilt-trip about food. Whole-foods check-ins are celebrated, not judged.
- No roasting while the tough week switch is on.

### Example lines
- Logged: "Boom. Day 12. You're making this look easy."
- Friend logged: "Kate just smashed 30 minutes of yoga. Your move."
- 6pm nudge (mild): "Ten minutes. That's one episode of something you'll forget anyway."
- 8pm nudge (spicy): "Bold strategy, sitting down all day. Let's see how it plays out."
- Two missed days, to the friend: "Kim's been quiet for two days. Might be time for a call."
- To the person: "Two days off. Not a crisis. Let's not make it a trilogy."
- Week won: "Week 3 is yours. Kate's buying the coffee."

## 8. Privacy and data
- Only invited group members can see anything. No public profiles, no discovery.
- Weight and personal goals are private by default. Each person chooses what to share.
- Photos are visible only to the group.
- Send from Apple Health only what's needed (workouts, and weight only if the person opts in). Each person's Shortcuts link uses a private key they can reset.
- Each person can download their data and delete their account and all their data.
- Store secrets safely. No keys in the repo.

## 9. Data model (starting point)
- **User:** id, name, photo, time zone, roast level, quiet hours, settings.
- **Group:** id, name, invite code, members.
- **Season:** id, group, name, start date, end date, team goal, stakes.
- **WeeklyTargets:** user, season, week start, active days, sessions, whole-food days, busy week flag.
- **WeeklyPlan:** user, week start, planned sessions (day, type, time).
- **Activity:** id, user, date, type, minutes, distance, source (manual or Apple Health), Health id for de-duplication, note, photo, shared-with user.
- **DailyCheckIn:** user, date, energy (1 to 5), whole foods (yes / partly / no), photo.
- **Reaction** and **Comment:** on activities and check-ins.
- **RestPassUse:** user, date.
- **PersonalGoal** (Stage 3): user, type, target, visibility.
- **BodyMeasurement** (Stage 3): user, date, weight, private.

## 10. Screens
1. **Home:** streak, today's status for everyone, week progress, team goal, big "Log" button.
2. **Log:** one screen, type picker with recent types first, minutes, optional photo and note.
3. **Check-in:** energy and whole foods, one tap each.
4. **Feed:** group activity with reactions and comments.
5. **Week:** plan, targets, progress, this week's result.
6. **Me:** goals, history, settings, privacy.

Design: follow [DESIGN.md](DESIGN.md), an 80s neon gym look with flip-clock scoreboards. Large tap targets. Supports larger text sizes.

## 11. Definition of done for Stage 1
- Kim and Kate can both add it to their home screens, sign in and turn on notifications.
- Kim's Apple Watch workouts arrive through the Shortcuts automation without duplicates.
- Kate can log a session by hand in under 10 seconds.
- Each sees the other's logs and photos in the feed within a few seconds and can react.
- Streaks, rest-day passes and never miss twice work correctly across time zones and around midnight.
- Logging works offline and syncs later.
- Automated tests cover streak, points and weekly result logic.
- The README explains how to set up and run the project.

## 12. Open questions
- Final app name. "Ripped by 50" is the working name.
- Exact Season 1 dates and team goal.
- Stakes for the weekly result.
- Kate's email for her invite.

**Dogs (Kim's decision, 13 Dec 2026):** each person can give Coach Chet their dog's name on the Me screen (Kim: Nala; Kate: Nutmeg, also Nutty). Chet mentions the dog now and then, mostly after a walk. The dog is only ever pleased, never used as pressure.

## Simplified layout (Kim's decision, 13 Dec 2026)

This replaces the older screen descriptions above where they differ.

- **Four tabs:** Home, Feed, Chat, Me.
- **Home is about today:** Coach Chet's line, the streak, Today's board, then This week as one line per person (tap "See the detail" for the dots). No banner and no ticker on Home. The banner lives on the Group screen.
- **Logging leads into the check-in:** after a new session, the two-tap check-in follows (skippable), then Home.
- **The Feed has three views:** All, Photos (session photos) and Fit checks. There is no separate Walls tab.
- **Me holds the set-up:** profile, links to Targets and Group, then folded sections for Notifications, Coach Chet's tone, AI Coach Chet, and Apple Health.
- **Notification level:** Everything, Messages and milestones (no alert each time a friend logs or reacts), or Coach Chet's reminders only.

## Coach Chet in the chat, and weekly banners (Kim's decision, 13 Dec 2026)

- **The chat is group coaching.** Coach Chet is in the group chat under his own name and picture. People's messages stay under their own names.
- **He speaks up at the moments that matter:** Monday's side quest, a streak milestone, a finished quest, the Sunday recap, and when everyone in the group has moved today. These are written lines. No AI.
- **He answers when spoken to.** Put "Chet" in a message and he replies in the chat. This uses AI, so it only works when everyone in the group has AI Coach Chet switched on. That message and the few before it are sent to the AI service, along with the usual effort numbers. Up to 8 replies per person per day.
- **He stays in his lane.** He cheers; he doesn't prescribe workouts. Food, bodies and health are not his department. In a tough week, with roast level Off, or on Christmas or New Year's Day, he answers with a gentle written line instead.
- **Only the server can post as him.** The database refuses it from anyone else.
- **Weekly banners.** A group can have a set of banners (files named `weekly-1.jpg`, `weekly-2.jpg` and so on in its private folder). A new one comes up each Monday, in order, and the set goes round again. The banner is back at the top of Home. Banner photos stay in private storage, never in the repo.
