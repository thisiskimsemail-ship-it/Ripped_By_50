// Coach Chet's comment on a Martha day (Kim's decision, 14 Dec 2026): a
// simple from-scratch recipe idea or a gardening tip, taking turns. Written
// lines only, for a Melbourne summer into autumn. Encouragement, never a
// comment on what anyone ate: no calories, diets, "good" or "bad" food, and
// nothing to earn or burn off. Chet talks about Martha's approach in his own
// words and never puts words in her mouth (CLAUDE.md).

export const MARTHA_LEADS = {
	yes: ['Martha day. Love that effort. 🌿', 'Made from scratch. Beautiful work. ✨', 'Martha day in the book. Lovely. 🌱', 'From scratch today. Big tick from me. 🙌'],
	partly: ['Half Martha still counts. Love it. 🌱', 'Half from scratch, all heart. ❤️', 'Half Martha. Every bit made by hand counts. 🌿']
} as const;

export const RECIPES = [
	'Recipe idea: a big tomato and basil salad. Ripe tomatoes, torn basil, olive oil, a pinch of salt. Five minutes, no cooking.',
	'Recipe idea: overnight oats. Oats, milk or yoghurt, a grated apple, cinnamon. Mix tonight, breakfast is done tomorrow.',
	'Recipe idea: quick flatbread. Flour, yoghurt, a pinch of salt. Knead, roll it out, hot dry pan, a minute each side.',
	'Recipe idea: a pot of minestrone. Onion, carrot, celery, a tin of tomatoes, beans, pasta. Makes enough for days.',
	'Recipe idea: zucchini fritters. Grate, squeeze, add an egg, flour and herbs, fry spoonfuls until golden.',
	'Recipe idea: lemon and herb chicken on the barbecue. Marinate in lemon, garlic and oregano for an hour first.',
	'Recipe idea: a frittata. Whisk eggs, add whatever veg is in the fridge, cook low, finish under the grill.',
	'Recipe idea: homemade hummus. Chickpeas, tahini, lemon, garlic, a splash of water. Blend until smooth.',
	'Recipe idea: stewed stone fruit. Halve plums or apricots, a splash of water and a vanilla bean, simmer ten minutes.',
	'Recipe idea: a corn salad. Char corn cobs on the barbecue, cut off the kernels, add lime, coriander and red onion.',
	'Recipe idea: proper porridge. Oats, water and milk, a pinch of salt, stirred slowly. Top with fruit.',
	'Recipe idea: a simple tomato sauce. Garlic in olive oil, a tin of tomatoes, simmer twenty minutes. Freeze half.',
	'Recipe idea: Greek salad. Cucumber, tomato, red onion, olives, feta, oregano, olive oil. Summer in a bowl.',
	'Recipe idea: homemade muesli. Toast oats, seeds and nuts in the oven, then add dried fruit. Keeps for weeks.',
	'Recipe idea: a big pot of lentil soup. Onion, garlic, carrot, red lentils, stock, cumin. Done in half an hour.',
	'Recipe idea: fish parcels. Fish, lemon, herbs and a little butter wrapped in baking paper, fifteen minutes in a hot oven.',
	'Recipe idea: a loaf of no-knead bread. Flour, water, yeast and salt, left overnight, baked in a hot pot.',
	'Recipe idea: roast vegetable tray. Pumpkin, capsicum, red onion and zucchini, olive oil, hot oven, forty minutes.',
	'Recipe idea: homemade pesto. Basil, garlic, parmesan, pine nuts and olive oil, pounded or blitzed.',
	'Recipe idea: a rice paper roll night. Lay everything out and let everyone roll their own.',
	'Recipe idea: baked eggs. Tomato sauce in a pan, make little wells, crack in eggs, lid on until set.',
	'Recipe idea: a potato salad with herbs. Warm potatoes, olive oil, lemon, dill, spring onion.'
] as const;

export const GARDEN_TIPS = [
	'Garden tip: water early in the morning, before the heat. Less is lost to the sun and the roots get a proper drink.',
	'Garden tip: pinch the tops off your basil. It grows bushier and gives you more leaves for longer.',
	'Garden tip: a thick layer of mulch keeps the soil cool and holds water through a hot Melbourne summer.',
	'Garden tip: tomatoes love a stake. Tie them in loosely as they grow and pick them as they colour.',
	'Garden tip: plant a pot of parsley, chives and mint by the back door. Herbs you can grab while cooking.',
	'Garden tip: pick zucchini small. Leave them a few days and they turn into marrows overnight.',
	'Garden tip: water the soil, not the leaves. Wet leaves in the evening invite mildew.',
	'Garden tip: lettuce bolts in the heat. Sow a few seeds every couple of weeks in a spot with afternoon shade.',
	'Garden tip: keep mint in its own pot. In a garden bed it will take over everything.',
	'Garden tip: save your vegetable peelings for compost. Your garden will thank you by autumn.',
	'Garden tip: on a forty degree day, a bit of shade cloth over the veggie patch saves the lot.',
	'Garden tip: deep water twice a week beats a sprinkle every day. Roots grow down to find it.',
	'Garden tip: plant marigolds among the vegetables. Bright, cheerful, and they help keep some pests away.',
	'Garden tip: in March, sow broad beans, garlic and spinach for winter. Autumn is the best planting time of the year.',
	'Garden tip: snip spring onions above the root and they grow back. Free spring onions, all season.',
	'Garden tip: lemon trees love a feed in late summer. A handful of citrus food and a good water.',
	'Garden tip: a pot of cherry tomatoes on a sunny balcony is enough for salads all summer.',
	'Garden tip: let a few coriander plants go to seed. You get coriander seeds for cooking and new plants next year.'
] as const;

/** Day number from a date, so the same day always gives the same tip. */
const dayOf = (date: string) => Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);

/** Chet's Martha day comment: a lead-in, then a recipe one day and a garden tip the next. */
export function marthaComment(o: { date: string; wholeFoods: 'yes' | 'partly'; n: number }): string {
	const day = dayOf(o.date);
	const leads = MARTHA_LEADS[o.wholeFoods];
	const lead = leads[Math.abs(o.n) % leads.length];
	const recipe = day % 2 === 0;
	const list: readonly string[] = recipe ? RECIPES : GARDEN_TIPS;
	const tip = list[Math.abs(Math.floor(day / 2) + o.n) % list.length];
	return `${lead} ${tip}`;
}
