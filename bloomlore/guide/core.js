// BloomLore on the web: the parts that work out answers, with nothing drawn on screen here.
// They follow the iPhone app's own code (TaskEngine, FreeEngine, Recovery, HealthCheck, DataImport, AskNotes, DailyRiddle),
// so the same garden gives the same list, score and plan in both.
(function (root) {
  'use strict';
  const C = {};
  C.FREE = { garden: 12, logs: 15, checks: 3, stories: 10, rows: 30 };

  /* ---------- days: kept as "2026-12-27" in the grower's own time zone ---------- */
  const two = n => String(n).padStart(2, '0');
  C.ymd = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  C.today = () => C.ymd(new Date());
  C.date = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), 12);
  C.add = (s, n) => { const d = C.date(s); d.setDate(d.getDate() + n); return C.ymd(d); };
  C.isDay = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && C.ymd(C.date(s)) === s;
  C.since = (a, b) => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 864e5);
  C.short = s => C.date(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  C.long = s => C.date(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

  /* ---------- what can be logged ---------- */
  C.TYPES = {
    water: ['Watering', [['water', 'Amount', 'volume'], ['method', 'Method', 'text']]],
    sun: ['Direct sunlight', [['sun', 'Hours of direct sun', 'number']]],
    rain: ['Rain', [['rain', 'Rainfall', 'rain']]],
    weather: ['Weather', [['tempHigh', 'High', 'temp'], ['tempLow', 'Low', 'temp'], ['humidity', 'Humidity %', 'number'], ['sun', 'Sun hours', 'number'], ['rain', 'Rain', 'rain'], ['conditions', 'Conditions', 'text']]],
    soil: ['Soil test', [['ph', 'pH', 'number'], ['moisture', 'Moisture %', 'number'], ['n', 'Nitrogen (ppm)', 'number'], ['p', 'Phosphorus (ppm)', 'number'], ['k', 'Potassium (ppm)', 'number'], ['ec', 'EC (mS/cm)', 'number'], ['soilTemp', 'Soil temp', 'temp']]],
    fertilizer: ['Fertilizer', [['product', 'Product', 'text'], ['amount', 'Amount', 'text'], ['organic', 'Organic', 'yes']]],
    pest: ['Pesticide / treatment', [['product', 'Product or method', 'text'], ['target', 'Target pest or disease', 'text'], ['amount', 'Amount / rate', 'text'], ['natural', 'Natural or organic', 'yes']]],
    prune: ['Pruning', [['method', 'What was cut', 'text']]],
    repot: ['Pot check / repot', []],
    harvest: ['Harvest', [['amount', 'Amount harvested', 'weight']]],
    observation: ['Observation', []]
  };
  C.label = t => (C.TYPES[t] || C.TYPES.observation)[0];
  C.unit = (kind, metric) => ({ volume: metric ? 'ml' : 'oz', rain: metric ? 'mm' : 'in', temp: metric ? '°C' : '°F', weight: metric ? 'g' : 'oz' }[kind] || '');
  C.isNumber = kind => kind !== 'text' && kind !== 'yes';
  // Accepts "7,5" and leaves out text that is not a real number.
  C.num = v => { const s = String(v ?? '').trim().replace(',', '.'); return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : null; };
  const kindOf = (type, key) => { const f = (C.TYPES[type] || C.TYPES.observation)[1].find(x => x[0] === key); return f ? f[2] : { water: 'volume', rain: 'rain', tempHigh: 'temp', tempLow: 'temp', soilTemp: 'temp' }[key] || 'number'; };
  const tidy = n => String(Math.round(n * 100) / 100);
  // A reading in the units chosen now. Each entry remembers the units it was written in (u: 'm' for metric).
  C.reading = (l, key, metric) => {
    const n = C.num((l.v || {})[key]); if (n === null) return null;
    const was = l.u === 'm'; if (was === !!metric) return n;
    const k = kindOf(l.t, key), to = !!metric;
    if (k === 'volume') return to ? n * 29.5735 : n / 29.5735;
    if (k === 'rain') return to ? n * 25.4 : n / 25.4;
    if (k === 'weight') return to ? n * 28.3495 : n / 28.3495;
    if (k === 'temp') return to ? (n - 32) * 5 / 9 : n * 9 / 5 + 32;
    return n;
  };
  // "Amount 16 oz, Method Drip"
  C.values = (l, metric) => {
    const known = (C.TYPES[l.t] || C.TYPES.observation)[1], v = l.v || {};
    const names = Object.assign(Object.fromEntries(Object.values(C.TYPES).flatMap(t => t[1].map(f => [f[0], f[1]]))), { water: 'Water', rain: 'Rain', sun: 'Sun hours', tempHigh: 'High', tempLow: 'Low' });
    const keys = [...known.map(f => f[0]).filter(k => k in v), ...Object.keys(v).filter(k => !known.some(f => f[0] === k))];
    return keys.map(k => {
      const f = known.find(x => x[0] === k), kind = kindOf(l.t, k), n = C.isNumber(kind) ? C.reading(l, k, metric) : null;
      return `${f ? f[1] : names[k] || k}: ${n === null ? v[k] : tidy(n)}${n === null ? '' : C.unit(kind, metric) && ' ' + C.unit(kind, metric)}`;
    }).join(' · ');
  };

  /* ---------- names ---------- */
  C.norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/_/g, ' ').replace(/×/g, '').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();
  C.match = (plants, text) => {
    const q = C.norm(text); if (!q) return null;
    const exact = plants.find(p => C.norm(p.common) === q || p.id === q || p.aliases.some(a => C.norm(a) === q)); if (exact) return exact;
    const sci = q.split(' ').slice(0, 2).join(' ');
    if (sci.includes(' ')) { const s = plants.find(p => C.norm(p.scientific).startsWith(sci)); if (s) return s; }
    if (q.length < 3) return null;
    const words = new Set(q.split(' ')), all = (a, b) => [...b].every(w => a.has(w)); // whole words only: "rose" never finds Rosemary
    return plants.find(p => [p.common, ...p.aliases].some(a => { const n = C.norm(a), w = new Set(n.split(' ')); return n.length > 2 && (all(words, w) || (q.length > 3 && all(w, words))); })) || null;
  };
  C.search = (plants, text) => { const q = C.norm(text); return q ? plants.filter(p => [p.common, p.scientific, ...p.aliases].some(x => C.norm(x).includes(q))) : plants; };
  const PROPER = new Set('english french german italian thai boston christmas st. st japanese african arabian swiss mexican greek spanish chinese indian persian russian turkish cuban jamaican moroccan egyptian roman meyer concord'.split(' '));
  C.inSentence = name => { const first = String(name).split(' ')[0] || ''; if (!/^\p{Lu}/u.test(name) || PROPER.has(first.toLowerCase()) || /\p{Lu}/u.test(first.slice(1))) return name; return name[0].toLowerCase() + name.slice(1); };

  /* ---------- health check ---------- */
  C.grade = s => s >= 90 ? 'Thriving' : s >= 75 ? 'Healthy' : s >= 60 ? 'Fair' : s >= 40 ? 'Stressed' : 'Critical';
  // check = { signs: [ids], pests: bool, note }. A saved score keeps its number even when the guide's wording changes.
  C.health = (symptoms, check) => {
    const picked = symptoms.filter(s => (check.signs || []).includes(s.id));
    const score = Math.max(5, 100 - picked.reduce((a, s) => a + (s.weight || 5), 0) - (check.pests ? 8 : 0)), urgent = [];
    picked.forEach(s => s.causes.forEach(c => { if (c.likelihood === 'high' && s.weight >= 10 && !urgent.includes(c.fix)) urgent.push(c.fix); }));
    urgent.sort();
    if (check.pests) urgent.push('Identify the pest using the Care tab’s pest list, then start with the natural controls.');
    const summary = !picked.length && !check.pests ? 'You haven’t reported any problems. Keep up the current care.' : score >= 75 ? 'Minor issues. Small care changes should fix them.' : score >= 50 ? 'Stressed. Start with the fixes below.' : 'Serious problems. Act on the urgent steps today.';
    return { score, grade: C.grade(score), summary, urgent, observations: [...picked.map(s => s.question), ...(check.pests ? ['Insects or eggs on the plant'] : []), ...(check.note && check.note.trim() ? [check.note.trim()] : [])], dx: picked.flatMap(s => s.causes.map(c => Object.assign({ symptom: s.question }, c))) };
  };
  C.score = p => p.check ? p.check.score : null;

  /* ---------- two-week recovery plan for a plant below 75 ---------- */
  const stop = s => /[.!?]$/.test(s) ? s : s + '.';
  C.recovery = (p, grow, symptoms) => {
    if (!p.check || p.check.score >= 75) return null;
    const h = C.health(symptoms, p.check), steps = [], seen = new Set();
    const add = (day, title, detail, check) => { if (!detail || seen.has(detail)) return; seen.add(detail); steps.push({ id: `${day}-${steps.length}`, day, title, detail, check: !!check }); };
    const rank = { high: 0, medium: 1, low: 2 }, dx = h.dx.slice().sort((a, b) => (rank[a.likelihood] ?? 3) - (rank[b.likelihood] ?? 3)), likely = dx.filter(d => d.likelihood !== 'low');
    likely.slice(0, 4).filter(d => d.likelihood === 'high').forEach(d => add(0, `Treat: ${d.cause || 'the main problem'}`, d.fix));
    h.urgent.forEach(a => add(0, 'Do today', a));
    if (dx.length) add(0, 'Clean up', 'Remove dead or badly damaged leaves with clean scissors, and throw them away rather than composting them.');
    if (!dx.some(d => /deficien/i.test(d.cause || ''))) add(0, 'Rest', 'Hold off on fertilizer while the plant recovers. Too much can burn its roots.');
    const w = (grow || {}).water || {};
    add(1, 'Water the right way', [w.method && stop(w.method), w.amount && `Amount: ${stop(w.amount)}`].filter(Boolean).join(' ') || 'Check the soil an inch down and water deeply at the base only when it feels dry.');
    add(1, 'Check the soil', 'Push a finger into the soil an inch down. Water only if it feels dry; if it stays wet, improve drainage.');
    if (grow && grow.light && grow.light.hours) add(1, 'Check the light', `Make sure it gets ${stop(grow.light.hours.toLowerCase())} Move it if it gets less.`);
    likely.filter(d => d.likelihood === 'medium').forEach(d => add(2, `If it isn’t improving: ${d.cause || ''}`, d.fix));
    add(3, 'Look for pests', 'Check both sides of the leaves and the new growth for insects or eggs. If you find any, identify the pest and start with the natural controls in the Care tab.');
    add(7, 'Health check', 'Run a health check to see if the score is rising.', true);
    if (grow && grow.fertilizer) add(10, 'Ease back into feeding', `If new growth looks healthy: ${stop(grow.fertilizer)}`);
    add(14, 'Health check', 'Run another health check. At 75 or higher the plant is back to green, and BloomLore switches back to its normal care plan.', true);
    return { start: p.check.d, score: p.check.score, steps };
  };
  C.dueSteps = (p, plan, today) => { const done = p.done || []; return plan.steps.filter(s => C.add(plan.start, s.day) <= today && !done.includes(s.id)); };

  /* ---------- today's list ----------
     guide(p) gives { water, harvest, grow, symptoms } for a plant, or null when it isn't in the guide. */
  C.rainEnough = metric => metric ? 6 : 0.25;
  const newest = list => list.reduce((m, l) => l.d > m ? l.d : m, '');
  C.tasks = (plants, logs, guide, metric, today) => {
    today = today || C.today(); const out = [], by = {}; logs.forEach(l => (by[l.p] = by[l.p] || []).push(l));
    plants.forEach(p => {
      const g = guide(p) || {}, mine = by[p.id] || [], ago = d => Math.max(0, C.since(d, today));
      const watered = newest(mine.filter(l => l.t === 'water')), rained = p.out ? newest(mine.filter(l => (C.reading(l, 'rain', metric) || 0) >= C.rainEnough(metric))) : '';
      const wet = watered > rained ? watered : rained, now = watered === today;
      if (now || !wet || ago(wet) >= (g.water || 3)) {
        const n = wet && ago(wet);
        out.push({ kind: 'water', p, title: `Water the ${C.inSentence(p.name)}`, why: now ? 'Logged today' : wet ? `${wet === rained ? 'Last real rain' : 'Last watered'} ${n} day${n === 1 ? '' : 's'} ago` : 'Watering hasn’t been logged yet', done: now });
      }
      if (g.harvest && p.on && C.since(p.on, today) >= g.harvest) {
        const last = newest(mine.filter(l => l.t === 'harvest')), picked = last === today;
        if (picked || !last || ago(last) >= 7) out.push({ kind: 'harvest', p, title: `Harvest the ${C.inSentence(p.name)}`, why: picked ? 'Logged today' : `Day ${C.since(p.on, today)} · in its harvest window`, done: picked });
      }
      if (p.check && p.check.score < 75 && g.symptoms) {
        const plan = C.recovery(p, g.grow, g.symptoms), due = C.dueSteps(p, plan, today);
        if (due.length) out.push({ kind: 'recover', p, title: `${p.name} · ${due[0].title}`, why: `Recovery plan · ${due.length} step${due.length === 1 ? '' : 's'} left today`, done: false });
        else out.push({ kind: 'recover', p, title: `${p.name} · today’s recovery steps`, why: 'All done for today', done: true });
      }
      if (p.check && p.check.score < 60 && ago(p.check.d) >= 3) out.push({ kind: 'recheck', p, title: `Re-check the ${C.inSentence(p.name)}`, why: `Health ${p.check.score} · run a new health check`, done: false });
      const fDue = C.feedDue(p, mine, g.grow, today), fedNow = newest(mine.filter(l => l.t === 'fertilizer')) === today;
      if (fedNow || (fDue && fDue <= today)) out.push({ kind: 'feed', p, title: `Feed the ${C.inSentence(p.name)}`, why: fedNow ? 'Logged today' : `Feeding due (${C.short(fDue)})`, done: fedNow });
      const pDue = C.potDue(p, mine, g.idr, today), potNow = newest(mine.filter(l => l.t === 'repot')) === today;
      if (potNow || (pDue && pDue <= today)) out.push({ kind: 'pot', p, title: `Check the pot for ${C.inSentence(p.name)}`, why: potNow ? 'Logged today' : `Spring pot check due (${C.short(pDue)})`, done: potNow });
    });
    const order = { recover: -1, water: 0, harvest: 1, feed: 2, pot: 3, recheck: 4 };
    return out.map((t, i) => [t, i]).sort((a, b) => a[0].done - b[0].done || order[a[0].kind] - order[b[0].kind] || a[1] - b[1]).map(x => x[0]);
  };

  /* ---------- feeding and pot checks (matches FeedAndPot.swift) ---------- */
  C.feeding = note => {
    const t = String(note || '').toLowerCase();
    if (t.includes('march to september')) return { kind: 'every', days: 60, restsInWinter: true };
    if (t.includes('every two weeks')) return { kind: 'every', days: 14, restsInWinter: false };
    if (t.includes('once a month')) return { kind: 'every', days: 30, restsInWinter: false };
    if (t.includes('once, at planting')) return { kind: 'onceEarly' };
    return { kind: 'byNeed' };
  };
  C.feedDue = (p, mine, grow, today) => {
    today = today || C.today();
    if (p.check && p.check.score < 60) return null; // struggling plants rest
    const plan = C.feeding(grow && grow.fertilizer);
    if (plan.kind === 'byNeed') return null;
    const planted = p.on || today, fed = newest((mine || []).filter(l => l.t === 'fertilizer'));
    if (plan.kind === 'onceEarly') {
      if (fed) return null;
      const due = C.add(planted, 14), end = C.add(planted, 60);
      return today < end ? due : null;
    }
    const due = C.add(fed || planted, plan.days);
    const day = due > today ? due : today;
    const growing = d => {
      const m = +d.slice(5, 7);
      if (m >= 3 && m <= 9) return true;
      return !plan.restsInWinter && C.since(planted, d) <= 120;
    };
    if (growing(day)) return due;
    const yr = +day.slice(0, 4) + (+day.slice(5, 7) >= 3 ? 1 : 0);
    return `${yr}-03-01`;
  };
  C.inPot = p => {
    const words = new Set(String(p.box || '').toLowerCase().split(/[^a-z]+/).filter(Boolean));
    for (const w of ['pot', 'pots', 'basket', 'box', 'bag', 'planter', 'container', 'tub', 'bucket', 'maceta']) if (words.has(w)) return true;
    return !p.out && !String(p.box || '').trim();
  };
  C.potDue = (p, mine, idr, today) => {
    today = today || C.today();
    const life = String((idr && idr.traits && idr.traits.lifecycle) || '').toLowerCase();
    if (!C.inPot(p) || life.includes('annual')) return null;
    const since = newest((mine || []).filter(l => l.t === 'repot')) || p.on || today;
    const ready = C.add(since, p.g === 'orchid' ? 640 : 270);
    const day = ready > today ? ready : today;
    const m = +day.slice(5, 7);
    if (m >= 3 && m <= 5) return ready;
    const yr = +day.slice(0, 4) + (m >= 3 ? 1 : 0);
    return `${yr}-03-01`;
  };

  /* ---------- light check from photo EXIF camera settings (matches LightCheck.swift) ---------- */
  C.LIGHT_LEVELS = [
    { id: 'veryLow', rank: 0, name: 'Very low light', usual: 'Darker than the lowest level in our sources, which starts at 25 foot-candles.' },
    { id: 'low', rank: 1, name: 'Low light', usual: '25 to 100 foot-candles, like a north-facing window or a room lit by lamps.' },
    { id: 'medium', rank: 2, name: 'Medium to bright light', usual: '100 to 500 foot-candles, like an east- or west-facing window.' },
    { id: 'high', rank: 3, name: 'High light', usual: '500 to 1,000 foot-candles, like a south-facing window.' },
    { id: 'direct', rank: 4, name: 'As strong as direct sun', usual: 'Over 1,000 foot-candles, like a sunny spot with direct sun.' },
  ];
  C.lightLux = (fNumber, seconds, iso, bias) => {
    bias = bias || 0;
    if (!(fNumber > 0 && seconds > 0 && iso > 0 && isFinite(fNumber) && isFinite(seconds) && isFinite(iso) && isFinite(bias) && Math.abs(bias) <= 10)) return null;
    const lx = 250 * fNumber * fNumber / (seconds * iso) * Math.pow(2, bias);
    return isFinite(lx) ? lx : null;
  };
  C.lightLevel = lux => {
    const fc = lux / 10.764;
    if (fc < 25) return C.LIGHT_LEVELS[0];
    if (fc < 100) return C.LIGHT_LEVELS[1];
    if (fc < 500) return C.LIGHT_LEVELS[2];
    if (fc <= 1000) return C.LIGHT_LEVELS[3];
    return C.LIGHT_LEVELS[4];
  };
  C.lightRound = n => {
    if (!isFinite(n) || n < 1) return 0;
    const step = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1));
    return Math.round(Math.min(n, 1000000) / step) * step;
  };
  C.lightWords = lux => {
    const fc = C.lightRound(lux / 10.764), lx = C.lightRound(lux);
    if (fc < 1) return 'Less than 1 foot-candle';
    return `About ${fc.toLocaleString()} foot-candle${fc === 1 ? '' : 's'} (${lx.toLocaleString()} lux)`;
  };
  C.lightNeed = note => {
    const words = new Set(String(note || '').toLowerCase().split(/[^a-z]+/).filter(Boolean));
    const indirect = words.has('indirect') || (words.has('keep') && words.has('out') && words.has('hot') && words.has('sun'));
    if (words.has('low')) return { least: 1, avoidsDirect: indirect, countsHours: false };
    if (indirect && (words.has('medium') || words.has('bright'))) return { least: 2, avoidsDirect: true, countsHours: false };
    if (words.has('bright') && words.has('light') && words.has('direct')) return { least: 3, avoidsDirect: false, countsHours: false };
    if (words.has('sun') || words.has('shade')) return { least: 4, avoidsDirect: false, countsHours: true };
    return null;
  };
  C.lightVerdict = (level, note) => {
    const need = C.lightNeed(note); if (!need || !level) return null;
    if (need.avoidsDirect && level.rank === 4) return 'That is about as strong as direct sun. This plant’s note asks for indirect light, so try a spot a little farther from the window.';
    if (level.rank < need.least) {
      return need.countsHours ? 'That is less than direct sun right now. If you measured in the middle of the day, try a sunnier spot.' : 'That is less than this plant’s note asks for. Try a spot closer to a window.';
    }
    return need.countsHours ? 'That is direct sun right now. This plant’s note counts hours of sun, so check again later in the day.' : 'That fits this plant’s note at this moment.';
  };
  // Reads only EXIF exposure tags (FNumber, ExposureTime, ISO, ExposureBias, Flash) from a JPEG ArrayBuffer. Never decodes or keeps the picture.
  C.readExifLux = buf => {
    const v = new DataView(buf);
    if (v.byteLength < 12 || v.getUint16(0, false) !== 0xFFD8) return { error: 'missing' };
    let off = 2, tiff = -1;
    while (off + 4 <= v.byteLength) {
      const m = v.getUint16(off, false); off += 2;
      if (m === 0xFFDA || m === 0xFFD9) break;
      const len = v.getUint16(off, false);
      if (m === 0xFFE1 && off + 8 <= v.byteLength && v.getUint32(off + 2, false) === 0x45786966 && v.getUint16(off + 6, false) === 0) { tiff = off + 8; break; }
      off += len;
    }
    if (tiff < 0 || tiff + 8 > v.byteLength) return { error: 'missing' };
    const le = v.getUint16(tiff, false) === 0x4949;
    if (!le && v.getUint16(tiff, false) !== 0x4D4D) return { error: 'missing' };
    const u16 = p => v.getUint16(p, le), u32 = p => v.getUint32(p, le), i32 = p => v.getInt32(p, le);
    const ifd0 = tiff + u32(tiff + 4);
    if (ifd0 + 2 > v.byteLength) return { error: 'missing' };
    let exifOff = -1;
    const n0 = u16(ifd0);
    for (let k = 0; k < n0 && ifd0 + 2 + (k + 1) * 12 <= v.byteLength; k++) {
      const e = ifd0 + 2 + k * 12;
      if (u16(e) === 0x8769) { exifOff = tiff + u32(e + 8); break; }
    }
    if (exifOff < 0 || exifOff + 2 > v.byteLength) return { error: 'missing' };
    const n1 = u16(exifOff);
    let fNumber = null, seconds = null, iso = null, bias = 0, flash = 0;
    const readVal = (type, count, valOff) => {
      if (type === 3) return u16(valOff);
      if (type === 4) return u32(valOff);
      if (type === 5) { const p = tiff + u32(valOff); if (p + 8 <= v.byteLength) { const den = u32(p + 4); return den ? u32(p) / den : null; } }
      if (type === 10) { const p = tiff + u32(valOff); if (p + 8 <= v.byteLength) { const den = i32(p + 4); return den ? i32(p) / den : null; } }
      return null;
    };
    for (let k = 0; k < n1 && exifOff + 2 + (k + 1) * 12 <= v.byteLength; k++) {
      const e = exifOff + 2 + k * 12, tag = u16(e), type = u16(e + 2), cnt = u32(e + 4);
      if (tag === 0x829D) fNumber = readVal(type, cnt, e + 8);
      else if (tag === 0x829A) seconds = readVal(type, cnt, e + 8);
      else if (tag === 0x8827) iso = readVal(type, cnt, e + 8);
      else if (tag === 0x9204) { const b = readVal(type, cnt, e + 8); if (b != null) bias = b; }
      else if (tag === 0x9209) { const fl = readVal(type, cnt, e + 8); if (fl != null) flash = fl; }
    }
    if ((flash & 1) === 1) return { error: 'flash' };
    const lux = C.lightLux(fNumber, seconds, iso, bias);
    if (lux == null) return { error: 'missing' };
    return { lux, fNumber, seconds, iso, bias, level: C.lightLevel(lux) };
  };
  C.status = (p, tasks) => {
    const open = tasks.filter(t => t.p === p && !t.done).map(t => t.kind), has = k => open.includes(k);
    if (has('recheck')) return ['Check leaves', 'bad']; if (has('recover')) return ['Recovering', 'bad']; if (has('harvest')) return ['Harvest', '']; if (has('water')) return ['Water', 'warn'];
    if (p.check && p.check.score < 75) return ['Watch', 'warn']; return [p.out ? 'Healthy' : 'Indoors', ''];
  };

  /* ---------- advice from the grower's own log ---------- */
  C.waterAdvice = (p, logs, every, metric, today) => {
    today = today || C.today(); const mine = logs.filter(l => l.p === p.id), from = C.add(today, -7), out = [];
    const rain = mine.filter(l => l.d >= from && l.d <= today).reduce((a, l) => a + (C.reading(l, 'rain', metric) || 0), 0), last = newest(mine.filter(l => l.t === 'water'));
    if (p.out && rain > 0) { out.push(`${rain.toFixed(1)} ${C.unit('rain', metric)} of rain in the last 7 days.`); if (rain >= (metric ? 25 : 1)) out.push('That covers a week’s water; skip watering until the top inch dries.'); }
    if (last) {
      const n = Math.max(0, C.since(last, today)), ago = n ? `${n} day${n === 1 ? '' : 's'} ago` : 'today';
      out.push(n >= every ? `Last watered ${ago}; it’s due now if the soil is dry an inch down.` : `Last watered ${ago}; next in about ${every - n} day${every - n === 1 ? '' : 's'}.`);
    } else out.push('Watering hasn’t been logged yet. Log each watering so BloomLore can track the schedule.');
    return out.join(' ');
  };
  C.lightAdvice = (p, logs, need, metric, today) => {
    today = today || C.today(); const from = C.add(today, -30), sun = logs.filter(l => l.p === p.id && l.d >= from).map(l => C.reading(l, 'sun', metric)).filter(n => n !== null);
    if (!sun.length) return 'Log sun hours to compare its light with what it needs.';
    const avg = sun.reduce((a, b) => a + b, 0) / sun.length, t = avg.toFixed(1); if (!need) return `Averaging ${t} hours of sun a day.`;
    const least = parseFloat(need) || 6, low = need.toLowerCase();
    return avg < least - 0.5 ? `Averaging ${t} hours of sun a day; it wants ${low}. Move it somewhere brighter if you can.` : `Averaging ${t} hours of sun a day, which meets its need (${low}).`;
  };
  // Totals by day for the last 30 days.
  C.daily = (logs, key, metric, today) => { today = today || C.today(); const out = {}; logs.forEach(l => { if (l.d < C.add(today, -30) || l.d > today) return; const n = C.reading(l, key, metric); if (n !== null) out[l.d] = (out[l.d] || 0) + n; }); return out; };

  /* ---------- places ---------- */
  C.stateCode = (F, place) => {
    const parts = String(place || '').split(',').map(x => x.trim()).filter(Boolean).reverse();
    for (const part of parts) { const up = part.toUpperCase(), w = up.split(' ')[0]; if (F.stateCities[up]) return up; if (F.stateCities[w] && up.length <= 8) return w; const c = F.stateNames[part.toLowerCase()]; if (c) return c; }
    return '';
  };
  C.cities = (F, place) => {
    const own = String(place || '').split(',')[0].trim(), code = C.stateCode(F, place); if (!code) return own ? [String(place).trim()] : [];
    const list = (F.stateCities[code] || []).slice(), full = own && !F.stateNames[own.toLowerCase()] && own.toUpperCase() !== code ? `${own}, ${code}` : '';
    if (!full) return list; return [full, ...list.filter(x => x.toLowerCase() !== full.toLowerCase())];
  };

  /* ---------- CSV or JSON from a soil probe, weather station or your own program ---------- */
  const ALIAS = { date: 't', time: 't', timestamp: 't', day: 't', t: 't', type: 'type', water: 'water', watered: 'water', watering: 'water', sun: 'sun', sunhours: 'sun', directsun: 'sun', sunlight: 'sun', rain: 'rain', rainfall: 'rain', precip: 'rain', precipitation: 'rain', temphigh: 'tempHigh', high: 'tempHigh', tmax: 'tempHigh', temp: 'tempHigh', temperature: 'tempHigh', templow: 'tempLow', low: 'tempLow', tmin: 'tempLow', humidity: 'humidity', rh: 'humidity', ph: 'ph', soilph: 'ph', moisture: 'moisture', soilmoisture: 'moisture', n: 'n', nitrogen: 'n', p: 'p', phosphorus: 'p', k: 'k', potassium: 'k', ec: 'ec', soiltemp: 'soilTemp', product: 'product', target: 'target', amount: 'amount', conditions: 'conditions', notes: 'notes', note: 'notes' };
  C.csv = text => {
    const rows = []; let row = [], field = '', quoted = false; text = text.replace(/\r\n?/g, '\n'); if (!text.endsWith('\n')) text += '\n';
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) { if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false; } else field += c; }
      else if (c === '"') quoted = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n') { row.push(field); field = ''; if (row.some(x => x.trim())) rows.push(row); row = []; }
      else field += c;
    }
    if (row.length || field.trim()) { row.push(field.replace(/\n$/, '')); if (row.some(x => x.trim())) rows.push(row); }
    if (!rows.length) return []; const head = rows[0].map(x => x.trim());
    return rows.slice(1).map(r => Object.fromEntries(head.map((h, i) => [h, i < r.length ? r[i].trim() : '']).filter(x => x[0])));
  };
  C.anyDay = s => {
    s = String(s || '').trim(); let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s) || /^(\d{4})-(\d{2})-(\d{2})[T ]\d{1,2}:\d{2}(:\d{2})?$/.exec(s), d;
    if (m) d = `${m[1]}-${two(m[2])}-${two(m[3])}`;
    else if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})( .*)?$/.exec(s))) d = `${m[3].length === 2 ? '20' + m[3] : m[3]}-${two(m[1])}-${two(m[2])}`;
    else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/.test(s)) { const x = new Date(s); if (!isNaN(x)) d = C.ymd(x); }
    return C.isDay(d) ? d : '';
  };
  C.importRows = text => {
    text = String(text).replace(/^\uFEFF/, ''); let recs = [];
    if (/^\s*[[{]/.test(text)) {
      let j; try { j = JSON.parse(text); } catch (e) { return []; }
      const items = Array.isArray(j) ? j : ['logs', 'data', 'entries'].map(k => j[k]).find(x => Array.isArray(x) && x.length) || [j];
      const plain = v => typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';
      recs = items.filter(x => x && typeof x === 'object').map(x => { const o = {}; Object.entries(x).forEach(([k, v]) => { if (k !== 'v' && plain(v)) o[k] = String(v); }); if (x.v && typeof x.v === 'object') Object.entries(x.v).forEach(([k, v]) => { if (plain(v)) o[k] = String(v); }); return o; });
    } else recs = C.csv(text);
    return recs.map(rec => {
      const v = {}, notes = []; let d = '', type = '';
      Object.entries(rec).forEach(([raw, val]) => {
        if (!val) return; const simple = raw.toLowerCase().replace(/[^\p{L}]/gu, ''), key = Object.prototype.hasOwnProperty.call(ALIAS, simple) ? ALIAS[simple] : '';
        if (key === 't') d = C.anyDay(val) || d; else if (key === 'type') type = val.toLowerCase(); else if (key === 'notes') notes.push(val); else if (key) v[key] = val; else if (raw !== 'src' && raw !== 'id') notes.push(`${raw}=${val}`);
      });
      if (!d) return null;
      if (!Object.prototype.hasOwnProperty.call(C.TYPES, type)) {
        const has = (...ks) => ks.some(k => k in v);
        type = has('ph', 'moisture', 'n', 'p', 'k', 'ec', 'soilTemp') ? 'soil' : has('tempHigh', 'tempLow', 'humidity', 'conditions') || (has('sun') && has('rain')) ? 'weather' : has('sun') ? 'sun' : has('rain') ? 'rain' : has('water') ? 'water' : 'observation';
      }
      return { d, t: type, v, n: notes.join('; ') };
    }).filter(Boolean);
  };

  /* ---------- references ---------- */
  C.refs = x => ((x && x.refs) || []).filter(r => r && r.title && /^https?:\/\//.test(r.url || ''));
  C.refsOf = (...list) => { const out = []; list.flat().forEach(x => C.refs(x).forEach(r => { if (!out.some(o => o.url === r.url && o.title === r.title)) out.push(r); })); return out; };
  C.fixPage = r => 'https://brunchlore.com/fix/#' + encodeURIComponent(r.url);

  /* ---------- the full report, as text ---------- */
  C.report = (p, g, logs, F, metric, today) => {
    today = today || C.today(); const out = [], add = s => { if (s) out.push(s); }, list = a => (a || []).forEach(x => out.push('• ' + x)), words = (...a) => a.filter(Boolean).join(' ');
    const line = (label, ...parts) => { const t = parts.filter(Boolean).join('; '); if (t) out.push(`${label}: ${t}`); };
    const s = g ? g.sections : {}, id = s.idr || {}, mine = logs.filter(l => l.p === p.id).slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
    add(`BLOOMLORE PLANT REPORT · ${C.date(today).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}`);
    const sci = p.sci || (g && g.scientific); add(`${p.name}${sci ? ` (${sci})` : ''}`);
    add([id.family, p.out ? 'Outdoors' : 'Indoors', p.box, p.loc, p.on && `planted ${C.long(p.on)}`].filter(Boolean).join(' · ')); add(p.notes && `Notes: ${p.notes}`);
    if (p.check) { const h = C.health(F.symptoms, p.check); add(`\nHEALTH: ${p.check.score}/100 (${C.grade(p.check.score)})`); add(h.summary); h.dx.forEach(d => add(`• ${d.cause} (${d.likelihood}): ${d.symptom}. Fix: ${d.fix}`)); if (h.urgent.length) { add('Path to optimal health:'); list(h.urgent); } }
    if (s.grow) {
      const r = s.grow, pr = r.projection || {}, hv = r.harvest || {}; add('\nCARE PLAN');
      line('Water', r.water.amount, r.water.frequency, C.waterAdvice(p, logs, r.water.intervalDays || 3, metric, today)); line('Light', r.light.hours, C.lightAdvice(p, logs, r.light.hours, metric, today)); line('Soil', r.soil.ph && `pH ${r.soil.ph}`, r.soil.texture); line('Feeding', r.fertilizer);
      if ((r.maximize || []).length) { add('Grow it well:'); list(r.maximize); }
      if (pr.maxHeight) add(`Projection: up to ${pr.maxHeight} ${pr.unit || ''} tall by day ${pr.daysToMaturity}. (BloomLore’s own estimate)`);
      line('First harvest', hv.firstDay && `about day ${hv.firstDay} (BloomLore’s own estimate)`, hv.window); line('Companions', (r.companions.good || []).map(c => c.plant).join(', '));
      (r.pests || []).forEach(x => add(`Pest: ${x.pest}. ${[...(x.natural || []), ...(x.companions || [])].join('; ')}`));
    }
    if (s.chem) {
      const c = s.chem, sf = c.safety || {}; if ((c.compounds || []).length) add('\nCHEMISTRY'); (c.compounds || []).forEach(x => add(`• ${x.name}${x.class ? ` (${x.class})` : ''}: ${x.activity || ''}`));
      if ((c.medicinal || []).length) add('\nMEDICINAL PROPERTIES'); (c.medicinal || []).forEach(m => add(`• ${m.use} [${m.evidence}]: ${words(m.prep && stop(m.prep), m.notes)}`)); add('Safety: ' + words(sf.contraindications, sf.interactions, sf.toxicity, sf.pregnancy && 'Pregnancy: ' + sf.pregnancy));
    }
    if (s.hist) { add('\nMEDICINAL HISTORY'); add(s.hist.overview); (s.hist.entries || []).forEach(e => { const at = [e.region, e.era].filter(Boolean).join(', '); add(`• ${words(e.people, at && `(${at})`)}: ${words(e.use, e.prep, e.source && `Source: ${e.source}`)}`); }); }
    if (mine.length) { add(`\nCARE LOG (${mine.length} entr${mine.length === 1 ? 'y' : 'ies'})`); mine.forEach(l => add([`${C.long(l.d)} ${C.label(l.t)}`, C.values(l, metric), l.n].filter(Boolean).join(' | '))); }
    if (s.market) {
      const m = s.market; add('\nHARVEST, PRESERVATION & SALE'); line('Harvest', m.harvest && m.harvest.bestTime, m.harvest && m.harvest.method, m.harvest && m.harvest.post); line('Preserve', ...(m.preserve || []).map(x => x.method)); line('Package', ...(m.package || []).map(x => x.format));
      add('Rules: ' + words(m.regulations.summary, m.regulations.cottage)); line('Target cuisines', (m.demand.cuisines || []).map(c => c.cuisine).join(', ')); line('Cities', C.cities(F, p.loc).join('; '));
    }
    const refs = C.refsOf(...Object.values(s)); if (refs.length) { add('\nREFERENCES'); list(refs.map(r => `${stop(r.title)} ${stop(r.publisher)} ${r.url}`)); }
    add('\nFor information only; not medical advice.'); return out.join('\n');
  };

  /* ---------- Mimi vs. the Garden: the same plant for everyone each day, in the app and here ---------- */
  C.riddleNo = today => C.since('2026-12-18', today || C.today()) + 1;
  C.riddlePlant = (plants, no) => { const all = plants.slice().sort((a, b) => a.id < b.id ? -1 : 1); return all[((no * 37) % all.length + all.length) % all.length]; };
  const KIND = { herb: 'an herb', medicinal: 'a medicinal plant', vegetable: 'a vegetable', fruit: 'a fruit', flower: 'a flower', houseplant: 'a houseplant', succulent: 'a succulent' };
  const safe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  C.mask = (text, p) => {
    let t = String(text); [p.common, ...p.aliases].flatMap(x => x.split(' ')).filter(w => w.length > 3).forEach(w => { t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${safe(w.length > 4 ? w.slice(0, -1) : w)}[\\p{L}\\p{N}]*`, 'giu'), '___'); });
    p.common.split(' ').filter(w => /^\p{L}{3}$/u.test(w)).forEach(w => { t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${w}s?(?![\\p{L}\\p{N}])`, 'giu'), '___'); }); return t;
  };
  // Works from the light list: family, range, tip and category.
  C.clues = p => { const n = p.common.split(' ').length; return [`Its family: ${C.mask(p.family || 'a flowering plant family', p)}.`, `Where it first grew wild: ${C.mask(p.range || 'a faraway place', p)}.`, `A growing tip: “${C.mask(p.tip || '', p)}”`, `It’s ${KIND[p.category] || 'a plant'} and its name starts with “${p.common[0]}”, ${n === 1 ? 'one word' : n + ' words'}.`, 'Here’s its picture.']; };

  /* ---------- Ask: finds the notes that fit a question, on this device ---------- */
  const SMALL = new Set('a about after come came often today all also am an and any are as at be because been before best but by can could did do doe does each for from get give go goe had ha have he her here him hi how i if in into is it its just know let like look made make many may me mean more most much my need of on or our out please say she should so some tell than that the their them then there these they thi those to up us use wa want was we were what when where which who why will with would you your explain happen thing kind'.split(' '));
  const base = w => {
    if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y'; if (w.length > 4 && w.endsWith('ves')) return w.slice(0, -3) + 'f'; if (w.length > 4 && /(ch|sh|ss|x)es$/.test(w)) return w.slice(0, -2);
    if (w.length > 2 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
    const full = w.length; if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3); else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
    if (w.length === 3 && full > 3 && /^[^aeiou][aeiou][^aeiouwxy]$/.test(w)) return w + 'e'; if (w.length > 4 && w.endsWith('e')) w = w.slice(0, -1); return w;
  };
  C.words = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]s?\b/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(base).filter(w => !SMALL.has(w) && (w.length > 1 || /\d/.test(w)));
  C.passages = (title, text, source, refs, link) => { const parts = []; let part = ''; (text.replace(/(?<!\.)\.\.(?!\.)/g, '.').match(/[^.!?]+[.!?]*\s*/g) || []).forEach(s => { if (part && part.length + s.length > 650) { parts.push(part); part = ''; } part += s; }); parts.push(part); return parts.map(x => x.trim()).filter(Boolean).map(x => ({ title, text: x, source, refs: refs || [], link })); };
  C.finder = notes => {
    const seen = {}, entries = notes.map((note, at) => { const t = C.words(note.title), all = t.concat(C.words(note.text)), counts = {}; all.forEach(w => { counts[w] = (Object.prototype.hasOwnProperty.call(counts, w) ? counts[w] : 0) + 1; }); Object.keys(counts).forEach(w => { seen['_' + w] = (seen['_' + w] || 0) + 1; }); return { note, at, title: new Set(t), counts, size: all.length }; });
    const usual = Math.max(1, entries.reduce((a, e) => a + e.size, 0) / Math.max(1, entries.length)), rare = w => seen['_' + w] ? Math.log(1 + entries.length / seen['_' + w]) : 0, unknown = Math.log(1 + entries.length);
    return (question, opt) => {
      const { most = 4, share = .4, floor = .45 } = opt || {}, asked = [...new Set(C.words(question))]; if (!asked.length) return [];
      const whole = asked.reduce((a, w) => a + (rare(w) || unknown), 0);
      const scored = entries.map(e => { let score = 0, got = 0; asked.forEach(w => { const n = Object.prototype.hasOwnProperty.call(e.counts, w) ? e.counts[w] : 0; if (!n) return; const r = rare(w); got += r; score += r * n * 2.2 / (n + .3 + .9 * e.size / usual); if (e.title.has(w)) score += r * 1.5; }); return got >= whole * share && score ? { e, score } : null; }).filter(Boolean).sort((a, b) => b.score - a.score || a.e.at - b.e.at);
      if (!scored.length) return []; const found = scored.slice(0, most).filter(x => x.score >= scored[0].score * floor).map(x => x.e), titles = [...new Set(found.map(e => e.note.title))];
      return titles.flatMap(t => found.filter(e => e.note.title === t).sort((a, b) => a.at - b.at).map(e => e.note));
    };
  };
  // The guide's notes on plants as medicine are left out on purpose.
  C.notes = (F, L) => {
    const out = [];
    F.symptoms.forEach(s => s.causes.forEach(c => out.push({ title: `${s.question}: ${c.cause}`, text: `Likelihood: ${c.likelihood || 'possible'}. ${c.evidence || ''} What to do: ${c.fix || ''}`, source: 'BloomLore plant health check', refs: C.refs(c), link: '#/health' })));
    F.plants.forEach(p => {
      const g = p.sections.grow, src = `BloomLore plant guide, ${p.scientific}`, care = C.refs(g), w = g.water, l = g.light, so = g.soil, t = g.temperature || {}, h = g.harvest, co = g.companions, link = `#/plant/${p.id}/care`;
      const add = (part, pieces, refs) => out.push(...C.passages(`${p.common}: ${part}`, pieces.filter(Boolean).map(stop).join(' '), src, refs, link));
      add('water', [w.amount, w.frequency, w.method, w.signsOver && `Too much water: ${w.signsOver}`, w.signsUnder && `Too little water: ${w.signsUnder}`], care);
      add('light, soil and temperature', [l.type, l.hours && `Light: ${l.hours}`, so.texture, so.ph && `Soil pH: ${so.ph}`, so.amendments, t.ideal && `Best temperature: ${t.ideal}`, t.min && `Lowest temperature: ${t.min}`], care);
      add('feeding, pruning and growing more', [g.fertilizer, g.pruning, ...(g.maximize || [])], care);
      add('harvest', [h.window, h.signs, h.method, h.frequency && `How often, BloomLore’s own estimate: ${h.frequency}`], care);
      add('companion plants, what grows well with it', [...co.good.map(c => `Good: ${c.plant}, ${c.why}`), ...co.avoid.map(c => `Keep apart: ${c.plant}, ${c.why}`)], C.refsOf(co.good, co.avoid));
      (g.pests || []).forEach(x => add(`pests, ${x.pest}`, [x.signs && `Signs: ${x.signs}`, (x.natural || []).length && `Help: ${x.natural.join('; ')}`], C.refs(x)));
    });
    const from = 'BloomLore’s lore';
    L.botanists.forEach(b => out.push(...C.passages(`${b.name}, ${b.years}`, `${stop(b.headline)} ${b.story} ${b.legacy}`, from, C.refs(b), '#/lore/botanists/' + b.id)));
    L.pollination.forEach(x => out.push(...C.passages(x.title, x.paragraphs.join(' '), from, C.refs(x), '#/lore/pollination/' + x.id)));
    L.origins.forEach(o => out.push(...C.passages(`Where ${o.name} comes from`, (o.place ? `${o.place}. ` : '') + o.story, from, C.refs(o), '#/lore/origins/' + o.id)));
    L.why.forEach(x => out.push(...C.passages(x.title, `${x.body} ${(x.examples || []).join('. ')}`, from, C.refs(x), '#/lore/why/' + x.id)));
    return out;
  };
  const HEALTH = new Set(C.words('poison poisonous toxic venom venomous bite bitten sting stung medicine medicinal medical dose pregnant allergy allergic rash edible symptom cure swallow'));
  C.askTip = q => {
    if (['kill myself', 'suicid', 'hurt myself', 'want to die', 'end my life'].some(x => q.toLowerCase().replace(/’/g, "'").includes(x))) return { urgent: true, text: 'You matter, and you do not have to handle this alone. In the United States, call or text 988 any time. In danger right now, call 911. Tell a person you trust today.' };
    return C.words(q).some(w => HEALTH.has(w)) ? { text: 'These notes are for learning, not medical advice. In the United States, Poison Control is free at 1-800-222-1222. In an emergency, call 911.' } : null;
  };

  /* ---------- garden badges: the app's 11, kept in this browser ---------- */
  C.badges = (plants, logs, seen) => {
    const own = logs.filter(l => !/^auto/.test(l.s || '')), days = [...new Set(own.filter(l => l.t === 'water').map(l => l.d))].sort(); let best = 0, run = 0, last = '';
    days.forEach(d => { run = last && C.since(last, d) === 1 ? run + 1 : 1; best = Math.max(best, run); last = d; });
    const picks = own.filter(l => l.t === 'harvest').length, seasons = new Set(own.map(l => Math.floor((+l.d.slice(5, 7) % 12) / 3))).size;
    return { streak: best, harvests: picks, list: [
      ['first_plant', 'First plant', 'Add a plant to your garden', plants.length >= 1], ['ten_plants', 'Ten growing', 'Have 10 plants in your garden', plants.length >= 10], ['first_water', 'First drink', 'Log a watering', days.length > 0], ['green_thumb', 'Green thumb', 'Water 7 days in a row', best >= 7],
      ['first_harvest', 'First harvest', 'Log a harvest', picks >= 1], ['harvest_25', 'Full basket', 'Log 25 harvests', picks >= 25], ['pest_patrol', 'Pest patrol', 'Log a pest treatment', own.some(l => l.t === 'pest')], ['four_seasons', 'Four seasons', 'Log something in every season', seasons >= 4],
      ['gallery_explorer', 'Gallery explorer', 'Open 50 plants in the gallery', (seen.gallery || []).length >= 50], ['botanist_reader', 'Botanist reader', 'Read about 10 botanists', (seen.botanists || []).length >= 10], ['try_new', 'Something new', 'Add a plant from Try growing', !!seen.tried]] };
  };

  /* ---------- a calendar file: phones can remind you even when this page is closed ---------- */
  C.calendar = (plants, logs, guide, metric, today) => {
    today = today || C.today(); const clean = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), day = d => d.replace(/-/g, ''), ev = [], stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const fold = s => { const out = []; let line = ''; for (const c of s) { if (new TextEncoder().encode(line + c).length > 73) { out.push(line); line = ' '; } line += c; } return [...out, line].join('\r\n'); };
    const add = (uid, d, title, text, rule) => ev.push('BEGIN:VEVENT', `UID:${uid}@bloomlore.brunchlore.com`, `DTSTAMP:${stamp}`, `DTSTART:${day(d)}T080000`, `DTEND:${day(d)}T081500`, ...(rule ? [rule] : []), `SUMMARY:${clean(title)}`, `DESCRIPTION:${clean(text)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${clean(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    plants.forEach(p => {
      const g = guide(p) || {}, mine = logs.filter(l => l.p === p.id), every = g.water || 3, last = newest(mine.filter(l => l.t === 'water')); let next = last ? C.add(last, every) : C.add(today, 1); if (next <= today) next = C.add(today, 1);
      add(`water-${p.id}`, next, `Water the ${C.inSentence(p.name)}`, 'Check the soil an inch down first.', `RRULE:FREQ=DAILY;INTERVAL=${every};COUNT=${Math.ceil(90 / every)}`);
      if (g.harvest && p.on && C.add(p.on, g.harvest) > today) add(`harvest-${p.id}`, C.add(p.on, g.harvest), `Harvest time: ${p.name}`, 'Its harvest window opens about now. BloomLore’s own estimate.');
      const fDue = C.feedDue(p, mine, g.grow, today);
      if (fDue) add(`feed-${p.id}`, fDue <= today ? C.add(today, 1) : fDue, `Feed the ${C.inSentence(p.name)}`, (g.grow && g.grow.fertilizer) || 'Check feeding notes in BloomLore.');
      const pDue = C.potDue(p, mine, g.idr, today);
      if (pDue) add(`pot-${p.id}`, pDue <= today ? C.add(today, 1) : pDue, `Check the pot: ${p.name}`, 'Look for roots at the drainage holes or a plant that wilts soon after watering.');
    });
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BrunchLore//BloomLore//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  };

  /* ---------- what is saved ----------
     Before this version the garden was a list of guide ids (bl.garden) and entries were {d, p, t, n} (bl.logs).
     Both are read once, turned into the new shape, and left where they are. */
  const ID = /^[\w-]{1,60}$/, txt = (v, n) => typeof v === 'string' ? v.slice(0, n || 2000) : '';
  C.cleanPlant = p => {
    if (!p || typeof p !== 'object' || !ID.test(p.id || '')) return null;
    const c = p.check && typeof p.check === 'object' && isFinite(p.check.score) && C.isDay(p.check.d) ? { d: p.check.d, score: Math.min(100, Math.max(5, Math.round(+p.check.score))), signs: (Array.isArray(p.check.signs) ? p.check.signs : []).filter(x => typeof x === 'string'), pests: !!p.check.pests, note: txt(p.check.note) } : null;
    return { id: p.id, g: ID.test(p.g || '') ? p.g : '', name: txt(p.name, 120).trim() || 'New plant', sci: txt(p.sci, 200), out: p.out !== false, loc: txt(p.loc, 200), on: C.isDay(p.on) ? p.on : '', box: txt(p.box, 200), notes: txt(p.notes, 5000), at: +p.at || 0, pic: p.pic ? 1 : 0, check: c, done: (Array.isArray(p.done) ? p.done : []).filter(x => typeof x === 'string'), past: (Array.isArray(p.past) ? p.past : []).filter(x => x && C.isDay(x.d) && isFinite(x.s)).map(x => ({ d: x.d, s: +x.s })).slice(-60) };
  };
  C.cleanLog = l => {
    if (!l || typeof l !== 'object' || !C.isDay(l.d) || !ID.test(l.p || '')) return null; const v = {};
    if (l.v && typeof l.v === 'object') Object.entries(l.v).forEach(([k, x]) => { if (/^\w{1,20}$/.test(k) && (typeof x === 'string' || typeof x === 'number')) v[k] = String(x).slice(0, 300); });
    const o = { i: ID.test(l.i || '') ? l.i : C.uid('l'), d: l.d, p: l.p, t: Object.prototype.hasOwnProperty.call(C.TYPES, l.t) ? l.t : 'observation' }; if (Object.keys(v).length) o.v = v; if (l.n) o.n = txt(String(l.n), 5000); if (l.s) o.s = txt(l.s, 200); if (l.u === 'm') o.u = 'm'; return o;
  };
  let tick = 0; C.uid = k => k + Date.now().toString(36) + (tick++ % 1296).toString(36) + Math.random().toString(36).slice(2, 6);
  C.migrate = (garden, logs, byId) => {
    const L2 = (Array.isArray(logs) ? logs : []).map((l, i) => C.cleanLog(Object.assign({}, l, { i: 'old' + i }))).filter(Boolean);
    const P2 = [...new Set((Array.isArray(garden) ? garden : []).filter(x => ID.test(x || '')))].map((id, i) => { const g = byId(id); return C.cleanPlant({ id, g: g ? id : '', name: g ? g.common : id, sci: g ? g.scientific : '', out: !g || !/houseplant|succulent/.test(g.category), at: i + 1 }); });
    return { plants: P2, logs: L2 };
  };
  C.byDay = (a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0;
  // Adds what a backup has and this browser doesn't. It never removes or replaces anything.
  C.merge = (now, back) => {
    const plants = now.plants.slice(), logs = now.logs.slice(), have = new Set(plants.map(p => p.id)), seen = new Set(logs.map(l => l.i)), same = new Set(logs.map(l => JSON.stringify([l.d, l.p, l.t, l.v || {}, l.n || '']))); let np = 0, nl = 0; const added = [];
    (Array.isArray(back.plants) ? back.plants : []).map(C.cleanPlant).filter(Boolean).forEach(p => { if (have.has(p.id)) return; have.add(p.id); plants.push(p); added.push(p.id); np++; });
    (Array.isArray(back.logs) ? back.logs : []).map(C.cleanLog).filter(Boolean).forEach(l => { const k = JSON.stringify([l.d, l.p, l.t, l.v || {}, l.n || '']); if (seen.has(l.i) || same.has(k)) return; seen.add(l.i); logs.push(l); nl++; });
    logs.sort(C.byDay); return { plants, logs, np, nl, added };
  };
  if (typeof module === 'object' && module.exports) module.exports = C; else root.BloomCore = C;
})(this);
