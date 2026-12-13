/**
 * Photos you've just picked, kept on this phone so they show straight away
 * while the real upload happens in the background. Keyed by where the photo
 * will live in storage. Nothing here leaves the phone.
 */
const local = new Map<string, string>();

export function keepLocalPhoto(path: string, blob: Blob) {
	const old = local.get(path);
	if (old) URL.revokeObjectURL(old);
	local.set(path, URL.createObjectURL(blob));
}

export function localPhoto(path: string): string | null {
	return local.get(path) ?? null;
}
