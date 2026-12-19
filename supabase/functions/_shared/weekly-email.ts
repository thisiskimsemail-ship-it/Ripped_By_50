// Coach Chet's weekly wrap-up email (Kim, 19 Dec 2026). Sent on Sunday
// evening to each person who has it on: the week's highlights for the group,
// and Chet's suggested goals, a routine and a recipe for the week ahead.
//
// This file only builds the email from numbers it is given. Reading the
// database is in weekly-email-send.ts; sending is in mail.ts.
//
// The rules it keeps (CLAUDE.md, VOICE.md): effort only, never weight, bodies
// or what anyone ate. Nobody is ever called the loser. A tough week (or roast
// level Off) gets a gentle email with no push at all. Up to two of Chet's
// emoji in a line.

import { recipeOfDay } from './kitchen.ts';
import { routineFor } from './routines.ts';

export interface Targets {
	activeDays: number;
	cardio: number;
	weights: number;
	martha: number;
}

export interface PersonWeek {
	id: string;
	name: string;
	/** This week's targets, and next week's. */
	targets: Targets;
	next: Targets;
	activities: { date: string; minutes: number; type: string }[];
	restDays: string[];
	/** Days checked in as a Martha day ("yes"). */
	marthaDays: string[];
	/** Tough week on, or roast level Off: a gentle email. */
	gentle: boolean;
}

export interface WeekNumbers {
	activeDays: number;
	restDays: number;
	cardio: number;
	weights: number;
	martha: number;
	minutes: number;
	longest: { minutes: number; type: string } | null;
	/** 0 to 1: average progress across the targets set (the app's weekly score). */
	percent: number;
}

const LONG = 30;
const ACTIVE = 10;
const CARDIO = ['walk', 'run', 'swim', 'bike', 'row'];
const TYPE_NAMES: Record<string, string> = { walk: 'walk', run: 'run', yoga: 'yoga session', weights: 'weights session', swim: 'swim', bike: 'ride', row: 'row', other: 'session' };

const addDays = (date: string, n: number) => {
	const d = new Date(`${date}T00:00:00Z`);
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
};

/** The same counting as the app's weekly score (src/lib/core/points.ts). */
export function weekNumbers(p: PersonWeek, weekStart: string): WeekNumbers {
	const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
	const inWeek = new Set(days);
	const acts = p.activities.filter((a) => inWeek.has(a.date));
	const byDay = new Map<string, number>();
	for (const a of acts) byDay.set(a.date, (byDay.get(a.date) ?? 0) + a.minutes);
	const activeDays = days.filter((d) => (byDay.get(d) ?? 0) >= ACTIVE).length;
	const restDays = days.filter((d) => p.restDays.includes(d) && (byDay.get(d) ?? 0) < ACTIVE).length;
	const long = acts.filter((a) => a.minutes >= LONG);
	const cardio = long.filter((a) => CARDIO.includes(a.type)).length;
	const weights = long.filter((a) => a.type === 'weights').length;
	const martha = new Set(p.marthaDays.filter((d) => inWeek.has(d))).size;
	const minutes = acts.reduce((n, a) => n + a.minutes, 0);
	const top = [...acts].sort((a, b) => b.minutes - a.minutes)[0];
	const t = p.targets;
	const progress: number[] = [];
	if (t.activeDays > 0) progress.push(Math.min(1, (activeDays + restDays) / t.activeDays));
	if (t.cardio > 0) progress.push(Math.min(1, cardio / t.cardio));
	if (t.weights > 0) progress.push(Math.min(1, weights / t.weights));
	if (t.martha > 0) progress.push(Math.min(1, martha / t.martha));
	const percent = progress.length ? progress.reduce((a, b) => a + b, 0) / progress.length : 0;
	return { activeDays, restDays, cardio, weights, martha, minutes, longest: top ? { minutes: top.minutes, type: top.type } : null, percent };
}

// ---- Chet's words ------------------------------------------------------------

const pick = <T>(list: readonly T[], n: number) => list[((n % list.length) + list.length) % list.length];

export const OPENERS = [
	'Sunday wrap-up time. Pour a cuppa, this is your week. 🪩',
	'Another week in the books, and I have been clapping the whole way. 👏',
	'Here it is: your week, added up and cheered on. 🔥',
	'Week done. Let me tell you what you did, because it was a lot. 🙌'
] as const;

export const GENTLE_OPENERS = [
	'Here is your week, nice and easy. No scores to chase this time.',
	'A gentle wrap-up for a gentle week. Every bit counted.',
	'Your week, quietly added up. Be kind to yourself this week.'
] as const;

export const SIGN_OFFS = [
	'Same time next Sunday. I will be the loudest one clapping. Coach Chet',
	'See you out there this week. Ten minutes always counts. Coach Chet',
	'Reginald says hi. Well, he crowed. Same thing. Coach Chet 🐓'
] as const;

const fmtPct = (n: number) => `${Math.round(n * 100)}%`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** One line per target for next week: what it is and the next step. */
export function goalLines(thisWeek: WeekNumbers, next: Targets, gentle: boolean): { label: string; goal: string; note: string }[] {
	if (gentle) {
		return [{ label: 'The plan', goal: 'Ten minutes a day', note: 'That is the whole plan this week. A walk counts. Rest counts too.' }];
	}
	const rows: { label: string; goal: string; note: string }[] = [];
	const line = (label: string, did: number, target: number, unit: string) => {
		if (target <= 0) return;
		const goal = plural(target, unit);
		if (did >= target) rows.push({ label, goal, note: `You did ${did} this week. Same again and keep it rolling.` });
		else {
			const step = Math.min(target, did + 1);
			rows.push({ label, goal, note: `You did ${did} this week. Next step: ${step}. ${step === target ? 'That gets you there.' : 'Then build from there.'}` });
		}
	};
	line('Active days', thisWeek.activeDays + thisWeek.restDays, next.activeDays, 'day');
	line('Cardio', thisWeek.cardio, next.cardio, 'session');
	line('Weights', thisWeek.weights, next.weights, 'session');
	line('Martha days', thisWeek.martha, next.martha, 'day');
	return rows;
}

/** What next week needs most, for Chet's routine pick. */
function needFor(w: WeekNumbers, next: Targets): 'cardio' | 'weights' | 'any' {
	const gap = (did: number, t: number) => (t > 0 ? 1 - Math.min(1, did / t) : -1);
	const c = gap(w.cardio, next.cardio);
	const g = gap(w.weights, next.weights);
	if (c < 0 && g < 0) return 'any';
	return c >= g ? 'cardio' : 'weights';
}

// ---- The email ---------------------------------------------------------------

export interface WeeklyEmailInput {
	to: string;
	people: PersonWeek[];
	weekStart: string;
	/** Season week number, if a season is on. */
	week: number | null;
	appUrl: string;
	/** A test send from the Me page: says so at the top. */
	test?: boolean;
}

export interface WeeklyEmail {
	subject: string;
	html: string;
	text: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const C = { bg: '#0d0b1a', panel: '#1a1530', line: '#3a2f66', text: '#f5f2ff', muted: '#a79bd0', pink: '#ff2e88', cyan: '#22e1ff', yellow: '#f5ff3d' };
const HEAD = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";
const BODY = "'Helvetica Neue', Arial, sans-serif";

export function buildWeeklyEmail(o: WeeklyEmailInput): WeeklyEmail {
	const me = o.people.find((p) => p.id === o.to);
	if (!me) throw new Error('recipient not in the group');
	const dayNo = Math.floor(Date.parse(`${o.weekStart}T00:00:00Z`) / 86_400_000);
	const nextMonday = addDays(o.weekStart, 7);
	const nums = new Map(o.people.map((p) => [p.id, weekNumbers(p, o.weekStart)]));
	const mine = nums.get(me.id)!;
	const title = o.week ? `Week ${o.week} wrap-up` : 'Your weekly wrap-up';
	const subject = `${o.test ? 'Test: ' : ''}${title} from Coach Chet`;
	const opener = me.gentle ? pick(GENTLE_OPENERS, dayNo) : pick(OPENERS, dayNo);
	const signOff = pick(SIGN_OFFS, dayNo + 1);

	// The group: everyone's score, top first. A tie means everyone at the top wins.
	const ranked = o.people.map((p) => ({ p, n: nums.get(p.id)! })).sort((a, b) => b.n.percent - a.n.percent);
	const top = ranked[0]?.n.percent ?? 0;
	const leaders = ranked.filter((r) => Math.abs(r.n.percent - top) < 1e-9 && top > 0);
	const name = (p: PersonWeek) => (p.id === me.id ? 'You' : p.name);
	let headline = '';
	if (o.people.length > 1 && leaders.length) {
		headline =
			leaders.length > 1
				? 'A tie at the top. Everybody wins this one. 🏆'
				: leaders[0].p.id === me.id
					? 'You took the week. Take a bow. 🏆'
					: `${esc(leaders[0].p.name)} took the week. Big round of applause. 👏`;
	}
	const biggest = ranked
		.filter((r) => r.n.longest)
		.sort((a, b) => b.n.longest!.minutes - a.n.longest!.minutes)[0];
	const groupMinutes = ranked.reduce((n, r) => n + r.n.minutes, 0);
	const highlights: string[] = [];
	if (groupMinutes > 0) highlights.push(`Together you moved ${groupMinutes} minutes this week.`);
	if (biggest?.n.longest) {
		const who = biggest.p.id === me.id ? 'Your' : `${esc(biggest.p.name)}'s`;
		highlights.push(`Session of the week: ${who} ${biggest.n.longest.minutes}-minute ${TYPE_NAMES[biggest.n.longest.type] ?? 'session'}. ⭐`);
	}
	const perfect = ranked.filter((r) => r.n.percent >= 1);
	if (perfect.length) highlights.push(`Every target hit: ${perfect.map((r) => (r.p.id === me.id ? 'you' : esc(r.p.name))).join(' and ')}. 🔥`);

	// Next week.
	const goals = goalLines(mine, me.next, me.gentle);
	const routine = routineFor({ energy: me.gentle ? 2 : 4, need: me.gentle ? 'any' : needFor(mine, me.next), gentle: me.gentle, date: nextMonday });
	const recipe = recipeOfDay(nextMonday);
	const link = (path: string) => `${o.appUrl}${path}`;

	// ---- HTML (tables and inline styles, so email apps show it properly) ----
	const tile = (value: string, label: string) =>
		`<td align="center" style="padding:4px;"><div style="background:#05040c;border:1px solid ${C.pink};border-radius:10px;padding:12px 4px;"><div style="font-family:${HEAD};font-size:24px;color:${C.text};line-height:1;">${value}</div><div style="font-family:${BODY};font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${C.muted};margin-top:6px;">${label}</div></div></td>`;
	const of = (did: number, t: number) => (t > 0 ? `${did}/${t}` : `${did}`);
	const label = (s: string, color = C.cyan) => `<div style="font-family:${BODY};font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${color};margin:0 0 10px;">${s}</div>`;
	const panel = (inner: string) => `<tr><td style="padding:8px 16px;"><div style="background:${C.panel};border:1px solid ${C.line};border-radius:14px;padding:18px;">${inner}</div></td></tr>`;
	const p = (s: string, color = C.text) => `<p style="font-family:${BODY};font-size:15px;line-height:1.5;color:${color};margin:0 0 10px;">${s}</p>`;

	const groupRows = ranked
		.map(
			(r) =>
				`<tr><td style="font-family:${BODY};font-size:15px;color:${C.text};padding:6px 0;font-weight:700;">${esc(name(r.p))}</td><td style="font-family:${BODY};font-size:13px;color:${C.muted};padding:6px 0;">${plural(r.n.activeDays + r.n.restDays, 'active day')} · ${r.n.minutes} min</td><td align="right" style="font-family:${HEAD};font-size:20px;color:${C.yellow};padding:6px 0;">${fmtPct(r.n.percent)}</td></tr>`
		)
		.join('');
	const goalRows = goals
		.map(
			(g) =>
				`<tr><td style="padding:8px 0;border-top:1px solid ${C.line};"><div style="font-family:${BODY};font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${C.muted};">${g.label}</div><div style="font-family:${HEAD};font-size:18px;color:${C.yellow};margin:2px 0;">${g.goal}</div><div style="font-family:${BODY};font-size:14px;color:${C.text};">${g.note}</div></td></tr>`
		)
		.join('');

	const html = `<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};"><tr><td align="center" style="padding:16px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
${o.test ? `<tr><td style="padding:0 16px 8px;">${p('This is a test of the Sunday email, with the week so far.', C.muted)}</td></tr>` : ''}
<tr><td align="center" style="padding:8px 16px 4px;"><div style="font-family:${HEAD};font-size:26px;letter-spacing:2px;color:${C.pink};text-transform:uppercase;">Ripped by 50</div><div style="height:6px;margin:10px 0 0;background:linear-gradient(90deg,${C.pink},${C.yellow},${C.cyan});border-radius:3px;"></div></td></tr>
<tr><td style="padding:16px 16px 8px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:top;padding-right:14px;"><img src="${o.appUrl}/coach/chet-192.png" width="64" height="64" alt="Coach Chet" style="display:block;border-radius:32px;border:2px solid ${C.cyan};"></td>
<td style="vertical-align:top;"><div style="font-family:${HEAD};font-size:20px;color:${C.yellow};text-transform:uppercase;margin:0 0 6px;">${title}</div>${p(opener)}</td>
</tr></table></td></tr>
${panel(`${label('Your week')}<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${tile(of(mine.activeDays + mine.restDays, me.targets.activeDays), 'Active days')}${tile(of(mine.cardio, me.targets.cardio), 'Cardio')}</tr><tr>${tile(of(mine.weights, me.targets.weights), 'Weights')}${tile(of(mine.martha, me.targets.martha), 'Martha days')}</tr></table><p style="font-family:${BODY};font-size:14px;color:${C.muted};margin:12px 0 0;">${mine.minutes} minutes moved · ${fmtPct(mine.percent)} of your targets</p>`)}
${
	o.people.length > 1 || highlights.length
		? panel(`${label('The group')}${headline ? p(`<strong style="color:${C.yellow};">${headline}</strong>`) : ''}${o.people.length > 1 ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${groupRows}</table>` : ''}${highlights.length ? `<div style="margin-top:12px;">${highlights.map((h) => p(h)).join('')}</div>` : ''}`)
		: ''
}
${panel(`${label('Next week', C.pink)}${p(me.gentle ? 'Tough week switch is on, so no targets to chase. Just this:' : "Here's what I'd go for. Your targets, and the next step for each.")}<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${goalRows}</table>`)}
${panel(`${label("Chet's picks")}<a href="${link(`/routines#${routine.id}`)}" style="text-decoration:none;display:block;margin-bottom:14px;"><div style="font-family:${BODY};font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${C.muted};">Try this routine · ${routine.minutes} min</div><div style="font-family:${HEAD};font-size:18px;color:${C.cyan};text-transform:uppercase;">${esc(routine.name)}</div><div style="font-family:${BODY};font-size:14px;color:${C.text};">${esc(routine.pitch)}</div></a><a href="${link(`/kitchen#${recipe.id}`)}" style="text-decoration:none;display:block;"><div style="font-family:${BODY};font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${C.muted};">Monday's recipe · ${esc(recipe.time)}</div><div style="font-family:${HEAD};font-size:18px;color:${C.yellow};text-transform:uppercase;">${esc(recipe.name)}</div><div style="font-family:${BODY};font-size:14px;color:${C.text};">${esc(recipe.blurb)}</div></a>`)}
<tr><td align="center" style="padding:16px;"><a href="${link('/recap')}" style="display:inline-block;background:${C.pink};color:${C.bg};font-family:${HEAD};font-size:16px;text-transform:uppercase;text-decoration:none;padding:16px 32px;border-radius:999px;">See the full recap</a></td></tr>
<tr><td style="padding:4px 16px 8px;">${p(signOff, C.muted)}</td></tr>
<tr><td style="padding:8px 16px 24px;"><p style="font-family:${BODY};font-size:12px;color:${C.muted};margin:0;">You get this because the weekly email is on. Turn it off on the Me page in the app.</p></td></tr>
</table></td></tr></table></body></html>`;

	const text = [
		title.toUpperCase(),
		'',
		opener,
		'',
		'YOUR WEEK',
		`Active days ${of(mine.activeDays + mine.restDays, me.targets.activeDays)} · Cardio ${of(mine.cardio, me.targets.cardio)} · Weights ${of(mine.weights, me.targets.weights)} · Martha days ${of(mine.martha, me.targets.martha)}`,
		`${mine.minutes} minutes moved · ${fmtPct(mine.percent)} of your targets`,
		'',
		...(o.people.length > 1 ? ['THE GROUP', ...(headline ? [headline] : []), ...ranked.map((r) => `${name(r.p)}: ${fmtPct(r.n.percent)}, ${plural(r.n.activeDays + r.n.restDays, 'active day')}, ${r.n.minutes} min`), ...highlights.map((h) => h.replace(/&#39;/g, "'").replace(/&amp;/g, '&')), ''] : []),
		'NEXT WEEK',
		...goals.map((g) => `${g.label}: ${g.goal}. ${g.note}`),
		'',
		"CHET'S PICKS",
		`Routine: ${routine.name} (${routine.minutes} min) ${link(`/routines#${routine.id}`)}`,
		`Recipe: ${recipe.name} ${link(`/kitchen#${recipe.id}`)}`,
		'',
		`See the full recap: ${link('/recap')}`,
		'',
		signOff,
		'',
		'You get this because the weekly email is on. Turn it off on the Me page in the app.'
	].join('\n');

	return { subject, html, text };
}

/** Every line Chet writes in the email, for the voice tests. */
export const EMAIL_LINES: readonly string[] = [...OPENERS, ...GENTLE_OPENERS, ...SIGN_OFFS];
