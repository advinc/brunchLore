// The globe on the World page: drag to spin, tap a bright country to pick it. The map is Natural Earth (public domain), kept in globe.json. The Earth is NASA's Blue Marble by day and Black Marble by night.
(async () => {
  const $ = id => document.getElementById(id), box = $('globe'), ball = $('ball'), pin = $('pin'), say = $('gsay'), pick = $('pick'), go = $('go');
  const map = await (await fetch('globe.json?v=1')).json(), D = Math.PI / 180, calm = matchMedia('(prefers-reduced-motion:reduce)');
  const places = new Map([...document.querySelectorAll('.pop.place')].map(p => [p.id, { id: p.id, flag: p.dataset.flag, nation: p.dataset.title, name: p.dataset.name, by: p.dataset.by.split(': ').pop(), on: 'on' in p.dataset, photo: p.dataset.photo, dish: p.dataset.dish, tint: +p.dataset.tint }]));
  const byFlag = new Map([...places.values()].filter(p => p.flag).map(p => [p.flag, p]));
  const unit = (x, y) => { x *= D; y *= D; const k = Math.cos(y); return [k * Math.sin(x), Math.sin(y), k * Math.cos(x)]; };
  const lands = map.land.flatMap(([flag, ...rings]) => rings.map(r => {
    const deg = [], pts = []; let x = 0, y = 0;
    for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; deg.push([x / 10, y / 10]); pts.push(unit(x / 10, y / 10)); }
    return { flag, deg, pts };
  }));
  const dots = map.dots.map(([flag, x, y]) => ({ flag, p: unit(x, y) }));
  // Countries marked as cooked (extra.js keeps the list in this browser).
  const cooked = () => { try { return new Set(JSON.parse(localStorage.getItem('brothlore.cooked')) || []); } catch (e) { return new Set(); } };
  let R = 0, W = 0, dpr = 1, lon = 10, lat = 18, zoom = 1, vx = 0, chosen = null, fly = null, held = false, idle = !calm.matches, last = 0, frame = 0;

  const size = () => { W = ball.clientWidth; if (!W) return; dpr = Math.min(2, devicePixelRatio || 1); ball.width = ball.height = Math.round(W * dpr); R = W * .47; sharpen(); draw(); };
  const turner = () => { const a = Math.sin(lon * D), b = Math.cos(lon * D), s = Math.sin(lat * D), k = Math.cos(lat * D), Z = R * zoom, m = W / 2; return p => { const x = p[0] * b - p[2] * a, z = p[2] * b + p[0] * a; return [m + Z * x, m - Z * (p[1] * k - z * s), p[1] * s + z * k]; }; };
  // ---- the picture: one shader paints the whole ball, so spinning stays smooth ----
  const gl = ball.getContext('webgl2', { antialias: false, premultipliedAlpha: true }), room = gl ? Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)) : 0;
  const FACE = `#version 300 es
precision highp float;
uniform vec2 px; uniform vec4 view; uniform vec2 ball; uniform float lit; uniform sampler2D day, night, map; out vec4 o;
const float PI = 3.14159265;
void main() {
  vec2 q = (gl_FragCoord.xy - px * .5) / ball.x; float r = length(q), soft = 1. / ball.x;
  vec3 sun = normalize(vec3(-.62, .5, .72));
  float side = clamp(dot(normalize(vec3(q, .25)), sun) * .75 + .4, 0., 1.);
  // The thin blue air around the edge.
  float air = exp(-max(r - 1., 0.) * 34.) * smoothstep(1.128, 1.0, r) * side;
  vec3 glow = vec3(.36, .62, 1.) * air * .8;
  vec2 b = q / ball.y; float z = sqrt(max(0., 1. - dot(b, b)));
  vec3 n = vec3(b, z);
  float y = b.y * view.w + z * view.z, d = z * view.w - b.y * view.z;
  float u = atan(b.x, d) / (2. * PI) + view.x + .5, w = fract(u + .5) + .5; u = fract(u);
  float v = .5 - asin(clamp(y, -1., 1.)) / PI, ux = dFdx(u), uy = dFdy(u), wx = dFdx(w), wy = dFdy(w);
  // Take the slope from whichever wrap is smooth here, so the date line does not show as a seam.
  vec2 at = vec2(u, v), gx = vec2(abs(ux) < abs(wx) ? ux : wx, dFdx(v)), gy = vec2(abs(uy) < abs(wy) ? uy : wy, dFdy(v));
  vec3 c = textureGrad(day, at, gx, gy).rgb, m = textureGrad(map, at, gx, gy).rgb; float town = textureGrad(night, at, gx, gy).r;
  vec3 ball3 = vec3(q, sqrt(max(0., 1. - r * r)));
  float sea = smoothstep(.004, .05, c.b - max(c.r, c.g) * 1.04), sunny = dot(ball3, sun);
  c = pow(c, vec3(.8)) * 1.16; float gray = dot(c, vec3(.3, .59, .11));
  // Countries with open recipes keep their full color and get a gold edge. The others step back.
  float open = smoothstep(.35, .65, m.r), edge = m.g, mine = smoothstep(.65, .9, m.b), done = smoothstep(.25, .4, m.b) * (1. - mine);
  c = mix(c, vec3(c.r * .9, c.g * 1.06, c.b * .74) * vec3(.94, .92, .86), sea);
  c = mix(c, mix(vec3(gray) * vec3(1.04, 1., .92), c, .6) * .6, (1. - open) * (1. - sea));
  c = mix(c, c * vec3(1.12, 1.05, .92) + vec3(.035, .022, 0.), open);
  // Green where you have cooked.
  c = mix(c, vec3(gray) * vec3(.42, 1.05, .5) + vec3(.03, .2, .07), done * .8);
  float day_ = smoothstep(-.16, .5, sunny);
  vec3 col = c * (.07 + 1.12 * day_);
  col += sea * pow(max(dot(reflect(-sun, ball3), vec3(0., 0., 1.)), 0.), 26.) * vec3(1., .88, .68) * .42;
  col += pow(town, .75) * vec3(1., .74, .38) * 2.2 * (1. - smoothstep(-.05, .42, sunny));
  col = mix(col, vec3(1., .78, .4) * (.5 + .55 * day_), edge * .8);
  col = mix(col, vec3(1., .86, .55) * (.6 + .5 * day_), mine * .5);
  float rim = pow(1. - ball3.z, 3.2);
  col += vec3(.3, .56, 1.) * rim * (.12 + .95 * day_);
  float inside = smoothstep(1. + soft, 1. - soft, r);
  o = vec4(mix(glow, col, inside), max(inside, air * .8)) * lit;
}`;
  const DOTS = `#version 300 es
in vec4 p; uniform vec4 view; uniform vec2 ball, px; uniform vec2 size; out float mine;
void main() {
  float a = view.x * 6.2831853, x = p.x * cos(a) - p.z * sin(a), z = p.z * cos(a) + p.x * sin(a);
  vec3 q = vec3(x, p.y * view.w - z * view.z, p.y * view.z + z * view.w); vec2 at = q.xy * ball.y;
  mine = p.w; gl_PointSize = (p.w > .5 ? size.y : size.x); gl_Position = vec4(at * ball.x / px * 2., 0., 1.);
  if (q.z < .05 || length(at) > 1.) gl_Position = vec4(2., 2., 0., 1.);
}`;
  const DOT = `#version 300 es
precision highp float;
in float mine; uniform float lit; out vec4 o;
void main() { float r = length(gl_PointCoord - .5) * 2., core = smoothstep(.52, .4, r), halo = pow(max(0., 1. - r), 2.) * .55; float done = step(.1, mine) * step(mine, .5); o = vec4(mix(mix(vec3(1., .76, .36), vec3(.42, .86, .52), done), vec3(1., .95, .84), max(step(.5, mine), core * .35)) * max(core, halo), max(core, halo)) * lit; }`;
  const flat = gl && document.createElement('canvas'), pen = flat && flat.getContext('2d'), pics = {};
  let face, spots, slots, count = 0, lit = 0, sharp = 0, ready = false;
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    return { p, u: new Proxy({}, { get: (m, k) => m[k] ??= gl.getUniformLocation(p, k) }) };
  };
  const paint = (slot, pic) => {
    gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, slots[slot]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameteri(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  };
  const setup = () => {
    face = program('#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }', FACE); spots = program(DOTS, DOT); slots = [0, 1, 2].map(() => gl.createTexture());
    face.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, face.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); spots.b = gl.createBuffer();
    gl.enableVertexAttribArray(0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (pics.day) { paint(0, pics.day); paint(1, pics.night); }
    mark();
  };
  // The countries, drawn flat once: red = open recipes, green = their borders, blue = the one picked.
  function mark() {
    if (!gl) return;
    const green = cooked();
    const w = flat.width = Math.min(room, W * dpr > 700 ? 4096 : 2048), h = flat.height = w / 2, k = w / 360, trace = l => { pen.beginPath(); l.deg.forEach(([x, y], i) => pen[i ? 'lineTo' : 'moveTo']((x + 180) * k, (90 - y) * k)); pen.closePath(); };
    pen.fillStyle = '#000'; pen.fillRect(0, 0, w, h); pen.lineJoin = 'round'; pen.globalCompositeOperation = 'lighter';
    for (const l of lands) { const p = byFlag.get(l.flag); const c = p && green.has(p.id); if (!p || !(p.on || c)) continue; trace(l); pen.fillStyle = !p.on ? '#000080' : p === chosen ? '#f0f' : c ? '#ff0080' : '#f00'; pen.fill(); }
    pen.globalCompositeOperation = 'lighten'; pen.strokeStyle = '#0f0'; pen.lineWidth = w / 2048 * 1.5;
    for (const l of lands) { const p = byFlag.get(l.flag); if (p && p.on) { trace(l); pen.stroke(); } }
    pen.globalCompositeOperation = 'source-over'; paint(2, flat);
    const some = dots.filter(d => byFlag.get(d.flag).on); count = some.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, spots.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(some.flatMap(d => [...d.p, byFlag.get(d.flag) === chosen ? 1 : green.has(byFlag.get(d.flag).id) ? .25 : 0])), gl.STATIC_DRAW);
  }
  const fetchPic = async name => createImageBitmap(await (await fetch('img/' + name + '.webp?v=1')).blob());
  // The sharper Earth loads only for a big screen or a close look.
  const sharpen = async () => { if (!ready || sharp || room < 4096 || W * dpr * zoom < 900 || (navigator.connection && navigator.connection.saveData)) return; sharp = 1; try { pics.day = await fetchPic('earth-4k'); paint(0, pics.day); draw(); } catch (e) { sharp = 0; } };
  function draw() {
    if (!W) return;
    const at = chosen && map.at[chosen.flag];
    if (gl && ready && !gl.isContextLost()) {
      const view = [((lon / 360) % 1 + 1) % 1, 0, Math.sin(lat * D), Math.cos(lat * D)];
      gl.viewport(0, 0, ball.width, ball.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      for (const s of [face, spots]) {
        gl.useProgram(s.p); gl.uniform2f(s.u.px, ball.width, ball.height); gl.uniform4f(s.u.view, ...view); gl.uniform2f(s.u.ball, R * dpr, zoom); gl.uniform1f(s.u.lit, lit); gl.bindBuffer(gl.ARRAY_BUFFER, s.b);
        if (s === face) { gl.uniform1i(s.u.day, 0); gl.uniform1i(s.u.night, 1); gl.uniform1i(s.u.map, 2); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
        else { const s2 = (W < 330 ? 9 : 12) * dpr * Math.min(1.5, Math.sqrt(zoom)); gl.uniform2f(s.u.size, s2, s2 * 1.5); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.POINTS, 0, count); }
      }
    } else if (!gl) { ball.style.backgroundPosition = `${50 + lon / 1.8}% 50%`; }
    if (at && gl) { const m = W / 2, t = turner()(unit(...at)), out = Math.hypot(t[0] - m, t[1] - m) > R; pin.hidden = t[2] < .05 || out; pin.style.transform = `translate(${t[0]}px,${t[1]}px)`; } else pin.hidden = true;
  }
  function tick(now) {
    frame = 0; const dt = Math.min(50, now - last || 16); last = now;
    if (fly) { fly.t = Math.min(1, fly.t + dt / fly.ms); const e = 1 - (1 - fly.t) ** 3; lon = fly.lon + fly.dx * e; lat = fly.lat + fly.dy * e; if (fly.t === 1) fly = null; }
    else if (!held && Math.abs(vx) > .002) { lon += vx * dt; vx *= .95; }
    else if (idle && !held) lon += dt * .006;
    if (ready && lit < 1) lit = Math.min(1, lit + dt / 600);
    draw(); if (fly || lit < 1 && ready || held || Math.abs(vx) > .002 || idle) wake();
  }
  const wake = () => { if (!frame && ball.offsetParent && !document.hidden) frame = requestAnimationFrame(tick); };
  let spun = 0, picked = 0, dug = 0;
  const line = (kind, n) => { const all = say.dataset[kind].split('|'); return all[n % all.length]; };
  function choose(p, turns = 0) {
    idle = false; vx = 0; chosen = p; mark(); pick.value = p.id; const at = map.at[p.flag];
    if (at) { const dx = ((at[0] - lon) % 360 + 540) % 360 - 180 + 360 * turns, dy = Math.max(-60, Math.min(60, at[1])) - lat; fly = { t: 0, ms: calm.matches ? 1 : 500 + turns * 900, lon, lat, dx, dy }; }
    pin.querySelector('img').src = p.flag ? 'flags/' + p.flag + '.webp' : ''; pin.href = '#' + p.id;
    say.textContent = p.name + '. ' + (cooked().has(p.id) ? 'You cooked it' : p.by) + '. ' + (turns && ++spun % 4 === 0 ? line('spins', spun / 4 - 1) : line('chosen', picked++)); go.hidden = false; go.href = '#' + p.id; go.lastChild.textContent = p.dish ? p.dish : 'Cook ' + p.nation; go.firstChild.hidden = !p.photo; if (p.photo) go.firstChild.src = p.photo; wake();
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
  addEventListener('brothlore:cooked', () => { mark(); draw(); wake(); });
  pick.addEventListener('change', () => { const p = places.get(pick.value); if (p) choose(p); });
  $('spin').addEventListener('click', () => { const on = [...places.values()].filter(p => p.on && p.flag && p !== chosen); choose(on[Math.floor(Math.random() * on.length)], 1); });
  box.querySelector('.zoom').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; zoom = Math.max(1, Math.min(4.1, zoom * b.dataset.z)); idle = false; sharpen(); draw(); });
  if (gl) {
    ball.addEventListener('webglcontextlost', e => e.preventDefault()); ball.addEventListener('webglcontextrestored', () => { setup(); draw(); });
    W = ball.clientWidth; dpr = Math.min(2, devicePixelRatio || 1); setup();
    Promise.all([fetchPic('earth-2k'), fetchPic('lights-2k')]).then(([day, night]) => { pics.day = day; pics.night = night; paint(0, day); paint(1, night); ready = true; sharpen(); wake(); }, () => ball.classList.add('plain'));
  } else ball.classList.add('plain');
  new ResizeObserver(() => { size(); wake(); }).observe(ball); document.addEventListener('visibilitychange', wake);
  if (pick.value) pick.dispatchEvent(new Event('change'));
})();
