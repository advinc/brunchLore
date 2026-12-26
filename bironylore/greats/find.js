// Searching and sorting for the greats page. No page here, so the tests can use it too.

export const ERAS = [
  ["ancient", "Ancient world", "before 500", -Infinity],
  ["medieval", "Middle Ages", "500 to 1450", 500],
  ["early", "Printing presses and plagues", "1450 to 1700", 1450],
  ["modern", "Coffee and revolutions", "1700 to 1850", 1700],
  ["recent", "Practically yesterday", "born since 1850", 1850],
].map(([id, name, when, from]) => ({ id, name, when, from }));

/** The era someone was born in. */
export const eraOf = ({ born }) => ERAS.findLast((era) => born >= era.from).id;

/** The first year in "about 470 to 399 BC" or "300s BC", or null when there isn't one. */
export function bornIn(years) {
  const [, year, century] = years.match(/(\d+)(st|nd|rd|th)?/) ?? [];
  if (!year) return null;
  const n = century ? Number(year) * 100 - 100 : Number(year);
  // "470 to 399 BC" is all BC, and "4 BC to 65" says so right away.
  return /BC/.test(years) && !/AD/.test(years) ? -n : n;
}

/** Lower case, without accents or punctuation, so "Soren" finds Søren and "Pbitek" finds p'Bitek. */
export const plain = (text) => text.normalize("NFD").toLowerCase()
  .replace(/[\u0300-\u036f'’‘ʿʾ.]/g, "").replaceAll("ø", "o").replaceAll("ł", "l").replaceAll("æ", "ae").replaceAll("ß", "ss").replaceAll("ı", "i");

/** Every word has to be in there somewhere. */
export function matches(text, query) {
  const hay = plain(text);
  return plain(query).split(/\s+/).every((word) => hay.includes(word));
}

/** The greats that fit the search box and the pickers. */
export function filterPeople(people, { query = "", era = "", region = "", kinds = [] } = {}) {
  return people.filter((p) => (!era || eraOf(p) === era) && (!region || p.region === region) &&
    kinds.every((k) => p.kinds.includes(k)) &&
    matches([p.name, p.place, p.region, p.years, p.story, p.twist, p.read?.title ?? ""].join(" "), query));
}

const PARTS = ["name", "years", "about", "wiki", "gutenberg", "great"];
/** One row of everyone.json as an object. Rows are lists to keep the file small. */
export const readRow = (row) => Object.fromEntries(PARTS.map((part, i) => [part, row[i] || ""]));
export const wikiLink = (row) => `https://en.wikipedia.org/wiki/${encodeURIComponent((row.wiki || row.name).replaceAll(" ", "_"))}`;
export const booksLink = (id) => `https://www.gutenberg.org/ebooks/author/${id}`;
/** Where to borrow a book that is still under copyright. */
export const borrowLink = (name) => `https://openlibrary.org/search?author=${encodeURIComponent(name.replace(/\s*\(.*\)/, "").replaceAll("’", "'"))}`;
/** Where a book on the reading list opens: free at Project Gutenberg, or a library search while it's under copyright. */
export const bookLink = ({ free, title, author }) => free ?? `https://openlibrary.org/search?${new URLSearchParams({ title: title.replaceAll("’", "'"), author: author.replaceAll("’", "'") })}`;
