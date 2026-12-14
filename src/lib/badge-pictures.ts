/**
 * Kim's pictures of Coach Chet for the badges (static/badges/). Each one is
 * hidden until its badge is earned: before that the badge shows a "?".
 * Level 2 and 3 award shows reveal a bonus picture of Chet as a surprise;
 * the shelf always shows the badge's own picture.
 */

const LEVELLED: Record<string, string> = {
	streak: '/badges/streak.jpg',
	regular: '/badges/regular.jpg',
	'long-haul': '/badges/long-haul.jpg',
	'clean-sweep': '/badges/clean-sweep.jpg',
	martha: '/badges/martha.jpg',
	'cheer-squad': '/badges/cheer-squad.jpg',
	comeback: '/badges/comeback.jpg',
	'mixed-bag': '/badges/mixed-bag.jpg',
	'early-bird': '/badges/early-bird.jpg',
	'best-friend': '/badges/best-friend.jpg'
};
const QUEST: Record<string, string> = {
	'photo-finish': '/badges/quest-photo-finish.jpg'
};
export const BONUS = ['/badges/bonus-1.jpg', '/badges/bonus-2.jpg', '/badges/bonus-3.jpg', '/badges/bonus-4.jpg', '/badges/bonus-5.jpg'] as const;

/** The badge's own picture, or null if it doesn't have one. */
export function badgePicture(id: string, quest = false): string | null {
	return (quest ? QUEST[id] : LEVELLED[id]) ?? null;
}

/** The picture the award show reveals: the badge's own at level 1, a bonus Chet at levels 2 and 3. */
export function revealPicture(id: string, level: number): string | null {
	const own = badgePicture(id);
	if (!own || level <= 1) return own;
	const i = Object.keys(LEVELLED).indexOf(id);
	return BONUS[(i * 2 + level) % BONUS.length];
}
