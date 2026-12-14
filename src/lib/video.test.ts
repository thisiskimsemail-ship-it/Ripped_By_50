import { describe, expect, it, vi } from 'vitest';
vi.mock('./supabase.ts', () => ({ supabase: {} }));
import { isVideo, MAX_VIDEO_BYTES, VIDEO_LINES, videoExt, videoPath, videoProblem } from './video.ts';

describe('video checks', () => {
	it('accepts a short, small clip', () => {
		expect(videoProblem(12, 20 * 1024 * 1024)).toBeNull();
		expect(videoProblem(30.2, 1000)).toBeNull();
	});
	it('says when a clip is too long or too big', () => {
		expect(videoProblem(31, 1000)).toBe(VIDEO_LINES.tooLong);
		expect(videoProblem(10, MAX_VIDEO_BYTES + 1)).toBe(VIDEO_LINES.tooBig);
	});
	it("says when a clip won't open", () => {
		expect(videoProblem(NaN, 1000)).toBe(VIDEO_LINES.unreadable);
		expect(videoProblem(0, 1000)).toBe(VIDEO_LINES.unreadable);
	});
	it('knows a video from a photo', () => {
		expect(isVideo(new File([], 'a.mov', { type: 'video/quicktime' }))).toBe(true);
		expect(isVideo(new File([], 'a.jpg', { type: 'image/jpeg' }))).toBe(false);
		expect(isVideo(new File([], 'clip.MP4'))).toBe(true);
	});
	it("stores each clip in its owner's folder, under a fresh name", () => {
		const f = new File([], 'a.mov', { type: 'video/quicktime' });
		expect(videoExt(f)).toBe('mov');
		expect(videoPath('u1', 'x', f)).toMatch(/^u1\/x-[a-z0-9]+\.mov$/);
	});
	it('every line follows the voice rules', () => {
		for (const line of Object.values(VIDEO_LINES)) expect(line).not.toMatch(/!.*!/);
	});
});
