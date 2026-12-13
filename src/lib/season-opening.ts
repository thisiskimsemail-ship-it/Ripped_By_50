/**
 * The words on the season-opening screens. Coach Chet's, written (never AI).
 * The one quote is Martha's own, from the list Kim supplied (MARTHA_QUOTES);
 * a test checks it is on that list word for word.
 */
export const OPENING_QUOTE = 'I really believe that we can do anything we set our minds to.';

export const OPENING = {
	presents: 'Coach Chet presents',
	today: 'Starts today',
	on: 'Is on',
	hype: 'I have been waiting all year for this.',
	eachLine: 'Ten minutes makes a day count. Rest days count too.',
	scratch: ['Made from scratch.', 'Done properly.', 'One good day at a time.'],
	chet: 'No shortcuts and no fuss. You show up, I make the noise.',
	chetGentle: 'No rush and no fuss. Ten minutes whenever it suits. I am right here.',
	go: "Let's go"
} as const;
