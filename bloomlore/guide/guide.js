// BloomLore web plant guide. Uses the same guide.json as the iPhone and iPad app. It does not track you or set cookies;
// the only thing stored is the state you pick for buyer leads (in your own browser).
(function () {
  const app = document.getElementById('app');
  // Data and photos live next to this script (bloomlore/guide/), wherever the page itself is served.
  const BASE = new URL('.', document.currentScript.src).href;
  // thumbs/ holds 320 px copies of photos/ for the plant list. A new plant without one yet shows its full photo.
  document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && /\/thumbs\/[^/]+\.webp$/.test(i.src)) i.src = i.src.replace('/thumbs/', '/photos/').replace('.webp', '.jpg'); }, true);
  const APP_URL = 'https://apps.apple.com/app/id6848423836';
  let G = null, CRED = {}, L = null;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  const CATS = { herb: 'Herbs', medicinal: 'Medicinal', vegetable: 'Vegetables', fruit: 'Fruits', flower: 'Flowers', houseplant: 'Houseplants', succulent: 'Succulents' };
  const list = a => (a && a.length) ? '<ul>' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '';
  const fact = (k, v) => v ? `<div class="fact"><small>${esc(k)}</small>${esc(v)}</div>` : '';
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };

  // ---------- How-to links (same keyword map as the app's HowTo.swift) ----------
  const HOWTO = [[["fish emulsion", "compost tea", "fertiliz", "feed with", "feeding", "balanced organic"], "Feed it", "how to fertilize {p} plants organically"], [["top inch", "overwater", "water less", "stop watering", "soil an inch"], "Check soil moisture", "how to check soil moisture before watering plants"], [["soil ph", "ph;"], "Test soil pH", "how to test soil pH at home"], [["chelated iron"], "Chelated iron", "how to use chelated iron on plants"], [["epsom"], "Epsom salt", "how to use epsom salt on {p} plants"], [["water deeply", "water slowly", "water at the base", "deep and even", "water mornings"], "Water deeply", "how to water {p} plants deeply at the base"], [["mulch"], "Mulch", "how to mulch {p} plants"], [["shade"], "Shade cloth", "how to give garden plants afternoon shade"], [["flush"], "Flush the pot", "how to flush potted plant soil"], [["drainage"], "Improve drainage", "how to improve soil drainage for plants"], [["mushy roots", "root rot", "repot"], "Fix root rot", "how to save a plant from root rot and repot"], [["remove spotted", "remove infected", "remove badly", "damaged leaves", "remove dead", "leaves touching the soil"], "Remove bad leaves", "how to remove diseased leaves from {p} plants"], [["airflow"], "Improve airflow", "how to prune {p} for better airflow"], [["milk", "potassium bicarbonate", "powdery mildew"], "Treat mildew", "how to treat powdery mildew naturally"], [["downy mildew"], "Downy mildew", "how to treat downy mildew"], [["blight", "leaf spot"], "Treat leaf spot", "how to treat early blight on {p}"], [["hand-pick", "flashlight"], "Hand-pick pests", "how to hand pick garden pests at night"], [["bt ", "bt;", "bt.", "bacillus"], "Bt spray", "how to use Bt spray for caterpillars"], [["spray off", "spray of water", "rinse", "knock off"], "Hose off pests", "how to spray aphids off plants with water"], [["insecticidal soap"], "Insecticidal soap", "how to use insecticidal soap on plants"], [["neem"], "Neem oil", "how to use neem oil on plants safely"], [["humidity"], "Raise humidity", "how to raise humidity for plants"], [["grow light"], "Grow light", "how to set up a grow light for {p}"], [["more direct sun", "more light", "direct sun", "full sun"], "Find more sun", "how much sun does {p} need"], [["pinch flower", "bolting"], "Pinch flowers", "how to stop {p} from bolting"], [["sow a new round", "succession"], "Succession planting", "how to do succession planting"], [["bone meal"], "Bone meal", "how to use bone meal fertilizer"], [["nights under", "frost", "cold"], "Protect from cold", "how to protect plants from cold nights"], [["weed killer", "herbicide"], "Herbicide damage", "herbicide drift damage on plants what to do"], [["stake", "cage"], "Stake or cage", "how to stake or cage {p}"], [["prune", "pruning", "sucker"], "Prune", "how to prune {p}"], [["pinch"], "Pinch back", "how to pinch back {p}"], [["plant deep"], "Plant deep", "how to plant {p} deep"], [["blossom-end rot", "blossom end rot"], "Blossom-end rot", "how to prevent blossom end rot"], [["identify the pest", "pests", "insects"], "Identify pests", "common {p} pests and how to identify them"], [["lady beetle", "ladybug"], "Attract ladybugs", "how to attract ladybugs to your garden"], [["companion", "trap crop"], "Companion plants", "companion plants for {p}"], [["compost"], "Add compost", "how to add compost to garden soil"]];
  function howtoTopics(text, plantName) {
    const t = ' ' + String(text).toLowerCase() + ' ', pn = plantName ? plantName.toLowerCase() : 'garden', out = [];
    for (const [keys, label, q] of HOWTO) {
      if (keys.some(k => t.includes(k))) { const query = q.replace('{p}', pn); if (!out.some(o => o.query === query)) out.push({ label, query }); if (out.length === 3) break; }
    }
    if (!out.length) out.push({ label: 'How to do this', query: 'how to ' + String(text).split(/[.;:]/)[0].split(' ').slice(0, 8).join(' ').toLowerCase() + ' ' + pn });
    return out;
  }
  const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
  const wh = q => 'https://www.wikihow.com/wikiHowTo?search=' + encodeURIComponent(q);
  function howto(text, plantName) {
    const ts = howtoTopics(text, plantName);
    return `<a class="howtext" href="${yt(ts[0].query)}" target="_blank" rel="noopener">${esc(text)}</a><span class="howto">${ts.map(x =>
      `<a href="${yt(x.query)}" target="_blank" rel="noopener">&#9654; ${esc(x.label)}</a><a href="${wh(x.query)}" target="_blank" rel="noopener">Steps</a>`).join('')}</span>`;
  }
  const howList = (a, plantName) => (a && a.length) ? '<ul class="howlist">' + a.map(x => `<li>${howto(x, plantName)}</li>`).join('') + '</ul>' : '';

  function cta(text) {
    return `<div class="cta">${esc(text)} <b>BloomLore for iPhone and iPad is in App Review now and coming soon to the App Store.</b></div>`;
  }

  // ---------- Home: search and browse ----------
  let filter = '', cat = '', shown = 24;
  function home() {
    document.title = 'BloomLore plant guide';
    app.innerHTML = `
      <h1>Know every plant.</h1>
      <p class="muted">Care, harvest, chemistry, medicinal history and how to sell it, for ${G.plants.length} plants. Free.</p>
      <input class="search" id="q" type="search" placeholder="Search basil, daffodil, Ocimum…" value="${esc(filter)}" autocomplete="off">
      <div class="chips" id="cats">${['', ...Object.keys(CATS)].map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-c="${c}">${c ? CATS[c] : 'All'}</button>`).join('')}</div>
      <div class="grid" id="grid"></div>
      <button class="more" id="more" hidden></button>
      <div class="card install"><h2>Keep the guide on this device</h2><p>Install BloomLore&rsquo;s plant guide. It opens like an app and works offline.</p><button class="primary" data-install>Install BloomLore</button></div>
      <div class="card"><h2>Plant lore</h2><p>Famous botanists, how cross-pollination works, and where foods like the lemon, lime and corn came from.</p><a href="#/lore">Read the lore &rarr;</a></div>
      <div class="card"><h2>Leaves looking off?</h2><p>Answer a quick checklist and get a 0&ndash;100 health score with likely causes and fixes.</p><a href="#/health">Start the health check &rarr;</a></div>
      <div class="card"><h2>New in the app</h2><ul class="news">
        <li><b>Made for iPad</b> &ndash; a full-screen garden home with live weather art, plus the iPhone version.</li>
        <li><b>Plant gallery</b> &ndash; browse all ${G.plants.length} plants with photos and add any of them to your garden in one tap.</li>
        <li><b>Kids corner</b> &ndash; card matching, name-that-plant and fruit-or-veggie sorting games.</li>
        <li><b>Mimi vs. the Garden</b> &ndash; a daily mystery-plant riddle with five clues. Share your score.</li>
        <li><b>Home Screen widgets</b> &ndash; Plant of the day, Lore of the day and the daily riddle, in English, Spanish, French and Portuguese.</li>
        <li><b>Care plans and a garden journal</b> &ndash; a care plan for every plant in your garden, and a log of watering, sun, rain and harvests with charts.</li>
        <li><b>Garden weather</b> &ndash; outdoor plants log each day&rsquo;s sun, rain and temperature from Apple Weather on their own.</li>
        <li><b>Apple Watch app</b> &ndash; today&rsquo;s garden jobs, one-tap care logs and the plant of the day, with a watch face complication.</li>
        <li><b>Game Center</b> &ndash; 11 achievements earned in your own garden, plus Harvests and Watering streak leaderboards. Everything works signed out too.</li>
      </ul>
      <p><b>Free to try, with BloomLore Plus.</b> The app is free to try with a daily sample, and BloomLore Plus unlocks everything (monthly or yearly, price shown in the App Store). Free: up to 12 plants in your garden, 15 care logs, 3 photo look-ups and 3 saved health checks a day, 30 rows from each imported file, and 10 stories in each Lore section. Plant safety (toxic to pets, toxic to kids) is always free, and so are the plant reports, reminders, weather, Lore of the day, the daily riddle and the kids&rsquo; games.</p>
      <div class="appshots"><figure><img onerror="this.parentNode.hidden=true" src="guide/shots/app-home.webp" alt="BloomLore on iPhone: My garden, with today’s jobs and the Plant of the day widget" loading="lazy" width="520" height="1131"><figcaption>My garden</figcaption></figure><figure><img onerror="this.parentNode.hidden=true" src="guide/shots/app-plant-gallery.webp" alt="BloomLore on iPhone: the plant gallery, Mimi vs. the Garden and the Kids corner" loading="lazy" width="520" height="1131"><figcaption>Plant gallery</figcaption></figure><figure><img onerror="this.parentNode.hidden=true" src="guide/shots/app-care-plan.webp" alt="BloomLore on iPhone: a care plan for a lemon tree" loading="lazy" width="520" height="1131"><figcaption>Care plan</figcaption></figure><figure><img onerror="this.parentNode.hidden=true" src="guide/shots/app-garden-journal.webp" alt="BloomLore on iPhone: the garden journal" loading="lazy" width="520" height="1131"><figcaption>Garden journal</figcaption></figure><figure><img onerror="this.parentNode.hidden=true" src="guide/shots/app-plant-log.webp" alt="BloomLore on iPhone: a tomato’s watering log with a chart" loading="lazy" width="520" height="1131"><figcaption>Plant log</figcaption></figure><figure><img onerror="this.parentNode.hidden=true" src="guide/shots/app-lore.webp" alt="BloomLore on iPhone: Famous botanists in the Lore tab" loading="lazy" width="520" height="1131"><figcaption>Lore</figcaption></figure></div></div>
      <div class="card widgetcard"><div class="wmock" style="background-image:url('${BASE}thumbs/photo-${G.plants[Math.floor(Date.now()/864e5) % G.plants.length].id}.webp')"><small>PLANT OF THE DAY</small><b>${esc(G.plants[Math.floor(Date.now()/864e5) % G.plants.length].common)}</b></div>
        <div><h2>BloomLore on your Home Screen</h2><p>Three widgets: Plant of the day, Lore of the day and the daily riddle. They follow your phone&rsquo;s language: English, Spanish, French or Portuguese.</p><p class="muted">Touch and hold your Home Screen &rsaquo; Edit &rsaquo; Add Widget &rsaquo; BloomLore</p></div></div>
      <div class="card"><h2>From the BrunchLore family</h2><p><b>&#x1F9C8; <a href="/butterlore/">ButterLore</a></b> <span class="soonpill">coming soon</span><br>Cook, keep your pantry, eat out and learn food history, all in one private food app. Grow it with BloomLore, then cook it with ButterLore.</p><p>BloomLore is one of the BrunchLore apps. Open <a href="/">The Spread</a> on brunchlore.com to see them all. More are coming soon.</p></div>
      ${cta('Track your own plants, log water, sun and rain, get reminders and automatic weather.')}`;
    const q = document.getElementById('q');
    q.addEventListener('input', () => { filter = q.value; shown = 24; draw(); });
    document.getElementById('cats').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; shown = 24; home(); const on = document.querySelector('#cats .on'); if (on) on.focus(); });
    draw();
    function draw() {
      const f = norm(filter);
      const hits = G.plants.filter(p => (!cat || p.category === cat) &&
        (!f || [p.common, p.scientific, ...p.aliases].some(n => norm(n).includes(f))));
      const page = hits.slice(0, shown), more = hits.length - page.length;
      document.getElementById('grid').innerHTML = hits.length ? page.map(p =>
        `<a class="plant" href="#/plant/${p.id}"><img src="${BASE}thumbs/photo-${p.id}.webp" alt="" loading="lazy"><span class="cat">${esc(p.category)}</span><b>${esc(p.common)}</b><i>${esc(p.scientific)}</i></a>`).join('')
        : `<p class="muted">“${esc(filter)}” isn’t in the free guide yet. New plants are added with every update.</p>`;
      const btn = document.getElementById('more');
      btn.hidden = more <= 0;
      btn.textContent = `Show more plants (${more} more)`;
      btn.onclick = () => { shown += 24; draw(); };
    }
  }

  // ---------- Plant page ----------
  const TABS = [['overview', 'Overview'], ['care', 'Care'], ['learn', 'Learn'], ['market', 'Market']];
  function plant(id, tab) {
    const p = G.plants.find(x => x.id === id);
    if (!p) { app.innerHTML = '<p>Plant not found. <a href="#/">Back to the guide</a></p>'; return; }
    tab = tab || 'overview';
    document.title = `${p.common} (${p.scientific}) · BloomLore`;
    const s = p.sections;
    app.innerHTML = `
      <p><a href="#/">&larr; All plants</a></p>
      <figure class="hero"><img src="${BASE}photos/photo-${p.id}.jpg" alt="${esc(p.common)}">${CRED[p.id] ? `<figcaption>Photo: <a href="${esc(CRED[p.id].url)}" rel="noopener">${esc(CRED[p.id].artist.replace(/^photo by /i, ""))}</a>, ${esc(CRED[p.id].license)}</figcaption>` : ''}</figure>
      <p class="muted" style="margin:0;text-transform:uppercase;font-size:.75rem;letter-spacing:.08em">${esc(s.idr.family)}</p>
      <h1>${esc(p.common)}</h1>
      <p class="muted" style="margin-top:0"><i>${esc(p.scientific)}</i></p>
      <div class="tabs">${TABS.map(([k, l]) => `<a class="tab ${k === tab ? 'on' : ''}" href="#/plant/${p.id}/${k}">${l}</a>`).join('')}</div>
      <div id="body"></div>
      ${cta(`Growing ${p.common.toLowerCase()}? BloomLore tracks yours: watering reminders, harvest alerts and automatic weather logs.`)}`;
    document.getElementById('body').innerHTML = ({ overview, care, learn, market })[tab](p);
    if (tab === 'market') wireMarket(p);
    window.scrollTo(0, 0);
  }

  function overview(p) {
    const i = p.sections.idr, t = i.traits || {}, g = p.sections.grow;
    return `<div class="card"><div class="facts">
        ${fact('Lifecycle', t.lifecycle)}${fact('Native range', t.nativeRange)}${fact('Hardiness', t.hardinessZones)}
        ${fact('Mature height', t.matureHeight)}${fact('Mature spread', t.matureSpread)}${fact('Growth rate', t.growthRate)}</div>
        ${i.otherNames?.length ? `<p><b>Also called:</b> ${esc(i.otherNames.join(', '))}</p>` : ''}</div>
      <div class="card"><h2>At a glance</h2><div class="facts">
        ${fact('Water', g.water.frequency)}${fact('Light', g.light.hours)}${fact('Soil pH', g.soil.ph)}
        ${fact('First harvest', g.harvest.firstDay ? 'About day ' + g.harvest.firstDay : '')}${fact('Harvest window', g.harvest.window)}</div></div>
      <div class="card"><h2>History</h2><p>${esc(p.sections.hist.overview)}</p><a href="#/plant/${p.id}/learn">Chemistry, medicine and history &rarr;</a></div>
      <div class="card"><h2>How healthy is yours?</h2><p>Tick what you see on the leaves, stems and soil to get a score and likely causes.</p><a href="#/health/${p.id}">Start the health check &rarr;</a></div>`;
  }

  function care(p) {
    const g = p.sections.grow, w = g.water, pr = g.projection || {};
    const end = Math.max(...(g.timeline || []).map(x => x.endDay), 1);
    return `<div class="card"><h2>Water</h2><div class="facts">${fact('Amount', w.amount)}${fact('How often', w.frequency)}</div>
        <p>${esc(w.method)}</p><p class="muted"><b>Too much:</b> ${esc(w.signsOver)}<br><b>Too little:</b> ${esc(w.signsUnder)}</p></div>
      <div class="card"><h2>Light, soil &amp; temperature</h2><div class="facts">
        ${fact('Direct sun', g.light.hours)}${fact('Light type', g.light.type)}${fact('Soil pH', g.soil.ph)}${fact('Soil', g.soil.texture)}
        ${fact('Ideal temp', g.temperature.ideal)}${fact('Min / max', g.temperature.min + ' / ' + g.temperature.max)}</div>
        <p><b>Feeding:</b> ${esc(g.fertilizer)}</p></div>
      <div class="card"><h2>Maximize growth</h2>${howList(g.maximize, p.common)}<p><b>Pruning:</b> ${esc(g.pruning)}</p>
        <div class="facts">${fact('Max height', pr.maxHeight ? pr.maxHeight + ' in' : '')}${fact('Max spread', pr.maxSpread ? pr.maxSpread + ' in' : '')}${fact('Days to maturity', pr.daysToMaturity)}</div></div>
      <div class="card"><h2>Season timeline</h2>${(g.timeline || []).map(x => `
        <b>${esc(x.stage)}</b> <span class="muted">day ${x.startDay}&ndash;${x.endDay}</span>
        <div class="bar"><span style="left:${x.startDay / end * 100}%;width:${Math.max(2, (x.endDay - x.startDay) / end * 100)}%"></span></div>
        <p class="muted" style="margin-top:-4px">${esc(x.todo)}</p>`).join('')}</div>
      <div class="card"><h2>Harvest</h2><div class="facts">${fact('Ready when', g.harvest.signs)}${fact('How', g.harvest.method)}${fact('How often', g.harvest.frequency)}${fact('Expected yield', g.harvest.yield)}</div></div>
      <div class="card"><h2>Companion planting</h2>
        ${g.companions.good.length ? '<h3>Good neighbors</h3><ul>' + g.companions.good.map(c => `<li><b>${esc(c.plant)}</b>: ${esc(c.why)}</li>`).join('') + '</ul>' : ''}
        ${g.companions.avoid.length ? '<h3>Keep apart</h3><ul>' + g.companions.avoid.map(c => `<li><b>${esc(c.plant)}</b>: ${esc(c.why)}</li>`).join('') + '</ul>' : ''}</div>
      <div class="card"><h2>Pests &amp; natural control</h2>${(g.pests || []).map(x => `
        <h3>${esc(x.pest)}</h3><p class="muted">${esc(x.signs)}</p>
        <p><b>Natural controls:</b></p>${howList(x.natural, p.common)}
        ${x.companions?.length ? `<p><b>Repellent plants:</b> ${esc(x.companions.join('; '))}</p>` : ''}
        ${x.conventional?.length ? `<p class="muted"><b>Conventional:</b> ${esc(x.conventional.join('; '))}</p>` : ''}`).join('')}</div>`;
  }

  function learn(p) {
    const c = p.sections.chem, h = p.sections.hist, sf = c.safety || {};
    return `<div class="card"><h2>Chemistry</h2>${(c.compounds || []).map(x => `
        <p><b>${esc(x.name)}</b> <span class="muted">· ${esc(x.class)} · ${esc(x.part)}</span><br>${esc(x.activity)}</p>`).join('')}</div>
      <div class="card"><h2>Medicinal properties</h2>
        <p class="muted">Evidence: <b>traditional</b> = recorded in historic or folk practice · <b>preclinical</b> = lab or animal studies · <b>clinical</b> = human trials</p>
        ${(c.medicinal || []).map(m => `<p><b>${esc(m.use)}</b><span class="badge ${esc(m.evidence)}">${esc(m.evidence)}</span><br>
          <span class="muted">${esc(m.system)} · ${esc(m.part)}</span><br><b>Preparation:</b> ${esc(m.prep)}<br>${esc(m.notes)}</p>`).join('')}</div>
      <div class="card warn"><h2>Safety</h2><div class="facts">${fact('Cautions', sf.contraindications)}${fact('Drug interactions', sf.interactions)}${fact('Toxicity', sf.toxicity)}${fact('Pregnancy', sf.pregnancy)}</div>
        <p class="muted">For information and history only, not medical advice.</p></div>
      <div class="card"><h2>History</h2><p>${esc(h.overview)}</p>${(h.entries || []).map(e => `
        <h3>${esc(e.people)}</h3><p class="muted">${esc(e.region)} · ${esc(e.era)}</p><p>${esc(e.use)}${e.prep ? `<br><b>Preparation:</b> ${esc(e.prep)}` : ''}${e.culture ? `<br><b>Cultural role:</b> ${esc(e.culture)}` : ''}<br><span class="muted">Source: ${esc(e.source)}</span></p>`).join('')}
        ${(h.timeline || []).length ? '<h3>Timeline</h3><ul>' + h.timeline.map(t => `<li><b>${esc(t.year)}</b> ${esc(t.event)}</li>`).join('') + '</ul>' : ''}</div>
      ${plantLore(p)}
      <div class="card"><h2>Sources to consult</h2>${list((c.sources || []).map(s => s.title + ' · ' + s.publisher))}</div>`;
  }

  // ---------- Lore ----------
  const LORE = [['botanists', 'Botanists', 'Famous botanists', 'The people who named, studied and bred the plants we grow.'],
    ['pollination', 'Pollination', 'Cross-pollination', 'How flowers make seeds, and how crosses make new plants.'],
    ['origins', 'Origins', 'Where our food came from', 'Ancient foods and the wild plants they came from, like the lemon and the lime.'],
    ['why', 'Why', 'Why people changed plants', 'Survival, culture, faith, medicine, money and law.']];
  const chips = ids => {
    const ps = (ids || []).map(id => G.plants.find(x => x.id === id)).filter(Boolean);
    return ps.length ? `<div class="chips">${ps.map(x => `<a class="chip" href="#/plant/${x.id}/learn">${esc(x.common)}</a>`).join('')}</div>` : '';
  };
  const eyebrow = s => `<p class="muted" style="margin:0;text-transform:uppercase;font-size:.75rem;letter-spacing:.08em">${esc(s)}</p>`;
  function lore(sec) {
    if (!L) { app.innerHTML = '<p>Couldn’t load the lore. Please refresh.</p>'; return; }
    const cur = LORE.find(x => x[0] === sec) || LORE[0];
    document.title = `${cur[2]} · BloomLore`;
    const body = {
      botanists: () => L.botanists.map(b => `<div class="card" id="${b.id}">${eyebrow(b.years + ' · ' + b.place)}<h2>${esc(b.name)}</h2>
        <p><b>${esc(b.headline)}</b></p><p>${esc(b.story)}</p><p class="muted">${esc(b.legacy)}</p>${chips(b.plants)}<p class="muted"><small>Known for: ${esc(b.source)}</small></p></div>`).join(''),
      pollination: () => L.pollination.map(x => `<div class="card" id="${x.id}"><h2>${esc(x.title)}</h2>${x.paragraphs.map(t => `<p>${esc(t)}</p>`).join('')}${chips(x.plants)}</div>`).join(''),
      origins: () => L.origins.map(o => `<div class="card" id="${o.id}">${eyebrow([o.place, o.when].filter(Boolean).join(' · '))}<h2>${esc(o.name)}</h2>
        <p><b>From:</b> ${esc(o.parents)}</p><p>${esc(o.story)}</p>${chips(o.plants)}<p class="muted"><small>Source: ${esc(o.source)}</small></p></div>`).join(''),
      why: () => L.why.map(w => `<div class="card" id="${w.id}"><h2>${esc(w.title)}</h2><p>${esc(w.body)}</p>${list(w.examples)}${chips(w.plants)}</div>`).join('')
    }[cur[0]]();
    app.innerHTML = `<p><a href="#/">&larr; All plants</a></p><h1>Plant lore</h1>
      <div class="tabs">${LORE.map(([k, l]) => `<a class="tab ${k === cur[0] ? 'on' : ''}" href="#/lore/${k}">${l}</a>`).join('')}</div>
      <h2 style="margin-bottom:2px">${esc(cur[2])}</h2><p class="muted" style="margin-top:0">${esc(cur[3])}</p>
      ${body}<p class="muted"><small>${esc(L.intro)}</small></p>
      ${cta('Read the lore offline and track your own garden in the iPhone and iPad app.')}`;
    window.scrollTo(0, 0);
  }
  function plantLore(p) {
    if (!L) return '';
    const has = x => (x.plants || []).includes(p.id);
    const o = L.origins.filter(has), b = L.botanists.filter(has), more = [...L.pollination.filter(has).map(x => ['pollination', x]), ...L.why.filter(has).map(x => ['why', x])];
    if (!o.length && !b.length && !more.length) return '';
    return `<div class="card"><h2>Lore</h2>
      ${o.map(x => `<h3>Where it came from</h3><p><b>From:</b> ${esc(x.parents)} · ${esc(x.place)}</p><p>${esc(x.story)}</p>`).join('')}
      ${b.map(x => `<p><a href="#/lore/botanists"><b>${esc(x.name)}</b></a> (${esc(x.years)})<br><span class="muted">${esc(x.headline)}</span></p>`).join('')}
      ${more.length ? `<p class="muted">Also in Plant lore: ${more.map(([s, x]) => `<a href="#/lore/${s}">${esc(x.title)}</a>`).join(', ')}</p>` : ''}</div>`;
  }

  function market(p) {
    const m = p.sections.market, d = m.demand || {};
    const st = store.get('bl.state') || '';
    return `<div class="card"><h2>Harvest</h2><div class="facts">${fact('Best time', m.harvest.bestTime)}${fact('Tools', m.harvest.tools)}</div>
        <p><b>Method:</b> ${esc(m.harvest.method)}</p><p><b>After harvest:</b> ${esc(m.harvest.post)}</p></div>
      <div class="card"><h2>Preserve</h2>${(m.preserve || []).map(x => `<p><b>${esc(x.method)}</b> <span class="muted">· ${esc(x.shelfLife)}</span><br>${esc(x.steps)}<br><span class="muted">Best for: ${esc(x.bestFor)}</span></p>`).join('')}</div>
      <div class="card"><h2>Package for sale</h2>${(m.package || []).map(x => `<p><b>${esc(x.format)}</b><br>Materials: ${esc(x.materials)}<br>Label: ${esc(x.label)}<br><span class="muted">Shelf life: ${esc(x.shelfLife)}</span></p>`).join('')}</div>
      <div class="card"><h2>Pricing</h2><div class="facts">${fact('Retail', m.pricing.retail)}${fact('Wholesale', m.pricing.wholesale)}${fact('Farmers market', m.pricing.farmersMarket)}</div><p class="muted">${esc(m.pricing.note)}</p></div>
      <div class="card"><h2>Who buys this</h2>${(d.cuisines || []).map(c => `<p><b>${esc(c.cuisine)}</b>: ${esc(c.dishes)}<br><span class="muted">${esc(c.why)}</span></p>`).join('')}
        <p><b>Other buyers:</b> ${esc((d.buyers || []).join(', '))}</p></div>
      <div class="card"><h2>Find buyers near you</h2><p>Pick your state for live map searches in its biggest cities.</p>
        <select id="state"><option value="">Choose a state</option>${Object.keys(G.stateCities).sort().map(k => `<option ${k === st ? 'selected' : ''}>${k}</option>`).join('')}</select>
        <div id="leads"></div></div>
      <div class="card"><h2>Selling rules</h2><p>${esc(m.regulations.summary)}</p><p>${esc(m.regulations.cottage)}</p>
        ${(m.regulations.links || []).map(l => `<a href="${esc(l.url)}" rel="noopener">${esc(l.name)}</a>`).join('<br>')}</div>`;
  }
  function wireMarket(p) {
    const sel = document.getElementById('state'), out = document.getElementById('leads');
    const draw = () => {
      const st = sel.value; store.set('bl.state', st);
      if (!st) { out.innerHTML = ''; return; }
      const cs = p.sections.market.demand.cuisines || [];
      out.innerHTML = G.stateCities[st].map(city => `<h3>${esc(city)}</h3>` + cs.map(c => {
        const q = c.search ? `${c.search} in ${city}` : `${c.cuisine} restaurants in ${city}`;
        return `<a href="https://maps.apple.com/?q=${encodeURIComponent(q)}" rel="noopener">${esc(q)}</a>`;
      }).join('<br>') + `<br><a href="https://maps.apple.com/?q=${encodeURIComponent('farmers market in ' + city)}" rel="noopener">Farmers markets in ${esc(city)}</a>`).join('');
    };
    sel.addEventListener('change', draw); draw();
  }

  // ---------- Health check (same rubric as the app) ----------
  function grade(s) { return s >= 90 ? 'Thriving' : s >= 75 ? 'Healthy' : s >= 60 ? 'Fair' : s >= 40 ? 'Stressed' : 'Critical'; }
  function health(id) {
    const p = id && G.plants.find(x => x.id === id);
    document.title = 'Plant health check · BloomLore';
    app.innerHTML = `<p><a href="${p ? '#/plant/' + p.id : '#/'}">&larr; Back</a></p>
      <h1>Health check${p ? ': ' + esc(p.common) : ''}</h1>
      <p class="muted">Look at the whole plant, both sides of a few leaves, the stem at the soil, and feel the soil an inch down. Tick everything you see.</p>
      <div class="card" id="qs">${G.symptoms.map(s => `<label class="check"><input type="checkbox" value="${esc(s.id)}"><span>${esc(s.question)}</span></label>`).join('')}
        <label class="check"><input type="checkbox" id="pests"><span>Insects or eggs on the plant</span></label></div>
      <button class="primary" id="go">See my plant’s score</button><div id="res"></div>`;
    document.getElementById('go').onclick = () => {
      const picked = G.symptoms.filter(s => document.querySelector(`#qs input[value="${s.id}"]`).checked);
      const pests = document.getElementById('pests').checked;
      const score = Math.max(5, 100 - picked.reduce((a, s) => a + s.weight, 0) - (pests ? 8 : 0));
      const summary = !picked.length && !pests ? 'You did not report any problems. Keep up the current care.' : score >= 75 ? 'Minor issues. Small care changes should fix them.' : score >= 50 ? 'Stressed. Start with the fixes below.' : 'Serious problems. Act on the urgent steps today.';
      document.getElementById('res').innerHTML = `<div class="card"><div class="score">${score}<small style="font-size:1rem" class="muted"> / 100</small></div>
        <h2 style="margin-top:6px">${grade(score)}</h2><p>${summary}</p></div>
        ${picked.length ? `<div class="card"><h2>Why the leaves look this way</h2>${picked.map(s => s.causes.map(c => `
          <p><b>${esc(c.cause)}</b><span class="badge">${esc(c.likelihood)} likelihood</span><br><span class="muted">${esc(s.question)}</span><br>
          <b>Evidence:</b> ${esc(c.evidence)}<br><b>Fix:</b> ${howto(c.fix, p ? p.common : '')}</p>`).join('')).join('')}</div>` : ''}
        ${pests ? `<div class="card"><p>Identify the pest using the plant’s Care tab, then start with the natural controls.</p></div>` : ''}
        ${cta('Save checks over time and watch the score improve in the app.')}`;
      document.getElementById('res').scrollIntoView({ behavior: 'smooth' });
    };
    window.scrollTo(0, 0);
  }

  function credits() {
    document.title = 'Photo credits · BloomLore';
    app.innerHTML = `<p><a href="#/">&larr; All plants</a></p><h1>Photo credits</h1>
      <p class="muted">Plant photos are free-licensed images from Wikimedia Commons, resized for this guide. Thank you to every photographer.</p>
      <div class="card">${Object.values(CRED).sort((a, b) => a.plant.localeCompare(b.plant)).map(c => `<p><b>${esc(c.plant)}</b><br><a href="${esc(c.url)}" rel="noopener">${esc(c.artist)}</a> · ${esc(c.license)}</p>`).join('')}</div>`;
    window.scrollTo(0, 0);
  }

  // ---------- Fold any card by tapping its heading (open by default) ----------
  app.addEventListener('click', e => {
    const h = e.target.closest('.card > h2');
    if (!h || e.target.closest('a')) return;
    const folded = h.parentElement.classList.toggle('folded');
    h.setAttribute('aria-expanded', String(!folded));
  });

  // Keyboard: Enter or Space folds too.
  app.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.card > h2')) { e.preventDefault(); e.target.click(); }
  });

  // ---------- Router ----------
  function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    if (parts[0] === 'plant') plant(parts[1], parts[2]);
    else if (parts[0] === 'health') health(parts[1]);
    else if (parts[0] === 'credits') credits();
    else if (parts[0] === 'lore') lore(parts[1]);
    else home();
    foldForSmallScreens(parts[0]);
    app.querySelectorAll('.card > h2').forEach(h => { h.tabIndex = 0; });
  }

  // On phones, long pages open with every section folded except the first, so nobody scrolls forever.
  // Tap a heading to open it. Wider screens keep everything open.
  function foldForSmallScreens(page) {
    if (!(page === 'plant' || page === 'lore') || !matchMedia('(max-width: 700px)').matches) return;
    [...app.querySelectorAll('.card')].filter(c => c.querySelector(':scope > h2')).slice(1).forEach(c => {
      c.classList.add('folded');
      c.querySelector(':scope > h2').setAttribute('aria-expanded', 'false');
    });
  }

  // ---------- Install and offline (Chromebooks, Android, computers) ----------
  let installer = null;
  const installed = () => matchMedia('(display-mode: standalone)').matches;
  const savePhotos = async () => { // the installed app keeps every small photo, a few at a time, so the whole guide works offline
    const list = [...G.plants.map(p => `${BASE}thumbs/photo-${p.id}.webp`), ...[...document.querySelectorAll('.appshots img')].map(i => i.src)];
    for (const u of list) { try { if (!await caches.match(u)) await fetch(u); } catch (e) { return; } }
  };
  window.addEventListener('beforeinstallprompt', (e) => { installer = e; document.documentElement.classList.add('can-install'); });
  window.addEventListener('appinstalled', () => { installer = null; document.documentElement.classList.remove('can-install'); savePhotos(); });
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-install]') || !installer) return; installer.prompt(); installer.userChoice.then(() => { installer = null; document.documentElement.classList.remove('can-install'); }); });
  const goOffline = () => {
    if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
    navigator.serviceWorker.register(BASE.replace(/guide\/$/, '') + 'sw.js').then(() => navigator.serviceWorker.ready).then(() => { if (installed()) savePhotos(); }).catch(() => {});
  };

  // Back-to-top button: shows once you scroll down a screen.
  const top = document.createElement('button');
  top.className = 'totop'; top.type = 'button'; top.setAttribute('aria-label', 'Back to top'); top.innerHTML = '&uarr;';
  top.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  document.body.appendChild(top);
  const showTop = () => top.classList.toggle('on', window.scrollY > window.innerHeight * 0.8);
  window.addEventListener('scroll', showTop, { passive: true });
  Promise.all([fetch(BASE + 'guide.json').then(r => r.json()), fetch(BASE + 'credits.json').then(r => r.json()).catch(() => []), fetch(BASE + 'lore.json').then(r => r.json()).catch(() => null)]).then(([j, c, lo]) => { G = j; L = lo; c.forEach(x => CRED[x.id] = x); window.addEventListener('hashchange', route); route(); goOffline(); })
    .catch(() => { app.innerHTML = '<p>Couldn’t load the guide. Please refresh.</p>'; });
})();
