// Written by hand for this app: pet names with where each comes from, and words too new for the 1913 dictionary in origins.js.
// Loaded only when "Pet names" or "Word origins" is opened. Character and brand names are left out on purpose.
(function (root) {
  'use strict';
  function rows(s) { return s.trim().split('\n').map(function (l) { var p = l.trim().split('|'); return { name: p[0], from: p[1] }; }); }
  root.TM_PETS = {
    feels: {
      'Food': rows(`Biscuit|From French words meaning "twice cooked"
        Mochi|Japanese rice cake
        Waffles|From Dutch "wafel"
        Pickle|Probably from a Dutch word for brine
        Olive|From Latin "oliva"
        Peanut|English, from pea and nut
        Ginger|The spice, a name that reached English from India by way of Greek and Latin
        Nori|Japanese edible seaweed
        Taco|Mexican Spanish
        Noodle|From German "Nudel"
        Maple|The tree and its syrup, from Old English
        Pepper|From Latin "piper", borrowed from an Indian language
        Churro|Spanish fried dough
        Miso|Japanese soybean paste
        Pretzel|From German "Brezel"
        Dumpling|English, first recorded around 1600
        Honey|From Old English "hunig"
        Nacho|A Spanish short form of Ignacio, and the snack named after Ignacio Anaya
        Crumpet|English griddle cake
        Basil|The herb, from a Greek word meaning royal
        Tofu|Japanese, from Chinese
        Clementine|The small orange, and a name from Latin for mild or merciful
        Toffee|British English, a variant of taffy
        Kimchi|Korean pickled vegetables
        Fig|From Latin "ficus"
        Latte|Italian for milk`),
      'Nature': rows(`Willow|The tree, from Old English
        Clover|The plant, from Old English
        Fern|The plant, from Old English
        Hazel|The nut tree and its color, from Old English
        Juniper|The evergreen, from Latin "juniperus"
        Moss|The plant, from an Old English word for bog
        River|From Old French, from Latin "ripa", a bank
        Sage|The herb, from Latin "salvia"
        Aspen|The tree, from Old English
        Briar|A thorny bush, from Old English
        Pebble|A small smooth stone, from Old English
        Daisy|From Old English for "day's eye", because it opens in the morning
        Bramble|A blackberry bush, from Old English
        Marigold|From Mary and gold
        Acorn|From Old English "aecern"
        Thistle|The prickly plant, from Old English
        Bluebell|The flower, from blue and bell
        Canyon|From Spanish "cañón"
        Tundra|From Russian, borrowed from Sami
        Cedar|The tree, from Greek "kedros"
        Rosemary|The herb, from Latin for "dew of the sea"
        Petal|From Greek "petalon", a leaf`),
      'Sky and space': rows(`Luna|Latin for moon
        Nova|Latin for new, used for a star that suddenly brightens
        Comet|From Greek for "long-haired"
        Orion|The hunter in Greek myth, and the constellation
        Stella|Latin for star
        Cosmo|From Greek "kosmos", order or the universe
        Sirius|The Dog Star, from Greek for glowing or scorching
        Vega|A bright star, from an Arabic phrase for the swooping eagle
        Aurora|Roman goddess of the dawn
        Eclipse|From Greek for a failing to appear
        Rigel|A star in Orion, from Arabic for foot
        Lyra|The constellation, from Greek for lyre
        Zephyr|From Zephyrus, the Greek west wind
        Halo|From Greek "halos", the ring around the sun or moon
        Twilight|Middle English, the light between day and night
        Mars|The Roman god of war, and the planet
        Altair|A star in Aquila, from Arabic for the flying eagle
        Misty|From Old English "mist"`),
      'Myths': rows(`Argos|The faithful dog of Odysseus in the Odyssey
        Freya|Norse goddess of love, whose name means lady
        Juno|Queen of the Roman gods
        Apollo|Greek and Roman god of music and light
        Thor|Norse god of thunder, whose name means thunder
        Persephone|Greek goddess of spring and queen of the underworld
        Bastet|Egyptian goddess shown as a cat
        Odin|Chief of the Norse gods
        Athena|Greek goddess of wisdom
        Hermes|Messenger of the Greek gods
        Pandora|From Greek words for all and gifts
        Loki|The trickster of Norse myth
        Iris|Greek goddess of the rainbow
        Atlas|The Titan who holds up the sky
        Calypso|The nymph who kept Odysseus on her island
        Fenrir|The giant wolf of Norse myth
        Echo|The Greek nymph who could only repeat others
        Phoenix|The bird that rises from its own ashes
        Selene|Greek goddess of the moon
        Griffin|A beast that is half eagle and half lion`),
      'Old-fashioned': rows(`Mabel|From Latin "amabilis", lovable
        Otis|From a surname, from an old Germanic word for wealth
        Pearl|The gem, from Old French "perle"
        Winston|From an Old English place name
        Hattie|A short form of Harriet
        Gus|A short form of Augustus or Gustav
        Dottie|A short form of Dorothy, Greek for "gift of God"
        Archie|A short form of Archibald
        Mildred|From Old English words for mild and strength
        Walter|From old Germanic words for rule and army
        Beatrice|From Latin, usually explained as "she who makes happy"
        Percy|From a French place name
        Agnes|From Greek "hagnos", pure
        Felix|Latin for happy or lucky
        Edith|From Old English words for riches and war
        Rufus|Latin for red-haired
        Ada|From an old Germanic word for noble
        Stanley|From Old English for a stony clearing
        Maude|A medieval form of Matilda
        Barnaby|An English form of Barnabas
        Fido|From Latin for "I trust"`),
      'Colors and coats': rows(`Shadow|From Old English "sceadu"
        Ash|What a fire leaves, from Old English
        Rusty|The color of rust, from Old English
        Smudge|English, a blurry mark
        Domino|The mask and the spotted tile, from French
        Copper|The metal, from Latin for "metal of Cyprus"
        Snowy|From Old English "snaw"
        Patches|English, for a coat of many pieces
        Onyx|The stone, from Greek for claw or fingernail
        Amber|Fossil resin, from Arabic by way of French
        Blanca|Spanish for white
        Speckles|English, small spots
        Ebony|The dark wood, from Greek "ebenos"
        Dusty|From Old English "dust"
        Indigo|The blue dye, from Greek for "Indian"
        Bruno|From an old Germanic word for brown
        Kuro|Japanese for black
        Shiro|Japanese for white
        Freckles|From an Old Norse word for freckles
        Sorrel|A light reddish brown, from Old French`),
      'Silly': rows(`Bumble|English, to move clumsily
        Wiggles|English, for one who can't sit still
        Noodles|From German "Nudel", and an old word for a silly person
        Ziggy|A short form of Sigmund or Siegfried
        Pumpernickel|German rye bread
        Doodle|English, first a fool and later a scribble
        Kazoo|American English, probably named for its sound
        Button|From Old French "boton"
        Socks|From Latin "soccus", a light shoe
        Wobbles|English, for a shaky walker
        Gizmo|American slang from the 1940s for a gadget
        Bandit|From Italian "bandito", an outlaw
        Rascal|From an Old French word for rabble
        Tater|A dialect form of potato
        Zigzag|From French, probably from German
        Bonkers|British slang for mad
        Muffin|English, of uncertain origin
        Banjo|The instrument, probably of African origin
        Hiccup|English, named for its sound
        Boomerang|From an Aboriginal language of New South Wales
        Giggles|English, named for its sound`)
    },
    // A few extra ones for each kind of animal.
    kinds: {
      'Dog': rows(`Scout|From Old French for "to listen"
        Ranger|One who roams, from range
        Fetch|From Old English
        Barkley|From an English surname meaning birch clearing, with a bark in it
        Digger|One who digs, from Middle English`),
      'Cat': rows(`Whiskers|From an old word for a small brush
        Mittens|From Old French "mitaine"
        Neko|Japanese for cat
        Gato|Spanish for cat
        Minou|French pet word for a cat
        Pounce|English, to spring`),
      'Rabbit or small pet': rows(`Thimble|From Old English, from thumb
        Hops|English, for one who does
        Usagi|Japanese for rabbit
        Nibbles|English, tiny bites
        Whisk|From Old Norse, a quick light sweep
        Burrow|English, a rabbit's hole`),
      'Bird': rows(`Piper|One who plays the pipe, from Old English
        Kiwi|From Māori, named for the bird's call
        Chirp|English, named for the sound
        Avis|From Latin "avis", bird, or an old Germanic name
        Pluma|Spanish for feather
        Jay|The bird, from Old French`),
      'Fish': rows(`Bubbles|English, probably named for the sound
        Coral|From Greek "korallion"
        Finley|A Scottish and Irish name meaning fair warrior, with a fin in it
        Marina|From Latin "marinus", of the sea
        Splash|English, named for the sound
        Tide|From Old English for time`),
      'Reptile or frog': rows(`Pebbles|Small smooth stones, from Old English
        Draco|Latin for dragon or serpent
        Ember|A glowing coal, from Old English
        Newton|From Old English for "new town", with a newt in it
        Jade|The green stone, from Spanish
        Sahara|From Arabic for desert`),
      'Horse': rows(`Filippa|From Greek for "lover of horses"
        Gallop|From Old French "galoper"
        Bronco|Mexican Spanish, from a word for rough
        Bridle|From Old English
        Maverick|From Samuel Maverick, a Texan who didn't brand his cattle
        Caballo|Spanish for horse`)
    },
    titles: ['Captain', 'Sir', 'Lady', 'Professor', 'Princess', 'Duke', 'Doctor', 'Baron', 'Miss', 'Mister', 'Queen', 'Admiral']
  };

  // Words the 1913 dictionary is too old for.
  root.TM_NEWER = {};
  rows(`brunch|Breakfast and lunch run together. British student slang of the 1890s.
    smog|Smoke and fog run together, from the early 1900s.
    motel|Motor and hotel run together, from the 1920s.
    robot|From Czech "robota", forced labor. Karel Čapek's 1920 play R.U.R. made it known.
    podcast|From iPod and broadcast, first used in 2004.
    blog|Short for weblog, from 1999.
    vlog|From video and blog, from the early 2000s.
    app|Short for application.
    emoji|Japanese, from "e" (picture) and "moji" (written character). It looks like emotion by chance.
    emoticon|From emotion and icon.
    selfie|Self with a friendly -ie ending. The earliest known use is Australian, from 2002.
    hashtag|From hash, the # sign, and tag. Used on Twitter from 2007.
    meme|Coined by Richard Dawkins in 1976 from Greek "mimeme", something imitated, shortened to sound like gene.
    internet|Short for internetwork, from the 1970s.
    email|Short for electronic mail.
    website|From web and site, from the early 1990s.
    online|From on and line.
    software|Soft with the ending of hardware, from the 1950s.
    laptop|From lap and top, on the pattern of desktop.
    pixel|From pix (pictures) and element, from the 1960s.
    wifi|A made-up trade name from 1999 that echoes hi-fi. It isn't short for anything.
    cyborg|From cybernetic and organism, coined in 1960.
    laser|From the first letters of "light amplification by stimulated emission of radiation".
    radar|From "radio detection and ranging".
    scuba|From "self-contained underwater breathing apparatus".
    karaoke|Japanese, from words for empty and orchestra.
    anime|Japanese, shortened from the borrowed English word animation.
    manga|Japanese, often explained as whimsical pictures.
    sushi|Japanese. The name first described the sour rice.
    ramen|Japanese, probably from Chinese "lamian", pulled noodles.
    tofu|Japanese, from Chinese "doufu".
    mochi|Japanese rice cake.
    miso|Japanese soybean paste.
    latte|Short for Italian "caffè latte", milk coffee.
    cappuccino|Italian, from the Capuchin friars, whose brown robes the coffee resembles.
    espresso|Italian for pressed out.
    pizza|Italian. Its earlier history is uncertain.
    taco|Mexican Spanish. Its earlier history is uncertain.
    hamburger|German, someone or something from Hamburg.
    cheeseburger|From cheese and the end of hamburger. The ham was never the point.
    bagel|From Yiddish "beygl".
    teddy|As in the bear, from President Theodore Roosevelt, whose nickname was Teddy.
    jazz|American slang of the 1910s. Its origin is uncertain.
    zipper|From zip, which imitates the sound. A trade name in the 1920s.
    bikini|From Bikini Atoll, where atomic tests began in 1946.
    sneaker|From sneak, for its quiet rubber sole.
    denim|From French "serge de Nîmes", cloth from Nîmes.
    jeans|From Gênes, the French name for Genoa, where a similar cloth was made.
    paparazzi|From Paparazzo, a photographer in Fellini's 1960 film La Dolce Vita.
    serendipity|Coined by Horace Walpole in 1754 from a tale about three princes of Serendip, an old name for Sri Lanka.
    nerd|American slang from about 1950. Its origin is uncertain.
    quiz|Origin unknown. The story that a Dublin theater owner invented it on a bet isn't supported.
    ok|From "oll korrect", a joking 1830s Boston misspelling of all correct.
    okay|From "oll korrect", a joking 1830s Boston misspelling of all correct.
    avocado|From Spanish "aguacate", from Nahuatl.
    ketchup|Probably from a Hokkien Chinese or Malay word for a fish sauce.
    astronaut|From Greek words for star and sailor.
    dinosaur|Coined by Richard Owen in 1842 from Greek words for terrible and lizard.
    vaccine|From Latin "vacca", cow, because the first one came from cowpox.
    gas|Coined by the Flemish chemist J. B. van Helmont in the 1600s, based on Greek "chaos".`).forEach(function (r) { root.TM_NEWER[r.name] = r.from; });
})(window);
