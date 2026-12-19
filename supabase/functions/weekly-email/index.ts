// "Send me a test" for Chet's weekly email, from the Me page. Signed in only
// (Supabase checks the sign-in). Sends the caller's own email, with the week
// so far, to the caller only. The real Sunday emails go out from `remind`.

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { localDay } from '../_shared/rules.ts';
import { mondayOf } from '../_shared/quests.ts';
import { mailReady } from '../_shared/mail.ts';
import { sendWeeklyEmail } from '../_shared/weekly-email-send.ts';

const cors = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
	if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
	const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
	const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
	const { data: who } = await admin.auth.getUser(token);
	const user = who?.user;
	if (!user) return json({ error: 'Not signed in' }, 401);
	if (!mailReady()) return json({ result: 'not-set-up' }, 503);

	// One test every 10 minutes is plenty.
	const slot = Math.floor(Date.now() / 600_000);
	const { error: dup } = await admin.from('notifications_sent').insert({ key: `email:test:${user.id}:${slot}` });
	if (dup) return json({ result: 'too-soon' }, 429);

	const { data: profile } = await admin.from('profiles').select('time_zone').eq('id', user.id).maybeSingle();
	const now = new Date();
	const monday = mondayOf(localDay(now, profile?.time_zone || 'Australia/Melbourne'));
	const result = await sendWeeklyEmail(admin, user.id, monday, now, true);
	return json({ result }, result === 'sent' ? 200 : 500);
});
