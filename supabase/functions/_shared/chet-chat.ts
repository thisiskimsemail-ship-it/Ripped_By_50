// Coach Chet posting in the group chat. Shared by the functions that notice
// the moments he speaks up (notify, remind, health) and the one that writes
// his replies (coach). Only the server can post as him.

import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';
import { ALL_MOVED, pickFrom } from './rules.ts';

/** Ten minutes makes a day count. Same number as the app's ACTIVE_DAY_MINUTES. */
const ACTIVE_MINUTES = 10;

/**
 * Chet says something in a group's chat, once. `key` names the moment
 * (e.g. "quest-start:<group>:<week>"); the same key never posts twice.
 */
export async function chetSays(
	admin: SupabaseClient,
	groupId: string,
	key: string,
	body: string,
	/** Where the copy under the bell goes when tapped, and who already has their own copy. `false`: no copies. */
	note: { url?: string; skip?: string[] } | false = {}
): Promise<boolean> {
	const { error: dup } = await admin.from('notifications_sent').insert({ key: `chat:${key}` });
	if (dup) return false;
	const { error } = await admin.from('messages').insert({ id: crypto.randomUUID(), group_id: groupId, user_id: null, coach: true, body });
	if (error) console.error('chet-chat: could not post:', error.message);
	// What Chet announces in the chat also goes under each member's bell ("From Chet").
	if (!error && note) {
		const { data: members } = await admin.from('group_members').select('user_id').eq('group_id', groupId);
		const rows = (members ?? [])
			.filter((m) => !(note.skip ?? []).includes(m.user_id))
			.map((m) => ({ user_id: m.user_id, title: 'Coach Chet', body: body.slice(0, 500), url: note.url ?? '/chat' }));
		if (rows.length) {
			const { error: kept } = await admin.from('chet_notes').insert(rows);
			if (kept) console.error('chet-chat: could not keep a note:', kept.message);
		}
	}
	return !error;
}

export async function groupsOf(admin: SupabaseClient, userId: string): Promise<string[]> {
	const { data } = await admin.from('group_members').select('group_id').eq('user_id', userId);
	return (data ?? []).map((g) => g.group_id);
}

/** Chet says the same thing in each of a person's groups, once per group. */
export async function chetTellsGroups(admin: SupabaseClient, userId: string, key: string, body: string, note: { url?: string; skip?: string[] } | false = {}): Promise<void> {
	for (const g of await groupsOf(admin, userId)) await chetSays(admin, g, `${key}:${g}`, body, note);
}

/**
 * After someone logs: if that makes everyone in their group active today,
 * Chet says so in the chat. Once per group per day. Groups of one are skipped.
 */
export async function cheerIfEveryoneMoved(admin: SupabaseClient, userId: string, today: string): Promise<void> {
	for (const group of await groupsOf(admin, userId)) {
		const { data: members } = await admin.from('group_members').select('user_id').eq('group_id', group);
		const ids = (members ?? []).map((m) => m.user_id);
		if (ids.length < 2) continue;
		const { data: acts } = await admin.from('activities').select('user_id, minutes').eq('date', today).in('user_id', ids);
		const minutes = new Map<string, number>();
		for (const a of acts ?? []) minutes.set(a.user_id, (minutes.get(a.user_id) ?? 0) + a.minutes);
		if (!ids.every((id) => (minutes.get(id) ?? 0) >= ACTIVE_MINUTES)) continue;
		await chetSays(admin, group, `all-moved:${group}:${today}`, pickFrom(ALL_MOVED, Math.floor(Math.random() * 1000)));
	}
}
