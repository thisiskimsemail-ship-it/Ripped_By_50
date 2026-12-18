// Chet's Kitchen (Kim's decision, 19 Dec 2026: "more Martha recipes").
// Simple from-scratch recipes for a Melbourne summer into autumn, written in
// Chet's voice. Encouragement to cook, never a word about what anyone ate:
// no calories, no nutrition, no "good" or "bad" food, nothing to earn or burn
// off (CLAUDE.md). Chet talks about Martha's approach in his own words and
// never quotes her here. Shared by the Kitchen page and Chet's Martha day
// comments.

export type Course = 'Breakfast' | 'Lunch' | 'Dinner' | 'Baking' | 'Basics';

export interface Recipe {
	id: string;
	name: string;
	course: Course;
	serves: string;
	time: string;
	/** Chet, selling it. One or two sentences. */
	blurb: string;
	ingredients: string[];
	steps: string[];
}

export const RECIPES: readonly Recipe[] = [
	// ---- Breakfast --------------------------------------------------------
	{
		id: 'overnight-oats',
		name: 'Overnight Oats',
		course: 'Breakfast',
		serves: '2',
		time: '5 min, then overnight',
		blurb: 'Five minutes tonight and breakfast is waiting for you tomorrow. Future you says thanks.',
		ingredients: ['1 cup rolled oats', '1 cup milk', '½ cup plain yoghurt', '1 apple, grated', '½ tsp cinnamon', 'Berries or passionfruit to finish'],
		steps: ['Stir the oats, milk, yoghurt, apple and cinnamon together in a jar or bowl.', 'Cover and leave in the fridge overnight.', 'Top with berries or passionfruit in the morning.']
	},
	{
		id: 'proper-porridge',
		name: 'Proper Porridge',
		course: 'Breakfast',
		serves: '2',
		time: '10 min',
		blurb: 'Stirred slowly, with a pinch of salt. Do it properly and it is a different thing entirely.',
		ingredients: ['1 cup rolled oats', '1 cup water', '1 cup milk', 'A pinch of salt', 'Stewed fruit or a drizzle of honey to finish'],
		steps: ['Put the oats, water, milk and salt in a small pot.', 'Bring to a gentle simmer, stirring often, for five to seven minutes until creamy.', 'Rest for a minute, then top with fruit or honey.']
	},
	{
		id: 'toasted-muesli',
		name: "Brian's Small-Batch Muesli",
		course: 'Breakfast',
		serves: 'About 10 bowls',
		time: '30 min',
		blurb: 'Brian calls it small-batch and artisanal. It is oats in a jar. Make a big one on Sunday and it lasts all week. Very organised. Very Martha.',
		ingredients: ['4 cups rolled oats', '1 cup mixed nuts, roughly chopped', '½ cup pumpkin seeds', '½ cup sunflower seeds', '⅓ cup honey', '⅓ cup olive oil', '1 tsp cinnamon', '1 cup sultanas or chopped dried apricots'],
		steps: [
			'Heat the oven to 160°C and line two trays.',
			'Mix everything except the dried fruit, spread it out on the trays.',
			'Bake for 20 to 25 minutes, stirring halfway, until golden.',
			'Cool completely, stir through the dried fruit, and store in a big jar.'
		]
	},
	{
		id: 'baked-eggs',
		name: 'Baked Eggs in Tomato',
		course: 'Breakfast',
		serves: '2',
		time: '25 min',
		blurb: 'One pan, a few eggs, bread for dipping. A weekend breakfast that looks like a café did it.',
		ingredients: ['1 tbsp olive oil', '1 onion, chopped', '1 clove garlic, chopped', '1 tin crushed tomatoes', '1 tsp smoked paprika', '4 eggs', 'Parsley and crusty bread to serve'],
		steps: [
			'Soften the onion in the oil in a frying pan for five minutes, add the garlic and paprika for one more.',
			'Add the tomatoes and simmer for ten minutes.',
			'Make four little wells, crack in the eggs, put the lid on and cook gently until the whites are set.',
			'Scatter with parsley and serve with bread.'
		]
	},
	{
		id: 'zucchini-fritters',
		name: 'Zucchini Fritters',
		course: 'Breakfast',
		serves: '2 to 3',
		time: '25 min',
		blurb: 'Grate, squeeze, fry. Summer zucchini at its best.',
		ingredients: ['2 zucchini, grated', '½ tsp salt', '2 eggs', '⅓ cup plain flour', '⅓ cup crumbled feta', 'A handful of mint or dill, chopped', 'Olive oil for the pan'],
		steps: [
			'Toss the zucchini with the salt, leave for ten minutes, then squeeze out as much water as you can in a clean tea towel.',
			'Mix with the eggs, flour, feta and herbs.',
			'Fry spoonfuls in a little oil over medium heat, about three minutes a side, until golden.',
			'Serve with yoghurt and a squeeze of lemon.'
		]
	},

	// ---- Lunch ------------------------------------------------------------
	{
		id: 'tomato-basil',
		name: "Brian's Heirloom Tomato Salad",
		course: 'Lunch',
		serves: '2',
		time: '5 min',
		blurb: 'No cooking at all. Brian grows the tomatoes and will tell you every variety by name. Nod along. Summer in a bowl.',
		ingredients: ['4 ripe tomatoes', 'A handful of basil leaves', '2 tbsp good olive oil', 'A pinch of sea salt and pepper', 'Fresh bread to serve'],
		steps: ['Cut the tomatoes into wedges and lay them on a plate.', 'Tear the basil over the top.', 'Drizzle with oil, season, and serve with bread for the juices.']
	},
	{
		id: 'greek-salad',
		name: 'Proper Greek Salad',
		course: 'Lunch',
		serves: '2',
		time: '10 min',
		blurb: 'Chunky, salty, bright. Cut everything big and do not fuss.',
		ingredients: ['2 tomatoes', '1 Lebanese cucumber', '½ red onion', '½ green capsicum', 'A handful of kalamata olives', '100 g feta', '1 tsp dried oregano', '3 tbsp olive oil', '1 tbsp red wine vinegar'],
		steps: ['Cut the vegetables into big chunks and the onion into fine rings.', 'Pile into a bowl with the olives and put the feta on top in one piece.', 'Sprinkle with oregano, pour over the oil and vinegar, and serve.']
	},
	{
		id: 'corn-salad',
		name: 'Charred Corn Salad',
		course: 'Lunch',
		serves: '4',
		time: '20 min',
		blurb: 'Fire up the barbecue for the corn and the whole street will want some.',
		ingredients: ['3 corn cobs', '1 avocado, diced', '1 punnet cherry tomatoes, halved', '½ red onion, finely chopped', 'A handful of coriander', 'Juice of 2 limes', '2 tbsp olive oil', 'Salt'],
		steps: ['Cook the corn on a hot barbecue or grill pan, turning, until charred in spots.', 'Cut the kernels off the cob.', 'Toss with everything else and season well.']
	},
	{
		id: 'hummus',
		name: 'Homemade Hummus',
		course: 'Lunch',
		serves: '4',
		time: '10 min',
		blurb: 'Smoother and nicer than the tub, and done in ten minutes.',
		ingredients: ['1 tin chickpeas, drained (keep the liquid)', '3 tbsp tahini', 'Juice of 1 lemon', '1 small clove garlic', '½ tsp salt', '2 to 4 tbsp of the chickpea liquid', 'Olive oil and paprika to finish'],
		steps: ['Blend the chickpeas, tahini, lemon, garlic and salt.', 'Add the chickpea liquid a spoonful at a time until it is smooth and creamy.', 'Spread in a bowl, swirl with oil and dust with paprika. Serve with flatbread and vegies.']
	},
	{
		id: 'rice-paper-rolls',
		name: 'Rice Paper Roll Night',
		course: 'Lunch',
		serves: '4',
		time: '30 min',
		blurb: 'Lay it all out and let everyone roll their own. Half the fun is the mess.',
		ingredients: ['1 packet rice paper sheets', '100 g rice vermicelli, cooked', '2 carrots, cut into matchsticks', '1 cucumber, cut into matchsticks', 'Lettuce leaves', 'Mint, coriander and Thai basil', 'Cooked prawns, chicken or tofu', 'Sweet chilli or peanut sauce for dipping'],
		steps: [
			'Put all the fillings out on the table in bowls.',
			'Dip a rice paper sheet in warm water for a few seconds until it softens.',
			'Lay it flat, add a little of everything, fold in the sides and roll up tightly.',
			'Dip and enjoy.'
		]
	},
	{
		id: 'potato-salad',
		name: 'Warm Herby Potato Salad',
		course: 'Lunch',
		serves: '4',
		time: '25 min',
		blurb: 'Dressed while the potatoes are warm so they soak it all up. The secret is the timing.',
		ingredients: ['750 g small potatoes', '3 tbsp olive oil', 'Juice of 1 lemon', '1 tsp Dijon mustard', '3 spring onions, sliced', 'A handful of dill and parsley, chopped', 'Salt and pepper'],
		steps: ['Boil the potatoes in salted water until tender, about 15 minutes. Drain and halve.', 'Whisk the oil, lemon and mustard.', 'Toss the warm potatoes with the dressing, spring onions and herbs. Season well.']
	},
	{
		id: 'flatbread',
		name: 'Two-Ingredient Flatbread',
		course: 'Lunch',
		serves: '4 breads',
		time: '20 min',
		blurb: 'Flour and yoghurt. That is it. Bread from your own pan in twenty minutes.',
		ingredients: ['1½ cups self-raising flour, plus extra for dusting', '1 cup thick Greek yoghurt', 'A pinch of salt'],
		steps: [
			'Mix the flour, yoghurt and salt into a soft dough. Knead for a minute on a floured bench.',
			'Cut into four and roll each one out to about the size of your hand, spread wide.',
			'Cook in a hot dry frying pan for a minute or two each side until puffed and spotted brown.'
		]
	},

	// ---- Dinner -----------------------------------------------------------
	{
		id: 'minestrone',
		name: 'Big Pot of Minestrone',
		course: 'Dinner',
		serves: '6',
		time: '50 min',
		blurb: 'One big pot, dinner for days. It gets better on day two.',
		ingredients: ['2 tbsp olive oil', '1 onion, 2 carrots and 2 celery sticks, chopped', '2 cloves garlic, chopped', '1 tin crushed tomatoes', '1.5 litres stock', '1 tin cannellini beans, drained', '1 zucchini, chopped', '½ cup small pasta', 'A handful of spinach', 'Parmesan to serve'],
		steps: [
			'Soften the onion, carrot and celery in the oil for ten minutes. Add the garlic for one more.',
			'Add the tomatoes and stock and simmer for 15 minutes.',
			'Add the beans, zucchini and pasta and cook until the pasta is tender.',
			'Stir in the spinach, season, and serve with parmesan grated over.'
		]
	},
	{
		id: 'lentil-soup',
		name: 'Red Lentil Soup',
		course: 'Dinner',
		serves: '4',
		time: '35 min',
		blurb: 'Cheap, quick, and deeply cosy. Lemon at the end makes it sing.',
		ingredients: ['2 tbsp olive oil', '1 onion and 1 carrot, chopped', '2 cloves garlic', '2 tsp ground cumin', '1½ cups red lentils, rinsed', '1.5 litres stock', 'Juice of ½ lemon'],
		steps: ['Soften the onion and carrot in the oil for eight minutes, then add the garlic and cumin for one more.', 'Add the lentils and stock and simmer for 20 minutes until soft.', 'Blend it smooth or leave it rustic. Squeeze in the lemon and season.']
	},
	{
		id: 'tomato-sauce',
		name: 'The Only Tomato Sauce You Need',
		course: 'Dinner',
		serves: '4',
		time: '30 min',
		blurb: 'Pasta tonight, freeze the other half for a busy night. Organised and delicious.',
		ingredients: ['3 tbsp olive oil', '3 cloves garlic, sliced', '2 tins whole tomatoes', 'A handful of basil', 'Salt', '400 g pasta'],
		steps: [
			'Warm the garlic gently in the oil until it just turns golden.',
			'Add the tomatoes, crush them with a spoon, and simmer for 20 minutes.',
			'Tear in the basil and season. Toss half with cooked pasta and freeze the rest.'
		]
	},
	{
		id: 'lemon-chicken',
		name: 'Lemon and Oregano Chicken',
		course: 'Dinner',
		serves: '4',
		time: '1 hour marinating, 20 min cooking',
		blurb: 'Marinate it in the morning, onto the barbecue at night. Done.',
		ingredients: ['600 g chicken thigh fillets', 'Zest and juice of 1 lemon', '3 tbsp olive oil', '2 cloves garlic, crushed', '2 tsp dried oregano', 'Salt and pepper'],
		steps: ['Mix everything except the chicken, then coat the chicken and leave in the fridge for at least an hour.', 'Cook on a hot barbecue or grill pan for five to six minutes a side until cooked through.', 'Rest for five minutes and serve with a big salad.']
	},
	{
		id: 'fish-parcels',
		name: 'Fish in Paper Parcels',
		course: 'Dinner',
		serves: '2',
		time: '25 min',
		blurb: 'Wrap it, bake it, open it at the table. A little bit of theatre on a weeknight.',
		ingredients: ['2 white fish fillets', '1 lemon, sliced', 'A few sprigs of dill or parsley', '1 small zucchini, sliced', '1 tbsp butter or olive oil', 'Salt and pepper'],
		steps: [
			'Heat the oven to 200°C.',
			'Lay each fillet on a big sheet of baking paper with zucchini underneath and lemon, herbs and butter on top. Season.',
			'Fold the paper into a sealed parcel and bake for 12 to 15 minutes.',
			'Open at the table and enjoy the steam.'
		]
	},
	{
		id: 'roast-veg',
		name: 'Roast Vegetable Tray',
		course: 'Dinner',
		serves: '4',
		time: '50 min',
		blurb: 'Chop, tray, oven, done. The oven does the cooking while you put your feet up.',
		ingredients: ['½ pumpkin, in chunks', '2 capsicums, in chunks', '2 red onions, in wedges', '2 zucchini, in chunks', '1 tin chickpeas, drained', '3 tbsp olive oil', '1 tsp smoked paprika', 'Salt', 'Feta and parsley to finish'],
		steps: ['Heat the oven to 200°C.', 'Toss everything with the oil, paprika and salt on a big tray, spread out.', 'Roast for 40 minutes, turning once, until golden at the edges.', 'Crumble feta and parsley over the top.']
	},
	{
		id: 'frittata',
		name: 'Clean Out the Fridge Frittata',
		course: 'Dinner',
		serves: '4',
		time: '30 min',
		blurb: 'Eggs plus whatever vegies are hanging about. Nothing wasted. Martha would be proud.',
		ingredients: ['8 eggs', '½ cup milk', '2 cups chopped vegetables (spinach, zucchini, capsicum, leftover roast veg)', '½ cup grated cheese', '1 tbsp olive oil', 'Salt and pepper'],
		steps: [
			'Whisk the eggs and milk with salt and pepper.',
			'Soften the vegetables in the oil in an ovenproof frying pan.',
			'Pour in the eggs, scatter the cheese, and cook gently for eight minutes until the edges set.',
			'Finish under a hot grill for three to four minutes until puffed and golden.'
		]
	},
	{
		id: 'pesto-pasta',
		name: "Brian's Garden Pesto",
		course: 'Dinner',
		serves: '4',
		time: '15 min',
		blurb: 'When the basil goes crazy in the garden, Brian makes this and tells everyone it is a family recipe. It is not. It is very good though.',
		ingredients: ['2 big handfuls basil leaves', '⅓ cup pine nuts, toasted', '⅓ cup grated parmesan', '1 clove garlic', '½ cup olive oil', 'Squeeze of lemon', '400 g pasta'],
		steps: ['Blitz the basil, pine nuts, parmesan and garlic, then pour in the oil until smooth.', 'Season, add a squeeze of lemon.', 'Toss through hot pasta with a splash of the pasta water.']
	},
	{
		id: 'san-choy-bow',
		name: 'San Choy Bow',
		course: 'Dinner',
		serves: '4',
		time: '20 min',
		blurb: 'Crunchy lettuce cups, everyone builds their own. Quick, fresh and very fun.',
		ingredients: ['1 tbsp oil', '500 g pork or chicken mince', '2 cloves garlic and a thumb of ginger, grated', '1 tin water chestnuts, chopped', '3 spring onions, sliced', '2 tbsp soy sauce', '1 tbsp oyster sauce', '1 iceberg lettuce, leaves separated'],
		steps: ['Brown the mince in the oil over high heat, breaking it up.', 'Add the garlic and ginger for a minute, then the water chestnuts, sauces and spring onions.', 'Spoon into lettuce cups at the table.']
	},
	{
		id: 'dal',
		name: 'Weeknight Dal',
		course: 'Dinner',
		serves: '4',
		time: '35 min',
		blurb: 'Golden, gently spiced, and on the table with almost no effort. A hug in a bowl.',
		ingredients: ['1 cup red lentils, rinsed', '3 cups water', '1 tsp ground turmeric', '2 tbsp oil or ghee', '1 onion, sliced', '2 cloves garlic', '1 tsp cumin seeds', '1 tin diced tomatoes', 'Salt, coriander and rice to serve'],
		steps: [
			'Simmer the lentils with the water and turmeric for 20 minutes until soft.',
			'Meanwhile, fry the onion in the oil until golden, then add the garlic and cumin seeds for a minute.',
			'Add the tomatoes, cook for five minutes, then stir it all into the lentils.',
			'Season and serve with rice and coriander.'
		]
	},

	// ---- Baking -----------------------------------------------------------
	{
		id: 'no-knead-bread',
		name: 'No-Knead Loaf',
		course: 'Baking',
		serves: '1 loaf',
		time: '10 min, overnight, then 45 min',
		blurb: 'Four ingredients, no kneading, a proper crackly crust. The most impressive thing you will ever make with so little work.',
		ingredients: ['3 cups plain or bread flour', '1½ tsp salt', '¼ tsp dried yeast', '1½ cups lukewarm water'],
		steps: [
			'Stir everything into a shaggy dough in a big bowl. Cover and leave on the bench overnight, 12 to 18 hours.',
			'Put a heavy lidded pot in the oven and heat it to 230°C.',
			'Tip the dough onto a floured bench, fold it over itself a few times into a ball, and rest for 15 minutes.',
			'Drop it into the hot pot on a piece of baking paper. Lid on for 30 minutes, lid off for 15, until deep golden.'
		]
	},
	{
		id: 'banana-bread',
		name: 'Banana Bread',
		course: 'Baking',
		serves: '1 loaf',
		time: '1 hour 10 min',
		blurb: 'For the bananas that went spotty on the bench. Nothing wasted, house smells amazing.',
		ingredients: ['3 very ripe bananas, mashed', '2 eggs', '⅓ cup olive oil or melted butter', '⅓ cup honey or maple syrup', '1 tsp vanilla', '1¾ cups self-raising flour', '1 tsp cinnamon'],
		steps: [
			'Heat the oven to 170°C and line a loaf tin.',
			'Whisk the bananas, eggs, oil, honey and vanilla together.',
			'Fold in the flour and cinnamon until just combined.',
			'Bake for 50 to 60 minutes until a skewer comes out clean.'
		]
	},
	{
		id: 'scones',
		name: 'Lemonade Scones',
		course: 'Baking',
		serves: '12',
		time: '30 min',
		blurb: 'Three ingredients and a hot oven. Afternoon tea sorted, with style.',
		ingredients: ['3 cups self-raising flour', '1 cup cream', '1 cup lemonade', 'Jam and cream to serve'],
		steps: [
			'Heat the oven to 220°C and line a tray.',
			'Stir everything into a soft dough with a butter knife. Do not overwork it.',
			'Pat out to about 3 cm thick and cut into rounds.',
			'Bake close together for 15 minutes until golden on top.'
		]
	},

	// ---- Basics -----------------------------------------------------------
	{
		id: 'stewed-fruit',
		name: 'Stewed Stone Fruit',
		course: 'Basics',
		serves: '4',
		time: '15 min',
		blurb: 'Summer plums and apricots, softened with vanilla. On porridge, on yoghurt, on anything.',
		ingredients: ['6 plums or 8 apricots, halved and stoned', '¼ cup water', '1 vanilla bean, split, or 1 tsp vanilla', 'Strip of orange peel'],
		steps: ['Put everything in a pot with the lid on.', 'Simmer gently for ten minutes until soft and jammy.', 'Keeps in the fridge for a week.']
	},
	{
		id: 'stock',
		name: 'Vegie Scraps Stock',
		course: 'Basics',
		serves: 'About 2 litres',
		time: '1 hour',
		blurb: 'Save your onion ends, carrot tops and celery leaves in a bag in the freezer. When it is full, this.',
		ingredients: ['A big freezer bag of vegetable scraps', '2 bay leaves', '1 tsp peppercorns', '3 litres water'],
		steps: ['Put everything in a big pot and bring to the boil.', 'Simmer gently for 45 minutes.', 'Strain, cool, and freeze in containers for soups and risotto.']
	},
	{
		id: 'salad-dressing',
		name: 'House Dressing',
		course: 'Basics',
		serves: 'A jar',
		time: '2 min',
		blurb: 'Shake it in a jar, keep it in the fridge, use it on everything all week.',
		ingredients: ['½ cup olive oil', '3 tbsp red wine vinegar or lemon juice', '1 tsp Dijon mustard', '1 tsp honey', 'Salt and pepper'],
		steps: ['Put everything in a clean jar.', 'Lid on, shake hard.', 'Keeps in the fridge for two weeks. Shake again before using.']
	},
	{
		id: 'pickled-onions',
		name: "Brian's Pink Pickled Onions",
		course: 'Basics',
		serves: 'A jar',
		time: '10 min, then 30 min',
		blurb: 'Brian pickles everything. These are his best work. Bright pink, tangy, and they make any plate look like a café did it.',
		ingredients: ['1 red onion, finely sliced', '½ cup apple cider vinegar', '½ cup hot water', '1 tsp honey', '1 tsp salt'],
		steps: ['Pack the onion into a clean jar.', 'Stir the vinegar, hot water, honey and salt until dissolved, then pour over.', 'Ready in 30 minutes. Keeps in the fridge for two weeks.']
	}
];

export const recipeById = (id: string) => RECIPES.find((r) => r.id === id) ?? null;
export const COURSES: readonly Course[] = ['Breakfast', 'Lunch', 'Dinner', 'Baking', 'Basics'];

/** Chet's recipe of the day on Home: the same for everyone that day, a new one each day. Basics sit this out. */
export function recipeOfDay(date: string): Recipe {
	const list = RECIPES.filter((r) => r.course !== 'Basics');
	const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
	return list[((day % list.length) + list.length) % list.length];
}
