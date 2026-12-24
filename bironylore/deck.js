// Answers from BrunchLore's own fact-checked cards, for when there is no live reply service.

const SKIP = new Set("a about after all also am an and any are as at be because been before but by can could did do does for from get gets go got had has have he her here him his how i if in into is it its just like made make me more most my never no not of off on one only or our out over really she so some than that the their them then there these they this those to too up us use used very was we were what when where which who why will with would you your ironic irony isn ain don didn doesn chat hey today inquiry old new word named name".split(" "));

export function words(text) {
  return (text.toLowerCase().replace(/['’]/g, "").match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((w) => w.length > 2 && !SKIP.has(w)).map((w) => (w.length > 3 ? w.replace(/(?<=[^s])s$/, "") : w));
}

const plain = (html) => html.replace(/<[^>]*>/g, " ");

/** Straight quotes to curly ones. Space Grotesk draws every straight quote as a closing one. */
export const curl = (text) => text.replace(/(^|[\s(["“‘—])"/g, "$1“").replace(/"/g, "”").replace(/(^|[\s(["“‘—])'/g, "$1‘").replace(/'/g, "’");

/** Turns brunchlore.com/feed.json into a searchable deck. Cheeky After Hours cards stay out. */
export function makeDeck(feed) {
  const cards = feed.items.filter((i) => !i._brunchlore.after_hours && i._brunchlore.starter).map((i) => {
    const weight = new Map();
    const add = (text, points) => { for (const w of new Set(words(text))) weight.set(w, (weight.get(w) ?? 0) + points); };
    add(i.title, 4);
    add(i.summary, 2);
    add(i._brunchlore.starter, 2);
    add(plain(i.content_html), 1);
    return { weight, title: new Set(words(i.title)), turn: {
      story: curl(i.summary), kicker: curl(i._brunchlore.starter), standing: "record",
      // A house card was written for this app, so it links to its source instead of a BrunchLore page.
      card: { title: curl(i.title), url: i.url, house: i._brunchlore.house === true },
    } };
  });
  const rarity = (w) => Math.log(cards.length / (1 + cards.filter((c) => c.weight.has(w)).length));

  /**
   * The best card not told yet. `stray` marks one that has nothing to do with what they said.
   * `miss` marks a card that isn't about it: a stray, or one that only mentions their words in passing.
   */
  return function deal(say, told = [], random = Math.random) {
    const left = cards.filter((c) => !told.includes(c.turn.card.url));
    if (!left.length) return null;
    const asked = [...new Set(words(say))].map((w) => [w, rarity(w)]);
    const score = (c) => asked.reduce((sum, [w, r]) => sum + (c.weight.get(w) ?? 0) * r, 0);
    const best = left.map((c) => [score(c), c]).sort((a, b) => b[0] - a[0])[0];
    if (best[0] < 6) return { ...left[Math.floor(random() * left.length)].turn, stray: true, miss: true };
    const onTopic = asked.some(([w]) => best[1].title.has(w));
    return { ...best[1].turn, miss: !onTopic };
  };
}
