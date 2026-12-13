import { describe, expect, it } from 'vitest';
import {
	isGentle,
	NUDGE_TOUGH_WEEK,
	goneQuiet,
	QUIET_FRIEND,
	QUIET_SELF,
	QUIET_SELF_GENTLE,
	quietFriend,
	quietSelf,
	shiftDay,
	FRIEND_MILESTONE,
	FRIEND_MILESTONE_GENTLE,
	friendMilestone,
	dueNudge,
	localDay,
	needsNudge,
	nudge,
	NUDGE_FIRST,
	NUDGE_GENTLE,
	NUDGE_SECOND_MILD,
	NUDGE_SECOND_SPICY,
	chatKey,
	chatMessage,
	COMMENT_TITLES,
	commented,
	FRIEND_LOGGED,
	FRIEND_LOGGED_GENTLE,
	friendLogged,
	inQuietHours,
	REACTED,
	reacted,
	sessionPhrase,
	shouldNotify,
	wantsNews
} from '../../supabase/functions/_shared/rules.ts';

const MEL = 'Australia/Melbourne'; // UTC+11 in December
const at = (utc: string) => new Date(utc);

describe('quiet hours', () => {
	it('covers an overnight window in the person\'s own time zone', () => {
		expect(inQuietHours(at('2026-12-13T10:00:00Z'), MEL, '21:00', '07:00')).toBe(true); // 9:00pm
		expect(inQuietHours(at('2026-12-13T09:59:00Z'), MEL, '21:00', '07:00')).toBe(false); // 8:59pm
		expect(inQuietHours(at('2026-12-13T15:30:00Z'), MEL, '21:00', '07:00')).toBe(true); // 2:30am
		expect(inQuietHours(at('2026-12-13T19:59:00Z'), MEL, '21:00', '07:00')).toBe(true); // 6:59am
		expect(inQuietHours(at('2026-12-13T20:00:00Z'), MEL, '21:00', '07:00')).toBe(false); // 7:00am
	});
	it('handles a same-day window and seconds in the times', () => {
		expect(inQuietHours(at('2026-12-13T02:30:00Z'), MEL, '13:00:00', '14:00:00')).toBe(true); // 1:30pm
		expect(inQuietHours(at('2026-12-13T03:00:00Z'), MEL, '13:00:00', '14:00:00')).toBe(false); // 2:00pm
	});
	it('uses each person\'s own clock', () => {
		const now = at('2026-12-13T10:30:00Z'); // 9:30pm Melbourne, 6:30pm Perth
		expect(inQuietHours(now, MEL, '21:00', '07:00')).toBe(true);
		expect(inQuietHours(now, 'Australia/Perth', '21:00', '07:00')).toBe(false);
	});
	it('treats the same start and end as no quiet hours', () => {
		expect(inQuietHours(at('2026-12-13T15:00:00Z'), MEL, '00:00', '00:00')).toBe(false);
	});
	it('handles midnight exactly', () => {
		expect(inQuietHours(at('2026-12-13T13:00:00Z'), MEL, '21:00', '07:00')).toBe(true); // 12:00am
	});
});

describe('what each person wants to hear about', () => {
	const kinds = ['activity', 'reaction', 'comment', 'chat', 'milestone', 'quest'] as const;
	it('everything, by default and for anything unexpected', () => {
		for (const k of kinds) expect(wantsNews('all', k)).toBe(true);
		for (const k of kinds) expect(wantsNews(null, k)).toBe(true);
	});
	it('"important" drops friend-logged and reactions, keeps words and big moments', () => {
		expect(kinds.filter((k) => wantsNews('important', k))).toEqual(['comment', 'chat', 'milestone', 'quest']);
	});
	it('"reminders" drops all news about the group', () => {
		for (const k of kinds) expect(wantsNews('reminders', k)).toBe(false);
	});
});

describe('shouldNotify', () => {
	const base = { muted: false, time_zone: MEL, quiet_start: '21:00', quiet_end: '07:00' };
	it('sends in the daytime', () => expect(shouldNotify(base, at('2026-12-13T02:00:00Z'))).toBe(true));
	it('never sends to someone muted', () => expect(shouldNotify({ ...base, muted: true }, at('2026-12-13T02:00:00Z'))).toBe(false));
	it('never sends in quiet hours', () => expect(shouldNotify(base, at('2026-12-13T12:00:00Z'))).toBe(false));
});

describe('wording', () => {
	it('has at least 8 lines of each type', () => {
		for (const list of [FRIEND_LOGGED, FRIEND_LOGGED_GENTLE, REACTED, COMMENT_TITLES]) expect(list.length).toBeGreaterThanOrEqual(8);
	});
	it('describes sessions naturally', () => {
		expect(sessionPhrase(30, 'yoga')).toBe('30 minutes of yoga');
		expect(sessionPhrase(20, 'walk')).toBe('20 minutes of walking');
		expect(sessionPhrase(15, 'other')).toBe('15 minutes');
	});
	it('writes the classic friend-logged line', () => {
		const p = friendLogged({ name: 'Kate', minutes: 30, type: 'yoga', gentle: false, activityId: 'a1' }, 0);
		expect(p).toMatchObject({ title: 'Coach Chet', icon: '/coach/chet-192.png', body: 'Kate just did 30 minutes of yoga. Your turn.', url: '/feed' });
	});
	it('drops the nudge when roasting is off', () => {
		for (let n = 0; n < FRIEND_LOGGED_GENTLE.length; n++) {
			const { body } = friendLogged({ name: 'Kate', minutes: 30, type: 'yoga', gentle: true, activityId: 'a1' }, n);
			expect(body).not.toMatch(/your (move|turn)|couch|shoes|pressure|floor is yours/i);
		}
	});
	it('fills every placeholder and keeps to length, even with a long name', () => {
		const name = 'Kimberly-Alexandra the Third';
		const all = [
			...FRIEND_LOGGED.map((_, n) => friendLogged({ name, minutes: 240, type: 'weights', gentle: false, activityId: 'a' }, n)),
			...FRIEND_LOGGED_GENTLE.map((_, n) => friendLogged({ name, minutes: 240, type: 'weights', gentle: true, activityId: 'a' }, n)),
			...REACTED.map((_, n) => reacted({ name, kind: 'strong', targetKind: 'fit', targetId: 't' }, n)),
			...COMMENT_TITLES.map((_, n) => commented({ name, body: 'x'.repeat(400), commentId: 'c' }, n))
		];
		for (const p of all) {
			expect(p.title + p.body).not.toMatch(/[{}]/);
			expect(p.title.length).toBeLessThanOrEqual(30);
			expect(p.body.length).toBeLessThanOrEqual(120);
		}
	});
	it('names the reaction and the post', () => {
		expect(reacted({ name: 'Kim', kind: 'fire', targetKind: 'activity', targetId: 'x' }, 0).body).toBe('Kim sent a Fire on your session.');
		expect(reacted({ name: 'Kim', kind: 'laugh', targetKind: 'fit', targetId: 'x' }, 0).body).toBe('Kim sent a Ha on your fit check.');
	});
	it('quotes the comment and trims it', () => {
		const p = commented({ name: 'Kate', body: '  Love   it  ', commentId: 'c' }, 0);
		expect(p).toMatchObject({ title: 'Kate replied', body: 'Love it' });
	});
});

describe('chat notifications', () => {
	it('uses the name as the title and the words as the body', () => {
		expect(chatMessage({ name: 'Kate', body: '  Walk   tomorrow? ', hasPhoto: false, groupId: 'g' })).toEqual({
			title: 'Kate',
			body: 'Walk tomorrow?',
			url: '/chat',
			tag: 'chat:g'
		});
	});
	it('says so when it is only a photo', () => {
		expect(chatMessage({ name: 'Kate', body: null, hasPhoto: true, groupId: 'g' }).body).toBe('Sent a photo.');
	});
	it('trims long messages and long names', () => {
		const p = chatMessage({ name: 'K'.repeat(60), body: 'x'.repeat(400), hasPhoto: false, groupId: 'g' });
		expect(p.title.length).toBeLessThanOrEqual(30);
		expect(p.body.length).toBeLessThanOrEqual(110);
	});
	it('buzzes once per unread stretch', () => {
		const first = chatKey('g', 'kim', '2026-12-14T08:00:00Z');
		// More messages before Kim opens the chat: same key, so no second buzz.
		expect(chatKey('g', 'kim', '2026-12-14T08:00:00.000+00:00')).toBe(first);
		// Kim opens the chat: the key changes, so the next message buzzes.
		expect(chatKey('g', 'kim', '2026-12-14T09:00:00Z')).not.toBe(first);
		// Each person has their own key, and so does someone who has never opened it.
		expect(chatKey('g', 'kate', '2026-12-14T08:00:00Z')).not.toBe(first);
		expect(chatKey('g', 'kim', null)).toBe('chat:g:kim:never');
	});
});

describe('evening reminders', () => {
	const lists = { NUDGE_FIRST, NUDGE_SECOND_MILD, NUDGE_SECOND_SPICY, NUDGE_GENTLE };

	it('has at least 8 lines of each kind, all short', () => {
		for (const list of Object.values(lists)) {
			expect(list.length).toBeGreaterThanOrEqual(8);
			for (const line of list) expect(line.length).toBeLessThanOrEqual(110);
		}
	});
	it('never mentions bodies, food or guilt', () => {
		const banned = /\b(weight|fat|thin|skinny|slim|body|bodies|belly|abs|calorie|diet|eat|ate|food|lazy|guilt|shame|disappoint|letting .* down|excuse)/i;
		for (const list of Object.values(lists)) for (const line of list) expect(line).not.toMatch(banned);
	});
	it('comes from Coach Chet and opens the log screen', () => {
		expect(nudge({ which: 1, roast: 'mild', date: '2026-12-14' }, 0)).toEqual({
			title: 'Coach Chet',
			icon: '/coach/chet-192.png',
			body: NUDGE_FIRST[0],
			url: '/log',
			tag: 'nudge:2026-12-14'
		});
	});
	it('matches the second reminder to the roast level', () => {
		expect(NUDGE_SECOND_MILD).toContain(nudge({ which: 2, roast: 'mild', date: 'd' }, 3).body);
		expect(NUDGE_SECOND_SPICY).toContain(nudge({ which: 2, roast: 'spicy', date: 'd' }, 3).body);
		// The first one is gentle even at Spicy.
		expect(NUDGE_FIRST).toContain(nudge({ which: 1, roast: 'spicy', date: 'd' }, 3).body);
	});
	it('only encourages when roasting is off', () => {
		for (const which of [1, 2] as const) expect(NUDGE_GENTLE).toContain(nudge({ which, roast: 'off', date: 'd' }, 5).body);
	});

	it('is due at the set time in the person\'s own time zone', () => {
		// 6:00pm in Melbourne is 07:00 UTC in December.
		expect(dueNudge(at('2026-12-14T06:59:00Z'), MEL, '18:00', '20:00')).toBeNull();
		expect(dueNudge(at('2026-12-14T07:00:00Z'), MEL, '18:00', '20:00')).toBe(1);
		expect(dueNudge(at('2026-12-14T07:29:00Z'), MEL, '18:00', '20:00')).toBe(1);
		expect(dueNudge(at('2026-12-14T07:30:00Z'), MEL, '18:00', '20:00')).toBeNull();
		expect(dueNudge(at('2026-12-14T09:10:00Z'), MEL, '18:00', '20:00')).toBe(2);
		// The same moment is only 3pm in Perth: nothing due there.
		expect(dueNudge(at('2026-12-14T07:00:00Z'), 'Australia/Perth', '18:00', '20:00')).toBeNull();
	});
	it('follows changed times, and the later one wins if they overlap', () => {
		expect(dueNudge(at('2026-12-14T06:00:00Z'), MEL, '17:00', '19:30')).toBe(1);
		expect(dueNudge(at('2026-12-14T07:10:00Z'), MEL, '18:00', '18:00')).toBe(2);
	});
	it('knows what day it is for the person, either side of midnight', () => {
		expect(localDay(at('2026-12-14T12:59:00Z'), MEL)).toBe('2026-12-14'); // 11:59pm
		expect(localDay(at('2026-12-14T13:00:00Z'), MEL)).toBe('2026-12-15'); // midnight
		expect(localDay(at('2026-12-14T13:00:00Z'), 'Australia/Perth')).toBe('2026-12-14');
	});
	it('leaves people alone once they have done ten minutes or are resting', () => {
		expect(needsNudge(0, false)).toBe(true);
		expect(needsNudge(9, false)).toBe(true);
		expect(needsNudge(10, false)).toBe(false);
		expect(needsNudge(0, true)).toBe(false);
	});
});

describe('a friend hit a milestone', () => {
	it('comes from Coach Chet, names the friend and the days, and opens the feed', () => {
		const p = friendMilestone({ name: 'Kate', days: 7, gentle: false }, 0);
		expect(p.title).toBe('Coach Chet');
		expect(p.body).toBe('Kate just hit 7 days straight. Go and make a fuss.');
		expect(p.url).toBe('/feed');
	});
	it('has at least 8 lines, all short and about effort only', () => {
		expect(FRIEND_MILESTONE.length).toBeGreaterThanOrEqual(8);
		const banned = /\b(weight|fat|thin|skinny|slim|body|bodies|belly|abs|calorie|diet|eat|ate|food|lazy|guilt|shame|beat|behind|losing)/i;
		for (const line of [...FRIEND_MILESTONE, ...FRIEND_MILESTONE_GENTLE]) {
			const text = line('KatiePops', 100);
			expect(text.length).toBeLessThanOrEqual(110);
			expect(text).not.toMatch(banned);
		}
	});
	it('is plain and kind for anyone with roasting off', () => {
		expect(friendMilestone({ name: 'Kim', days: 30, gentle: true }, 0).body).toBe('Kim reached 30 days straight. Lovely news.');
	});
});

describe('gone quiet for two days', () => {
	const START = '2026-12-14';
	const quiet = (covered: string[], today: string, endDate?: string) => goneQuiet({ covered: new Set(covered), today, startDate: START, endDate });

	it('moves dates across months and years', () => {
		expect(shiftDay('2027-01-01', -1)).toBe('2026-12-31');
		expect(shiftDay('2027-03-01', -2)).toBe('2027-02-27');
		expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
	});
	it('is true the morning after the second missed day', () => {
		expect(quiet(['2026-12-14', '2026-12-15'], '2026-12-18')).toBe(true);
	});
	it('is not true after only one missed day', () => {
		expect(quiet(['2026-12-14', '2026-12-15'], '2026-12-17')).toBe(false);
	});
	it('only fires once: a third missed day stays silent', () => {
		expect(quiet(['2026-12-14', '2026-12-15'], '2026-12-19')).toBe(false);
		expect(quiet(['2026-12-14', '2026-12-15'], '2026-12-20')).toBe(false);
	});
	it('a rest day or a ten-minute day in between resets it', () => {
		// 16th missed, 17th covered (rest or session), 18th missed.
		expect(quiet(['2026-12-15', '2026-12-17'], '2026-12-19')).toBe(false);
	});
	it('stays silent if they have already moved today', () => {
		expect(quiet(['2026-12-14', '2026-12-15', '2026-12-18'], '2026-12-18')).toBe(false);
	});
	it('does not count days before the season starts', () => {
		// Season starts Mon 14th. Nothing logged yet.
		expect(quiet([], '2026-12-14')).toBe(false);
		expect(quiet([], '2026-12-15')).toBe(false);
		// Missed the 14th and 15th: the 16th is the morning after two.
		expect(quiet([], '2026-12-16')).toBe(true);
		expect(quiet([], '2026-12-17')).toBe(false);
	});
	it('stops once the season is over', () => {
		expect(quiet(['2026-12-14', '2026-12-15'], '2026-12-18', '2026-12-17')).toBe(false);
	});

	it('has at least 8 lines of each kind, short and free of blame', () => {
		const banned = /\b(weight|fat|thin\b|skinny|slim|body|bodies|belly|abs|calorie|diet|eat\b|ate\b|food|lazy|guilt|shame|disappoint|letting|excuse|slack|fail|behind|worried)/i;
		const all = [...QUIET_SELF, ...QUIET_SELF_GENTLE, ...QUIET_FRIEND.map((f) => f('KatiePops'))];
		for (const list of [QUIET_SELF, QUIET_SELF_GENTLE, QUIET_FRIEND]) expect(list.length).toBeGreaterThanOrEqual(8);
		for (const line of all) {
			expect(line.length).toBeLessThanOrEqual(110);
			expect(line).not.toMatch(banned);
		}
	});
	it('comes from Coach Chet; gentle wording when roasting is off', () => {
		expect(quietSelf({ gentle: false, date: 'd' }, 0)).toMatchObject({ title: 'Coach Chet', body: QUIET_SELF[0], url: '/log' });
		expect(QUIET_SELF_GENTLE).toContain(quietSelf({ gentle: true, date: 'd' }, 4).body);
		expect(quietFriend({ name: 'Kim', date: 'd' }, 0)).toMatchObject({ title: 'Coach Chet', body: "Kim has been quiet for two days. A call or a walk invite might do it.", url: '/chat' });
	});
});

describe('tough week', () => {
	const noon = at('2026-12-16T01:00:00Z'); // midday Wed 16 Dec in Melbourne
	it('is gentle while the switch is on, including its last day', () => {
		expect(isGentle({ roast_level: 'spicy', tough_week_until: '2026-12-20', time_zone: MEL }, noon)).toBe(true);
		expect(isGentle({ roast_level: 'spicy', tough_week_until: '2026-12-16', time_zone: MEL }, noon)).toBe(true);
	});
	it('switches itself off the day after', () => {
		expect(isGentle({ roast_level: 'spicy', tough_week_until: '2026-12-15', time_zone: MEL }, noon)).toBe(false);
		expect(isGentle({ roast_level: 'mild', tough_week_until: null, time_zone: MEL }, noon)).toBe(false);
	});
	it('goes by the person\'s own date either side of midnight', () => {
		// 11:30pm on the 16th in Melbourne is still the 16th there.
		expect(isGentle({ roast_level: 'mild', tough_week_until: '2026-12-16', time_zone: MEL }, at('2026-12-16T12:30:00Z'))).toBe(true);
		// Half an hour later it is the 17th.
		expect(isGentle({ roast_level: 'mild', tough_week_until: '2026-12-16', time_zone: MEL }, at('2026-12-16T13:30:00Z'))).toBe(false);
	});
	it('roast level Off is always gentle', () => {
		expect(isGentle({ roast_level: 'off' }, noon)).toBe(true);
	});
	it('reminders in a tough week are the soft ones, even at Spicy and even the second one', () => {
		expect(NUDGE_TOUGH_WEEK.length).toBeGreaterThanOrEqual(8);
		expect(NUDGE_TOUGH_WEEK).toContain(nudge({ which: 2, roast: 'spicy', date: 'd', toughWeek: true }, 3).body);
		for (const line of NUDGE_TOUGH_WEEK) expect(line).not.toMatch(/\b(couch|bold|still|late|last call|zero|records)\b/i);
	});
});
