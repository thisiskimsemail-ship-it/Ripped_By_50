/**
 * Asks Coach Chet whether this person's new sessions deserve a comment in
 * the Feed. The server decides (big moments always, light ones now and
 * then) and posts the comment itself. This phone only asks, once per
 * session, for sessions from the last twelve hours, logged by hand or
 * sent by the watch.
 */

import { app } from './app-state.svelte.ts';
import { coachFactsFor } from './coach-facts.svelte.ts';
import type { LocalDate } from './core/dates.ts';
import { logs } from './logs.svelte.ts';
import { supabase } from './supabase.ts';

const KEY = 'rb50:chet-asked';
const HOURS_12 = 12 * 60 * 60 * 1000;
let busy = false;

function asked(): string[] {
	try {
		const list = JSON.parse(localStorage.getItem(KEY) ?? '[]');
		return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
	} catch {
		return [];
	}
}

export async function askChetAboutNewSessions(today: LocalDate) {
	const uid = app.userId;
	if (busy || !uid || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
	const done = asked();
	const fresh = logs.activities.filter((a) => a.user_id === uid && Date.now() - new Date(a.created_at).getTime() < HOURS_12 && !done.includes(a.id)).slice(0, 3);
	if (!fresh.length) return;
	const facts = coachFactsFor(today);
	if (!facts) return;
	busy = true;
	try {
		for (const a of fresh) {
			const { error } = await supabase.functions.invoke('coach', { body: { comment: { kind: 'activity', id: a.id }, facts } });
			if (error) break; // try again next time
			done.push(a.id);
		}
		try {
			localStorage.setItem(KEY, JSON.stringify(done.slice(-60)));
		} catch {
			// Private browsing or a full phone: the server remembers anyway.
		}
	} finally {
		busy = false;
	}
}
