// The words behind the games. CARDS.md says how to add more.

/** What happened, then what it was. `page` is the part of the irony page that explains it. */
export const VERDICTS = [
  { say: "The exact opposite of what should've happened", ask: "Should anybody have seen it coming?", picks: [
    { say: "No, that's what's so good about it", ruling: "Ironic.", why: "The result was the reverse of the point. That's situational irony, and you're allowed to say so out loud.", page: "situational" },
    { say: "Honestly, yes", ruling: "Ironic, and a little bit your fault.", why: "It still counts. The universe just gave you fair warning.", page: "situational" },
  ] },
  { say: "Two things matched up", ask: "Did the match undo anything?", picks: [
    { say: "No, it was just weird", ruling: "A coincidence.", why: "Two things lining up is luck with good timing. Wonderful story, wrong word.", page: "coincidence" },
    { say: "Yes, it wrecked the whole plan", ruling: "Ironic.", why: "A coincidence that defeats the point gets promoted.", page: "situational" },
  ] },
  { say: "Something went wrong", ask: "Were you trying to stop exactly that?", picks: [
    { say: "Yes, that very thing", ruling: "Ironic.", why: "You built the umbrella and drowned in the shop. Textbook.", page: "situational" },
    { say: "No, it just went wrong", ruling: "Bad luck.", why: "Rain on your wedding day is bad luck. Alanis has heard about it.", page: "coincidence" },
  ] },
  { say: "Somebody said the opposite of what they meant", ask: "Was it aimed at a person?", picks: [
    { say: "Yes, and they felt it", ruling: "Sarcasm.", why: "It's verbal irony with a target.", page: "sarcasm-or-satire" },
    { say: "No, just at life", ruling: "Verbal irony.", why: "Saying one thing and meaning another, with nobody hurt.", page: "verbal" },
  ] },
  { say: "Everybody knew except one person", ask: "Was that person you?", picks: [
    { say: "Yes", ruling: "Dramatic irony, starring you.", why: "The audience knew, and the hero didn't. Sorry about that, hero.", page: "dramatic" },
    { say: "No, I got to watch", ruling: "Dramatic irony.", why: "You had the better seat.", page: "dramatic" },
  ] },
];

/** Made up for the game. Each round hides one of these between two cards that are true. */
export const LIES = [
  { title: "Venice once banned the umbrella", story: "In 1612 Venice outlawed umbrellas on the canals, because a sudden gust had tipped three gondolas and a bishop." },
  { title: "The first traffic cone was a party hat", story: "Road crews in Toledo, Ohio, marked wet paint with hats left over from a New Year's dance, and the shape stuck." },
  { title: "The semicolon was invented by a lawyer", story: "A Venetian lawyer who was paid by the sentence came up with it so he could keep one going all afternoon." },
  { title: "The alarm clock inventor missed his own appointment", story: "He overslept on the morning he was due at the patent office, and a rival filed first." },
  { title: "Marmalade is named after a cat", story: "A Scottish queen's orange cat was called Marmalade, and the cook named the spread to match." },
  { title: "Pretzels were key rings", story: "Monks baked them with three holes for the three keys to the monastery, and ate the evidence at the end of the shift." },
  { title: "The first elevator music covered an argument", story: "Two operators at a Chicago hotel hadn't spoken civilly in years, so the manager hired a violinist to ride along." },
  { title: "The yo-yo closed an opera house", story: "Vienna shut its opera for a week in 1791 after a yo-yo from the balcony hit the lead tenor mid-note." },
  { title: "Tic-tac-toe settled a border", story: "Two Alpine villages played for a meadow every spring for sixty years. It was a tie every time, so they shared it." },
  { title: "The snooze button was a printing mistake", story: "The label was meant to say “sneeze,” for a clock that switched itself off at loud noises." },
];

/** An opening line for the room to answer, then what history said. `line` is in greats/lines.json. */
export const DUELS = [
  { setup: "Someone powerful offers you anything you want, and he's standing in your light.", line: "sunlight" },
  { setup: "Someone lists everything they'll do to you if they win.", line: "laconic-if" },
  { setup: "Someone asks what a person like you is doing at a party like this.", line: "shuttle" },
  { setup: "Someone ignored you for years. Now you've made it, and they want the credit.", line: "patron" },
  { setup: "The boss who never paid you writes to ask you back.", line: "jourdon" },
  { setup: "Your wittiest friend hears a great line and sighs, “I wish I'd said that.”", line: "you-will-oscar" },
  { setup: "Someone asks why you're not out in front with everybody else.", line: "front" },
  { setup: "You're surrounded and outnumbered. The other side politely asks you to give up.", line: "nuts" },
  { setup: "Someone tells you the most boring man in the country has died.", line: "coolidge-dead" },
  { setup: "An expert says two positives never make a negative, in any language.", line: "yeah-yeah" },
  { setup: "Someone asks why you've published so few poems.", line: "trash-can" },
  { setup: "A newspaper calls to ask if you're dead.", line: "exaggeration" },
];

/** `card` is in house.json. {a} and {b} are the names people type. */
export const TOASTS = [
  { id: "wedding", name: "A wedding", names: ["One of them", "The other one"], toasts: [
    { card: "house-queens-weather", before: "Everyone, a word about {a} and {b}, and the weather.", after: "{a}, {b}: if it rains, you're in very good company. May it be the worst thing that ever happens to you. To {a} and {b}!" },
    { card: "house-bridal-chorus", before: "Before we dance, a warning about the music.", after: "{a} and {b}, you already have a better plan than they did. To a marriage that outlasts the song!" },
  ] },
  { id: "birthday", name: "A birthday", names: ["Whose birthday?"], toasts: [
    { card: "house-kids-today", before: "{a}, people have been complaining about getting older for a very long time.", after: "So here's to {a}, who is exactly as young as the people who get quoted wrong. Happy birthday!" },
    { card: "house-casanova", before: "{a}, I looked up how the great ones aged.", after: "So there's still time to be found among the books, {a}. Happy birthday!" },
  ] },
  { id: "job", name: "A new job", names: ["Who got it?"], toasts: [
    { card: "house-password", before: "{a} is starting a new job, so here's some advice about computers.", after: "{a}, change your password, and don't tell us what it is. To the new job!" },
    { card: "house-luddites", before: "To {a}, who knows how everything works and is still willing to go in.", after: "Be good with the machines, {a}. Just know where the hammer is. To the new job!" },
  ] },
  { id: "goodbye", name: "A retirement or a goodbye", names: ["Who's leaving?"], toasts: [
    { card: "house-deadline", before: "{a} is leaving us, and leaving the deadlines behind.", after: "{a}, you made it over the line. Go, and don't look back. To {a}!" },
    { card: "house-eiffel", before: "{a} once said this was only temporary.", after: "{a}, thank you for staying up so long. To {a}!" },
  ] },
  { id: "graduation", name: "A graduation", names: ["Who graduated?"], toasts: [
    { card: "house-einstein", before: "Somebody will tell {a} that Einstein was bad at school.", after: "So there goes that excuse, {a}, and you didn't need it. To the graduate!" },
    { card: "house-procrastination", before: "{a} finished. Some of us remember how it was going the night before.", after: "It's a fine tradition, {a}. To the graduate!" },
  ] },
  { id: "home", name: "A new home", names: ["Who moved in?"], toasts: [
    { card: "house-mortgage", before: "{a} has signed a great many papers, so let me explain one word.", after: "May the walls stand and the pledge go first. To {a}, at home!" },
    { card: "house-bubble-wrap", before: "{a}, before you throw out the packing, look at it.", after: "If you run short of wallpaper, you're standing in it. To {a}, at home!" },
  ] },
];

/** The events are recorded. The texting is made up, and every chat says so. */
export const CHATS = [
  { id: "pirates", name: "Caesar's kidnappers", when: "75 BC", standing: "disputed", source: "https://en.wikipedia.org/wiki/Julius_Caesar",
    people: ["Pirate 1", "Pirate 2", "Julius"], texts: [
      [0, "ok we got a rich one"], [0, "asking 20 talents"], [2, "Twenty?"], [2, "Do you know who I am?"], [2, "Ask for fifty."], [1, "is he negotiating UP"],
      [2, "Also I wrote a poem. Everybody sit down."], [0, "it's day 30 he keeps shushing us when he naps"], [2, "When I get out I'm going to have you all crucified."], [1, "lol he's so funny"], [1, "gonna miss him"] ],
    truth: "Plutarch says Caesar was insulted by the price, made the pirates listen to his poems and joked that he'd crucify them. Then the ransom was paid, he raised a fleet, and he did. Historians think the story grew in the telling." },
  { id: "chicken", name: "Philosophy Dept.", when: "Athens, 300s BC", standing: "gossip", source: "https://en.wikipedia.org/wiki/Diogenes",
    people: ["Plato", "Student", "Diogenes"], texts: [
      [0, "Final answer. Man is a featherless biped."], [1, "so good"], [1, "writing that down"], [2, "brb"], [0, "Where is he going?"], [1, "sir he's back"], [1, "sir he has a chicken"],
      [1, "sir it has no feathers"], [2, "HERE IS PLATO'S MAN"], [0, "…"], [0, "Featherless biped with broad, flat nails."] ],
    truth: "Diogenes Laertius tells it: Diogenes plucked a chicken and carried it into Plato's school, and “with broad flat nails” was added to the definition. He was writing about 500 years later." },
  { id: "globe", name: "Globe Theatre crew", when: "29 June 1613", standing: "record", source: "https://en.wikipedia.org/wiki/Globe_Theatre",
    people: ["Props", "Stage door", "Man in row 2"], texts: [
      [0, "Big entrance for the king tonight. Firing the cannon."], [1, "indoors?"], [0, "Pointing it up."], [1, "at the straw roof?"], [0, "It'll be fine."], [2, "great show, very warm"],
      [1, "ROOF"], [1, "EVERYBODY OUT"], [2, "my breeches are on fire"], [1, "does anyone have water"], [2, "someone poured a beer on me"], [2, "10/10 would see again"] ],
    truth: "A stage cannon set the thatch alight during Shakespeare's Henry VIII and the Globe burned down. One account says nobody was hurt except a man whose burning breeches were put out with a bottle of ale." },
  { id: "elk", name: "Dinner at Landskrona", when: "Denmark, 1500s", standing: "gossip", source: "https://en.wikipedia.org/wiki/Tycho_Brahe",
    people: ["Tycho", "Host", "Servant"], texts: [
      [0, "Sending my elk over. He's tame. You'll love him."], [1, "Your what?"], [2, "sir the elk is here"], [2, "sir the elk found the beer"], [1, "How much beer?"], [2, "the beer"], [2, "he's going upstairs"],
      [1, "Get him down."], [2, "he's coming down"], [2, "oh no"], [0, "How's my guy doing?"] ],
    truth: "The astronomer Tycho Brahe kept a tame elk. His biographer wrote that it went visiting, drank a lot of beer at dinner, fell down the stairs and died." },
  { id: "eggnog", name: "North Barracks 🎄", when: "West Point, Christmas 1826", standing: "record", source: "https://en.wikipedia.org/wiki/Eggnog_riot",
    people: ["Cadet A", "Cadet B", "Captain"], texts: [
      [0, "New rule. Eggnog has to be alcohol-free."], [1, "so I rowed across the river"], [1, "got whiskey"], [0, "How much?"], [1, "gallons"], [2, "Gentlemen, I can hear singing."], [0, "it's a study group"],
      [2, "Who broke the windows?"], [1, "the study group"], [2, "Is that a drum?"], [0, "merry christmas sir"] ],
    truth: "Smuggled whiskey turned a Christmas party at the military academy into a riot. About 70 cadets were implicated and 20 were court-martialed. Jefferson Davis was at the party and wasn't one of them." },
];
