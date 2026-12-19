// Coach Chet's Sunday letter (Kim, 19 Dec 2026). One email for the whole
// group, the same for everyone: Chet's letter for that week of the season
// (chet-letters.ts), a small practice to try, two photos from the week, the
// week in numbers, a next step for each person, a routine, a recipe and a
// Martha quote. Sent on Sunday evening to each person who has it on.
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
import { letterFor } from './chet-letters.ts';
import { MARTHA_QUOTES } from './coach-ai.ts';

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

// ---- Next week ---------------------------------------------------------------

const pick = <T>(list: readonly T[], n: number) => list[((n % list.length) + list.length) % list.length];
const fmtPct = (n: number) => `${Math.round(n * 100)}%`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** One line per target for next week: what it is and the next step. */
export function goalLines(thisWeek: WeekNumbers, next: Targets, gentle: boolean): { label: string; goal: string; note: string }[] {
	if (gentle) {
		return [{ label: 'The plan', goal: 'Ten minutes a day', note: 'That is the whole plan. A walk counts. Rest counts too.' }];
	}
	const rows: { label: string; goal: string; note: string }[] = [];
	const line = (label: string, did: number, target: number, unit: string) => {
		if (target <= 0) return;
		const goal = plural(target, unit);
		if (did >= target) rows.push({ label, goal, note: `${did} this week. Same again.` });
		else {
			const step = Math.min(target, did + 1);
			rows.push({ label, goal, note: `${did} this week. Next step: ${step}.` });
		}
	};
	line('Active days', thisWeek.activeDays + thisWeek.restDays, next.activeDays, 'day');
	line('Cardio', thisWeek.cardio, next.cardio, 'session');
	line('Weights', thisWeek.weights, next.weights, 'session');
	line('Martha days', thisWeek.martha, next.martha, 'day');
	return rows;
}

/** Chet's one-line note to a person about their week. Never says why it's gentle. */
export function personNote(name: string, w: WeekNumbers, gentle: boolean): string {
	if (gentle) return `${name}, every bit counted this week. Ten minutes a day is the whole plan for the week ahead. 🌿`;
	if (w.percent >= 1) return `${name}, every target hit. That's a full house. Do it again. 🔥`;
	if (w.activeDays + w.restDays >= 5) return `${name}, you showed up again and again this week. That's the whole secret. 👏`;
	if (w.activeDays > 0) return `${name}, ${plural(w.activeDays, 'active day')} on the board. Next week we build on it, one ten minutes at a time. 🌱`;
	return `${name}, a quiet week. That's allowed. Monday is a fresh start, and ten minutes is enough. ❤️`;
}

/** Signs off every letter. */
export const SIGN_OFF = 'The loudest one clapping,';

// ---- The email ---------------------------------------------------------------

export interface WeeklyPhoto {
	url: string;
	by: string;
	caption: string;
}

export interface WeeklyEmailInput {
	people: PersonWeek[];
	weekStart: string;
	/** Season week number, if a season is on. */
	week: number | null;
	/** Last day of the season, for "days to go". */
	seasonEnd: string | null;
	/** Up to two photos from the week, best first. */
	photos: WeeklyPhoto[];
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
const SERIF = "Georgia, 'Times New Roman', serif";

const joinNames = (names: string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

export function buildWeeklyEmail(o: WeeklyEmailInput): WeeklyEmail {
	const dayNo = Math.floor(Date.parse(`${o.weekStart}T00:00:00Z`) / 86_400_000);
	const sunday = addDays(o.weekStart, 6);
	const nextMonday = addDays(o.weekStart, 7);
	const letter = letterFor(o.week);
	const quote = pick(MARTHA_QUOTES, o.week ?? dayNo);
	const daysToGo = o.seasonEnd ? Math.max(0, Math.round((Date.parse(`${o.seasonEnd}T00:00:00Z`) - Date.parse(`${sunday}T00:00:00Z`)) / 86_400_000)) : null;
	const nums = new Map(o.people.map((p) => [p.id, weekNumbers(p, o.weekStart)]));
	const ranked = o.people.map((p) => ({ p, n: nums.get(p.id)! })).sort((a, b) => b.n.percent - a.n.percent);
	const names = joinNames(o.people.map((p) => p.name));
	const weekLabel = o.week ? `Week ${o.week}` : 'This week';
	const subject = `${o.test ? 'Test: ' : ''}${weekLabel}: ${letter.title} · Chet's Sunday letter`;
	const kicker = [o.week ? `Week ${o.week}` : null, daysToGo !== null ? (daysToGo === 0 ? 'Season done' : `${daysToGo} days to go`) : null].filter(Boolean).join(' · ');

	// Who took the week: a tie means everyone at the top wins. Nobody is last.
	const top = ranked[0]?.n.percent ?? 0;
	const leaders = ranked.filter((r) => top > 0 && Math.abs(r.n.percent - top) < 1e-9);
	const headline =
		o.people.length < 2 || !leaders.length
			? ''
			: leaders.length > 1
				? 'A tie at the top. Everybody wins this one. 🏆'
				: `${leaders[0].p.name} took the week. Big round of applause. 👏`;
	const groupMinutes = ranked.reduce((n, r) => n + r.n.minutes, 0);
	const biggest = ranked.filter((r) => r.n.longest).sort((a, b) => b.n.longest!.minutes - a.n.longest!.minutes)[0];
	const highlights: string[] = [];
	if (groupMinutes > 0) highlights.push(`Together you moved ${groupMinutes} minutes this week.`);
	if (biggest?.n.longest) highlights.push(`Session of the week: ${biggest.p.name}'s ${biggest.n.longest.minutes}-minute ${TYPE_NAMES[biggest.n.longest.type] ?? 'session'}. ⭐`);

	// The routine for the week ahead fits whoever needs what most; gentle if anyone is.
	const anyGentle = o.people.some((p) => p.gentle);
	const gaps = { cardio: 0, weights: 0 };
	for (const r of ranked) {
		if (r.p.next.cardio > 0) gaps.cardio += 1 - Math.min(1, r.n.cardio / r.p.next.cardio);
		if (r.p.next.weights > 0) gaps.weights += 1 - Math.min(1, r.n.weights / r.p.next.weights);
	}
	const need = gaps.cardio === 0 && gaps.weights === 0 ? 'any' : gaps.cardio >= gaps.weights ? 'cardio' : 'weights';
	const routine = routineFor({ energy: anyGentle ? 2 : 4, need: anyGentle ? 'any' : need, gentle: anyGentle, date: nextMonday });
	const recipe = recipeOfDay(nextMonday);
	const link = (path: string) => `${o.appUrl}${path}`;

	// ---- HTML: tables and inline styles, so email apps show it properly ----
	const label = (s: string, color = C.cyan) => `<div style="font-family:${BODY};font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${color};margin:0 0 12px;">${s}</div>`;
	const panel = (inner: string) => `<tr><td style="padding:8px 16px;"><div style="background:${C.panel};border:1px solid ${C.line};border-radius:14px;padding:18px;">${inner}</div></td></tr>`;
	const p = (s: string, color = C.text, size = 15) => `<p style="font-family:${BODY};font-size:${size}px;line-height:1.55;color:${color};margin:0 0 12px;">${s}</p>`;
	const prose = (s: string) => `<p style="font-family:${SERIF};font-size:17px;line-height:1.65;color:${C.text};margin:0 0 16px;">${esc(s)}</p>`;
	const of = (did: number, t: number) => (t > 0 ? `${did}/${t}` : `${did}`);
	const cell = (s: string, align = 'center', color = C.text, font = BODY, size = 14) => `<td align="${align}" style="font-family:${font};font-size:${size}px;color:${color};padding:8px 4px;border-top:1px solid ${C.line};">${s}</td>`;
	const head = (s: string, align = 'center') => `<td align="${align}" style="font-family:${BODY};font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${C.muted};padding:0 4px 6px;">${s}</td>`;

	const statsTable = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${head('', 'left')}${head('Active')}${head('Cardio')}${head('Weights')}${head('Martha')}${head('Score', 'right')}</tr>${ranked
		.map(
			(r) =>
				`<tr>${cell(`<strong>${esc(r.p.name)}</strong>`, 'left')}${cell(of(r.n.activeDays + r.n.restDays, r.p.targets.activeDays))}${cell(of(r.n.cardio, r.p.targets.cardio))}${cell(of(r.n.weights, r.p.targets.weights))}${cell(of(r.n.martha, r.p.targets.martha))}${cell(fmtPct(r.n.percent), 'right', C.yellow, HEAD, 18)}</tr>`
		)
		.join('')}</table>`;

	const photoCells = o.photos
		.slice(0, 2)
		.map(
			(ph) =>
				`<td width="${o.photos.length > 1 ? '50%' : '100%'}" valign="top" style="padding:4px;"><img src="${esc(ph.url)}" alt="${esc(`${ph.caption}, from ${ph.by}`)}" width="100%" style="display:block;width:100%;height:auto;border-radius:10px;border:1px solid ${C.pink};"><div style="font-family:${BODY};font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${C.muted};margin-top:6px;">${esc(ph.by)} · ${esc(ph.caption)}</div></td>`
		)
		.join('');

	const ahead = ranked
		.map((r) => {
			const goals = goalLines(r.n, r.p.next, r.p.gentle);
			return `<div style="margin:0 0 16px;">${p(esc(personNote(r.p.name, r.n, r.p.gentle)))}${
				goals.length > 1
					? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${goals
							.map((g) => `<td valign="top" style="padding:0 4px;"><div style="font-family:${BODY};font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${C.muted};">${g.label}</div><div style="font-family:${HEAD};font-size:15px;color:${C.yellow};">${g.goal}</div><div style="font-family:${BODY};font-size:12px;color:${C.muted};">${g.note}</div></td>`)
							.join('')}</tr></table>`
					: ''
			}</div>`;
		})
		.join('');

	const html = `<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};"><tr><td align="center" style="padding:16px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
${o.test ? `<tr><td style="padding:0 16px 8px;">${p("This is a test of Chet's Sunday letter, with the week so far.", C.muted, 13)}</td></tr>` : ''}
<tr><td align="center" style="padding:8px 16px 4px;"><div style="font-family:${HEAD};font-size:26px;letter-spacing:2px;color:${C.pink};text-transform:uppercase;">Ripped by 50</div><div style="height:6px;margin:10px 0 0;background:linear-gradient(90deg,${C.pink},${C.yellow},${C.cyan});border-radius:3px;"></div></td></tr>
<tr><td style="padding:20px 16px 4px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:middle;padding-right:14px;"><img src="${o.appUrl}/coach/chet-192.png" width="64" height="64" alt="Coach Chet" style="display:block;border-radius:32px;border:2px solid ${C.cyan};"></td>
<td style="vertical-align:middle;"><div style="font-family:${BODY};font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${C.cyan};">Chet's Sunday letter${kicker ? ` · ${kicker}` : ''}</div><div style="font-family:${HEAD};font-size:24px;line-height:1.15;color:${C.yellow};text-transform:uppercase;margin-top:4px;">${esc(letter.title)}</div></td>
</tr></table></td></tr>
<tr><td style="padding:16px 20px 0;">${prose(`Dear ${names},`)}${letter.paragraphs.map(prose).join('')}<p style="font-family:${SERIF};font-size:17px;line-height:1.5;color:${C.text};margin:0 0 8px;">${SIGN_OFF}<br><span style="font-family:${HEAD};color:${C.pink};">Coach Chet</span></p></td></tr>
${panel(`${label("This week's practice", C.pink)}${p(esc(letter.practice), C.text, 16)}`)}
${o.photos.length ? panel(`${label('Highlights of the week')}<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${photoCells}</tr></table>`) : ''}
${panel(`${label('The week in numbers')}${headline ? p(`<strong style="color:${C.yellow};">${esc(headline)}</strong>`) : ''}${statsTable}${highlights.length ? `<div style="margin-top:14px;">${highlights.map((h) => p(esc(h), C.text, 14)).join('')}</div>` : ''}`)}
${panel(`${label('The week ahead', C.pink)}${ahead}`)}
${panel(`${label("Chet's picks")}<a href="${link(`/routines#${routine.id}`)}" style="text-decoration:none;display:block;margin-bottom:14px;"><div style="font-family:${BODY};font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${C.muted};">Routine of the week · ${routine.minutes} min</div><div style="font-family:${HEAD};font-size:18px;color:${C.cyan};text-transform:uppercase;">${esc(routine.name)}</div><div style="font-family:${BODY};font-size:14px;color:${C.text};">${esc(routine.pitch)}</div></a><a href="${link(`/kitchen#${recipe.id}`)}" style="text-decoration:none;display:block;"><div style="font-family:${BODY};font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${C.muted};">Monday's recipe · ${esc(recipe.time)}</div><div style="font-family:${HEAD};font-size:18px;color:${C.yellow};text-transform:uppercase;">${esc(recipe.name)}</div><div style="font-family:${BODY};font-size:14px;color:${C.text};">${esc(recipe.blurb)}</div></a>`)}
<tr><td style="padding:16px 24px 4px;"><p style="font-family:${SERIF};font-size:17px;font-style:italic;line-height:1.5;color:${C.text};margin:0;">“${esc(quote)}”</p><p style="font-family:${BODY};font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${C.muted};margin:6px 0 0;">Martha</p></td></tr>
<tr><td align="center" style="padding:20px 16px;"><a href="${link('/recap')}" style="display:inline-block;background:${C.pink};color:${C.bg};font-family:${HEAD};font-size:16px;text-transform:uppercase;text-decoration:none;padding:16px 32px;border-radius:999px;">See the full recap</a></td></tr>
<tr><td style="padding:8px 16px 24px;"><p style="font-family:${BODY};font-size:12px;color:${C.muted};margin:0;">Sent to everyone in the group who has the Sunday letter on. Turn it off on the Me page in the app.</p></td></tr>
</table></td></tr></table></body></html>`;

	const text = [
		`CHET'S SUNDAY LETTER${kicker ? ` · ${kicker.toUpperCase()}` : ''}`,
		letter.title.toUpperCase(),
		'',
		`Dear ${names},`,
		'',
		...letter.paragraphs.flatMap((x) => [x, '']),
		SIGN_OFF,
		'Coach Chet',
		'',
		"THIS WEEK'S PRACTICE",
		letter.practice,
		'',
		...(o.photos.length ? ['HIGHLIGHTS OF THE WEEK', ...o.photos.map((ph) => `${ph.by} · ${ph.caption}: ${ph.url}`), ''] : []),
		'THE WEEK IN NUMBERS',
		...(headline ? [headline] : []),
		...ranked.map((r) => `${r.p.name}: ${fmtPct(r.n.percent)} · active ${of(r.n.activeDays + r.n.restDays, r.p.targets.activeDays)} · cardio ${of(r.n.cardio, r.p.targets.cardio)} · weights ${of(r.n.weights, r.p.targets.weights)} · Martha ${of(r.n.martha, r.p.targets.martha)}`),
		...highlights,
		'',
		'THE WEEK AHEAD',
		...ranked.flatMap((r) => [personNote(r.p.name, r.n, r.p.gentle), ...goalLines(r.n, r.p.next, r.p.gentle).filter((_, i, a) => a.length > 1).map((g) => `  ${g.label}: ${g.goal}. ${g.note}`)]),
		'',
		"CHET'S PICKS",
		`Routine: ${routine.name} (${routine.minutes} min) ${link(`/routines#${routine.id}`)}`,
		`Recipe: ${recipe.name} ${link(`/kitchen#${recipe.id}`)}`,
		'',
		`"${quote}" (Martha)`,
		'',
		`See the full recap: ${link('/recap')}`,
		'',
		'Sent to everyone in the group who has the Sunday letter on. Turn it off on the Me page in the app.'
	].join('\n');

	return { subject, html, text };
}
