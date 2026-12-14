

## Scores page (Kim's decision, 13 Dec 2026)

- Scores has its own tab: Home, Feed, Scores, Chat, Me.
- Home is today only: banner, Coach Chet, your streak, today's board, the week in one line each, the side quest and the Log button.
- Scores holds the detail: this week side by side with every target, the season (team goal, weeks won, streaks), your own numbers and last four weeks, your recent sessions, and the three badges you are closest to.
- The week is still scored on each person's percentage of their own targets. Nobody is ranked on minutes, distance or badges. "Weeks won" is hidden in a tough week or with roast level Off.

**Team goal (Kim's decision, 13 Dec 2026):** the season's goal number is active days *each*. The team bar adds everyone's days together against that number times the group size (90 each for two people is 180).

Rest days count towards the team goal too (Kim's decision, 13 Dec 2026): a day is counted if it was active or covered by a rest pass, the same way the weekly targets count it.

## From Chet (added 13 Dec 2026)
A bell at the top of Home opens "From Chet": the last 30 days of what Coach Chet has told you, newest first, each one linking to what it is about. A pink dot shows when something is new. Messages are kept whether or not the notification arrived, including ones held back by quiet hours or mute. Chat messages, evening reminders and the test notification are not kept. Each person's list is private to them; only the server can add to it.

## First-day fixes (14 Dec 2026)
- **Counting starts with the season.** Once a season is on, the streak and "Your numbers" count from its first day. Warm-up sessions from before it don't carry in.
- **Chet opens the season.** At 9am on a season's first day he says so in the chat and sends a notification.
- **Under the bell.** What Chet announces in the chat (season start, side quest, recap, everyone moved, badges, milestones) is also kept under each member's bell. His replies to questions in the chat are not.
- **Sunday goals prompt.** At 5pm each Sunday in a season Chet asks each person to look over next week's goals. It opens the targets screen; changes start on Monday.
- **Rowing** is a kind of session.
- **Cardio and weights goals (Kim's decision, 14 Dec 2026).** The single "30+ min" weekly goal is replaced by two: "30 min cardio" (a walk, run, swim, ride or row of 30 minutes or more) and "30 min weights". Each person sets their own number; both start at 2. Yoga and "other" count for neither. Existing weeks were given 2 and 2.
- **The app is the challenge (Kim's decision, 14 Dec 2026).** Once a season is on, nothing from before its first day is shown or counted anywhere: session lists, weekly bars and badges. The one exception is the Feed (Kim's decision, later the same day): it keeps the older posts, below a line reading "Season 1 started", and they count for nothing (`app.challengeFrom`, `logs.allActivities`). Scores has a grid of every day of the season for each person: moved, rest, missed, today, to come.
- **The season opens (14 Dec 2026).** Chet's opening goes out from 8am on a season's first day, an hour before the side quest. The first time each person opens the app in the season's first week they get three full-screen animated scenes from Chet: the title, the goal, and a from-scratch send-off with one of Martha's own lines (`SeasonOpening.svelte`, words in `src/lib/season-opening.ts`). No confetti in a tough week; nothing moves with Reduce Motion on. Preview: `/?season=open` (dev only).

**Check-in split (Kim's decision, 14 Dec 2026).** Energy is asked first thing, on Home, by Coach Chet (one tap, 1 to 5), with a nudge when quiet hours end (7am by default) if it isn't in yet. Chet then gives a plan for the day from what's left of the week's goals, plus a generous word; low energy or a gentle week gets the soft plan with no goal talk. Written lines only (`src/lib/morning.ts`). A Martha day is logged from the Log screen (Session / Martha day), best done in the evening; Chet asks at 7:30pm if it isn't logged. The chat opens at the first unread message, under a "New" line.

**Videos (Kim's decision, 14 Dec 2026).** Sessions, fit checks and chat can carry a short clip: up to 30 seconds and 50 MB, private to the group, deleted after 60 days by the reminder job (the still frame and the post stay). The phone makes the still frame, saved as the post's photo; the clip only downloads when someone taps play. New videos pause when storage passes 80% of the free 1 GB. Keeps the app on Supabase's free tier.

**Badge pictures and the award show (Kim's decision, 14 Dec 2026).** Kim's pictures of Coach Chet sit in `static/badges/`. A badge shows a "?" until it is earned, then Chet's picture (`src/lib/badge-pictures.ts`). The long road at sunset is the Streak picture; the finish-line dive is the Photo Finish side quest. Five bonus pictures are revealed by level 2 and 3 award shows. The award show: lights down, laser beams, a disco ball, neon unicorns, then Chet bursts out of the badge. A tap skips; Reduce Motion or a tough week gets a calm reveal.

**Chet's comments (Kim's decision, 14 Dec 2026).** Every session of 30 minutes or more gets a comment from Chet, with no daily limit (gentle lines in a tough week or with roast Off). A Martha day or half Martha gets a comment with a from-scratch recipe idea or a garden tip, taking turns (`_shared/martha-tips.ts`, written lines only).
