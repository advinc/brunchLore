// The parts of the games that don't draw anything.

const tidy = (text) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const has = (item, text) => tidy(item.name) === text || item.keys.includes(text);

/** The whole thing first ("Bourbon Street"), then each word, so "Vanessa Jones" finds Vanessa. */
export function findName(all, typed) {
  const text = tidy(typed);
  return all.find((n) => has(n, text)) ?? text.split(" ").map((word) => all.find((n) => has(n, word))).find(Boolean);
}
export const findPlace = findName;

/** Two true cards and a lie, shaped the same so that nothing gives it away. */
export const roundOf = (cards, lie, shuffle) => shuffle([
  ...cards.map((c) => ({ title: c.title, story: c.summary, twist: c._brunchlore.starter, source: c.url, lie: false })), { ...lie, lie: true },
]);

/** The toast, line by line. An empty name becomes "our friend". */
export function toastText({ before, after }, card, [a, b]) {
  const fill = (line) => line.replaceAll("{a}", a || "our friend").replaceAll("{b}", b || "their better half").replace(/^our/, "Our").replace(/([.!?] )our/g, "$1Our");
  return [fill(before), card.summary, card._brunchlore.starter, fill(after)];
}

/** What someone asked and kept this year, newest first. Questions asked before the app wrote down dates aren't counted. */
export function yearOf({ chats, kept, year }) {
  const inYear = (x) => Number.isFinite(x?.at) && new Date(x.at).getFullYear() === year;
  const asked = (Array.isArray(chats) ? chats : []).filter(inYear);
  return {
    moments: [...kept.filter(inYear).map((k) => ({ ...k, kept: true })), ...asked.map(({ say, at }) => ({ say, at }))].sort((x, y) => y.at - x.at),
    twists: asked.reduce((sum, c) => sum + c.turns.length, 0),
  };
}
