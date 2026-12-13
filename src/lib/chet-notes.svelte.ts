/**
 * "From Chet": what Coach Chet has told this person lately, kept so a
 * message isn't lost when a notification is swiped away or never arrives.
 * Private to each person. Only the server writes them.
 */

import { app } from './app-state.svelte.ts';
import { supabase } from './supabase.ts';

export interface ChetNote {
	id: string;
	title: string;
	body: string;
	url: string;
	created_at: string;
	read_at: string | null;
}

class ChetNotes {
	notes = $state<ChetNote[]>([]);
	loaded = $state(false);
	unread = $derived(this.notes.filter((n) => !n.read_at).length);

	async load() {
		if (!app.userId) return;
		const { data, error } = await supabase.from('chet_notes').select('id, title, body, url, created_at, read_at').order('created_at', { ascending: false }).limit(60);
		// Offline: keep what we had.
		if (error) return;
		this.notes = data as ChetNote[];
		this.loaded = true;
	}

	/** Mark everything read. The list keeps showing which ones were new until it is reloaded. */
	async markAllRead() {
		const ids = this.notes.filter((n) => !n.read_at).map((n) => n.id);
		if (!ids.length) return;
		const now = new Date().toISOString();
		const { error } = await supabase.from('chet_notes').update({ read_at: now }).in('id', ids);
		if (!error) this.notes = this.notes.map((n) => (n.read_at ? n : { ...n, read_at: now }));
	}
}

export const chetNotes = new ChetNotes();
