// Looks things up in the free cards. deck.js picks one card for a remark; this lists every card about a subject.
import { curl, words } from "./deck.js";

// Words that shape a question without saying what it's about.
const ASKING = new Set("called come did explain fact mean meaning means origin people real say start started story tell true word".split(" "));
const plain = (html) => html.replace(/<[^>]*>/g, " ");
const every = (text) => text.toLowerCase().replace(/['’]/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];

/** Whether two words are a typing slip apart: letters missing, added, changed or swapped. */
export function near(a, b, slips) {
  if (Math.abs(a.length - b.length) > slips) return false;
  let before, last = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    [before, last] = [last, row];
  }
  return last[b.length] <= slips;
}

/** Puts each featured question on the card that answers it. Questions whose card isn't there are left out. */
export function addAsks(items, featured) {
  const asks = new Map(featured.map(({ ask, card }) => [card, ask]));
  return items.map((i) => (asks.has(i.url) ? { ...i, ask: asks.get(i.url) } : i));
}

/** Makes `find(text)`, which gives `{ hits, fixed }`: the cards, best first, and any spelling it corrected. */
export function makeSearch(items) {
  const cards = items.filter((i) => !i._brunchlore.after_hours && i._brunchlore.starter).map((i) => {
    const { topic, lane, tags, starter } = i._brunchlore;
    const fields = [
      [8, new Set(every([i.title, i.ask, tags].join(" ")))],
      [3, new Set(every([i.summary, starter, topic, lane].join(" ")))],
      [1, new Set(every(plain(i.content_html)))],
    ];
    return { item: i, fields };
  });
  const known = new Set(cards.flatMap((c) => c.fields.slice(0, 2).flatMap(([, set]) => [...set])));

  // The start of a word is enough in the headlines, so cards show up as they type. But "leg" would find
  // "legend" and "AI" would find "air", so words in the body, and short words in a longer question, have to match whole.
  const strength = (set, w, weight, shortest) => (set.has(w) || set.has(`${w}s`) ? 2 : weight > 1 && w.length > shortest && [...set].some((s) => s.startsWith(w)) ? 1 : 0);
  const points = (card, w, alone) => Math.max(...card.fields.map(([weight, set]) => weight * strength(set, w, weight, alone ? 2 : 3)));

  return function find(text) {
    const asked = words(text).filter((w) => !ASKING.has(w));
    const alone = asked.length < 2;
    const fixed = [];
    const looked = [...new Set(asked.length ? asked : every(text))].map((typed) => {
      let w = typed;
      let scores = cards.map((c) => points(c, w, alone));
      if (w.length > 3 && !scores.some(Boolean)) {
        const meant = [...known].find((k) => k[0] === w[0] && near(w, k, 1)) ?? (w.length > 7 && [...known].find((k) => k[0] === w[0] && near(w, k, 2)));
        if (meant) {
          fixed.push(meant);
          w = meant;
          scores = cards.map((c) => points(c, w, alone));
        }
      }
      return { scores, rarity: Math.log((1 + cards.length) / (1 + scores.filter(Boolean).length)) + 0.1 };
    });
    const total = looked.reduce((sum, { rarity }) => sum + rarity, 0);
    const ranked = cards.map(({ item }, n) => {
      const met = looked.filter(({ scores }) => scores[n]);
      const share = met.reduce((sum, { rarity }) => sum + rarity, 0) / total;
      // Longer questions share stray words with everything, so one has to be in the card's headlines, not just its body.
      const fits = met.length === looked.length || (share >= 0.5 && met.some(({ scores }) => scores[n] > 2));
      return { item, fits, score: share * met.reduce((sum, { scores, rarity }) => sum + scores[n] * rarity, 0) };
    }).filter(({ fits }) => fits).sort((a, b) => b.score - a.score);
    // A card that says the word once in passing is only worth showing when nothing is really about it.
    return { hits: ranked.filter(({ score }) => score >= ranked[0].score * 0.15).map(({ item }) => item), fixed };
  };
}

/** The whole answer as paragraphs of [text, "strong" | "em" | ""] pieces, without the question each card opens with. */
export function paragraphs(html) {
  const body = new DOMParser().parseFromString(html, "text/html").body;
  return [...body.querySelectorAll("p, li")]
    .filter((p) => !/^\s*Today['’]s inquiry/i.test(p.textContent))
    .map((p) => {
      const pieces = [];
      const walk = (node, look) => {
        for (const child of node.childNodes) {
          if (child.nodeType === 3) pieces.push([curl(child.data), look]);
          else walk(child, { STRONG: "strong", EM: "em" }[child.nodeName] ?? look);
        }
      };
      walk(p, "");
      return pieces;
    });
}
