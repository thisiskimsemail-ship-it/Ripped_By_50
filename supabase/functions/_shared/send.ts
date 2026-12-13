// Sending push notifications. Shared by the `notify` and `health` functions.
// Runs on Supabase only (it needs the private push key, which lives there).

import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { shouldNotify, wantsNews, type NewsKind, type Push, isGentle } from './rules.ts';

/** Load the push keys. Returns an error message if they're missing or the wrong shape. */
export function setUpPush(): { ok: true } | { ok: false; error: string; detail?: string } {
	// Pasted keys often pick up spaces, line breaks or trailing "=". Tidy them.
	const tidy = (name: string) => (Deno.env.get(name) ?? '').replace(/\s+/g, '').replace(/=+$/, '');
	const publicKey = tidy('VAPID_PUBLIC_KEY');
	const privateKey = tidy('VAPID_PRIVATE_KEY');
	const subject = tidy('VAPID_SUBJECT');
	if (!publicKey || !privateKey || !subject) return { ok: false, error: 'Push keys are not set up' };
	try {
		webpush.setVapidDetails(subject, publicKey, privateKey);
		return { ok: true };
	} catch (err) {
		// Says what's the wrong shape, never the value.
		return { ok: false, error: 'Push keys are not valid', detail: String((err as Error).message) };
	}
}

/** Send one notification to every phone a person has registered. Returns how many went. */
export async function deliver(admin: SupabaseClient, userId: string, push: Push): Promise<number> {
	let count = 0;
	const { data: subs } = await admin.from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', userId);
	for (const sub of subs ?? []) {
		try {
			await webpush.sendNotification(
				{ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
				JSON.stringify(push),
				{ TTL: 60 * 60 * 4 }
			);
			count++;
		} catch (err) {
			// 404 or 410: that phone has turned notifications off. Forget it.
			const status = (err as { statusCode?: number }).statusCode;
			if (status === 404 || status === 410) await admin.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
			else console.error('push failed', status, (err as Error).message);
		}
	}
	return count;
}

/** Everyone who shares a group with this person (not including them). */
export async function groupmates(admin: SupabaseClient, userId: string): Promise<string[]> {
	const { data: mine } = await admin.from('group_members').select('group_id').eq('user_id', userId);
	const groups = (mine ?? []).map((g) => g.group_id);
	if (!groups.length) return [];
	const { data: others } = await admin.from('group_members').select('user_id').in('group_id', groups).neq('user_id', userId);
	return [...new Set((others ?? []).map((o) => o.user_id))];
}

/**
 * Tell these people about one thing, once. `key` names the thing; if it has
 * been sent before, nothing happens. Skips anyone muted, in quiet hours, or
 * who has chosen not to hear about this `kind` of news.
 * `build(gentle)` makes the wording; gentle is true for people with roasts off.
 */
export async function tell(
	admin: SupabaseClient,
	key: string,
	recipients: string[],
	build: (gentle: boolean) => Push,
	kind: NewsKind
): Promise<{ sent: number; skipped?: string }> {
	if (!recipients.length) return { sent: 0 };
	const { error: dup } = await admin.from('notifications_sent').insert({ key });
	if (dup) return { sent: 0, skipped: 'already sent' };

	const { data: people } = await admin
		.from('profiles')
		.select('id, muted, time_zone, quiet_start, quiet_end, roast_level, tough_week_until, notify_level')
		.in('id', recipients);
	const now = new Date();
	let sent = 0;
	for (const person of people ?? []) {
		if (!shouldNotify(person, now) || !wantsNews(person.notify_level, kind)) continue;
		sent += await deliver(admin, person.id, build(isGentle(person, now)));
	}
	return { sent };
}
