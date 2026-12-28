/* BackyardLore on the web, part two: the app's other games, its badges, Ask, and About.
   The rules and words are the same as in the iPhone app 1.0 (21): Model/GameLogic.swift, GameData.swift, GameProgress.swift, AskLore.swift.
   compact.js calls BLExtras once and draws what it returns. Everything stays in this browser. */
window.BLExtras = (X) => {
'use strict';
const { esc, card, ul, ext, animal, thumb, photo, trackImg, nb, back, foot, toast, store, jget, jset, shuffle, TRACKS, st, render, imgOf } = X;
const $ = s => document.querySelector(s);
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const GUIDE = '#/animal/';

/* ---------- saved progress and badges ---------- */
const KEY = 'beastlore.games';
const blank = { dailyDay: 0, dailyGuesses: [], dailySolved: false, streak: 0, bestStreak: 0, lastSolved: null, lookalikeBest: 0, nativeStreak: 0, nativeBest: 0, invasiveRun: 0, fableBest: 0, tales: [], people: [], blitzBest: 0, stamps: {}, customCards: [], badges: [], noClock: false };
const P = Object.assign(structuredClone(blank), jget(KEY, {}));
const write = () => jset(KEY, P);
const BADGES = [
  ['daily_7', '🔥', 'One-week tracker', 'Solve the Daily Track 7 days in a row.'], ['daily_30', '🔥', 'One-month tracker', 'Solve the Daily Track 30 days in a row.'], ['daily_100', '🔥', 'Hundred-day tracker', 'Solve the Daily Track 100 days in a row.'],
  ['tracks_perfect', '🐾', 'Perfect prints', 'Name all 8 tracks in one game of Whose track?'], ['fable_perfect', '🎲', 'Fable buster', 'Get all 8 right in Fact or fable?'],
  ['lookalike_perfect', '👀', 'Sharp eyes', 'Finish a Look-alike Showdown with 8 or more right and without a miss.'], ['invasive_spotter', '🚫', 'Invasive spotter', 'Spot 10 invasive animals in a row without a mistake.'],
  ['bingo_line', '🎯', 'Bingo!', 'Stamp three in a row on a bingo card.'], ['bingo_full', '🏅', 'Full card', 'Stamp all nine squares on a bingo card.'],
  ['cards_reptiles', '🐢', 'Reptile set', 'Collect the 3 native reptile cards.'], ['cards_natives', '🌴', 'Florida natives set', 'Collect the 5 Florida native cards.'], ['cards_invaders', '🐸', 'Invaders set', 'Collect the 4 Invader cards in the set.'], ['cards_all', '🃏', 'Every card in the sets', 'Collect all 9 cards in the three sets.'],
  ['lore_tales', '📖', 'Tale keeper', 'Match all 14 tales in Lore Match.'], ['lore_naturalists', '🧭', 'Friend of naturalists', 'Match all 6 naturalists in Lore Match.'],
  ['bioblitz_5', '🌿', 'Family Bioblitz: 5', 'Log 5 kinds of animals in one Family Bioblitz weekend.'], ['bioblitz_10', '🌳', 'Family Bioblitz: 10', 'Log 10 kinds of animals in one Family Bioblitz weekend.'],
];
function award(...ids) {
  const fresh = ids.filter(i => !P.badges.includes(i)); if (!fresh.length) return;
  P.badges.push(...fresh); write();
  toast('🏅 Badge earned: ' + fresh.map(i => BADGES.find(b => b[0] === i)[2]).join(', '), 9000);
}
const badgeCard = () => card(`Badges: ${P.badges.length} of ${BADGES.length}`, '<ul class="badges">' + BADGES.map(([id, em, t, how]) => { const won = P.badges.includes(id); return `<li class="${won ? 'won' : ''}"><i aria-hidden="true">${won ? em : '🔒'}</i><span><b>${esc(t)}</b> <span class="mut">${won ? 'Earned.' : 'Not earned yet.'}</span><br>${esc(how)}</span></li>`; }).join('') + '</ul>', { f: 1 });

/* ---------- the same numbers as the iPhone for the same seed ---------- */
const M64 = (1n << 64n) - 1n;
function seeded(seed) {
  let s = (BigInt.asUintN(64, BigInt(seed)) * 0x9E3779B97F4A7C15n + 0x2545F4914F6CDD1Dn) & M64;
  const next = () => { s = (s + 0x9E3779B97F4A7C15n) & M64; let z = s; z = ((z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n) & M64; z = ((z ^ (z >> 27n)) * 0x94D049BB133111EBn) & M64; return z ^ (z >> 31n); };
  return list => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Number(next() % BigInt(i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
}
const dayOf = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const dailyOrder = (cycle, n) => seeded(cycle)([...Array(n).keys()]);
function dailyIndex(day, n) {
  const cycle = Math.floor(day / n), o = dailyOrder(cycle, n);
  if (n > 2 && o[0] === dailyOrder(cycle - 1, n)[n - 1]) [o[0], o[1]] = [o[1], o[0]];
  return o[day % n];
}
const dailyNo = day => Math.max(1, day - 20806 + 1);

/* ---------- pieces the games share ---------- */
const answers = (list, right, picked, attr) => `<div class="ans">${list.filter(c => picked == null || c === right || c === picked).map(c => {
  const m = picked == null ? '' : c === right ? 'ok' : 'no';
  return `<button class="${m}" ${attr}="${esc(c)}" ${m ? 'disabled' : ''}>${esc(c)}${m ? `<span class="mk"><span aria-hidden="true">${m === 'ok' ? '✓' : '✕'}</span> ${m === 'ok' ? 'Right answer' : 'Your answer'}</span>` : ''}</button>`;
}).join('')}</div>`;
const page = html => `<div class="gamecard play">${html}</div>`;
const h2 = (t, q) => `<div class="h2" role="heading" aria-level="2" ${q ? 'data-q tabindex="-1"' : ''}>${esc(t)}</div>`;
const result = html => `<div class="res" data-focus tabindex="-1">${html}</div>`;
const meter = (v, max) => `<div class="meter" aria-hidden="true"><i style="width:${Math.min(100, v / max * 100)}%"></i></div>`;
const submit = { inat: 'https://www.inaturalist.org/observations/upload', ebird: 'https://ebird.org/submit', eddmaps: 'https://www.eddmaps.org/florida/' };

/* ---------- Daily Track ---------- */
const CLUES = {
  'black-bear': ['Five toes on every foot.', 'A slow, rolling walk. The hind foot often lands on top of the front print.', 'Forests, swamps and scrub.'],
  'raccoon': ['Five long, thin toes on every foot.', 'It waddles: prints come in pairs, a front foot beside a hind foot.', 'Near water, and around houses at night.'],
  'white-tailed-deer': ['Two toes on every foot.', 'A neat, narrow line. Hind feet step almost into the front prints.', 'Forest edges, fields and yards.'],
  'great-blue-heron': ['Four toes: three forward and one back.', 'It walks on two feet with long steps, one print in front of the other.', 'The edge of shallow water.'],
  'american-alligator': ['Five toes in front, four behind.', 'A wide walk, with a groove down the middle where something heavy drags.', 'The banks of lakes, rivers and swamps.'],
  'gopher-tortoise': ['Blunt feet with short, strong claws. Toes are hard to count.', 'A slow walk that leaves two rows close together.', 'Dry, sandy hills, often near a burrow.'],
  'green-anole': ['Five long, thin toes on every foot.', 'Quick dashes, with a thin wavy line behind.', 'Shrubs, vines, fences and walls.'],
  'cuban-treefrog': ['Four toes in front, five behind.', 'It hops, so prints come in groups with a gap between.', 'Trees, gardens and walls, on warm wet nights.'],
};
const TRIES = 4;
const streakNow = day => (P.lastSolved ?? -9) >= day - 1 ? P.streak : 0;
const dailyDone = day => P.dailyDay === day && (P.dailySolved || P.dailyGuesses.length >= TRIES);
function daily() {
  const day = dayOf(new Date());
  if (P.dailyDay !== day) { P.dailyDay = day; P.dailyGuesses = []; P.dailySolved = false; write(); }
  const t = TRACKS[dailyIndex(day, TRACKS.length)], g = P.dailyGuesses, over = dailyDone(day), misses = g.filter(x => x !== t.id).length;
  nb('Daily Track', back('#/tracks', 'Games'));
  const clues = (over ? 3 : misses) ? `<div class="clues">${['Toes', 'How it moves', 'Where it lives'].slice(0, over ? 3 : misses).map((k, i) => `<p><b>${k}:</b> ${esc(CLUES[t.id][i])}</p>`).join('')}</div>` : '';
  const a = animal(t.gid);
  return page(`<div class="score"><span>Track #${dailyNo(day)}</span><span>🔥 Streak: ${streakNow(day)}</span></div>
  <div class="track ${g.length && !over ? 'sm' : ''}"><img src="${trackImg(t.id)}" alt="Today's track, pressed into beach sand${over ? '. ' + esc(t.clue) : ''}"></div>
  <div class="tries" role="img" aria-label="${g.length} of ${TRIES} guesses used">${[0, 1, 2, 3].map(i => `<i class="${i >= g.length ? '' : g[i] === t.id ? 'ok' : 'no'}">${i >= g.length ? '' : g[i] === t.id ? '🐾' : '✕'}</i>`).join('')}</div>
  ${over ? result(`${h2(P.dailySolved ? ['The neighbors are impressed.', 'Sharp eyes.', 'Well tracked.', 'Just in time.'][Math.min(3, misses)] : 'It got away.')}<p><b>It's the ${esc(t.name.charAt(0).toLowerCase() + t.name.slice(1)).replace(/^florida/, 'Florida').replace(/^american/, 'American')}.</b></p><p>${esc(t.clue)}</p><p>${esc(t.fact)}</p>`) + clues
    + (a ? `<p><b>Field marks</b></p>${ul(a.sections.spot.fieldMarks.slice(0, 2))}<a class="lnk" href="${GUIDE}${a.id}">Open its field guide page ›</a>` : '')
    + `<button class="bt w" data-g="share">Share without spoilers</button><p class="mut">Best streak: ${P.bestStreak}. A new track comes at midnight.</p>`
  : (g.length ? result(`<b>Not that one. Here's a clue.</b>${clues}`) : h2('Whose track is this?', 1))
    + `<div class="choices">${TRACKS.slice().sort((x, y) => x.name.localeCompare(y.name)).map(c => `<button data-g="guess" data-v="${c.id}" class="${g.includes(c.id) ? 'out' : ''}" ${g.includes(c.id) ? 'disabled' : ''}>${esc(c.name)}${g.includes(c.id) ? '<span class="sr"> (already guessed)</span>' : ''}</button>`).join('')}</div>`}`);
}
function guess(id) {
  const day = dayOf(new Date());
  if (P.dailyDay !== day || dailyDone(day) || P.dailyGuesses.includes(id)) return render(true); // midnight passed: draw the new track first
  const t = TRACKS[dailyIndex(day, TRACKS.length)], right = id === t.id;
  P.dailyGuesses.push(id);
  if (right || P.dailyGuesses.length === TRIES) {
    P.streak = right ? (P.lastSolved === day - 1 ? P.streak + 1 : 1) : 0;
    if (right) { P.lastSolved = day; P.dailySolved = true; }
    P.bestStreak = Math.max(P.bestStreak, P.streak);
  }
  write(); render(true);
  if (right) award(...[[7, 'daily_7'], [30, 'daily_30'], [100, 'daily_100']].filter(([n]) => P.streak >= n).map(x => x[1]));
}
async function shareDaily() {
  const day = P.dailyDay, misses = P.dailyGuesses.length - (P.dailySolved ? 1 : 0);
  const text = `BackyardLore Daily Track #${dailyNo(day)}\n${'🟧'.repeat(misses)}${P.dailySolved ? '🐾' : ''} ${P.dailySolved ? misses + 1 : 'X'}/${TRIES}\nhttps://brunchlore.com/backyardlore/#/games/daily`;
  try { if (navigator.share) return await navigator.share({ text }); } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('Result copied'); } catch { toast('Sharing is not available here'); }
}

/* ---------- Look-alike Showdown ---------- */
const MARKS = {
  'gopher-tortoise': 'Domed shell without a hinge, front legs like shovels, and always on dry land.',
  'american-alligator': 'Broad, rounded snout, smooth between the eyes, with only the upper teeth showing when its mouth is closed.',
  'great-blue-heron': 'Blue-grey, about 4 ft tall, and it flies with its neck folded in an S.',
  'green-anole': 'Bright green that can turn brown, with a pink throat fan.',
  'monarch': 'Thick black veins on all its orange wings, and the hind wing does not have a line across it.',
  'cuban-treefrog': 'Huge toe pads, big bulging eyes, and smooth skin fused to the top of its head.',
};
const ROUNDS = 15;
let la = null, tick = 0;
const stopClock = () => { clearInterval(tick); tick = 0; };
const laAll = () => X.A().flatMap(a => {
  const sim = a.sections.spot.similar, names = [a.common, ...sim.map(s => s.name)], mark = MARKS[a.id];
  if (!mark || names.length < 2) return [];
  return [{ photo: a.id, right: a.common, names, mark }, { clue: mark, right: a.common, names, mark }, ...sim.map(s => ({ clue: s.how, right: s.name, names, mark: s.how }))];
});
function laDeal() { if (!la.deck.length) la.deck = shuffle(laAll()); la.q = la.deck.pop(); la.names = shuffle(la.q.names); la.pick = null; la.n++; }
function laEnd() {
  stopClock(); la.over = true;
  if (!la.free) { P.lookalikeBest = Math.max(P.lookalikeBest, la.score); write(); }
  if (!la.misses && la.score >= 8) award('lookalike_perfect');
}
function laClock() {
  stopClock(); let last = Date.now();
  tick = setInterval(() => {
    const now = Date.now(), gone = Math.min(.3, (now - last) / 1000); last = now; // time away from the page does not count
    if (!la || la.over || st.view !== 'game' || st.game !== 'lookalike') return stopClock();
    if (la.pick != null || document.hidden || document.querySelector('dialog[open]')) return;
    const was = la.left; la.left = Math.max(0, la.left - gone);
    if (was > 10 && la.left <= 10) X.say('10 seconds left');
    const e = $('#clock'); if (e) e.textContent = Math.ceil(la.left); const m = $('.play .meter i'); if (m) m.style.width = la.left / 60 * 100 + '%';
    if (!la.left) { laEnd(); render(true); }
  }, 200);
}
function lookalike() {
  nb('Look-alike Showdown', back('#/tracks', 'Games'));
  if (!la) return page(`${h2("Who's who?", 1)}<p>A box turtle or a tortoise? A monarch or a viceroy? Pick the right one before time runs out. The clock stops while you read the field mark, and a miss costs 5 seconds.</p>
    <img class="photo" src="${photo('monarch')}" alt="A monarch butterfly">${P.lookalikeBest ? `<p><b>Your best: ${P.lookalikeBest}</b></p>` : ''}
    <label class="sw"><input type="checkbox" data-gc="noclock" ${P.noClock ? 'checked' : ''}><span><b>Play without the clock</b><br>Take as long as you like with ${ROUNDS} animals. These scores do not count as your best.</span></label>
    <button class="bt w" data-g="lastart">${P.noClock ? 'Start' : 'Start the clock'}</button>`);
  if (la.over) return page(result(`${h2(la.score >= 8 ? 'The neighbors are impressed.' : la.free ? 'All done.' : 'Time!')}<p><b>You told ${la.score} apart, with ${plural(la.misses, 'miss', 'misses')}.</b></p><p>Your best: ${P.lookalikeBest}. Each animal's page has a Look-alikes card if you want to practice.</p>`)
    + '<div class="btns"><button class="bt" data-g="lastart">Play again</button><button class="bt s" data-g="laquit">Change the clock</button></div>');
  if (!la.free && !tick) laClock(); // back from another page
  const q = la.q, more = la.free ? la.n < ROUNDS : la.left > 0;
  return page(`<div class="score"><span>${la.free ? `Animal ${la.n} of ${ROUNDS}` : `<span aria-hidden="true">⏱</span> <span id="clock">${Math.ceil(la.left)}</span> seconds left`}</span><span>Score ${la.score}</span></div>${meter(la.free ? la.n : la.left, la.free ? ROUNDS : 60)}
    ${q.photo ? `${h2('Which animal is this?', 1)}<img class="photo" src="${photo(q.photo)}" alt="Photo: ${esc(q.mark)}">` : `${h2('Which one fits this field mark?', 1)}<p class="mark">${esc(q.clue)}</p>`}
    ${answers(la.names, q.right, la.pick, 'data-la')}
    ${la.pick != null ? result(`<b>${la.pick === q.right ? 'Right.' : `Not this time. It's: ${esc(q.right)}.`}</b><p><b>How to tell:</b> ${esc(q.mark)}</p>`) + `<button class="bt w" data-g="lanext">${more ? 'Next' : 'See my score'}</button>` : ''}`);
}

/* ---------- Native or Invader? ---------- */
const EXTRA = [ // Florida animals from the app's own list; the ones without a guide page also appear in the sighting form
  ['burmese-python', 'Burmese python', '🐍', 1, 'From Southeast Asia. Escaped and released pets now breed in the Everglades and eat native mammals and birds.'],
  ['green-iguana', 'Green iguana', '🦎', 1, 'From Central and South America. It digs into canal banks and seawalls and eats garden plants.'],
  ['tegu', 'Argentine tegu', '🦎', 1, 'From South America, through the pet trade. This big lizard eats the eggs of ground-nesting animals.'],
  ['lionfish', 'Lionfish', '🐠', 1, 'From the Indian and Pacific Oceans. It eats young reef fish, and its spines are venomous.'],
  ['cane-toad', 'Cane toad', '🐸', 1, "From Central and South America. Its skin poison can kill a dog that bites it, so look and don't touch."],
  ['brown-anole', 'Brown anole', '🦎', 1, 'From Cuba and the Bahamas. It pushes green anoles higher up into the trees.'],
  ['wild-hog', 'Feral hog', '🐗', 1, 'Brought by Spanish explorers in the 1500s. Hogs root up soil and wetlands and eat native plants and eggs.'],
  ['red-imported-fire-ant', 'Red imported fire ant', '🐜', 1, 'From South America, by ship in the 1930s. Colonies sting in a group and attack animals that nest on the ground.'],
  ['pouched-rat', 'Gambian pouched rat', '🐀', 1, 'From Africa. Escaped pets started breeding on Grassy Key in the Florida Keys.'],
  ['florida-panther', 'Florida panther', '🐆', 0, "Florida's state animal. Only about 120 to 230 adults are left in the wild.", 'Endangered'],
  ['manatee', 'West Indian manatee', '🌊', 0, 'A gentle plant eater that gathers at warm springs in winter.', 'Threatened'],
  ['florida-scrub-jay', 'Florida scrub-jay', '🐦', 0, 'The only kind of bird that lives in Florida and nowhere else.', 'Threatened'],
  ['indigo-snake', 'Eastern indigo snake', '🐍', 0, 'The longest native snake in the United States. It shelters in gopher tortoise burrows.', 'Threatened'],
  ['roseate-spoonbill', 'Roseate spoonbill', '🪶', 0, 'Its pink color comes from its food. It sweeps a spoon-shaped bill through shallow water.', 'State-threatened in Florida'],
  ['florida-black-bear', 'Florida black bear', '🐻', 0, "Florida's only bear. It eats mostly plants, nuts, berries and insects."],
  ['raccoon', 'Raccoon', '🦝', 0, 'At home all over Florida, from swamps to back yards. Its front paws feel for food.'],
  ['white-tailed-deer', 'White-tailed deer', '🦌', 0, 'A main food of the Florida panther. The tiny Key deer is one kind.'],
].map(([id, name, em, inv, line, risk]) => ({ id, name, em, inv: !!inv, line, risk }));
const LINES = {
  'gopher-tortoise': "It has dug its burrows in Florida's sandy hills since long before people came.", 'american-alligator': "Florida's state reptile, found in all 67 counties.",
  'great-blue-heron': "North America's largest heron fishes Florida's shallows all year.", 'green-anole': 'The only anole that is native to the mainland United States.',
  'monarch': 'It passes through Florida in spring and fall, and some stay all year in the south.', 'cuban-treefrog': "From Cuba, the Bahamas and the Cayman Islands. It eats Florida's native treefrogs.",
};
const missing = () => EXTRA.filter(e => !animal(e.id));
let ni = null;
const niStart = () => {
  const all = X.A().filter(a => a.origin !== 'introduced').map(a => ({ id: a.id, name: a.common, inv: a.origin === 'invasive', page: 1, line: LINES[a.id] || (EXTRA.find(e => e.id === a.id) || {}).line || 'Native range: ' + a.sections.idr.traits.nativeRange })).concat(missing());
  ni = { deck: shuffle(all).slice(0, 12), i: 0, score: 0, ans: null };
};
function native() {
  nb('Native or Invader?', back('#/tracks', 'Games'));
  if (!ni) return page(`${h2('Does it belong here?', 1)}<p>Twelve Florida animals. Swipe left if it is native, right if it is an invader, or use the buttons. Your streak carries on from game to game until you miss.</p>
    <div class="sides"><div class="nat"><b><span aria-hidden="true">← </span>Native</b>It belongs here</div><div class="inv"><b>Invader<span aria-hidden="true"> →</span></b>People brought it, and it does harm</div></div>
    ${P.nativeBest ? `<p><b>Streak: ${P.nativeStreak}. Best: ${P.nativeBest}.</b></p>` : ''}<button class="bt w" data-g="nistart">Start</button>`);
  if (ni.i >= ni.deck.length) return page(result(`${h2(ni.score >= 10 ? 'The neighbors are impressed.' : 'Good eye.')}<p><b>You got ${ni.score} of ${ni.deck.length}.</b></p><p>Streak: ${P.nativeStreak}. Best: ${P.nativeBest}.</p>`)
    + `<p><b>Saw one? Report it.</b><br>A photo of an invader, with the place and the date, helps scientists stop it from spreading. Look and don't touch: some are venomous or poisonous.</p><p>${ext(submit.eddmaps, 'Report it to EDDMapS')}</p><button class="bt w" data-g="nistart">Play again</button>`);
  const q = ni.deck[ni.i], done = ni.ans !== null, right = done && ni.ans === q.inv;
  return page(`<div class="score"><span>${ni.i + 1} of ${ni.deck.length}</span><span>🔥 Streak: ${P.nativeStreak}</span></div>
    <div class="swipe" ${done ? '' : 'data-swipe'}>${q.page ? `<img class="photo" src="${photo(q.id)}" alt="" draggable="false">` : `<div class="bigem" aria-hidden="true">${q.em}</div>`}${h2(q.name, !done)}</div>
    ${done ? result(`<b class="${right ? 'yes' : 'nope'}"><span aria-hidden="true">${right ? '✓' : '✕'}</span> ${right ? 'Right' : 'Not this time'}. ${q.inv ? "It's an invader." : "It's native."}</b><p>${esc(q.line)}</p>`) + `<button class="bt w" data-g="ninext">${ni.i + 1 < ni.deck.length ? 'Next animal' : 'See my score'}</button>`
      : '<div class="two"><button class="nat" data-g="ni" data-v="0"><span aria-hidden="true">← </span>Native</button><button class="inv" data-g="ni" data-v="1">Invader<span aria-hidden="true"> →</span></button></div><p class="mut" style="text-align:center">Swipe the card, or use a button.</p>'}`);
}
function niPick(inv) {
  if (!ni || ni.ans !== null) return; const q = ni.deck[ni.i], right = inv === q.inv; ni.ans = inv;
  if (right) { ni.score++; P.nativeStreak++; if (q.inv) P.invasiveRun++; P.nativeBest = Math.max(P.nativeBest, P.nativeStreak); } else { P.nativeStreak = 0; P.invasiveRun = 0; }
  write(); render(true); if (P.invasiveRun >= 10) award('invasive_spotter');
}
let drag = null; // swiping the card; the two buttons do the same
document.addEventListener('pointerdown', e => { const s = e.target.closest && e.target.closest('[data-swipe]'); if (s && e.isPrimary) drag = { s, x: e.clientX, dx: 0 }; });
document.addEventListener('pointermove', e => { if (!drag || !e.isPrimary) return; drag.dx = e.clientX - drag.x; drag.s.style.transform = `translateX(${drag.dx}px)${matchMedia('(prefers-reduced-motion:reduce)').matches ? '' : ` rotate(${drag.dx / 24}deg)`}`; });
const drop = ok => { if (!drag) return; const { s, dx } = drag; drag = null; s.style.transform = ''; if (ok && Math.abs(dx) > 80) niPick(dx > 0); };
document.addEventListener('pointerup', () => drop(true)); document.addEventListener('pointercancel', () => drop(false));

/* ---------- Lore Match ---------- */
const TALES = { // which animal each tale is about, and the parts of the world it belongs to, so a wrong choice is really wrong
  'tortoise-hare': ['🐢 A tortoise and a hare', 'greece'], 'heron': ['🪶 A heron', 'france'], 'monkey-crocodile': ['🐒 A monkey and a crocodile', 'india'], 'elephants-child': ['🐘 An elephant', 'india england'],
  'butterfly-dream': ['🦋 A butterfly', 'china'], 'frog-prince': ['🐸 A frog', 'germany'], 'anansi': ['🕷️ A spider', 'ghana'], 'urashima': ['🐢 A sea turtle', 'japan'], 'moon-hare': ['🐇 A hare', 'india china japan america'],
  'jungle-book': ['🐻 A bear, a panther and a tiger', 'india england'], 'ugly-duckling': ['🦢 A swan', 'denmark'], 'black-beauty': ['🐴 A horse', 'england'], 'moby-dick': ['🐋 A whale', 'america'], 'raven-light': ['🐦‍⬛ A raven', 'america'],
};
const PEOPLE = { merian: '🐛 Caterpillars and butterflies', bartram: '🐊 The alligators of the St. Johns River', audubon: '🪶 The birds of America', darwin: '🐦 Finches and giant tortoises', goodall: '🐒 Wild chimpanzees', carr: '🐢 Sea turtles' };
let lm = { deck: 'tales', q: null };
const others = (map, mine, n) => shuffle([...new Set(map)].filter(x => x !== mine)).slice(0, n);
function lmDeal() {
  const L = X.L(), tales = lm.deck === 'tales', all = (tales ? L.tales : L.naturalists).filter(x => (tales ? TALES : PEOPLE)[x.id]), have = tales ? P.tales : P.people;
  const locked = all.filter(x => !have.includes(x.id)), pool = locked.length ? locked : all, last = lm.q && lm.q.id;
  const q = shuffle(pool.filter(x => x.id !== last))[0] || pool[0];
  lm.q = q; lm.a1 = lm.a2 = null;
  if (tales) {
    const mine = TALES[q.id][1].split(' ');
    lm.places = shuffle([q.place, ...others(all.filter(t => !TALES[t.id][1].split(' ').some(r => mine.includes(r))).map(t => t.place), q.place, 2)]);
    lm.who = shuffle([TALES[q.id][0], ...others(Object.values(TALES).map(v => v[0]), TALES[q.id][0], 2)]);
  } else { lm.a1 = 'skip'; lm.who = shuffle([PEOPLE[q.id], ...others(Object.values(PEOPLE), PEOPLE[q.id], 2)]); }
}
const taleStory = t => `<p class="mut">${esc(t.teller)} · ${esc(t.place)} · ${esc(t.when)}</p><p>${esc(t.story)}</p><p><b>The real animal.</b> ${esc(t.real)}</p>${t.link ? `<p>${ext(t.link, 'Read more about the story')}</p>` : ''}`;
const chips = ids => (ids || []).filter(animal).map(id => `<a class="lnk" href="${GUIDE}${id}">${esc(animal(id).common)}</a>`).join(' · ');
const personStory = n => `<p class="mut">${esc(n.years)} · ${esc(n.place)}</p><p><b>${esc(n.headline)}</b></p><p>${esc(n.story)}</p><p class="mut">${esc(n.legacy || '')}</p>${chips(n.animals)}`;
function lore() {
  nb('Lore Match', back('#/tracks', 'Games'));
  const L = X.L(), tales = lm.deck === 'tales', have = tales ? P.tales : P.people, all = tales ? L.tales : L.naturalists, q = lm.q;
  const seg = `<div class="seg" role="group" aria-label="Deck">${[['tales', 'Tales'], ['people', 'Naturalists']].map(([k, l]) => `<button data-g="deck" data-v="${k}" aria-pressed="${lm.deck === k}">${l}</button>`).join('')}</div>`;
  if (!q) {
    const got = all.filter(x => have.includes(x.id));
    return seg + page(`${h2(tales ? 'Where is it from, and who is in it?' : 'Who studied what?', 1)}<p>${tales ? 'Match each tale to its place and its animal. Get both right to unlock the full story.' : 'Match each naturalist to the animals they studied to unlock their story.'}</p><p><b>${got.length} of ${all.length} unlocked</b></p>${meter(got.length, all.length)}<button class="bt w" data-g="lmdeal">${got.length === all.length ? 'Play again' : got.length ? 'Next match' : 'Start'}</button>`)
      + got.map(x => card(tales ? x.title : x.name, tales ? taleStory(x) : personStory(x), { f: 1 })).join('');
  }
  const who = tales ? TALES[q.id][0] : PEOPLE[q.id], won = lm.a2 === who && (!tales || lm.a1 === q.place);
  return seg + page(`<div class="taleh"><small>${tales ? 'TALE' : 'NATURALIST'}</small>${h2(tales ? q.title : q.name, lm.a1 === null || lm.a1 === 'skip')}<span>${esc(tales ? q.when : q.years)}</span></div>
    ${tales ? `<p><b>Where is it from?</b></p>${answers(lm.places, q.place, lm.a1, 'data-lm1')}` : ''}
    ${lm.a1 !== null ? `<p ${tales && lm.a2 === null ? 'data-focus tabindex="-1"' : ''}>${tales && lm.a2 === null ? (lm.a1 === q.place ? 'Right. ' : `Not quite: it is from ${esc(q.place)}. `) : ''}<b>${tales ? 'Who is it about?' : 'What did this naturalist study?'}</b></p>${answers(lm.who, who, lm.a2, 'data-lm2')}` : ''}
    ${lm.a2 !== null ? result(`<b>${won ? 'Story unlocked' : `Almost. ${tales ? 'This tale' : esc(q.name)} will come back.`}</b>${won ? (tales ? taleStory(q) : personStory(q)) : ''}`) + '<div class="btns"><button class="bt s" data-g="lmhome">My stories</button><button class="bt" data-g="lmdeal">Next match</button></div>' : ''}`);
}
function lmDone() {
  const tales = lm.deck === 'tales', q = lm.q, L = X.L();
  if (tales ? lm.a1 === q.place && lm.a2 === TALES[q.id][0] : lm.a2 === PEOPLE[q.id]) {
    const list = tales ? P.tales : P.people; if (!list.includes(q.id)) list.push(q.id); write();
    if (list.length >= (tales ? L.tales : L.naturalists).length) award(tales ? 'lore_tales' : 'lore_naturalists');
  }
}

/* ---------- Animal Cards ---------- */
const CORE = ['gopher-tortoise', 'american-alligator', 'great-blue-heron', 'green-anole', 'monarch', 'cuban-treefrog'], YARD = ['brown-anole', 'green-iguana', 'cane-toad'];
const SETS = [['reptiles', 'Reptiles'], ['natives', 'Florida natives'], ['invaders', 'Invaders']];
function allCards() {
  return X.A().map(a => {
    const e = EXTRA.find(x => x.id === a.id), inv = a.origin === 'invasive', why = { 'gopher-tortoise': 'State-threatened in Florida', monarch: 'Proposed as threatened in the United States' }[a.id] || (e && e.risk);
    const sets = CORE.includes(a.id) ? [inv ? 'invaders' : 'natives', ...(a.category === 'reptile' && !inv ? ['reptiles'] : [])] : YARD.includes(a.id) ? ['invaders'] : [];
    return { id: a.id, name: a.common, em: e ? e.em : '🐾', a, e, rare: inv ? 'Invader' : why ? 'Gold' : 'Common', why, sets };
  }).concat(missing().map(e => ({ id: e.id, name: e.name, em: e.em, e, rare: e.inv ? 'Invader' : e.risk ? 'Gold' : 'Common', why: e.risk, sets: [] })));
}
const cardHas = (c, s) => s.aid ? s.aid === c.id : !!c.e && fold(s.name) === fold(c.e.name);
const cardPic = (c, log) => { const s = log.find(x => cardHas(c, x) && imgOf(x)); return s ? `<img src="${imgOf(s)}" alt="Your photo: ${esc(c.name)}">` : c.a ? `<img src="${thumb(c.id)}" alt="" loading="lazy">` : `<span class="bigem" aria-hidden="true">${c.em}</span>`; };
function cards() {
  nb('Animal Cards', back('#/tracks', 'Games'));
  const log = store.get(), all = allCards(), have = new Set(all.filter(c => log.some(s => cardHas(c, s))).map(c => c.id));
  const grid = (list, name) => `<div class="acards slide" data-l="${name}">${list.map(c => have.has(c.id)
    ? `<button class="ac ${c.rare.toLowerCase()}" data-ac="${c.id}">${cardPic(c, log)}<b>${esc(c.name)}</b><small>${c.rare}</small></button>`
    : `<div class="ac lock"><span class="bigem" aria-hidden="true">🐾</span><b>${esc(c.name)}</b><small><span aria-hidden="true">🔒 </span>Not seen yet</small></div>`).join('')}</div>`;
  return page(`${h2(`${have.size} of ${all.length} collected`, 1)}<p>Log an animal you really saw to win its card. Gold cards are animals at risk. Invader cards are species that people brought here.</p>
    ${SETS.map(([k, l]) => { const m = all.filter(c => c.sets.includes(k)), g = m.filter(c => have.has(c.id)).length; return `<div class="score"><span>${l}</span><span>${g} of ${m.length}</span></div>${meter(g, m.length)}`; }).join('')}
    <a class="bt w" href="#/sightings/new">Log a sighting</a>`) + grid(all.filter(c => c.sets.length), 'The sets')
    + page(`${h2('Bonus cards')}<p>More animals from the field guide, some of them rare or shy. The sets do not need them, so never go looking for trouble to get one.</p>`)
    + [['mammal', 'Mammals'], ['bird', 'Birds'], ['reptile', 'Reptiles'], ['amphibian', 'Amphibians'], ['fish', 'Fish and sea'], ['insect', 'Insects'], ['spider', 'Spiders and kin'], ['', 'More Florida animals']].map(([k, l]) => { const of = all.filter(c => !c.sets.length && (c.a ? c.a.category : '') === k); return of.length ? card(`${l}: ${of.filter(c => have.has(c.id)).length} of ${of.length}`, grid(of, l), { f: 1 }) : ''; }).join('') + foot();
}
function openAnimalCard(id) {
  const c = allCards().find(x => x.id === id), log = store.get(), seen = log.filter(s => cardHas(c, s)).sort((x, y) => x.t - y.t)[0], t = c.a && c.a.sections.idr.traits, L = X.L();
  const tale = c.a && L && L.tales.find(x => (x.animals || []).includes(id)), who = c.a && L && L.naturalists.find(x => (x.animals || []).includes(id));
  X.sheet(c.name, `<div class="acbig ${c.rare.toLowerCase()}">${cardPic(c, log)}<p><small class="rare">${c.rare} card</small>${c.why ? ` <b>${esc(c.why)}</b>` : ''}</p>${c.a ? `<p><i>${esc(c.a.scientific)}</i></p><p><b>Size:</b> ${esc(t.size)}</p><p><b>Lifespan:</b> ${esc(t.lifespan)}</p><p><b>Diet:</b> ${esc(t.diet)}</p><p><b>Status:</b> ${esc(t.status)}</p>` : ''}${c.e ? `<p>${esc(c.e.line)}</p>` : ''}
    ${tale ? `<p><b>In a tale: ${esc(tale.title)}</b><br>${esc(tale.story)}</p>` : ''}${who ? `<p><b>Naturalist: ${esc(who.name)}</b><br>${esc(who.headline)}</p>` : ''}
    ${seen ? `<p><b>First seen ${esc(new Date(seen.t).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }))}${X.placeOf(seen) ? ', ' + esc(X.placeOf(seen)) : ''}</b></p>` : ''}</div>
    ${c.a ? `<a class="bt w" href="${GUIDE}${id}" data-close>Open its field guide page</a>` : c.e.inv ? `<p>${ext(submit.eddmaps, 'Report it to EDDMapS')}</p>` : ''}`);
}

/* ---------- Backyard Bingo ---------- */
const ANYWHERE = [
  ['A bird singing', '🎶', 'Stand still for a minute and listen. Can you find the singer?'], ['An animal eating', '🍃', 'What is it eating? Watch from far enough away that it keeps going.'],
  ["A spider's web", '🕸️', 'Morning dew makes webs easy to see. Look, and leave it whole.'], ['A feather on the ground', '🪶', 'Take a photo and leave it there. Most wild bird feathers are protected by law.'],
  ['Two animals together', '🦆', 'Are they friends, family or rivals? Write down what they do.'], ['A hole someone lives in', '🕳️', 'Look from outside. Never reach in or block it.'],
  ['A bee on a flower', '🐝', 'Watch which flowers it picks and which ones it skips.'], ['An animal near water', '💧', 'Puddles, ponds and bird baths all count. Stay back from the edge.'],
  ['A line of ants', '🐜', 'Follow it with your eyes. Where does it start, and what are they carrying?'], ['An animal that is hiding', '🍂', 'Look under leaves and on bark, and put things back the way they were.'],
].map(([text, em, detail]) => ({ text, em, detail }));
const SIGNS = [
  ['gopher-tortoise', 0, 'A half-moon burrow', '🕳️'], ['gopher-tortoise', 3, 'Grazed grass near a burrow', '🌾'], ['american-alligator', 1, 'A tail drag line', '〰️'],
  ['great-blue-heron', 2, 'Three-toed tracks in mud', '👣'], ['great-blue-heron', 0, 'A stick nest up high', '🪺'], ['green-anole', 0, 'A lizard doing push-ups', '🦎'], ['green-anole', 1, 'Shed lizard skin', '🍂'],
  ['monarch', 1, 'Chewed milkweed leaves', '🌿'], ['monarch', 2, 'A jade-green chrysalis', '🟢'], ['cuban-treefrog', 0, 'A frog on a window at night', '🌙'], ['cuban-treefrog', 1, 'Eggs floating in still water', '🫧'],
];
const FACES = { 'gopher-tortoise': '🐢', 'american-alligator': '🐊', 'great-blue-heron': '🪶', 'green-anole': '🦎', monarch: '🦋', 'cuban-treefrog': '🐸' };
function season(d) {
  const y = d.getFullYear(), m = d.getMonth() + 1, k = m === 12 || m < 3 ? 0 : m < 6 ? 1 : m < 9 ? 2 : 3;
  return { name: ['Winter', 'Spring', 'Summer', 'Fall'][k], months: [[12, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11]][k], start: new Date(m < 3 ? y - 1 : y, [11, 2, 5, 8][k], 1).getTime(), year: m === 12 ? y + 1 : y };
}
function seasonCard(d = new Date()) {
  const s = season(d), mix = seeded(s.year * 10 + s.months[0]);
  const score = id => { const a = animal(id), m = a && a.sections.spot.months; return m && m.length === 12 ? Math.max(...s.months.map(x => m[x - 1])) : 0; };
  const list = mix(CORE).filter(id => score(id) >= 2).sort((a, b) => score(b) - score(a)).slice(0, 3).map(id => ({ text: animal(id).common, em: FACES[id] || '🐾', aid: id, about: id, detail: `Where to look: ${animal(id).sections.spot.habitat}.` }));
  const signs = mix(SIGNS.filter(x => score(x[0]) >= 2)).slice(0, 3).map(([id, i, text, em]) => ({ text, em, about: id, detail: animal(id).sections.spot.signs[i] }));
  const any = mix(ANYWHERE).slice(0, 8 - list.length - signs.length), sq = mix([...list, ...signs, ...any]);
  sq.splice(4, 0, { text: 'Any animal track', em: '🐾', detail: 'Look in mud, sand or a dusty path. Count the toes.' });
  return { id: `${s.year}-${s.name.toLowerCase()}`, title: s.name === 'Winter' ? `Winter ${s.year - 1}–${String(s.year).slice(-2)}` : `${s.name} ${s.year}`, start: s.start, squares: sq };
}
const LINESB = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const stampsOf = (c, log) => { const s = new Set(P.stamps[c.id] || []); c.squares.forEach((q, i) => { if (log.some(x => x.t >= c.start && (q.aid ? x.aid === q.aid : c.custom && fold(x.name) === fold(q.text)))) s.add(i); }); return s; };
const rows = s => LINESB.filter(l => l.every(i => s.has(i))).length;
let bcard = '', draft = null;
const theCard = () => P.customCards.find(c => c.id === bcard) || seasonCard();
function bingo() {
  if (st.gsub) return builder();
  const c = theCard(), done = stampsOf(c, store.get()), now = seasonCard();
  nb('Backyard Bingo', back('#/tracks', 'Games'));
  return `<div class="chips" role="group" aria-label="Cards">${[now, ...P.customCards].map(x => `<button data-g="bcard" data-v="${x.custom ? x.id : ''}" class="${x.id === c.id ? 'on' : ''}" aria-pressed="${x.id === c.id}">${esc(x.title)}</button>`).join('')}<a class="mk" href="#/games/bingo/new">＋ Make a card</a></div>`
    + page(`${h2(done.size === 9 ? 'Full card! The neighbors are impressed.' : rows(done) ? 'Bingo!' : 'Find it, tap it, stamp it.', 1)}<p>${done.size} of 9 stamped. Logging an animal on the card stamps its square.</p>
    <div class="bingo">${c.squares.map((q, i) => `<button data-g="square" data-v="${i}" class="${done.has(i) ? 'on' : ''}"><small>Row ${Math.floor(i / 3) + 1}, square ${i % 3 + 1}</small><i aria-hidden="true">${q.em}</i><b>${esc(q.text)}</b>${done.has(i) ? '<span class="stmp">✓ Stamped</span>' : ''}</button>`).join('')}</div>
    ${c.custom ? '<div class="btns"><a class="bt s" href="#/games/bingo/edit">Edit this card</a><button class="bt s danger" data-g="bdel">Delete</button></div>' : ''}`)
    + card('How to play', "<p>Go outside and look. When you find something on the card, tap its square, then I found it, and write down what you saw. Three stamps in a row make a bingo. The season's card changes with the season.</p><p>Parents and teachers: Make a card builds your own, for a park, a class trip or a yard anywhere in the world.</p>", { f: 1 });
}
function square(i) {
  const c = theCard(), q = c.squares[i], on = stampsOf(c, store.get()).has(i), hand = (P.stamps[c.id] || []).includes(i), a = animal(q.about);
  X.sheet(q.text, `<div class="bigem" aria-hidden="true">${q.em}</div>${q.detail ? `<p>${esc(q.detail)}</p>` : ''}<p>${a ? `<b>${esc(a.common)}:</b> ${esc(a.sections.spot.etiquette)}` : 'Look with your eyes, not your hands.'}</p>
    ${on ? `<p><b>✓ Stamped</b></p>${hand ? `<button class="bt s w" data-g="unstamp" data-v="${i}">Take the stamp off</button>` : ''}` : `<button class="bt w" data-g="found" data-v="${i}">I found it</button><p class="mut">This opens a sighting to fill in. Saving it stamps the square.</p>`}`);
}
function builder() {
  const old = st.gsub === 'edit' && P.customCards.find(c => c.id === bcard);
  if (!draft || draft.from !== (old ? old.id : 'new')) draft = { from: old ? old.id : 'new', title: old ? old.title : '', t: old ? old.squares.map(q => q.text) : Array(9).fill('') };
  nb(old ? 'Edit card' : 'New card', back('#/games/bingo', 'Bingo'));
  return `<form class="form" onsubmit="return false"><div class="grp"><label class="tall">Name of the card<input id="bt" maxlength="40" placeholder="Class 2B at the park" value="${esc(draft.title)}"></label></div>
    <div class="sec">Nine things to find</div><div class="grp">${draft.t.map((t, i) => `<label class="tall">Square ${i + 1}<input class="bq" maxlength="60" list="bnames" placeholder="Something to find" value="${esc(t)}"></label>`).join('')}</div>
    <datalist id="bnames">${X.A().map(a => `<option value="${esc(a.common)}">`).join('')}</datalist>
    <p class="mut">Type an animal's name and logging that animal stamps the square. Use things people can see without touching, feeding or getting close.</p>
    <p class="err" id="berr" role="alert"></p>
    <button type="button" class="bt s w" data-g="bfill">Fill the empty squares for me</button><button type="button" class="bt w" data-g="bsave" style="margin-top:10px">Save card</button></form>`;
}
const readDraft = () => { draft.title = $('#bt').value; draft.t = [...document.querySelectorAll('.bq')].map(x => x.value); };
function saveCard() {
  readDraft(); const empty = draft.t.map((t, i) => t.trim() ? 0 : i + 1).filter(Boolean);
  if (empty.length) { $('#berr').textContent = `Fill in ${empty.length === 1 ? 'square' : 'squares'} ${empty.join(', ')} first, or let us fill them.`; document.querySelectorAll('.bq')[empty[0] - 1].focus(); return; }
  const old = P.customCards.find(c => c.id === draft.from), c = { id: old ? old.id : 'card-' + Date.now(), title: draft.title.trim() || 'My card', start: old ? old.start : new Date().setHours(0, 0, 0, 0), custom: true, squares: draft.t.map(t => {
    const text = t.trim(), a = X.A().find(x => [x.common, ...(x.aliases || [])].some(n => fold(n) === fold(text))), k = ANYWHERE.find(x => fold(x.text) === fold(text)), e = EXTRA.find(x => fold(x.name) === fold(text));
    return { text, em: k ? k.em : e ? e.em : a ? '🐾' : '🔎', aid: a && a.id, about: a && a.id, detail: k && k.detail };
  }) };
  if (old) { P.stamps[c.id] = (P.stamps[c.id] || []).filter(i => c.squares[i].text === old.squares[i].text); P.customCards[P.customCards.indexOf(old)] = c; } else P.customCards.unshift(c);
  if (!write()) return;
  bcard = c.id; draft = null; refresh(); toast('Card saved'); X.go('#/games/bingo');
}

/* ---------- Family Bioblitz ---------- */
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
function weekend(fri) { // Friday to Sunday, with Monday too on the two big count weekends
  const m = fri.getMonth() + 1, d = fri.getDate(), special = m === 2 && d >= 12 && d <= 18 ? 'gbbc' : m === 4 && d >= 24 ? 'cnc' : null;
  return { start: fri, end: addDays(fri, special ? 4 : 3), special };
}
const blitzAt = d => { const day = addDays(d, 0), w = weekend(addDays(day, -((day.getDay() - 5 + 7) % 7))); return d >= w.start && d < w.end ? w : null; };
const blitzNext = d => { const w = blitzAt(d); if (w) return w; const day = addDays(d, 0); return weekend(addDays(day, (5 - day.getDay() + 7) % 7)); };
const kinds = l => new Set(l.filter(s => s.aid || s.name !== 'Unknown animal').map(s => s.aid || (EXTRA.find(e => fold(e.name) === fold(s.name)) || {}).id || fold(s.name))).size;
function bioblitz() {
  nb('Family Bioblitz', back('#/tracks', 'Games'));
  const now = new Date(), w = blitzNext(now), live = now >= w.start && now < w.end, found = store.get().filter(s => s.t >= w.start && s.t < w.end), n = kinds(found), last = new Date(w.end - 1);
  const md = d => d.toLocaleDateString([], { month: 'short', day: 'numeric' }), wd = d => d.toLocaleDateString([], { weekday: 'long' }), soc = w.special && X.S()[w.special];
  return page(`<div class="taleh green"><small>${live ? 'ON NOW' : 'NEXT EVENT'}</small>${h2(`${md(w.start)} to ${md(last)}`, 1)}<span>${live ? `Ends ${wd(last)} at midnight.` : `Starts ${wd(w.start)}. Pick your spot and pack a snack.`}</span></div>
    ${soc ? `<p><b>${esc(soc.name)}</b><br>${esc(soc.what)}<br>${ext(soc.url, "Check this year's dates and join in")}</p>` : ''}
    ${live ? `<div class="big">${n}</div><p><b>${n === 1 ? 'kind' : 'kinds'} of ${'animal' + (n === 1 ? '' : 's')} so far</b></p>${meter(n, 10)}<p>${n >= 10 ? 'Ten or more. The neighbors are impressed!' : n >= 5 ? 'Five done. Can you reach ten?' : 'Reach 5 for a badge, then 10.'}</p><a class="bt w" href="#/sightings/new">Log a sighting</a>` : ''}
    ${P.blitzBest ? `<p><b>Family best: ${plural(P.blitzBest, 'kind', 'kinds')} in one weekend</b></p>` : ''}`)
    + (live && found.length ? card("This weekend's finds", found.map(s => `<p><a class="lnk" href="#/sightings/${s.id}">${esc(s.name)}</a> <span class="mut">${esc(X.fmtDate(s.t))}</span></p>`).join(''), { f: 1 }) : '')
    + card('How it works', '<p>From Friday to Sunday, log every kind of animal your family sees. Each kind counts once, however many you see. Not sure what it is? Describe it, and that counts too.</p><p>Only log what you really saw. Bioblitz earns badges, and it is not a contest.</p>', { f: live })
    + card('Send your finds', `<p>Your counts help most when scientists can see them. Open a sighting to share its photo and record, or go straight to:</p><p>${ext(submit.inat, 'iNaturalist, for any animal')}</p><p>${ext(submit.ebird, 'eBird, for birds')}</p>`, { f: 1 })
    + card('The big count weekends', '<p><b>Great Backyard Bird Count:</b> four days in the middle of February.</p><p><b>City Nature Challenge:</b> four days, usually at the end of April.</p><p class="mut">BackyardLore marks both and runs through Monday on those weekends.</p>', { f: 1 });
}
/* Sightings earn badges. Called after every change to the log. */
function refresh() {
  const log = store.get(), won = [], all = allCards().filter(c => c.sets.length), have = new Set(all.filter(c => log.some(s => cardHas(c, s))).map(c => c.id));
  for (const [k] of SETS) if (all.filter(c => c.sets.includes(k)).every(c => have.has(c.id))) won.push('cards_' + k);
  if (have.size === all.length) won.push('cards_all');
  for (const c of [seasonCard(), ...P.customCards]) { const s = stampsOf(c, log); if (rows(s)) won.push('bingo_line'); if (s.size === 9) won.push('bingo_full'); }
  const by = {}; log.forEach(s => { const w = blitzAt(new Date(s.t)); if (w) (by[+w.start] ||= []).push(s); });
  const top = Math.max(0, ...Object.values(by).map(kinds)); if (top > P.blitzBest) { P.blitzBest = top; write(); }
  if (top >= 5) won.push('bioblitz_5'); if (top >= 10) won.push('bioblitz_10');
  award(...won);
}

/* ---------- the Games page ---------- */
const TILES = [['tracks', '🐾', 'Whose track?', 'Eight tracks in the sand'], ['lookalike', '👀', 'Look-alike Showdown', 'Sixty seconds, sharp eyes'], ['native', '↔️', 'Native or Invader?', 'Swipe left or right'], ['lore', '📖', 'Lore Match', 'Tales, places and people'], ['fable', '🎲', 'Fact or fable?', 'True, or made up?'], ['cards', '🃏', 'Animal Cards', 'Log an animal, win its card'], ['bingo', '🎯', 'Backyard Bingo', 'Three in a row, outdoors'], ['bioblitz', '🌿', 'Family Bioblitz', 'A weekend of counting']];
function hub() {
  const day = dayOf(new Date()), done = dailyDone(day), streak = streakNow(day), log = store.get(), best = X.best();
  const got = allCards().filter(c => log.some(s => cardHas(c, s))).length, stamped = stampsOf(seasonCard(), log).size;
  const say = { tracks: best && `Your best: ${best} of 8`, lookalike: P.lookalikeBest && `Your best: ${P.lookalikeBest}`, native: P.nativeBest && `Best streak: ${P.nativeBest}`, lore: (P.tales.length || P.people.length) && `${P.tales.length} of 14 tales unlocked`, fable: P.fableBest && `Your best: ${P.fableBest} of 8`, cards: got && `${got} collected`, bingo: stamped && `${stamped} of 9 stamped`, bioblitz: blitzAt(new Date()) && 'On now!' };
  return `<a class="tl g-daily wide" href="#/games/daily"${gpic('daily')}><i aria-hidden="true">${done ? '✅' : '🐾'}</i><span><b>Daily Track</b><br><span>${done ? 'Done for today. A new track comes at midnight.' : 'One track, four guesses. Whose is it?'}${streak ? ` Streak: ${streak}.` : ''}</span></span></a>
    <div class="tiles line" data-l="Games">${TILES.map(([k, em, t, l]) => `<a class="tl g-${k}" href="${k === 'fable' ? '#/lore/game' : '#/games/' + k}"${gpic(k)}><i aria-hidden="true">${em}</i><b>${t}</b><span>${esc(say[k] || l)}</span></a>`).join('')}</div>
    <a class="bt s w" href="#/trackid">Identify a track from a photo</a>`;
}
const GPIC = { lookalike: 'green-anole', native: 'cuban-treefrog', lore: 'osprey', fable: 'american-alligator', cards: 'painted-bunting', bingo: 'monarch', bioblitz: 'white-ibis' };
const gpic = k => !document.body.classList.contains('one') ? '' : ` style="--p:url('${GPIC[k] ? thumb(GPIC[k]) : trackImg(k === 'daily' ? 'black-bear' : 'raccoon')}')"`; // Compact shows a real photo in place of the emoji
const GAMES = { daily, lookalike, native, lore, cards, bingo, bioblitz };

/* ---------- Ask: a question answered from the guide's own notes ---------- */
const SMALL = new Set('a about after come came often today all also am an and any are as at be because been before best but by can could did do doe does each for from get give go goe had ha have he her here him hi how i if in into is it its just know let like look made make many may me mean more most much my need of on or our out please say she should so some tell than that the their them then there these they thi those to up us use wa want was we were what when where which who why will with would you your explain happen thing kind'.split(' '));
function root(w) {
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 4 && w.endsWith('ves')) return w.slice(0, -3) + 'f';
  if (w.length > 4 && /(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
  if (w.length > 2 && /[^s]s$/.test(w)) w = w.slice(0, -1);
  const full = w.length;
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3); else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  if (w.length === 3 && full > 3 && /^[^aeiou][aeiou][^aeiouwxy]$/.test(w)) return w + 'e';
  return w.length > 4 && w.endsWith('e') ? w.slice(0, -1) : w;
}
const words = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]s?\b/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(root).filter(w => !SMALL.has(w) && (w.length > 1 || /\d/.test(w)));
let finder = null;
function notes() {
  const out = [], L = X.L();
  const add = (title, text, src, link) => { let part = ''; const push = () => { if (part.trim()) out.push({ title, text: part.trim(), src: src || '', link }); part = ''; };
    for (const s of text.replace(/(?<!\.)\.\.(?!\.)/g, '.').match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?]+(?=\S)[^.!?]*)*\s*/g) || [text]) { if (part && part.length + s.length > 650) push(); part += s; } push(); };
  const dot = x => /[.!?]$/.test(x) ? x : x + '.';
  for (const a of X.A()) {
    const { idr: i, spot: s, learn: l } = a.sections, from = (l.sources || [])[0], put = (part, text) => add(`${a.common}: ${part}`, text, from ? `${from.title}, ${from.publisher || ''}`.replace(/, $/, '') : 'BackyardLore field guide', from && from.url);
    put('what it is and what it eats', `A ${a.category}, also called ${[a.scientific, ...(a.aliases || [])].join(', ')}. Family: ${i.family}. Range: ${dot(i.traits.nativeRange)} Size: ${dot(i.traits.size)} Life span: ${dot(i.traits.lifespan)} Food (diet, what it eats): ${dot(i.traits.diet)} Status: ${dot(i.traits.status)}`);
    put('how to spot it', `Looks: ${s.fieldMarks.map(dot).join(' ')} Voice: ${dot(s.voice)} Signs: ${s.signs.map(dot).join(' ')}`);
    put('where it lives and what it does', [s.habitat, s.when, s.behavior, s.etiquette].filter(Boolean).map(dot).join(' '));
    if (s.similar.length) put('look-alikes', s.similar.map(x => `${x.name}: ${dot(x.how)}`).join(' '));
    put('adaptations and life cycle', [...l.adaptations.map(x => `${x.title}: ${dot(x.text)}`), ...(l.lifeCycle || []).map(x => `${x.stage}: ${dot(x.text)}`)].join(' '));
    put('its place in nature', `${l.ecology || ''} ${l.people || ''}`); put('history', l.history.overview || ''); put('reporting a sighting', `${a.report.tips.map(dot).join(' ')} ${a.report.rules}`);
  }
  L.naturalists.forEach(n => add(`${n.name}, ${n.years}`, `${dot(n.headline)} ${n.story} ${n.legacy || ''}`, n.source));
  L.skills.forEach(s => add(s.title, s.paragraphs.join(' '), 'BackyardLore field skills'));
  L.origins.forEach(o => add(`${o.name}, ${o.when}`, o.story, o.source));
  L.why.forEach(w => add(w.title, `${w.body} ${(w.examples || []).map(dot).join(' ')}`, 'BackyardLore field guide'));
  L.tales.forEach(t => add(`${t.title}, ${t.teller}`, `${t.story} The real animal: ${t.real}`, 'The story', t.link));
  L.humans.forEach(h => add(h.title, `${h.lead} ${h.body.join(' ')}`, 'BackyardLore field guide'));
  return out;
}
function makeFinder() {
  const list = notes().map((note, at) => { const t = words(note.title), all = t.concat(words(note.text)), counts = new Map(); all.forEach(w => counts.set(w, (counts.get(w) || 0) + 1)); return { note, at, title: new Set(t), counts, len: all.length }; });
  const usual = Math.max(1, list.reduce((n, e) => n + e.len, 0) / list.length), seen = new Map(); list.forEach(e => e.counts.forEach((_, w) => seen.set(w, (seen.get(w) || 0) + 1)));
  const rare = w => Math.log(1 + list.length / (seen.get(w) || 1)), unknown = Math.log(1 + list.length);
  return (q, most = 4, share = .4, floor = .45) => {
    const asked = [...new Set(words(q))]; if (!asked.length) return [];
    const whole = asked.reduce((n, w) => n + (seen.has(w) ? rare(w) : unknown), 0);
    const hits = list.map(e => { let score = 0, got = 0; for (const w of asked) { const n = e.counts.get(w); if (!n) continue; const r = rare(w); got += r; score += r * n * 2.2 / (n + .3 + .9 * e.len / usual); if (e.title.has(w)) score += r * 1.5; } return got && got >= whole * share ? { e, score } : null; }).filter(Boolean).sort((a, b) => b.score - a.score);
    const top = hits.slice(0, most).filter(h => h.score >= hits[0].score * floor).map(h => h.e), order = [...new Set(top.map(e => e.note.title))];
    return order.flatMap(t => top.filter(e => e.note.title === t).sort((a, b) => a.at - b.at).map(e => e.note));
  };
}
const TRY = ['What does a gopher tortoise eat?', 'Small green lizard on a wall', 'How do I keep a field journal?'];
let ask = { q: '' };
function doAsk(q) {
  q = q.trim(); if (!q) return toast('Type or say a question first');
  ask = { q, done: true, found: [] };
  if (/kill myself|suicid|hurt myself|want to die|end my life/i.test(q)) { ask.urgent = true; return render(true); }
  finder ||= makeFinder();
  ask.found = finder(q); ask.unsure = ask.found.length && !finder(q, 4, .6).length;
  const health = new Set(words('poison poisonous toxic venom venomous bite bitten sting stung medicine medicinal medical dose pregnant allergy allergic rash edible symptom cure swallow'));
  ask.health = words(q).some(w => health.has(w));
  render(true);
}
const noteCard = n => `<div class="card note"><b>${esc(n.title)}</b><p>${esc(n.text)}</p><p class="mut">${n.link || /^https:/.test(n.src) ? ext(n.link || n.src, /^https:/.test(n.src) ? 'Source' : n.src || 'Read more') : n.src ? 'Source: ' + esc(n.src) : ''}</p></div>`;
function askView() {
  nb('Ask BackyardLore', back('#/', 'Home'));
  const box = page(`<form data-ask onsubmit="return false"><label for="aq"><b>Ask about an animal, its signs, or its story.</b> Describe one you saw and see who fits.</label><textarea id="aq" rows="2" maxlength="400" enterkeyhint="search" placeholder="Type or say a question">${esc(ask.q)}</textarea><button class="bt w" data-g="ask">Ask</button></form>`);
  const tip = ask.urgent ? 'You matter, and you do not have to handle this alone. In the United States, call or text 988 any time. In danger right now, call 911. Tell a person you trust today.' : ask.health ? 'These notes are for learning, not medical advice. In the United States, Poison Control is free at 1-800-222-1222. In an emergency, call 911.' : '';
  if (!ask.done) return box + page(`${h2('Try one')}<div class="opts">${TRY.map(t => `<button data-g="try">${esc(t)}</button>`).join('')}</div><p class="mut">Answers come straight from BackyardLore's own notes, with where each fact comes from. Your question stays in this browser.</p>`) + foot();
  return box + page(result(`${tip ? `<p><b>${esc(tip)}</b></p>` : ''}${ask.urgent ? '' : `<b>${ask.found.length ? (ask.unsure ? "That may not be in BackyardLore's notes. These are the closest ones:" : "From BackyardLore's notes") : "Sorry, that is not in BackyardLore's notes yet."}</b>${ask.found.length ? '' : '<p>Try other words, or one main word.</p>'}`}`) + ask.found.map(noteCard).join('')
    + (ask.urgent ? '' : ask.sorry ? `<p data-focus tabindex="-1"><b>${ask.more.length ? 'Sorry about that. Was it one of these?' : 'Sorry about that. There is not a closer note, but other words may find one.'}</b></p>${ask.more.map(noteCard).join('')}` : '<button class="lnk" data-g="sorry">Not what you meant?</button>'));
}

/* ---------- About: privacy, safety, how it was made, photo credits and sources ---------- */
function about() {
  nb('About', back('#/', 'Home'));
  const row = (n, t, l, c) => `<p>${l ? ext(l, n) : `<b>${esc(n)}</b>`}<br>${esc(t)}${c ? `<br><span class="mut">${esc(c)}</span>` : ''}</p>`;
  return card('Privacy', `<p>You do not need an account, and there are not any ads or trackers. Your sightings, photos, notes, weather log and game progress are saved only in this browser. A sighting leaves this device only when you share it or open a society's website yourself.</p><p>Weather comes from Open-Meteo.com, and only after you set a place. Your browser sends the town you pick, or a position rounded to about a kilometer.</p><p><a href="privacy/">Read the privacy policy</a></p>`, { f: 1 })
    + card('Watch safely', "<p>Watch wildlife from a safe distance. Never feed, touch or move wild animals, and follow your state wildlife agency's rules. Some animals in this guide are venomous, protected or invasive.</p>", { f: 1, w: 1 })
    + card('How this was made', `<p>Each lesson lines up with an NGSS* code. Activities are written in our own words. BackyardLore is part of the BrunchLore family of Lore apps. Made by our family with help from Claude (Anthropic AI).</p>${X.NGSS}`, { f: 1 })
    + card('Photo credits', '<p>Animal photos are free-licensed images from Wikimedia Commons, resized for BackyardLore.</p>' + X.CR().slice().sort((a, b) => (a.animal || a.id).localeCompare(b.animal || b.id)).map(c => `<p><b>${esc(c.animal || (animal(c.id) || {}).common || c.id)}</b><br>${ext(c.url, `${c.artist} · ${c.license}`)}</p>`).join(''), { f: 1 })
    + card('Sources', '<p>Each animal page lists its sources under Sources and further reading, and Lore stories name theirs.</p>' + row('iNaturalist', "Opens an animal's photos and map.", 'https://www.inaturalist.org/') + row('GBIF', 'Opens world records for an animal.', 'https://www.gbif.org/') + row('Next Generation Science Standards', 'Science codes the lessons line up with.', 'https://www.nextgenscience.org/') + row('Open-Meteo', 'The weather forecast, and finding a town by name.', 'https://open-meteo.com/', 'Weather data CC BY 4.0'), { f: 1 }) + foot();
}

/* ---------- presses ---------- */
function click(b) {
  const d = b.dataset, v = d.v;
  if (d.la !== undefined) { la.pick = d.la; if (d.la === la.q.right) la.score++; else { la.misses++; if (!la.free) la.left = Math.max(0, la.left - 5); } render(true); return true; }
  if (d.lm1 !== undefined) { lm.a1 = d.lm1; render(true); return true; }
  if (d.lm2 !== undefined) { lm.a2 = d.lm2; lmDone(); render(true); return true; }
  if (d.ac) { openAnimalCard(d.ac); return true; }
  const act = {
    guess: () => guess(v), share: shareDaily,
    lastart: () => { la = { deck: [], score: 0, misses: 0, left: 60, n: 0, free: P.noClock }; laDeal(); render(); if (!la.free) laClock(); }, laquit: () => { la = null; render(); },
    lanext: () => { if (la.free ? la.n < ROUNDS : la.left > 0) { laDeal(); render(); } else { laEnd(); render(true); } },
    nistart: () => { niStart(); render(); }, ni: () => niPick(v === '1'), ninext: () => { ni.i++; ni.ans = null; render(); },
    deck: () => { lm = { deck: v, q: null }; render(true); }, lmdeal: () => { lmDeal(); render(); }, lmhome: () => { lm.q = null; render(); },
    bcard: () => { bcard = v; render(true); }, square: () => square(+v),
    found: () => { const c = theCard(), q = c.squares[+v]; $('#dlg').close(); X.pending({ card: c.id, i: +v, note: q.aid ? '' : 'Bingo square: ' + q.text }); location.hash = '#/sightings/new' + (q.aid ? '/' + q.aid : ''); },
    unstamp: () => { const c = theCard(); P.stamps[c.id] = (P.stamps[c.id] || []).filter(i => i !== +v); write(); $('#dlg').close(); render(true); },
    bdel: () => X.sure(b, 'Delete', () => { P.customCards = P.customCards.filter(c => c.id !== bcard); delete P.stamps[bcard]; bcard = ''; write(); toast('Card deleted'); render(); }),
    bfill: () => { readDraft(); const pool = shuffle([...X.A().map(a => a.common), ...ANYWHERE.map(x => x.text)]).filter(t => !draft.t.some(x => fold(x) === fold(t))); draft.t = draft.t.map(t => t.trim() ? t : pool.pop()); render(true); },
    bsave: saveCard, ask: () => doAsk($('#aq').value), try: () => doAsk(b.textContent),
    sorry: () => { const shown = new Set(ask.found); ask.sorry = true; ask.more = finder(ask.q, 8, .15, .1).filter(n => !shown.has(n)).slice(0, 3); render(true); },
  }[d.g];
  if (act) act(); return !!act;
}
document.addEventListener('change', e => { if (e.target.matches('[data-gc=noclock]')) { P.noClock = e.target.checked; write(); render(true); } });
document.addEventListener('keydown', e => { if (e.target.id === 'aq' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doAsk(e.target.value); } });
return {
  hub, badgeCard, badgeLine: () => `Badges: ${P.badges.length} of ${BADGES.length}. They are listed under Games.`, award, refresh, askView, about, missing, submit, click,
  game: k => (GAMES[k] || daily)(), isGame: k => k in GAMES,
  stamp(p) { const s = P.stamps[p.card] ||= []; if (!s.includes(p.i)) s.push(p.i); write(); },
  fable(score) { if (score > P.fableBest) { P.fableBest = score; write(); } if (score === 8) award('fable_perfect'); }, fableBest: () => P.fableBest,
  test: { dailyIndex, seasonCard, blitzAt, blitzNext, words, ask: q => (finder ||= makeFinder())(q) },
};
};
