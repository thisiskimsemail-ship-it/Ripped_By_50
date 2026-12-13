/**
 * Group chat: one running conversation per group, live.
 * Needs a connection to send. The last 200 messages are kept on screen.
 */

import { app } from './app-state.svelte.ts';
import { shrinkImage } from './images.ts';
import { announce } from './push.svelte.ts';
import { supabase } from './supabase.ts';

export interface Message {
	id: string;
	group_id: string;
	user_id: string;
	body: string | null;
	photo_path: string | null;
	created_at: string;
}

const COLUMNS = 'id, group_id, user_id, body, photo_path, created_at';

class Chat {
	messages = $state<Message[]>([]);
	loaded = $state(false);
	/** When this person last had the chat open (ISO time), or null if never. */
	lastRead = $state<string | null>(null);

	private started = false;
	private timer: ReturnType<typeof setTimeout> | undefined;

	/** Messages from other people since this person last opened the chat. */
	unread = $derived(this.messages.filter((m) => m.user_id !== app.userId && (!this.lastRead || m.created_at > this.lastRead)).length);

	async start() {
		if (this.started) return;
		this.started = true;
		await this.load();
		const refresh = () => {
			clearTimeout(this.timer);
			this.timer = setTimeout(() => void this.load(), 300);
		};
		supabase
			.channel('group-chat')
			.on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, refresh)
			.subscribe();
		document.addEventListener('visibilitychange', () => {
			if (document.visibilityState === 'visible') void this.load();
		});
	}

	async load() {
		const group = app.group?.id;
		if (!group || !app.userId) return;
		const [m, r] = await Promise.all([
			supabase.from('messages').select(COLUMNS).eq('group_id', group).order('created_at', { ascending: false }).limit(200),
			supabase.from('chat_reads').select('last_read_at').eq('group_id', group).maybeSingle()
		]);
		if (m.error) return;
		this.messages = (m.data as Message[]).reverse();
		// Never move the marker backwards (the phone may be ahead of the server).
		const server = r.data?.last_read_at ? new Date(r.data.last_read_at).toISOString() : null;
		if (server && (!this.lastRead || server > this.lastRead)) this.lastRead = server;
		this.loaded = true;
	}

	/** Call while the chat is on screen: clears the unread dot. */
	async markRead() {
		const group = app.group?.id;
		const uid = app.userId;
		if (!group || !uid) return;
		const now = new Date().toISOString();
		this.lastRead = now;
		await supabase.from('chat_reads').upsert({ user_id: uid, group_id: group, last_read_at: now });
	}

	/** Returns false if it didn't send (e.g. no connection). */
	async send(body: string, photo?: File | null): Promise<boolean> {
		const group = app.group?.id;
		const uid = app.userId;
		const text = body.trim();
		if (!group || !uid || (!text && !photo)) return false;
		const id = crypto.randomUUID();
		let path: string | null = null;
		if (photo) {
			path = `${uid}/chat-${id}.jpg`;
			const blob = await shrinkImage(photo, 1280);
			const up = await supabase.storage.from('log-photos').upload(path, blob, { contentType: 'image/jpeg' });
			if (up.error) return false;
		}
		const { data, error } = await supabase
			.from('messages')
			.insert({ id, group_id: group, body: text || null, photo_path: path })
			.select(COLUMNS)
			.single();
		if (error || !data) {
			if (path) void supabase.storage.from('log-photos').remove([path]);
			return false;
		}
		if (!this.messages.some((m) => m.id === id)) this.messages = [...this.messages, data as Message];
		announce({ kind: 'message', id });
		return true;
	}

	async delete(message: Message) {
		const before = this.messages;
		this.messages = before.filter((m) => m.id !== message.id);
		const { error } = await supabase.from('messages').delete().eq('id', message.id);
		if (error) {
			this.messages = before;
			return;
		}
		if (message.photo_path) void supabase.storage.from('log-photos').remove([message.photo_path]);
	}
}

export const chat = new Chat();
