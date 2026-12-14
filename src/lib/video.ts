/**
 * Short videos on sessions, fit checks and chat. Kept inside Supabase's free
 * tier: up to 30 seconds and 50 MB, stored privately, deleted after 60 days
 * (the still frame stays). The phone makes the still frame itself; it is
 * saved as the post's photo, so everything that shows photos keeps working.
 */
import { supabase } from './supabase.ts';

export const MAX_VIDEO_SECONDS = 30;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
/** Videos pause past 80% of the free 1 GB. Photos carry on. */
export const VIDEO_SPACE_LIMIT = 0.8 * 1024 * 1024 * 1024;
export const VIDEO_KEEP_DAYS = 60;

export const VIDEO_LINES = {
	tooLong: `That clip is over ${MAX_VIDEO_SECONDS} seconds. Trim it in Photos and try again.`,
	tooBig: 'That clip is too big to send. A shorter one will do it.',
	full: 'Video space is nearly full, so videos are paused for now. Photos still work.',
	unreadable: "That video wouldn't open. Try another one, or a photo.",
	gone: 'Video no longer available. Videos are kept for 60 days.'
} as const;

export function isVideo(file: File | Blob | null | undefined): boolean {
	if (!file) return false;
	if (file.type) return file.type.startsWith('video/');
	return 'name' in file && /\.(mov|mp4|m4v|webm)$/i.test(file.name);
}

/** Where a clip lives: the owner's folder, a name that is never reused. */
export function videoPath(userId: string, id: string, file: Blob): string {
	return `${userId}/${id}-${Date.now().toString(36)}.${videoExt(file)}`;
}

/** The file ending to store a clip under. */
export function videoExt(file: Blob): string {
	if (file.type === 'video/quicktime') return 'mov';
	if (file.type === 'video/webm') return 'webm';
	return 'mp4';
}

/** Checks the length and size before anything is uploaded. Pure, so it can be tested. */
export function videoProblem(seconds: number, bytes: number): string | null {
	if (!Number.isFinite(seconds) || seconds <= 0) return VIDEO_LINES.unreadable;
	if (seconds > MAX_VIDEO_SECONDS + 0.5) return VIDEO_LINES.tooLong;
	if (bytes > MAX_VIDEO_BYTES) return VIDEO_LINES.tooBig;
	return null;
}

/** True while there is room for another video. If the check can't run, allow it: the 50 MB limit still holds. */
export async function roomForVideo(): Promise<boolean> {
	const { data, error } = await supabase.rpc('storage_used_bytes');
	if (error || typeof data !== 'number') return true;
	return data < VIDEO_SPACE_LIMIT;
}

/** Plain dark still with a play mark, for when a frame can't be read. */
function placeholderStill(): Promise<Blob> {
	const c = document.createElement('canvas');
	c.width = 720;
	c.height = 720;
	const ctx = c.getContext('2d')!;
	ctx.fillStyle = '#1b1535';
	ctx.fillRect(0, 0, 720, 720);
	ctx.fillStyle = '#ff2d95';
	ctx.beginPath();
	ctx.moveTo(300, 260);
	ctx.lineTo(300, 460);
	ctx.lineTo(470, 360);
	ctx.closePath();
	ctx.fill();
	return new Promise((r, j) => c.toBlob((b) => (b ? r(b) : j(new Error('No still'))), 'image/jpeg', 0.85));
}

/**
 * Reads a picked clip: its length, and a still frame (JPEG, at most 1280 px)
 * to show before it plays. Returns a line to show instead if it won't do.
 */
export async function readVideo(file: File): Promise<{ still: Blob; seconds: number } | { problem: string }> {
	const url = URL.createObjectURL(file);
	const v = document.createElement('video');
	v.muted = true;
	v.playsInline = true;
	v.preload = 'auto';
	v.src = url;
	try {
		await new Promise<void>((resolve, reject) => {
			v.onloadedmetadata = () => resolve();
			v.onerror = () => reject(new Error('unreadable'));
			setTimeout(() => reject(new Error('timeout')), 15000);
		});
		const seconds = v.duration;
		const problem = videoProblem(seconds, file.size);
		if (problem) return { problem };
		let still: Blob;
		try {
			v.currentTime = Math.min(0.5, seconds / 2);
			await new Promise<void>((resolve, reject) => {
				v.onseeked = () => resolve();
				setTimeout(() => reject(new Error('timeout')), 5000);
			});
			const scale = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
			const c = document.createElement('canvas');
			c.width = Math.round(v.videoWidth * scale);
			c.height = Math.round(v.videoHeight * scale);
			if (!c.width || !c.height) throw new Error('no frame');
			c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
			still = await new Promise((r, j) => c.toBlob((b) => (b ? r(b) : j(new Error('no still'))), 'image/jpeg', 0.85));
		} catch {
			still = await placeholderStill();
		}
		return { still, seconds };
	} catch {
		return { problem: VIDEO_LINES.unreadable };
	} finally {
		v.removeAttribute('src');
		v.load();
		URL.revokeObjectURL(url);
	}
}

export async function uploadVideo(path: string, blob: Blob): Promise<{ error: { message: string; statusCode?: string } | null }> {
	// Each clip gets its own path, so an upload that already went through
	// (and is being retried) counts as done.
	const { error } = await supabase.storage.from('videos').upload(path, blob, { contentType: blob.type || 'video/mp4' });
	if (error && (/exists/i.test(error.message) || String((error as { statusCode?: string }).statusCode) === '409')) return { error: null };
	return { error: error as { message: string; statusCode?: string } | null };
}

export function removeVideo(path: string | null | undefined) {
	if (path) void supabase.storage.from('videos').remove([path]);
}

export type Picked = { kind: 'photo'; file: File } | { kind: 'video'; file: File; still: Blob } | { kind: 'problem'; line: string };

/** One call for every "add photo or video" button: checks a clip and makes its still. */
export async function readPicked(file: File): Promise<Picked> {
	if (!isVideo(file)) return { kind: 'photo', file };
	if (file.size > MAX_VIDEO_BYTES) return { kind: 'problem', line: VIDEO_LINES.tooBig };
	if (!(await roomForVideo())) return { kind: 'problem', line: VIDEO_LINES.full };
	const read = await readVideo(file);
	if ('problem' in read) return { kind: 'problem', line: read.problem };
	return { kind: 'video', file, still: read.still };
}
