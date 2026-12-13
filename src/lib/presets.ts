// Photos the owner loaded before someone signed in (see the preset_photos
// migration). Each person can fetch only their own.
import { supabase } from './supabase.ts';

export type PresetKind = 'avatar' | 'banner';

export async function loadPreset(kind: PresetKind): Promise<Blob | null> {
	const { data: path, error } = await supabase.rpc('my_preset_photo', { photo_kind: kind });
	if (error || typeof path !== 'string' || !path) return null;
	const { data: blob } = await supabase.storage.from('presets').download(path);
	return blob ?? null;
}

// Copy the owner's preset banner into a new group's own folder. Best effort:
// the group still works without it, and the banner can be added later.
export async function applyPresetBanner(groupId: string): Promise<void> {
	const blob = await loadPreset('banner');
	if (!blob) return;
	const path = `${groupId}/banner-${Date.now()}.jpg`;
	const { error } = await supabase.storage
		.from('group-media')
		.upload(path, blob, { contentType: blob.type || 'image/jpeg' });
	if (error) return;
	await supabase.from('groups').update({ banner_path: path }).eq('id', groupId);
}
