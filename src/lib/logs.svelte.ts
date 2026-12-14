/**
 * Sessions, check-ins and rest days for everyone in the group.
 *
 * Offline first: every change goes into an outbox on the phone, shows on
 * screen straight away, and is sent to Supabase when there's signal. Ids are
 * made on the phone, so sending the same change twice is harmless.
 */

import { app } from './app-state.svelte.ts';
import { addDays, localDateOf, type LocalDate } from './core/dates.ts';
import { idb } from './idb.ts';
import { removeVideo, uploadVideo, videoPath } from './video.ts';
import { keepLocalPhoto } from './local-photos.ts';
import { shrinkImage } from './images.ts';
import { announce } from './push.svelte.ts';
import { supabase } from './supabase.ts';

export const ACTIVITY_TYPES = ['walk', 'run', 'yoga', 'weights', 'swim', 'row', 'other'] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number] | 'bike';
export type WholeFoods = 'yes' | 'partly' | 'no';

export const TYPE_LABELS: Record<ActivityType, string> = {
	walk: 'Walk',
	run: 'Run',
	yoga: 'Yoga',
	weights: 'Weights',
	swim: 'Swim',
	row: 'Row',
	bike: 'Bike',
	other: 'Other'
};

export interface Activity {
	id: string;
	user_id: string;
	date: LocalDate;
	type: ActivityType;
	minutes: number;
	note: string | null;
	photo_path: string | null;
	/** A short clip; photo_path then holds its still frame. */
	video_path?: string | null;
	source: 'manual' | 'health';
	created_at: string;
}

export interface CheckIn {
	user_id: string;
	date: LocalDate;
	energy: number | null;
	whole_foods: WholeFoods | null;
	photo_path: string | null;
	updated_at?: string;
}

export interface RestDay {
	user_id: string;
	date: LocalDate;
}

type Op =
	| { kind: 'activity'; row: Activity; photo?: Blob | null; video?: Blob | null; oldVideo?: string | null; removePhoto?: boolean; isNew?: boolean }
	| { kind: 'activity-delete'; id: string; user_id: string; photo_path?: string | null; video_path?: string | null }
	| { kind: 'checkin'; row: CheckIn; photo?: Blob | null }
	| { kind: 'rest'; row: RestDay }
	| { kind: 'rest-delete'; row: RestDay };

interface Queued {
	key: string;
	seq: number;
	op: Op;
}

/** How far back to load: the season start or 35 days, whichever is earlier. */
function loadFrom(today: LocalDate): LocalDate {
	const start = app.season?.start_date;
	const recent = addDays(today, -35);
	return start && start < recent ? start : recent;
}

function opKey(op: Op): string {
	switch (op.kind) {
		case 'activity':
			return `a:${op.row.id}`;
		case 'activity-delete':
			return `a:${op.id}`;
		case 'checkin':
			return `c:${op.row.user_id}:${op.row.date}`;
		case 'rest':
		case 'rest-delete':
			return `r:${op.row.user_id}:${op.row.date}`;
	}
}

/** Errors the server will give again however often we retry. */
function isPermanent(status: number | undefined) {
	return status !== undefined && status >= 400 && status < 500 && status !== 401 && status !== 408 && status !== 429;
}

class Logs {
	private serverActivities = $state<Activity[]>([]);
	private serverCheckIns = $state<CheckIn[]>([]);
	private serverRestDays = $state<RestDay[]>([]);
	/** Changes saved on the phone and not yet confirmed by the server. */
	pending = $state<Queued[]>([]);
	/** Changes the server refused, with a reason to show. */
	failed = $state<string[]>([]);
	loaded = $state(false);

	private seq = 0;
	private flushing = false;
	private started = false;

	/** Server rows with unsent changes laid on top. Everything, warm-ups included: only the Feed shows those. */
	allActivities = $derived.by(() => {
		const byId = new Map(this.serverActivities.map((a) => [a.id, a]));
		for (const { op } of this.pending) {
			if (op.kind === 'activity') byId.set(op.row.id, op.row);
			if (op.kind === 'activity-delete') byId.delete(op.id);
		}
		return [...byId.values()].sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));
	});
	/** What counts: once the season is on, nothing from before its first day. */
	activities = $derived.by(() => {
		const from = app.challengeFrom;
		return this.allActivities.filter((a) => a.date >= from);
	});

	allCheckIns = $derived.by(() => {
		const byKey = new Map(this.serverCheckIns.map((c) => [`${c.user_id}:${c.date}`, c]));
		for (const { op } of this.pending) if (op.kind === 'checkin') byKey.set(`${op.row.user_id}:${op.row.date}`, op.row);
		return [...byKey.values()];
	});
	checkIns = $derived.by(() => {
		const from = app.challengeFrom;
		return this.allCheckIns.filter((c) => c.date >= from);
	});

	restDays = $derived.by(() => {
		const byKey = new Map(this.serverRestDays.map((r) => [`${r.user_id}:${r.date}`, r]));
		for (const { op } of this.pending) {
			if (op.kind === 'rest') byKey.set(`${op.row.user_id}:${op.row.date}`, op.row);
			if (op.kind === 'rest-delete') byKey.delete(`${op.row.user_id}:${op.row.date}`);
		}
		const from = app.challengeFrom;
		return [...byKey.values()].filter((r) => r.date >= from);
	});

	/** Unsent change keys, so screens can mark "waiting to send". */
	pendingKeys = $derived(new Set(this.pending.map((q) => q.key)));

	/** Start once: read the outbox, load from the server, and retry on reconnect. */
	async start() {
		if (this.started) return;
		this.started = true;
		const stored = await idb.all<Queued>().catch(() => []);
		this.pending = stored.map(([, q]) => q).sort((a, b) => a.seq - b.seq);
		this.seq = Math.max(0, ...this.pending.map((q) => q.seq));
		// Photos still waiting to upload: keep showing them after a reopen.
		for (const { op } of this.pending) {
			if ((op.kind === 'activity' || op.kind === 'checkin') && op.photo && op.row.photo_path) keepLocalPhoto(op.row.photo_path, op.photo);
		}
		addEventListener('online', () => void this.sync());
		document.addEventListener('visibilitychange', () => {
			if (document.visibilityState === 'visible') void this.sync();
		});
		setInterval(() => {
			if (this.pending.length) void this.flush();
		}, 30_000);
		await this.sync();
	}

	/** Send what's waiting, then refresh from the server. */
	async sync() {
		await this.flush();
		await this.load();
	}

	async load() {
		const ids = app.members.map((m) => m.user_id);
		if (!ids.length) return;
		const since = loadFrom(localDateOf(new Date(), app.profile?.time_zone));
		const [a, c, r] = await Promise.all([
			supabase
				.from('activities')
				.select('id, user_id, date, type, minutes, note, photo_path, video_path, source, created_at')
				.in('user_id', ids)
				.gte('date', since),
			supabase.from('check_ins').select('user_id, date, energy, whole_foods, photo_path, updated_at').in('user_id', ids).gte('date', since),
			supabase.from('rest_days').select('user_id, date').in('user_id', ids).gte('date', since)
		]);
		// Offline: keep what we had.
		if (a.error || c.error || r.error) return;
		this.serverActivities = a.data as Activity[];
		this.serverCheckIns = c.data as CheckIn[];
		this.serverRestDays = r.data as RestDay[];
		this.loaded = true;
	}

	private async enqueue(op: Op) {
		const key = opKey(op);
		// A photo not yet sent must survive a later change to the same item.
		const earlier = this.pending.find((p) => p.key === key)?.op;
		if ((op.kind === 'activity' || op.kind === 'checkin') && !op.photo && earlier?.kind === op.kind && earlier.photo) {
			if (!(op.kind === 'activity' && op.removePhoto)) {
				op.photo = earlier.photo;
				if (op.kind === 'activity' && earlier.kind === 'activity' && earlier.video) op.video = earlier.video;
			}
		}
		// A clip replaced before it was ever sent: the one on the server (if any) still goes.
		if (op.kind === 'activity' && earlier?.kind === 'activity' && earlier.oldVideo && !op.oldVideo) op.oldVideo = earlier.oldVideo;
		// Edited before it was sent: it's still new to the group.
		if (op.kind === 'activity' && earlier?.kind === 'activity' && earlier.isNew) op.isNew = true;
		const q: Queued = { key, seq: ++this.seq, op };
		this.pending = [...this.pending.filter((p) => p.key !== q.key), q];
		await idb.set(q.key, q).catch(() => undefined);
		void this.flush();
	}

	private async remove(q: Queued) {
		// Only drop it if it hasn't been replaced by a newer change meanwhile.
		const current = this.pending.find((p) => p.key === q.key);
		if (current?.seq !== q.seq) return;
		this.pending = this.pending.filter((p) => p.key !== q.key);
		await idb.delete(q.key).catch(() => undefined);
	}

	/** Send waiting changes in order. Stops at the first network problem. */
	async flush() {
		if (this.flushing || !app.userId) return;
		this.flushing = true;
		let offline = false;
		try {
			for (const q of [...this.pending]) {
				const result = await this.send(q.op);
				if (result === 'retry') {
					offline = true;
					break;
				}
				if (result !== 'ok') this.failed = [...this.failed, result];
				await this.remove(q);
				if (result === 'ok') this.confirm(q.op);
			}
		} finally {
			this.flushing = false;
		}
		// Changes made while we were sending go straight away too.
		if (!offline && this.pending.length) await this.flush();
	}

	/** Copy a sent change into the server view, so the screen doesn't jump. */
	private confirm(op: Op) {
		if (op.kind === 'activity') {
			this.serverActivities = [...this.serverActivities.filter((a) => a.id !== op.row.id), op.row];
		} else if (op.kind === 'activity-delete') {
			this.serverActivities = this.serverActivities.filter((a) => a.id !== op.id);
		} else if (op.kind === 'checkin') {
			this.serverCheckIns = [
				...this.serverCheckIns.filter((c) => !(c.user_id === op.row.user_id && c.date === op.row.date)),
				op.row
			];
		} else if (op.kind === 'rest') {
			this.serverRestDays = [...this.serverRestDays.filter((r) => !(r.user_id === op.row.user_id && r.date === op.row.date)), op.row];
		} else {
			this.serverRestDays = this.serverRestDays.filter((r) => !(r.user_id === op.row.user_id && r.date === op.row.date));
		}
	}

	private async uploadPhoto(path: string, blob: Blob): Promise<'ok' | 'retry' | string> {
		const { error } = await supabase.storage.from('log-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
		if (!error) return 'ok';
		const status = Number((error as { statusCode?: string | number }).statusCode);
		return isPermanent(status) ? "A photo couldn't be saved." : 'retry';
	}

	/** 'ok', 'retry' (try again later), or a message for a change the server refused. */
	private async send(op: Op): Promise<'ok' | 'retry' | string> {
		try {
			if (op.kind === 'activity') {
				const row = { ...op.row };
				if (op.photo) {
					const path = `${row.user_id}/${row.id}.jpg`;
					const up = await this.uploadPhoto(path, op.photo);
					if (up !== 'ok') return up;
					row.photo_path = path;
					op.row.photo_path = path;
				}
				if (op.video && row.video_path) {
					const { error } = await uploadVideo(row.video_path, op.video);
					if (error) return isPermanent(Number(error.statusCode)) ? "A video couldn't be saved. It may be too big." : 'retry';
					// Sent: no need to keep the clip in the queue any longer.
					op.video = null;
				}
				const { error, status } = await supabase.from('activities').upsert({
					id: row.id,
					date: row.date,
					type: row.type,
					minutes: row.minutes,
					note: row.note,
					photo_path: row.photo_path,
					video_path: row.video_path ?? null,
					updated_at: new Date().toISOString()
				});
				if (!error) {
					if (op.oldVideo && op.oldVideo !== row.video_path) removeVideo(op.oldVideo);
					// A new session is news for the group. An edit isn't.
					if (op.isNew) announce({ kind: 'activity', id: row.id });
					return 'ok';
				}
				return isPermanent(status) ? `Your ${TYPE_LABELS[row.type].toLowerCase()} on ${row.date} couldn't be saved. Sessions can only be logged for today and the two days before.` : 'retry';
			}
			if (op.kind === 'activity-delete') {
				const { error, status } = await supabase.from('activities').delete().eq('id', op.id);
				if (!error) {
					if (op.photo_path) void supabase.storage.from('log-photos').remove([op.photo_path]);
					removeVideo(op.video_path);
					return 'ok';
				}
				return isPermanent(status) ? "A session couldn't be deleted. Older sessions are locked in." : 'retry';
			}
			if (op.kind === 'checkin') {
				const row = { ...op.row };
				if (op.photo) {
					const path = `${row.user_id}/meal-${row.date}.jpg`;
					const up = await this.uploadPhoto(path, op.photo);
					if (up !== 'ok') return up;
					row.photo_path = path;
					op.row.photo_path = path;
				}
				const { error, status } = await supabase.from('check_ins').upsert({
					date: row.date,
					energy: row.energy,
					whole_foods: row.whole_foods,
					photo_path: row.photo_path,
					updated_at: new Date().toISOString()
				});
				if (!error) {
					// A Martha day: Chet answers with a recipe idea or a garden tip. Once per day, the server decides.
					if (row.whole_foods === 'yes' || row.whole_foods === 'partly') void supabase.functions.invoke('coach', { body: { comment: { kind: 'checkin', id: row.date } } }).catch(() => {});
					return 'ok';
				}
				return isPermanent(status) ? `Your check-in for ${row.date} couldn't be saved.` : 'retry';
			}
			if (op.kind === 'rest') {
				const { error, status } = await supabase.from('rest_days').upsert({ date: op.row.date }, { ignoreDuplicates: true });
				if (!error) return 'ok';
				return isPermanent(status) ? `The rest day for ${op.row.date} couldn't be saved.` : 'retry';
			}
			const { error, status } = await supabase.from('rest_days').delete().eq('user_id', op.row.user_id).eq('date', op.row.date);
			if (!error) return 'ok';
			return isPermanent(status) ? `The rest day for ${op.row.date} couldn't be undone.` : 'retry';
		} catch {
			return 'retry';
		}
	}

	// ---- Changes from the screens ------------------------------------------

	async saveActivity(input: {
		id?: string;
		date: LocalDate;
		type: ActivityType;
		minutes: number;
		note: string;
		photo?: File | null;
		/** A clip, with the still frame made from it. Replaces any photo. */
		video?: { file: File; still: Blob } | null;
		removePhoto?: boolean;
	}) {
		const uid = app.userId;
		if (!uid) return;
		const existing = input.id ? this.activities.find((a) => a.id === input.id) : undefined;
		const row: Activity = {
			id: existing?.id ?? crypto.randomUUID(),
			user_id: uid,
			date: input.date,
			type: input.type,
			minutes: input.minutes,
			note: input.note.trim() || null,
			photo_path: input.removePhoto ? null : (existing?.photo_path ?? null),
			video_path: input.removePhoto ? null : (existing?.video_path ?? null),
			source: existing?.source ?? 'manual',
			created_at: existing?.created_at ?? new Date().toISOString()
		};
		const photo = input.video ? input.video.still : input.photo ? await shrinkImage(input.photo, 1280) : null;
		let video: Blob | null = null;
		if (photo) {
			// Show the photo now, from this phone. The upload follows in the background.
			row.photo_path = `${uid}/${row.id}.jpg`;
			keepLocalPhoto(row.photo_path, photo);
			// A new photo replaces a clip; a new clip replaces whatever was there.
			row.video_path = null;
			if (input.video) {
				video = input.video.file;
				row.video_path = videoPath(uid, row.id, video);
				keepLocalPhoto(row.video_path, video);
			}
		}
		const oldVideo = existing?.video_path && existing.video_path !== row.video_path ? existing.video_path : null;
		await this.enqueue({ kind: 'activity', row, photo, video, oldVideo, removePhoto: input.removePhoto, isNew: !existing });
	}

	async deleteActivity(id: string) {
		const uid = app.userId;
		if (!uid) return;
		const a = this.allActivities.find((x) => x.id === id);
		await this.enqueue({ kind: 'activity-delete', id, user_id: uid, photo_path: a?.photo_path, video_path: a?.video_path });
	}

	/** Saves the day's check-in. Leave a field out to keep what's there: the
	 *  morning energy and the evening Martha day share one row per day. */
	async saveCheckIn(input: { date: LocalDate; energy?: number | null; wholeFoods?: WholeFoods | null; photo?: File | null }) {
		const uid = app.userId;
		if (!uid) return;
		const existing = this.allCheckIns.find((c) => c.user_id === uid && c.date === input.date);
		const row: CheckIn = {
			user_id: uid,
			date: input.date,
			energy: input.energy === undefined ? (existing?.energy ?? null) : input.energy,
			whole_foods: input.wholeFoods === undefined ? (existing?.whole_foods ?? null) : input.wholeFoods,
			photo_path: existing?.photo_path ?? null,
			updated_at: new Date().toISOString()
		};
		const photo = input.photo ? await shrinkImage(input.photo, 1280) : null;
		if (photo) {
			row.photo_path = `${uid}/meal-${row.date}.jpg`;
			keepLocalPhoto(row.photo_path, photo);
		}
		await this.enqueue({ kind: 'checkin', row, photo });
	}

	async setRestDay(date: LocalDate, on: boolean) {
		const uid = app.userId;
		if (!uid) return;
		await this.enqueue({ kind: on ? 'rest' : 'rest-delete', row: { user_id: uid, date } });
	}

	dismissFailures() {
		this.failed = [];
	}
}

export const logs = new Logs();
