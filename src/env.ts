import { defineEnvVars } from '@sveltejs/kit/env';

// Settings read from .env (see .env.example). All are public by design:
// they're built into the app and only work within the database privacy rules.
export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: {
		public: true,
		static: true,
		description: 'The Supabase project address, e.g. https://xyz.supabase.co'
	},
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: {
		public: true,
		static: true,
		description: 'Supabase publishable (anon) key. Never the secret key.'
	},
	PUBLIC_VAPID_KEY: {
		public: true,
		static: true,
		// Optional: without it the app runs, with notifications switched off.
		schema: (value) => value || undefined,
		description: 'The PUBLIC half of the push notification key pair. Never the private half.'
	}
});
