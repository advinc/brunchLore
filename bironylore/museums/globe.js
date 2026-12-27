// A globe drawn by the graphics chip: one square, and the ball is worked out for each dot of it. Places are small dim gold points.
// Drag to turn it, pinch, scroll or use the plus and minus to come closer, tap to pick.
import { onStill, still } from "../access.js";
const BALL_V = `attribute vec2 a;varying vec2 v;uniform vec2 size;void main(){v=a*size;gl_Position=vec4(a,0.,1.);}`;
const BALL_F = `precision highp float;varying vec2 v;uniform float R;uniform mat3 turn;uniform sampler2D map;uniform float on,close;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
void main(){
  vec2 p=v/R;float d=dot(p,p);float px=1.5/R;float r=sqrt(d);
  vec3 sun=normalize(vec3(-.55,.62,.62));
  // A breath of warm light around the ball.
  float rim=exp(-max(r-1.,0.)*26.)*step(1.,r)*max(dot(normalize(vec3(p,.25)),sun),0.);
  vec3 air=vec3(.121,.092,.044)*rim;
  if(r>1.+px){gl_FragColor=vec4(air,air.r)*on;return;}
  vec3 n=vec3(p,sqrt(max(1.-d,0.)));vec3 q=turn*n;
  vec2 uv=vec2(atan(q.x,q.z)/6.2831853+.5,.5-asin(clamp(q.y,-1.,1.))/3.1415927);
  vec3 c=texture2D(map,uv).rgb;
  // Up close the painting would go soft, so it gets the tooth of old paper.
  c*=1.+close*((grain(v*.5+uv*4000.)-.5)*.16+(grain(v*.09+uv*900.)-.5)*.1);
  float l=max(dot(n,sun),0.);
  vec3 lit=c*(.16+.98*l);
  lit+=vec3(1.,.86,.6)*pow(max(dot(reflect(-sun,n),vec3(0.,0.,1.)),0.),22.)*.11; // Varnish.
  lit=mix(lit,vec3(.02,.02,.015),pow(1.-n.z,3.)*.75);
  float a=1.-smoothstep(1.-px,1.+px,r);
  gl_FragColor=vec4(lit*a+air*(1.-a),max(a,air.r))*on;
}`;
const DOT_V = `attribute vec3 ll;uniform mat3 back;uniform vec2 size;uniform float R,dot_,near;varying float z,lone;
void main(){lone=mix(ll.z,1.,near);float x=ll.x,y=ll.y;vec3 p=back*vec3(cos(y)*sin(x),sin(y),cos(y)*cos(x));z=p.z;gl_Position=vec4(p.xy*R/size,0.,1.);gl_PointSize=z>0.?dot_:0.;}`;
const DOT_F = `precision mediump float;varying float z,lone;uniform vec4 ink;void main(){if(z<=0.)discard;float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.35,r)*ink.a*lone*smoothstep(0.,.35,z);gl_FragColor=vec4(ink.rgb*a,a);}`;

const LINE_V = `attribute vec2 ll;uniform mat3 back;uniform vec2 size;uniform float R;varying float z;
void main(){float x=ll.x,y=ll.y;vec3 p=back*vec3(cos(y)*sin(x),sin(y),cos(y)*cos(x));z=p.z;gl_Position=vec4(p.xy*R/size,0.,1.);}`;
const LINE_F = `precision mediump float;varying float z;uniform float a;void main(){if(z<=0.)discard;gl_FragColor=vec4(vec3(.2,.12,.05)*a,a);}`;

export function hangGlobe(canvas, { map, coast, picked }) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: false });
  if (!gl) return null;
  const build = (v, f) => {
    const p = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(kind);
      gl.shaderSource(s, text); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, v === BALL_V ? "a" : "ll");
    gl.linkProgram(p);
    return { p, at: new Proxy({}, { get: (o, k) => (o[k] ??= gl.getUniformLocation(p, k)) }) };
  };
  const ball = build(BALL_V, BALL_F), dots = build(DOT_V, DOT_F), lines = build(LINE_V, LINE_F);
  const fill = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  const square = fill(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  gl.enableVertexAttribArray(0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let lon = 0.2, lat = 0.55, zoom = 1, on = 0, w = 1, h = 1, dpr = 1;
  let places = null, mask = null, spot = null, dotsN = 0, count = 0, chosen = null, chosenN = 0;
  let spin = !still.matches, go = null, asked = 0, last = 0, seen = true;
  let paper = null, shore = null, shoreN = 0, fetched = false; // The painted map, and the coasts and borders drawn over it up close.
  onStill(() => { spin = !still.matches; ask(); });
  const R = () => Math.min(w, h) * 0.45 * zoom;
  const turn = () => { // From the screen to the ball, by columns.
    const a = Math.sin(lon), b = Math.cos(lon), c = Math.sin(lat), d = Math.cos(lat);
    return [b, 0, -a, -a * c, d, -b * c, a * d, c, b * d];
  };
  const flip = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
  const ask = () => { if (!asked && seen) asked = requestAnimationFrame(draw); };

  function draw(now) {
    asked = 0;
    const gap = Math.min(50, now - last || 16); last = now;
    if (go) {
      const t = still.matches ? 1 : Math.min(1, (now - go.at) / go.long), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      lon = go.from[0] + go.by[0] * e; lat = go.from[1] + go.by[1] * e; zoom = Math.exp(go.from[2] + go.by[2] * e);
      if (t === 1) go = null;
    } else if (spin && zoom < 1.2) lon += gap * 0.00006;
    if (paper) on = Math.min(1, on + gap / (still.matches ? 1 : 700));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (paper) {
      const m = turn();
      gl.useProgram(ball.p);
      gl.bindTexture(gl.TEXTURE_2D, paper);
      gl.uniform2f(ball.at.size, w / 2, h / 2); gl.uniform1f(ball.at.R, R()); gl.uniform1f(ball.at.on, on);
      gl.uniform1f(ball.at.close, Math.min(1, Math.log2(zoom) / 4)); gl.uniformMatrix3fv(ball.at.turn, false, m);
      gl.bindBuffer(gl.ARRAY_BUFFER, square); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (zoom > 2) {
        if (!fetched) { fetched = true; draft(); }
        if (shore) {
          gl.useProgram(lines.p);
          gl.uniformMatrix3fv(lines.at.back, false, flip(m)); gl.uniform2f(lines.at.size, w / 2, h / 2); gl.uniform1f(lines.at.R, R());
          gl.uniform1f(lines.at.a, on * Math.min(.75, (zoom - 2) * .2));
          gl.bindBuffer(gl.ARRAY_BUFFER, shore); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
          gl.drawArrays(gl.LINES, 0, shoreN);
        }
      }
      if (spot) {
        gl.useProgram(dots.p);
        gl.uniformMatrix3fv(dots.at.back, false, flip(m));
        gl.uniform2f(dots.at.size, w / 2, h / 2); gl.uniform1f(dots.at.R, R());
        gl.uniform1f(dots.at.near, Math.min(1, Math.log(zoom) / 4)); // Crowded places start out faint, and fill in on the way closer.
        const big = Math.min(8, 2 + Math.log2(zoom) * .9);
        gl.uniform1f(dots.at.dot_, big * dpr);
        gl.uniform4f(dots.at.ink, 1, .92, .7, on * Math.min(.9, .62 + Math.log2(zoom) * .06));
        gl.bindBuffer(gl.ARRAY_BUFFER, spot); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.POINTS, 0, dotsN);
        if (chosen) {
          gl.bindBuffer(gl.ARRAY_BUFFER, chosen); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
          gl.uniform1f(dots.at.dot_, (big + 13) * dpr); gl.uniform4f(dots.at.ink, 1, .72, .3, .34); gl.drawArrays(gl.POINTS, 0, chosenN);
          gl.uniform1f(dots.at.dot_, (big + 3) * dpr); gl.uniform4f(dots.at.ink, 1, .93, .74, 1); gl.drawArrays(gl.POINTS, 0, chosenN);
        }
      }
    }
    if (go || on < 1 || (spin && zoom < 1.2)) ask();
  }

  new ResizeObserver(() => {
    w = canvas.clientWidth || 1; h = canvas.clientHeight || 1; dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * dpr; canvas.height = h * dpr; ask();
  }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; ask(); }).observe(canvas);

  /** The painted map. It comes as a blob, so it can be drawn from inside a locked frame too. */
  async function dress() {
    let img = await createImageBitmap(await (await fetch(map)).blob());
    const most = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    if (img.width > most) { const c = Object.assign(document.createElement("canvas"), { width: most, height: most / 2 }); c.getContext("2d").drawImage(img, 0, 0, most, most / 2); img = c; }
    paper = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, paper);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    ask();
  }
  /** Coasts and borders, fetched the first time somebody comes closer: points one after another, with 65535 where the pen lifts. */
  async function draft() {
    try {
      const it = new Uint16Array(await (await fetch(coast)).arrayBuffer()), out = [], x = (i) => (it[i] / 65534 * 2 - 1) * Math.PI, y = (i) => (it[i + 1] / 65534 - .5) * Math.PI;
      for (let i = 0; i + 3 < it.length; i += 2) if (it[i + 1] !== 65535 && it[i + 3] !== 65535 && Math.abs(it[i] - it[i + 2]) < 30000) out.push(x(i), y(i), x(i + 2), y(i + 2));
      shore = fill(new Float32Array(out)); shoreN = out.length / 2; ask();
    } catch { fetched = false; }
  }

  /** Everything within a fingertip of a point on the screen, the nearest first. */
  function near(x, y, reach) {
    if (!places) return [];
    const m = flip(turn()), r = R(), cx = x - w / 2, cy = h / 2 - y, out = [];
    for (let i = 0; i < count; i++) {
      if (mask && !mask[i]) continue;
      const a = places[2 * i], b = places[2 * i + 1], cb = Math.cos(b), X = cb * Math.sin(a), Y = Math.sin(b), Z = cb * Math.cos(a);
      if (m[2] * X + m[5] * Y + m[8] * Z < 0.05) continue;
      const dx = (m[0] * X + m[3] * Y + m[6] * Z) * r - cx, dy = (m[1] * X + m[4] * Y + m[7] * Z) * r - cy, d = dx * dx + dy * dy;
      if (d < reach * reach) out.push([d, i]);
    }
    return out.sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  }
  function plot() {
    // How alone each one is: one over how many share its patch of the map.
    const patch = (i) => Math.floor((places[2 * i] / Math.PI + 1) * 180) * 181 + Math.floor((places[2 * i + 1] / Math.PI + .5) * 180), crowd = new Uint32Array(362 * 181), all = [];
    for (let i = 0; i < count; i++) if (!mask || mask[i]) crowd[patch(i)]++;
    for (let i = 0; i < count; i++) if (!mask || mask[i]) all.push(places[2 * i], places[2 * i + 1], Math.max(.012, Math.min(1, 1.6 * crowd[patch(i)] ** -.8)));
    if (spot) gl.deleteBuffer(spot);
    spot = fill(new Float32Array(all)); dotsN = all.length / 3; ask();
  }
  function warm(list) {
    if (chosen) gl.deleteBuffer(chosen);
    chosen = null; chosenN = list.length;
    if (chosenN) chosen = fill(new Float32Array(list.flatMap((i) => [places[2 * i], places[2 * i + 1], 1])));
    ask();
  }
  const MOST = 400;
  const closer = (by) => { zoom = Math.max(1, Math.min(MOST, zoom * by)); go = null; spin = false; ask(); };
  function fly(a, b, z = zoom) {
    spin = false;
    const by = ((a - lon) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    const to = Math.max(-1.45, Math.min(1.45, b));
    go = { at: performance.now(), long: 900 + 500 * Math.min(1, Math.abs(by) + Math.abs(to - lat)), from: [lon, lat, Math.log(zoom)], by: [by, to - lat, Math.log(z / zoom)] };
    ask();
  }

  const fingers = new Map();
  let start = null, spread = 0;
  const at = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, at(e)); spin = false; go = null;
    start = fingers.size === 1 ? { at: at(e), moved: false } : null;
    if (fingers.size === 2) { const [p, q] = [...fingers.values()]; spread = Math.hypot(p[0] - q[0], p[1] - q[1]); }
  });
  canvas.addEventListener("pointermove", (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) { canvas.style.cursor = Math.hypot(at(e)[0] - w / 2, at(e)[1] - h / 2) < R() ? "grab" : ""; return; }
    const is = at(e);
    fingers.set(e.pointerId, is);
    if (fingers.size === 2) {
      const [p, q] = [...fingers.values()], now = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (spread) closer(now / spread);
      spread = now; return;
    }
    if (start && Math.hypot(is[0] - start.at[0], is[1] - start.at[1]) > 6) start.moved = true;
    if (start && !start.moved) return;
    lon -= (is[0] - was[0]) / R() / Math.max(.3, Math.cos(lat));
    lat = Math.max(-1.45, Math.min(1.45, lat + (is[1] - was[1]) / R()));
    ask();
  });
  const up = (e) => {
    if (start && !start.moved && e.type === "pointerup") {
      const [x, y] = start.at;
      if (Math.hypot(x - w / 2, y - h / 2) < R()) picked(near(x, y, e.pointerType === "touch" ? 20 : 13));
    }
    fingers.delete(e.pointerId); start = null; spread = 0;
  };
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", (e) => {
    if ((zoom <= 1 && e.deltaY > 0) || (zoom >= MOST && e.deltaY < 0)) return; // Past the ends, the page scrolls as usual.
    e.preventDefault(); closer(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .006));
  }, { passive: false });
  canvas.addEventListener("keydown", (e) => {
    const step = .25 / zoom, way = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (way) { e.preventDefault(); spin = false; go = null; lon += way[0]; lat = Math.max(-1.45, Math.min(1.45, lat + way[1])); ask(); }
    else if (e.key === "+" || e.key === "=") closer(1.5); else if (e.key === "-") closer(1 / 1.5);
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); picked(near(w / 2, h / 2, 40)); }
  });

  return {
    ready: dress(),
    warm, closer,
    /** `list` is longitude and latitude in degrees, one pair after another. */
    fill(list) { places = Float32Array.from(list, (v) => v * Math.PI / 180); count = places.length / 2; plot(); },
    /** Shows only the places marked with a 1, or all of them with null. */
    only(marks) { mask = marks; plot(); },
    /** Turns and comes closer until the places it shows, or the ones in `list`, fill the view. */
    fit(list) {
      list ??= mask ? Array.from(mask.keys()).filter((i) => mask[i]) : [];
      if (!list.length) return;
      const at = list.map((i) => { const c = Math.cos(places[2 * i + 1]); return [c * Math.sin(places[2 * i]), Math.sin(places[2 * i + 1]), c * Math.cos(places[2 * i])]; });
      let m = [0, 1, 2].map((k) => at.reduce((t, v) => t + v[k], 0) / at.length);
      const long = Math.hypot(...m) || 1; m = m.map((v) => v / long);
      const wide = at.map((v) => Math.acos(Math.min(1, v[0] * m[0] + v[1] * m[1] + v[2] * m[2]))).sort((a, b) => a - b)[Math.floor(at.length * .94)];
      fly(Math.atan2(m[0], m[2]), Math.asin(m[1]), Math.max(1, Math.min(170, .82 / Math.sin(Math.max(.0045, Math.min(1.5, wide))))));
    },
    to: (i, z) => fly(places[2 * i], places[2 * i + 1], z),
    zoom: () => zoom,
    most: MOST,
  };
}
