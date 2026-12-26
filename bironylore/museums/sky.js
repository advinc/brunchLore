// The night behind the globe: the stars and constellations that are up this evening, at this time of the year, turning slowly,
// and a belt of asteroids going around. It is a picture to look at. Nothing in it can be tapped, and nothing reads it out.
const RAD = Math.PI / 180;

/** The middle of the evening sky, in degrees along the star map: what stands highest at about half past nine tonight. */
export function evening(date) {
  const days = (date - Date.UTC(2000, 0, 1, 12)) / 864e5, sun = (280.46 + 0.9856474 * days) * RAD;
  const along = Math.atan2(Math.cos(23.44 * RAD) * Math.sin(sun), Math.cos(sun)) / RAD;
  return (along + 180 - 38 + 720) % 360;
}
/** How far around the year it is, from 0 to 1. The asteroids start from there. */
export const season = (date) => (date - new Date(date.getFullYear(), 0, 1)) / (365.25 * 864e5);

// The same rocks every time, from a small made-up shuffle.
const shuffle = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function rock(random, size) {
  const c = Object.assign(document.createElement("canvas"), { width: size * 2.6, height: size * 2.6 }), x = c.getContext("2d"), m = size * 1.3;
  const edge = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * 2 * Math.PI, r = size * (.62 + random() * .42); return [m + Math.cos(a) * r * 1.12, m + Math.sin(a) * r * .84]; });
  x.beginPath();
  edge.forEach(([a, b], i) => { const [p, q] = edge[(i + 1) % edge.length]; if (!i) x.moveTo((a + p) / 2, (b + q) / 2); else x.quadraticCurveTo(a, b, (a + p) / 2, (b + q) / 2); });
  x.quadraticCurveTo(...edge[0], (edge[0][0] + edge[1][0]) / 2, (edge[0][1] + edge[1][1]) / 2);
  x.clip();
  const light = x.createRadialGradient(m - size * .5, m - size * .5, size * .1, m, m, size * 1.5);
  light.addColorStop(0, "#c9a878"); light.addColorStop(.45, "#75593a"); light.addColorStop(1, "#140e08");
  x.fillStyle = light; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 7; i++) { // Craters: a dark cup with a lit lip.
    const a = m + (random() - .5) * size * 1.5, b = m + (random() - .5) * size * 1.2, r = size * (.07 + random() * .15);
    x.fillStyle = "#1a110a88"; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill();
    x.strokeStyle = "#e6c89455"; x.lineWidth = size * .035; x.beginPath(); x.arc(a, b, r, .3, 2.1); x.stroke();
  }
  return c;
}

export async function hangSky(canvas, url) {
  const { stars, lines } = await (await fetch(url)).json();
  const x = canvas.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)"), now = new Date();
  const start = evening(now), belt = season(now) * 2 * Math.PI, random = shuffle(4711);
  const rocks = Array.from({ length: 30 }, (_, i) => {
    const size = i < 5 ? 15 + random() * 11 : 4 + random() * 7;
    return { at: random() * 2 * Math.PI, out: 1.28 + random() * .95, up: (random() - .5) * .2, pace: .75 + random() * .5, spin: (random() - .5) * .0005, turned: random() * 7, size, look: rock(random, size * 2) };
  });
  // Every point on the unit ball, once. Along the sky grows to the left, as it does when you look up.
  const ball = ([a, d]) => { const c = Math.cos(d * RAD); return [c * Math.cos(a * RAD), c * Math.sin(a * RAD), Math.sin(d * RAD)]; };
  const S = stars.map((s) => ({ p: ball(s), r: Math.max(.45, 2.3 - s[2] * .33), a: Math.min(1, Math.max(.34, 1.15 - s[2] * .15)), t: random() * 7 })), L = lines.map((l) => l.map(ball));
  let w = 1, h = 1, k = 1, seen = true, asked = 0, last = -1e9;

  function draw(time) {
    asked = 0;
    if (time - last < 45) return ask(); // About 20 pictures a second is plenty for something this slow.
    last = time;
    const t = still.matches ? 0 : time, F = Math.max(w * .5, 330), ra = (start + t * .0004) * RAD, dec = 14 * RAD;
    const sr = Math.sin(ra), cr = Math.cos(ra), sd = Math.sin(dec), cd = Math.cos(dec), my = h * .5;
    const put = ([a, b, c]) => { const f = a * cr + b * sr, z = f * cd + c * sd; if (z < -.1) return null; const s = 2 * F / (1 + z) / 1.35; return [w / 2 - (b * cr - a * sr) * s, my - (c * cd - f * sd) * s]; };
    x.setTransform(k, 0, 0, k, 0, 0);
    x.clearRect(0, 0, w, h);
    x.strokeStyle = "#d9b878"; x.globalAlpha = .36; x.lineWidth = .9; x.beginPath();
    for (const l of L) { let from = null; for (const p of l) { const q = put(p); if (q && from) { x.moveTo(...from); x.lineTo(...q); } from = q; } }
    x.stroke();
    x.fillStyle = "#fdeecb";
    for (const s of S) {
      const q = put(s.p);
      if (!q || q[0] < -4 || q[0] > w + 4 || q[1] < -4 || q[1] > h + 4) continue;
      x.globalAlpha = s.a * (still.matches ? 1 : .86 + .14 * Math.sin(t * .0011 + s.t));
      x.beginPath(); x.arc(q[0], q[1], s.r, 0, 7); x.fill();
      if (s.r > 1.6) { x.globalAlpha *= .13; x.beginPath(); x.arc(q[0], q[1], s.r * 3.6, 0, 7); x.fill(); }
    }
    const R = Math.min(w, h) * .45;
    for (const r of rocks) { // A tilted ring around the globe. The far half is smaller and dimmer.
      const a = belt + r.at + t * .000028 * r.pace, near = Math.sin(a), X = Math.cos(a) * r.out * R * Math.min(1.9, Math.max(1.05, w / h * .8)), Y = near * r.out * R * .34 + r.up * R;
      const s = r.look.width / 2 * (.72 + near * .28), tilt = -.3;
      x.save();
      x.translate(w / 2 + X * Math.cos(tilt) - Y * Math.sin(tilt), my + X * Math.sin(tilt) + Y * Math.cos(tilt)); x.rotate(r.turned + t * r.spin);
      x.globalAlpha = .74 + near * .24; x.drawImage(r.look, -s / 2, -s / 2, s, s);
      x.restore();
    }
    x.globalAlpha = 1;
    if (!still.matches) ask();
  }
  const ask = () => { if (!asked && seen) asked = requestAnimationFrame(draw); };
  new ResizeObserver(() => { w = canvas.clientWidth || 1; h = canvas.clientHeight || 1; k = Math.min(2, devicePixelRatio || 1); canvas.width = w * k; canvas.height = h * k; last = -1e9; ask(); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; ask(); }).observe(canvas);
}
