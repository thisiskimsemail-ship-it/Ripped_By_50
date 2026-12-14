/**
 * Group chat: one running conversation per group, live.
 * Needs a connection to send. The last 200 messages are kept on screen.
 */

import { app } from './app-state.svelte.ts';
import { coachFactsFor } from './coach-facts.svelte.ts';
import { localDateOf } from './core/dates.ts';
import { shrinkImage } from './images.ts';
import { keepLocalPhoto } from './local-photos.ts';
import { removeVideo, uploadVideo, videoPath } from './video.ts';
import { announce } from './push.svelte.ts';
import { groupTargets } from './quest-data.svelte.ts';
import { supabase } from './supabase.ts';
import { mentionsChet } from '../../supabase/functions/_shared/coach-ai.ts';

export interface Message {
	id: string;
	group_id: string;
	/** Empty when the message is from Coach Chet. */
	user_id: string | null;
	/** True for Coach Chet's own messages. Only the server can post those. */
	coach: boolean;
	body: string | null;
	photo_path: string | null;
	/** A short clip; photo_path then holds its still frame. */
	video_path?: string | null;
	created_at: string;
}

const COLUMNS = 'id, group_id, user_id, coach, body, photo_path, video_path, created_at';

class Chat {
	messages = $state<Message[]>([]);
	loaded = $state(false);
	/** When this person last had the chat open (ISO time), or null if never. */
	lastRead = $state<string | null>(null);
	/** Someone here spoke to Chet and his reply is on its way. */
	chetThinking = $state(false);
	/** Why Chet didn't answer, when it's worth saying. */
	chetNote = $state('');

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
	async send(body: string, photo?: File | null, video?: { file: File; still: Blob } | null): Promise<boolean> {
		const group = app.group?.id;
		const uid = app.userId;
		const text = body.trim();
		if (!group || !uid || (!text && !photo && !video)) return false;
		const id = crypto.randomUUID();
		let path: string | null = null;
		let clip: string | null = null;
		if (photo || video) {
			path = `${uid}/chat-${id}.jpg`;
			const blob = video ? video.still : await shrinkImage(photo!, 1280);
			const up = await supabase.storage.from('log-photos').upload(path, blob, { contentType: 'image/jpeg' });
			if (up.error) return false;
		}
		if (video) {
			clip = videoPath(uid, id, video.file);
			const { error } = await uploadVideo(clip, video.file);
			if (error) {
				void supabase.storage.from('log-photos').remove([path!]);
				return false;
			}
			keepLocalPhoto(clip, video.file);
		}
		const { data, error } = await supabase
			.from('messages')
			.insert({ id, group_id: group, body: text || null, photo_path: path, video_path: clip })
			.select(COLUMNS)
			.single();
		if (error || !data) {
			if (path) void supabase.storage.from('log-photos').remove([path]);
			removeVideo(clip);
			return false;
		}
		if (!this.messages.some((m) => m.id === id)) this.messages = [...this.messages, data as Message];
		announce({ kind: 'message', id });
		if (mentionsChet(text)) void this.askChet(id);
		return true;
	}

	/** Say Chet's name in a message and he answers in the chat, once everyone has AI Chet on. */
	private async askChet(id: string) {
		const everyone = 'Coach Chet answers in here once everyone in the group has AI Coach Chet switched on (Me, then AI Coach Chet).';
		this.chetNote = '';
		if (!app.profile?.ai_coach) {
			this.chetNote = everyone;
			return;
		}
		this.chetThinking = true;
		try {
			await groupTargets.load();
			const facts = coachFactsFor(localDateOf(new Date(), app.profile?.time_zone ?? undefined));
			if (!facts) return;
			const { data } = await supabase.functions.invoke('coach', { body: { chat: id, facts } });
			if (data?.why === 'group off') this.chetNote = everyone;
			await this.load();
		} catch {
			// No connection or a fault: he just doesn't answer this time.
		} finally {
			this.chetThinking = false;
		}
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
		removeVideo(message.video_path);
	}
}

export const chat = new Chat();
