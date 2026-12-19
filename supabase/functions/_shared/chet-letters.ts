// Coach Chet's Sunday letters (Kim, 19 Dec 2026): one for each week of the
// 90-day season, sent to the whole group in the weekly email. Chet as the
// group's down-to-earth wellbeing guide: musings on the week, life, moving and
// how to keep going. Written lines, not AI. Kim approves changes.
//
// Rules (CLAUDE.md, VOICE.md): effort only, never bodies, weight or food
// judgement; no guilt; no celebrity names or borrowed sayings (Martha quotes
// only from MARTHA_QUOTES, and not in here); backstory facts only as they are
// in chet-story.ts; up to two of Chet's emoji per paragraph; the rooster only
// in a paragraph that names Reginald. Every paragraph passes the voice check.

export interface Letter {
	title: string;
	paragraphs: string[];
	/** One small thing to try this week. Not a workout. */
	practice: string;
}

export const LETTERS: readonly Letter[] = [
	{
		title: 'The hardest bit is done',
		paragraphs: [
			"Week one. Done. I want you to sit with that for a second, because the first week of anything is the hardest one. Not the most tiring, the hardest. It's the week your head spends asking, \"Are we really doing this?\" And you answered it. Seven times.",
			"Here's what I've learnt in thirty-odd years of standing at the front of a room in a headband: the people who go the distance are almost never the ones who start the loudest. They're the ones who keep turning up when it's ordinary. When it's raining. When the couch is very persuasive. Showing up on an ordinary Tuesday is the whole secret, and there's nothing glamorous about it.",
			"So don't judge this week on how big it was. Judge it on the fact that you began. Ninety days is a long road, and every long road is just a lot of short ones in a row. 🌱",
			"Brian says I'm getting sentimental. Brian is right. I'm proud of you both."
		],
		practice: 'Each night this week, before bed, name one thing you did for yourself today. Out loud, to each other, or to the dog. It all counts.'
	},
	{
		title: 'The in-between days',
		paragraphs: [
			"Christmas week. The week where nobody knows what day it is, the fridge is a mystery and every plan you made goes out the window by lunchtime. I love it. I also know it's the week routines go to have a little lie-down.",
			"So let me say this plainly: a week like this isn't a test. It's a week to be gentle. Ten minutes is still ten minutes. A walk after lunch with family counts. A swim at the beach counts. Dancing in the kitchen to the Christmas playlist absolutely counts, and if anyone tells you otherwise, send them to me.",
			"The thing I'd ask is small. Keep the thread. Not a perfect week, just an unbroken thread. Miss a day if you need to. Just don't miss two. That's the rule I've lived by since my knee went in 2009, and it has never once steered me wrong. ✨",
			"Reginald, for the record, does not observe public holidays. He crowed at 4:52 on Christmas morning like it was his job. 🐓"
		],
		practice: "Pick one moment this week to move with someone you love: a walk, a swim, a backyard game of cricket. Don't log it as exercise in your head. Log it as time together."
	},
	{
		title: 'Rhythms, not resolutions',
		paragraphs: [
			"New year. The whole world is making promises this week. Big ones. Shouty ones. By February most of them will be quietly folded up and put in a drawer, and that's nobody's fault. Big promises are heavy to carry.",
			"You two are already doing something better. You're not making a resolution, you're building a rhythm. A rhythm doesn't need willpower every morning. It just needs you to do roughly the same small thing, roughly the same time, until one day you notice you don't have to think about it any more.",
			"In my aerobics days the music did that for us. Nobody had to decide when to step. The beat decided. Find your beat this year: the same walk, the same playlist, the same corner you turn around at. Let the rhythm do the deciding. 🪩",
			"Happy new year, you two. I have a feeling it's going to be a good one."
		],
		practice: 'Choose one time of day that is your moving time, and protect it for the week like it is a meeting you cannot move.'
	},
	{
		title: 'Ten minutes',
		paragraphs: [
			"Let me tell you about the worst year of my working life. 2009. The knee went, the classes stopped and the doctor said no big sessions for a year. I was a coach who couldn't coach. I sulked for about a week, and then I made a deal with myself: ten minutes, every day, no matter what.",
			"Some days it was a slow walk to the corner and back. Some days it was stretching on the lounge room floor while Brian made coffee and judged my technique. Some days it was a dance in the kitchen. Nothing that would impress anyone. And by the end of that year I felt more like myself than I had in a decade.",
			"Here's what I worked out. Ten minutes is small enough that you can't really argue with it. Your head can talk you out of an hour. It can't talk you out of ten minutes. And once you've started, you very often keep going. But you don't have to. Ten is enough.",
			"On your flattest day this week, remember the knee year. Ten minutes. That's all I'm asking. 💪"
		],
		practice: 'On the day you least feel like it, do exactly ten minutes and then stop. Notice how you feel afterwards.'
	},
	{
		title: 'On the hard days',
		paragraphs: [
			"Somewhere around now, the shine wears off. The newness is gone, the finish line is still a long way away, and there will be a day this week when you just don't want to. I want to talk about that day, because it's coming, and it's completely normal.",
			"The hard day isn't a sign you're doing it wrong. It's a sign you're doing it for real. Anyone can move when they're excited. Moving when you're tired, flat or fed up is the bit that changes you. Not because it's punishing, but because it teaches you that you can.",
			"And sometimes the right answer on a hard day is rest. Truly. Use a rest pass. Have a bath. Go to bed early. Rest isn't skipping the work, it's part of the work. What matters is that tomorrow you come back. Rest one day, never two. 🌿",
			"Be as kind to yourself on a hard day as you'd be to a friend. You'd never speak to Kate the way you sometimes speak to yourself. Or Kim. You know who you are."
		],
		practice: "When the hard day comes, say one kind thing to yourself before you decide whether to move or rest. Then decide."
	},
	{
		title: 'What the garden knows',
		paragraphs: [
			"Brian planted his heirloom tomatoes in September. For weeks there was nothing to see. He watered them every morning anyway, before his coffee, which for Brian is the highest form of devotion. Then one day in December, there they were. Fruit. Out of what looked like nothing.",
			"Moving every day is a lot like that. For weeks it can feel like nothing is happening. You're watering and watering, and the patch looks the same. But under the soil, roots are going down. Sleep gets a bit easier. Stairs feel a bit friendlier. Your mood holds steadier. It's happening even when you can't see it.",
			"So keep watering. Don't dig it up to check. Don't judge the garden by one week. Gardens, like people, grow at their own pace, and they always do better with patience than with pressure. 🌻",
			"Reginald, meanwhile, has decided the tomato bed is his personal stage. Brian is not amused. 🐓"
		],
		practice: "Write down one small change you've noticed since you started. Not a number. A feeling, a habit, a moment."
	},
	{
		title: 'The flat bit in the middle',
		paragraphs: [
			"Halfway. Or close enough. This is the part of the journey nobody puts on a poster. The start is exciting. The finish is exciting. The middle is just... long. Flat. A bit samey.",
			"I want you to know the middle is where it's actually won. Anyone can sprint the start. The people who arrive at the end are the ones who quietly kept going through the boring bit. No fanfare, no milestones, just the next day and the next one.",
			"If it feels samey, change something small. A new route. A different playlist. One of my routines you haven't tried. Swim instead of walk. A little novelty is like a fresh coat of paint on a room you've stopped noticing. ✨",
			"And look back for a second. Look how far you've come. You're not starting any more. You're people who move every day. That's who you are now."
		],
		practice: "Try one thing this week you haven't done yet this season: a new route, a new routine, a new time of day."
	},
	{
		title: 'Friends who turn up',
		paragraphs: [
			"I've been watching you two for a while now, and I want to talk about the best thing in this whole app. It isn't the badges. It isn't my picture, although it is a very good picture. It's each other.",
			"Back at the roller rink, the people who came every Disco Tuesday almost always came with someone. A friend who'd text, \"You going?\" That's all it takes. Not a lecture. Not a plan. Just someone who notices whether you turned up, and is glad when you do.",
			"That's what accountability really is. Not pressure, not keeping score. It's being seen. Every like, every comment, every \"go Kimbo\", every rooster reaction is a small way of saying, \"I see you. Keep going.\" Never underestimate how much that carries someone. ❤️",
			"So this week, I'm giving you a job. Be the friend who notices. You're already brilliant at it."
		],
		practice: "Send each other one message this week that has nothing to do with numbers. Just: I'm glad we're doing this together."
	},
	{
		title: 'On fifty',
		paragraphs: [
			"Let's talk about the number in the name of this app. Fifty. People say it like it's a cliff edge. I've stood on the other side of it for a while now, and I can tell you: it's not a cliff. It's a doorway.",
			"Here's what changes, in my experience. You stop caring so much what anyone else thinks. You get much clearer about what actually matters. And you realise that how you feel on a Tuesday morning is worth more than almost anything you could buy.",
			"Moving every day isn't about holding back the years. It's about making the years ahead good ones. Being able to get down on the floor with the grandkids, or the dog. Carrying the shopping up the stairs without a second thought. Dancing at the wedding until they turn the lights on. That's the prize. 🌈",
			"Fifty isn't the end of anything. In my case it was the start of the vegie patch, the bread and the best years with Brian. Yours will be the start of something too."
		],
		practice: "Picture a normal, happy day ten years from now. What are you doing? Do one thing this week that's for that version of you."
	},
	{
		title: 'Joy is allowed',
		paragraphs: [
			"Somewhere along the way, a lot of us were taught that exercise is meant to be a chore. Something to grit your teeth through. I spent the nineties under a mirror ball proving that idea wrong, and I'll keep proving it till I'm a hundred.",
			"Moving is supposed to feel good. Maybe not every minute, but overall. If you dread it, change it. If you love walking, walk. If swimming makes you feel like a kid, swim. If you like hitting the bag because it's satisfying to hit something that never complains, hit the bag. The best exercise is the one you'll actually do.",
			"Joy isn't a bonus you get once the work is done. Joy is the thing that keeps you doing it. So go looking for it on purpose this week. Music up. Sun on your face. Someone you love beside you. 🪩",
			"And if you find yourself dancing in the kitchen, know that somewhere in Coburg, I'm doing the same. Badly. With enthusiasm."
		],
		practice: 'Do one session this week purely because it is fun. No plan, no target. Just the thing you most enjoy.'
	},
	{
		title: 'The quiet work of rest',
		paragraphs: [
			"I want to talk about the part of getting well that nobody posts about: rest. Sleep. Slowing down. Sitting in the garden doing absolutely nothing while the chooks have a meeting about you.",
			"We tend to think of rest as the opposite of effort. It isn't. It's the other half of it. The work is where you ask something of yourself, and the rest is where you recover and get ready to ask again. Skip the rest and the whole thing gets harder.",
			"So this week, take your sleep seriously. Phones out of the bedroom if you can manage it. An early night or two. A slow walk that's more about looking at the sky than counting minutes. A bath. A book. These things are not a detour. They're part of the road. 🌿",
			"Brian goes to bed at nine every night and calls it his training plan. I used to laugh. I don't any more."
		],
		practice: 'Pick two nights this week for an early night, and put your phone in another room an hour before bed.'
	},
	{
		title: 'Who you are becoming',
		paragraphs: [
			"Nearly there. And I want to point something out, because I don't think you've noticed it yet. You've changed. Not in a way anyone could measure with a number. In the way you think about yourselves.",
			"Twelve weeks ago, moving every day was something you were trying to do. Now it's something you do. That's the shift that matters. When you stop saying \"I'm trying to exercise more\" and start saying \"I'm someone who moves every day,\" the habit isn't something you carry any more. It carries you.",
			"Every walk, every row, every rest day you took properly, every Martha day in the kitchen was a vote for who you want to be. You've been casting those votes for nearly ninety days. The result is in, and it's a landslide. 🏆",
			"I'm so proud of you both I've had to go and stand in the garden for a bit. Reginald gave me a funny look. 🐓"
		],
		practice: "Finish this sentence for yourself, out loud: \"I'm someone who...\" Then do something this week that proves it."
	},
	{
		title: 'This is not the end',
		paragraphs: [
			"Ninety days. You did it. However the last week goes, I want you to really take that in. You set out to move every day for a whole season, together, and you stuck with it through Christmas, the new year, the flat bit in the middle and every hard day in between.",
			"Here's my last bit of advice for the season, and it's the most important. Don't stop on day ninety-one. Not because of any rule, but because you've built something good and it would be a pity to let it go quiet. Keep the ten minutes. Keep each other. Keep the rhythm.",
			"Finish lines are funny things. You work towards them for so long, and then you cross one and realise the real prize wasn't the line at all. It was who you became on the way there. And that doesn't end when the season does. ✨",
			"Thank you for letting me be your coach. Brian sends his love. Reginald sends a crow at an unreasonable hour. 🐓 And I'll be here, the loudest one clapping, for as long as you keep showing up."
		],
		practice: 'Together, decide one thing you will keep doing after the season ends. Write it down somewhere you will see it.'
	}
];

/** The letter for a week of the season (1-based). After the season, the last one. */
export function letterFor(week: number | null): Letter {
	if (!week || week < 1) return LETTERS[0];
	return LETTERS[Math.min(week, LETTERS.length) - 1];
}
