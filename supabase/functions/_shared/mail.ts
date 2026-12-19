// Sending email through Gmail (Kim's choice, 19 Dec 2026: free, via an app
// password). The address and app password are Supabase secrets
// (GMAIL_USER, GMAIL_APP_PASSWORD), never in the code. Port 465 (SSL),
// because Supabase blocks the other mail ports.


export function mailReady(): boolean {
	return !!Deno.env.get('GMAIL_USER') && !!Deno.env.get('GMAIL_APP_PASSWORD');
}

export async function sendMail(to: string, mail: { subject: string; html: string; text: string }): Promise<boolean> {
	const user = Deno.env.get('GMAIL_USER');
	const pass = Deno.env.get('GMAIL_APP_PASSWORD');
	if (!user || !pass) return false;
	try {
		// Loaded only when sending, so a problem here can never stop the reminders.
		const { default: nodemailer } = await import('npm:nodemailer@6.9.16');
		const transport = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass: pass.replace(/\s+/g, '') } });
		await transport.sendMail({ from: { name: 'Coach Chet', address: user }, to, subject: mail.subject, html: mail.html, text: mail.text });
		return true;
	} catch (e) {
		console.error('mail: could not send:', e instanceof Error ? e.message : String(e));
		return false;
	}
}
