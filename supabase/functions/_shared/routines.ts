// Coach Chet's routines (Kim's decision, 19 Dec 2026: "more fitness
// routines"). Thirty simple sessions you can do at home or from the front
// door, with the kit Kim and Kate have (19 Dec 2026): dumbbells, a boxing
// bag, a rowing machine, a yoga mat, a pull-up bar, and a pool to swim in.
// No gym needed. A bit of humour throughout.
// Low-impact on purpose, with a warm-up and a cool-down built in. Nothing
// here is a training program or medical advice, and every routine page says
// so: go at your own pace, and stop if anything hurts or you feel dizzy.
// Effort only: no words about bodies, looks or food (CLAUDE.md, VOICE.md).

export type RoutineKind = 'cardio' | 'weights' | 'gentle';
export type Energy = 'low' | 'mid' | 'high';

export interface Routine {
	id: string;
	name: string;
	kind: RoutineKind;
	minutes: number;
	/** The energy it suits. Gentle ones suit any day. */
	energy: Energy[];
	/** What to pick on the Log screen, so it counts towards the right target. */
	logAs: 'Walk' | 'Run' | 'Swim' | 'Row' | 'Weights' | 'Yoga' | 'Other';
	/** What you need, if anything. */
	kit: string;
	/** Chet, selling it. */
	pitch: string;
	steps: string[];
}

export const SAFETY =
	'Go at your own pace. If anything hurts, or you feel dizzy, faint or unwell, stop and rest, and check in with your GP before you go again. Have water handy, and skip the hot part of the day.';

export const ROUTINES: readonly Routine[] = [
	// ---- Cardio: 30 minutes or more, out the front door or around the house --
	{
		id: 'brisk-thirty',
		name: 'The Brisk Thirty',
		kind: 'cardio',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Walk',
		kit: 'Shoes. Matching is optional.',
		pitch: 'The classic. Out the door, home in half an hour, cardio ticked. The couch will still be there. I checked.',
		steps: [
			'Five minutes of easy walking to warm up.',
			'Twenty minutes brisk: quick enough that you could talk, but not sing. If you can belt out a power ballad, speed up.',
			'Five minutes easy to finish, then a calf and thigh stretch at the front gate. Wave at a neighbour for bonus points.'
		]
	},
	{
		id: 'lamp-posts',
		name: 'Lamp Post Intervals',
		kind: 'cardio',
		minutes: 30,
		energy: ['high'],
		logAs: 'Walk',
		kit: 'A street with lamp posts',
		pitch: 'Speed up, ease off, repeat. The lamp posts have been waiting their whole lives for this.',
		steps: [
			'Five minutes of easy walking.',
			'Walk fast between two lamp posts, then easy between the next two. Keep swapping for twenty minutes.',
			'Five minutes easy to finish, then stretch. Thank the lamp posts. They worked hard too.'
		]
	},
	{
		id: 'find-a-hill',
		name: 'Find a Hill',
		kind: 'cardio',
		minutes: 30,
		energy: ['high'],
		logAs: 'Walk',
		kit: 'A gentle hill. A steep driveway will do in a pinch.',
		pitch: 'Up steady, down easy. The hill does the hard work. You just take the credit.',
		steps: [
			'Five minutes of flat walking to warm up.',
			'Walk up the hill at a steady pace, then stroll back down. Repeat for twenty minutes.',
			'Five minutes on the flat to finish, then stretch. Tell anyone who asks that you conquered a mountain.'
		]
	},
	{
		id: 'run-walk',
		name: 'Run-Walk Thirty',
		kind: 'cardio',
		minutes: 30,
		energy: ['high'],
		logAs: 'Run',
		kit: 'Shoes you can jog in',
		pitch: 'Little bits of jogging, lots of walking. Technically you went for a run. I will back you on that.',
		steps: [
			'Five minutes of brisk walking.',
			'Jog gently for one minute, then walk for two. Do that seven times.',
			'Four minutes of easy walking to finish, then stretch. Casually mention "my run" at least twice today.'
		]
	},
	{
		id: 'easy-run',
		name: 'Chatting Pace Run',
		kind: 'cardio',
		minutes: 30,
		energy: ['high'],
		logAs: 'Run',
		kit: 'Shoes you can jog in',
		pitch: 'Slow enough to chat the whole way. If nobody is with you, chat to me. I am a great listener.',
		steps: [
			'Five minutes of brisk walking.',
			'Twenty minutes of easy jogging at a pace where you could hold a conversation. Walk whenever you like. No one is timing you.',
			'Five minutes of walking to finish, then stretch.'
		]
	},
	{
		id: 'water-walk',
		name: 'Walk to the Water',
		kind: 'cardio',
		minutes: 35,
		energy: ['mid', 'high'],
		logAs: 'Walk',
		kit: 'Shoes and a hat',
		pitch: 'Beach, creek, lake, river, or a very committed puddle. Walk to water, admire it, walk home.',
		steps: ['Pick some water about fifteen minutes from home.', 'Walk there at a steady pace.', 'Stop for a minute and take it in like you are in a film. Then walk home and log it.']
	},
	{
		id: 'stair-climber',
		name: 'The Stair Climber Deluxe',
		kind: 'cardio',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Walk',
		kit: 'A set of stairs, or one sturdy step and a handrail',
		pitch: 'Gyms charge good money for a stair machine. You have the original, and it came free with the house.',
		steps: [
			'Five minutes of walking around the house to warm up. Yes, laps of the kitchen count.',
			'Walk up and down the stairs at a steady pace for one minute, then walk the hallway for two. Repeat for twenty minutes. Hold the rail.',
			'No stairs? Step up and down on the bottom step or a sturdy low step instead, holding something steady.',
			'Five minutes of easy walking to finish, then stretch your calves on the bottom step.'
		]
	},
	{
		id: 'hallway-hike',
		name: 'Rainy Day Hallway Hike',
		kind: 'cardio',
		minutes: 30,
		energy: ['low', 'mid', 'high'],
		logAs: 'Walk',
		kit: 'A hallway, a playlist and a forgiving household',
		pitch: 'Melbourne is doing Melbourne things outside. Fine. We walk inside. Four seasons in one day, and we still walk.',
		steps: [
			'Put on a playlist of about eight songs.',
			'Walk laps of the house at a brisk pace: hallway, lounge, kitchen, repeat. Swing your arms like you mean it.',
			'Every third song, march on the spot with high knees for the chorus.',
			'When the playlist ends, stretch and log a walk. The floorboards had a big day too.'
		]
	},
	{
		id: 'pool-thirty',
		name: 'Thirty in the Pool',
		kind: 'cardio',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Swim',
		kit: 'Togs and goggles',
		pitch: 'Any stroke counts. Rests at the wall count too. Floating on your back looking at the sky counts as a cool-down, I have decided.',
		steps: [
			'Five minutes of easy laps, any stroke.',
			'Twenty minutes of steady laps. Rest at the wall whenever you need to, and pretend you are reading the clock like a pro.',
			'Five minutes of slow laps or walking in the shallow end.'
		]
	},
	{
		id: 'pool-pyramid',
		name: 'Pool Pyramid',
		kind: 'cardio',
		minutes: 30,
		energy: ['high'],
		logAs: 'Swim',
		kit: 'Togs, goggles and a kickboard if there is one',
		pitch: 'One lap, two laps, three laps, then back down. Very Egyptian. Very satisfying.',
		steps: [
			'Five minutes of easy swimming to warm up.',
			'Swim one lap and rest thirty seconds. Then two laps and rest. Then three, then four.',
			'Come back down: three, two, one. Any stroke, and a kickboard lap counts.',
			'Five minutes easy to finish.'
		]
	},
	{
		id: 'row-thirty',
		name: 'Row Thirty',
		kind: 'cardio',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Row',
		kit: 'The rowing machine and a good playlist',
		pitch: 'Legs, then arms, then glide. Put on something with a strong beat and pretend you are in a regatta.',
		steps: [
			'Five minutes of easy rowing.',
			'Five rounds of three minutes steady and one minute easy. Legs push first, then lean back, then pull.',
			'Five minutes easy to finish, then stretch your back and hamstrings on the yoga mat.'
		]
	},
	{
		id: 'row-and-roll',
		name: 'Row and Roll',
		kind: 'cardio',
		minutes: 35,
		energy: ['low', 'mid'],
		logAs: 'Row',
		kit: 'The rowing machine and a show to watch',
		pitch: 'Gentle rowing through one episode of something good. If the plot gets exciting, you are allowed to row a little harder.',
		steps: ['Put on an episode of thirty minutes or more.', 'Row at an easy, steady pace the whole way. Pause any time.', 'When the credits roll, stretch on the mat and log it.']
	},
	{
		id: 'big-dog-walk',
		name: 'The Big Dog Walk',
		kind: 'cardio',
		minutes: 35,
		energy: ['low', 'mid', 'high'],
		logAs: 'Walk',
		kit: 'One very happy dog (borrowing a neighbour\'s is allowed and encouraged)',
		pitch: 'Take the long loop today. Best training partner in the business, and they never cancel.',
		steps: ['Pick a loop that takes at least thirty minutes. A park, the creek, the beach.', 'Let the first five minutes be sniffing time. Theirs, not yours.', 'Keep a steady pace for the rest, and give them a big pat at the end.']
	},
	{
		id: 'podcast-walk',
		name: 'One Episode Walk',
		kind: 'cardio',
		minutes: 35,
		energy: ['low', 'mid', 'high'],
		logAs: 'Walk',
		kit: 'A podcast you love',
		pitch: 'Press play, walk until it ends. Thirty minutes gone before the host finishes the ad read.',
		steps: ['Pick an episode of thirty minutes or more. True crime puts a real spring in your step. Just saying.', 'Walk at an easy to steady pace until it finishes.', 'Stretch your calves when you get home.']
	},
	{
		id: 'new-loop',
		name: 'Somewhere New',
		kind: 'cardio',
		minutes: 35,
		energy: ['mid', 'high'],
		logAs: 'Walk',
		kit: 'Shoes and a sense of adventure',
		pitch: 'New park, new street, new beach. You are basically an explorer now. Pack a water bottle for the voyage.',
		steps: ['Pick a park, trail or street near home that you have never walked.', 'Walk for at least thirty minutes at a steady pace.', 'Take one photo for the Feed as proof of your expedition.']
	},
	{
		id: 'buddy-walk',
		name: 'The Walk and Talk',
		kind: 'cardio',
		minutes: 40,
		energy: ['low', 'mid', 'high'],
		logAs: 'Walk',
		kit: 'A friend, in person or on the phone',
		pitch: 'Ring a friend or bring one. The best goss happens on foot. Forty minutes flies when the tea is hot.',
		steps: ['Meet a friend, or call one on your headphones.', 'Walk at chatting pace for forty minutes.', 'Both of you log it. That is the rule.']
	},

	// ---- Weights: 30 minutes in the lounge room, with things already in the house --
	{
		id: 'classic-circuit',
		name: "Chet's Classic Circuit",
		kind: 'weights',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Weights',
		kit: 'A chair, a wall and two light dumbbells',
		pitch: 'Five moves, three rounds. The one I come back to every week. Reginald the rooster watches from the window and judges my form.',
		steps: [
			'Warm up for five minutes: march on the spot, roll your shoulders, circle your arms like you are waving down a taxi.',
			'Ten sit-to-stands from a chair.',
			'Ten push-ups against a wall.',
			'Ten rows with a dumbbell, each arm, one hand on the chair.',
			'Ten glute bridges lying on your back.',
			'Hold a plank on your knees for twenty seconds. Count out loud. Dramatically.',
			'Rest a minute and do the round three times. Finish with five minutes of stretching.'
		]
	},
	{
		id: 'bench-circuit',
		name: 'Kitchen Bench Circuit',
		kind: 'weights',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Weights',
		kit: 'A sturdy kitchen bench and two light dumbbells',
		pitch: 'Your kitchen is a gym now. Martha would approve of the tidy bench. Wipe it down after, obviously.',
		steps: [
			'Warm up for five minutes: march, shoulder rolls, gentle side bends.',
			'Ten push-ups with your hands on the bench.',
			'Ten calf raises, holding the bench.',
			'Ten overhead presses with the dumbbells.',
			'Ten slow squats, holding the bench lightly.',
			'Rest a minute and repeat three times. Then wipe the bench. Martha is watching in spirit.'
		]
	},
	{
		id: 'top-half',
		name: 'Top Half',
		kind: 'weights',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Weights',
		kit: 'Two light dumbbells',
		pitch: 'Arms, shoulders and back, nice and steady. Perfect for carrying all the shopping in one trip, like a legend.',
		steps: [
			'Warm up for five minutes with arm circles and shoulder rolls.',
			'Ten curls.',
			'Ten overhead presses.',
			'Ten bent-over rows, back flat, knees soft.',
			'Ten push-ups against a wall.',
			'Rest a minute, three rounds in all. Stretch your arms and shoulders to finish.'
		]
	},
	{
		id: 'bottom-half',
		name: 'Bottom Half',
		kind: 'weights',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Weights',
		kit: 'A chair, the bottom stair (or a sturdy step) and two light dumbbells',
		pitch: 'Legs and hips. Hold the chair any time you like. The chair does not mind. The chair is a team player.',
		steps: [
			'Warm up for five minutes: march, then gentle leg swings holding a chair.',
			'Ten squats to the chair.',
			'Ten step-ups on the bottom stair, each leg, holding the rail.',
			'Ten glute bridges.',
			'Ten calf raises.',
			'Rest a minute, three rounds in all. Stretch to finish.'
		]
	},
	{
		id: 'ad-break',
		name: 'Popcorn Power Curls',
		kind: 'weights',
		minutes: 30,
		energy: ['low', 'mid'],
		logAs: 'Weights',
		kit: 'Two light dumbbells and a show you love',
		pitch: 'Every ad break, every dramatic plot twist, a set. TV night, but make it count.',
		steps: [
			'Put on a show and keep the dumbbells by the couch.',
			'Every time there is a break, a cliffhanger or someone says "we need to talk", do one move: ten curls, ten presses, ten sit-to-stands or ten calf raises. Take turns.',
			'Keep going for thirty minutes, then stretch. No spoilers in the group chat.'
		]
	},
	{
		id: 'slow-steady',
		name: 'Slow and Steady',
		kind: 'weights',
		minutes: 30,
		energy: ['low', 'mid'],
		logAs: 'Weights',
		kit: 'A chair and two light dumbbells',
		pitch: 'Fewer reps, slow as you like. Three counts down, one count up. Very zen. Very tortoise. The tortoise won, remember.',
		steps: [
			'Warm up for five minutes.',
			'Six slow sit-to-stands, six slow wall push-ups, six slow curls, six slow rows each arm.',
			'Three counts on the way down, one on the way up. Rest as long as you need.',
			'Three rounds, then five minutes of stretching.'
		]
	},
	{
		id: 'bag-work',
		name: 'Bag Work',
		kind: 'weights',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Weights',
		kit: 'The boxing bag and gloves or wraps',
		pitch: 'Three-minute rounds on the bag. Arms, shoulders, the lot. The bag never hits back, which is frankly very generous of it.',
		steps: [
			'Warm up for five minutes: march, shoulder rolls, then light shadow boxing in the air.',
			'Round one, three minutes: jab, jab, cross. Easy pace, stay light on your feet.',
			'Rest one minute. Round two: add a hook each side. Keep your hands up near your face.',
			'Rest one minute. Round three: whatever combos feel good. Make your own walk-out music in your head.',
			'Rest, then two more rounds if you have them. Punch at a pace you could keep up all day, not hard.',
			'Five minutes of stretching for shoulders and wrists. Take a bow. The bag lost.'
		]
	},
	{
		id: 'hang-time',
		name: 'Hang Time',
		kind: 'weights',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Weights',
		kit: 'The pull-up bar, a sturdy chair and two light dumbbells',
		pitch: 'No full pull-ups needed. We hang, we lower slowly, we feel like an action hero. That is the whole plan.',
		steps: [
			'Warm up for five minutes: arm circles, shoulder rolls, ten wall push-ups.',
			'Hang from the bar with your feet on the chair taking some of the load, ten seconds. Rest and repeat three times.',
			'Step up off the chair to the top, then lower yourself slowly for three counts. Five of those. Feet back on the chair whenever you like.',
			'Ten dumbbell rows each arm, one hand on the chair.',
			'Ten overhead presses.',
			'Rest a minute, three rounds in all. Stretch your shoulders and forearms. Action hero status confirmed.'
		]
	},
	{
		id: 'ladder',
		name: 'The Ladder',
		kind: 'weights',
		minutes: 30,
		energy: ['high'],
		logAs: 'Weights',
		kit: 'A chair, a wall and two light dumbbells',
		pitch: 'Climb up, climb down. No actual ladder required. Please do not get out the actual ladder.',
		steps: [
			'Warm up for five minutes.',
			'Do two sit-to-stands, two wall push-ups and two curls. Then four of each, then six, then eight.',
			'Then come back down: six, four, two. Rest whenever you need.',
			'Five minutes of stretching to finish.'
		]
	},

	// ---- Gentle: for low-energy days, ten to fifteen minutes keeps the streak --
	{
		id: 'ten-stroll',
		name: 'The Ten-Minute Stroll',
		kind: 'gentle',
		minutes: 10,
		energy: ['low', 'mid', 'high'],
		logAs: 'Walk',
		kit: 'Shoes. Slippers if you are brave.',
		pitch: 'Five minutes out, five minutes back. That is a whole day counted. Easiest streak you will ever save.',
		steps: ['Walk five minutes in any direction.', 'Turn around and walk home. Do not keep going to the bakery. Unless you want to.', 'Log it. Streak alive.']
	},
	{
		id: 'morning-stretch',
		name: 'Morning Stretch',
		kind: 'gentle',
		minutes: 10,
		energy: ['low', 'mid'],
		logAs: 'Yoga',
		kit: 'A bit of floor',
		pitch: 'Ten slow minutes to wake everything up. Coffee can wait ten minutes. Probably.',
		steps: [
			'Slow neck turns and shoulder rolls, one minute.',
			'Cat-cow on hands and knees, one minute. Moo optional.',
			'Seated reach towards your toes, one minute. Soft knees are fine. Your toes are not going anywhere.',
			'Calf stretch against a wall, a minute each side.',
			'Reach up tall, then gently side to side.',
			'Finish lying on your back for a minute, breathing slowly. Do not fall back asleep.'
		]
	},
	{
		id: 'lounge-yoga',
		name: 'Lounge Room Yoga',
		kind: 'gentle',
		minutes: 15,
		energy: ['low', 'mid'],
		logAs: 'Yoga',
		kit: 'A mat or a rug, and a pet who will definitely get in the way',
		pitch: 'Fifteen calm minutes. Lights low, something nice playing. Very fancy retreat, minus the price tag.',
		steps: [
			"Child's pose, one minute.",
			'Cat-cow, one minute.',
			'Downward dog, or stay on hands and knees, thirty seconds. If an actual dog joins in, that counts as a partner class.',
			'Low lunge, a minute each side.',
			'Seated twist, a minute each side.',
			'Lie on your back with your legs up the couch or wall for three minutes.'
		]
	},
	{
		id: 'chair-moves',
		name: 'Chair Moves',
		kind: 'gentle',
		minutes: 10,
		energy: ['low'],
		logAs: 'Other',
		kit: 'A sturdy chair (not the one with the wobbly leg)',
		pitch: 'All from a chair. Perfect for a flat day. You were going to sit down anyway.',
		steps: [
			'Seated marching, one minute. Think parade, not funeral.',
			'Arm raises out to the side and overhead, one minute.',
			'Ten sit-to-stands, slow.',
			'Ankle circles and toe taps, one minute.',
			'Repeat the lot twice, then a gentle seated stretch.'
		]
	},
	{
		id: 'garden-ten',
		name: 'Garden Fifteen',
		kind: 'gentle',
		minutes: 15,
		energy: ['low', 'mid'],
		logAs: 'Other',
		kit: 'A garden, a balcony of pots, or a very needy pot plant',
		pitch: 'Weed, rake, water, carry. Gardening is moving, and the tomatoes get a visit. Brian talks to his. They seem to like it.',
		steps: ['Fifteen minutes of gardening on the move: raking, weeding, carrying the watering can.', 'Bend your knees when you lift.', 'Early morning or evening, out of the sun.']
	},
	{
		id: 'kitchen-disco',
		name: 'Kitchen Disco',
		kind: 'gentle',
		minutes: 15,
		energy: ['low', 'mid', 'high'],
		logAs: 'Other',
		kit: 'Your best playlist and a wooden spoon microphone',
		pitch: 'Four songs, kitchen floor, no one watching. My personal favourite. Disco Tuesdays never really ended.',
		steps: ['Put on four songs you love.', 'Dance for all four. Big arms, small steps, whatever feels good. Lip-syncing into the spoon is compulsory.', 'Log fifteen minutes of disco.']
	},
	{
		id: 'sunset-stroll',
		name: 'Sunset Stroll',
		kind: 'gentle',
		minutes: 15,
		energy: ['low', 'mid'],
		logAs: 'Walk',
		kit: 'Shoes and a sunset',
		pitch: 'The cool of the evening, a slow loop, a pretty sky. Very romantic. Bring someone or just romance yourself.',
		steps: ['Head out as the day cools down.', 'Walk slowly for fifteen minutes.', 'Look up. Take a photo of the sky for the Feed. Caption it something deep.']
	},
	{
		id: 'stretch-breathe',
		name: 'Stretch and Breathe',
		kind: 'gentle',
		minutes: 10,
		energy: ['low'],
		logAs: 'Yoga',
		kit: 'A bit of floor, or honestly, the bed',
		pitch: 'Ten minutes before bed. Slow everything down. Phone goes on the other side of the room.',
		steps: [
			'Lie on your back and hug your knees in, one minute.',
			'Let both knees fall gently to one side, then the other, a minute each.',
			'Figure-four stretch for the hips, a minute each side.',
			'Breathe in for four counts and out for six, for two minutes. If you fall asleep, it still counts. I make the rules.'
		]
	},
	{
		id: 'desk-breaker',
		name: 'Desk Breaker',
		kind: 'gentle',
		minutes: 10,
		energy: ['low', 'mid'],
		logAs: 'Other',
		kit: 'Somewhere to stand up',
		pitch: 'Ten minutes away from the screen. The emails will still be there. Sadly.',
		steps: [
			'March on the spot, two minutes.',
			'Ten wall push-ups.',
			'Ten calf raises.',
			'Ten sit-to-stands from your chair.',
			'Do it all twice, then stretch your arms overhead like you just won a meeting.'
		]
	},
	{
		id: 'two-songs',
		name: 'Two Songs, Three Moves',
		kind: 'gentle',
		minutes: 10,
		energy: ['low', 'mid', 'high'],
		logAs: 'Other',
		kit: 'Two good songs. ABBA is always a good song.',
		pitch: 'Two songs of moving, then a stroll. Shortest workout in the book, and it still saves the day.',
		steps: ['First song: march on the spot and swing your arms.', 'Second song: take turns with sit-to-stands and wall push-ups.', 'Finish with a five-minute stroll outside.']
	}
];

export const routineById = (id: string) => ROUTINES.find((r) => r.id === id) ?? null;

const band = (energy: number): Energy => (energy <= 2 ? 'low' : energy === 3 ? 'mid' : 'high');
const dayNumber = (date: string) => Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);

/**
 * The routine Chet suggests this morning: the kind the week needs most (the
 * same order as his plan), suited to the energy, a different one each day.
 * Low energy or a gentle week: always a gentle one.
 */
export function routineFor(o: { energy: number; need: 'cardio' | 'weights' | 'any'; gentle: boolean; date: string }): Routine {
	const e = band(o.energy);
	const kind: RoutineKind = o.gentle || e === 'low' || o.need === 'any' ? 'gentle' : o.need;
	let list = ROUTINES.filter((r) => r.kind === kind && r.energy.includes(e));
	if (!list.length) list = ROUTINES.filter((r) => r.kind === kind);
	return list[((dayNumber(o.date) % list.length) + list.length) % list.length];
}
