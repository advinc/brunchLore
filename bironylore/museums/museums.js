// Museums and art galleries all over the world, on a globe or in a folded list. Each one is only its name and its website.
// The list is long, so it lives in slices in places/ and only the slices somebody opens are fetched. A search reads them all.
import { allButton } from "../rail.js";
import { onStill, still } from "../access.js";
import { tellAlone, woken } from "../alone.js";
import { hangGlobe } from "./globe.js";
import { hangSky } from "./sky.js";

const root = document.documentElement;
const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children.flat().filter(Boolean)); return node; };
const from = (path) => new URL(path, import.meta.url).href;
const get = (path) => fetch(from(path)).then((r) => { if (!r.ok) throw new Error(path); return r; });
/** Map.groupBy, which iOS 17.0 to 17.3 and the browsers of 2023 don't have. */
const groupBy = (list, keyOf) => { const groups = new Map(); for (const x of list) { const key = keyOf(x); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(x); } return groups; };
const many = (n) => n.toLocaleString("en-US");

tellAlone({ up: () => "home", clear() {} });

/** What each letter in kinds.txt stands for. A small letter is one of the famous ones. */
const KINDS = { G: "Art galleries", A: "Art museums", H: "History museums", S: "Science museums", C: "Children’s museums", M: "Museums of other kinds" };
const { each, count, lands } = await (await get("places/index.json")).json();
const slices = [];
const slice = (n) => (slices[n] ??= get(`places/${n}.json`).then((r) => r.json()).catch((e) => { slices[n] = undefined; throw e; }));
/** The places from one number up to another. */
async function range(a, b) {
  const first = Math.floor(a / each), parts = await Promise.all(Array.from({ length: Math.ceil(b / each) - first }, (_, i) => slice(first + i)));
  return parts.flat().slice(a - first * each, b - first * each);
}
/** A place's row, by its number. */
const place = async (i) => (await slice(Math.floor(i / each)))[i % each];
const link = ([name, site]) => make("a", { href: /^https?:/.test(site) ? site : `https://${site}`, target: "_blank", rel: "noopener", textContent: name });
const SORRY = "That didn’t load. Check your connection and try again.";

// Every country and region with the numbers of its places: they run from `a` up to `b`.
const areas = [];
{
  let n = 0;
  for (const [land, countries] of lands) for (const [name, size, regions] of countries) {
    let m = n;
    areas.push({ land, name, a: n, b: n += size, regions: regions.map(([region, many_, short]) => ({ name: region || "Elsewhere", short, a: m, b: m += many_ })) });
  }
}
const areaOf = (i, list = areas) => { let a = 0, b = list.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (list[m].a <= i) a = m; else b = m - 1; } return list[a]; };

// The globe, and the night behind it.
hangSky(document.querySelector(".sky"), from("sky.json"), { still, onStill }).catch(() => {}); // Only a picture, so the page goes on without it.
const picked = $("picked");
const say = (words) => picked.replaceChildren(make("p", { textContent: words }));
let turnTo = 0;
async function show(list) {
  const mine = ++turnTo;
  globe.warm(list.slice(0, 8));
  // In a crowd, a tap also comes closer, so a few taps get from the whole world to one street.
  if (list.length > 8 && globe.zoom() < globe.most) globe.to(list[0], Math.min(globe.most, globe.zoom() * 3));
  if (!list.length) return say("Nothing just there. Tap a gold point, or come closer.");
  try {
    const rows = await Promise.all(list.slice(0, 8).map(place));
    if (mine !== turnTo) return;
    picked.replaceChildren(make("ul", { className: "names" }, rows.map((row) => make("li", {}, link(row)))), ...(list.length > 8 ? [make("p", { textContent: `And ${many(list.length - 8)} more right here. Tap again to come closer.` })] : []));
  } catch { say(SORRY); }
}
const spots = new Uint8Array(await (await get("places/spots.bin")).arrayBuffer());
const places = new Float32Array(count * 2); // Longitude and latitude, one pair after another.
for (let i = 0; i < count * 2; i++) places[i] = (spots[3 * i] + spots[3 * i + 1] * 256 + spots[3 * i + 2] * 65536) / 1000 - (i % 2 ? 90 : 180);
const globe = hangGlobe($("globe"), { map: from("globe.webp"), coast: from("coast.bin"), picked: show });
if (globe) {
  globe.fill(places);
  const closer = make("div", { className: "nearer" }, [["+", 1.8, "Closer"], ["–", 1 / 1.8, "Farther"]].map(([sign, by, words]) => {
    const b = make("button", { type: "button", textContent: sign, title: words, onclick: () => globe.closer(by) });
    b.setAttribute("aria-label", words);
    return b;
  }));
  document.querySelector(".world").append(closer);
}


// The list: a continent, a country, a region, a town, each folded, and filled the first time somebody opens it.
let only = null; // Marks the places that fit what was asked for, or null for all of them.
const size = (a, b) => { if (!only) return b - a; let n = 0; for (let i = a; i < b; i++) n += only[i]; return n; };
const rise = () => (still.matches ? "auto" : "smooth");
function fold(name, many_, fill) {
  const node = make("details", {}, make("summary", {}, make("span", { textContent: name }), make("small", { textContent: many(many_) })));
  const open = async () => {
    if (node.dataset.full) return;
    node.dataset.full = "1";
    try { node.append(...[await fill()].flat().filter(Boolean)); } catch { delete node.dataset.full; node.open = false; $("note").textContent = SORRY; }
  };
  node.addEventListener("toggle", () => { if (node.open) open(); else if (node.getBoundingClientRect().top < 0) node.scrollIntoView({ block: "start" }); });
  return node;
}
/** Letters to jump by, over anything long. */
function letters(nodes, nameOf) {
  if (nodes.length < 30) return null;
  const first = new Map();
  for (const node of nodes) { const c = plain(nameOf(node)).trim()[0]?.toUpperCase(), key = /[A-Z]/.test(c) ? c : "#"; if (!first.has(key)) first.set(key, node); }
  if (first.size < 4) return null;
  const nav = make("nav", { className: "letters" }, [...first].sort(([a], [b]) => (a === "#") - (b === "#") || (a < b ? -1 : 1)).map(([key, node]) => make("button", { type: "button", textContent: key, onclick: () => node.scrollIntoView({ block: "start", behavior: rise() }) })));
  nav.setAttribute("aria-label", "Jump to a letter");
  return nav;
}
const byName = new Intl.Collator("en", { sensitivity: "base", numeric: true }).compare;
function names(rows) {
  const items = rows.toSorted((p, q) => byName(p[0], q[0])).map((row) => make("li", {}, link(row)));
  return [letters(items, (n) => n.textContent), make("ul", { className: "names" }, items)];
}
const alone = (folds) => { if (folds.length === 1) folds[0].open = true; return folds; }; // Just one inside, so it opens by itself.
async function towns(a, b) {
  const rows = (await range(a, b)).filter((_, i) => !only || only[a + i]);
  if (rows.length <= 40) return names(rows);
  const groups = [...groupBy(rows, (r) => r[2])], big = groups.filter(([town, list]) => town && list.length > 3), rest = groups.filter(([town, list]) => !town || list.length < 4).flatMap(([, list]) => list);
  if (!big.length) return names(rest);
  const folds = big.map(([town, list]) => fold(town, list.length, () => names(list)));
  if (rest.length) folds.push(fold("Smaller towns", rest.length, () => names(rest)));
  return [letters(folds.slice(0, big.length), (n) => n.querySelector("span").textContent), ...alone(folds)];
}
const inCountry = (c) => {
  const regions = c.regions.map((r) => [r, size(r.a, r.b)]).filter(([, n]) => n);
  return regions.length ? alone(regions.map(([r, n]) => fold(r.name, n, () => towns(r.a, r.b)))) : towns(c.a, c.b);
};
function tree() {
  const groups = [...groupBy(areas, (c) => c.land)].map(([land, list]) => [land, list.map((c) => [c, size(c.a, c.b)]).filter(([, n]) => n)]).filter(([, list]) => list.length);
  return alone(groups.map(([land, list]) => fold(land, list.reduce((t, [, n]) => t + n, 0), () => {
    const folds = list.map(([c, n]) => fold(c.name, n, () => inCountry(c)));
    return [letters(folds, (n) => n.querySelector("span").textContent), ...alone(folds)];
  })));
}

/** The list with its button. That opens the continents, since the museums themselves are too many to open at once. */
const listed = () => { const folds = tree(); return folds.length > 1 ? [make("p", { className: "folds" }, allButton(() => folds)), ...folds] : folds; };

// The map and the list are two ways to see the same thing. The small picture on the frame and the words under it both swap them.
const PICTURES = {
  list: '<path d="M6 14h20v24H6z"/><path d="M10 20h12M10 26h12M10 32h8"/><path d="M16 0v14"/>',
  globe: '<path d="M16 0v11"/><circle cx="16" cy="22" r="10.500"/><path d="M5.500 22h21M16 11.500c-6 6-6 15 0 21M16 11.500c6 6 6 15 0 21M11 38h10M16 32.500V38"/>',
  up: '<path d="M16 44V8M6 18 16 7l10 11"/>',
};
const picture = (name) => `<svg viewBox="0 0 32 48" aria-hidden="true">${PICTURES[name]}</svg>`;
const swap = make("button", { type: "button", className: "cord", id: "swap", onclick: () => view(!root.classList.contains("listed")) });
document.querySelector(".world").append(make("div", { className: "tools" }, swap));
let asking = false; // Whether something is being looked for.
function view(listed) {
  root.classList.toggle("listed", listed);
  $("list").hidden = !listed && !asking;
  const words = listed ? "Show the globe" : "Show the list";
  swap.innerHTML = picture(listed ? "globe" : "list");
  swap.title = words;
  swap.setAttribute("aria-label", words);
  $("asMap").setAttribute("aria-pressed", String(!listed));
  $("asList").setAttribute("aria-pressed", String(listed));
}
$("asMap").onclick = () => { view(false); document.querySelector(".world").scrollIntoView({ block: "nearest", behavior: rise() }); };
// The globe folds away above the list, so the page moves with it and the filters stay where they were.
$("asList").onclick = () => { const row = $("filters"), was = row.getBoundingClientRect().top; view(true); scrollBy({ top: row.getBoundingClientRect().top - was, behavior: "instant" }); };
$("list").append(...listed());
view(!globe);
if (!globe) swap.hidden = $("asMap").hidden = true;

const up = make("button", { type: "button", id: "up", className: "cord", title: "Back to the search", innerHTML: picture("up"), hidden: true, onclick: () => { $("find").scrollIntoView({ block: "center", behavior: rise() }); $("find").focus({ preventScroll: true }); } });
up.setAttribute("aria-label", "Back to the search");
document.body.append(up);
addEventListener("scroll", () => {
  up.hidden = $("filters").getBoundingClientRect().bottom > -300;
  for (const s of document.querySelectorAll("#list details[open] > summary")) s.classList.toggle("stuck", s.getBoundingClientRect().top < 1);
}, { passive: true });

// The filters.
const pick = { kind: $("kind"), country: $("country"), region: $("region"), town: $("town") };
const choices = (select, first, list) => select.replaceChildren(make("option", { value: "", textContent: first }), ...list.map(([value, words]) => make("option", { value, textContent: words })));
let kinds;
const readKinds = () => (kinds ??= get("places/kinds.txt").then((r) => r.text()).catch((e) => { kinds = undefined; throw e; }));
choices(pick.kind, "Museums and galleries", [["AHSCM", "Every kind of museum"], ...Object.entries(KINDS)]);
choices(pick.country, "Every country", areas.map((c, i) => [i, c.name]).sort((p, q) => byName(p[1], q[1])));
const country = () => (pick.country.value === "" ? null : areas[pick.country.value]);
const region = () => (country() && pick.region.value !== "" ? country().regions[pick.region.value] : null);
/** The towns to choose from, once an area is small enough to read them. */
async function fillTowns() {
  const area = region() ?? (country()?.regions.length ? null : country()), was = area;
  choices(pick.town, "Every town", []);
  pick.town.hidden = true;
  if (!area) return;
  const rows = await range(area.a, area.b);
  if ((region() ?? country()) !== was) return;
  const list = [...new Set(rows.map((r) => r[2]).filter(Boolean))].sort(byName);
  choices(pick.town, "Every town", list.map((t) => [t, t]));
  pick.town.hidden = list.length < 2;
}
pick.kind.onchange = pick.town.onchange = () => look();
pick.country.onchange = () => {
  const c = country(), states = c?.regions.some((r) => r.short) && c.name === "United States";
  choices(pick.region, states ? "Every state" : "Every region", (c?.regions ?? []).map((r, i) => [i, r.name]));
  pick.region.hidden = !c?.regions.length;
  pick.region.setAttribute("aria-label", states ? "State" : "Region");
  fillTowns().catch(() => {});
  look();
};
pick.region.onchange = () => { fillTowns().catch(() => {}); look(); };
$("clear").onclick = () => { $("find").value = ""; pick.kind.value = pick.country.value = ""; pick.country.onchange(); $("find").focus(); };

// The search. Marks over letters don't matter, and every word has to be somewhere in the name, town, region, country or postal code.
function plain(text) { return text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/ø/gi, "o").replace(/ł/gi, "l").toLowerCase(); }
let everything;
function readAll(tell) {
  if (everything) return everything;
  const total = Math.ceil(count / each), parts = [];
  let done = 0, next = 0;
  const one = async () => { while (next < total) { const n = next++; parts[n] = await slice(n); tell(++done / total); } };
  everything = Promise.all(Array.from({ length: 8 }, one)).then(() => {
    const rows = parts.flat(), text = new Array(count);
    for (const c of areas) for (const r of c.regions.length ? c.regions : [{ name: "", a: c.a, b: c.b }]) {
      const where = plain(` ${r.name} ${r.short ?? ""} ${c.name} ${c.name === "United States" ? "usa" : c.name === "United Kingdom" ? "uk" : ""} `);
      for (let i = r.a; i < r.b; i++) { const [name, , town, code, other = ""] = rows[i]; text[i] = [plain(` ${name} ${other} `), plain(` ${town} `), `${where} ${code.toLowerCase()} ${code.includes(" ") ? code.toLowerCase().replace(" ", "") : ""} `]; }
    }
    return { rows, text };
  });
  everything.catch(() => { everything = undefined; });
  return everything;
}
let zips;
const readZips = () => (zips ??= get("zips.bin").then((r) => r.arrayBuffer()).then((b) => new Uint8Array(b)).catch((e) => { zips = undefined; throw e; }));
/** Where a US ZIP code is, as longitude and latitude. The list is in order, so it looks in the middle first. */
async function zipAt(code) {
  const it = await readZips(), at = (n, k) => { const i = 9 * n + 3 * k; return it[i] + it[i + 1] * 256 + it[i + 2] * 65536; };
  let a = 0, b = it.length / 9 - 1;
  while (a <= b) { const m = (a + b) >> 1, v = at(m, 0); if (v === code) return [at(m, 1) / 1000 - 180, at(m, 2) / 1000 - 90]; if (v < code) a = m + 1; else b = m - 1; }
  return null;
}
const RAD = Math.PI / 180;
const miles = (i, [x, y]) => { const a = Math.sin((places[2 * i + 1] - y) * RAD / 2) ** 2 + Math.cos(y * RAD) * Math.cos(places[2 * i + 1] * RAD) * Math.sin((places[2 * i] - x) * RAD / 2) ** 2; return 7918 * Math.asin(Math.sqrt(a)); };
const whereIs = (i) => { const c = areaOf(i); return [c.regions.length && areaOf(i, c.regions).name, c.name].filter(Boolean).join(", "); };

const SHOWN = 60;
let turn = 0, wait;
async function look() {
  const mine = ++turn, late = () => mine !== turn, note = $("note");
  const typed = plain($("find").value).replace(/[,.;]/g, " ").trim(), words = typed.split(/\s+/).filter(Boolean);
  const kind = pick.kind.value, c = country(), area = region() ?? c, town = pick.town.value;
  const digits = /^\d+(-\d*)?$/.test(typed) && (!c || c.name === "United States") ? typed.slice(0, 5) : "";
  asking = Boolean(typed.length > 1 || kind || c);
  $("clear").hidden = !asking && !typed;
  try {
    let best = [], far = null, fits = null;
    if (digits && digits.length < 5) { note.textContent = "A ZIP code has five digits. For a code in another country, pick the country first."; $("found").replaceChildren(); return; }
    if (asking) {
      fits = new Uint8Array(count);
      if (area) fits.fill(1, area.a, area.b); else fits.fill(1);
      if (kind) { const all = await readKinds(); for (let i = 0; i < count; i++) if (!kind.includes(all[i].toUpperCase())) fits[i] = 0; }
      if (town) { const rows = await range(area.a, area.b); rows.forEach((r, i) => { if (r[2] !== town) fits[area.a + i] = 0; }); }
      if (late()) return;
    }
    if (digits) {
      far = await zipAt(Number(digits));
      if (late()) return;
      if (!far) { note.textContent = `${digits} isn’t on the list of US ZIP codes. For another country, pick the country first.`; $("found").replaceChildren(); return; }
      for (let i = 0; i < count; i++) if (fits[i] && Math.abs(places[2 * i + 1] - far[1]) < 4) best.push([miles(i, far), i]);
      best = best.filter(([d]) => d < 100).sort((p, q) => p[0] - q[0]).slice(0, SHOWN);
      fits.fill(0);
      for (const [, i] of best) fits[i] = 1;
    } else if (typed.length > 1) {
      const [{ text }, sorts] = await Promise.all([readAll((part) => { if (!late()) note.textContent = `Opening the doors, ${Math.round(part * 100)}%`; }), readKinds()]);
      if (late()) return;
      // Two letters are a whole word, like TX, or they would be in everything.
      const has = words.map((w) => (w.length < 3 ? ` ${w} ` : w));
      for (let i = 0; i < count; i++) {
        if (!fits[i]) continue;
        const [name, town_, rest] = text[i];
        if (!has.every((w) => name.includes(w) || town_.includes(w) || rest.includes(w))) { fits[i] = 0; continue; }
        // The name itself first, then a town of that name, then names that start with it, then the rest. Famous ones come before museums, and museums before galleries.
        const whole = ` ${typed} `;
        best.push([(name === whole || (sorts[i] > "Z" && name.includes(` ${typed}`)) ? 0 : name.startsWith(` ${typed}`) ? 1 : name.includes(` ${typed}`) ? 2 : has.every((w) => name.includes(w)) ? 3 : town_ === whole ? 4 : 5) * 1000 + (sorts[i] > "Z" ? 0 : sorts[i] === "G" ? 500 : 300) + Math.min(99, name.length), i]);
      }
      best.sort((p, q) => p[0] - q[0]);
    }
    only = fits;
    const total = asking ? size(0, count) : 0, few = best.slice(0, best.length > SHOWN ? 12 : SHOWN).map(([d, i]) => [i, far && d]);
    const rows = await Promise.all(few.map(([i]) => place(i)));
    if (late()) return;
    $("found").replaceChildren(...few.map(([i, d], n) => make("li", {}, link(rows[n]), make("small", { className: d !== null && far ? "far" : "", textContent: d !== null && far ? `${d < 10 ? d.toFixed(1) : Math.round(d)} mi` : [rows[n][2], whereIs(i)].filter(Boolean).join(", ") }))));
    note.textContent = !asking ? "" : !total ? (far ? `Nothing within 100 miles of ${digits}.` : "Nothing like that here. Try fewer letters, or the town.") : far ? `The closest to ${digits}, nearest first.` : best.length > SHOWN ? `${many(total)} found. The closest names are first, and all of them are folded below.` : `${many(total)} found.`;
    const flat = best.length > 0 && best.length <= SHOWN; // Few enough to read as they are.
    $("list").replaceChildren(...(flat || (asking && !total) ? [] : listed()));
    view(root.classList.contains("listed"));
    if (globe) {
      picked.replaceChildren();
      globe.only(only);
      globe.warm(flat ? few.map(([i]) => i) : []);
      if (total && (typed.length > 1 || c)) globe.fit(flat || !best.length ? null : best.slice(0, 400).map(([, i]) => i));
    }
  } catch { if (!late()) note.textContent = SORRY; }
}
$("find").addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(look, 240); });
$("find").addEventListener("keydown", (e) => { if (e.key === "Enter") { clearTimeout(wait); look(); } });

woken.then(() => $("title").focus({ preventScroll: true }));
