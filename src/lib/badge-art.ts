/**
 * The picture inside each badge: simple line drawings on a 24 by 24 grid,
 * drawn here so they match the app and need no image files. Fixed text
 * written by us, never anything a person typed.
 */

export const BADGE_GLYPHS: Record<string, string> = {
	// ---- Levelled badges
	streak: '<path d="M13 2 5 13.5h6L10 22l8-11.5h-6z"/>',
	regular: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 9.5h16M8 3v4M16 3v4M9 14.6l2.2 2.2 4-4.3"/>',
	'long-haul': '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V9.5M10 2.5h4M12 2.5v4M18.2 6.8l1.3-1.3"/>',
	'clean-sweep': '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z"/>',
	martha: '<path d="M12 2.5v6M12 8.5c-4.2 3.2-4.2 9 0 13 4.2-4 4.2-9.8 0-13zM12 8.5v13"/>',
	'cheer-squad': '<path d="M4 10v4l3 .5 9 4.5V5l-9 4.5zM19 9.5c1 1.5 1 3.5 0 5M7 14.5 8.5 20"/>',
	comeback: '<path d="M8 5 4 9l4 4M4 9h9a6 6 0 0 1 0 12H9"/>',
	'mixed-bag': '<circle cx="7.5" cy="7.5" r="3.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><path d="M7.5 13.5l4 7h-8zM17 13.5l3.5 3.5-3.5 3.5-3.5-3.5z"/>',
	'early-bird': '<path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 6v3M4.8 10.2l2 2M19.2 10.2l-2 2M8 21.5h8"/>',
	'best-friend':
		'<g fill="currentColor" stroke="none"><circle cx="6.5" cy="10.3" r="1.8"/><circle cx="10" cy="6.3" r="1.8"/><circle cx="14" cy="6.3" r="1.8"/><circle cx="17.5" cy="10.3" r="1.8"/><path d="M12 11.5c-3 0-5.5 3-5 5.5.4 2 2.5 2.3 5 2.3s4.6-.3 5-2.3c.5-2.5-2-5.5-5-5.5z"/></g>',
	// ---- Side quests, one each
	'photo-finish': '<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8.5 7l1.5-2.5h4L15.5 7"/>',
	'double-feature': '<rect x="5" y="5" width="5.5" height="14" rx="1"/><rect x="13.5" y="5" width="5.5" height="14" rx="1"/>',
	'full-house': '<path d="M3.5 11.5 12 4l8.5 7.5M6 10v10h12V10M10 20v-5h4v5"/>',
	'cheer-squad-quest': '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
	'weekend-shift': '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
	'long-walk': '<path d="M8 21c0-5 8-5 8-9s-8-4-8-9"/><circle cx="8" cy="3" r="1.2" fill="currentColor"/><circle cx="8" cy="21" r="1.2" fill="currentColor"/>',
	'something-new': '<path d="M11 3l1.8 5.7 5.7 1.8-5.7 1.8L11 18l-1.8-5.7-5.7-1.8 5.7-1.8zM19 16v5M16.5 18.5h5"/>',
	'checked-in': '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 3h6v3H9zM8.8 13.2l2.3 2.3 4.2-4.6"/>',
	'early-edition': '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.5 1.5M5 4.5 3 6.5M19 4.5l2 2"/>',
	'martha-week': '<path d="M5 10h14v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM3 10h18M9.5 7c0-1.2 1-1.2 1-2.5M14 7c0-1.2 1-1.2 1-2.5"/>',
	synchronised: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
	'perfect-week': '<path d="M4 19h16M4.5 15.5 3.5 7l4.5 3.5L12 5l4 5.5L20.5 7l-1 8.5z"/>'
};

/** The side quest "Cheer Squad" shares its name with a levelled badge, so its picture has its own key. */
export const questGlyph = (questId: string) => BADGE_GLYPHS[questId === 'cheer-squad' ? 'cheer-squad-quest' : questId] ?? BADGE_GLYPHS['clean-sweep'];
