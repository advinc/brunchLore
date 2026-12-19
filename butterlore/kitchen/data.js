/* ButterLore content. Everything here ships with the page; nothing is fetched from anywhere else. */

// Pantry basics most kitchens have. They count as "on hand" for matching and are never added to a shopping list.
window.BL_STAPLES = ['salt', 'black pepper', 'cooking oil', 'water'];

// Ingredient groups for the pantry checklist.
window.BL_GROUPS = {
  'Fridge': ['eggs', 'butter', 'milk', 'cream', 'cheddar or jack cheese', 'parmesan or pecorino', 'feta', 'gruyère or swiss', 'ham', 'tofu', 'miso paste', 'lemons', 'limes'],
  'Meat and fish': ['chicken thighs', 'steak', 'pork shoulder', 'ground beef', 'shrimp'],
  'Produce': ['onions', 'red onion', 'garlic', 'fresh ginger', 'bell peppers', 'tomatoes', 'cucumbers', 'potatoes', 'leeks', 'green onions', 'bananas', 'fresh herbs', 'chili pepper'],
  'Pantry shelf': ['spaghetti', 'noodles', 'rice', 'cooked rice', 'lentils', 'canned chickpeas', 'canned black beans', 'canned tomatoes', 'tomato paste', 'flour', 'sugar', 'brown sugar', 'baking powder', 'baking soda', 'active dry yeast', 'bread', 'tortillas', 'peanut butter', 'honey', 'olive oil', 'olives', 'broth', 'frozen peas', 'kombu or dashi'],
  'Spices and sauces': ['soy sauce', 'vinegar', 'ground cumin', 'paprika', 'garam masala', 'chili flakes', 'bay leaves', 'dill', 'thyme']
};

// Recipes. "needs" must be ticked (or a staple) to count as a match; "extras" are nice but optional.
window.BL_RECIPES = [
  { id: 'shakshuka', name: 'Shakshuka', from: 'North Africa and the Middle East', mins: 30,
    needs: ['eggs', 'canned tomatoes', 'onions', 'garlic', 'bell peppers', 'ground cumin', 'paprika'], extras: ['feta', 'fresh herbs'],
    steps: ['Soften sliced onion and pepper in oil over medium heat, about 8 minutes.', 'Add garlic, cumin and paprika and stir for 1 minute.', 'Pour in the tomatoes, season and simmer until thick, about 10 minutes.', 'Make little wells, crack in the eggs, cover and cook until the whites set.', 'Finish with crumbled feta and herbs. Serve with bread for dragging through the sauce.'] },
  { id: 'cacio', name: 'Cacio e pepe', from: 'Rome, Italy', mins: 20,
    needs: ['spaghetti', 'parmesan or pecorino', 'black pepper'], extras: ['butter'],
    steps: ['Boil the pasta in well-salted water, using a little less water than usual so it gets starchy.', 'Toast lots of cracked pepper in a dry pan, then add a ladle of pasta water.', 'Move the pasta into the pan a minute before it is done and toss.', 'Off the heat, add finely grated cheese a handful at a time, tossing and adding splashes of water until glossy.'] },
  { id: 'aglio', name: 'Spaghetti aglio e olio', from: 'Naples, Italy', mins: 15,
    needs: ['spaghetti', 'garlic', 'olive oil', 'chili flakes'], extras: ['fresh herbs', 'parmesan or pecorino'],
    steps: ['Boil the pasta in salted water.', 'Warm thinly sliced garlic in plenty of olive oil over low heat until just golden.', 'Add chili flakes, then the drained pasta and a splash of its water.', 'Toss until the oil turns silky. Add chopped parsley if you have it.'] },
  { id: 'friedrice', name: 'Egg fried rice', from: 'China', mins: 15,
    needs: ['cooked rice', 'eggs', 'soy sauce', 'green onions', 'garlic'], extras: ['frozen peas', 'ham', 'shrimp'],
    steps: ['Day-old rice works best because it is drier.', 'Scramble the eggs in a very hot oiled pan and set aside.', 'Fry garlic and the white parts of the green onions, then add the rice and press it against the pan.', 'Add peas or meat, the eggs and soy sauce. Toss and finish with the green tops.'] },
  { id: 'chana', name: 'Chana masala', from: 'North India', mins: 35,
    needs: ['canned chickpeas', 'onions', 'garlic', 'fresh ginger', 'canned tomatoes', 'garam masala', 'ground cumin'], extras: ['chili pepper', 'lemons', 'fresh herbs'],
    steps: ['Brown a chopped onion slowly in oil, about 10 minutes.', 'Add grated garlic and ginger, then the cumin and garam masala, and stir for a minute.', 'Add the tomatoes and cook down until the oil shines at the edges.', 'Add the drained chickpeas and a splash of water and simmer 15 minutes. Finish with lemon.'] },
  { id: 'omelette', name: 'French omelette', from: 'France', mins: 5,
    needs: ['eggs', 'butter'], extras: ['fresh herbs', 'gruyère or swiss'],
    steps: ['Beat 3 eggs with a pinch of salt until the color is even.', 'Melt butter in a nonstick pan over medium heat until it foams.', 'Pour in the eggs and stir quickly with a spatula while shaking the pan.', 'When just set but still glossy, roll it onto the plate, seam side down.'] },
  { id: 'quesadilla', name: 'Quesadillas', from: 'Mexico', mins: 10,
    needs: ['tortillas', 'cheddar or jack cheese'], extras: ['canned black beans', 'green onions', 'chili pepper'],
    steps: ['Scatter cheese and any extras over half a tortilla and fold it.', 'Cook in a dry or lightly oiled pan over medium heat until golden and melted, turning once.', 'Rest a minute, then cut into wedges.'] },
  { id: 'blackbean', name: 'Black bean soup', from: 'Cuba', mins: 35,
    needs: ['canned black beans', 'onions', 'garlic', 'bell peppers', 'ground cumin', 'broth'], extras: ['bay leaves', 'vinegar', 'limes'],
    steps: ['Soften onion and pepper in oil, then add garlic and cumin.', 'Add the beans with their liquid, the broth and a bay leaf.', 'Simmer 20 minutes, then mash or blend part of it for body.', 'Brighten with a splash of vinegar or lime.'] },
  { id: 'pancakes', name: 'Buttermilk-style pancakes', from: 'United States', mins: 25, card: '/melted-butter-in-pancakes/',
    needs: ['flour', 'baking powder', 'sugar', 'milk', 'eggs', 'butter'], extras: ['lemons'],
    steps: ['Whisk 1 1/2 cups flour, 1 tbsp sugar, 2 tsp baking powder and a pinch of salt.', 'Whisk 1 1/4 cups milk, 1 egg and 3 tbsp melted butter. A squeeze of lemon in the milk gives a buttermilk tang.', 'Stir wet into dry until just combined. Lumps are fine.', 'Cook on a buttered griddle over medium heat. Flip when bubbles pop and stay open.'] },
  { id: 'croque', name: 'Croque monsieur', from: 'Paris, France', mins: 20,
    needs: ['bread', 'ham', 'gruyère or swiss', 'butter', 'flour', 'milk'], extras: [],
    steps: ['Make a quick white sauce: melt 1 tbsp butter, stir in 1 tbsp flour, whisk in 2/3 cup milk and cook until thick.', 'Build ham and cheese sandwiches and spread a little sauce inside.', 'Toast in butter until golden on both sides.', 'Top with more sauce and cheese and broil until bubbling.'] },
  { id: 'tamago', name: 'Tamagoyaki (rolled omelette)', from: 'Japan', mins: 10,
    needs: ['eggs', 'sugar', 'soy sauce'], extras: ['kombu or dashi'],
    steps: ['Beat 3 eggs with 1 tsp sugar and 1/2 tsp soy sauce.', 'Pour a thin layer into an oiled pan over medium-low heat.', 'When nearly set, roll it to one side, add another thin layer and let it run under the roll.', 'Keep rolling layer by layer, then slice.'] },
  { id: 'peanutnoodles', name: 'Peanut noodles', from: 'Pan-Asian home cooking', mins: 15,
    needs: ['noodles', 'peanut butter', 'soy sauce', 'garlic', 'limes', 'honey'], extras: ['green onions', 'cucumbers', 'chili flakes'],
    steps: ['Cook the noodles.', 'Whisk peanut butter, soy sauce, grated garlic, lime juice and honey with hot water until pourable.', 'Toss with the noodles and top with sliced green onion and cucumber.'] },
  { id: 'greeksalad', name: 'Greek village salad', from: 'Greece', mins: 10,
    needs: ['tomatoes', 'cucumbers', 'red onion', 'feta', 'olives', 'olive oil'], extras: ['vinegar', 'bell peppers'],
    steps: ['Cut tomatoes and cucumber into chunks and slice the onion thin.', 'Add olives and a slab of feta on top.', 'Season, then pour on good olive oil and a splash of vinegar.'] },
  { id: 'lemonchicken', name: 'Crispy lemon-garlic chicken thighs', from: 'Mediterranean home cooking', mins: 40,
    needs: ['chicken thighs', 'lemons', 'garlic'], extras: ['thyme', 'potatoes'],
    steps: ['Pat the thighs very dry and season well. A dry surface browns better.', 'Start skin side down in a cold oiled pan, then turn the heat to medium and let the fat render until crisp, about 15 minutes.', 'Turn, add smashed garlic and lemon slices, and roast at 425°F.', 'Cook until a thermometer reads 165°F in the thickest part, which is the USDA safe minimum for poultry.'] },
  { id: 'adobo', name: 'Chicken adobo', from: 'The Philippines', mins: 50,
    needs: ['chicken thighs', 'soy sauce', 'vinegar', 'garlic', 'bay leaves', 'black pepper'], extras: ['rice'],
    steps: ['Combine chicken with soy sauce, vinegar, lots of crushed garlic, bay leaves and whole or cracked pepper.', 'Simmer covered about 30 minutes, until the chicken reaches 165°F and is tender.', 'Lift out the chicken and brown it in a hot pan, then reduce the sauce and pour it back over.', 'Serve with rice.'] },
  { id: 'mujaddara', name: 'Mujaddara', from: 'The Levant', mins: 45,
    needs: ['lentils', 'rice', 'onions', 'ground cumin'], extras: ['cucumbers', 'lemons'],
    steps: ['Fry thinly sliced onions slowly in plenty of oil until deep brown and crisp. Save half for the top.', 'Simmer the lentils 15 minutes, then add rice, cumin, salt and water to cover by an inch.', 'Cover and cook gently until the rice is tender.', 'Fold in half the onions and pile the rest on top.'] },
  { id: 'gallopinto', name: 'Gallo pinto', from: 'Costa Rica and Nicaragua', mins: 20,
    needs: ['cooked rice', 'canned black beans', 'onions', 'bell peppers'], extras: ['eggs', 'fresh herbs'],
    steps: ['Soften chopped onion and pepper in oil.', 'Add the beans with a little of their liquid and simmer a few minutes.', 'Fold in the cold rice until it takes on the color of the beans.', 'Serve with a fried egg for breakfast.'] },
  { id: 'panzanella', name: 'Panzanella', from: 'Tuscany, Italy', mins: 20,
    needs: ['bread', 'tomatoes', 'cucumbers', 'red onion', 'olive oil', 'vinegar'], extras: ['fresh herbs'],
    steps: ['Tear stale bread into chunks and toast them.', 'Salt chopped tomatoes and let them sit 10 minutes to release their juice.', 'Toss everything with olive oil and vinegar and let it rest 15 minutes so the bread drinks it up.'] },
  { id: 'potatoleek', name: 'Potato leek soup', from: 'France', mins: 40,
    needs: ['potatoes', 'leeks', 'butter', 'broth'], extras: ['cream', 'thyme'],
    steps: ['Wash the leeks well, since grit hides between layers. Slice and soften them in butter.', 'Add peeled, diced potatoes and broth to cover.', 'Simmer until soft, about 20 minutes, then blend.', 'Stir in a little cream. Served cold, it becomes vichyssoise.'] },
  { id: 'bananabread', name: 'Banana bread', from: 'United States', mins: 70,
    needs: ['bananas', 'flour', 'sugar', 'eggs', 'butter', 'baking soda'], extras: ['brown sugar'],
    steps: ['Mash 3 very ripe bananas with 1/3 cup melted butter.', 'Stir in 3/4 cup sugar, 1 egg and 1 tsp baking soda, then 1 1/2 cups flour and a pinch of salt.', 'Bake in a greased loaf pan at 350°F for about 55 to 65 minutes, until a skewer comes out clean.'] },
  { id: 'gingerale', name: 'Homemade ginger ale', from: 'University of Illinois Extension', mins: 15, safety: true,
    needs: ['fresh ginger', 'lemons', 'sugar', 'active dry yeast'], extras: [],
    steps: ['Put 1 cup sugar and 1/8 tsp active dry yeast in a clean 2-liter plastic soda bottle and shake gently.', 'Mix 2 tbsp grated fresh ginger, 3 tbsp lemon juice and 1/2 cup water, and funnel it in.', 'Fill with water, cap it and turn the bottle gently to mix.', 'Leave at room temperature 24 to 48 hours, until the bottle feels hard and does not squeeze.', 'Refrigerate 24 hours before opening, slowly, over the sink.', 'Safety: use a plastic bottle, never glass. A bottle left too long can burst.'],
    source: ['University of Illinois Extension recipe', 'https://extension.illinois.edu/sites/default/files/sauerkraut_and_ginger_ale_recipes.pdf'] },
  { id: 'pulledpork', name: 'Smoked pulled pork', from: 'American barbecue', mins: 600,
    needs: ['pork shoulder', 'brown sugar', 'paprika'], extras: ['vinegar', 'chili flakes'],
    steps: ['Rub the shoulder with brown sugar, paprika, salt and pepper. Marinate or rest it in the fridge, never on the counter.', 'Keep the smoker between 225 and 300°F the whole time, which is the USDA guidance. Use one thermometer for the smoker and one for the meat.', 'The USDA safe minimum for whole cuts of pork is 145°F with a 3-minute rest. For pulled pork, pitmasters keep going until it is fall-apart tender.', 'Rest it, pull it apart and splash with a little vinegar and chili.'],
    source: ['USDA FSIS: Smoking meat and poultry', 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/smoking-meat-and-poultry'] },
  { id: 'fridgepickles', name: 'Refrigerator dill pickles', from: 'Home preserving', mins: 20,
    needs: ['cucumbers', 'vinegar', 'garlic', 'dill', 'sugar'], extras: ['chili flakes'],
    steps: ['Slice cucumbers into spears and pack them in a clean jar with garlic and dill.', 'Bring equal parts vinegar and water to a boil with a spoon of salt and a pinch of sugar.', 'Pour over, cool, lid and refrigerate. They are ready in a day.', 'These are fridge pickles, not shelf-stable. For canning, use a tested recipe from the National Center for Home Food Preservation.'],
    source: ['National Center for Home Food Preservation', 'https://nchfp.uga.edu/'] },
  { id: 'steak', name: 'Pan steak with butter baste', from: 'Steakhouse classic', mins: 20,
    needs: ['steak', 'butter', 'garlic'], extras: ['thyme'],
    steps: ['Pat the steak dry and salt it well. Browning comes from the Maillard reaction, and water gets in its way.', 'Sear in a very hot oiled pan, turning every minute or so.', 'Add butter, garlic and thyme and spoon the foaming butter over the top.', 'USDA safe minimum for steak is 145°F, then rest at least 3 minutes.'] },
  { id: 'miso', name: 'Miso soup', from: 'Japan', mins: 15,
    needs: ['miso paste', 'tofu', 'green onions'], extras: ['kombu or dashi'],
    steps: ['Heat dashi, or water with a piece of kombu, until steaming. Do not boil.', 'Add cubed tofu and warm through.', 'Turn off the heat and whisk in miso through a strainer. Boiling dulls its flavor.', 'Top with sliced green onion.'] },
  { id: 'jollof', name: 'Jollof rice', from: 'West Africa', mins: 60,
    needs: ['rice', 'canned tomatoes', 'tomato paste', 'onions', 'bell peppers', 'broth'], extras: ['chili pepper', 'bay leaves', 'thyme'],
    steps: ['Blend tomatoes, pepper, half an onion and chili until smooth.', 'Fry the rest of the onion, then the tomato paste until it darkens.', 'Add the blend, thyme and bay and cook down until thick and the oil rises.', 'Stir in rinsed rice and broth, cover tightly and cook on low until tender. A little crust on the bottom is prized.'] }
];

// Tipping guide (Emily Post Institute, general tipping guide).
window.BL_TIPS = [
  ['Sit-down restaurant', '15 to 20% of the bill before tax'],
  ['Buffet', '10% before tax'],
  ['Bartender', '$1 to $2 a drink, or 15 to 20% of the tab'],
  ['Takeout', 'Optional. About 10% for curbside service or a large, complicated order'],
  ['Counter service and tip jars', 'Optional. Tip now and then when someone goes the extra mile'],
  ["Maître d'", 'Not expected for seating you. $10 to $20 if they find you a table on a busy night'],
  ['Valet', '$2 to $5 when your car is brought back']
];

// Where to eat, what to wear.
window.BL_VENUES = [
  ['Diner, counter or food truck', 'Casual', 'Clean and comfortable. Jeans and sneakers are right at home.'],
  ['Brunch spot or café', 'Casual to dressy casual', 'Nice jeans or chinos with a crisp top. Brunch is for looking rested, even when you are not.'],
  ['Bistro or neighborhood favorite', 'Dressy casual', 'Slacks or a skirt with a blouse, knit or open-collar shirt. A blazer never hurts.'],
  ['Rooftop, hotel bar or lounge', 'Dressy casual to cocktail', 'Many lounges post a dress code and turn away athletic wear. Check the venue site before you go.'],
  ['Steakhouse or supper club', 'Business casual to cocktail', 'Sport coat or a dark suit, a dress or dressy separates. Some still ask for jackets.'],
  ['Tasting menu or fine dining', 'Cocktail, sometimes jacket required', 'Dark suit and tie, or a cocktail dress. After 6 p.m., go one notch dressier.'],
  ['Gala dinner', 'Black tie or white tie', 'Follow the invitation. Black tie means a tuxedo or a floor-length gown or dressy cocktail dress.']
];

window.BL_CODES = [
  ['White tie', 'Floor-length evening gown, long gloves optional. Black tailcoat, white wing-collar shirt, white bow tie and vest, black patent shoes.'],
  ['Black tie', 'Floor-length gown, dressy cocktail dress or your dressiest little black dress. Black tuxedo, white shirt, black bow tie, black patent shoes.'],
  ['Black tie optional', 'Evening gown, cocktail dress or dressy separates. A tuxedo, or a dark suit with a white shirt and a conservative tie.'],
  ['Cocktail or semiformal', 'Short cocktail dress, little black dress, or a long dressy skirt and top. Dark business suit, dress shirt and tie.'],
  ['Business casual or dressy casual', 'Skirt or slacks with a blouse or knit top, or a dress. Blazer or sport coat with slacks or chinos; tie optional.'],
  ['Casual', 'Sundress, skirt, nice jeans or chinos with a plain top or polo. Loafers or clean sneakers.']
];

// Food history and food science timeline.
window.BL_TIMELINE = [
  ['About 12,000 BC', 'People in the Middle East and Asia dry foods in the sun, one of the oldest ways to make food last.', 'nchfp'],
  ['About 10,000 BC', 'Fermentation goes back so far that barley for beer is one reason people settled down to farm.', 'nchfp'],
  ['1795', "Napoleon's government offers a 12,000-franc prize for a new way to preserve food.", 'nal'],
  ['1809', 'Nicolas Appert, a Paris confectioner, wins the prize by heating food in sealed glass bottles.', 'nal'],
  ['1810', 'Peter Durand uses tin cans, based on Appert\u2019s method.', 'nchfp'],
  ['1851', 'Raymond Chevalier-Appert patents the pressure retort, the ancestor of the pressure canner.', 'nchfp'],
  ['1864', 'Louis Pasteur links microorganisms to food spoilage, explaining why Appert\u2019s method worked.', 'nchfp'],
  ['1912', 'Louis-Camille Maillard describes what happens when sugars and amino acids are heated together: the browning behind toast, seared steak and coffee.', 'npr'],
  ['1920s', 'Scientists learn that nitrites in curing salts hold back the bacterium that causes botulism.', 'nchfp'],
  ['1924', 'Clarence Birdseye founds Birdseye Seafoods, after watching people in the Arctic freeze fish fast in bitter cold.', 'birdseye'],
  ['1930', 'Birdseye is granted a patent for his packaging and quick-freezing system.', 'birdseye'],
  ['1945', 'Percy Spencer of Raytheon files a patent for microwave cooking after a candy bar in his pocket melted near radar equipment.', 'spencer'],
  ['1947', 'The first commercial microwave, the Radarange, goes on sale. It stands about 6 feet tall, weighs about 750 pounds and costs about $3,000.', 'spencer'],
  ['1953', 'USDA chemist John E. Hodge publishes the model of the Maillard reaction that cooks and food scientists still use.', 'npr']
];

window.BL_SOURCES = {
  nchfp: ['National Center for Home Food Preservation (University of Georgia)', 'https://nchfp.uga.edu/resources/entry/historical-origins-of-food-preservation'],
  nal: ['USDA National Agricultural Library: canning', 'https://www.nal.usda.gov/exhibits/ipd/canning'],
  npr: ['NPR: 100 years ago, Maillard taught us why food tastes better cooked', 'https://www.npr.org/blogs/thesalt/2012/10/10/162636059/100-years-ago-maillard-taught-us-why-our-food-tastes-better-cooked'],
  birdseye: ['Lemelson-MIT: Clarence Birdseye', 'https://lemelson.mit.edu/resources/clarence-birdseye'],
  spencer: ['Lemelson-MIT: Percy Spencer', 'https://lemelson.mit.edu/resources/percy-spencer'],
  fsis: ['USDA FSIS: Smoking meat and poultry', 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/smoking-meat-and-poultry'],
  illinois: ['University of Illinois Extension: ginger ale recipe', 'https://extension.illinois.edu/sites/default/files/sauerkraut_and_ginger_ale_recipes.pdf'],
  post_tips: ['Emily Post Institute: general tipping guide', 'https://emilypost.com/advice/general-tipping-guide'],
  post_attire: ['Emily Post Institute: attire guide', 'https://emilypost.com/advice/attire-guide-dress-codes-from-casual-to-white-tie'],
  post_dining: ['Emily Post Institute: top questions for dining out', 'https://emilypost.com/advice/top-questions-for-dining-out'],
  ttu: ['Texas Tech University: dining etiquette', 'https://www.depts.ttu.edu/rawlsbusiness/about/cmc/resources/success/DiningEtiquette.pdf'],
  fsgov: ['FoodSafety.gov: report a problem with food', 'https://www.foodsafety.gov/report/problem/'],
  cdc: ['CDC: health department directories', 'https://www.cdc.gov/public-health-gateway/php/communications-resources/health-department-directories.html'],
  ftc: ['FTC: final rule banning fake reviews and testimonials (2024)', 'https://www.ftc.gov/news-events/news/press-releases/2024/08/federal-trade-commission-announces-final-rule-banning-fake-reviews-testimonials'],
  chefstore: ['US Foods: CHEF\u2019STORE', 'https://www.usfoods.com/why-us-foods/chef-store']
};

// Chef tips (house advice).
window.BL_CHEF_TIPS = [
  ['Mise en place', 'French for "put in place." Chop, measure and line everything up before the pan gets hot. Restaurant kitchens run on it.'],
  ['Dry before you sear', 'Pat meat and fish dry. Browning is the Maillard reaction, and surface water keeps the pan too cool for it.'],
  ['Season the water', 'Pasta water should taste pleasantly salty. It is your one chance to season the noodle itself.'],
  ['Trust a thermometer', 'Color lies. USDA safe minimums: poultry 165°F, ground meat 160°F, whole cuts of beef, pork and lamb 145°F with a 3-minute rest.'],
  ['Keep knives sharp', 'A sharp knife goes where you aim it. A dull one slips.'],
  ['Toast your spices', 'A minute in a dry pan or in hot oil wakes up ground and whole spices.'],
  ['Taste as you go', 'Salt, acid, fat and heat. If a dish tastes flat, it usually wants a pinch of salt or a squeeze of lemon.'],
  ['Deglaze the pan', 'Those browned bits stuck to the pan are flavor. Splash in broth, wine or water and scrape them into a sauce.'],
  ['Cold butter, flaky pastry', 'Keep butter cold for biscuits and pie crust. The little pieces turn to steam in the oven and puff the layers.'],
  ['Rest the meat', 'Give roasts and steaks a few minutes before slicing so the juices stay put.']
];

// Appliances worth knowing.
window.BL_GEAR = [
  ['Induction cooktop', 'Heats the pan itself with a magnetic field, so it reacts as fast as gas. Needs pans a magnet sticks to.', 'Searing, candy, delicate sauces'],
  ['Combi steam oven', 'Roasts with dry heat, steam or both at once. A restaurant staple that now comes in home sizes.', 'Crusty bread, juicy roasts, reheating without drying'],
  ['Immersion circulator (sous vide)', 'Holds a water bath at an exact temperature so food cooks evenly edge to edge.', 'Steak, eggs, custards'],
  ['Pellet or offset smoker', 'Low, steady heat and wood smoke for hours. Aim for 225 to 300°F, per USDA.', 'Pulled pork, brisket, smoked fish'],
  ['Pressure canner', 'The only safe way to can low-acid foods at home, using tested recipes.', 'Beans, stock, vegetables'],
  ['Vacuum sealer', 'Pulls the air out of bags to slow freezer burn. Pairs with sous vide.', 'Bulk buying, marinating'],
  ['Stand mixer', 'Kneads dough and whips cream without tiring.', 'Bread, meringue, cake'],
  ['Ice cream machine', 'Churns while it freezes so ice crystals stay tiny.', 'Ice cream, sorbet, gelato'],
  ['Food dehydrator', 'Low heat and moving air, the oldest preserving trick in a box.', 'Jerky, dried fruit, herbs']
];

// Keep up with the world of food: stable, official sites.
window.BL_WATCH = [
  ['MICHELIN Guide', 'Restaurant picks and stars from cities around the world.', 'https://guide.michelin.com/'],
  ['James Beard Foundation', 'America\u2019s best-known food awards, plus recipes and chef news.', 'https://www.jamesbeard.org/'],
  ["The World's 50 Best Restaurants", 'A yearly global list and its regional editions.', 'https://www.theworlds50best.com/'],
  ['PBS Food', 'Cooking shows and food documentaries, many free to stream.', 'https://www.pbs.org/food/'],
  ['TasteAtlas', 'A world map of traditional dishes and where to try them.', 'https://www.tasteatlas.com/']
];

window.BL_REVIEW_SITES = [
  ['Google Maps', 'https://www.google.com/maps'],
  ['Yelp', 'https://www.yelp.com/'],
  ['Tripadvisor', 'https://www.tripadvisor.com/'],
  ['OpenTable', 'https://www.opentable.com/']
];

// BrunchLore cards about food.
window.BL_CARDS = [
  ['Napoleon and the birth of canning', '/napoleon-and-the-birth-of-canning/'],
  ['Ketchup was once fish sauce', '/ketchup-was-once-fish-sauce/'],
  ['Baking powder history', '/baking-powder-history/'],
  ['Breakfast cereal was health food', '/breakfast-cereal-was-health-food/'],
  ['Where does sugar go when it dissolves?', '/where-does-sugar-go-when-it-dissolves/'],
  ['Who named brunch?', '/who-named-brunch/'],
  ['The pepperoni roll of coal country', '/pepperoni-roll-coal-country/'],
  ['Puffed rice and marshmallows', '/puffed-rice-and-marshmallows/']
];
