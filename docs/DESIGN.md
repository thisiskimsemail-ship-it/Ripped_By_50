# Ripped by 50: Design Guide

**Version:** Draft 1, 13 December 2026
**Look:** 80s neon gym, with old-school flip-clock scoreboards.
**Live mock-ups:** https://claude.ai/artifact/AnTwsRZkg69YrBHCJCwSkj (Home, Log a session, The Feed, Sunday recap, App icon, Milestone celebration)
**Reference source:** `docs/design/screens/*.dc.html` hold the exact markup for each mock-up screen. Use them for colours, sizes and layout. They are design files, not production code: rebuild them as proper components.

## 1. The idea in one line

A late-night 80s gym where the scoreboard is the hero. Dark room, neon signs, flip-clock numbers, and a bit of cheek.

## 2. It must not look AI-made

Never use:
- Purple-to-blue gradient washes or soft gradient backgrounds
- Inter or the system default font for headings
- Frosted-glass panels
- Sparkles, or emoji as icons
- Stock illustrations of people exercising
- "Welcome back, Kim 👋" style greetings
- Generic soft cards with faint grey shadows

## 3. Colour

| Token | Hex | Use |
|---|---|---|
| `bg` | `#0D0B1A` | App background (near-black purple) |
| `panel` | `#1A1530` | Panels, list rows, inputs |
| `line` | `#3A2F66` | Borders and dividers |
| `text` | `#F5F2FF` | Main text |
| `muted` | `#A79BD0` | Labels, secondary text |
| `pink` | `#FF2E88` | Main accent: buttons, active tab, neon edges, "Breaking" |
| `cyan` | `#22E1FF` | Second neon: wordmark, Flip the mascot |
| `yellow` | `#F5FF3D` | Highlight: big celebration headlines, Rep's smile |
| `orange` | `#FF7A1A` | Stripes and confetti only |
| `tile-top` | `#1F1A3A` | Flip tile, top half |
| `tile-bottom` | `#120F24` | Flip tile, bottom half |
| `board` | `#05040C` | Dark scoreboard panels |

Rules:
- Text on a pink fill is `bg` (dark), never white.
- Pink, cyan and yellow on `bg` all pass 4.5:1. Check any new pairing for contrast.
- Stripes are solid bands, never a gradient.

## 4. Type

All from Google Fonts.

| Role | Font | Notes |
|---|---|---|
| Wordmark | Monoton | "RIPPED BY 50" only. Cyan with "50" in pink, both glowing. |
| Headlines and buttons | Bungee | Uppercase. Chunky 80s arcade feel. |
| Flip-tile numbers | Big Shoulders Display 800 | White on flip tiles. |
| Labels, tabs, tags | Barlow Condensed 600 to 700 | Uppercase, letter-spaced 1 to 4px. |
| Body text | Barlow 400 to 600 | Sentence case. 15 to 16px. |

## 5. Signature elements

### Flip tiles (the hero)
Every important number sits on flip tiles: the streak, minutes when logging, weekly scores, the app icon.
- One digit per tile.
- Top half `tile-top`, bottom half `tile-bottom`, hard split with a 2 to 3px `bg` line across the middle.
- Rounded corners 8 to 12px.
- Pink neon edge: `box-shadow: 0 0 0 1px #FF2E88, 0 0 12px rgba(255,46,136,0.4)`.
- Digits in Big Shoulders Display 800, `text`. No glow on the digits.
- **When a number changes, the tile flips** (rotateX) like a real split-flap board. About 0.5 to 0.9 seconds.

### Neon glow
- Accent text gets a soft glow: `text-shadow: 0 0 8px rgba(255,46,136,0.7)` (use the matching colour).
- Main buttons glow: `box-shadow: 0 0 18px rgba(255,46,136,0.6)`.
- Use glow on accents only. Body text never glows.

### Stripes
Four thin solid bands under each screen header: pink, orange, yellow, cyan, 4px each.

### "Breaking" ticker
A dark band under the header. A small pink "Breaking" tag, then scrolling news in Barlow Condensed uppercase.

### Shapes
- Panels 14px corners. Main buttons are pills (fully rounded). Tags 4px corners.
- Touch targets at least 44px.

### Icons
Simple line icons, 2px stroke, drawn as SVG. Never emoji.

## 6. Characters

### Coach Chet (the app's voice)
Coach Chet, an original character with his own photo (`static/coach/chet.jpg`, made by Kim), is the voice of the app. He appears on the Home coach card and as the sender of reminders and friend-activity notifications. Show his photo in a circle with a pink neon edge. He is always presented as Chet and never linked to a real person.

### Flip and Rep (dropped)
Kim's decision, 13 December 2026: Coach Chet does it all. Flip and Rep are not used anywhere in the app. The milestone reference screen (`docs/design/screens/Celebrate.dc.html`) still shows them: keep its confetti, flip tile and layout, but put Chet in their place, with one speech bubble that has both the dry line and the warm one.

### Chet at celebrations
- Chet's photo appears large in the celebration, with a pink neon edge and a gentle bob (up and down 6px, 2.4 seconds).
- His line is loud pride, e.g. "Seven days straight. A full week of showing up. So proud of you."
- At gentle moments (comebacks, tough week) he uses the gentle lines only.

## 7. Animation and rewards

| Moment | What happens |
|---|---|
| Log any session | Small confetti burst (about 1 second) and the streak tile flips to the new number |
| Hit 10 minutes while logging | Short "streak safe" message under the counter |
| Milestone (7, 14, 30, 50, 100 days) | Full celebration screen: neon confetti, big flip tile, Coach Chet, "Tell Kate" button |
| Win the week | Confetti on the Sunday recap. Chet delivers the coffee news |
| Kate hits a milestone | A smaller celebration card for you, with a button to send her a reaction |
| Comeback after a break | No confetti. Chet, gentle line only: "Welcome back. The streak resets. You don't." |
| Tough week switch on | No confetti, no roasting. Calm and quiet |

Rules:
- Confetti uses the neon colours only: pink, cyan, yellow, orange, white.
- Keep animations short and skippable with a tap.
- **Respect "Reduce Motion".** If the phone's reduce motion setting is on, skip confetti and flips and just show the final state.
- Add a light phone vibration on milestones where the device supports it.
- No sound by default. Optional later.

## 8. Screens

Match the mock-ups:
1. **Home:** wordmark and season, stripes, Breaking ticker, streak on flip tiles with rest passes left, today's board (who's done, who's not), team goal bar, glowing "Log a session" button, tab bar (Home, Feed, Week, Me).
2. **Log a session:** type picker (Walk, Run, Yoga, Weights, Swim, Other), minutes on flip tiles with + and –, photo, date, note for the friend, "File it" button.
3. **The Feed:** posts with photos and reactions, pink "Breaking" milestone banners, check-ins as mini scoreboards (energy, whole foods, minutes).
4. **Sunday recap:** "Week 1 · Final", scores on flip tiles side by side, the coffee result, streak stats, photo of the week, Share and "Plan week 2".
5. **Milestone celebration:** as described in section 7.
6. **App icon:** "50" on two flip tiles with a pink "Ripped" tag, on `bg`.

## 9. Real photos

The feed and recap are built around Kim and Kate's own photos. Show them large. Never use stock photos.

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
