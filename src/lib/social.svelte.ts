/**
 * The social side of the feed: fit checks, reactions and comments, plus live
 * updates so a friend's post shows up within seconds.
 *
 * These need a connection (unlike logging, which works offline). Reactions
 * show straight away and are rolled back if the server says no.
 */

import { keepLocalPhoto } from './local-photos.ts';
import { app } from './app-state.svelte.ts';
import { shrinkImage } from './images.ts';
import { removeVideo, uploadVideo, videoPath } from './video.ts';
import { localDateOf } from './core/dates.ts';
import { logs } from './logs.svelte.ts';
import { announce } from './push.svelte.ts';
import { supabase } from './supabase.ts';

/** 'comment' and 'message' are likes on a comment or chat message: the id is the comment's or message's; the owner is the post's owner, or the message's writer (yourself for Chet's). */
export type TargetKind = 'activity' | 'checkin' | 'fit' | 'comment' | 'message';
export const REACTION_KINDS = ['fire', 'strong', 'clap', 'hands', 'laugh', 'heart', 'star', 'unicorn', 'rooster'] as const;
export type ReactionKind = (typeof REACTION_KINDS)[number];
export const REACTION_LABELS: Record<ReactionKind, string> = { fire: 'Fire', strong: 'Strong', clap: 'Clap', hands: 'Hands up', laugh: 'Ha', heart: 'Love', star: 'Star', unicorn: 'Unicorn', rooster: 'Rooster' };
/** What each reaction button shows (Kim, 14 Dec 2026: emoji, not words). The words stay for screen readers. */
export const REACTION_EMOJI: Record<ReactionKind, string> = { fire: '🔥', strong: '💪', clap: '👏', hands: '🙌', laugh: '😂', heart: '❤️', star: '⭐', unicorn: '🦄', rooster: '🐓' };

export interface Target {
	kind: TargetKind;
	id: string;
	owner: string;
}

export interface FitCheck {
	id: string;
	user_id: string;
	photo_path: string;
	/** A short clip; photo_path then holds its still frame. */
	video_path?: string | null;
	caption: string | null;
	created_at: string;
	/** Only on this phone: shown already, still uploading. */
	sending?: boolean;
}

/** True if this was made in the challenge: on or after the season's first day (Feed posts from before it still show, but count for nothing). */
export function inChallenge(x: { created_at?: string }): boolean {
	const from = app.challengeFrom;
	return !from || !x.created_at || localDateOf(new Date(x.created_at), app.profile?.time_zone) >= from;
}

export interface Reaction {
	target_kind: TargetKind;
	target_id: string;
	user_id: string;
	kind: ReactionKind;
	/** Missing on one you have only just tapped. */
	created_at?: string;
}

export interface Comment {
	id: string;
	target_kind: TargetKind;
	target_id: string;
	/** Empty when the comment is from Coach Chet. */
	user_id: string | null;
	/** True for Coach Chet's own comments. Only the server can write those. */
	coach: boolean;
	body: string;
	created_at: string;
}

export const targetKey = (t: Pick<Target, 'kind' | 'id'>) => `${t.kind}:${t.id}`;

class Social {
	fitChecks = $state<FitCheck[]>([]);
	reactions = $state<Reaction[]>([]);
	comments = $state<Comment[]>([]);
	loaded = $state(false);
	/** True while the live connection is up. */
	live = $state(false);

	private started = false;
	private timer: ReturnType<typeof setTimeout> | undefined;

	reactionsByTarget = $derived.by(() => {
		const map = new Map<string, Reaction[]>();
		for (const r of this.reactions) {
			const k = `${r.target_kind}:${r.target_id}`;
			map.set(k, [...(map.get(k) ?? []), r]);
		}
		return map;
	});

	commentsByTarget = $derived.by(() => {
		const map = new Map<string, Comment[]>();
		for (const c of this.comments) {
			const k = `${c.target_kind}:${c.target_id}`;
			map.set(k, [...(map.get(k) ?? []), c]);
		}
		return map;
	});

	async start() {
		if (this.started) return;
		this.started = true;
		await this.load();
		// Any change in the group: refresh shortly after (bunching up bursts).
		const refresh = () => {
			clearTimeout(this.timer);
			this.timer = setTimeout(() => {
				void logs.load();
				void this.load();
			}, 400);
		};
		const channel = supabase.channel('group-feed');
		for (const table of ['activities', 'check_ins', 'rest_days', 'fit_checks', 'reactions', 'comments']) {
			channel.on('postgres_changes', { event: '*', schema: 'public', table }, refresh);
		}
		channel.subscribe((status) => (this.live = status === 'SUBSCRIBED'));
		document.addEventListener('visibilitychange', () => {
			if (document.visibilityState === 'visible') void this.load();
		});
	}

	async load() {
		const [f, r, c] = await Promise.all([
			supabase.from('fit_checks').select('id, user_id, photo_path, video_path, caption, created_at').order('created_at', { ascending: false }).limit(200),
			supabase.from('reactions').select('target_kind, target_id, user_id, kind, created_at').limit(2000),
			supabase.from('comments').select('id, target_kind, target_id, user_id, coach, body, created_at').order('created_at').limit(2000)
		]);
		if (f.error || r.error || c.error) return;
		// Keep any of ours that are still on their way up.
		const fresh = f.data as FitCheck[];
		this.fitChecks = [...this.fitChecks.filter((x) => x.sending && !fresh.some((y) => y.id === x.id)), ...fresh];
		this.reactions = r.data as Reaction[];
		this.comments = c.data as Comment[];
		this.loaded = true;
	}

	/** Add your reaction, or take it back if it's already there. */
	async toggleReaction(t: Target, kind: ReactionKind) {
		const uid = app.userId;
		if (!uid) return;
		const same = (r: Reaction) => r.target_kind === t.kind && r.target_id === t.id && r.user_id === uid && r.kind === kind;
		const before = this.reactions;
		if (before.some(same)) {
			this.reactions = before.filter((r) => !same(r));
			const { error } = await supabase
				.from('reactions')
				.delete()
				.eq('target_kind', t.kind)
				.eq('target_id', t.id)
				.eq('user_id', uid)
				.eq('kind', kind);
			if (error) this.reactions = before;
		} else {
			this.reactions = [...before, { target_kind: t.kind, target_id: t.id, user_id: uid, kind }];
			const { error } = await supabase.from('reactions').insert({ target_kind: t.kind, target_id: t.id, owner_id: t.owner, kind });
			if (error) this.reactions = before;
			// A like on a comment is quiet: no notification.
			else if (t.kind !== 'comment' && t.kind !== 'message') announce({ kind: 'reaction', target_kind: t.kind, target_id: t.id, reaction: kind });
		}
	}

	/** Returns false if it didn't send (e.g. no connection). */
	async addComment(t: Target, body: string): Promise<boolean> {
		const text = body.trim();
		if (!text || !app.userId) return false;
		const { data, error } = await supabase
			.from('comments')
			.insert({ target_kind: t.kind, target_id: t.id, owner_id: t.owner, body: text })
			.select('id, target_kind, target_id, user_id, coach, body, created_at')
			.single();
		if (error || !data) return false;
		if (!this.comments.some((c) => c.id === data.id)) this.comments = [...this.comments, data as Comment];
		announce({ kind: 'comment', id: data.id });
		return true;
	}

	async deleteComment(id: string) {
		const before = this.comments;
		this.comments = before.filter((c) => c.id !== id);
		const { error } = await supabase.from('comments').delete().eq('id', id);
		if (error) this.comments = before;
	}

	/** Returns false if it didn't send. */
	async postFitCheck(photo: File | null, caption: string, video?: { file: File; still: Blob } | null): Promise<boolean> {
		const uid = app.userId;
		if (!uid || (!photo && !video)) return false;
		const id = crypto.randomUUID();
		const path = `${uid}/fit-${id}.jpg`;
		let blob: Blob;
		try {
			blob = video ? video.still : await shrinkImage(photo!, 1280);
		} catch {
			return false;
		}
		const clip = video ? videoPath(uid, id, video.file) : null;
		const row = { id, photo_path: path, video_path: clip, caption: caption.trim() || null };
		// Put it on the wall now, from this phone. The upload follows.
		keepLocalPhoto(path, blob);
		if (clip && video) keepLocalPhoto(clip, video.file);
		const shown: FitCheck = { ...row, user_id: uid, created_at: new Date().toISOString() };
		this.fitChecks = [{ ...shown, sending: true }, ...this.fitChecks];
		const takeBack = () => (this.fitChecks = this.fitChecks.filter((f) => f.id !== id));
		try {
			const up = await supabase.storage.from('log-photos').upload(path, blob, { contentType: 'image/jpeg' });
			if (up.error) {
				takeBack();
				return false;
			}
			if (clip && video) {
				const v = await uploadVideo(clip, video.file);
				if (v.error) {
					void supabase.storage.from('log-photos').remove([path]);
					takeBack();
					return false;
				}
			}
			const { error } = await supabase.from('fit_checks').insert(row);
			if (error) {
				void supabase.storage.from('log-photos').remove([path]);
				removeVideo(clip);
				takeBack();
				return false;
			}
		} catch {
			takeBack();
			return false;
		}
		// Coach Chet may have something to say about the outfit. It arrives as a comment.
		void supabase.functions.invoke('coach', { body: { comment: { kind: 'fit', id } } }).catch(() => {});
		this.fitChecks = [shown, ...this.fitChecks.filter((f) => f.id !== id)];
		return true;
	}

	async deleteFitCheck(f: FitCheck) {
		const before = this.fitChecks;
		this.fitChecks = before.filter((x) => x.id !== f.id);
		const { error } = await supabase.from('fit_checks').delete().eq('id', f.id);
		if (error) {
			this.fitChecks = before;
			return;
		}
		void supabase.storage.from('log-photos').remove([f.photo_path]);
		removeVideo(f.video_path);
	}
}

export const social = new Social();
