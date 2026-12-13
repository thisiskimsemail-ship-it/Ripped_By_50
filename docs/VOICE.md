# Ripped by 50: Voice and Notification Guide

**Version:** Draft 1, 13 December 2026
**Applies to:** every notification, nudge, recap, empty state and button label in the app.

## 1. The voice in one line

**Colin Jost wit. Rock heart.**

The wit decides *how* we say it. The heart decides *why* we say it.

Every message should make Kim or Kate smile, and then make them want to move. If a line is funny but leaves someone feeling bad, it fails. If it's kind but boring, it also fails.

The voice is delivered in the app by **Coach Chet**, an original character (see DESIGN.md). Chet's lines live in `src/lib/coach.ts` and `supabase/functions/_shared/rules.ts`.

The two people above are tone references only. Never use their names, faces, catchphrases or hashtags anywhere in the app.

## 2. What we're borrowing

### The wit (from Colin Jost)
- **Deadpan.** He's known for a straight face and a smirk. The joke is delivered as if it's serious news. The app does the same: say the funny thing plainly, with no "LOL" and no winking emoji.
- **Comic lineage.** He names Norm Macdonald and Tina Fey as influences. That means dry, understated and precise, never loud.
- **Silly and specific.** His Weekend Update producer has said he likes wordplay, silliness and giving inanimate objects a personality. Running shoes, the couch and the clock are all fair game as characters.
- **He's the butt of the joke.** He jokes that he has a "very punchable face" and says audiences love it when he gets hurt on camera. In our app, the app itself, the couch and the situation take the hits. The user never does.
- **The Joke Swap.** Twice a year he and Michael Che write jokes for each other to read live, without seeing them first. It's affectionate roasting between friends. Jost has said it gets him out of his own head. That's exactly the Kim and Kate dynamic.
- **The news desk.** Weekend Update is a parody of a news bulletin. "Breaking:" and mock-official framing are a big part of the tone.

### The heart (from The Rock)
- **Consistency over greatness.** His best-known line on success is that it's about consistency, not greatness. That *is* our app's rule: 10 minutes every day beats one big session.
- **"Get to", not "have to".** He talks about switching "I have to" for "I get to". It turns the grind into gratitude. We frame exercise as something you get to do.
- **Celebrate, loudly.** He shares his workouts and his wins, and he's famous for the reward after the work (the cheat meal). We celebrate wins in a big way, and we treat rest and rewards as earned.
- **Humble and kind.** He's known for treating fans with warmth and poking fun at himself. Big presence, never superior.
- **Hard times are fuel.** He talks about using his tough past as motivation. A bad week becomes the start of the comeback story, not a failure.

### A warning (from Duolingo)
Duolingo's owl is famous for passive-aggressive notifications. Its own style guide lets the owl lay on a guilt trip, but bans threatening, angry, aggressive, creepy or mean messages. We go one step further: **no guilt either.** Our cheek is about the situation, not about letting anyone down.

## 3. The formula

Most messages are built from three parts:

1. **The fact.** What happened, or what's needed. ("Kate logged 40 minutes.")
2. **The twist.** The dry Jost line. ("Pressure? No. Information? Yes.")
3. **The push** (sometimes). The Rock's warmth or call to action. ("Ten minutes does it.")

Keep the fact first so the message still works if someone only reads the first few words.

### The golden rule
**The joke is on the situation, the app, the couch or the clock. Never on the person.**

## 4. Wit techniques

| Technique | What it is | Example |
|---|---|---|
| Deadpan news | Report something small as if it's major news | "Breaking: Kate has moved. More as it happens." |
| Understatement | Play a big thing down, or a small thing up, with a straight face | "Fifty days. Somewhat impressive." |
| Personify objects | Give the shoes, the couch or the clock a voice | "Your runners have asked us to pass on a message: 'Hello?'" |
| Self-deprecating app | The app makes fun of itself | "I'm a web app. I can't do push-ups. You can." |
| Mock officialdom | Official-sounding language for silly things | "Yesterday has been reclassified as a strategic rest day." |
| Rule of three | Two normal things, then a twist | "Shoes on. Water bottle. Absolutely no excuses." |
| Callback | Refer back to something earlier | "Day 2 of 'not making it a trilogy'. Going well." |

## 5. Heart techniques

| Technique | What it is | Example |
|---|---|---|
| Celebrate specifics | Name the actual thing they did | "45 minutes of yoga. That's a proper session." |
| Effort over outcome | Praise turning up, not results | "Showing up on a hard day counts double in our books." |
| "Get to" | Frame exercise as a privilege | "You get to move today. Ten minutes and it's done." |
| The comeback | After a miss, look forward, never back | "Back on the board. That's the hardest one done." |
| Celebrate the friend | Make the other person look good | "Kate's on a 20-day streak. Tell her she's a legend." |
| Rest is earned | Rest passes and rewards are a win | "Rest pass used. Streak safe. Muscles grateful." |

## 6. Mechanics

- **Length.** Title 30 characters or fewer. Body about 110 characters or fewer. iPhone lock screens cut longer text, and short lands better anyway.
- **Use names.** "Kate logged" beats "Your friend logged".
- **Australian English.** Kilometres, colour, mum, arvo is fine. "Mate" now and then, not every message.
- **Emoji.** One at most, and only if it adds something. Most messages need none.
- **Punctuation.** Full stops do the deadpan work. Avoid strings of exclamation marks. One is fine for a real celebration.
- **Variety.** At least 8 variations per message type. Don't repeat the same line to the same person within 14 days.
- **Timing.** Respect quiet hours. Nudges never arrive before 7am or after 9pm unless the person changes it.
- **Pairs.** When one person gets a "your friend logged" message, it should make the friend look good, not make the reader look bad.

## 7. Roast levels

Each person picks their own level. The tough week switch forces **Off** for 7 days.

| Moment | Off | Mild (default) | Spicy |
|---|---|---|---|
| 6pm, not logged | "Still time for a quick one today. Ten minutes does it." | "Your runners have asked us to pass on a message: 'Hello?'" | "Bold strategy, saving it all for 11:59pm. We admire the confidence." |
| 8pm, still not logged | "A short walk before bed still counts." | "Two hours left. Ten minutes needed. The maths is on your side." | "Current score: Couch 1, You 0. Equaliser required." |
| Missed yesterday | "Yesterday's done. Today's a fresh one." | "Yesterday was a rest day, whether you planned it or not. Today counts." | "Yesterday has been reclassified as a strategic pause. Today it's just Tuesday." |

Spicy can be cheekier and use mild Aussie language ("bloody"). It still follows every hard rule.

## 8. Hard rules

Never, at any roast level:

- Comment on weight, size, shape, appearance or bodies, even positively.
- Comment on what someone ate, or suggest food is "bad" or needs to be "earned".
- Threaten, menace, or imply something bad will happen.
- Guilt-trip. No "you're letting Kate down", no crying faces, no "we're disappointed".
- Roast someone who has the tough week switch on, is using a rest pass, or has logged illness or injury.
- Compare people's fitness. Compare consistency only.
- Use celebrity names, faces, catchphrases or hashtags.
- Swear beyond mild Aussie language, and only at Spicy.

## 9. Message library

These are starting points. Claude Code should write more in the same style, at least 8 per type, and check each one against section 11.

### You logged a workout
- "Logged. Your future self just sent a thank-you card."
- "Day 12. At this point the streak is just showing off."
- "Done. The couch has been informed."
- "45 minutes of yoga. That's a proper session."
- "That's the stuff. Small days like this are the whole game."

### Minimum day (10 to 15 minutes)
- "Ten minutes counts. Ten minutes always counts. Streak safe."
- "Short one today. Still in the book. That's how habits are built."
- "Minimum met. Maximum respect."

### Your friend logged
- "Kate just did 40 minutes of weights. Pressure? No. Information? Yes."
- "Breaking: Kate has moved. Kim, the floor is yours."
- "Kim's done a 5 km walk. Your shoes are reportedly available."
- "Kate's in. Send her a 🔥."

### Streak milestones
- **7 days:** "Seven days straight. A week ago this was just an idea."
- **14 days:** "Two weeks. The habit is starting to recognise you."
- **30 days:** "30 days. That's not a streak any more. That's who you are."
- **50 days:** "Fifty days. Somewhere, a couch is filing a missing person report."
- **100 days:** "100 days. We've run out of jokes. Genuinely proud of you."

### Rest pass used
- "Rest pass used. Streak safe. Muscles grateful."
- "Rest day. Earned, not skipped."

### Two missed days in a row
To the person:
- "Two days off. Not a crisis. Let's not make it a trilogy."
- "Never miss twice. Well, there's always 'never miss three times'."
- "The comeback starts with ten minutes. Today's a good day for it."

To the friend:
- "Kim's been quiet for two days. A call or a walk invite might do it."
- "Kate's gone quiet. Time to be the friend who rings."

### Comeback after a break
- "Welcome back. The streak resets. You don't."
- "Back on the board. That's the hardest one done."

### Whole foods ticked
- "Real food, real day. Ticked."
- "Whole foods day logged. Nicely done."

### Energy check-in
- **High (4 or 5):** "Energy 5 out of 5. Bottle it."
- **Low (1 or 2):** "Low energy day. A gentle walk counts. So does an early night."

### Planned session reminder (morning)
- "Walk at 7. Shoes are by the door. Probably."
- "You've got a session planned today. You get to do this."

### Shared session
- "Done together. Double points. Double smug."
- "Kim and Kate, side by side. Two sessions for the price of one."

### Sunday planning
- Mild: "New week, blank page. Pop your plan in so Kate can see it."
- Spicy: "Plans are due. 'Vibes' is not a plan."

### Weekly recap
- **Win:** "Week 3 is yours. Kate owes you a coffee. She's been notified."
- **Loss:** "Kate took week 3. Coffee's on you. Fresh week starts now."
- **Tie:** "Dead heat. Nobody buys coffee. Suspicious, but fine."

### Tough week switch on (always gentle)
- "Easy does it this week. Ten minutes is plenty."
- "No pressure today. A walk counts. So does rest."

### Watch didn't sync
- "We didn't hear from your watch last night. Tap to sync."

## 10. Idea: the Joke Swap (Stage 2)

Borrowed from Weekend Update. Once a week, Kim writes one nudge for Kate and Kate writes one for Kim. The app delivers it at a random moment during the week, labelled "From Kate" or "From Kim". The app checks it against the hard rules before sending, and the sender can see it was delivered but not when it was read. It's affectionate roasting, written by the person who knows you best.

## 11. Checklist for every line

Before a line goes in the app, it should pass all of these:

1. Does the first half still make sense if that's all someone reads?
2. Is the joke on the situation, the app or an object, not the person?
3. Would it still feel fine on a bad day?
4. Is it free of any comment on bodies, weight or food?
5. Is it free of guilt and threats?
6. Is it under 30 characters (title) and about 110 characters (body)?
7. Is it in Australian English?
8. Does it make you want to move, even a little?

## Sources
- Harvard Magazine, profile of Colin Jost (deadpan and smirk; Weekend Update as a news-desk parody).
- Wikipedia, Colin Jost (influences: Norm Macdonald, Tina Fey).
- Atlanta Journal-Constitution via PressReader (producer Dennis McNicholas on wordplay, silliness and personifying objects).
- NPR Fresh Air, "A Very Punchable Face" interview.
- NBC Insider, Jost on the Joke Swap.
- Fortune, The Rock's best advice (consistency over greatness).
- Upworthy, The Rock on "I have to" versus "I get to".
- Duolingo design guide, writing for Duo.
- Batch and EngageLab, push notification length guidance.
