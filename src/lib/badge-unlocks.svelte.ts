/**
 * Spots a badge level this phone hasn't seen yet, so Home can show the
 * unlock screen and Coach Chet can mention it in the group chat. The first
 * time a phone looks, nothing is new: what is already earned just sits on
 * the shelf. The Streak badge is left to the streak milestone screen, which
 * celebrates the same days.
 */

import { app } from './app-state.svelte.ts';
import { badgeDataReady, badgesFor } from './badge-data.svelte.ts';
import { newUnlocks, seenFrom, type SeenLevels } from './core/badges.ts';
import type { LocalDate } from './core/dates.ts';
import { announce } from './push.svelte.ts';
import type { BadgeId } from '../../supabase/functions/_shared/badges.ts';

const keyFor = (uid: string) => `rb50:badges-seen:${uid}`;

function read(uid: string): SeenLevels | null {
	try {
		const raw = localStorage.getItem(keyFor(uid));
		const seen = raw ? JSON.parse(raw) : null;
		return seen && typeof seen === 'object' ? seen : null;
	} catch {
		return null;
	}
}

class BadgeUnlocks {
	/** Waiting to be shown, biggest first. */
	queue = $state<{ id: BadgeId; level: number }[]>([]);

	check(today: LocalDate) {
		const uid = app.userId;
		if (!uid || !badgeDataReady()) return;
		const states = badgesFor(uid, today);
		if (!states) return;
		const seen = read(uid);
		const fresh = newUnlocks(seen, states);
		// Remember the highest level seen, so a level lost and won again isn't news twice.
		const now = seenFrom(states);
		for (const [id, level] of Object.entries(seen ?? {})) now[id as BadgeId] = Math.max(now[id as BadgeId] ?? 0, Number(level) || 0);
		try {
			localStorage.setItem(keyFor(uid), JSON.stringify(now));
		} catch {
			return; // Can't remember, so don't celebrate: it would show every time.
		}
		const show = fresh.filter((f) => f.id !== 'streak');
		if (!show.length) return;
		for (const f of show) announce({ kind: 'badge', id: f.id, level: f.level });
		this.queue = [...this.queue, ...show.filter((f) => !this.queue.some((q) => q.id === f.id))];
	}

	done() {
		this.queue = this.queue.slice(1);
	}
}

export const badgeUnlocks = new BadgeUnlocks();
