/**
 * Who's signed in, their profile, and their group. Loaded once at start-up
 * and refreshed after anything changes them. Screens read from `app`.
 */

import type { Session } from '@supabase/supabase-js';
import { localDateOf } from './core/dates';
import { localPhoto } from './local-photos.ts';
import { supabase } from './supabase';

export interface Profile {
	id: string;
	display_name: string;
	photo_path: string | null;
	time_zone: string;
	roast_level: 'off' | 'mild' | 'spicy';
	passes_per_week: number;
	muted: boolean;
	quiet_start: string;
	quiet_end: string;
	nudges_on: boolean;
	nudge_first: string;
	nudge_second: string;
	/** Tough week switch: on up to and including this date. */
	tough_week_until: string | null;
	/** AI Coach Chet: on only if this person switched it on. */
	ai_coach: boolean;
	/** How much group news they want: everything, the important bits, or reminders only. */
	notify_level: 'all' | 'important' | 'reminders';
	/** Their dog's name, if they have told Chet. A nickname can follow a comma. */
	dog_name: string | null;
	/** Coach Chet's Sunday wrap-up email. On unless they turn it off. */
	weekly_email: boolean;
}

export interface Group {
	id: string;
	name: string;
	invite_code: string;
	banner_path: string | null;
}

export interface Member {
	user_id: string;
	role: 'owner' | 'member';
	profile: Pick<Profile, 'id' | 'display_name' | 'photo_path' | 'time_zone' | 'dog_name'>;
}

export interface Season {
	id: string;
	group_id: string;
	name: string;
	start_date: string;
	end_date: string;
	team_goal_days: number;
}

class AppState {
	ready = $state(false);
	session = $state<Session | null>(null);
	profile = $state<Profile | null>(null);
	group = $state<Group | null>(null);
	members = $state<Member[]>([]);
	season = $state<Season | null>(null);

	/**
	 * The app is the challenge (Kim's decision, 14 Dec 2026): once the season is
	 * on, nothing from before its first day is shown or counted anywhere. This is
	 * that first day, or '' before the season starts (then everything shows).
	 */
	get challengeFrom(): string {
		const s = this.season;
		if (!s) return '';
		return localDateOf(new Date(), this.profile?.time_zone) >= s.start_date ? s.start_date : '';
	}

	get userId() {
		return this.session?.user.id ?? null;
	}
	get myRole() {
		return this.members.find((m) => m.user_id === this.userId)?.role ?? null;
	}

	async start() {
		const { data } = await supabase.auth.getSession();
		this.session = data.session;
		supabase.auth.onAuthStateChange((_event, session) => {
			const changedUser = session?.user.id !== this.session?.user.id;
			this.session = session;
			if (changedUser) void this.load();
		});
		await this.load();
		this.ready = true;
	}

	/** Reload profile, group, members and the current season. */
	async load() {
		if (!this.session) {
			this.profile = null;
			this.group = null;
			this.members = [];
			this.season = null;
			return;
		}
		const uid = this.session.user.id;

		const { data: profile } = await supabase
			.from('profiles')
			.select('id, display_name, photo_path, time_zone, roast_level, passes_per_week, muted, quiet_start, quiet_end, nudges_on, nudge_first, nudge_second, tough_week_until, ai_coach, dog_name, notify_level, weekly_email')
			.eq('id', uid)
			.single();
		this.profile = profile;

		// Stage 1 has one group per person. Use the one joined first.
		const { data: membership } = await supabase
			.from('group_members')
			.select('group_id, groups (id, name, invite_code, banner_path)')
			.eq('user_id', uid)
			.order('joined_at')
			.limit(1)
			.maybeSingle();
		const group = (membership?.groups as unknown as Group | null) ?? null;
		this.group = group;

		if (!group) {
			this.members = [];
			this.season = null;
			return;
		}

		const [{ data: members }, { data: seasons }] = await Promise.all([
			supabase
				.from('group_members')
				.select('user_id, role, profile:profiles (id, display_name, photo_path, time_zone, dog_name)')
				.eq('group_id', group.id)
				.order('joined_at'),
			supabase
				.from('seasons')
				.select('*')
				.eq('group_id', group.id)
				.order('start_date', { ascending: false })
		]);
		this.members = (members as unknown as Member[]) ?? [];
		this.season = pickCurrentSeason(seasons ?? [], localDateOf(new Date(), profile?.time_zone));
	}

	async signOut() {
		await supabase.auth.signOut();
	}
}

/** The season running today, else the next one, else the most recent. */
export function pickCurrentSeason(seasons: Season[], today: string) {
	const running = seasons.find((s) => s.start_date <= today && today <= s.end_date);
	if (running) return running;
	const upcoming = seasons.filter((s) => s.start_date > today).sort((a, b) => a.start_date.localeCompare(b.start_date));
	return upcoming[0] ?? seasons[0] ?? null;
}

export const app = new AppState();

/** A short-lived link to a private photo (profile or post). */
/** True while your tough week switch is on. */
export function toughWeekOn(today: string): boolean {
	const until = app.profile?.tough_week_until;
	return !!until && until >= today;
}

/** True when Coach Chet should be gentle with you: roasts off, or a tough week. */
export function gentleNow(today: string): boolean {
	return app.profile?.roast_level === 'off' || toughWeekOn(today);
}

export async function photoUrl(bucket: string, path: string | null): Promise<string | null> {
	if (!path) return null;
	// A photo picked on this phone moments ago: show it without waiting for the upload.
	const mine = localPhoto(path);
	if (mine) return mine;
	const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60);
	return data?.signedUrl ?? null;
}
