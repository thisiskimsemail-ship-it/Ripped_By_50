/**
 * AI Coach Chet on the app's side: asks the server for today's line and
 * remembers it. The written line always shows first; the AI line replaces it
 * only if one arrives and passed the server's checks. If anything goes wrong
 * the written line simply stays.
 */

import { app } from './app-state.svelte.ts';
import { supabase } from './supabase.ts';
import type { CoachFacts } from '../../supabase/functions/_shared/coach-ai.ts';

const storeKey = (uid: string) => `rb50:ai-line:${uid}`;

class AiCoach {
	line = $state<string | null>(null);
	private key = '';
	private asked = new Set<string>();

	/** Today's line for this kind of day. Asks at most once per kind of day per visit. */
	async load(date: string, facts: CoachFacts) {
		const uid = app.userId;
		if (!uid) return;
		const key = `${uid}:${date}:${facts.status}`;
		if (key !== this.key) {
			this.key = key;
			this.line = this.remembered(uid, key);
		}
		if (this.asked.has(key)) return;
		this.asked.add(key);
		if (typeof navigator !== 'undefined' && !navigator.onLine) return;

		// Already written today (maybe on another phone)? Use that.
		const { data: saved } = await supabase.from('coach_lines').select('line').eq('user_id', uid).eq('date', date).eq('slot', facts.status).maybeSingle();
		if (saved) return this.set(uid, key, saved.line);

		const { data, error } = await supabase.functions.invoke('coach', { body: { facts } });
		if (!error && data?.line) this.set(uid, key, data.line as string);
	}

	clear() {
		this.key = '';
		this.line = null;
	}

	private set(uid: string, key: string, line: string | null) {
		if (key !== this.key) return; // the day moved on while we were waiting
		this.line = line;
		try {
			if (line) localStorage.setItem(storeKey(uid), JSON.stringify({ key, line }));
		} catch {
			// Private browsing or a full phone: fine, it just isn't remembered.
		}
	}

	private remembered(uid: string, key: string): string | null {
		try {
			const saved = JSON.parse(localStorage.getItem(storeKey(uid)) ?? 'null');
			return saved?.key === key && typeof saved.line === 'string' ? saved.line : null;
		} catch {
			return null;
		}
	}
}

export const aiCoach = new AiCoach();
