// BodyLore's marble figure, its deities and the coaching marks, drawn on a canvas.
// The poses and marks come from the iPhone app (content.json). Space: 200 x 200, with the ground at y = 182.
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), TAU = Math.PI * 2, RAD = Math.PI / 180;
  const EDGE = '#5F564B', GOLD = '#E9B949', SEA = '#5CC8C2', MARBLE = ['#FFFDF8', '#EFE8DC', '#B5A998'], FAR = ['#C2B8AA', '#A69B8C', '#776D60'];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const fade = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');
  const line = (...p) => { const q = new Path2D(); p.forEach((x, i) => i ? q.lineTo(...x) : q.moveTo(...x)); return q; };
  const dot = (c, r) => { const q = new Path2D(); q.arc(c[0], c[1], r, 0, TAU); return q; };
  const oval = (x, y, w, h) => { const q = new Path2D(); q.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, TAU); return q; };
  const join = (...ps) => { const q = new Path2D(); ps.forEach(p => q.addPath(p)); return q; };
  const grad = (c, a, b, colors) => { const g = c.createLinearGradient(...a, ...b); colors.forEach((k, i) => g.addColorStop(i / (colors.length - 1), k)); return g; };
  const stroke = (c, p, color, w) => { c.strokeStyle = color; c.lineWidth = w; c.stroke(p); }, fill = (c, p, color) => { c.fillStyle = color; c.fill(p); };

  /* ---- poses: a stored pose is [36 numbers, front, gaze, glow, arch] ---- */
  function blend(a, b, t) {
    const p = []; for (let i = 0; i < 36; i += 2) p.push([a[0][i] + (b[0][i] - a[0][i]) * t, a[0][i + 1] + (b[0][i + 1] - a[0][i + 1]) * t]);
    return { p, front: !!a[1], gaze: a[2] + (b[2] - a[2]) * t, glow: a[3] + (b[3] - a[3]) * t, arch: a[4] + (b[4] - a[4]) * t };
  }
  function poseAt(frames, beat, t) {
    const n = frames.length; if (n < 2 || t == null) return blend(frames[n >> 1], frames[n >> 1], 0);   // at rest: the working position
    const x = (t / beat) % n, i = Math.floor(x), f = Math.min(1, (x - i) / .8); return blend(frames[i], frames[(i + 1) % n], f * f * (3 - 2 * f));
  }

  /* ---- stone ---- */
  function tube(pts, r) {
    const l = [], q = new Path2D(), n = pts.length;
    const at = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], d = Math.max(.001, dist(a, b)); return [(b[1] - a[1]) / d * r[i], -(b[0] - a[0]) / d * r[i]]; });
    pts.forEach((p, i) => l.push([p[0] + at[i][0], p[1] + at[i][1]])); for (let i = n - 1; i >= 0; i--) l.push([pts[i][0] - at[i][0], pts[i][1] - at[i][1]]);
    l.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.closePath(); for (const i of [0, n - 1]) { q.moveTo(pts[i][0] + r[i], pts[i][1]); q.arc(pts[i][0], pts[i][1], r[i], 0, TAU); } return q;
  }
  function lit(c, a, b, r, colors) {   // light falls from the upper left, across the limb
    const d = Math.max(.001, dist(a, b)); let n = [(b[1] - a[1]) / d, -(b[0] - a[0]) / d]; if (n[0] * -.55 + n[1] * -.83 < 0) n = [-n[0], -n[1]];
    const m = mix(a, b, .5); return grad(c, [m[0] + n[0] * r, m[1] + n[1] * r], [m[0] - n[0] * r, m[1] - n[1] * r], colors);
  }
  function behind(c, [kind, o]) {
    if (kind === 'wall') { const x = o.right ? o.x : o.x - 12; c.fillStyle = grad(c, [x, 30], [x + 12, 182], ['#6E6488', '#453D5E']); c.fillRect(x, 30, 12, 152); for (let y = 49; y < 182; y += 19) stroke(c, line([x, y], [x + 12, y]), '#00000059', 1); }
    if (kind === 'box') { const p = new Path2D(), q = new Path2D(); p.roundRect(o.x, o.top, o.width, 182 - o.top, 2); q.roundRect(o.x - 2, o.top, o.width + 4, 5, 2); fill(c, p, grad(c, [o.x, o.top], [o.x + o.width, 182], ['#6E6488', '#453D5E'])); fill(c, q, '#9B8FBC'); }
  }
  function draw(c, s, tunic, props, god) {
    const p = s.p, both = s.front, near = god ? god.skin : MARBLE, far = god ? [god.skin[1], god.skin[1], god.skin[2]] : FAR, has = k => props.includes(k);
    c.lineJoin = 'round'; c.lineCap = 'butt'; props.forEach(x => Array.isArray(x) && behind(c, x)); fill(c, oval(14, 176, 172, 15), '#00000047');
    if (s.glow > 0) { const g = c.createRadialGradient(...p[17], 0, ...p[17], s.glow); g.addColorStop(0, '#FFD58ABF'); g.addColorStop(1, '#FFD58A00'); fill(c, dot(p[17], s.glow), g); }
    const limb = (a, j, b, upper, lower, isNear) => {
      const up = tube([a, mix(a, j, .4), j], upper), low = tube([j, mix(j, b, .32), b], lower), tone = isNear ? near : far;
      stroke(c, up, EDGE, 1.6); stroke(c, low, EDGE, 1.6); fill(c, low, lit(c, j, b, lower[1], tone)); fill(c, up, lit(c, a, j, upper[1], tone)); fill(c, dot(j, upper[2] * .72), fade(tone[1], .55));
    };
    const leg = (i, toe, isNear) => {
      const foot = tube([p[i + 2], p[toe]], [3.3, 2.6]); stroke(c, foot, EDGE, 1.6); fill(c, foot, (isNear ? near : far)[1]); limb(p[i], p[i + 1], p[i + 2], [8.2, 8, 5.2], [5.2, 6, 3.1], isNear);
      for (const t of [.8, .9]) { const q = mix(p[i + 1], p[i + 2], t), d = Math.max(1, dist(p[i + 1], p[i + 2])), n = [(p[i + 2][1] - p[i + 1][1]) / d * 3.8, -(p[i + 2][0] - p[i + 1][0]) / d * 3.8]; stroke(c, line([q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]]), isNear ? GOLD : fade(GOLD, .6), 1.3); }
    };
    const arm = (i, isNear) => { const hand = dot(p[i + 2], 3.5); stroke(c, hand, EDGE, 1.6); limb(p[i], p[i + 1], p[i + 2], [5.6, 5, 3.7], [3.7, 4.2, 2.6], isNear); fill(c, hand, (isNear ? near : far)[1]); };
    const bell = (at, upright) => { c.save(); c.translate(...at); if (upright) c.rotate(Math.PI / 2); c.fillStyle = '#8A8FA3'; c.fillRect(-8, -1.6, 16, 3.2); for (const x of [-11, 5]) { const q = new Path2D(); q.roundRect(x, -6, 6, 12, 2); fill(c, q, grad(c, [0, -6], [0, 6], ['#E8C56C', '#9A6E1E'])); stroke(c, q, '#4A3410', .8); } c.restore(); };
    if (god) cape(c, s, god.cape);
    leg(9, 15, both); if (!both) { arm(3, false); if (has('bells')) bell(p[5]); } else leg(12, 16, true);
    const neck = tube([mix(p[1], p[2], .04), mix(p[1], p[0], .62)], [4.6, 4]); stroke(c, neck, EDGE, 1.6); fill(c, neck, lit(c, p[1], p[0], 4, near));
    const deep = '#00000052';
    if (both) {
      const w = mix(p[1], p[2], .62), hip = [p[12][0] - p[9][0], p[12][1] - p[9][1]], wl = [w[0] - hip[0] * .72, w[1] - hip[1] * .72], wr = [w[0] + hip[0] * .72, w[1] + hip[1] * .72], kl = mix(p[9], p[10], .42), kr = mix(p[12], p[13], .42);
      const away = (q, j, k, sd) => { const d = Math.max(1, dist(j, k)); let n = [-(k[1] - j[1]) / d, (k[0] - j[0]) / d]; if (n[0] * hip[0] * sd + n[1] * hip[1] * sd < 0) n = [-n[0], -n[1]]; return [q[0] + n[0] * 9.5, q[1] + n[1] * 9.5]; };
      const hl = away(kl, p[9], p[10], -1), hr = away(kr, p[12], p[13], 1), top = new Path2D(), skirt = new Path2D(), Q = (q, ctl, to) => q.quadraticCurveTo(...ctl, ...to);
      top.moveTo(...p[3]); top.lineTo(...p[6]); Q(top, mix(p[6], wr, .45), wr); top.lineTo(...wl); Q(top, mix(wl, p[3], .55), p[3]); top.closePath();
      skirt.moveTo(...wl); skirt.lineTo(...wr); Q(skirt, [p[12][0] + hip[0] * .55, p[12][1] + hip[1] * .55], hr); Q(skirt, [(kl[0] + kr[0]) / 2, (kl[1] + kr[1]) / 2 + 3], hl); Q(skirt, [p[9][0] - hip[0] * .55, p[9][1] - hip[1] * .55], wl); skirt.closePath();
      const parts = [tube([p[3], p[6]], [5.8, 5.8]), top, tube([mix(p[3], p[6], .08), mix(wl, wr, .2)], [6.5, 4.5]), tube([mix(p[3], p[6], .92), mix(wl, wr, .8)], [6.5, 4.5]), skirt], cloth = join(...parts);
      parts.forEach(q => stroke(c, q, EDGE, 1.6)); parts.forEach(q => fill(c, q, tunic)); c.save(); c.clip(cloth);
      c.fillStyle = grad(c, [Math.min(p[3][0], hl[0]) - 4, p[1][1]], [Math.max(p[6][0], hr[0]) + 4, p[2][1] + 10], ['#FFFFFF59', '#80808000', '#00000066']); c.fillRect(-60, -60, 320, 320);
      for (const t of [.2, .4, .6, .8]) { const q = new Path2D(); q.moveTo(...mix(wl, wr, t)); Q(q, mix(p[9], p[12], t * 1.2 - .1), [hl[0] + (hr[0] - hl[0]) * t, hl[1] + (hr[1] - hl[1]) * t + 3]); stroke(c, q, deep, 1); }
      const sash = new Path2D(); sash.moveTo(p[3][0], p[3][1] - 6); Q(sash, mix(p[1], w, .6), wr); stroke(c, sash, GOLD, 3); stroke(c, line([wl[0] - hip[0], wl[1] - hip[1]], [wr[0] + hip[0], wr[1] + hip[1]]), GOLD, 3); stroke(c, skirt, fade(GOLD, .8), 1.6); c.restore();
    } else {
      const d = Math.max(1, dist(p[1], p[2])), n = [(p[1][1] - p[2][1]) / d, -(p[1][0] - p[2][0]) / d], spine = t => { const b = 4 * t * (1 - t) * s.arch, m = mix(p[1], p[2], t); return [m[0] + n[0] * b, m[1] + n[1] * b]; };
      const e = mix(p[12], p[13], .42), trunk = tube([0, .125, .25, .375, .5, .625, .75, .875, 1].map(spine), [6.4, 8.8, 9.8, 9.4, 8.4, 7.8, 8, 8.6, 8.8]), hem = tube([p[12], e], [9, 9.6]), farHem = tube([p[9], mix(p[9], p[10], .42)], [9, 9.4]);
      stroke(c, farHem, EDGE, 1.6); fill(c, farHem, tunic); fill(c, farHem, '#00000073'); leg(12, 16, true);
      stroke(c, trunk, EDGE, 1.6); stroke(c, hem, EDGE, 1.6);
      for (const [part, a, b] of [[hem, p[12], e], [trunk, p[1], p[2]]]) { fill(c, part, tunic); fill(c, part, lit(c, a, b, 9.5, ['#FFFFFF61', '#80808000', '#0000006B'])); }
      c.save(); c.clip(join(trunk, hem)); const belt = spine(.66), bn = [n[0] * 12, n[1] * 12]; stroke(c, line([belt[0] + bn[0], belt[1] + bn[1]], [belt[0] - bn[0], belt[1] - bn[1]]), GOLD, 3);
      const ed = Math.max(1, dist(p[12], p[13])), dx = (p[13][0] - p[12][0]) / ed, dy = (p[13][1] - p[12][1]) / ed, en = [dy * 12, -dx * 12], fwd = [dx * 7, dy * 7], rim = new Path2D(); rim.moveTo(e[0] + en[0], e[1] + en[1]); rim.quadraticCurveTo(e[0] + fwd[0] * 2.4, e[1] + fwd[1] * 2.4, e[0] - en[0], e[1] - en[1]); stroke(c, rim, fade(GOLD, .8), 1.6);
      for (const t of [-.5, .1, .6]) stroke(c, line([p[12][0] + en[0] * t * .5, p[12][1] + en[1] * t * .5], [e[0] + en[0] * t * .7 + fwd[0], e[1] + en[1] * t * .7 + fwd[1]]), deep, 1); c.restore();
    }
    head(c, s, god); if (has('goblet')) bell(mix(p[5], p[8], .5), true); arm(6, true); if (both) arm(3, true); if (has('bells')) { bell(p[8]); if (both) bell(p[5]); }
  }

  function head(c, s, god) {
    const h = s.p[0], n = s.p[1], near = god ? god.skin : MARBLE, side = !s.front || Math.abs(s.gaze) > .5;
    c.save(); c.translate(...h); c.rotate(Math.atan2(h[0] - n[0], n[1] - h[1])); if (s.front && s.gaze < -.5) c.scale(-1, 1);
    const skin = grad(c, [-8, -8], [10, 11], near), hair = grad(c, [-9, -11], [8, 8], god ? god.hair : ['#E6DDCE', '#9C907F']);
    const curl = (x, y, r) => { const o = dot([x, y], r), a = new Path2D(); stroke(c, o, EDGE, 1.2); fill(c, o, hair); a.arc(x, y, r * .45, 200 * RAD, 420 * RAD); stroke(c, a, fade(EDGE, .7), .7); };
    const leaf = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a * RAD); const o = oval(-2.8, -1.3, 5.6, 2.6); fill(c, o, '#F2CC6B'); stroke(c, o, '#7A5518', .5); c.restore(); };
    if (god && god.long !== false) mane(c, side, hair);
    c.lineCap = 'round';
    if (side) {
      const face = new Path2D('M3 -10Q8.6 -9 9.2 -4L12.4 2.4L9.4 3.6L10.2 5.4L9.2 6.4L9.8 7.6Q10 11.4 6.400 11.6Q0 10.5 -3.5 6Q-9 4 -9.5 -1Q-8 -11 3 -10Z'); stroke(c, face, EDGE, 1.6); fill(c, face, skin);
      stroke(c, new Path2D('M5 -2.6Q7 -4.2 9 -2.8M6 -.4L8.4 -.2M7 6.2L9.3 6.2'), EDGE, 1.1); const ear = new Path2D(); ear.arc(-.6, 1, 2, -120 * RAD, 110 * RAD); stroke(c, ear, EDGE, 1.1);
      [[5.2, -10.2, 3.6], [0, -11.6, 4], [-5.2, -9.6, 4.2], [-9, -5.2, 4.2], [-9.8, .2, 4], [-7.4, 4.8, 3.6], [-4.4, -4.6, 4.4], [-5, .6, 3.6]].forEach(x => curl(...x));
      if (god) crown(c, god.crown, true); else { stroke(c, band(true), GOLD, 1.8); [[6, -8.8, -10], [1.6, -8.6, -20], [-2.8, -7.6, -28], [-7, -5.6, -34]].forEach(x => leaf(...x)); }
    } else {
      [[-8.6, -3, 3.8], [8.6, -3, 3.8], [-8.4, 1.6, 3], [8.4, 1.6, 3]].forEach(x => curl(...x));
      const face = new Path2D('M0 -11.5C8.4 -11.5 9.4 -3 7.6 3Q5.6 11.4 0 12Q-5.6 11.4 -7.6 3C-9.4 -3 -8.4 -11.5 0 -11.5Z'); stroke(c, face, EDGE, 1.6); fill(c, face, skin);
      stroke(c, new Path2D('M-1.8 -1.6Q-4 -3.2 -6 -1.4M-2.6 .8Q-4 -.2 -5.2 .8M1.8 -1.6Q4 -3.2 6 -1.4M2.6 .8Q4 -.2 5.2 .8M1.2 -1.4L1.6 4L-.8 4.2M-2.2 7.2Q0 8.3 2.2 7.2'), EDGE, 1.1);
      [[-7.4, -7.2, 3.8], [-3.8, -10.4, 4], [.6, -11.4, 4], [4.8, -10, 4], [7.8, -6.8, 3.6]].forEach(x => curl(...x));
      if (god) crown(c, god.crown, false); else { stroke(c, band(false), GOLD, 1.8); for (const m of [-1, 1]) [[8.6, -5.4, 62], [6, -7.8, 40], [2.8, -8.8, 18]].forEach(([x, y, a]) => leaf(m * x, y, m * a)); }
    }
    if (god) for (const x of side ? [7.2] : [-3.9, 3.9]) { fill(c, oval(x - 1.7, -.8, 3.4, 2.2), '#FFFDF6'); fill(c, dot([x + (side ? .4 : 0), .3], .95), '#1A1010'); }
    c.restore();
  }
  const band = side => new Path2D(side ? 'M8.4 -7Q-2 -8 -10.5 -3' : 'M-9.4 -4Q0 -11.5 9.4 -4');
  function cape(c, s, color) {
    const n = s.p[1], h = s.p[2]; if ((h[1] - n[1]) / Math.max(1, dist(n, h)) <= .55) return; const q = new Path2D(); let box;
    if (s.front) { q.moveTo(n[0] - 12, n[1]); q.lineTo(n[0] + 12, n[1]); q.quadraticCurveTo(n[0] + 19, h[1] - 6, h[0] + 27, h[1] + 42); q.quadraticCurveTo(h[0] + 13, h[1] + 48, h[0], h[1] + 40); q.quadraticCurveTo(h[0] - 13, h[1] + 48, h[0] - 27, h[1] + 42); q.quadraticCurveTo(n[0] - 19, h[1] - 6, n[0] - 12, n[1]); box = [h[0] - 27, n[1], h[0] + 27, h[1] + 45]; }
    else { q.moveTo(n[0] + 3, n[1] - 3); q.quadraticCurveTo(n[0] - 22, (n[1] + h[1]) / 2, h[0] - 30, h[1] + 30); q.quadraticCurveTo(h[0] - 18, h[1] + 37, h[0] - 8, h[1] + 30); q.lineTo(...h); box = [h[0] - 30, n[1] - 3, n[0] + 3, h[1] + 34]; }
    q.closePath(); stroke(c, q, EDGE, 1.6); fill(c, q, color); fill(c, q, grad(c, box.slice(0, 2), box.slice(2), ['#FFFFFF38', '#80808000', '#00000073']));
  }
  function mane(c, side, hair) {
    const q = new Path2D(side ? 'M2 -11C-13 -14 -11 4 -17 14Q-21 22 -13 30Q-4 22 -3 9Z' : 'M-2 -11C-13 -12 -10 4 -14 13Q-17 20 -10 27Q-5 20 -4 8ZM2 -11C13 -12 10 4 14 13Q17 20 10 27Q5 20 4 8Z'); stroke(c, q, EDGE, 1.6); fill(c, q, hair);
  }
  function crown(c, kind, side) {
    const metal = grad(c, [-9, -15], [10, 8], ['#FFE9A8', '#E0A93E', '#7E5216']), dark = '#4A3010', piece = (p, f, l = dark) => { stroke(c, p, l, 1.4); fill(c, p, f); };
    if (kind === 'warHelm' || kind === 'wiseHelm') {
      const war = kind === 'warHelm', plume = war ? '#C9252C' : '#E9EEF8'; c.save(); if (!war) { c.translate(side ? -2 : 0, -4); if (side) c.rotate(-12 * RAD); }
      if (side) {
        piece(new Path2D('M8 -16C-4 -29 -25 -14 -21 10Q-15 8 -12 2C-14 -10 -4 -15 7 -11Z'), plume); stroke(c, new Path2D('M3 -13L0 -20M-4 -13L-9 -19M-9 -9L-17 -13M-12 -3L-20 -4'), '#00000040', 1);
        piece(new Path2D('M10 -5C7 -18 -13 -15 -12.5 1L-10 8L-5 7L-3 -1' + (war ? 'L1 1L5 9.5L6.6 8L4.4 -2.6' : '') + 'L10.6 -2.6Z'), metal);
      } else { piece(oval(-4.2, -26, 8.4, 18), plume); piece(new Path2D('M-10.6 1C-12 -19 12 -19 10.6 1' + (war ? 'L8.6 11L5.6 8L7 -2.6L1.6 -4L0 2.4L-1.6 -4L-7 -2.6L-5.6 8L-8.6 11' : 'Q0 -8 -10.6 1') + 'Z'), metal); }
      c.restore();
    } else if (kind === 'wings') {
      const wing = (x, y, m) => [15, 12, 8].forEach((l, i) => { const v = y + i * 3.4; piece(new Path2D(`M${x} ${v}Q${x + m * l * .4} ${v - 9} ${x + m * l} ${v - 9}Q${x + m * l * .9} ${v + 1} ${x} ${v + 3}`), '#FFF8E6', '#8A7A58'); });
      if (side) wing(-4, -11, -1); else { wing(-8, -11, -1); wing(8, -11, 1); }
      piece(new Path2D('M-9 -7C-9 -19 9 -19 9 -7Z'), metal); piece(oval(side ? -13 : -14, -9.6, 28, 5), metal);
    } else if (kind === 'moon') {
      stroke(c, band(side), '#DDE6F2', 2); const x = side ? 7 : 0, out = new Path2D(); out.rect(-60, -60, 120, 120); out.addPath(oval(x - 5, -23, 10, 10)); const full = oval(x - 6, -20, 12, 12);
      c.save(); c.clip(full); stroke(c, oval(x - 5, -23, 10, 10), '#6A7890', 1.4); c.restore(); c.save(); c.clip(out, 'evenodd'); stroke(c, full, '#6A7890', 1.4); fill(c, full, '#F6FAFF'); c.restore();
    } else {
      stroke(c, band(side), kind === 'pearls' ? '#BFF3EA' : '#5E8C4A', 2.2);
      (side ? [[8, -8], [3, -10.4], [-2.6, -9.8], [-7.6, -7], [-11, -3]] : [[-9, -5.4], [-5.4, -9], [0, -10.6], [5.4, -9], [9, -5.4]]).forEach((s, i) => {
        if (kind === 'roses') { piece(dot(s, i === 2 ? 3.6 : 3), i % 2 ? '#FFB3C4' : '#F26D8D', '#8A2E48'); fill(c, dot(s, 1.1), '#A82A50'); }
        else if (kind === 'leaves') for (const a of [-35, 35]) { c.save(); c.translate(s[0], s[1] - 1); c.rotate((a + s[0] * 4) * RAD); const o = oval(-1.9, -6.4, 3.8, 7.6); stroke(c, o, '#23401C', 1); fill(c, o, '#8CC66A'); c.restore(); }
        else { piece(line([s[0] - 2, s[1]], [s[0] * 1.25, s[1] - (i === 2 ? 11 : 8)], [s[0] + 2, s[1]], [s[0] - 2, s[1]]), '#FF8E72', '#7A3020'); piece(dot(s, 2.1), '#F4FFFC', '#5E8E90'); }
      });
    }
  }

  /* ---- coaching marks ---- */
  const degrees = (p, a, j, b) => { let d = Math.abs(Math.atan2(p[a][1] - p[j][1], p[a][0] - p[j][0]) - Math.atan2(p[b][1] - p[j][1], p[b][0] - p[j][0])) / RAD; if (d > 180) d = 360 - d; return Math.round(d / 5) * 5; };
  function goalOf(frames, a, j, b, quick) { const all = frames.map(f => degrees(blend(f, f, 0).p, a, j, b)); return quick ? Math.min(...all) : all.reduce((m, x) => Math.abs(x - all[0]) > Math.abs(m - all[0]) ? x : m, all[0]); }
  function marks(c, o, s, room) {
    const m = q => o.mirrored ? [200 - q[0], q[1]] : q, p = s.p.map(m), INK = '#0B0A14';
    const label = (t, at, color, bold) => { c.font = `${bold ? 700 : 600} ${bold ? 12 : 10}px -apple-system,BlinkMacSystemFont,"BL Sans",system-ui,sans-serif`; const w = c.measureText(t).width, h = bold ? 14.5 : 12, half = w / 2 + 5, x = Math.min(200 + room - half, Math.max(half - room, at[0])), q = new Path2D(); q.roundRect(x - w / 2 - 4, at[1] - h / 2 - 1.5, w + 8, h + 3, 6); fill(c, q, fade(INK, .82)); c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, at[1] + .5); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const k of o.cues) {
      if (k[0] === 'line') { const a = p[k[1]], b = p[k[2]], d = Math.max(1, dist(a, b)), e = [(b[0] - a[0]) / d * 12, (b[1] - a[1]) / d * 12]; c.setLineDash([5, 4]); c.lineCap = 'butt'; stroke(c, line([a[0] - e[0], a[1] - e[1]], [b[0] + e[0], b[1] + e[1]]), GOLD, 1.6); c.setLineDash([]); c.lineCap = 'round'; }
      else if (k[0] === 'arrow') {
        const a = m(k[1]), b = m(k[2]), d = Math.max(1, dist(a, b)), u = o.mirrored ? -k[3].bend : k[3].bend, q = [(a[0] + b[0]) / 2 + (b[1] - a[1]) / d * u, (a[1] + b[1]) / 2 - (b[0] - a[0]) / d * u], t = Math.atan2(b[1] - q[1], b[0] - q[0]), w = new Path2D();
        w.moveTo(...a); w.quadraticCurveTo(...q, ...b); w.moveTo(b[0] - Math.cos(t - .6) * 8, b[1] - Math.sin(t - .6) * 8); w.lineTo(...b); w.lineTo(b[0] - Math.cos(t + .6) * 8, b[1] - Math.sin(t + .6) * 8); stroke(c, w, fade(INK, .7), 5); stroke(c, w, SEA, 2.6);
      } else if (k[0] === 'pin') { stroke(c, line(p[k[1]], m(k[2])), '#FFFFFFBF', 1); const q = dot(p[k[1]], 3); fill(c, q, '#fff'); stroke(c, q, INK, 1.4); label(k[3], m(k[2]), '#fff'); }
      else {
        const [, a, j, b] = k, now = degrees(p, a, j, b), color = Math.abs(now - (k.goal ?? (k.goal = goalOf(o.frames, a, j, b, o.beat < .6)))) <= 5 ? GOLD : '#fff', u = Math.atan2(p[a][1] - p[j][1], p[a][0] - p[j][0]); let sweep = Math.atan2(p[b][1] - p[j][1], p[b][0] - p[j][0]) - u;
        while (sweep > Math.PI) sweep -= TAU; while (sweep < -Math.PI) sweep += TAU;
        for (const e of [a, b]) { const d = Math.max(1, dist(p[e], p[j])); stroke(c, line(p[j], mix(p[j], p[e], 25 / d)), color, 1.8); }
        const arc = new Path2D(), at = (t, r) => [p[j][0] + Math.cos(t) * r, p[j][1] + Math.sin(t) * r];
        if (now === 90) { const x = at(u, 11), y = at(u + sweep, 11); arc.moveTo(...x); arc.lineTo(x[0] + y[0] - p[j][0], x[1] + y[1] - p[j][1]); arc.lineTo(...y); } else arc.arc(...p[j], 14, u, u + sweep, sweep < 0);
        stroke(c, arc, fade(INK, .6), 4); stroke(c, arc, color, 2); label(now + '°', at(u + sweep / 2, now > 150 ? 24 : 30), color, true);
      }
    }
  }
  function rays(c, w, h, tint, t) {
    const x = w / 2, y = h / 2, r = Math.hypot(w, h) / 2, g = c.createRadialGradient(x, y, 0, x, y, Math.min(w, h) * .54), q = new Path2D(), n = 16, turn = (t % 60) * Math.PI / 30; g.addColorStop(0, fade(tint, .5)); g.addColorStop(1, fade(tint, 0));
    for (let i = 0; i < n; i++) { const a = i / n * TAU + turn, v = Math.PI / n * .55; q.moveTo(x, y); q.lineTo(x + Math.cos(a - v) * r, y + Math.sin(a - v) * r); q.lineTo(x + Math.cos(a + v) * r, y + Math.sin(a + v) * r); } fill(c, q, g);
  }

  /* ---- every figure on the page shares one clock, and only the ones in sight are drawn ---- */
  const live = new Set(); let ticking = false, slow = 0;
  const seen = new IntersectionObserver(l => l.forEach(e => { e.target._f.seen = e.isIntersecting; if (e.isIntersecting) { paint(e.target._f); wake(); } }));
  const sized = new ResizeObserver(l => l.forEach(e => { const f = e.target._f; f.w = e.contentRect.width; f.h = e.contentRect.height; f.fit = true; if (f.seen) paint(f); }));
  function paint(f, now = performance.now() / 1000) {
    if (!f.w || !f.h) return; const el = f.el, c = f.c || (f.c = el.getContext('2d')), dpr = Math.min(2, devicePixelRatio || 1); if (f.fit) { el.width = Math.round(f.w * dpr); el.height = Math.round(f.h * dpr); f.fit = false; }
    const o = f.o, moving = o.playing && !calm.matches; if (moving) f.t = now; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, f.w, f.h); if (o.rays) rays(c, f.w, f.h, o.rays, moving ? now : 0);
    const k = Math.min(f.w, f.h) / 200, s = poseAt(o.frames, o.beat, moving ? now : o.hold && f.t && !calm.matches ? f.t : null);
    c.translate((f.w - 200 * k) / 2, (f.h - 200 * k) / 2); c.scale(k, k); c.save(); if (o.mirrored) { c.translate(200, 0); c.scale(-1, 1); } draw(c, s, o.tunic, o.props, o.god); c.restore(); if (o.cues.length) marks(c, o, s, (f.w / k - 200) / 2);
  }
  function wake() { if (!ticking && !document.hidden) { ticking = true; requestAnimationFrame(tick); } }
  function tick(ms) {
    slow ^= 1; let any = false;
    for (const f of live) { if (!f.el.isConnected) { if (f.was) { live.delete(f); seen.unobserve(f.el); sized.unobserve(f.el); } continue; } f.was = true; if (!f.seen || !f.o.playing || calm.matches) continue; any = true; if (f.w > 150 || slow) paint(f, ms / 1000); }
    if (any && !document.hidden) requestAnimationFrame(tick); else ticking = false;
  }
  document.addEventListener('visibilitychange', wake);
  // figure({frames, beat, tunic, props, god, cues, mirrored, playing, rays}) gives a canvas; canvas.set({...}) changes it.
  window.BodyFigure = o => {
    const el = document.createElement('canvas'), f = el._f = { el, seen: false, w: 0, h: 0, o: { beat: 2, playing: true, tunic: '#6B5BA8', props: [], cues: [], god: null, mirrored: false, rays: null, ...o } };
    el.className = 'fig'; el.setAttribute('aria-hidden', 'true'); live.add(f); seen.observe(el); sized.observe(el);
    el.set = n => { Object.assign(f.o, n); if (n.cues || n.frames) f.o.cues.forEach(k => delete k.goal); f.seen && paint(f); wake(); }; return el;
  };
})();
