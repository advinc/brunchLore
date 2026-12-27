// Answers from BrunchLore's own fact-checked cards, for when there is no live reply service.

const SKIP = new Set("a about after all also am an and any are as at be because been before but by can could did do does for from get gets go got had has have he her here him his how i if in into is it its just like made make me more most my never no not of off on one only or our out over really she so some than that the their them then there these they this those to too up us use used very was we were what when where which who why will with would you your ironic irony isn ain don didn doesn chat hey today inquiry old new word named name first people thing always still".split(" "));

export function words(text) {
  return (text.toLowerCase().replace(/['’]/g, "").replace(/\bok\b/g, "okay").match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((w) => w.length > 2 && !SKIP.has(w)).map((w) => (w.length > 3 ? w.replace(/(?<=[^s])s$/, "") : w));
}

const plain = (html) => html.replace(/<[^>]*>/g, " ");

/** Straight quotes to curly ones. Straight ones look typed, not written. */
export const curl = (text) => text.replace(/(^|[\s(["“‘—])"/g, "$1“").replace(/"/g, "”").replace(/(^|[\s(["“‘—])'/g, "$1‘").replace(/'/g, "’");

/** People may type the whole question; the app already supplies the start of it. */
export const trimSay = (text) => text.trim().replace(/^(hey,? ?chat[,.!]?\s*)?((isn['’]?t|is|ain['’]?t) it ironic( that|,)?(\s+|$))?/i, "").replace(/\s*\?+$/, "").trim();

/** What a card says back. */
export const asTurn = (i) => ({
  story: curl(i.summary), kicker: curl(i._brunchlore.starter), standing: i._brunchlore.standing ?? "record",
  // A house card was written for this app, so it links to its source instead of a BrunchLore page.
  card: { title: curl(i.title), url: i.url, house: i._brunchlore.house === true },
});

/**
 * Puts the summaries written for this app (summaries.json) on BrunchLore's cards: the whole story in a few lines, then the
 * irony in it. A card that's too new to have one keeps the short text it came with. `short` keeps that text for makeDeck: a
 * longer story mentions more things in passing, and those would pull the card into remarks it isn't about.
 */
export const brief = (items, summaries) => items.map((i) => {
  const [story, twist] = summaries[i.url.split("/").filter(Boolean).at(-1)] ?? [];
  return story ? { ...i, summary: story, _brunchlore: { ...i._brunchlore, starter: twist }, short: [i.summary, i._brunchlore.starter] } : i;
});

/** Turns brunchlore.com/feed.json into a searchable deck. Cheeky After Hours cards stay out. */
export function makeDeck(feed) {
  const cards = feed.items.filter((i) => !i._brunchlore.after_hours && i._brunchlore.starter).map((i) => {
    const weight = new Map();
    const add = (text, points) => { for (const w of new Set(words(text))) weight.set(w, (weight.get(w) ?? 0) + points); };
    // Tags are the other words people would type for the same thing. `ask` is a common question this card was picked to answer.
    const about = `${i.title} ${i._brunchlore.tags ?? ""} ${i.ask ?? ""}`;
    add(`${i.title} ${i._brunchlore.tags ?? ""}`, 4);
    if (i.ask) add(i.ask, 4);
    for (const text of i.short ?? [i.summary, i._brunchlore.starter]) add(text, 2);
    add(plain(i.content_html), 1);
    return { weight, about: new Set(words(about)), turn: asTurn(i) };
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
    const onTopic = asked.some(([w]) => best[1].about.has(w));
    return { ...best[1].turn, miss: !onTopic };
  };
}

/** One card per day, the same one the widget and the watch show (ios/Core/Deck.swift). */
export function daily(feed, date = new Date()) {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  const mix = (h) => h ^ (h >> 33n), fit = (h) => BigInt.asUintN(64, h);
  const hash = (text) => {
    let h = 0xcbf29ce484222325n;
    for (const byte of new TextEncoder().encode(text)) h = fit((h ^ BigInt(byte)) * 0x100000001b3n);
    return mix(fit(mix(h) * 0xff51afd7ed558ccdn));
  };
  const cards = feed.items.filter((i) => !i._brunchlore.after_hours && i._brunchlore.starter);
  const best = cards.map((i) => [hash(key + i.id), i]).reduce((a, b) => (b[0] > a[0] ? b : a));
  return asTurn(best[1]);
}
