// Coach Chet's routines (Kim's decision, 19 Dec 2026: "more fitness
// routines"). Thirty simple sessions you can do from home or the front door.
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
	// ---- Cardio: 30 minutes or more, so each one ticks off a cardio session --
	{
		id: 'brisk-thirty',
		name: 'The Brisk Thirty',
		kind: 'cardio',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Walk',
		kit: 'Good shoes',
		pitch: 'The classic. Out the door, home in half an hour, cardio ticked.',
		steps: [
			'Five minutes of easy walking to warm up.',
			'Twenty minutes brisk: quick enough that you could talk, but not sing.',
			'Five minutes easy to finish, then a calf and thigh stretch at the front gate.'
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
		pitch: 'Speed up, ease off, repeat. The street becomes a game.',
		steps: [
			'Five minutes of easy walking.',
			'Walk fast between two lamp posts, then easy between the next two. Keep swapping for twenty minutes.',
			'Five minutes easy to finish, then stretch.'
		]
	},
	{
		id: 'find-a-hill',
		name: 'Find a Hill',
		kind: 'cardio',
		minutes: 30,
		energy: ['high'],
		logAs: 'Walk',
		kit: 'A gentle hill',
		pitch: 'Up steady, down easy. Hills do the work so you do not have to go fast.',
		steps: [
			'Five minutes of flat walking to warm up.',
			'Walk up the hill at a steady pace, then stroll back down. Repeat for twenty minutes.',
			'Five minutes on the flat to finish, then stretch.'
		]
	},
	{
		id: 'run-walk',
		name: 'Run-Walk Thirty',
		kind: 'cardio',
		minutes: 30,
		energy: ['high'],
		logAs: 'Run',
		kit: 'Good shoes',
		pitch: 'Little bits of running, lots of walking. The friendliest way into a run.',
		steps: [
			'Five minutes of brisk walking.',
			'Jog gently for one minute, then walk for two. Do that seven times.',
			'Four minutes of easy walking to finish, then stretch.'
		]
	},
	{
		id: 'easy-run',
		name: 'Chatting Pace Run',
		kind: 'cardio',
		minutes: 30,
		energy: ['high'],
		logAs: 'Run',
		kit: 'Good shoes',
		pitch: 'Slow enough to chat the whole way. Walk breaks are allowed and encouraged.',
		steps: [
			'Five minutes of brisk walking.',
			'Twenty minutes of easy jogging at a pace where you could hold a conversation. Walk whenever you like.',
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
		kit: 'Good shoes and a hat',
		pitch: 'Beach, creek, lake or river. Walk to water, look at it, walk home.',
		steps: ['Pick some water about fifteen minutes away.', 'Walk there at a steady pace.', 'Stop for a minute and take it in. Then walk home and log it.']
	},
	{
		id: 'pool-thirty',
		name: 'Thirty in the Pool',
		kind: 'cardio',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Swim',
		kit: 'Togs and goggles',
		pitch: 'Any stroke counts. Rests at the wall count too.',
		steps: [
			'Five minutes of easy laps, any stroke.',
			'Twenty minutes of steady laps. Rest at the wall whenever you need to.',
			'Five minutes of slow laps or walking in the shallow end.'
		]
	},
	{
		id: 'row-thirty',
		name: 'Row Thirty',
		kind: 'cardio',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Row',
		kit: 'A rowing machine',
		pitch: 'Legs, then arms, then glide. Lovely rhythm.',
		steps: ['Five minutes of easy rowing.', 'Five rounds of three minutes steady and one minute easy.', 'Five minutes easy to finish.']
	},
	{
		id: 'big-dog-walk',
		name: 'The Big Dog Walk',
		kind: 'cardio',
		minutes: 35,
		energy: ['low', 'mid', 'high'],
		logAs: 'Walk',
		kit: 'One very happy dog',
		pitch: 'Take the long loop today. Best training partner in the business.',
		steps: ['Pick a loop that takes at least thirty minutes. A park, the creek, the beach.', 'Let the first five minutes be sniffing time.', 'Keep a steady pace for the rest, and give them a big pat at the end.']
	},
	{
		id: 'podcast-walk',
		name: 'One Episode Walk',
		kind: 'cardio',
		minutes: 35,
		energy: ['low', 'mid', 'high'],
		logAs: 'Walk',
		kit: 'A podcast you love',
		pitch: 'Press play, walk until it ends. Thirty minutes gone before you notice.',
		steps: ['Pick an episode of thirty minutes or more.', 'Walk at an easy to steady pace until it finishes.', 'Stretch your calves when you get home.']
	},
	{
		id: 'new-loop',
		name: 'Somewhere New',
		kind: 'cardio',
		minutes: 35,
		energy: ['mid', 'high'],
		logAs: 'Walk',
		kit: 'Good shoes',
		pitch: 'New park, new street, new beach. Exploring makes the time fly.',
		steps: ['Pick a park, trail or street you have never walked.', 'Walk for at least thirty minutes at a steady pace.', 'Take one photo for the Feed.']
	},
	{
		id: 'buddy-walk',
		name: 'The Walk and Talk',
		kind: 'cardio',
		minutes: 40,
		energy: ['low', 'mid', 'high'],
		logAs: 'Walk',
		kit: 'A friend',
		pitch: 'Ring a friend or bring one. The best catch-ups happen on foot.',
		steps: ['Meet a friend, or call one on your headphones.', 'Walk at chatting pace for forty minutes.', 'Both of you log it.']
	},

	// ---- Weights: 30 minutes at home, light dumbbells or full water bottles --
	{
		id: 'classic-circuit',
		name: "Chet's Classic Circuit",
		kind: 'weights',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Weights',
		kit: 'A chair, a wall and two light dumbbells (or full water bottles)',
		pitch: 'Five moves, three rounds. The one I come back to every week.',
		steps: [
			'Warm up for five minutes: march on the spot, roll your shoulders, circle your arms.',
			'Ten sit-to-stands from a chair.',
			'Ten push-ups against a wall.',
			'Ten rows with a dumbbell, each arm, one hand on the chair.',
			'Ten glute bridges lying on your back.',
			'Hold a plank on your knees for twenty seconds.',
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
		pitch: 'Your kitchen is a gym. Martha would approve of the tidy bench.',
		steps: [
			'Warm up for five minutes: march, shoulder rolls, gentle side bends.',
			'Ten push-ups with your hands on the bench.',
			'Ten calf raises, holding the bench.',
			'Ten overhead presses with the dumbbells.',
			'Ten slow squats, holding the bench lightly.',
			'Rest a minute and repeat three times. Five minutes of stretching to finish.'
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
		pitch: 'Arms, shoulders and back, nice and steady.',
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
		kit: 'A chair, the bottom stair and two light dumbbells',
		pitch: 'Legs and hips. Hold the chair any time you like.',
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
		pitch: 'Every ad break, every scene change, a set. TV night, but make it count.',
		steps: [
			'Put on a show and keep the dumbbells by the couch.',
			'At every break or scene change, do one move: ten curls, ten presses, ten sit-to-stands or ten calf raises. Take turns.',
			'Keep going for thirty minutes, then stretch.'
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
		pitch: 'Fewer reps, slow as you like. Three counts down, one count up.',
		steps: [
			'Warm up for five minutes.',
			'Six slow sit-to-stands, six slow wall push-ups, six slow curls, six slow rows each arm.',
			'Three counts on the way down, one on the way up. Rest as long as you need.',
			'Three rounds, then five minutes of stretching.'
		]
	},
	{
		id: 'gym-floor',
		name: 'Gym Floor Thirty',
		kind: 'weights',
		minutes: 30,
		energy: ['mid', 'high'],
		logAs: 'Weights',
		kit: 'A gym',
		pitch: 'Four machines, light weights, good form. In and out.',
		steps: [
			'Five minutes on a bike or treadmill to warm up.',
			'Leg press, lat pulldown, seated row and chest press: two or three sets of ten, light.',
			'Ask the staff to set the machines up the first time. That is what they are there for.',
			'Five minutes of stretching to finish.'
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
		pitch: 'Climb up, climb down. Very satisfying.',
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
		kit: 'Shoes',
		pitch: 'Five minutes out, five minutes back. That is a whole day counted.',
		steps: ['Walk five minutes in any direction.', 'Turn around and walk home.', 'Log it. Streak alive.']
	},
	{
		id: 'morning-stretch',
		name: 'Morning Stretch',
		kind: 'gentle',
		minutes: 10,
		energy: ['low', 'mid'],
		logAs: 'Yoga',
		kit: 'A bit of floor',
		pitch: 'Ten slow minutes to wake everything up.',
		steps: [
			'Slow neck turns and shoulder rolls, one minute.',
			'Cat-cow on hands and knees, one minute.',
			'Seated reach towards your toes, one minute. Soft knees are fine.',
			'Calf stretch against a wall, a minute each side.',
			'Reach up tall, then gently side to side.',
			'Finish lying on your back for a minute, breathing slowly.'
		]
	},
	{
		id: 'lounge-yoga',
		name: 'Lounge Room Yoga',
		kind: 'gentle',
		minutes: 15,
		energy: ['low', 'mid'],
		logAs: 'Yoga',
		kit: 'A mat or a rug',
		pitch: 'Fifteen calm minutes. Lights low, something nice playing.',
		steps: [
			"Child's pose, one minute.",
			'Cat-cow, one minute.',
			'Downward dog, or stay on hands and knees, thirty seconds.',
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
		kit: 'A sturdy chair',
		pitch: 'All from a chair. Perfect for a flat day.',
		steps: [
			'Seated marching, one minute.',
			'Arm raises out to the side and overhead, one minute.',
			'Ten sit-to-stands, slow.',
			'Ankle circles and toe taps, one minute.',
			'Repeat the lot twice, then a gentle seated stretch.'
		]
	},
	{
		id: 'garden-ten',
		name: 'Garden Ten',
		kind: 'gentle',
		minutes: 15,
		energy: ['low', 'mid'],
		logAs: 'Other',
		kit: 'A garden that needs you',
		pitch: 'Weed, rake, water, carry. Gardening is moving, and the tomatoes get a visit.',
		steps: ['Fifteen minutes of gardening on the move: raking, weeding, carrying the watering can.', 'Bend your knees when you lift.', 'Early morning or evening, out of the sun.']
	},
	{
		id: 'kitchen-disco',
		name: 'Kitchen Disco',
		kind: 'gentle',
		minutes: 15,
		energy: ['low', 'mid', 'high'],
		logAs: 'Other',
		kit: 'Your best playlist',
		pitch: 'Four songs, kitchen floor, no one watching. My personal favourite.',
		steps: ['Put on four songs you love.', 'Dance for all four. Big arms, small steps, whatever feels good.', 'Log fifteen minutes of disco.']
	},
	{
		id: 'sunset-stroll',
		name: 'Sunset Stroll',
		kind: 'gentle',
		minutes: 15,
		energy: ['low', 'mid'],
		logAs: 'Walk',
		kit: 'Shoes and a sunset',
		pitch: 'The cool of the evening, a slow loop, a pretty sky.',
		steps: ['Head out as the day cools down.', 'Walk slowly for fifteen minutes.', 'Look up. Take a photo of the sky for the Feed.']
	},
	{
		id: 'stretch-breathe',
		name: 'Stretch and Breathe',
		kind: 'gentle',
		minutes: 10,
		energy: ['low'],
		logAs: 'Yoga',
		kit: 'A bit of floor',
		pitch: 'Ten minutes before bed. Slow everything down.',
		steps: [
			'Lie on your back and hug your knees in, one minute.',
			'Let both knees fall gently to one side, then the other, a minute each.',
			'Figure-four stretch for the hips, a minute each side.',
			'Breathe in for four counts and out for six, for two minutes.'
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
		pitch: 'Ten minutes away from the screen. Come back fresh.',
		steps: [
			'March on the spot, two minutes.',
			'Ten wall push-ups.',
			'Ten calf raises.',
			'Ten sit-to-stands from your chair.',
			'Do it all twice, then stretch your arms overhead.'
		]
	},
	{
		id: 'two-songs',
		name: 'Two Songs, Three Moves',
		kind: 'gentle',
		minutes: 10,
		energy: ['low', 'mid', 'high'],
		logAs: 'Other',
		kit: 'Two good songs',
		pitch: 'Song one: march and swing your arms. Song two: sit-to-stands and wall push-ups. Then a stroll.',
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
