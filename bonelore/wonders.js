/* BoneLore Wonders page: patterns you can play with, beautiful equations, mathematicians and history.
   Every picture is drawn here on your device. Free for everyone. */
(function () {
  'use strict';
  const W = window.BL_WONDERS;
  const $ = (s, el = document) => el.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') el.className = v; else if (k === 'html') el.innerHTML = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach((k) => { if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k)); });
    return el;
  };
  const tex = (t, display) => { const s = h('span'); try { katex.render(t, s, { throwOnError: false, displayMode: !!display }); } catch (e) { s.textContent = t; } return s; };
  const ext = (href, text) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
  let onto = document.documentElement; // colors come from where the picture sits, so banner tiles can have their own
  const css = (name) => getComputedStyle(onto).getPropertyValue(name).trim();

  /* ---------------- pictures ---------------- */
  function setup(cv) {
    onto = cv;
    const r = window.devicePixelRatio || 1, w = cv.clientWidth || 320, hh = cv.clientHeight || 320;
    cv.width = Math.round(w * r); cv.height = Math.round(hh * r);
    const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, hh);
    return { g, w, h: hh };
  }
  const hue = (i, n, s = 65, l = 55) => `hsl(${Math.round(178 + (i / Math.max(1, n)) * 48) % 360} ${s}% ${l}%)`;
  const isPrime = (n) => { if (n < 2) return false; if (n % 2 === 0) return n === 2; for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false; return true; };

  const DRAW = {
    golden(cv, k) {
      const { g, w, h: H } = setup(cv); const fib = [1, 1]; while (fib.length < k) fib.push(fib.at(-1) + fib.at(-2));
      // squares laid out turning left; compute bounding box first
      let x = 0, y = 0, minX = 0, minY = 0, maxX = 1, maxY = 1; const sq = [[0, 0, 1]];
      let bx0 = 0, by0 = 0, bx1 = 1, by1 = 1;
      for (let i = 1; i < k; i++) {
        const s = fib[i], d = i % 4;
        if (d === 1) { x = bx1; y = by0; } else if (d === 2) { x = bx0; y = by1; } else if (d === 3) { x = bx0 - s; y = by0; } else { x = bx0; y = by0 - s; }
        sq.push([x, y, s]); bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x + s); by1 = Math.max(by1, y + s);
      }
      minX = bx0; minY = by0; maxX = bx1; maxY = by1;
      const sc = Math.min((w - 20) / (maxX - minX), (H - 20) / (maxY - minY)), ox = (w - (maxX - minX) * sc) / 2 - minX * sc, oy = (H - (maxY - minY) * sc) / 2 - minY * sc;
      sq.forEach(([sx, sy, s], i) => {
        g.fillStyle = hue(i, k, 60, 70) + ''; g.globalAlpha = 0.35; g.fillRect(ox + sx * sc, oy + sy * sc, s * sc, s * sc); g.globalAlpha = 1;
        g.strokeStyle = css('--line'); g.lineWidth = 1; g.strokeRect(ox + sx * sc, oy + sy * sc, s * sc, s * sc);
        if (s * sc > 14) { g.fillStyle = css('--muted'); g.font = `${Math.min(18, s * sc / 3)}px -apple-system,sans-serif`; g.fillText(s, ox + sx * sc + 4, oy + sy * sc + Math.min(18, s * sc / 3) + 2); }
      });
      // each quarter circle is centered on the square's corner that faces the smaller squares
      const C = [[1, 1, Math.PI], [0, 1, 1.5 * Math.PI], [0, 0, 0], [1, 0, 0.5 * Math.PI]];
      g.strokeStyle = css('--warm'); g.lineWidth = 2.5;
      sq.forEach(([sx, sy, s], i) => { const [cx, cy, a0] = C[i % 4]; g.beginPath(); g.arc(ox + (sx + cx * s) * sc, oy + (sy + cy * s) * sc, s * sc, a0, a0 + Math.PI / 2); g.stroke(); });
      return `${fib.at(-1)} ÷ ${fib.at(-2)} = ${(fib.at(-1) / fib.at(-2)).toFixed(6)}   (φ = 1.618034)`;
    },
    sunflower(cv, ang) {
      const { g, w, h: H } = setup(cv); const n = 900, cx = w / 2, cy = H / 2, R = Math.min(w, H) / 2 - 8, c = R / Math.sqrt(n), a = ang * Math.PI / 180;
      for (let i = 0; i < n; i++) { const r = c * Math.sqrt(i), t = i * a; g.fillStyle = `hsl(${30 + (i % 21) * 2} 80% ${40 + (i / n) * 20}%)`; g.beginPath(); g.arc(cx + r * Math.cos(t), cy + r * Math.sin(t), Math.max(1.5, c * 0.45), 0, 7); g.fill(); }
      return `${n} seeds, each turned ${ang}° from the last`;
    },
    pascal(cv, rows) {
      const { g, w, h: H } = setup(cv); const s = Math.min(w / rows, H / rows); let row = [1n];
      const ox = w / 2, oy = (H - rows * s) / 2;
      for (let r = 0; r < rows; r++) {
        row.forEach((v, i) => { const x = ox + (i - r / 2) * s - s / 2, y = oy + r * s; const odd = v % 2n === 1n; g.fillStyle = odd ? hue(r, rows) : css('--chip'); g.fillRect(x + 0.5, y + 0.5, s - 1, s - 1); if (s > 22) { g.fillStyle = odd ? '#fff' : css('--muted'); g.font = `${s / 2.6}px -apple-system,sans-serif`; g.textAlign = 'center'; g.fillText(String(v), x + s / 2, y + s * 0.62); } });
        const nx = [1n]; for (let i = 1; i < row.length; i++) nx.push(row[i - 1] + row[i]); nx.push(1n); row = nx;
      }
      g.textAlign = 'start';
      return 'Colored squares are odd numbers. Gray squares are even.';
    },
    mandelbrot(cv, iter, view) {
      const { g, w, h: H } = setup(cv); const v = view || { cx: -0.6, cy: 0, span: 3 };
      const scale = 2; const W2 = Math.ceil(w / scale), H2 = Math.ceil(H / scale);
      const img = g.createImageData(W2, H2); const span = v.span, aspect = H2 / W2;
      for (let py = 0; py < H2; py++) for (let px = 0; px < W2; px++) {
        const c0 = v.cx + (px / W2 - 0.5) * span, c1 = v.cy + (py / H2 - 0.5) * span * aspect;
        let x = 0, y = 0, i = 0; while (x * x + y * y < 4 && i < iter) { const t = x * x - y * y + c0; y = 2 * x * y + c1; x = t; i++; }
        const o = (py * W2 + px) * 4;
        if (i === iter) { img.data[o] = 12; img.data[o + 1] = 14; img.data[o + 2] = 24; } else { const f = i / iter, t = Math.sqrt(f); img.data[o] = 30 + 225 * t; img.data[o + 1] = 60 + 150 * Math.sin(Math.PI * t); img.data[o + 2] = 140 + 115 * (1 - t); }
        img.data[o + 3] = 255;
      }
      const tmp = document.createElement('canvas'); tmp.width = W2; tmp.height = H2; tmp.getContext('2d').putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true; g.drawImage(tmp, 0, 0, w, H);
      return `Zoom ×${(3 / span).toFixed(span < 0.03 ? 0 : 1)}. Click to zoom in, double-click to start over. Keys: + and 0.`;
    },
    koch(cv, n) {
      const { g, w, h: H } = setup(cv); const s = Math.min(w, H * 1.0) * 0.72, cx = w / 2, cy = H / 2 + s * 0.08;
      let pts = [[cx - s / 2, cy + s * 0.2887], [cx + s / 2, cy + s * 0.2887], [cx, cy - s * 0.5774]];
      pts = [pts[0], pts[2], pts[1]];
      for (let k = 0; k < n; k++) {
        const nx = [];
        for (let i = 0; i < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; const dx = (bx - ax) / 3, dy = (by - ay) / 3;
          const p1 = [ax + dx, ay + dy], p3 = [ax + 2 * dx, ay + 2 * dy];
          const p2 = [p1[0] + dx * 0.5 + dy * 0.866, p1[1] + dy * 0.5 - dx * 0.866];
          nx.push([ax, ay], p1, p2, p3);
        }
        pts = nx;
      }
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
      g.fillStyle = css('--accent'); g.globalAlpha = 0.18; g.fill(); g.globalAlpha = 1; g.strokeStyle = css('--accent'); g.lineWidth = 1.5; g.stroke();
      return `${pts.length} sides. Edge length ×${Math.pow(4 / 3, n).toFixed(2)} the triangle's.`;
    },
    ulam(cv, n) {
      const { g, w, h: H } = setup(cv); const c = Math.min(w, H) / n, ox = (w - n * c) / 2, oy = (H - n * c) / 2;
      let x = (n - 1) / 2, y = (n - 1) / 2, step = 1, k = 1, dir = 0, count = 0; const dx = [1, 0, -1, 0], dy = [0, -1, 0, 1];
      g.fillStyle = css('--accent');
      while (k <= n * n) {
        for (let rep = 0; rep < 2; rep++) {
          for (let i = 0; i < step; i++) { if (k > n * n) break; if (isPrime(k)) { count++; g.fillRect(ox + x * c, oy + y * c, Math.max(1, c * 0.9), Math.max(1, c * 0.9)); } x += dx[dir]; y += dy[dir]; k++; }
          dir = (dir + 1) % 4;
        }
        step++;
      }
      return `${count} primes among the first ${(n * n).toLocaleString()} numbers. Look for diagonal lines.`;
    },
    collatz(cv, n0) {
      const { g, w, h: H } = setup(cv); const seq = [n0]; let n = n0; while (n !== 1 && seq.length < 2000) { n = n % 2 ? 3 * n + 1 : n / 2; seq.push(n); }
      const max = Math.max(...seq), pad = 26;
      g.strokeStyle = css('--line'); g.beginPath(); g.moveTo(pad, H - pad); g.lineTo(w - 8, H - pad); g.stroke();
      g.strokeStyle = css('--warm'); g.lineWidth = 2; g.beginPath();
      seq.forEach((v, i) => { const x = pad + (i / Math.max(1, seq.length - 1)) * (w - pad - 8), y = H - pad - (v / max) * (H - pad - 12); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
      g.fillStyle = css('--muted'); g.font = '12px -apple-system,sans-serif'; g.fillText(`peak ${max.toLocaleString()}`, pad, 14); g.fillText('steps →', w - 60, H - 8);
      return `${n0} reaches 1 after ${seq.length - 1} steps. Highest point: ${max.toLocaleString()}.`;
    },
    pi(cv, n) {
      const { g, w, h: H } = setup(cv); const s = Math.min(w, H) - 16, ox = (w - s) / 2, oy = (H - s) / 2; let inside = 0;
      g.strokeStyle = css('--line'); g.strokeRect(ox, oy, s, s);
      for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), inn = x * x + y * y <= 1; if (inn) inside++; g.fillStyle = inn ? css('--accent') : css('--warm'); g.fillRect(ox + x * s, oy + (1 - y) * s, 2, 2); }
      g.strokeStyle = css('--ink'); g.lineWidth = 1.5; g.beginPath(); g.arc(ox, oy + s, s, -Math.PI / 2, 0); g.stroke();
      return `${inside.toLocaleString()} of ${n.toLocaleString()} dots inside → π ≈ ${(4 * inside / n).toFixed(4)}`;
    },
    lissajous(cv, a) {
      const { g, w, h: H } = setup(cv); const b = a + 1 <= 9 ? a + 1 : a - 1, R = Math.min(w, H) / 2 - 10;
      g.strokeStyle = css('--accent'); g.lineWidth = 2; g.beginPath();
      for (let t = 0; t <= Math.PI * 2 + 0.001; t += 0.004) { const x = w / 2 + R * Math.sin(a * t + Math.PI / 4), y = H / 2 + R * Math.sin(b * t); t ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
      return `Ratio ${a} : ${b}`;
    },
    benford(cv, n) {
      const { g, w, h: H } = setup(cv); const cnt = Array(10).fill(0); let p = 1n;
      for (let i = 1; i <= n; i++) { p *= 2n; cnt[+String(p)[0]]++; }
      const pad = 24, bw = (w - pad * 2) / 9;
      for (let d = 1; d <= 9; d++) {
        const share = cnt[d] / n, bh = share / 0.35 * (H - pad * 2), x = pad + (d - 1) * bw;
        g.fillStyle = css('--accent'); g.fillRect(x + 4, H - pad - bh, bw - 8, bh);
        g.fillStyle = css('--ink'); g.font = '13px -apple-system,sans-serif'; g.textAlign = 'center'; g.fillText(d, x + bw / 2, H - 6);
      }
      g.strokeStyle = css('--warm'); g.lineWidth = 2.5; g.beginPath();
      for (let d = 1; d <= 9; d++) { const y = H - pad - Math.log10(1 + 1 / d) / 0.35 * (H - pad * 2), x = pad + (d - 0.5) * bw; d > 1 ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
      for (let d = 1; d <= 9; d++) { // labels go on top of the curve, with a halo so both stay readable
        const share = cnt[d] / n, x = pad + (d - 0.5) * bw, y = H - pad - Math.max(share, Math.log10(1 + 1 / d)) / 0.35 * (H - pad * 2) - 9, t = Math.round(share * 100) + '%';
        g.strokeStyle = css('--card'); g.lineWidth = 4; g.strokeText(t, x, y); g.fillStyle = css('--ink'); g.fillText(t, x, y);
      }
      g.textAlign = 'start';
      return `First digits of 2¹ to 2^${n}`;
    },
    birthday(cv, n) {
      const { g, w, h: H } = setup(cv); const pad = 28; let q = 1; const ps = [];
      for (let k = 1; k <= 80; k++) { q *= (366 - k) / 365; ps.push(1 - q); }
      g.strokeStyle = css('--line'); g.beginPath(); g.moveTo(pad, H - pad); g.lineTo(w - 8, H - pad); g.moveTo(pad, H - pad); g.lineTo(pad, 8); g.stroke();
      const X = (k) => pad + (k - 1) / 79 * (w - pad - 8), Y = (p) => H - pad - p * (H - pad - 8);
      g.strokeStyle = css('--accent'); g.lineWidth = 2.5; g.beginPath(); ps.forEach((p, i) => (i ? g.lineTo(X(i + 1), Y(p)) : g.moveTo(X(1), Y(p)))); g.stroke();
      g.strokeStyle = css('--warm'); g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(n), H - pad); g.lineTo(X(n), Y(ps[n - 1])); g.lineTo(pad, Y(ps[n - 1])); g.stroke(); g.setLineDash([]);
      g.fillStyle = css('--muted'); g.font = '12px -apple-system,sans-serif'; g.fillText('100%', 2, 14); g.fillText('people →', w - 64, H - 8);
      return `${n} people: ${(ps[n - 1] * 100).toFixed(1)}% chance two share a birthday`;
    },
    tiling(cv, n) {
      const { g, w, h: H } = setup(cv); const ang = (n - 2) * 180 / n, fits = 360 % ang === 0, R = 26;
      // draw a ring of tiles around one corner
      const cx = w / 2, cy = H / 2, count = Math.floor(360 / ang), side = 2 * R * Math.sin(Math.PI / n);
      for (let j = 0; j < count; j++) {
        const rot = j * ang * Math.PI / 180; const pts = []; let x = 0, y = 0, dir = rot;
        for (let i = 0; i < n; i++) { pts.push([x, y]); x += side * 2.2 * Math.cos(dir); y += side * 2.2 * Math.sin(dir); dir += Math.PI - ang * Math.PI / 180; }
        g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(cx + px, cy + py) : g.moveTo(cx + px, cy + py))); g.closePath();
        g.fillStyle = hue(j, count, 60, 62); g.globalAlpha = 0.75; g.fill(); g.globalAlpha = 1; g.strokeStyle = css('--card'); g.lineWidth = 2; g.stroke();
      }
      const gap = 360 - count * ang;
      return fits ? `Each corner is ${+ang.toFixed(1)}°. ${count} tiles meet with ${count} × ${+ang.toFixed(1)}° = 360°: a perfect fit.` : `Each corner is ${+ang.toFixed(1)}°. ${count} tiles leave a ${+gap.toFixed(1)}° gap, so this shape cannot tile by itself.`;
    },
  };

  /* ---------------- page ---------------- */
  let built = false; const live = [];
  function phenCard(p) {
    const cv = h('canvas', { class: 'wcanvas', role: 'img', 'aria-label': p.name });
    const cap = h('div', { class: 'small muted wcap' });
    let val = p.knob.value, view = null;
    const draw = () => { cap.textContent = DRAW[p.draw](cv, val, view) || ''; };
    const out = h('output', { class: 'small' }, String(val));
    const slider = h('input', { type: 'range', min: p.knob.min, max: p.knob.max, step: p.knob.step || 1, value: val, 'aria-label': p.knob.label,
      oninput: (e) => { val = +e.target.value; out.textContent = String(val); draw(); } });
    if (p.draw === 'mandelbrot') {
      let last = 0;
      cv.addEventListener('click', (e) => {
        const now = Date.now(); if (now - last < 320) { view = null; draw(); last = 0; return; } last = now;
        const r = cv.getBoundingClientRect(), v = view || { cx: -0.6, cy: 0, span: 3 }, aspect = r.height / r.width;
        view = { cx: v.cx + ((e.clientX - r.left) / r.width - 0.5) * v.span, cy: v.cy + ((e.clientY - r.top) / r.height - 0.5) * v.span * aspect, span: v.span / 3 };
        draw();
      });
      cv.tabIndex = 0;
      cv.addEventListener('keydown', (e) => { // keyboard: + and - zoom, arrows move, 0 starts over
        const v = view || { cx: -0.6, cy: 0, span: 3 }, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (d) view = { cx: v.cx + d[0] * v.span / 5, cy: v.cy + d[1] * v.span / 5, span: v.span };
        else if (e.key === '+' || e.key === '=') view = Object.assign({}, v, { span: v.span / 2 });
        else if (e.key === '-') view = Object.assign({}, v, { span: Math.min(3, v.span * 2) });
        else if (e.key === '0') view = null; else return;
        e.preventDefault(); draw();
      });
    }
    live.push(draw);
    const links = h('div', { class: 'small wlinks' }, 'Read more: ', ...p.links.flatMap(([t, u], i) => [i ? ' · ' : '', ext(u, t)]));
    return h('details', { class: 'sub wonder' }, h('summary', {}, h('span', { class: 'wemj' }, p.emoji), p.name),
      h('div', { class: 'wgrid' },
        h('div', {}, cv, cap, h('label', { class: 'small muted wknob' }, p.knob.label, ' ', out, slider)),
        h('div', {}, h('div', { class: 'weq' }, tex(p.tex, true)), h('p', {}, p.text), h('p', { class: 'small wlook' }, '👀 ', p.look), links)));
  }
  function initials(n) { return n.replace(/^The /, '').split(/\s+/).filter((x) => /^[A-ZÀ-Ž]/.test(x)).slice(0, 2).map((x) => x[0]).join(''); }
  /* A portrait's caption: who made it, linked to its page on Wikimedia Commons, and its license. */
  const LICENSES = { 'CC BY 3.0': 'by/3.0', 'CC BY 4.0': 'by/4.0', 'CC BY-SA 3.0': 'by-sa/3.0', 'CC BY-SA 4.0': 'by-sa/4.0' };
  function art(id) {
    const [by = '', license = '', file = ''] = ((window.BL_PORTRAITS || {})[id] || '').split(' \u00b7 ');
    const name = file.replace(/^Wikimedia Commons: /, ''); if (!name) return null;
    const maker = by.split('\n')[0].split(' (')[0].replace(/&amp;/g, '&');
    return { by: !maker || /unknown|auteur:/i.test(maker) ? 'artist unknown' : maker, license, url: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(name) };
  }
  // With `named`, the caption starts with who is in the picture. Use it where the name isn't already beside it.
  function caption(id, named) {
    const a = art(id); if (!a) return [];
    const who = named && (W.PEOPLE.find((p) => p.id === id) || {}).name, l = LICENSES[a.license];
    return [ext(a.url, who ? who.replace(/^The /, '') : 'Portrait'), ', ', a.by, !/public domain|cc0/i.test(a.license) && [', ', l ? ext(`https://creativecommons.org/licenses/${l}/`, a.license) : a.license]].flat().filter(Boolean);
  }
  function personCard(p, i) {
    const face = h('div', { class: 'face', style: `--fh:${[204, 34, 222, 196, 182, 212][i % 6]}` }, h('span', {}, initials(p.name)));
    const credit = (window.BL_PORTRAITS || {})[p.id];
    if (credit) {
      const img = h('img', { src: `img/people/${p.id}.jpg`, alt: `Portrait of ${p.name}`, loading: 'lazy' });
      img.addEventListener('error', () => img.remove()); img.addEventListener('load', () => face.classList.add('has'));
      face.append(img);
    }
    return h('article', { class: 'person card' }, face,
      h('div', { class: 'pbody' }, h('h3', {}, p.name), h('div', { class: 'small muted' }, `${p.years} · ${p.place}`),
        h('div', { class: 'peq' }, tex(p.eq, false)), h('p', { class: 'small' }, p.did),
        h('div', { class: 'small' }, ...p.links.flatMap(([t, u], j) => [j ? ' · ' : '', ext(u, t)]), ' · ', ext(W.brit(p.name.replace(/^The /, '')), 'Britannica')),
        credit ? h('div', { class: 'small muted pcred' }, caption(p.id)) : null));
  }
  function build() {
    if (built) return; built = true;
    const ph = $('#wPhen'); W.PHENOMENA.forEach((p) => ph.append(phenCard(p)));
    $('#wn-patterns').addEventListener('toggle', (e) => { if (e.target.id === 'wn-patterns' && e.target.open) setTimeout(redraw, 20); });
    ph.addEventListener('toggle', (e) => { if (e.target.open) { const i = [...ph.children].indexOf(e.target); setTimeout(() => live[i] && live[i](), 20); } }, true);
    const eq = $('#wEq'); W.EQUATIONS.forEach((e, i) => eq.append(h('details', { class: 'sub' }, h('summary', {}, h('span', {}, e.name, h('span', { class: 'small muted' }, ` · ${e.who}`))), h('figure', { class: 'eqcard', style: `--eh:${[204, 34, 222, 196, 182, 212][i % 6]};--e2:${[216, 24, 232, 208, 194, 224][i % 6]}` }, h('div', { class: 'eqbig' + (e.tex.length > 75 ? ' long' : '') }, tex(e.tex, true)), h('figcaption', {}, h('b', {}, e.name), h('span', { class: 'small' }, e.who), h('span', { class: 'small' }, e.why))))));
    const pe = $('#wPeople'); const eras = [...new Set(W.PEOPLE.map((p) => p.era))];
    eras.forEach((era) => {
      const folk = W.PEOPLE.filter((p) => p.era === era);
      pe.append(h('details', { class: 'sub' }, h('summary', {}, h('span', {}, era, h('span', { class: 'small muted' }, ` · ${folk.length} people`))), h('div', { class: 'people' }, folk.map((p) => personCard(p, W.PEOPLE.indexOf(p))))));
    });
    const tl = $('#wTimeline'); W.TIMELINE.forEach(([when, what, u]) => tl.append(h('li', {}, h('b', {}, when), h('span', {}, what, ' ', ext(u, 'Read')))));
    const so = $('#wSources'); W.SOURCES.forEach((g) => { const ul = h('ul', { class: 'links' }); g.items.forEach(([n, u, d]) => ul.append(h('li', {}, ext(u, n), h('div', { class: 'd' }, d)))); so.append(h('details', { class: 'sub' }, h('summary', {}, g.group), ul)); });
  }
  // Open patterns are drawn again when the screen turns or the Patterns section opens, since a closed canvas does not have a width.
  function redraw() { document.querySelectorAll('#wPhen details[open]').forEach((d) => { const i = [...d.parentNode.children].indexOf(d); live[i] && live[i](); }); }
  let redrawT; window.addEventListener('resize', () => { clearTimeout(redrawT); redrawT = setTimeout(() => { if (built) redraw(); }, 200); });
  window.BoneloreWonders = { caption, draw(name, cv, value) { DRAW[name](cv, value, null); }, show(arg) { build(); if (arg) { const d = document.getElementById('wn-' + arg); if (d) { d.open = true; setTimeout(() => d.scrollIntoView({ block: 'center' }), 30); } } } };
})();
