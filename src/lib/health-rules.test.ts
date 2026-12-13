import { describe, expect, it } from 'vitest';
import { decide, healthId, inImportWindow, mapWorkoutType, matchesManual, parseMinutes, workoutDate } from '../../supabase/functions/_shared/health.ts';

const MEL = 'Australia/Melbourne'; // UTC+11 in December
const NOW = new Date('2026-12-14T10:00:00Z'); // 9pm Mon 14 Dec in Melbourne

describe('workout types', () => {
	it('maps Apple names to ours', () => {
		expect(mapWorkoutType('Outdoor Walk')).toBe('walk');
		expect(mapWorkoutType('Hiking')).toBe('walk');
		expect(mapWorkoutType('Indoor Run')).toBe('run');
		expect(mapWorkoutType('Yoga')).toBe('yoga');
		expect(mapWorkoutType('Traditional Strength Training')).toBe('weights');
		expect(mapWorkoutType('Functional Strength Training')).toBe('weights');
		expect(mapWorkoutType('Pool Swim')).toBe('swim');
		expect(mapWorkoutType('Outdoor Cycle')).toBe('bike');
		expect(mapWorkoutType('Dance')).toBe('other');
		expect(mapWorkoutType(undefined)).toBe('other');
	});
});

describe('how long', () => {
	it('reads every shape Shortcuts might send', () => {
		expect(parseMinutes(30)).toBe(30);
		expect(parseMinutes('30')).toBe(30);
		expect(parseMinutes('30.6')).toBe(31);
		expect(parseMinutes('30:12')).toBe(30);
		expect(parseMinutes('1:05:30')).toBe(66);
		expect(parseMinutes('0:45:00')).toBe(45);
		expect(parseMinutes('1 hr 5 min')).toBe(65);
		expect(parseMinutes('45 minutes')).toBe(45);
		expect(parseMinutes('1800 sec')).toBe(30);
	});
	it('gives up politely on rubbish', () => {
		expect(parseMinutes('')).toBeNull();
		expect(parseMinutes('soon')).toBeNull();
		expect(parseMinutes(0)).toBeNull();
		expect(parseMinutes(-5)).toBeNull();
	});
});

describe('which day', () => {
	it('converts an exact moment to the person\'s own day', () => {
		// 11:30pm Sunday in Perth is 2:30am Monday in Melbourne.
		expect(workoutDate('2026-12-13T23:30:00+08:00', MEL)).toBe('2026-12-14');
		expect(workoutDate('2026-12-13T23:30:00+08:00', 'Australia/Perth')).toBe('2026-12-13');
	});
	it('handles just before and just after midnight', () => {
		expect(workoutDate('2026-12-13T12:59:00Z', MEL)).toBe('2026-12-13'); // 11:59pm
		expect(workoutDate('2026-12-13T13:00:00Z', MEL)).toBe('2026-12-14'); // 12:00am
	});
	it('takes the phone\'s own clock as written when there is no offset', () => {
		expect(workoutDate('14 Dec 2026 at 6:10 am', MEL)).toBe('2026-12-14');
		expect(workoutDate('14 December 2026, 11:55 pm', MEL)).toBe('2026-12-14');
		expect(workoutDate('Dec 14, 2026 at 6:10 AM', MEL)).toBe('2026-12-14');
		expect(workoutDate('14/12/2026, 6:10 am', MEL)).toBe('2026-12-14');
		expect(workoutDate('2026-12-14 23:55', MEL)).toBe('2026-12-14');
	});
	it('rejects dates that make no sense', () => {
		expect(workoutDate('', MEL)).toBeNull();
		expect(workoutDate('yesterday', MEL)).toBeNull();
		expect(workoutDate('31/02/2026', MEL)).toBeNull();
	});
});

describe('the three-day window', () => {
	it('allows today and the two days before, in the person\'s time zone', () => {
		expect(inImportWindow('2026-12-14', NOW, MEL)).toBe(true);
		expect(inImportWindow('2026-12-12', NOW, MEL)).toBe(true);
		expect(inImportWindow('2026-12-11', NOW, MEL)).toBe(false);
		expect(inImportWindow('2026-12-15', NOW, MEL)).toBe(false);
	});
	it('rolls over at the person\'s own midnight', () => {
		const justAfterMidnight = new Date('2026-12-14T13:01:00Z'); // 12:01am Tue 15 Dec in Melbourne
		expect(inImportWindow('2026-12-12', justAfterMidnight, MEL)).toBe(false);
		expect(inImportWindow('2026-12-15', justAfterMidnight, MEL)).toBe(true);
	});
});

describe('no double counting', () => {
	const manual = { date: '2026-12-14', type: 'yoga', minutes: 30, source: 'manual' };
	it('spots a workout already logged by hand', () => {
		expect(matchesManual({ date: '2026-12-14', type: 'yoga', minutes: 32 }, manual)).toBe(true);
		expect(matchesManual({ date: '2026-12-14', type: 'yoga', minutes: 35 }, manual)).toBe(true);
	});
	it('does not match a different day, type or a very different length', () => {
		expect(matchesManual({ date: '2026-12-13', type: 'yoga', minutes: 30 }, manual)).toBe(false);
		expect(matchesManual({ date: '2026-12-14', type: 'run', minutes: 30 }, manual)).toBe(false);
		expect(matchesManual({ date: '2026-12-14', type: 'yoga', minutes: 60 }, manual)).toBe(false);
	});
	it('lets "other" match any type', () => {
		expect(matchesManual({ date: '2026-12-14', type: 'other', minutes: 30 }, manual)).toBe(true);
	});
	it('never matches an earlier import', () => {
		expect(matchesManual({ date: '2026-12-14', type: 'yoga', minutes: 30 }, { ...manual, source: 'health' })).toBe(false);
	});
	it('uses Apple\'s id when there is one, else start time and type', () => {
		expect(healthId({ id: 'ABC-123', start: 'x', type: 'Yoga' })).toBe('ABC-123');
		expect(healthId({ start: '2026-12-14T06:10:00+11:00', type: 'Yoga' })).toBe('2026-12-14T06:10:00+11:00|yoga');
	});
});

describe('deciding a batch', () => {
	const walk = { type: 'Outdoor Walk', start: '2026-12-14T06:10:00+11:00', minutes: '42:10', distance: '3.4 km' };
	it('saves a new workout with tidy values', () => {
		expect(decide([walk], [], NOW, MEL)).toEqual([
			{ action: 'save', workout: { health_id: '2026-12-14T06:10:00+11:00|outdoor walk', date: '2026-12-14', type: 'walk', minutes: 42, distance_km: 3.4 } }
		]);
	});
	it('skips the same workout sent again', () => {
		const existing = [{ date: '2026-12-14', type: 'walk', minutes: 42, source: 'health', health_id: '2026-12-14T06:10:00+11:00|outdoor walk' }];
		expect(decide([walk], existing, NOW, MEL)[0]).toEqual({ action: 'skip', reason: 'already imported' });
	});
	it('skips the same workout twice in one batch', () => {
		const out = decide([walk, walk], [], NOW, MEL);
		expect(out.map((d) => d.action)).toEqual(['save', 'skip']);
	});
	it('skips one already logged by hand, but only once per hand log', () => {
		const existing = [{ date: '2026-12-14', type: 'walk', minutes: 40, source: 'manual', health_id: null }];
		const evening = { ...walk, start: '2026-12-14T18:00:00+11:00' };
		const out = decide([walk, evening], existing, NOW, MEL);
		expect(out[0]).toEqual({ action: 'skip', reason: 'already logged by hand' });
		expect(out[1].action).toBe('save'); // a second walk that day is a real second walk
	});
	it('skips old workouts and ones it cannot read', () => {
		const out = decide(
			[{ ...walk, start: '2026-12-10T06:00:00+11:00' }, { ...walk, minutes: 'ages' }, { ...walk, start: 'whenever' }],
			[],
			NOW,
			MEL
		);
		expect(out.map((d) => (d.action === 'skip' ? d.reason : 'save'))).toEqual([
			'outside the three-day window',
			"couldn't read how long it was",
			"couldn't read the date"
		]);
	});
	it('caps silly lengths and ignores silly distances', () => {
		const out = decide([{ ...walk, minutes: 5000, distance: '9000' }], [], NOW, MEL);
		expect(out[0]).toMatchObject({ action: 'save', workout: { minutes: 600, distance_km: null } });
	});
});
