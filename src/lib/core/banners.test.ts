import { describe, expect, it } from 'vitest';
import { bannerForWeek } from './banners.ts';
import type { LocalDate } from './dates.ts';

const five = ['weekly-3.jpg', 'weekly-1.jpg', 'weekly-5.jpg', 'weekly-2.jpg', 'weekly-4.jpg', 'banner-123.jpg'];
const on = (d: string) => bannerForWeek(five, d as LocalDate);

describe('the weekly banner', () => {
	it('starts with the first banner in the first week of the season', () => {
		expect(on('2026-12-14')).toBe('weekly-1.jpg');
		expect(on('2026-12-20')).toBe('weekly-1.jpg'); // Sunday, same week
	});
	it('changes on Monday, not before', () => {
		expect(on('2026-12-21')).toBe('weekly-2.jpg');
		expect(on('2026-12-27')).toBe('weekly-2.jpg');
		expect(on('2026-12-28')).toBe('weekly-3.jpg');
	});
	it('goes round again after the last one', () => {
		expect(on('2027-01-11')).toBe('weekly-5.jpg');
		expect(on('2027-01-18')).toBe('weekly-1.jpg');
	});
	it('copes with the days before the season', () => {
		expect(on('2026-12-13')).toBe('weekly-5.jpg');
	});
	it('sorts ten and over properly, and ignores other files', () => {
		const many = Array.from({ length: 12 }, (_, i) => `weekly-${i + 1}.jpg`);
		expect(bannerForWeek(many, '2027-02-15' as LocalDate)).toBe('weekly-10.jpg');
		expect(bannerForWeek(['banner-1.jpg'], '2026-12-14' as LocalDate)).toBeNull();
	});
});
