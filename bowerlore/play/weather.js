// Outside today: guess the high, then see the real weather. The forecast comes from the U.S. National Weather Service (api.weather.gov).
// Towns and ZIP codes are looked up in files on this site, so only a rough spot (about 10 km) is ever sent, and only to the weather service.
(() => {
  const B = window.Bower, { h, rooms, ui, dayKey } = B, F = c => Math.round(c * 9 / 5 + 32) + '°', C = f => (f - 32) * 5 / 9, num = c => Math.round(c * 9 / 5 + 32);

  /* ---- the sun and moon, with NOAA's solar equations, as in the app ---- */
  const rad = d => d * Math.PI / 180, mod = (a, b) => ((a % b) + b) % b;
  function spot(ms, lat, lon) {
    const t = (ms / 864e5 + 2440587.5 - 2451545) / 36525, mean = mod(280.46646 + t * (36000.76983 + t * .0003032), 360), m = rad(357.52911 + t * (35999.05029 - .0001537 * t)), bend = .016708634 - t * (.000042037 + .0000001267 * t);
    const center = Math.sin(m) * (1.914602 - t * (.004817 + .000014 * t)) + Math.sin(2 * m) * (.019993 - .000101 * t) + Math.sin(3 * m) * .000289, node = rad(125.04 - 1934.136 * t), long = rad(mean + center - .00569 - .00478 * Math.sin(node)), lean = rad(23.439291 - t * .0130042 + .00256 * Math.cos(node));
    const dec = Math.asin(Math.sin(lean) * Math.sin(long)), y = Math.tan(lean / 2) ** 2, l = rad(mean), off = 4 * 180 / Math.PI * (y * Math.sin(2 * l) - 2 * bend * Math.sin(m) + 4 * bend * y * Math.sin(m) * Math.cos(2 * l) - .5 * y * y * Math.sin(4 * l) - 1.25 * bend * bend * Math.sin(2 * m));
    const hour = rad((mod(ms / 6e4, 1440) + off + 4 * lon) / 4 - 180), la = rad(lat), height = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(hour)), az = Math.atan2(-Math.sin(hour), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(hour)) * 180 / Math.PI;
    return { azimuth: mod(az, 360), height: height * 180 / Math.PI };
  }
  function next(up, from, lat, lon) {
    const above = ms => spot(ms, lat, lon).height > -.833; let last = above(from);
    for (let s = 1; s <= 288; s++) { const d = from + s * 3e5, now = above(d); if (now !== last && now === up) { let a = d - 3e5, b = d; for (let i = 0; i < 9; i++) { const mid = (a + b) / 2; if (above(mid) === up) b = mid; else a = mid; } return b; } last = now; } return null;
  }
  const moon = () => { const age = mod((Date.now() / 864e5 + 2440587.5 - 2451550.1) / 29.530588853, 1); return ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][Math.round(age * 8) % 8]; };
  const midnight = (n = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return +d; };
  const daylight = (n, la, lo) => { const up = next(true, midnight(n), la, lo), down = up && next(false, up, la, lo); return up && down ? { up, down, hours: (down - up) / 36e5 } : null; };

  /* ---- fetching ---- */
  const get = u => fetch(u, { headers: { Accept: 'application/geo+json' }, credentials: 'omit' }).then(r => { if (!r.ok) throw r.status; return r.json(); });
  const mph = s => Math.max(0, ...(String(s).match(/\d+/g) || ['0']).map(Number));
  function kindOf(t, feelsC, kph, day) {
    t = t.toLowerCase(); if (/hurricane|tropical/.test(t)) return 'hurricane'; if (/thunder/.test(t)) return 'storm'; if (/ice|sleet|freezing|hail|wintry/.test(t)) return 'ice'; if (/snow|flurr|blizzard/.test(t)) return 'snow'; if (/rain|shower|drizzle/.test(t)) return 'rain'; if (/fog|haze|smoke|dust/.test(t)) return 'fog';
    if (/wind|breez/.test(t) || kph >= 40) return 'wind'; if (/cloudy|overcast/.test(t) && !/partly/.test(t)) return 'cloudy'; if (feelsC >= 32) return 'hot'; if (feelsC <= -7) return 'cold'; return /partly|mostly sunny/.test(t) ? 'cloudy' : 'clear';
  }
  // Heat index and wind chill, with the National Weather Service's own formulas.
  function feels(f, rh, wind) {
    if (f <= 50 && wind > 3) return 35.74 + .6215 * f - 35.75 * wind ** .16 + .4275 * f * wind ** .16;
    if (f >= 80 && rh != null) { const s = .5 * (f + 61 + (f - 68) * 1.2 + rh * .094); if ((s + f) / 2 < 80) return s; return -42.379 + 2.04901523 * f + 10.14333127 * rh - .22475541 * f * rh - .00683783 * f * f - .05481717 * rh * rh + .00122874 * f * f * rh + .00085282 * f * rh * rh - .00000199 * f * f * rh * rh; }
    return f;
  }
  const EMO = { clear: '☀️', cloudy: '⛅', rain: '🌧️', storm: '⛈️', snow: '❄️', ice: '🧊', fog: '🌫️', wind: '💨', hot: '🥵', cold: '🥶', hurricane: '🌀' };
  const face = (k, day = true) => k === 'clear' && !day ? '🌙' : EMO[k];
  async function load(p) {
    const at = await get(`https://api.weather.gov/points/${p.latitude.toFixed(1)},${p.longitude.toFixed(1)}`), [hr, fc] = await Promise.all([get(at.properties.forecastHourly), get(at.properties.forecast)]);
    const n = hr.properties.periods.find(x => new Date(x.endTime) > Date.now()) || hr.properties.periods[0], per = fc.properties.periods, today = dayKey(), days = [], wind = mph(n.windSpeed), fl = C(feels(n.temperature, n.relativeHumidity && n.relativeHumidity.value, wind));
    per.forEach((d, i) => { if (!d.isDaytime) return; const night = per[i + 1], r = x => x && x.probabilityOfPrecipitation && x.probabilityOfPrecipitation.value || 0; days.push({ day: d.startTime.slice(0, 10), highC: C(d.temperature), lowC: night ? C(night.temperature) : null, rain: Math.max(r(d), r(night)) / 100, words: d.shortForecast, kind: kindOf(d.shortForecast, C(d.temperature), mph(d.windSpeed) * 1.609, true) }); });
    const first = days[0] && days[0].day === today ? days[0] : null, tonight = per[0] && !per[0].isDaytime ? per[0] : null, sun = daylight(0, p.latitude, p.longitude), before = read(), same = before && before.day === today && before.name === p.name ? before : null;
    const s = { day: today, fetched: Date.now(), name: p.name, latitude: p.latitude, longitude: p.longitude, tempC: C(n.temperature), feelsC: fl, highC: first ? first.highC : same ? same.highC : null, lowC: first ? first.lowC : tonight ? C(tonight.temperature) : null, rain: Math.max(first ? first.rain : 0, (n.probabilityOfPrecipitation && n.probabilityOfPrecipitation.value || 0) / 100), wind, from: n.windDirection, words: n.shortForecast, kind: kindOf(n.shortForecast, fl, wind * 1.609, n.isDaytime), isDay: n.isDaytime, up: sun && sun.up, down: sun && sun.down, moon: moon(), days: days.slice(0, 7) };
    B.write('snapshot', s); if (s.highC != null) { const g = B.d.highGuesses[today]; if (g) { g.realC = Math.round(s.highC * 10) / 10; B.d.journal.forEach(e => { if (dayKey(e.date) === today) { e.guessHighC = g.guessC; e.realHighC = g.realC; } }); B.keep(); } } sky(s); return s;
  }
  const read = () => B.read('snapshot', null), snap = () => { const s = read(), p = B.d.outsidePlace; return s && p && s.name === p.name ? s : null; };
  function sky(s) { const top = document.getElementById('top'); if (top && s) top.dataset.sky = s.isDay === false && /clear|hot|cold/.test(s.kind) ? 'night' : { clear: 'sun', hot: 'sun', cold: 'sun', cloudy: 'cloud', wind: 'cloud', rain: 'rain', storm: 'storm', hurricane: 'storm', snow: 'snow', ice: 'snow', fog: 'fog' }[s.kind]; }
  const time = ms => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  /* ---- the app's advice ---- */
  function goOut(s) {
    const f = num(s.feelsC); if (s.kind === 'storm') return 'Stay in: thunderstorms'; if (s.kind === 'hurricane') return 'Stay in: a big storm is near'; if (s.kind === 'ice') return 'Stay in if you can: icy and slippery';
    if (f >= 100) return 'Stay in the cool: very hot today'; if (f <= 10) return 'Stay in the warm: very cold today'; if (s.kind === 'snow') return 'Snow day: hat, mittens and boots'; if (s.kind === 'rain' || s.rain >= .6) return 'Raincoat weather: puddles to look at'; if (f <= 50) return 'Coat weather'; if (f >= 90) return 'Hot: play in the shade and drink water';
    if (s.kind === 'wind' || s.wind >= 25) return 'Windy: hold on to your hat'; if (s.kind === 'fog') return 'Foggy: stay close and look and listen'; return 'Great day for a nature walk';
  }
  function notes(s) {
    const f = num(s.feelsC), o = []; if (s.kind === 'storm' || s.kind === 'hurricane') o.push('When thunder roars, go indoors. Stay in until 30 minutes after the last thunder you hear.'); if (s.kind === 'ice') o.push('Ice is slippery and hard to see. Walk slowly, and stay away from frozen ponds and lakes.');
    if (f >= 90) o.push('Hot day: drink water often, rest in the shade, and tell a grown-up straight away if you feel dizzy, sick or very tired.'); if (f <= 32) o.push('Freezing: cover your ears, fingers and toes. Come in and tell a grown-up if you start to shiver hard or your skin feels numb.'); return o;
  }
  B.weather = { spot, next, today: () => { const s = snap(); return s && s.day === dayKey() ? s : null; },
    words: s => [`${s.words}, ${F(s.tempC)} (feels like ${F(s.feelsC)})`, s.highC != null && s.lowC != null && `high ${F(s.highC)}, low ${F(s.lowC)}`, `wind ${s.wind} mph from the ${s.from}`, `${Math.round(s.rain * 100)}% chance of rain`].filter(Boolean).join(', '),
    skyWords: s => [s.words, s.up && `sun up at ${time(s.up)}, down at ${time(s.down)}`, 'moon: ' + s.moon.toLowerCase()].filter(Boolean).join(', ') };

  /* ---- finding a town, from files on this site ---- */
  async function find(q) {
    q = q.trim().replace(/\s+/g, ' '); if (/^\d{5}$/.test(q)) { const t = await B.json(`play/places/${q[0]}.json`); for (const n in t) if (t[n][2].includes(q)) return [[n, t[n]]]; return []; }
    if (!/^[a-z]/i.test(q)) return []; const t = await B.json(`play/places/${q[0].toLowerCase()}.json`), flat = s => s.toLowerCase().replace(/[.']/g, '').replace(/\bst\b/g, 'saint');
    let [city, st = ''] = q.split(','); st = st.trim().toLowerCase(); if (!st) { const m = /^(.+) ([a-z]{2})$/i.exec(q); if (m && STATES[m[2].toUpperCase()]) { city = m[1]; st = m[2].toLowerCase(); } } const code = Object.keys(STATES).find(k => k.toLowerCase() === st || STATES[k].toLowerCase() === st), c = flat(city.trim());
    const all = Object.entries(t).filter(([n]) => !code || n.endsWith(', ' + code)), exact = all.filter(([n]) => flat(n.split(',')[0]) === c); return (exact.length ? exact : all.filter(([n]) => flat(n).startsWith(c))).slice(0, 12);
  }
  const STATES = Object.fromEntries('AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|PR Puerto Rico|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming'.split('|').map(x => [x.slice(0, 2), x.slice(3)]));

  let busy = false, problem = '', options = null, moving = false, guess = 70, looked = false;
  rooms.outside = (ctx, box) => {
    const p = B.d.outsidePlace, s = snap(), today = dayKey(), g = B.d.highGuesses[today], fresh = s && s.day === today, again = () => B.redraw();
    const run = async () => { if (busy) return; busy = true; problem = ''; again(); try { await load(B.d.outsidePlace); } catch (e) { problem = snap() ? 'The weather could not load just now, so this is the last one saved.' : 'The weather could not load just now. It covers the United States only. The journal works without it; try again later.'; } busy = false; again(); };
    const set = (n, la, lo) => { B.d.outsidePlace = { name: n, latitude: la, longitude: lo }; moving = false; options = null; problem = ''; ui['draft.town'] = ''; B.keep(); if (B.d.highGuesses[today] || looked) run(); else again(); };
    const tell = problem && h('p.warn', { role: 'alert' }, problem);
    if (!p || moving) {
      const box = h('input', { value: ui['draft.town'] || '', autocomplete: 'postal-code', name: 'town', enterKeyHint: 'search', oninput: e => { ui['draft.town'] = e.target.value; } });
      return h('div.v', { style: '--c:var(--b-teal)' }, h('h2.eye', 'Outside today'), h('p', 'Which town is outside your door? A grown-up can type a U.S. town or ZIP code. Only a rough spot is sent to the National Weather Service.'),
        h('form', { onsubmit: async e => { e.preventDefault(); if (!box.value.trim()) return; problem = ''; try { const l = await find(box.value); if (l.length === 1) return set(l[0][0], l[0][1][0], l[0][1][1]); options = l; if (!l.length) problem = 'That place was not found. Try a town and state, like Gainesville, Florida, or a ZIP code.'; } catch (x) { problem = 'The list of towns could not load. Check the internet and try again.'; } again(); } }, h('label.lab', 'Town or ZIP code', box), h('div.row', h('button.btn', { type: 'submit' }, 'Find it'), navigator.geolocation && h('button.pill', { onclick: () => navigator.geolocation.getCurrentPosition(q => set('Near you', Math.round(q.coords.latitude * 10) / 10, Math.round(q.coords.longitude * 10) / 10), () => { problem = 'That is fine. Type a town instead.'; again(); }, { maximumAge: 6e5, timeout: 1e4 }) }, 'Use where I am'), p && h('button.pill', { onclick: () => { moving = false; options = null; problem = ''; again(); } }, 'Cancel'))),
        options && options.length ? h('div.row', { role: 'group', 'aria-label': 'Which one?' }, options.map(([n, v]) => h('button.pill', { onclick: () => set(n, v[0], v[1]) }, n))) : null, tell);
    }
    const head = h('div.split', h('h2.eye', 'Outside today'), h('button.lk', { onclick: () => { moving = true; again(); } }, 'Change place'));
    if (busy && !fresh) return h('div.v', { style: '--c:var(--b-teal)' }, head, h('p', { role: 'status' }, 'Looking at the sky…'));
    if (!g && !fresh && !problem) { const out = h('b', guess + '°F'), move = n => { guess = Math.min(120, Math.max(-20, guess + n)); out.textContent = guess + '°F'; };
      return h('div.v', { style: '--c:var(--b-teal)' }, head, h('h3', 'Guess first! How warm will it get today?'), h('p', 'Look out of the window, or step outside and feel the air. Then guess the highest temperature for today.'), h('div.step1', h('button.pill', { 'aria-label': 'Colder', onclick: () => move(-1) }, '−'), h('span', { 'aria-live': 'polite' }, 'My guess: ', out), h('button.pill', { 'aria-label': 'Warmer', onclick: () => move(1) }, '+')), h('input', { type: 'range', min: -20, max: 120, value: guess, 'aria-label': 'My guess', 'aria-valuetext': guess + ' degrees Fahrenheit', oninput: e => { guess = +e.target.value; out.textContent = guess + '°F'; e.target.setAttribute('aria-valuetext', guess + ' degrees Fahrenheit'); } }),
        h('div.row', h('button.btn', { onclick: () => { B.d.highGuesses[today] = { guessC: Math.round(C(guess) * 10) / 10 }; B.keep(); run(); } }, 'Save my guess and check'), h('button.pill', { onclick: () => { looked = true; run(); } }, 'Just check'))); }
    if (!s) { if (!problem) setTimeout(() => ctx.alive() && run()); return h('div.v', { style: '--c:var(--b-teal)' }, head, tell || h('p', { role: 'status' }, 'Looking at the sky…'), problem && h('button.btn', { onclick: run }, 'Try again')); }
    if (Date.now() - s.fetched > 12e5 && !busy && !problem) setTimeout(() => ctx.alive() && run()); sky(s);
    let verdict = null; const real = g && (g.realC != null ? g.realC : fresh ? s.highC : null); if (g && real != null) { const off = Math.abs(num(g.guessC) - num(real)); verdict = h('div.note', h('b', 'Was your guess right?'), h('p', `You guessed ${F(g.guessC)}. Today’s high is ${F(real)}. ${off <= 2 ? 'Spot on!' : off <= 5 ? 'So close!' : 'Good try! Weather is tricky to guess.'}`)); } else if (g) verdict = h('div.note', h('p', `You guessed ${F(g.guessC)}. The day is nearly over, so today’s high is not in the forecast any more. Guess in the morning tomorrow.`));
    // On a phone the YardLore tab keeps to the short version; the sheet has the whole day.
    if (!box.closest('.pop') && innerWidth < 760) return h('div.v', { style: '--c:var(--b-teal)' }, head, h('div.now', h('i.e', { 'aria-hidden': 'true' }, face(s.kind, s.isDay)), h('span', h('b', F(s.tempC)), goOut(s))), notes(s).map(n => h('p.warn.fine', h('span', { role: 'img', 'aria-label': 'Safety' }, '⚠️ '), n)), h('a.lk', { href: '#outside' }, 'My guess and the whole day'), tell);
    const long = s.up && Math.round((s.down - s.up) / 6e4), fact = (a, b) => b && [h('dt', a), h('dd', b)], more = B.plus();
    return h('div.v', { style: '--c:var(--b-teal)' }, head, h('div.now', h('i.e', { 'aria-hidden': 'true' }, face(s.kind, s.isDay)), h('span', h('b', F(s.tempC)), `${s.words}, feels like ${F(s.feelsC)}`)), h('p', h('b', goOut(s))), notes(s).map(n => h('p.warn', h('span', { role: 'img', 'aria-label': 'Safety' }, '⚠️ '), n)), verdict,
      B.fold('sky', 'More about today', s.highC != null ? `High ${F(s.highC)}, rain chance ${Math.round(s.rain * 100)}%` : `Rain chance ${Math.round(s.rain * 100)}%`, h('dl.four', fact('High and low', s.highC != null ? `${F(s.highC)} / ${s.lowC != null ? F(s.lowC) : ''}` : s.lowC != null && `low ${F(s.lowC)} tonight`), fact('Rain chance', Math.round(s.rain * 100) + '%'), fact('Wind', `${s.wind} mph from the ${s.from}`), s.up && fact('Sunrise, sunset', `${time(s.up)}, ${time(s.down)}`), long && fact('Day length', `${Math.floor(long / 60)} h ${long % 60} min`), fact('Moon', s.moon)), { c: 'teal', open: true }), h('details.fd', { 'data-k': 'why' }, h('summary', h('span', 'Why?')), h('div', h('p', B.c.why[s.kind]))), more ? h('a.lk', { href: '#week' }, 'The week ahead, the guess chart and daylight') : h('button.lk', { onclick: () => B.openPlus('The week ahead comes with BowerLore Plus. Today’s weather, the safety notes, the guessing game and the journal are always free.') }, 'The week ahead, the guess chart and daylight'),
      h('div.split.fine', h('span', `${s.name}, as of ${fresh ? '' : B.short(s.fetched) + ' '}${time(s.fetched)}. Weather from the `, h('a', { href: 'https://www.weather.gov/', target: '_blank', rel: 'noopener' }, 'National Weather Service'), '.'), h('button.lk', { disabled: busy, onclick: run }, busy ? 'Checking…' : 'Check again')), tell);
  };

  /* ---- the week ahead ---- */
  const S = (t, a, ...k) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const x in a) if (a[x] != null) e.setAttribute(x, a[x]); e.append(...k.flat(9).filter(Boolean)); return e; };
  function chart(label, days, lines, unit, today) {
    const W = 560, H = 190, all = lines.flatMap(l => l.v.filter(v => v != null)), lo = Math.min(...all), hi = Math.max(...all), pad = Math.max((hi - lo) * .15, unit === '°' ? 3 : .1), y = v => 16 + (hi + pad - v) / (hi - lo + 2 * pad) * (H - 46), px = i => 44 + i * (W - 60) / Math.max(1, days.length - 1), f = v => unit === '°' ? Math.round(v) + '°' : v.toFixed(1) + ' h';
    return h('figure.chart', S('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label }, [lo, hi].map(v => [S('line', { x1: 44, x2: W - 16, y1: y(v), y2: y(v), stroke: 'currentColor', 'stroke-opacity': .15 }), S('text', { x: 38, y: y(v) + 5, 'text-anchor': 'end' }, f(v))]), days.map((d, i) => d && S('text', { x: px(i), y: H - 6, 'text-anchor': 'middle' }, d)), today != null && S('line', { x1: px(today), x2: px(today), y1: 8, y2: H - 26, stroke: 'currentColor', 'stroke-dasharray': '3 4', 'stroke-opacity': .5 }),
      lines.map(l => { const pts = l.v.map((v, i) => v == null ? null : [px(i), y(v)]).filter(Boolean); return [S('path', { d: 'M' + pts.map(p => p.map(n => n.toFixed(1)).join()).join('L'), fill: 'none', stroke: l.c, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-dasharray': l.dash ? '9 6' : null }), l.dots && pts.map(p => l.dash ? S('rect', { x: p[0] - 5, y: p[1] - 5, width: 10, height: 10, fill: l.c }) : S('circle', { cx: p[0], cy: p[1], r: 5.5, fill: l.c }))]; })), lines.length > 1 && h('figcaption', lines.map(l => h('span', h('i' + (l.dash ? '.dash' : ''), { style: 'color:' + l.c }), l.n))));
  }
  rooms.week = ctx => {
    if (!B.plus()) { B.openPlus('The week ahead comes with BowerLore Plus.'); return h('p', 'Today’s weather, the safety notes, the guessing game and the journal are always free.'); } const s = snap(); if (!s) return h('p', 'Check the weather on the Outside today card first.');
    const wk = [...Array(7).keys()].map(i => dayKey(midnight(i - 6))), G = wk.map(k => B.d.highGuesses[k]), any = G.some(Boolean), trend = [...Array(29).keys()].map(i => daylight(i - 14, s.latitude, s.longitude)), hrs = trend.map(t => t && t.hours), good = hrs.filter(Boolean), change = Math.round((good[good.length - 1] - good[0]) * 60), name = k => new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'short' });
    return [h('h2.eye', `The next ${s.days.length} days`), h('ul.week', s.days.map(d => h('li', h('b', name(d.day)), h('i.e', { 'aria-hidden': 'true' }, face(d.kind)), h('span', d.words), h('small', { 'aria-label': `Rain chance ${Math.round(d.rain * 100)}%` }, '💧' + Math.round(d.rain * 100) + '%'), h('b', `${F(d.highC)}${d.lowC != null ? ' / ' + F(d.lowC) : ''}`)))), h('p.fine', `${s.name}, as of ${time(s.fetched)}. The drop is the chance of rain.`),
      h('h2.eye', 'Our guesses this week'), any ? chart('My guesses beside the real highs this week', wk.map(name), [{ n: 'My guess', c: 'var(--b-red)', dots: 1, dash: 1, v: G.map(g => g ? num(g.guessC) : null) }, { n: 'Real high', c: 'var(--b-teal)', dots: 1, v: G.map(g => g && g.realC != null ? num(g.realC) : null) }], '°') : h('p.soft', 'Guess the high each morning on the Outside today card, and this week’s guesses show up here next to the real highs.'),
      h('h2.eye', 'Daylight, two weeks back and two ahead'), good.length > 20 ? [chart('Hours of daylight over four weeks', hrs.map((_, i) => i === 14 ? 'Today' : i % 7 === 0 ? new Date(midnight(i - 14)).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''), [{ n: 'Daylight', c: 'var(--b-brown)', v: hrs }], 'h', 14), h('p', change === 0 ? 'Daylight stays about the same over these four weeks.' : `Over these four weeks, daylight ${change > 0 ? 'grows' : 'shrinks'} by about ${Math.abs(change)} minutes.`)] : null, h('p.fine', 'Worked out in your browser with NOAA’s solar equations, the same ones the sundial uses.'),
      h('h2.eye', 'Our guesses and weather, as a spreadsheet'), B.shareRow('Our weather guesses', csv, { csv: true }), h('p.fine', 'A file of each day’s guess, the real high, and the journal’s weather and sky lines.')];
  };
  function csv() { const d = B.d, q = s => '"' + String(s || '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"', n = c => c == null ? '' : num(c), days = new Set([...Object.keys(d.highGuesses), ...d.journal.map(e => dayKey(e.date))]); return ['date,guessed_high_F,real_high_F,weather,sky', ...[...days].sort().map(k => { const g = d.highGuesses[k] || {}, p = d.journal.find(e => dayKey(e.date) === k) || {}; return [k, n(g.guessC != null ? g.guessC : p.guessHighC), n(g.realC != null ? g.realC : p.realHighC), q(p.weather), q(p.sky)].join(','); })].join('\n'); }
})();
