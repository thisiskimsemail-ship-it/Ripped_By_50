// Keeps the app opening offline. Built files are cached on install; pages are
// always fetched fresh when there's reception (so updates appear at once) and
// served from cache when there isn't.
// It also shows push notifications and opens the app when one is tapped.

import { assets, immutable, prerendered } from '$app/manifest';
import { version } from '$app/env';

const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `ripped-${version}`;

// Manifest paths are relative to the app's base path; turn them into full paths.
const scope = new URL(sw.registration.scope).pathname;
const toPath = (p: string) => (p.startsWith('/') ? p : scope + p);
const ASSETS = [...immutable, ...assets, ...prerendered].map((f) => toPath(f.path));
const HOME = toPath('');

sw.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(ASSETS))
			.then(() => sw.skipWaiting())
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
			.then(() => sw.clients.claim())
	);
});

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== sw.location.origin) return;

	// Built assets never change for a given version: cache first.
	// Pages are different: always ask the network first, so a new version of
	// the app shows up straight away. The saved copy is only for when there's
	// no reception.
	if (request.mode !== 'navigate' && ASSETS.includes(url.pathname)) {
		event.respondWith(caches.match(url.pathname).then((hit) => hit ?? fetch(request)));
		return;
	}

	// Everything else: network first, fall back to cache when offline.
	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			try {
				const response = await fetch(request);
				if (response.ok && response.type === 'basic') cache.put(request, response.clone());
				return response;
			} catch {
				const hit = (await cache.match(request)) ?? (await caches.match(url.pathname)) ?? (await cache.match(HOME));
				if (hit) return hit;
				throw new Error('Offline and not cached');
			}
		})()
	);
});

// ---- Notifications ---------------------------------------------------------
// The server sends { title, body, url, tag }. Show it; a tap opens the app there.

sw.addEventListener('push', (event) => {
	let data: { title?: string; body?: string; url?: string; tag?: string; icon?: string } = {};
	try {
		data = event.data?.json() ?? {};
	} catch {
		data = { body: event.data?.text() };
	}
	event.waitUntil(
		sw.registration.showNotification(data.title || 'Ripped by 50', {
			body: data.body ?? '',
			tag: data.tag,
			icon: toPath(data.icon ? data.icon.replace(/^\//, '') : 'icons/icon-192.png'),
			badge: toPath('icons/icon-192.png'),
			data: { url: data.url || '/' }
		})
	);
});

sw.addEventListener('notificationclick', (event) => {
	event.notification.close();
	const url = new URL((event.notification.data as { url?: string })?.url || '/', sw.location.origin).href;
	event.waitUntil(
		(async () => {
			const windows = await sw.clients.matchAll({ type: 'window', includeUncontrolled: true });
			const open = windows[0];
			if (open) {
				await open.focus();
				if ('navigate' in open) await open.navigate(url).catch(() => undefined);
			} else {
				await sw.clients.openWindow(url);
			}
		})()
	);
});
