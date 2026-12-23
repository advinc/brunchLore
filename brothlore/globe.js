// The globe on the World page: drag to spin, tap a bright country to pick it. The map is Natural Earth (public domain), kept in globe.json.
(async () => {
  const $ = id => document.getElementById(id), box = $('globe'), ball = $('ball'), pin = $('pin'), say = $('gsay'), pick = $('pick'), go = $('go');
  const map = await (await fetch('globe.json?v=1')).json(), c = ball.getContext('2d'), D = Math.PI / 180, calm = matchMedia('(prefers-reduced-motion:reduce)');
  const places = new Map([...document.querySelectorAll('.pop.place')].map(p => [p.id, { id: p.id, flag: p.dataset.flag, nation: p.dataset.title, name: p.dataset.name, by: p.dataset.by.split(': ').pop(), on: 'on' in p.dataset, photo: p.dataset.photo, dish: p.dataset.dish, tint: +p.dataset.tint }]));
  const byFlag = new Map([...places.values()].filter(p => p.flag).map(p => [p.flag, p]));
  const tints = ['#e9b04a', '#d9774e', '#9fb15c', '#c9605a', '#e08f3c', '#6fa58c'];
  const unit = (x, y) => { x *= D; y *= D; const k = Math.cos(y); return [k * Math.sin(x), Math.sin(y), k * Math.cos(x)]; };
  const lands = map.land.flatMap(([flag, ...rings]) => rings.map(r => {
    const deg = [], pts = []; let x = 0, y = 0;
    for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; deg.push([x / 10, y / 10]); pts.push(unit(x / 10, y / 10)); }
    return { flag, deg, pts };
  }));
  const dots = map.dots.map(([flag, x, y]) => ({ flag, p: unit(x, y) }));
  const lines = []; for (let x = -180; x < 180; x += 30) lines.push(Array.from({ length: 33 }, (_, i) => unit(x, -80 + i * 5))); for (let y = -60; y <= 60; y += 30) lines.push(Array.from({ length: 73 }, (_, i) => unit(-180 + i * 5, y)));
  let R = 0, W = 0, dpr = 1, lon = 10, lat = 18, zoom = 1, vx = 0, chosen = null, fly = null, held = false, idle = !calm.matches, last = 0, frame = 0;

  const size = () => { W = ball.clientWidth; if (!W) return; dpr = Math.min(2, devicePixelRatio || 1); ball.width = ball.height = W * dpr; R = W / 2 - 4; draw(); };
  const turner = () => { const a = Math.sin(lon * D), b = Math.cos(lon * D), s = Math.sin(lat * D), k = Math.cos(lat * D), Z = R * zoom, m = W / 2; return p => { const x = p[0] * b - p[2] * a, z = p[2] * b + p[0] * a; return [m + Z * x, m - Z * (p[1] * k - z * s), p[1] * s + z * k]; }; };
  function draw() {
    if (!W) return;
    const turn = turner(), m = W / 2, Z = R * zoom;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, W); c.save(); c.beginPath(); c.arc(m, m, R, 0, 7); c.clip();
    const sea = c.createRadialGradient(m - R * .35, m - R * .4, R * .1, m, m, R * 1.05); sea.addColorStop(0, '#2f6272'); sea.addColorStop(1, '#0c222b'); c.fillStyle = sea; c.fillRect(0, 0, W, W);
    c.strokeStyle = 'rgba(255,255,255,.09)'; c.lineWidth = 1; c.beginPath();
    for (const l of lines) { let pen = false; for (const p of l) { const q = turn(p); if (q[2] < 0) { pen = false; continue; } pen ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); pen = true; } }
    c.stroke(); c.lineJoin = 'round';
    for (const l of lands) {
      const pl = byFlag.get(l.flag), on = pl && pl.on; let seen = false; const q = l.pts.map(p => { const t = turn(p); if (t[2] >= 0) seen = true; return t; });
      if (!seen) continue;
      c.beginPath();
      q.forEach((t, i) => { let [x, y, z] = t; if (z < 0) { const dx = x - m, dy = y - m, h = Math.hypot(dx, dy) || 1; x = m + dx / h * Z; y = m + dy / h * Z; } i ? c.lineTo(x, y) : c.moveTo(x, y); });
      c.closePath(); c.fillStyle = pl && pl === chosen ? '#fff1d6' : on ? tints[pl.tint % 6] : '#4a4236'; c.fill();
      c.strokeStyle = on ? 'rgba(20,10,4,.55)' : '#2e2a23'; c.lineWidth = pl && pl === chosen ? 2.2 : on ? 1 : .8; c.stroke();
    }
    for (const d of dots) { const pl = byFlag.get(d.flag); if (!pl.on && zoom < 2) continue; const t = turn(d.p); if (t[2] < .05) continue; c.beginPath(); c.arc(t[0], t[1], pl.on ? 4.2 : 2.6, 0, 7); c.fillStyle = pl === chosen ? '#fff1d6' : pl.on ? tints[pl.tint % 6] : '#4a4236'; c.fill(); c.strokeStyle = pl.on ? '#1a0e06' : '#2e2a23'; c.lineWidth = 1.2; c.stroke(); }
    const dusk = c.createRadialGradient(m - R * .4, m - R * .45, R * .2, m, m, R); dusk.addColorStop(0, 'rgba(255,236,200,.20)'); dusk.addColorStop(.45, 'rgba(0,0,0,0)'); dusk.addColorStop(1, 'rgba(8,3,0,.62)'); c.fillStyle = dusk; c.fillRect(0, 0, W, W); c.restore(); c.beginPath(); c.arc(m, m, R, 0, 7); c.strokeStyle = 'rgba(255,214,160,.28)'; c.lineWidth = 1.5; c.stroke();
    const at = chosen && map.at[chosen.flag];
    if (at) { const t = turn(unit(...at)), out = Math.hypot(t[0] - m, t[1] - m) > R; pin.hidden = t[2] < .05 || out; pin.style.transform = `translate(${t[0]}px,${t[1]}px)`; } else pin.hidden = true;
  }
  function tick(now) {
    frame = 0; const dt = Math.min(50, now - last || 16); last = now;
    if (fly) { fly.t = Math.min(1, fly.t + dt / fly.ms); const e = 1 - (1 - fly.t) ** 3; lon = fly.lon + fly.dx * e; lat = fly.lat + fly.dy * e; if (fly.t === 1) fly = null; }
    else if (!held && Math.abs(vx) > .002) { lon += vx * dt; vx *= .95; }
    else if (idle && !held) lon += dt * .006;
    draw(); if (fly || held || Math.abs(vx) > .002 || idle) wake();
  }
  const wake = () => { if (!frame && ball.offsetParent && !document.hidden) frame = requestAnimationFrame(tick); };
  let spun = 0, picked = 0, dug = 0;
  const line = (kind, n) => { const all = say.dataset[kind].split('|'); return all[n % all.length]; };
  function choose(p, turns = 0) {
    idle = false; vx = 0; chosen = p; pick.value = p.id; const at = map.at[p.flag];
    if (at) { const dx = ((at[0] - lon) % 360 + 540) % 360 - 180 + 360 * turns, dy = Math.max(-60, Math.min(60, at[1])) - lat; fly = { t: 0, ms: calm.matches ? 1 : 500 + turns * 900, lon, lat, dx, dy }; }
    pin.querySelector('img').src = p.flag ? 'flags/' + p.flag + '.webp' : ''; pin.href = '#' + p.id;
    say.textContent = p.name + '. ' + p.by + '. ' + (turns && ++spun % 4 === 0 ? line('spins', spun / 4 - 1) : line('chosen', picked++)); go.hidden = false; go.href = '#' + p.id; go.lastChild.textContent = p.dish ? p.dish : 'Cook ' + p.nation; go.firstChild.hidden = !p.photo; if (p.photo) go.firstChild.src = p.photo; wake();
  }
  function tap(e) {
    const r = ball.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, m = W / 2, turn = turner(); if (Math.hypot(x - m, y - m) > R) return;
    let near = null, far = 17; for (const d of dots) { const p = byFlag.get(d.flag); if (!p.on) continue; const t = turn(d.p), h = Math.hypot(t[0] - x, t[1] - y); if (t[2] > 0 && h < far) { far = h; near = p; } }
    const a = (x - m) / (R * zoom), b = (m - y) / (R * zoom), z = Math.sqrt(Math.max(0, 1 - a * a - b * b)), s = Math.sin(lat * D), k = Math.cos(lat * D), Y = b * k + z * s, Q = z * k - b * s;
    const la = Math.asin(Y) / D, lo = (Math.atan2(a, Q) / D + lon + 540) % 360, X = (lo + 360) % 360 - 180;
    const hit = lands.find(l => { let on = false; const g = l.deg; for (let i = 0, j = g.length - 1; i < g.length; j = i++) if ((g[i][1] > la) !== (g[j][1] > la) && X < (g[j][0] - g[i][0]) * (la - g[i][1]) / (g[j][1] - g[i][1]) + g[i][0]) on = !on; return on; });
    const land = hit && byFlag.get(hit.flag), p = near && far < 8 ? near : land && land.on ? land : near;
    if (p) choose(p); else if (land) say.textContent = line('dig', dug++).replace('{name}', land.name);
  }
  let sx, sy, px, py, moved;
  ball.addEventListener('pointerdown', e => { held = true; idle = false; fly = null; vx = 0; moved = 0; sx = px = e.clientX; sy = py = e.clientY; ball.setPointerCapture(e.pointerId); wake(); });
  ball.addEventListener('pointermove', e => { if (!held) return; const dx = e.clientX - px, dy = e.clientY - py, k = 57 / (R * zoom); px = e.clientX; py = e.clientY; moved = Math.max(moved, Math.hypot(px - sx, py - sy)); if (moved < 6) return; lon -= dx * k; lat = Math.max(-75, Math.min(75, lat + dy * k)); vx = -dx * k / 16; });
  const up = e => { if (!held) return; held = false; if (moved < 6) { vx = 0; if (e.type === 'pointerup') tap(e); } wake(); };
  ball.addEventListener('pointerup', up); ball.addEventListener('pointercancel', up);
  pick.addEventListener('change', () => { const p = places.get(pick.value); if (p) choose(p); });
  $('spin').addEventListener('click', () => { const on = [...places.values()].filter(p => p.on && p.flag && p !== chosen); choose(on[Math.floor(Math.random() * on.length)], 1); });
  box.querySelector('.zoom').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; zoom = Math.max(1, Math.min(4.1, zoom * b.dataset.z)); idle = false; draw(); });
  new ResizeObserver(() => { size(); wake(); }).observe(ball); document.addEventListener('visibilitychange', wake);
  if (pick.value) pick.dispatchEvent(new Event('change'));
})();
