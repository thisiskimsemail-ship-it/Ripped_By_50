/**
 * Push notifications on this phone or browser: turning them on and off, and
 * telling the server when something worth a notification has happened.
 *
 * On an iPhone, push only exists once the app has been added to the home
 * screen and opened from there.
 */

import { PUBLIC_VAPID_KEY } from '$app/env/public';
import { supabase } from './supabase.ts';

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
	const b64 = base64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(base64url.length / 4) * 4, '=');
	const raw = atob(b64);
	const out = new Uint8Array(new ArrayBuffer(raw.length));
	for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
	return out;
}

export type PushStatus =
	| 'checking'
	| 'not-configured' // the app's push key hasn't been set up yet
	| 'needs-home-screen' // iPhone: add to the home screen first
	| 'unsupported' // this browser can't do push
	| 'blocked' // notifications are blocked in the phone's settings
	| 'off'
	| 'on';

class PushState {
	status = $state<PushStatus>('checking');
	busy = $state(false);

	private async registration() {
		return (await navigator.serviceWorker?.getRegistration()) ?? null;
	}

	async refresh() {
		if (!PUBLIC_VAPID_KEY) return (this.status = 'not-configured');
		if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
			const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);
			const installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
			return (this.status = iPhone && !installed ? 'needs-home-screen' : 'unsupported');
		}
		if (Notification.permission === 'denied') return (this.status = 'blocked');
		const sub = await (await this.registration())?.pushManager.getSubscription();
		return (this.status = sub && Notification.permission === 'granted' ? 'on' : 'off');
	}

	/** Ask permission, register this phone, and save it. Returns an error line or ''. */
	async enable(): Promise<string> {
		if (!PUBLIC_VAPID_KEY) return '';
		this.busy = true;
		try {
			const permission = await Notification.requestPermission();
			if (permission !== 'granted') {
				await this.refresh();
				return permission === 'denied' ? '' : 'No worries. You can turn them on any time.';
			}
			const reg = (await this.registration()) ?? (await navigator.serviceWorker.ready);
			const sub =
				(await reg.pushManager.getSubscription()) ??
				(await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUBLIC_VAPID_KEY) }));
			const keys = sub.toJSON().keys;
			if (!keys?.p256dh || !keys.auth) throw new Error('no keys');
			const { error } = await supabase
				.from('push_subscriptions')
				.upsert({ endpoint: sub.endpoint, p256dh: keys.p256dh, auth: keys.auth }, { onConflict: 'endpoint' });
			if (error) throw error;
			this.status = 'on';
			return '';
		} catch {
			await this.refresh();
			return "That didn't work. Check your connection and try again.";
		} finally {
			this.busy = false;
		}
	}

	async disable() {
		this.busy = true;
		try {
			const sub = await (await this.registration())?.pushManager.getSubscription();
			if (sub) {
				await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
				await sub.unsubscribe();
			}
		} finally {
			this.busy = false;
			await this.refresh();
		}
	}
}

export const push = new PushState();

/** Send a test notification to this person's own phones. Returns how many it went to, or null if it failed. */
export async function sendTest(): Promise<number | null> {
	const { data, error } = await supabase.functions.invoke('notify', { body: { kind: 'test' } });
	return error ? null : ((data as { sent?: number })?.sent ?? 0);
}

type Event =
	| { kind: 'activity'; id: string }
	| { kind: 'comment'; id: string }
	| { kind: 'reaction'; target_kind: string; target_id: string; reaction: string }
	| { kind: 'message'; id: string }
	| { kind: 'milestone'; days: number }
	| { kind: 'quest' }
	| { kind: 'badge'; id: string; level: number };

/** Tell the server something happened. It decides who hears about it. Never blocks or fails the app. */
export function announce(event: Event) {
	if (!PUBLIC_VAPID_KEY) return;
	void supabase.functions.invoke('notify', { body: event }).catch(() => undefined);
}
