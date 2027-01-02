/* ButterLore web kitchen: the holiday specials, chef, showdown, Dine, Learn and Me pages. Uses the pieces in app.js. */
(function () {
  'use strict';
  const K = window.BLKitchen, { $, esc, load, save, norm, enc, plural, apple, C, RAINBOW, D, S, setting, setSetting, look, pic, photo, pill, out, credit, sources, card, fold, recipeCard, tile, guideTile, grid, slide, shelf, banner, bar_, back, page, bloom, foot, mic, toast, share, sheet, closeSheet, addTimer, clock, ring, routes, after, acts, forms, changes, draw, keepFolds, byId, dateKey, foodEmoji, matches, addShop, shopRecipe, dateNight, mins } = K;
  const pages = (list) => list.map(byId).filter(Boolean);
  const link = (href, emoji, title, note, color) => `<a class="rowcard" href="${esc(href)}"${/^(https?|mailto):/.test(href) ? ' target="_blank" rel="noopener"' : ''} style="--c:${color}"><span class="fi" aria-hidden="true">${emoji}</span><span class="mid"><b>${esc(title)}</b>${note ? `<small>${esc(note)}</small>` : ''}</span><span class="go" aria-hidden="true">›</span></a>`;
  const rows = (list) => `<div class="rows two">${list.join('')}</div>`;
  const pairs = (list) => list.map((v) => `<p><b>${esc(v[0])}</b><br>${esc(v[1])}</p>`).join('');

  /* ---------- holidays and the festive look, Dec 1 to Jan 1 ---------- */
  const HOL = {
    christmas: {
      emoji: '🎄', title: 'Christmas dinner', label: 'until Christmas dinner', arrived: "🎄 Merry Christmas! Dinner's on.", blurb: 'The whole meal with a day-by-day game plan, so everything lands hot at once.', colors: ['#1f7a4d', '#4fa3d9', '#c2185b'], accent: '#c2185b',
      menu: [['The main event', '🦃', ['herb-turkey-breast', 'glazed-ham', 'steak-frites', 'coq-au-vin-blanc']], ['On the side', '🥔', ['crispy-roast-potatoes', 'herb-stuffing', 'cranberry-sauce', 'pan-gravy', 'gratin-dauphinois', 'haricots-verts', 'mac-and-cheese', 'collard-greens', 'cornbread', 'roast-veg']], ['Sweets and sips', '🍪', ['gingerbread-cookies', 'cooked-eggnog', 'hot-chocolate', 'apple-crumble', 'tres-leches', 'flan', 'panna-cotta']]],
      core: ['herb-turkey-breast', 'crispy-roast-potatoes', 'herb-stuffing', 'cranberry-sauce', 'pan-gravy', 'gingerbread-cookies', 'cooked-eggnog'],
      plan: [['menu', 168, 'Pick the menu and shop the whole thing'], ['turkey', 96, "Buy the turkey. If it's frozen, move it to the fridge to thaw", 'herb-turkey-breast'], ['bread', 72, 'Cube the bread for stuffing and leave it out to dry', 'herb-stuffing'], ['cranberry', 48, 'Make the cranberry sauce. It keeps all week', 'cranberry-sauce'], ['ginger', 48, 'Bake and decorate the gingerbread', 'gingerbread-cookies'], ['nog', 24, 'Make the eggnog and chill it overnight', 'cooked-eggnog'], ['butter', 24, 'Mix the herb butter and set the table'], ['roast', 3, 'Herb butter on, turkey in the oven', 'herb-turkey-breast'], ['stuffing', 1.5, 'Stuffing in, potatoes on to parboil', 'herb-stuffing'], ['potatoes', 1, 'Potatoes into the hot oil to roast', 'crispy-roast-potatoes'], ['gravy', 0.5, 'Turkey out to rest. Make the gravy', 'pan-gravy'], ['serve', 0, 'Carve, pour the eggnog and sit down']]
    },
    newYear: {
      emoji: '🎆', pic: 'recipe:choc-strawberries', dish: 'Chocolate-Dipped Strawberries', title: "New Year's Eve", label: 'until midnight', arrived: '🎉 Happy New Year!', blurb: 'Party bites, bubbly with or without the booze, and a plan that ends at midnight.', colors: ['#2c2a6b', '#8a6a1c', '#7b4bc4'], accent: '#7b4bc4',
      menu: [['Party bites', '🥂', ['blini-smoked-salmon', 'gougeres', 'shrimp-cocktail', 'bruschetta', 'choc-strawberries']], ['Midnight toast', '🍾', ['sparkling-cranberry-punch', 'hot-chocolate']], ["New Year's Day luck", '🍀', ['lucky-lentils', 'hoppin-john', 'collard-greens', 'cornbread']]],
      core: ['blini-smoked-salmon', 'gougeres', 'shrimp-cocktail', 'sparkling-cranberry-punch', 'lucky-lentils'],
      plan: [['menu', 48, 'Pick the party menu and shop the whole thing'], ['gougeres', 24, 'Make the gougères and freeze them unbaked', 'gougeres'], ['chill', 8, 'Chill the drinks and make lots of ice'], ['shrimp', 5, 'Cook the shrimp, make the sauce, and chill both', 'shrimp-cocktail'], ['blini', 3, 'Cook the blini', 'blini-smoked-salmon'], ['bake', 1, 'Bake the gougères straight from the freezer', 'gougeres'], ['top', 0.5, 'Top the blini and mix the punch', 'sparkling-cranberry-punch'], ['grapes', 0.2, 'Count out 12 grapes each: in Spain, you eat one on each chime of midnight'], ['toast', 0, 'Count down, toast, kiss!'], ['luck', -12, "New Year's Day: lentils or Hoppin' John for luck", 'lucky-lentils']]
    }
  };
  const md = () => { const d = new Date(); return (d.getMonth() + 1) * 100 + d.getDate(); };
  const now = () => { const m = md(); return m >= 1201 && m <= 1225 ? 'christmas' : m >= 1226 || m === 101 ? 'newYear' : null; };
  const target = (h) => {
    const d = new Date();
    if (h === 'christmas') { const t = setting('dinner', '16:00').split(':'); return new Date(d.getFullYear(), 11, 25, +t[0], +t[1]); }
    return new Date(d.getMonth() === 0 ? d.getFullYear() : d.getFullYear() + 1, 0, 1);
  };
  K.countHTML = (h) => {
    const s = Math.floor((target(h) - Date.now()) / 1000); if (s <= 0) return `<b>${HOL[h].arrived}</b>`;
    const p = [[Math.floor(s / 86400), 'd'], [Math.floor(s % 86400 / 3600), 'h'], [Math.floor(s % 3600 / 60), 'm'], [s % 60, 's']];
    while (p.length > 1 && !p[0][0]) p.shift();
    return p.map((x) => `<span>${('0' + x[0]).slice(-2)}<i>${x[1]}</i></span>`).join('');
  };
  K.holidayNow = () => { const h = now(); return h ? [h, HOL[h].emoji, HOL[h].title] : null; };
  // Classic shows the countdowns on Home, like the app: New Year's Eve joins Christmas from December 15.
  K.holidays = () => { const h = now(); return !h ? [] : (h === 'christmas' && md() >= 1215 ? ['christmas', 'newYear'] : [h]).map((id) => ({ id, emoji: HOL[id].emoji, title: HOL[id].title, label: HOL[id].label, colors: HOL[id].colors, pic: HOL[id].pic, dish: HOL[id].dish })); };
  const when = (h) => (h < 0 ? 'The day after' : !h ? 'Go time' : h >= 24 ? (h === 168 ? '1 week before' : plural(Math.round(h / 24), 'day') + ' before') : h >= 1 ? plural(h, 'hour') + ' before' : Math.round(h * 60) + ' min before');
  routes.holiday = (h) => {
    const H = HOL[h]; if (!H) return page('Holidays', '<p><a href="#home">Back to Home</a></p>');
    const y = target(h).getFullYear(), left = (target(h) - Date.now()) / 36e5, key = (s) => h + '-' + y + '-' + s[0], due = H.plan.find((s) => s[1] >= left && !S.plan.includes(key(s)));
    return `<div class="stack tight">${md() >= 1215 && md() <= 1225 ? `<nav class="modes two">${Object.keys(HOL).map((k) => `<a class="course" style="--c:${HOL[k].accent}" href="#holiday/${k}"${k === h ? ' aria-current="page"' : ''}>${HOL[k].emoji} ${HOL[k].title}</a>`).join('')}</nav>` : ''}<section class="hello gloss live" style="--a:${H.colors[0]};--b:${H.colors[1]};--d:${H.colors[2]};--e:${H.colors[0]}"><h1 style="font:900 2rem/1.15 var(--round);margin:0;color:#fff">${H.emoji} ${H.title}</h1><div class="count big" data-count="${h}">${K.countHTML(h)}</div><b style="font-size:.9375rem;margin:0">${H.label}</b>${h === 'christmas' ? `<label class="ask" style="position:relative;z-index:1">Dinner's at <input type="time" data-change="dinner" value="${setting('dinner', '16:00')}" style="border:0;background:rgba(255,255,255,.92);color:var(--ink);border-radius:10px;padding:6px 8px;font-weight:800"></label>` : ''}</section>
      ${H.menu.map((g, i) => fold(g[1] + ' ' + g[0], g[2].length, 'holiday:' + h + i, slide(pages(g[2]).map(recipeCard)), false, H.accent)).join('')}
      <button class="banner gloss live" data-act="shopmenu" data-v="${h}" style="--a:${C.herb};--b:${C.teal};--d:#2f8a3d;--e:${C.herb};--s:${C.herb}"><span class="em" aria-hidden="true">🛒</span><span><b>Shop the whole menu</b><small>Every ingredient for the main dishes, in one tap.</small></span></button>
      ${card('Game plan', '🗓️', H.accent, `<div class="rows">${H.plan.map((s) => { const d = S.plan.includes(key(s)), n = due === s, r = s[3] && byId(s[3]); return `<div class="rowcard${d ? ' done' : ''}" style="--c:${H.accent};align-items:flex-start;${n ? 'box-shadow:inset 0 0 0 2px ' + H.accent : ''}"><button class="tick${d ? ' on' : ''}" data-act="plan" data-v="${key(s)}" aria-label="${d ? 'Done' : 'Mark done'}: ${esc(s[2])}">${d ? '✓' : ''}</button><span class="mid"><i style="font-style:normal">${when(s[1])} ${n ? pill('NOW', 's', H.accent) : ''}</i><b style="font-size:1rem">${esc(s[2])}</b>${r ? `<a href="#recipe/${r.id}">${r.emoji || '🍽️'} ${esc(r.title)} ›</a>` : ''}</span></div>`; }).join('')}</div>`, false, 'holiday:plan')}
      ${festiveToggle()}</div>`;
  };
  const festiveToggle = () => `<label class="toggle plainbox">❄️ Festive look in the kitchen<input type="checkbox" data-change="festive"${setting('festive', true) ? ' checked' : ''}></label>`;
  acts.plan = (el) => { const i = S.plan.indexOf(el.dataset.v); if (i < 0) S.plan.push(el.dataset.v); else S.plan.splice(i, 1); save('holidayDone', S.plan); draw(true); };
  acts.shopmenu = (el) => { let n = 0; pages(HOL[el.dataset.v].core).forEach((r) => { n += shopRecipe(r, r.servings); }); toast('Added ' + plural(n, 'item') + ' to your shopping list'); el.disabled = true; $('b', el).textContent = 'Added to your shopping list'; };
  changes.dinner = (v) => { if (v) { setSetting('dinner', v); draw(true); } };
  changes.festive = (v) => { setSetting('festive', v); K.dress(); };
  // Four-corner tabs: the ButterLore title is the way Home.
  document.addEventListener('click', (e) => { if (document.documentElement.classList.contains('nav-corners') && e.target.closest('h1.title')) location.hash = '#home'; });
  changes.corners = (v) => { setSetting('corners', v); document.documentElement.classList.toggle('nav-corners', !!v); };

  /* The doodle wallpaper and, in season, light snow. Both are drawn here so they do not cost a download. */
  const SHAPES = {
    pan: 'M8.5 5.5a7 7 0 1 0 5.8 10.900l6.2 4.100a1.5 1.5 0 0 0 1.7-2.500l-6.8-4.400A7 7 0 0 0 8.5 5.500z', fork: 'M5 2h1.500v6H8V2h1.500v6H11V2h1.500v7.500a3.7 3.7 0 0 1-2.5 3.500v8a1.3 1.3 0 0 1-2.6 0v-8A3.7 3.7 0 0 1 5 9.500zM18.5 2v19a1.3 1.3 0 0 1-2.6 0V14h-1.400V7.500C14.5 4 16.3 2 18.5 2z',
    cup: 'M3 7h14v2h2.500a3 3 0 0 1 0 6.500H17A5.5 5.5 0 0 1 12 19H8a5 5 0 0 1-5-5zm14 4v2.500h2.500a1.2 1.2 0 0 0 0-2.500zM3 20.500h15V22H3z', leaf: 'M20 3C10 3 4 8 4 14c0 1.5.3 2.8 1 4l-2 3 1.5 1 2-2.800C14 21 21 15 20 3z', carrot: 'M14 7c-3-1-5 0-6 2L2.5 21.5 15 16c2-1 3-3 2-6zM15 6l1-4 2 3 3-1-1 3 3 2-4 1z', flame: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.5-7C11 8 12 5 12 2z', fish: 'M2 12c4-6 11-6 15-1l5-4v10l-5-4c-4 5-11 5-15-1z',
    snow: 'M11 1h2v5l3-2 1 1.5-4 2.800v2l1.8-1 .4-5 1.8.2-.2 3.500L21 5.500l1 1.7-4.3 2.5 3.3 1.6-.8 1.6-4.4-2.200L14 12l1.8 1.3 4.4-2.2.8 1.6-3.3 1.6 4.3 2.5-1 1.7-4.2-2.5.2 3.5-1.8.2-.4-5-1.8-1v2l4 2.8-1 1.5-3-2v5h-2v-5l-3 2-1-1.5 4-2.800v-2l-1.8 1-.4 5L7 19.5 7.2 16 3 18.500l-1-1.7 4.3-2.500L3 12.700l.8-1.6 4.4 2.200L10 12l-1.8-1.3-4.4 2.200L3 11.300l3.3-1.600L2 7.200l1-1.700L7.2 8 7 4.500l1.8-.2.4 5 1.8 1v-2L7 5.5 8 4l3 2z', gift: 'M3 8h8v4H3zm10 0h8v4h-8zM4 13.500h7V22H4zm9 0h7V22h-7zM12 7C8 7 6 5 7 3s4-1 5 2c1-3 4-4 5-2s-1 4-5 4z', star: 'M12 1.500l3.2 6.7 7.3 1-5.3 5.1 1.3 7.300L12 18l-6.5 3.6 1.3-7.300L1.5 9.200l7.3-1z', tree: 'M12 1l6 8h-3l5 6h-3.500l4.5 5h-7.500v3h-3v-3H3l4.5-5H4l5-6H6z', bell: 'M12 2a6.5 6.5 0 0 1 6.5 6.500V14l2 3v1.500h-17V17l2-3V8.500A6.5 6.5 0 0 1 12 2zM9.5 20h5a2.5 2.5 0 0 1-5 0z', glass: 'M6 2h12c.5 6-1 9-5 10v7h4v2.500H7V19h4v-7C7 11 5.5 8 6 2z', moon: 'M14 2a10 10 0 1 0 8 14A9 9 0 0 1 14 2z'
  };
  K.dress = () => {
    const on = !!now() && setting('festive', true), names = on ? ['snow', 'gift', 'star', 'tree', 'bell', 'glass', 'cup', 'fork', 'moon', 'pan'] : ['pan', 'carrot', 'cup', 'leaf', 'fork', 'flame', 'fish', 'glass', 'star'];
    const colors = on ? ['#1f7a4d', '#c2185b', '#4fa3d9', '#e8b53a', C.plum, C.berry, C.herb, C.sky] : RAINBOW;
    let g = '';
    for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) { const x = c * 70 + (r % 2 ? 35 : 0) + 10, y = r * 70 + 20; g += `<path transform="translate(${x} ${y}) rotate(${((r + c) % 5) * 10 - 20} 11 11) scale(.92)" fill="${colors[(r * 3 + c) % colors.length]}" d="${SHAPES[names[(r * 7 + c * 3) % names.length]]}"/>`; }
    const root = document.documentElement; root.classList.toggle('festive', on);
    root.style.setProperty('--doodles', `url("data:image/svg+xml,${enc(`<svg xmlns="http://www.w3.org/2000/svg" width="700" height="700" opacity=".16">${g}</svg>`)}")`);
    snow(on && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  };
  let falling = 0;
  function snow(on) {
    // Plain CSS dots moved by the browser's compositor, so snow never slows a scroll or a tap.
    const box = $('#snow'); box.hidden = !on; if (!on || falling) return; falling = 1;
    box.innerHTML = Array.from({ length: 24 }, (_, i) => { const r = i * 7919 % 1000 / 1000, s = i * 104729 % 1000 / 1000; return `<i style="left:${(i / 24 * 100 + r * 3).toFixed(1)}%;width:${(2.5 + r * 4).toFixed(1)}px;height:${(2.5 + r * 4).toFixed(1)}px;animation-duration:${(16 + s * 20).toFixed(1)}s;animation-delay:-${(s * 36).toFixed(1)}s"></i>`; }).join('');
  }

  /* ---------- date night ---------- */
  routes.date = () => {
    const l = dateNight(), c = (list) => l.filter((r) => list.includes(r.course)), bed = pages(['french-toast', 'pancakes', 'eggs-benedict', 'avocado-toast', 'greek-yogurt-bowl', 'hot-chocolate']);
    const moods = [['🕯️', 'Low light', 'Turn off the big lights. Candles or one warm lamp does it.'], ['🎶', 'A playlist', "Pick it before you start cooking so you're not scrolling mid-sauce."], ['🍽️', 'Set the table', 'Cloth napkins, real glasses, a little vase. Even on the couch.'], ['📵', 'Phones away', 'Face down in another room until dessert.'], ['👩‍🍳', 'Cook together', 'One preps, one stirs. Trade jobs for dessert.'], ['💌', 'A tiny surprise', 'A note under the plate or their favorite dessert, made from scratch.']];
    return page('💕 Date night in', `<p class="muted">A starter, a main, something sweet to share, and the mood to go with it.</p>${[['🥂 To start', c(['Side', 'Snack', 'Soup'])], ['🍝 The main event', c(['Main'])], ['🍓 Something sweet to share', c(['Dessert'])], ['🛏️ Breakfast in bed', bed]].map((x, i) => fold(x[0], x[1].length, 'date:' + i, slide(x[1].map(recipeCard)), false, C.berry)).join('')}
      ${card('Set the mood', '🕯️', C.berry, moods.map((m) => `<p><b>${m[0]} ${m[1]}</b><br>${m[2]}</p>`).join(''))}${banner('#showdown/bae', '💞', 'Bae showdown', 'Cook for each other with a mystery basket, then score with love.', [C.tomato, C.tangerine, C.berry])}${banner('#dine', '🌹', 'Going out instead?', 'Find a spot nearby and see what to wear.', [C.plum, C.sky, C.berry])}`);
  };

  /* ---------- the chef ----------
     fly.js owns the chef: everything inside #v-fly is drawn by BLFly.mount. */
  routes.chef = routes.fly = () => '<section id="v-fly" class="view"></section>';
  after.chef = after.fly = (starter) => window.BLFly.mount($('#v-fly'), { starter, pantry: S.pantry, recipes: D.recipes });

  /* ---------- chef showdown ---------- */
  const MODES = {
    cook: { chip: '🍳 Cook-off', title: '🏆 Chef showdown', sub: "Same mystery basket, same clock. Cook, then score each other's plates.", times: [10, 20, 30, 45], d: 20, c: C.tomato, go: 'Start cooking!', third: '💡 Creativity', hint: 'Use all three. Anything else in the kitchen is fair game.', wins: 'wins the showdown!', tie: 'share the crown', badge: '🏆' },
    bake: { chip: '🧁 Bake', title: '🧁 Bake Showdown', sub: "Same mystery basket, same oven clock. Bake, then score each other's treats.", times: [30, 45, 60, 90], d: 45, c: C.plum, go: 'Start baking!', third: '🍰 Bake (rise, crumb, texture)', hint: 'Work all three into your bake. Flour, sugar, butter and eggs are always free.', wins: 'wins the Bake Showdown!', tie: 'share the crown', badge: '🧁' },
    bae: { chip: '💞 Bae', title: '💞 Bae showdown', sub: 'Cook for each other with the same mystery basket, then score each plate with love.', times: [20, 30, 45, 60], d: 30, c: C.berry, go: 'Start cooking for bae!', third: '💘 Romance (the little touches)', hint: 'Use all three, and cook it the way they like it. Plating counts.', wins: 'wins your heart tonight!', tie: 'both win. Obviously. 💕', badge: '💞' }
  };
  let game = null, gameClock = null;
  const newGame = (mode) => ({ mode, stage: 'setup', chefs: (mode === 'bae' ? ['You', 'Bae'] : ['Chef 1', 'Chef 2']).map((n) => ({ n, s: [0, 0, 0] })), min: MODES[mode].d, basket: [], rerolls: 1, pantry: false, plate: 0 });
  const total = (c) => c.s[0] + c.s[1] + c.s[2];
  const basket = () => `<div class="basket">${game.basket.map((b) => `<div><span aria-hidden="true">${b[0]}</span>${esc(b[1])}</div>`).join('')}</div>`;
  const tint = (title, color, body) => `<section class="tint" style="--c:${color}"><h3 aria-level="2">${title}</h3>${body}</section>`;
  routes.showdown = (m) => {
    if (!game || (m && MODES[m] && game.stage === 'setup' && game.mode !== m && !game.opened)) game = newGame(MODES[m] ? m : 'cook');
    game.opened = true; const M = MODES[game.mode], G = game;
    if (G.stage === 'cooking') return `<div class="stack tight"><p class="clock" id="gclock">${clock(G.end - Date.now())}</p>${basket()}<p class="muted" style="text-align:center">${M.hint}</p><button class="btn wide big" style="--c:${C.berry}" data-act="gjudge">Time to taste</button><button class="btn wide soft" data-act="greset">Start over</button></div>`;
    if (G.stage === 'judging') {
      const c = G.chefs[G.plate], row = (t, i, col) => `<section class="tint" style="--c:${col}"><h3 aria-level="2">${t}</h3><div class="stars" role="group" aria-label="${t}">${[1, 2, 3, 4, 5].map((n) => `<button data-act="gstar" data-i="${i}" data-v="${n}" aria-label="${plural(n, 'star')}" aria-pressed="${c.s[i] === n}">${n <= c.s[i] ? '★' : '☆'}</button>`).join('')}</div></section>`;
      return `<div class="stack tight"><p class="muted">Plate ${G.plate + 1} of ${G.chefs.length}</p><h1 class="title">🍽️ ${esc(c.n)}'s dish</h1><p class="muted">Everyone tastes, then agree on the stars together.</p>${row('😋 Taste', 0, C.tomato)}${row('📸 Looks', 1, C.sky)}${row(M.third, 2, C.plum)}<button class="btn wide big" style="--c:${C.berry}" data-act="gnext"${c.s.every(Boolean) ? '' : ' disabled'}>${G.plate + 1 < G.chefs.length ? 'Next plate' : 'Reveal the winner!'}</button></div>`;
    }
    if (G.stage === 'results') {
      const rank = G.chefs.slice().sort((a, b) => total(b) - total(a)), top = rank.filter((c) => total(c) === total(rank[0]));
      return `<div class="stack tight" style="text-align:center"><div><div style="font-size:5.25rem;line-height:1.1" aria-hidden="true">👑</div><h1 class="title" style="margin:0">${top.length > 1 ? "It's a tie!" : esc(top[0].n)}</h1><p style="font-weight:900;color:var(--rim);font-size:1.1875rem">${top.length > 1 ? esc(top.map((c) => c.n).join(' & ')) + ' ' + M.tie : M.wins}</p></div><div class="rows">${rank.map((c) => `<div class="rowcard"><span style="font-size:1.625rem" aria-hidden="true">${['🥇', '🥈', '🥉', '🍴'][rank.filter((x) => total(x) > total(c)).length]}</span><span class="mid" style="text-align:left"><b>${esc(c.n)}</b></span><b>${total(c)} / 15</b></div>`).join('')}</div>${basket()}<button class="btn wide big" style="--c:${C.herb}" data-act="greset">↻ Rematch</button></div>`;
    }
    return `<p class="muted">${M.sub}</p><div class="stack tight">
      <div class="modes" role="group" aria-label="Kind of showdown">${Object.keys(MODES).map((k) => `<button class="course" style="--c:${MODES[k].c}" data-act="gmode" data-v="${k}" aria-pressed="${k === G.mode}">${MODES[k].chip}</button>`).join('')}</div>
      ${tint(G.mode === 'bae' ? "💞 Who's cooking?" : "👩‍🍳 Who's cooking?", C.berry, `<div class="rows">${G.chefs.map((c, i) => `<div class="line"><input data-chef="${i}" value="${esc(c.n)}" maxlength="24" autocomplete="off" aria-label="Chef ${i + 1} name">${mic()}${G.chefs.length > 2 ? `<button class="ib" data-act="gremove" data-v="${i}" aria-label="Remove ${esc(c.n)}">−</button>` : ''}</div>`).join('')}</div>${G.chefs.length < (G.mode === 'bae' ? 2 : 4) ? `<p style="margin-top:10px"><button class="chip" style="--c:${C.berry}" data-act="gadd">+ Add a chef</button></p>` : ''}`)}
      ${tint('⏱️ How long?', C.tangerine, `<div class="chips">${M.times.map((t) => `<button class="chip" style="--c:${C.tangerine}" data-act="gtime" data-v="${t}" aria-pressed="${t === G.min}">${t} min</button>`).join('')}</div>`)}
      ${tint('🧺 Mystery basket', C.herb, `${S.pantry.length ? `<label class="toggle">Use something from my pantry<input type="checkbox" data-change="gpantry"${G.pantry ? ' checked' : ''}></label>` : ''}${G.basket.length ? basket() + (G.rerolls ? `<p><button class="chip" style="--c:${C.herb}" data-act="gdraw" data-re="1">🔄 Swap the basket (once)</button></p>` : '') + `<p class="small">${M.hint}</p>` : `<button class="btn wide" style="--c:${C.herb}" data-act="gdraw">🎁 Open the basket</button>`}`)}
      <button class="btn wide big" style="--c:${C.tomato}" data-act="gstart"${G.basket.length ? '' : ' disabled'}>${M.go}</button>
      ${S.battles.length ? fold('📜 Past showdowns', S.battles.length, 'showdown:past', `<div class="rows">${S.battles.slice(0, 10).map((b) => `<div class="rowcard"><span class="mid"><b>${b.badge} ${esc(b.winner)}</b><small>${esc(b.basket)}</small><small>${new Date(b.at).toLocaleDateString()} · ${b.min} min</small></span></div>`).join('')}</div>`, false, C.plum) : ''}</div>`;
  };
  after.showdown = () => {
    document.querySelectorAll('[data-chef]').forEach((i) => i.addEventListener('input', () => { game.chefs[i.dataset.chef].n = i.value.trim() || 'Chef ' + (+i.dataset.chef + 1); }));
    clearInterval(gameClock);
    if (game.stage === 'cooking') gameClock = setInterval(() => { const el = $('#gclock'), left = game.end - Date.now(); if (left <= 0 && !game.rang) { game.rang = 1; ring(); } if (el) { el.textContent = left > 0 ? clock(left) : 'Hands up!'; el.classList.toggle('due', left <= 6e4); } if (left <= 0 && !el) clearInterval(gameClock); }, 500);
  };
  acts.gmode = (el) => { game = Object.assign(newGame(el.dataset.v), { opened: true }); draw(true); };
  acts.gadd = () => { game.chefs.push({ n: 'Chef ' + (game.chefs.length + 1), s: [0, 0, 0] }); draw(true); };
  acts.gremove = (el) => { game.chefs.splice(+el.dataset.v, 1); draw(true); };
  acts.gtime = (el) => { game.min = +el.dataset.v; draw(true); };
  changes.gpantry = (v) => { game.pantry = v; };
  acts.gdraw = (el) => {
    if (el.dataset.re) game.rerolls = 0; const mix = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const got = game.pantry && S.pantry.length ? [mix(S.pantry)[0]].map((p) => [foodEmoji(p), K.foodTitle(p)]) : [];
    mix(D.tables.pools[game.mode]).forEach((b) => { if (got.length < 3 && !got.some((g) => norm(g[1]) === norm(b[1]))) got.push(b); }); game.basket = got; draw(true);
  };
  acts.gstart = () => { if (!K.plus.use('showdown', K.FREE.showdowns, `That was your ${K.FREE.showdowns} free showdowns for today. More tomorrow, or as many as you like with Plus.`)) return; game.chefs.forEach((c) => { c.s = [0, 0, 0]; }); game.stage = 'cooking'; game.rang = 0; game.end = Date.now() + game.min * 6e4; draw(); window.scrollTo(0, 0); };
  acts.gjudge = () => { game.stage = 'judging'; game.plate = 0; draw(); window.scrollTo(0, 0); };
  acts.gstar = (el) => { game.chefs[game.plate].s[+el.dataset.i] = +el.dataset.v; draw(true); };
  acts.gnext = () => {
    if (++game.plate < game.chefs.length) { draw(); window.scrollTo(0, 0); return; }
    const best = Math.max(...game.chefs.map(total)), w = game.chefs.filter((c) => total(c) === best).map((c) => c.n);
    S.battles.unshift({ winner: w.join(' & ') + (w.length > 1 ? ' (tie!)' : ''), basket: game.basket.map((b) => b[0] + ' ' + b[1]).join(' · '), min: game.min, at: Date.now(), badge: MODES[game.mode].badge }); S.battles.length = Math.min(30, S.battles.length); save('battles', S.battles);
    game.stage = 'results'; draw(); window.scrollTo(0, 0);
  };
  acts.greset = () => { const old = game; game = Object.assign(newGame(old.mode), { opened: true, min: old.min }); game.chefs = old.chefs.map((c) => ({ n: c.n, s: [0, 0, 0] })); draw(); window.scrollTo(0, 0); };

  /* ---------- stores ---------- */
  const mapLink = (q) => (apple ? 'https://maps.apple.com/?q=' : 'https://www.google.com/maps/search/') + enc(q);
  let need = '';
  function storeBody() {
    const T = D.tables, n = norm(need), hits = n ? Array.from(new Set([].concat(...T.marketWords.filter((m) => m[0].some((w) => n.includes(w))).map((m) => m[1])))) : [];
    const list = hits.length ? hits : T.markets.map((_, i) => i), chip = (i) => { const m = T.markets[i]; return `<a class="chip" style="--c:${C.sky}" target="_blank" rel="noopener" href="${esc(mapLink(m[2] + ' near me'))}">${m[1]} ${esc(m[0])}</a>`; };
    return (hits.length ? `<h2>Best places for ${esc(need)}</h2>` : '<h2>Near you</h2>') + `<p class="small">These open a map search on your device. ButterLore does not see your location.</p><div class="chips swipe">${list.map(chip).join('')}</div>` +
      (n ? `<h2>Order "${esc(need)}" online</h2>${rows(T.stores.map((s) => link(s[3].replace('{q}', enc(need.trim())), s[1], s[0], s[2], C.sky)))}` : '');
  }
  routes.stores = () => K.pantryBar('') + `<div class="stack tight"><label class="find"><span aria-hidden="true">🔍</span><span class="sr">What do you need?</span><input id="needq" value="${esc(need)}" placeholder="I need… rice noodles, masa, paneer" autocomplete="off" list="foods">${mic()}</label><div id="stores" class="stack tight">${storeBody()}</div>
    ${card('Warehouse and restaurant supply', '🏭', C.teal, `<p><b>Warehouse clubs</b><br>Costco, Sam's Club and BJ's sell in bulk with a paid membership. Good for staples, meat for the freezer and big parties.</p><p><b>CHEF'STORE</b><br>A restaurant-supply warehouse from ${out('https://www.usfoods.com/why-us-foods/chef-store', 'US Foods')} that welcomes the public and does not require a membership.</p><p><b>Restaurant Depot</b><br>A wholesale club built for food businesses. ${out('https://www.restaurantdepot.com/membership', 'Check what you need to join')}.</p><p><b>Restaurant-supply shops</b><br>The best place for sheet pans, hotel pans, squeeze bottles and sharp knives at fair prices.</p>`)}
    ${card('High-end appliances worth knowing', '🔌', C.plum, window.BL_GEAR.map((v) => `<p><b>${esc(v[0])}</b><br>${esc(v[1])} <span class="muted">Great for: ${esc(v[2])}.</span></p>`).join(''))}
    <p><a href="mailto:hello@brunchlore.com?subject=Add%20my%20store%20to%20ButterLore">Own a market? Suggest your store</a></p></div>`;
  after.stores = () => { let t; $('#needq').addEventListener('input', (e) => { need = e.target.value; clearTimeout(t); t = setTimeout(() => { const b = $('#stores'); if (b) b.innerHTML = storeBody(); }, 150); }); };

  /* ---------- Dine ---------- */
  const DM = [['dine', '📍', 'Find', C.tomato], ['ratings', '⭐️', 'My ratings', C.butterDeep], ['dineguides', '🎩', 'Guides', C.berry]];
  const dinePage = (cur, body, right) => `<div class="stack tight"><nav class="modes" aria-label="Dine">${DM.map((m) => `<a class="course" href="#${m[0]}" style="--c:${m[3]}"${m[0] === cur ? ' aria-current="page"' : ''}><span class="em" aria-hidden="true">${m[1]}</span>${m[2]}</a>`).join('')}</nav>${body}${right || ''}</div>`;
  const CRAVE = [['🌮', 'Tacos'], ['🍜', 'Ramen'], ['🥞', 'Brunch'], ['🍣', 'Sushi'], ['🍕', 'Pizza'], ['🍔', 'Burgers'], ['🥗', 'Vegan'], ['🥖', 'Bakery'], ['☕️', 'Coffee'], ['🍷', 'Wine bar'], ['🕯️', 'Fine dining'], ['🍦', 'Ice cream']];
  let place = '';
  const reviews = () => { const q = enc(place.trim()); return [['Google reviews', 'https://www.google.com/maps/search/?api=1&query=', '⭐️'], ['Yelp', 'https://www.yelp.com/search?find_desc=', '💬'], ['Tripadvisor', 'https://www.tripadvisor.com/Search?q=', '✈️'], ['OpenTable', 'https://www.opentable.com/s?term=', '📅'], ['Resy', 'https://resy.com/?query=', '🗓️'], ['Michelin Guide', 'https://guide.michelin.com/us/en/search?q=', '🌟'], ['Better Business Bureau', 'https://www.bbb.org/search?find_text=', '🏛️']].map((r) => link(r[1] + q, r[2], r[0], r[0] === 'OpenTable' ? 'Book and review' : r[0] === 'Better Business Bureau' ? 'Billing or service complaints' : '', C.plum)); };
  const INSP = [
    { id: 'nyc', area: 'New York City', agency: 'NYC Department of Health and Mental Hygiene', agencyURL: 'https://www.nyc.gov/site/doh/business/food-operators/letter-grading-for-restaurants.page', datasetURL: 'https://data.cityofnewyork.us/Health/DOHMH-New-York-City-Restaurant-Inspection-Results/43nn-pn8j', endpoint: 'https://data.cityofnewyork.us/resource/43nn-pn8j.json', nameField: 'dba', zipField: 'zipcode', dateField: 'inspection_date', resultFields: ['grade', 'score'], violationField: 'violation_description' },
    { id: 'chi', area: 'Chicago', agency: 'Chicago Department of Public Health', agencyURL: 'https://www.chicago.gov/city/en/depts/cdph/provdrs/food_safety/svcs/restaurant_food_inspection.html', datasetURL: 'https://data.cityofchicago.org/Health-Human-Services/Food-Inspections/4ijn-s7e5', endpoint: 'https://data.cityofchicago.org/resource/4ijn-s7e5.json', nameField: 'dba_name', zipField: 'zip', dateField: 'inspection_date', resultFields: ['results'], violationField: 'violations' },
    { id: 'atx', area: 'Austin', agency: 'Austin Public Health', agencyURL: 'https://austintexas.gov/service/restaurant-inspection-scores', datasetURL: 'https://data.austintexas.gov/Health-and-Community-Services/Food-Establishment-Inspection-Scores/ecmv-9xxi', endpoint: 'https://data.austintexas.gov/resource/ecmv-9xxi.json', nameField: 'restaurant_name', zipField: 'zip_code', dateField: 'inspection_date', resultFields: ['score'], violationField: '' }
  ];
  const NACCHO = 'https://www.naccho.org/membership/lhd-directory';
  let inspCity = 'nyc', inspName = '', inspZip = '';
  const inspProvider = (id) => INSP.find((p) => p.id === id) || null;
  function inspDate(s) {
    if (!s || typeof s !== 'string') return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s.trim());
    if (!m) return null;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return isNaN(d.getTime()) ? null : d;
  }
  async function fetchInspections(p, name, zip) {
    const cleaned = String(name || '').trim().toUpperCase().replace(/'/g, "''").replace(/%/g, '');
    if (!cleaned) return [];
    let where = `upper(${p.nameField}) like '%${cleaned}%'`;
    const z = String(zip || '').replace(/\D/g, '').slice(0, 5);
    if (z) where += ` AND ${p.zipField} = '${z}'`;
    const u = new URL(p.endpoint);
    u.searchParams.set('$where', where);
    u.searchParams.set('$order', `${p.dateField} DESC`);
    u.searchParams.set('$limit', '300');
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 12000) : 0;
    try {
      const res = await fetch(u.toString(), ctrl ? { signal: ctrl.signal } : undefined);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const rows = await res.json();
      if (!Array.isArray(rows)) throw new Error('Bad data');
      const cutoff = new Date(); cutoff.setFullYear(cutoff.getFullYear() - 3);
      const byDate = new Map();
      for (const row of rows) {
        if (!row || typeof row !== 'object') continue;
        const d = inspDate(row[p.dateField]);
        if (!d || d < cutoff) continue;
        const k = d.toISOString().slice(0, 10);
        const result = p.resultFields.map((f) => {
          const v = row[f]; if (v == null) return '';
          const s = String(v).trim(); if (!s || s === 'N/A') return '';
          return f.includes('score') ? 'Score ' + s : s;
        }).filter(Boolean).join(' · ');
        const v = byDate.get(k) || { date: d, place: String(row[p.nameField] || '').trim(), result, violations: [] };
        if (!v.result && result) v.result = result;
        if (p.violationField && typeof row[p.violationField] === 'string' && row[p.violationField].trim()) {
          for (const piece of row[p.violationField].split(' | ')) {
            const clean = piece.trim();
            if (clean && !v.violations.includes(clean)) v.violations.push(clean);
          }
        }
        byDate.set(k, v);
      }
      return [...byDate.values()].sort((a, b) => b.date - a.date);
    } finally { if (t) clearTimeout(t); }
  }
  K.fetchInspections = fetchInspections;
  K.INSP = INSP;
  routes.dine = () => dinePage('dine', `<form class="line" data-form="dine"><input name="q" required aria-label="What are you hungry for?" placeholder="Tacos, ramen, brunch…" autocomplete="off" enterkeyhint="search">${mic()}<button class="btn" style="--c:${C.tomato}">Find</button></form>
    <div class="chips swipe">${CRAVE.map((c) => `<a class="chip" style="--c:${C.tomato}" target="_blank" rel="noopener" href="${esc(mapLink(c[1] + ' near me'))}">${c[0]} ${c[1]}</a>`).join('')}</div><p class="small">These open a map search on your device. ButterLore does not see your location.</p>
    ${card('Check a place before you go', '💬', C.plum, `<div class="line" style="margin-bottom:12px"><input id="placeq" value="${esc(place)}" aria-label="Restaurant and city" placeholder="Restaurant and city" autocomplete="off">${mic()}</div><div id="reviews" class="rows two">${reviews().join('')}</div>`)}
    ${card('Restaurant inspections', '🏛️', C.sky, `<form id="inspForm" class="stack tight"><div class="line" style="align-items:flex-end;flex-wrap:wrap"><label class="field" style="flex:1 1 150px">City<select id="inspCity" name="city">${INSP.map((p) => `<option value="${p.id}"${p.id === inspCity ? ' selected' : ''}>${esc(p.area)}</option>`).join('')}<option value="other"${inspCity === 'other' ? ' selected' : ''}>Other city</option></select></label><label class="field" style="flex:2 1 180px">Restaurant name<input id="inspName" name="name" value="${esc(inspName)}" placeholder="Restaurant name" autocomplete="off"></label><label class="field" style="flex:0 1 110px">ZIP (optional)<input id="inspZip" name="zip" value="${esc(inspZip)}" inputmode="numeric" maxlength="5" placeholder="10001" autocomplete="off"></label><button class="btn" id="inspGo" style="--c:${C.sky}">Check records</button></div><p class="small">Searches that city's official public inspection dataset straight from your browser. Only the restaurant name and optional ZIP code are sent to that city's open-data site.</p></form><div id="inspOut" aria-live="polite" style="margin-top:10px"></div>`)}
    ${card('Tip calculator', '💵', C.herb, `<div class="line" style="align-items:flex-end"><label class="field" style="flex:1">Bill before tax<input id="bill" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00"></label><label class="field" style="flex:1">Tip %<input id="pct" type="number" min="0" max="50" value="20" inputmode="numeric"></label><label class="field" style="flex:1">People<input id="people" type="number" min="1" value="1" inputmode="numeric"></label></div><p id="tipOut" style="font:900 1.25rem/1.4 var(--round)" role="status"></p><table>${window.BL_TIPS.map((t) => `<tr><td>${esc(t[0])}</td><td>${esc(t[1])}</td></tr>`).join('')}</table><p class="small">Source: ${out('https://emilypost.com/advice/general-tipping-guide', 'Emily Post Institute tipping guide')}. Check the bill first: some restaurants already add a service charge.</p>`)}
    ${link('#report', '📣', 'Something went wrong?', 'How to say it, and who to call about food safety', C.tomato)}`);
  forms.dine = (f) => { window.open(mapLink(f.elements.q.value.trim() + ' near me'), '_blank', 'noopener'); };
  after.dine = () => {
    $('#placeq').addEventListener('input', (e) => { place = e.target.value; $('#reviews').innerHTML = reviews().join(''); });
    const calc = () => { const b = +$('#bill').value, p = +$('#pct').value, n = Math.max(1, parseInt($('#people').value, 10) || 1), t = b * p / 100; $('#tipOut').textContent = b > 0 ? 'Tip $' + t.toFixed(2) + ' · Total $' + (b + t).toFixed(2) + (n > 1 ? ' · Each $' + ((b + t) / n).toFixed(2) : '') : ''; };
    ['#bill', '#pct', '#people'].forEach((s) => $(s).addEventListener('input', calc));
    const iCity = $('#inspCity'), iName = $('#inspName'), iZip = $('#inspZip'), iGo = $('#inspGo'), iOut = $('#inspOut'), iForm = $('#inspForm');
    const syncCity = () => {
      inspCity = iCity.value;
      const other = inspCity === 'other';
      iName.disabled = iZip.disabled = iGo.disabled = other;
      if (other) {
        iOut.innerHTML = `<p>For cities outside New York City, Chicago and Austin, look up your local health department in the official US directory.</p><div class="rows">${link(NACCHO, '🏥', 'Find your local health department', 'NACCHO directory', C.sky)}${link('https://www.foodsafety.gov/report/problem/', '📋', 'Food safety contacts', 'FoodSafety.gov', C.sky)}</div>`;
      } else {
        const p = inspProvider(inspCity);
        iOut.innerHTML = `<p class="small">Source: ${out(p.agencyURL, esc(p.agency))} · ${out(p.datasetURL, 'Public dataset')}</p>`;
      }
    };
    iCity.addEventListener('change', syncCity);
    syncCity();
    iForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const p = inspProvider(iCity.value);
      if (!p) { syncCity(); return; }
      inspName = iName.value.trim(); inspZip = iZip.value.replace(/\D/g, '').slice(0, 5);
      if (!inspName) { iOut.innerHTML = '<p class="small">Type a restaurant name to check its inspection records.</p>'; iName.focus(); return; }
      iOut.innerHTML = `<p class="small">Checking ${esc(p.area)} inspection records…</p>`;
      try {
        const visits = await fetchInspections(p, inspName, inspZip);
        const src = `<p class="small" style="margin-top:8px">Source: ${out(p.agencyURL, esc(p.agency))} · ${out(p.datasetURL, 'Public dataset')}</p>`;
        if (!visits.length) {
          iOut.innerHTML = `<p>Nothing matched "${esc(inspName)}" in ${esc(p.area)} records from the last three years. Try a shorter name, remove the ZIP code, or check the city's official page directly.</p>${src}`;
          return;
        }
        const fmt = (d) => d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
        iOut.innerHTML = visits.slice(0, 15).map((v) => `<div style="border-top:1px solid var(--line,rgba(0,0,0,.12));padding:8px 0"><p style="margin:0"><b>${esc(fmt(v.date))}</b>${v.place ? ' · ' + esc(v.place) : ''}${v.result ? ' · <span>' + esc(v.result) + '</span>' : ''}</p>${v.violations.length ? `<ul class="dots" style="margin:6px 0 0">${v.violations.slice(0, 8).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="small" style="margin:4px 0 0">Violation text was not listed on this record. Check the official dataset for full notes.</p>'}</div>`).join('') + src;
      } catch (err) {
        iOut.innerHTML = `<p>The city's inspection records could not be reached right now.</p><p class="small">You can check directly at ${out(p.agencyURL, esc(p.agency))}.</p>`;
      }
    });
  };
  const starText = (n) => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(n);
  routes.ratings = () => dinePage('ratings', S.ratings.length ? rows(S.ratings.map((r, i) => `<button class="rowcard squish" data-act="rate" data-i="${i}" style="--c:${C.butterDeep}"><span class="fi" aria-hidden="true">🍽️</span><span class="mid"><b>${esc(r.name)}</b><i style="font-style:normal" aria-label="${plural(r.stars, 'star')}">${starText(r.stars)}</i><small>${esc(r.note || new Date(r.at).toLocaleDateString())}</small></span><span class="go" aria-hidden="true">›</span></button>`)) : `<div class="empty"><span class="em" aria-hidden="true">⭐️</span><h2>Rate your first place</h2><p class="muted">Your ratings stay on this device.</p><button class="btn" data-act="rate">Add a rating</button></div>`, S.ratings.length ? '<button class="btn wide" data-act="rate">+ Add a rating</button>' : '');
  acts.rate = (el) => {
    const i = el.dataset.i === undefined ? -1 : +el.dataset.i, r = S.ratings[i] || { name: '', stars: 5, note: '' };
    sheet(i < 0 ? 'Rate a place' : 'Your rating', `<form data-form="rate" data-i="${i}"><label class="field" for="rname">Place</label><div class="line"><input id="rname" name="name" required maxlength="80" autocomplete="off" value="${esc(r.name)}">${mic()}</div><div class="stars" style="--c:${C.butterDeep};margin:14px 0" role="group" aria-label="Stars" data-stars="${r.stars}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-act="rstar" data-v="${n}" aria-label="${plural(n, 'star')}">${n <= r.stars ? '★' : '☆'}</button>`).join('')}</div><label class="field" for="rnote">What you ordered and how it was</label><div class="line"><input id="rnote" name="note" maxlength="300" autocomplete="off" value="${esc(r.note)}">${mic()}</div><p style="margin-top:18px"><button class="btn wide">Save</button></p>${i < 0 ? '' : `<button type="button" class="btn soft" style="--c:${C.tomato}" data-act="unrate" data-i="${i}">Delete</button>`}</form>`);
  };
  acts.rstar = (el) => { const b = el.parentNode; b.dataset.stars = el.dataset.v; Array.from(b.children).forEach((x, i) => { x.textContent = i < +el.dataset.v ? '★' : '☆'; }); };
  forms.rate = (f) => { const i = +f.dataset.i, r = { name: f.elements.name.value.trim(), note: f.elements.note.value.trim(), stars: +$('[data-stars]', f).dataset.stars, at: i < 0 ? Date.now() : S.ratings[i].at }; if (i < 0) S.ratings.unshift(r); else S.ratings[i] = r; save('ratings', S.ratings); closeSheet(); draw(true); };
  acts.unrate = (el) => { S.ratings.splice(+el.dataset.i, 1); save('ratings', S.ratings); closeSheet(); draw(true); };
  routes.dineguides = () => dinePage('dineguides', grid(D.guides.filter((g) => g.group === 'Dining out' || g.group === 'Food safety').map(guideTile)) +
    card('What to wear, by where you eat', '👗', C.berry, window.BL_VENUES.map((v) => `<p><b>${esc(v[0])}</b> · ${esc(v[1])}<br>${esc(v[2])}</p>`).join('')) + card('Dress codes, decoded', '🎩', C.plum, pairs(window.BL_CODES) + `<p class="small">Source: ${out('https://emilypost.com/advice/attire-guide-dress-codes-from-casual-to-white-tie', 'Emily Post Institute attire guide')}.</p>`));
  routes.report = () => page('📣 Speak up, the right way', `<p class="muted">Good restaurants want to know when something is off.</p><div class="stack tight">
    ${card('Is it a food safety problem?', '🚨', C.tomato, `<p><b>If someone is seriously ill, call 911.</b> If you think you have food poisoning, call your doctor first.</p><p>For illness after a meal, pests, or food held at unsafe temperatures, <b>call the health department in your city, county or state.</b></p>${rows([link('https://www.cdc.gov/public-health-gateway/php/communications-resources/health-department-directories.html', '🏥', 'Find your health department', 'CDC directory', C.tomato), link('https://www.foodsafety.gov/report/problem/', '📋', 'Who to contact', 'FoodSafety.gov', C.tomato)])}<p class="small">For a packaged product: meat, poultry and egg products go to the USDA Meat and Poultry Hotline, <a href="tel:18886746854">1-888-674-6854</a>. Other foods go to the FDA at <a href="tel:18887233366">1-888-723-3366</a>. Source: ${out('https://www.foodsafety.gov/report/problem/', 'FoodSafety.gov')}.</p>`)}
    ${card('At the table', '🗣️', C.tangerine, '<ol class="dots"><li><b>Speak early.</b> Mention it when the dish arrives, not when the check does.</li><li><b>Be specific and calm.</b> "The steak is well done and I ordered medium-rare" gets results.</li><li><b>Say what would make it right:</b> a remake, a swap, or taking it off the bill.</li><li><b>Still unhappy?</b> Ask for the manager, quietly, away from other diners if you can.</li><li><b>Follow up in writing</b> if it was not resolved, with the date, time and what happened.</li></ol>')}
    ${card('Leave a review that helps', '✍️', C.plum, `<ul class="dots"><li>Say when you went, what you ordered and what happened.</li><li>Name what was good too, and whether the staff fixed the problem.</li><li>Only review places you actually visited. The FTC's 2024 rule bans fake reviews. ${out('https://www.ftc.gov/news-events/news/press-releases/2024/08/federal-trade-commission-announces-final-rule-banning-fake-reviews-testimonials', 'Read the announcement')}.</li></ul><div class="chips">${window.BL_REVIEW_SITES.map((v) => out(v[1], esc(v[0]), 'chip')).join('')}</div><p class="small">ButterLore does not host or store reviews. These links open each site, where its own rules and privacy policy apply.</p>`)}</div>`);

  /* ---------- Learn ---------- */
  const LINKS = [['🧺', 'Ingredient guide', '#ingredients', C.tangerine], ['📺', 'Shows & chefs', 'Shows and chefs', C.berry], ['📝', 'Food blogs', 'Food blogs', C.sky], ['✅', 'Trusted recipes', 'Recipes', C.herb], ['🔪', 'Technique', 'Technique', C.tangerine], ['📰', 'Food news & reviews', 'Food news', C.plum]];
  const COLOR = { History: C.plum, Kitchen: C.tangerine, 'Food safety': C.tomato, 'Dining out': C.berry, Careers: C.sky, 'At home': C.teal, DIY: C.herb };
  routes.learn = () => {
    const h = D.history.find((e) => pic('history:' + e.title));
    return `<div class="stack tight">${tile('Food through time', '⏳', C.plum, '#history', { wide: 1, photo: h ? 'history:' + h.title : '' })}
      ${Object.keys(COLOR).map((g) => { const l = D.guides.filter((x) => x.group === g); return fold(g, l.length, 'learn:' + g, slide(l.map(guideTile)), false, COLOR[g]); }).join('')}
      ${fold('Watch and read', 6, 'learn:watch', slide(LINKS.map((l) => tile(l[1], l[0], l[3], l[2][0] === '#' ? l[2] : '#sites/' + l[2]))), false, C.butterDeep)}
      ${fold('Chef tips', window.BL_CHEF_TIPS.length, 'learn:tips', `<div class="plainbox">${pairs(window.BL_CHEF_TIPS)}</div>`, false, C.teal)}
      ${fold('Food stories on BrunchLore', window.BL_CARDS.length, 'learn:cards', rows(window.BL_CARDS.map((c) => link(c[1], '📜', c[0], '', C.plum))), false, C.berry)}</div>`;
  };
  routes.guide = (id) => {
    const g = D.guides.find((x) => x.id === id); if (!g) return page('Guides', '<p><a href="#learn">See every guide</a></p>');
    const col = COLOR[g.group] || C.butterDeep, key = 'guide:' + g.id;
    return `<header class="hero gloss${pic(key) ? ' shade' : ' solid'}" style="--c:${col}">${photo(key, true)}<div class="bar"><div>${back()}</div></div>${pic(key) ? '' : `<span class="em" aria-hidden="true">${g.emoji}</span>`}<h1>${esc(g.title)}</h1>${pill('📖 ' + plural(g.sections.length, 'chapter'))}</header>${credit(key)}<div class="stack tight recipe"><p>${esc(g.summary)}</p>${g.sections.map((s, i) => card(s.heading, s.emoji || i + 1, RAINBOW[(i + 2) % 8], `<p>${esc(s.body)}</p>${s.bullets ? `<ul class="dots">${s.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}${sources(s.sources)}`)).join('')}
      ${g.links && g.links.length ? card('Go deeper', '🔗', col, g.links.map((l) => `<p>${out(l.url, esc(l.title))}<br><span class="small">${esc(l.publisher)}</span></p>`).join('')) : ''}${g.sources && g.sources.length ? card('Sources', '🔎', C.berry, sources(g.sources)) : ''}</div>`;
  };
  const AGE = { 'Before farming': '🔥', 'Ancient world': '🏺', 'The 1600s': '🔭', 'The 1700s': '⛵', 'The 1800s': '🏭', 'The 1900s': '🧪', 'Modern times': '📱' };
  routes.history = () => {
    const ages = [], seen = setting('historySeen', ''), fresh = (e) => (e.date || '') > seen;
    D.history.forEach((e) => { const n = e.age || 'Through time'; let a = ages.find((x) => x[0] === n); if (!a) ages.push(a = [n, []]); a[1].push(e); });
    return `<header class="hero gloss solid" style="--c:${C.plum}"><div class="bar"><div>${back()}</div></div><span class="em" aria-hidden="true">⏳</span><h1>Food through time</h1><span class="pills">${pill('🕐 ' + D.history.length + ' moments')}${D.history.some(fresh) ? pill('✨ ' + D.history.filter(fresh).length + ' new') : ''}</span></header><div class="stack tight recipe">${ages.map((a, i) => { const c = RAINBOW[i * 3 % 8]; return card(a[0], AGE[a[0]] || '⏳', c, a[1].map((e) => `<div class="moment" style="--c:${c}"><div class="rail"></div><div>${pic('history:' + e.title) ? `<img src="img/${pic('history:' + e.title)}" alt="" loading="lazy">${credit('history:' + e.title)}` : ''}${pill(e.era, 's', c)}${fresh(e) ? ' <b style="color:var(--rim)">New</b>' : ''}<h3 style="margin-top:6px">${esc(e.title)}</h3><p>${esc(e.detail)}</p>${sources(e.sources)}</div></div>`).join('')); }).join('')}
      ${card('How we keep food from spoiling', '🫙', C.teal, window.BL_TIMELINE.map((t) => { const s = window.BL_SOURCES[t[2]]; return `<p><b>${esc(t[0])}</b><br>${esc(t[1])} ${out(s[1], 'Source')}</p>`; }).join(''))}<p>One new moment unlocks each day.</p></div>`;
  };
  after.history = () => { setTimeout(() => setSetting('historySeen', dateKey(new Date())), 0); };
  routes.sites = (cat) => {
    const l = LINKS.find((x) => x[2] === cat) || LINKS[3], list = D.sites.filter((s) => s.category === l[2]).map((s) => link(s.url, l[0], s.name, s.about, l[3]));
    if (l[2] === 'Shows and chefs' || l[2] === 'Food news') window.BL_WATCH.forEach((v) => { if (!D.sites.some((s) => s.name === v[0])) list.push(link(v[2], '🌍', v[0], v[1], l[3])); });
    return page(l[0] + ' ' + esc(l[1]), rows(list));
  };
  routes.ingredients = () => page('🧺 Ingredient guide', '<p class="muted">What it is, how to make it, and what to look for on the label.</p>' + [['A to C', 'a', 'd'], ['D to G', 'd', 'h'], ['H to O', 'h', 'p'], ['P to S', 'p', 't'], ['T to Z', 't', '~']].map((g, n) => {
    const l = D.ingredients.filter((i) => { const c = i.name.normalize('NFD').charAt(0).toLowerCase(); return c >= g[1] && c < g[2]; });
    return l.length ? fold(g[0], l.length, 'ing:' + g[0], rows(l.map((i) => link('#ingredient/' + i.id, i.emoji, i.name, i.what.split('. ')[0].replace(/\.$/, '') + '.', RAINBOW[n]))), false, RAINBOW[n]) : '';
  }).join(''));
  routes.ingredient = (id) => {
    const i = D.ingredients.find((x) => x.id === id); if (!i) return routes.ingredients();
    return `<header class="hero gloss solid" style="--c:${C.tangerine}"><div class="bar"><div>${back()}</div></div><span class="em" aria-hidden="true">${i.emoji}</span><h1>${esc(i.name)}</h1></header><div class="stack tight recipe"><p>${esc(i.what)}</p>
      ${i.scratch ? card('Make it from scratch', '🥣', C.herb, `<p class="muted">Makes ${esc(i.scratch.makes.charAt(0).toLowerCase() + i.scratch.makes.slice(1))}</p><ul class="dots">${i.scratch.ingredients.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><ol class="dots">${i.scratch.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`) : i.noScratch ? card('Make it from scratch?', '🥣', C.herb, `<p>${esc(i.noScratch)}</p>`) : ''}
      ${card('Where to buy it', '🛒', C.sky, `<p>${esc(i.whereToBuy)}</p><p class="muted">Look for: ${esc(i.buyNames.join(', '))}</p>`)}${card("What's on the label", '🏷️', C.plum, `<p>${esc(i.label)}</p>`)}${card('How long it keeps', '⏳', C.teal, `<p>${esc(i.keeps)}</p>`)}${card('Sources', '🔎', C.berry, `<p>${out(i.nutritionURL, 'Nutrition facts at USDA FoodData Central')}</p>` + sources(i.sources))}</div>`;
  };
  routes.credits = () => page('📷 Picture credits', [['recipe', 'Recipes', '🍝', C.tomato], ['guide', 'Guides', '📖', C.plum], ['history', 'Food history', '⏳', C.sky], ['flag', 'Flags', '🌎', C.herb]].map((g) => card(g[1], g[2], g[3], Object.keys(D.credits).filter((k) => k.indexOf(g[0] + ':') === 0).map((k) => { const p = D.credits[k]; return `<p class="small">${p.s ? out(p.s, esc(p.t)) : esc(p.t)}${p.a ? ', ' + esc(p.a) : ''}${p.l ? ' · ' + esc(p.l) : ''}</p>`; }).join(''))).join(''));

  /* ---------- Me: portfolio and settings ---------- */
  let clips = 0;
  routes.me = () => {
    const stat = (n, w, e, c, id) => `<div class="stat" style="--c:${c}"><span class="em" aria-hidden="true">${e}</span><b${id ? ` id="${id}"` : ''}>${n}</b><small>${w}</small></div>`;
    return `<div class="counts" style="grid-template-columns:repeat(3,1fr)">${stat(S.saved.length, 'saved', '💛', C.butterDeep)}${stat(clips, 'videos', '🎬', C.berry, 'clipCount')}${stat(S.ratings.length, 'ratings', '⭐️', C.sky)}</div><div class="stack tight">
      ${card('My chef portfolio', '👩‍🍳', C.tomato, `<p class="muted">Film yourself at the stove. The video is saved only on this device.</p><video id="cam" class="cam" playsinline muted hidden></video><p class="pills" style="margin-top:12px"><button class="btn" style="--c:${C.tomato}" id="camOn">Turn on camera</button><button class="btn" style="--c:${C.berry}" id="camRec" hidden>● Record</button><button class="btn soft" id="camFlip" hidden>Flip camera</button></p><p class="small" id="camNote" role="status"></p><div class="clips" id="clips"></div>`, false, 'me:cam')}
      ${card('My recipes', '✍️', C.berry, K.myRecipes(), false, 'me:recipes')}
      ${card('Settings', '⚙️', C.herb, `<label class="toggle">❄️ Festive look in season<input type="checkbox" data-change="festive"${setting('festive', true) ? ' checked' : ''}></label><label class="toggle">↖️ Tabs in the four corners (iPad and wide screens)<input type="checkbox" data-change="corners"${setting('corners', false) ? ' checked' : ''}></label><label class="toggle">🍸 Show Bar &amp; glazes (21+)<input type="checkbox" data-change="showbar"${setting('showBar', true) ? ' checked' : ''}></label><label class="toggle">🎙️ Voice typing<input type="checkbox" data-change="voice"${setting('voice', false) ? ' checked' : ''}></label><p class="small">With voice on, your browser turns speech into text. Some browsers send the sound to their own service to do that.</p>`, false, 'me:settings')}
      <button class="rowcard" data-act="install" style="--c:${C.sky}"><span class="fi" aria-hidden="true">📲</span><span class="mid"><b>Keep ButterLore on my Home Screen</b><small>Opens like an app and works offline</small></span></button>${link('#walkthrough', '👋', 'Take the Walkthrough', 'What is here, one step at a time', C.herb)}${link('/butterlore/support/', '🧈', 'Help with the ButterLore app', 'iPhone, iPad and Apple Watch', C.butterDeep)}</div>`;
  };
  changes.showbar = (v) => setSetting('showBar', v); changes.voice = (v) => setSetting('voice', v);
  let installer = null; window.addEventListener('beforeinstallprompt', (e) => { installer = e; });
  acts.install = () => { if (installer) { installer.prompt(); installer = null; } else toast(apple ? 'In Safari, tap the Share button, then "Add to Home Screen."' : 'In your browser menu, choose "Add to Home screen" or "Install."'); };

  function decodeEnt(s) {
    return String(s || '').replace(/&amp;/g, '&').replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
  }
  function isoMinutes(iso) {
    if (!iso || typeof iso !== 'string' || iso[0] !== 'P') return 0;
    let total = 0, num = '';
    for (const ch of iso) {
      if (ch >= '0' && ch <= '9') num += ch;
      else {
        const n = parseInt(num, 10) || 0;
        if (ch === 'H') total += n * 60; else if (ch === 'M') total += n; else if (ch === 'D') total += n * 1440;
        num = '';
      }
    }
    return total;
  }
  function findLDRecipe(node) {
    if (!node) return null;
    if (Array.isArray(node)) { for (const x of node) { const r = findLDRecipe(x); if (r) return r; } return null; }
    if (typeof node === 'object') {
      const t = node['@type'];
      if (t === 'Recipe' || (Array.isArray(t) && t.includes('Recipe'))) return node;
      if (node['@graph']) return findLDRecipe(node['@graph']);
    }
    return null;
  }
  function parsePastedRecipe(raw) {
    const text = String(raw || '').trim();
    if (!text) return null;
    const blocks = [];
    const re = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
    let m; while ((m = re.exec(text)) !== null) blocks.push(m[1]);
    if (!blocks.length && /^[\[{]/.test(text)) blocks.push(text);
    for (const b of blocks) {
      try {
        const json = JSON.parse(b.trim());
        const r = findLDRecipe(json);
        if (!r) continue;
        const steps = [];
        const collect = (any) => {
          if (typeof any === 'string') { const s = decodeEnt(any); if (s) steps.push(s); }
          else if (Array.isArray(any)) any.forEach(collect);
          else if (any && typeof any === 'object') {
            if (typeof any.text === 'string') { const s = decodeEnt(any.text); if (s) steps.push(s); }
            if (any.itemListElement) collect(any.itemListElement);
          }
        };
        collect(r.recipeInstructions);
        const ings = Array.isArray(r.recipeIngredient) ? r.recipeIngredient.map(decodeEnt).filter(Boolean) : [];
        const mins = isoMinutes(r.totalTime) || isoMinutes(r.cookTime) || 0;
        let serv = 0;
        const y = Array.isArray(r.recipeYield) ? r.recipeYield[0] : r.recipeYield;
        if (typeof y === 'number') serv = y;
        else if (typeof y === 'string') { const d = y.replace(/\D/g, '').slice(0, 2); if (d) serv = parseInt(d, 10) || 0; }
        const src = typeof r.url === 'string' && /^https?:\/\//i.test(r.url) ? r.url : '';
        return { name: decodeEnt(r.name || 'Imported recipe'), ings: ings.join('\n'), steps: steps.join('\n\n'), source: src, minutes: mins, servings: serv, kind: 'json-ld' };
      } catch (e) {}
    }
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return null;
    let source = '';
    const keep = [];
    for (const l of lines) {
      if (!source && /^https?:\/\/\S+$/i.test(l)) { source = l; continue; }
      keep.push(l);
    }
    if (!keep.length) return { name: '', ings: '', steps: '', source, minutes: 0, servings: 0, kind: 'url-only' };
    const name = keep.shift().replace(/^#+\s*/, '').slice(0, 80);
    let mode = 'auto';
    const ings = [], steps = [];
    for (const l of keep) {
      if (/^(ingredients|what you need)\s*:?$/i.test(l)) { mode = 'ings'; continue; }
      if (/^(directions|instructions|steps|method|preparation|how to make it)\s*:?$/i.test(l)) { mode = 'steps'; continue; }
      const clean = l.replace(/^[-*•]\s+/, '');
      if (mode === 'ings') ings.push(clean);
      else if (mode === 'steps') steps.push(clean.replace(/^\d+[.)]\s+/, ''));
      else if (/^(\d+[\s\/.-]|\u00BC|\u00BD|\u00BE|\d+\s*(cups?|tbsp|tsp|oz|lb|g|kg|ml|cloves?|pinch|slices?|cans?)\b|[-*•])/i.test(l) && l.length < 90) ings.push(clean);
      else steps.push(clean.replace(/^\d+[.)]\s+/, ''));
    }
    return { name, ings: ings.join('\n'), steps: steps.join('\n\n'), source, minutes: 0, servings: 0, kind: 'text' };
  }
  K.parsePastedRecipe = parsePastedRecipe;
  const mineForm = (d = {}) => `<form data-form="mine">${d.note ? `<p class="small">${esc(d.note)}</p>` : ''}<label class="field" for="mname">Dish name</label><div class="line"><input id="mname" name="name" required maxlength="80" autocomplete="off" value="${esc(d.name || '')}">${mic()}</div><label class="field" for="mings">Ingredients, one per line</label><div class="line field" style="margin:0"><textarea id="mings" name="ings" rows="4">${esc(d.ings || '')}</textarea>${mic()}</div><label class="field" for="msteps">Steps and notes</label><div class="line field" style="margin:0"><textarea id="msteps" name="steps" rows="5">${esc(d.steps || '')}</textarea>${mic()}</div><label class="field" for="msrc">Source link (optional)</label><div class="line"><input id="msrc" name="source" type="url" maxlength="300" placeholder="https://..." autocomplete="off" value="${esc(d.source || '')}"></div><p style="margin-top:18px"><button class="btn wide" style="--c:${C.berry}">Save recipe</button></p></form>`;
  K.myRecipes = () => `<p class="pills" style="margin-bottom:10px"><button class="btn" style="--c:${C.berry}" data-act="addrecipe">+ Write a recipe</button><button class="btn soft" style="--c:${C.berry}" data-act="pasterecipe">Paste a recipe</button>${S.mine.length ? `<button class="btn soft" style="--c:${C.berry}" data-act="exportmine">Export as text</button>` : ''}</p>` + S.mine.map((r, i) => card(r.name, '📝', C.berry, `${r.ings ? `<ul class="dots">${r.ings.split('\n').filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<p style="white-space:pre-line">${esc(r.steps)}</p>${r.source && /^https?:\/\//i.test(r.source) ? `<p class="small">Source: ${out(r.source, esc(r.source.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0]))}</p>` : ''}<button class="btn soft" style="--c:${C.tomato}" data-act="delmine" data-i="${i}">Delete</button>`)).join('<div style="height:10px"></div>');
  acts.addrecipe = () => sheet('Write a recipe', mineForm());
  acts.pasterecipe = () => sheet('Paste the recipe', `<form data-form="paste"><p class="small">Paste the words of a recipe, or a page's schema.org JSON-LD recipe block. Fetching a web link straight from another site needs a small server.</p><label class="field" for="mpaste">Recipe text</label><textarea id="mpaste" name="raw" rows="8" required placeholder="Dish name&#10;&#10;Ingredients&#10;2 cups flour&#10;1 cup milk&#10;&#10;Steps&#10;Mix and bake for 20 minutes."></textarea><p style="margin-top:14px"><button class="btn wide" style="--c:${C.berry}">Review before saving</button></p></form>`);
  forms.paste = (f) => {
    const parsed = parsePastedRecipe(f.elements.raw.value);
    if (!parsed || parsed.kind === 'url-only') {
      sheet('Review your recipe', mineForm({ source: parsed && parsed.source || '', note: 'Fetching a link straight from another site needs a small server. Copy the recipe words from the page and paste them, or type them below.' }));
      return;
    }
    const extra = [parsed.minutes ? parsed.minutes + ' min' : '', parsed.servings ? plural(parsed.servings, 'serving') : ''].filter(Boolean).join(' · ');
    const note = parsed.kind === 'json-ld' ? ('Read from recipe data' + (extra ? ' (' + extra + ')' : '') + '. Check it below and edit anything before saving.') : 'Check the dish name, ingredients and steps below before saving.';
    sheet('Review your recipe', mineForm({ ...parsed, note }));
  };
  forms.mine = (f) => { if (!K.plus.fits(S.mine.length, K.FREE.mine, `You can keep ${K.FREE.mine} recipes of your own free, and they all stay. Write as many as you like with Plus.`)) return; const src = (f.elements.source && f.elements.source.value || '').trim(); S.mine.unshift({ name: f.elements.name.value.trim(), ings: f.elements.ings.value.trim(), steps: f.elements.steps.value.trim(), source: /^https?:\/\//i.test(src) ? src : '', at: Date.now() }); save('mine', S.mine); closeSheet(); keepFolds(() => draw(true)); toast('Saved in My recipes'); };
  acts.delmine = (el) => { const r = S.mine[+el.dataset.i]; sheet('Delete this recipe?', `<p>${esc(r.name)} will be gone from this device.</p><p class="pills"><button class="btn" style="--c:${C.tomato}" data-act="delmine2" data-i="${el.dataset.i}">Delete</button><button class="btn soft" data-act="close">Keep it</button></p>`); };
  acts.delmine2 = (el) => { S.mine.splice(+el.dataset.i, 1); save('mine', S.mine); closeSheet(); keepFolds(() => draw(true)); };
  acts.exportmine = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([S.mine.map((r) => r.name.toUpperCase() + '\n\nIngredients:\n' + r.ings + '\n\nSteps:\n' + r.steps).join('\n\n----------\n\n')], { type: 'text/plain' })); a.download = 'my-butterlore-recipes.txt'; a.click(); };

  /* Kitchen camera. Clips live in this browser's IndexedDB. */
  let db = null, stream = null, rec = null, facing = 'user', urls = [];
  const open = () => new Promise((ok, no) => { if (db) { ok(db); return; } const r = indexedDB.open('butterlore', 1); r.onupgradeneeded = () => r.result.createObjectStore('clips', { keyPath: 'id' }); r.onsuccess = () => ok(db = r.result); r.onerror = () => no(r.error); });
  const store = (m) => db.transaction('clips', m).objectStore('clips');
  function showClips() {
    open().then(() => { store('readonly').getAll().onsuccess = (e) => {
      const all = e.target.result.sort((a, b) => b.id - a.id); clips = all.length; const box = $('#clips'); if (!box) return;
      $('#clipCount').textContent = clips; urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
      box.innerHTML = all.map((c) => { const u = URL.createObjectURL(c.blob); urls.push(u); return `<div><video src="${u}" controls playsinline preload="metadata"></video><p class="small">${esc(new Date(c.id).toLocaleString())}</p><p class="pills"><a class="chip" href="${u}" download="butterlore-${c.id}.${/mp4/.test(c.blob.type) ? 'mp4' : 'webm'}">Save to device</a><button class="chip" style="--c:${C.tomato}" data-act="delclip" data-i="${c.id}">Delete</button></p></div>`; }).join('');
    }; }).catch(() => { const n = $('#camNote'); if (n) n.textContent = 'Saved videos are not available in this browser mode.'; });
  }
  acts.delclip = (el) => { if (el.dataset.sure) store('readwrite').delete(+el.dataset.i).onsuccess = showClips; else { el.dataset.sure = 1; el.textContent = 'Tap again to delete'; } };
  function camOff() { if (rec && rec.state === 'recording') rec.stop(); if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } }
  function camOn() {
    const note = $('#camNote'); if (!navigator.mediaDevices || !window.MediaRecorder) { note.textContent = 'This browser cannot record video. Try Safari on iPhone or Chrome.'; return; }
    camOff(); navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: true }).then((s) => { stream = s; const v = $('#cam'); if (!v) { camOff(); return; } v.hidden = false; v.srcObject = s; v.play(); $('#camRec').hidden = $('#camFlip').hidden = false; $('#camOn').textContent = 'Turn off camera'; }).catch(() => { note.textContent = 'Camera permission was not given. You can allow it in your browser settings.'; });
  }
  after.me = () => {
    showClips(); K.leave = camOff;
    $('#camOn').onclick = () => { if (stream) { camOff(); $('#cam').hidden = $('#camRec').hidden = $('#camFlip').hidden = true; $('#camOn').textContent = 'Turn on camera'; } else camOn(); };
    $('#camFlip').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; camOn(); };
    $('#camRec').onclick = (e) => {
      if (rec && rec.state === 'recording') { rec.stop(); return; } if (!K.plus.fits(clips, K.FREE.clips, `Your free portfolio holds ${K.FREE.clips} videos, and they all stay. Film as many as you like with Plus.`)) return; const parts = [], b = e.currentTarget; rec = new MediaRecorder(stream);
      rec.ondataavailable = (x) => { if (x.data.size) parts.push(x.data); };
      rec.onstop = () => { b.textContent = '● Record'; const blob = new Blob(parts, { type: rec.mimeType || 'video/mp4' }); open().then(() => { store('readwrite').put({ id: Date.now(), blob }).onsuccess = showClips; }); };
      rec.start(1000); b.textContent = '■ Stop';
    };
  };
})();
