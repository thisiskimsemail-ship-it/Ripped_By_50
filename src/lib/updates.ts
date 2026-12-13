/**
 * Keeps the app up to date.
 *
 * A home-screen app is rarely closed: the phone just puts it to sleep, so
 * without this it would keep running the version it first loaded. Each time
 * the app comes back to the front we ask for the latest version, and when a
 * new one has taken over we reload once to use it. If someone is in the
 * middle of typing, the reload waits until they've finished.
 */

let started = false;
let waiting = false;

function typing(): boolean {
	const el = document.activeElement;
	return (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && el.value.trim() !== '';
}

function reloadIfSafe() {
	if (!waiting || typing()) return;
	waiting = false;
	location.reload();
}

export function keepUpToDate() {
	if (started || !('serviceWorker' in navigator)) return;
	started = true;

	// Only reload when a new version replaces an old one, not on first install.
	let hadController = !!navigator.serviceWorker.controller;
	navigator.serviceWorker.addEventListener('controllerchange', () => {
		if (!hadController) {
			hadController = true;
			return;
		}
		waiting = true;
		reloadIfSafe();
	});

	const check = () => void navigator.serviceWorker.getRegistration().then((reg) => reg?.update().catch(() => undefined));
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState !== 'visible') return;
		reloadIfSafe();
		check();
	});
	// Finished typing: now is a good moment.
	document.addEventListener('focusout', () => setTimeout(reloadIfSafe, 300));
	// And once an hour while the app stays open.
	setInterval(check, 60 * 60 * 1000);
}
