// Everything on the app's other pages, shaped like cards so that "Look it up" finds it too.
// Each has `page`, the address of the full thing, and `kind`, what it is.

const entry = (page, kind, { title, summary, starter = "", more = "", tags = "", standing, sources = [] }) => ({
  title, summary, content_html: more, url: page, page, kind,
  _brunchlore: { starter, tags: `${tags} ${kind}`, topic: kind, standing, sources },
});

export const fromPeople = ({ people }) => people.map((p) => entry(`greats/index.html#${p.id}`, "The greats", {
  title: p.name, summary: p.story, starter: p.twist, more: `${p.place} ${p.kinds.join(" ")}`, standing: p.standing, sources: p.sources,
}));

export const fromLines = ({ comebacks, last, graves }) => [[comebacks, "Comeback"], [last, "Last words"], [graves, "Epitaph"]].flatMap(([lines, kind]) =>
  lines.map((l) => entry(`greats/index.html#${l.id}`, kind, {
    title: `${l.who}: ${/^\[/.test(l.line) ? l.line : `“${l.line}”`}`, summary: l.story, starter: l.after, standing: l.standing, sources: l.sources,
  })));

export const fromGuides = (groups, kind) => groups.flatMap(({ items }) => items.map((i) => entry(`logic/index.html#${i.id}`, kind, {
  title: i.name, tags: i.aka, summary: i.what, starter: i.example, more: [i.say, i.fair, i.fix, i.job].filter(Boolean).join(" "),
})));

export const fromLessons = (lessons) => lessons.map((l, i) => {
  const words = l.body.map((b) => (typeof b === "string" ? b.replaceAll("**", "") : "")).join(" ");
  return entry(`logic/index.html#lesson-${i + 1}`, `Logic lesson ${i + 1}`, { title: l.title, summary: l.quick[0].replaceAll("**", ""), starter: l.hook, more: words });
});

/** The irony and paradox pages are written as plain pages, so their cards are read off the page. */
function fromArticles(html, page, kind) {
  const text = (node) => node?.textContent.replace(/\s+/g, " ").trim() ?? "";
  return [...new DOMParser().parseFromString(html, "text/html").querySelectorAll("article.card[id]")].map((card) => {
    const chip = card.querySelector(".chip");
    for (const art of card.querySelectorAll(".stamp, .behind")) art.remove(); // Pictures on the card, not what it is about.
    return entry(`${page}#${card.id}`, kind, {
      title: text(card.querySelector("h2")), tags: `${card.id} ${text(card.querySelector(".depth"))}`, summary: text(card.querySelector(".say") ?? card.querySelector("p")),
      starter: text(card.querySelector(".twist")), more: text(card).replace(/</g, " "), standing: ["disputed", "gossip"].find((s) => chip?.classList.contains(s)),
    });
  });
}

export async function loadPages() {
  const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; };
  const [people, lines, irony, paradoxes, { lessons }, { families }, { biases }, { rhetoric }] = await Promise.all([
    get("greats/people.json").then((r) => r.json()), get("greats/lines.json").then((r) => r.json()),
    get("irony/index.html").then((r) => r.text()), get("paradoxes/index.html").then((r) => r.text()),
    import("./logic/lessons.js"), import("./logic/fallacies.js"), import("./logic/biases.js"), import("./logic/rhetoric.js"),
  ]);
  return [
    ...fromPeople(people), ...fromLines(lines), ...fromLessons(lessons),
    ...fromGuides(families, "Fallacy"), ...fromGuides(biases, "Mind trick"), ...fromGuides(rhetoric, "Rhetoric"),
    ...fromArticles(irony, "irony/index.html", "Type of irony"), ...fromArticles(paradoxes, "paradoxes/index.html", "Paradox"),
  ];
}
