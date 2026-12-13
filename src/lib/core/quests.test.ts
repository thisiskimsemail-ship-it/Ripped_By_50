import { describe, expect, it } from 'vitest';
import { mondayOf, questDone, questForWeek, QUESTS, questStart, RECAP_READY, recapReady } from '../../../supabase/functions/_shared/quests';
import { QUEST_IDS_WITH_RULES, questProgress, type QuestData } from './quests';

const KIM = 'kim';
const KATE = 'kate';
const MON = '2026-12-14';
const day = (n: number) => `2026-12-${String(14 + n).padStart(2, '0')}`; // 0 is Monday

/** A session. `at` is Melbourne clock time on the session's own day unless given in full. */
function act(user: string, n: number, opts: Partial<{ type: string; minutes: number; photo: boolean; at: string }> = {}) {
	// Melbourne is UTC+11 in December: 07:30 local is 20:30 UTC the day before.
	const [h, m] = (opts.at ?? '18:00').split(':').map(Number);
	const utc = new Date(Date.UTC(2026, 11, 14 + n, h - 11, m));
	return { user_id: user, date: day(n), type: opts.type ?? 'yoga', minutes: opts.minutes ?? 20, photo: opts.photo ?? false, created_at: utc.toISOString() };
}
const data = (over: Partial<QuestData> = {}): QuestData => ({
	members: [KIM, KATE],
	weekStart: MON,
	timeZone: 'Australia/Melbourne',
	activities: [],
	earlierTypes: {},
	checkIns: [],
	reactionsGiven: {},
	hitAllTargets: {},
	...over
});
const part = (p: ReturnType<typeof questProgress>, who: string) => p!.parts.find((x) => x.who === who)!;

describe('the quest list', () => {
	it('has a rule for every quest and a quest for every rule', () => {
		expect(QUESTS.map((q) => q.id).sort()).toEqual([...QUEST_IDS_WITH_RULES].sort());
	});
	it('keeps every word short and clear of bodies, food guilt and comparing', () => {
		const banned = /\b(weight|fat\b|thin\b|skinny|slim|body|bodies|belly|abs\b|calorie|diet|eat\b|ate\b|lazy|guilt|shame|excuse|beat\b|loser|lose\b|most minutes|fit check)/i;
		for (const q of QUESTS) {
			for (const text of [q.name, q.task, q.taskSolo, q.intro, q.done]) {
				expect(text.length).toBeLessThanOrEqual(90);
				expect(text).not.toMatch(banned);
			}
		}
	});
	it('starts nothing at zero progress, and finds no quest done in an empty week', () => {
		for (const q of QUESTS) {
			const p = questProgress(q.id, data())!;
			expect(p.done).toBe(false);
			expect(p.parts.every((x) => x.have === 0 && x.need > 0)).toBe(true);
		}
	});
});

describe('which quest is on', () => {
	const season = { start_date: '2026-12-14', end_date: '2027-03-07' };

	it('finds the Monday of any day', () => {
		expect(mondayOf('2026-12-14')).toBe('2026-12-14');
		expect(mondayOf('2026-12-20')).toBe('2026-12-14'); // Sunday
		expect(mondayOf('2027-01-01')).toBe('2026-12-28'); // across the new year
	});
	it('week one gets the first quest, and it changes each Monday', () => {
		expect(questForWeek(season, '2026-12-14')).toMatchObject({ week: 1, weekStart: '2026-12-14', quest: { id: 'photo-finish' } });
		expect(questForWeek(season, '2026-12-20')?.quest.id).toBe('photo-finish');
		expect(questForWeek(season, '2026-12-21')).toMatchObject({ week: 2, quest: { id: 'double-feature' } });
	});
	it('has no quest before the season starts or after it ends', () => {
		expect(questForWeek(season, '2026-12-13')).toBeNull();
		expect(questForWeek(season, '2027-03-08')).toBeNull();
		expect(questForWeek(null, '2026-12-14')).toBeNull();
	});
	it('a season starting mid-week counts that week as week one', () => {
		expect(questForWeek({ start_date: '2026-12-16', end_date: '2027-02-01' }, '2026-12-21')?.week).toBe(2);
	});
	it('goes round again after the last quest', () => {
		const long = { start_date: '2026-12-14', end_date: '2027-12-01' };
		expect(questForWeek(long, '2027-03-08')?.quest.id).toBe('photo-finish'); // week 13
	});
	it('words the notifications from Coach Chet', () => {
		const q = QUESTS[0];
		expect(questStart(q, { solo: false, weekStart: MON })).toMatchObject({ title: 'Coach Chet', body: "This week's side quest: Photo Finish. Each of you adds a photo to a session." });
		expect(questStart(q, { solo: true, weekStart: MON }).body).toContain('Add a photo to a session.');
		expect(questDone(q, { weekStart: MON })).toMatchObject({ title: 'Coach Chet', body: q.done, url: '/quests' });
	});
});

describe('quest progress', () => {
	it('Photo Finish: a photo each', () => {
		const p = questProgress('photo-finish', data({ activities: [act(KIM, 0, { photo: true }), act(KATE, 1)] }))!;
		expect(part(p, KIM)).toMatchObject({ have: 1, need: 1 });
		expect(part(p, KATE).have).toBe(0);
		expect(p.done).toBe(false);
		expect(questProgress('photo-finish', data({ activities: [act(KIM, 0, { photo: true }), act(KATE, 1, { photo: true })] }))!.done).toBe(true);
	});
	it('Double Feature: two sessions of 30 minutes or more each; 29 does not count', () => {
		const p = questProgress('double-feature', data({ activities: [act(KIM, 0, { minutes: 30 }), act(KIM, 1, { minutes: 45 }), act(KIM, 2, { minutes: 60 }), act(KATE, 0, { minutes: 29 })] }))!;
		expect(part(p, KIM)).toMatchObject({ have: 2, need: 2 }); // capped
		expect(part(p, KATE).have).toBe(0);
	});
	it('Full House: days when everyone was active', () => {
		const both = [0, 1, 2].flatMap((n) => [act(KIM, n), act(KATE, n)]);
		const p = questProgress('full-house', data({ activities: [...both, act(KIM, 3), act(KATE, 3, { minutes: 5 })] }))!;
		expect(p.parts).toEqual([{ who: 'team', have: 3, need: 4 }]); // Kate's 5 minutes isn't an active day
		expect(questProgress('full-house', data({ activities: [...both, act(KIM, 3), act(KATE, 3)] }))!.done).toBe(true);
	});
	it('Cheer Squad: three reactions each', () => {
		const p = questProgress('cheer-squad', data({ reactionsGiven: { [KIM]: 5, [KATE]: 2 } }))!;
		expect(part(p, KIM).have).toBe(3);
		expect(part(p, KATE).have).toBe(2);
		expect(p.done).toBe(false);
	});
	it('Weekend Shift: Saturday and Sunday, not Friday', () => {
		const p = questProgress('weekend-shift', data({ activities: [act(KIM, 5), act(KIM, 6), act(KATE, 4), act(KATE, 6)] }))!;
		expect(part(p, KIM).have).toBe(2);
		expect(part(p, KATE).have).toBe(1);
	});
	it('The Long Walk: walking minutes added together', () => {
		const p = questProgress('long-walk', data({ activities: [act(KIM, 0, { type: 'walk', minutes: 50 }), act(KATE, 1, { type: 'walk', minutes: 40 }), act(KATE, 2, { type: 'run', minutes: 60 })] }))!;
		expect(p.parts).toEqual([{ who: 'team', have: 90, need: 120 }]);
	});
	it('Something New: a kind of session not logged earlier this season', () => {
		const p = questProgress('something-new', data({ earlierTypes: { [KIM]: ['yoga', 'weights'], [KATE]: ['walk'] }, activities: [act(KIM, 0, { type: 'yoga' }), act(KATE, 0, { type: 'swim' })] }))!;
		expect(part(p, KIM).have).toBe(0);
		expect(part(p, KATE).have).toBe(1);
	});
	it('Checked In: five different days each', () => {
		const five = [0, 1, 2, 3, 4].map((n) => ({ user_id: KIM, date: day(n), wholeFoods: null }));
		const p = questProgress('checked-in', data({ checkIns: [...five, { user_id: KATE, date: day(0), wholeFoods: 'no' as const }] }))!;
		expect(part(p, KIM).have).toBe(5);
		expect(part(p, KATE).have).toBe(1);
	});
	it('Early Edition: everyone before 9am on the same day', () => {
		const sameDay = data({ activities: [act(KIM, 2, { at: '06:45' }), act(KATE, 2, { at: '08:59' })] });
		expect(questProgress('early-edition', sameDay)!.done).toBe(true);
		const differentDays = data({ activities: [act(KIM, 2, { at: '06:45' }), act(KATE, 3, { at: '07:00' })] });
		expect(questProgress('early-edition', differentDays)!.done).toBe(false);
		const nineSharp = data({ activities: [act(KIM, 2, { at: '06:45' }), act(KATE, 2, { at: '09:00' })] });
		expect(questProgress('early-edition', nineSharp)!.done).toBe(false);
	});
	it('Early Edition: a session filed the next morning for yesterday does not count', () => {
		const late = { ...act(KATE, 2), created_at: act(KATE, 3, { at: '07:00' }).created_at };
		expect(questProgress('early-edition', data({ activities: [act(KIM, 2, { at: '06:45' }), late] }))!.done).toBe(false);
	});
	it('Martha Week: only "yes" days count, and nobody is singled out', () => {
		const yes = (u: string, n: number) => ({ user_id: u, date: day(n), wholeFoods: 'yes' as const });
		const p = questProgress('martha-week', data({ checkIns: [yes(KIM, 0), yes(KIM, 1), yes(KATE, 0), { user_id: KATE, date: day(1), wholeFoods: 'partly' as const }] }))!;
		expect(p.parts).toEqual([{ who: 'team', have: 3, need: 6 }]);
	});
	it('Synchronised: within the same hour, not 61 minutes apart', () => {
		expect(questProgress('synchronised', data({ activities: [act(KIM, 1, { at: '18:00' }), act(KATE, 1, { at: '19:00' })] }))!.done).toBe(true);
		expect(questProgress('synchronised', data({ activities: [act(KIM, 1, { at: '18:00' }), act(KATE, 1, { at: '19:01' })] }))!.done).toBe(false);
	});
	it('Perfect Week: everyone hits their own targets', () => {
		expect(questProgress('perfect-week', data({ hitAllTargets: { [KIM]: true } }))!.done).toBe(false);
		expect(questProgress('perfect-week', data({ hitAllTargets: { [KIM]: true, [KATE]: true } }))!.done).toBe(true);
	});

	it('on your own, shared quests shrink to fit one person', () => {
		const solo = (over: Partial<QuestData>) => data({ members: [KIM], ...over });
		expect(questProgress('long-walk', solo({}))!.parts[0].need).toBe(60);
		expect(questProgress('martha-week', solo({}))!.parts[0].need).toBe(3);
		expect(questProgress('cheer-squad', solo({}))!.parts[0].need).toBe(5); // becomes check-ins
		expect(questProgress('synchronised', solo({ activities: [act(KIM, 1, { at: '07:00' }), act(KIM, 1, { at: '18:00' })] }))!.done).toBe(true);
		expect(questProgress('full-house', solo({ activities: [0, 1, 2, 3].map((n) => act(KIM, n)) }))!.done).toBe(true);
	});
	it('returns nothing for a quest it does not know', () => {
		expect(questProgress('made-up', data())).toBeNull();
	});
});

describe('the recap notification', () => {
	it('comes from Coach Chet, names the week and opens the recap', () => {
		expect(recapReady({ week: 1, weekStart: MON }, 0)).toMatchObject({ title: 'Coach Chet', body: 'Week 1 is nearly in the books. Your recap is ready.', url: '/recap' });
	});
	it('never gives the result away or mentions who is ahead', () => {
		for (const line of RECAP_READY) expect(line(3)).not.toMatch(/\b(won|win|lost|lose|ahead|behind|beat)/i);
	});
});
