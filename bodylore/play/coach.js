// BodyLore browser Camera Coach: lazy-loaded only when the user presses "Camera coach".
// Follows BodyLore/Judge.swift, Forms.swift and Coach.swift on-device using MediaPipe Pose Landmarker (Apache-2.0).
// Video stays in this browser, is never saved or sent, and stops immediately when the user leaves or hides the tab.
(() => {
  const P = window.BodyPlay;
  if (!P) return;
  const { h, C, BASE } = P;
  const PARTS = ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'];
  const MP_LEFT = { shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27 };
  const MP_RIGHT = { shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28 };
  const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];

  /* ---- Pose math & FormJudge (ported directly from Judge.swift) ---- */
  function posePoints(poseIdx) {
    const raw = C.poses[poseIdx];
    const flat = raw[0], p = [];
    for (let i = 0; i < 36; i += 2) p.push({ x: flat[i], y: flat[i + 1] });
    return { p, front: !!raw[1] };
  }
  function angleDeg(a, j, b) {
    let d = Math.abs(Math.atan2(a.y - j.y, a.x - j.x) - Math.atan2(b.y - j.y, b.x - j.x)) * 180 / Math.PI;
    if (d > 180) d = 360 - d;
    return d;
  }
  function tiltDeg(a, b) { return Math.atan2(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) * 180 / Math.PI; }

  function targetAngles(frames, a, j, b, quick) {
    const ds = frames.map(f => angleDeg(f.p[a], f.p[j], f.p[b]));
    const start = Math.round(ds[0]);
    let goal = start, bestDiff = -1;
    for (const d of ds) {
      const diff = Math.abs(d - start);
      if (diff > bestDiff) { bestDiff = diff; goal = Math.round(d); }
    }
    if (quick && bestDiff < 20) goal = Math.round(ds[Math.floor(ds.length / 2)]);
    return { start, goal };
  }

  function easeBody(prev, next, k = 0.55) {
    if (!prev) return next;
    const mix = (a, b) => {
      const out = { ...b };
      for (const part of PARTS) {
        if (b[part] && a[part]) {
          out[part] = {
            at: { x: a[part].at.x + (b[part].at.x - a[part].at.x) * k, y: a[part].at.y + (b[part].at.y - a[part].at.y) * k },
            sure: b[part].sure
          };
        }
      }
      return out;
    };
    return { left: mix(prev.left, next.left), right: mix(prev.right, next.right) };
  }

  function landmarksToBody(lms, w, hgt) {
    const left = {}, right = {};
    for (const part of PARTS) {
      const l = lms[MP_LEFT[part]], r = lms[MP_RIGHT[part]];
      if (l) left[part] = { at: { x: l.x * w, y: l.y * hgt }, sure: l.visibility != null ? l.visibility : 0.8 };
      if (r) right[part] = { at: { x: r.x * w, y: r.y * hgt }, sure: r.visibility != null ? r.visibility : 0.8 };
    }
    return { left, right };
  }

  class FormJudge {
    constructor(name) {
      this.ok = false;
      if (name === 'Seated calf raise') return;
      const form = C.forms[name], cues = C.cues[name];
      if (!form || !cues || !form.frames || !form.frames.length) return;
      const frames = form.frames.map(posePoints);
      this.quick = (form.beat || 1.6) < 0.6;
      const found = [], words = [];
      let line = false, bridge = null;
      for (const c of cues) {
        let t = null;
        if (c[0] === 'angle') t = [c[1], c[2], c[3]];
        else if (c[0] === 'line' && c[1] === 1 && (c[2] === 14 || c[2] === 13)) { t = [1, 12, c[2]]; line = c[2] === 14; }
        else if (c[0] === 'pin' && typeof c[3] === 'string') words.push(c[3]);
        if (t) {
          const g = targetAngles(frames, t[0], t[1], t[2], this.quick);
          const ang = { a: t[0], j: t[1], b: t[2], start: g.start, goal: g.goal };
          found.push(ang);
          if (c[0] === 'line' && t[0] === 1 && t[1] === 12 && t[2] === 13) bridge = ang;
        }
      }
      const best = bridge || found.reduce((a, b) => !a || Math.abs(b.goal - b.start) > Math.abs(a.goal - a.start) ? b : a, null);
      if (!best) return;
      this.ok = true;
      this.main = best;
      this.others = found.filter(x => x.j !== best.j);
      this.pins = words;
      this.hipLine = line;
      this.goal = Math.round(best.goal);
      this.start = Math.round(best.start);
      this.moves = Math.abs(best.goal - best.start) >= 20;
      const f = frames[0];
      const g = frames.reduce((a, b) => Math.abs(angleDeg(b.p[best.a], b.p[best.j], b.p[best.b]) - best.start) > Math.abs(angleDeg(a.p[best.a], a.p[best.j], a.p[best.b]) - best.start) ? b : a, f);
      this.side = !f.front;
      this.lopsided = frames.some(fr => Math.hypot(fr.p[10].x - fr.p[13].x, fr.p[10].y - fr.p[13].y) > 15);
      this.standing = tiltDeg(f.p[1], f.p[2]) < 15;
      this.lean = tiltDeg(g.p[1], g.p[2]);
      this.reps = 0;
      this.scores = [];
      this.peak = 0;
      this.inRep = false;
      this.began = 0;
      this.faults = new Set();
      this.sureEnough = 0.3;
    }

    spot(i, near, far) {
      switch (i) {
        case 1: case 6: return near.shoulder;
        case 2: case 12: return near.hip;
        case 7: return near.elbow;
        case 8: return near.wrist;
        case 13: return near.knee;
        case 14: return near.ankle;
        case 3: return far.shoulder;
        case 4: return far.elbow;
        case 5: return far.wrist;
        case 9: return far.hip;
        case 10: return far.knee;
        case 11: return far.ankle;
        default: return null;
      }
    }

    measure(m, near, far) {
      const a = this.spot(m.a, near, far), j = this.spot(m.j, near, far), b = this.spot(m.b, near, far);
      if (!a || !j || !b || Math.min(a.sure, j.sure, b.sure) < this.sureEnough) return null;
      return [angleDeg(a.at, j.at, b.at), j.at];
    }

    progress(v) { return this.moves ? (v - this.main.start) / (this.main.goal - this.main.start) : 1 - Math.abs(v - this.main.goal) / 60; }

    reach() {
      const more = this.main.goal > this.main.start;
      if (this.main.j === 13 && this.moves && !more && !this.standing) return 'Reach a little lower, as long as your back stays down.';
      if (this.main.j === 13) return !this.moves ? `Bend your knees to about ${this.goal}°.` : more ? 'Straighten your leg a little more.' : `Sink a little lower, toward ${this.goal}°, if it feels good.`;
      if (this.main.j === 7) return !this.moves ? `Set your elbows at about ${this.goal}°.` : `Bend your elbows a little more, toward ${this.goal}°.`;
      if (this.main.a === 11) return 'Lift your leg a little higher.';
      if (this.hipLine) return 'Make one long line from shoulders to feet.';
      if (this.main.b === 13 && more && !this.standing) return 'Lift your hips a little higher.';
      if (this.quick) return 'Lift your knees a little higher.';
      return this.standing ? `Push your hips further back, toward ${this.goal}°.` : `Aim for about ${this.goal}° at your hips.`;
    }

    match() { return this.scores.length ? Math.round((this.scores.reduce((s, x) => s + x, 0) / this.scores.length) * 100) : null; }

    read(body, time) {
      const r = { seen: false, now: null, atGoal: false, mainJoint: null, tip: null, rep: false, holding: false };
      const trust = l => Object.values(l).reduce((s, x) => s + (x ? x.sure : 0), 0);
      const rightFirst = !this.side || trust(body.right) >= trust(body.left);
      let near = rightFirst ? body.right : body.left, far = rightFirst ? body.left : body.right;
      if (this.lopsided && !this.quick) {
        const mn = this.measure(this.main, near, far), mf = this.measure(this.main, far, near);
        if (mn && mf) {
          const pn = this.progress(mn[0]), pf = this.progress(mf[0]);
          if (this.standing && this.main.goal > this.main.start ? pf < pn : pf > pn) { const t = near; near = far; far = t; }
        }
      }
      const m = this.measure(this.main, near, far);
      if (!m) { r.tip = 'Step back until I can see your whole body.'; return r; }
      const [now, joint] = m;
      r.seen = true; r.now = now; r.mainJoint = joint;
      const p = this.progress(now);
      r.atGoal = this.moves ? p >= 0.85 : Math.abs(now - this.main.goal) <= 15;

      let tip = null;
      if (this.side && body.left.shoulder && body.right.shoulder && near.hip && Math.min(body.left.shoulder.sure, body.right.shoulder.sure) > 0.5) {
        const trunk = Math.max(0.001, Math.hypot(body.left.shoulder.at.x - near.hip.at.x, body.left.shoulder.at.y - near.hip.at.y));
        if (Math.abs(body.left.shoulder.at.x - body.right.shoulder.at.x) / trunk > 0.62 && this.standing) tip = 'Turn sideways to the screen, so I can read your angles.';
      }
      const turned = tip != null;
      const s = near.shoulder, hip = near.hip;
      if (s && hip) {
        if (!tip && this.standing && this.side && this.lean <= 40 && tiltDeg(s.at, hip.at) > this.lean + 20) tip = 'Lift your chest a little.';
        if (!tip && this.hipLine && near.ankle && near.ankle.sure >= this.sureEnough) {
          const k = near.ankle, d = Math.max(0.001, Math.hypot(k.at.x - s.at.x, k.at.y - s.at.y)), flat = tiltDeg(s.at, k.at) > 45;
          const t = ((hip.at.x - s.at.x) * (k.at.x - s.at.x) + (hip.at.y - s.at.y) * (k.at.y - s.at.y)) / (d * d);
          const lx = s.at.x + (k.at.x - s.at.x) * t, ly = s.at.y + (k.at.y - s.at.y) * t;
          if (Math.hypot(hip.at.x - lx, hip.at.y - ly) / d > 0.075) {
            tip = !flat ? 'Bring your hips in line with your shoulders and feet.' : hip.at.y > ly ? 'Lift your hips into one long line.' : 'Lower your hips into one long line.';
          }
        }
        const stacked = (words, a, b, say) => {
          if (!tip && this.pins.includes(words) && p > 0.6 && a && b && Math.min(a.sure, b.sure) >= this.sureEnough && tiltDeg(a.at, b.at) > 25) tip = say;
        };
        stacked('Knee over ankle', near.knee, near.ankle, 'Bring your knee back over your ankle.');
        stacked('Elbow under shoulder', s, near.elbow, 'Move your elbow under your shoulder.');
        stacked('Under shoulders', s, near.wrist, 'Bring your hands under your shoulders.');
      }
      if (tip) { r.tip = tip; if (this.inRep || !this.moves) this.faults.add(tip); }
      if (turned) return r;

      if (this.moves) {
        if (p > 0.3 && !this.inRep) { this.inRep = true; this.peak = 0; this.began = time; this.faults.clear(); }
        if (this.inRep) this.peak = Math.max(this.peak, p);
        if (p > 1.35 && Math.abs(now - this.main.goal) > 20 && !r.tip) r.tip = `That is plenty. Stop at about ${this.goal}°.`;
        if (this.inRep && p < 0.2) {
          this.inRep = false;
          if (this.peak >= 0.45 && time - this.began > (this.quick ? 0.15 : 0.5)) {
            this.reps += 1; r.rep = true;
            this.scores.push(Math.max(0.4, Math.min(1, this.peak) - Math.min(0.3, 0.15 * this.faults.size)));
          }
          if (this.peak < 0.8) r.tip = this.reach();
          else if (!this.faults.size && !r.tip) r.tip = ['Clean rep.', 'Lovely form.', 'That is the angle.', 'Just like that.'][this.reps % 4];
        }
      } else {
        const rest = this.others.every(o => { const om = this.measure(o, near, far); return !om || Math.abs(om[0] - o.goal) <= 25; });
        r.holding = Math.abs(now - this.main.goal) <= 22 && rest;
        if (!r.tip) r.tip = r.holding ? 'Good. Hold it there and breathe.' : this.reach();
      }
      return r;
    }
  }

  /* ---- Lazy MediaPipe Pose Landmarker loader (self-hosted on brunchlore.com, Apache-2.0) ---- */
  let lmPromise = null;
  function loadLandmarker(onStatus) {
    if (lmPromise) return lmPromise;
    lmPromise = (async () => {
      onStatus && onStatus('Loading the on-device pose model…');
      const chunks = {};
      const prev = window.beatloreOnline;
      window.beatloreOnline = { ...(prev || {}), put(k, i, s) { (chunks[k] = chunks[k] || [])[i] = s; if (prev && prev.put) prev.put(k, i, s); } };
      const loadJs = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error('Could not load ' + u)); document.head.append(s); });
      const files = [
        '/beatlore/parts/loader-689b396994.js',
        '/beatlore/parts/wasm-1-7f94f3e330.js', '/beatlore/parts/wasm-2-440737aa66.js', '/beatlore/parts/wasm-3-662358b272.js',
        '/beatlore/parts/pose-1-1344973c1b.js', '/beatlore/parts/pose-2-6279679aa6.js', '/beatlore/parts/pose-3-caec83dd09.js'
      ];
      await Promise.all(files.map(loadJs));
      async function unpack(k) {
        const b64 = (chunks[k] || []).join('');
        const bin = atob(b64), bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      }
      const [loader, wasm, pose] = await Promise.all(['d-loader', 'd-wasm', 'd-pose'].map(unpack));
      const loaderUrl = URL.createObjectURL(new Blob([loader], { type: 'application/javascript' }));
      const wasmUrl = URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' }));
      const { PoseLandmarker } = await import(BASE + 'play/mediapipe-vision.mjs?v=1');
      return PoseLandmarker.createFromOptions({ wasmLoaderPath: loaderUrl, wasmBinaryPath: wasmUrl }, {
        baseOptions: { modelAssetBuffer: pose, delegate: 'CPU' },
        runningMode: 'IMAGE', numPoses: 1, minPoseDetectionConfidence: 0.3, minPosePresenceConfidence: 0.3
      });
    })().catch(e => { lmPromise = null; throw e; });
    return lmPromise;
  }

  /* ---- Live Camera Coach view mounted inside a Trial move ---- */
  function startCamera(host, moveName, opts) {
    const judge = new FormJudge(moveName);
    const status = h('p.small', { role: 'status', 'aria-live': 'polite' }, 'Starting camera…');
    const scoreEl = h('p.small', '');
    const wrap = h('div.cambox', { style: 'position:relative;border-radius:14px;overflow:hidden;background:#0e0c14;max-width:340px;margin:0 auto 10px' });
    const vid = h('video', { playsInline: true, muted: true, style: 'display:block;width:100%;height:auto;transform:scaleX(-1)' });
    const cv = h('canvas', { style: 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transform:scaleX(-1)' });
    const sample = document.createElement('canvas');
    wrap.append(vid, cv);
    const closeBtn = h('button.pill', { onclick: () => stop('Switched back to tap to count.') }, 'Use tap to count');
    const box = h('div.stack.mid', wrap, status, scoreEl, h('div.flow', closeBtn), h('p.small', 'Video stays in this browser, is never saved or sent, and stops when you leave.'));
    host.replaceChildren(box);

    let stream = null, alive = true, raf = 0, lastAt = 0, eased = null, heldMs = 0, lastTick = 0, lastTip = '', lastTipAt = 0;

    function stop(reason) {
      if (!alive) return;
      alive = false;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onHide);
      removeEventListener('pagehide', onPageHide);
      if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
      try { vid.srcObject = null; } catch (e) {}
      opts && opts.onStop && opts.onStop(reason);
    }
    const onHide = () => { if (document.hidden) stop('Camera stopped when you left the tab.'); };
    const onPageHide = () => stop();
    document.addEventListener('visibilitychange', onHide);
    addEventListener('pagehide', onPageHide);

    if (!judge.ok) {
      status.textContent = 'Camera coach does not measure angles for this move. Use tap to count below.';
      wrap.hidden = true;
      return stop;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      status.textContent = 'This browser cannot open the camera. You can tap to count instead.';
      wrap.hidden = true;
      return stop;
    }

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      } catch (e) {
        if (!alive) return;
        status.textContent = 'Camera permission was not given. You can tap to count instead.';
        wrap.hidden = true;
        return;
      }
      if (!alive) { stream.getTracks().forEach(t => t.stop()); stream = null; return; }
      vid.srcObject = stream;
      try { await vid.play(); } catch (e) {}

      let lm;
      try {
        lm = await loadLandmarker(msg => { if (alive) status.textContent = msg; });
      } catch (e) {
        if (!alive) return;
        status.textContent = 'The pose model could not load right now. You can tap to count instead.';
        return;
      }
      if (!alive) return;
      status.textContent = 'Step back until I can see your whole body.';

      const drawOverlay = (lms, atGoal) => {
        if (!vid.videoWidth || !vid.videoHeight) return;
        if (cv.width !== vid.videoWidth || cv.height !== vid.videoHeight) { cv.width = vid.videoWidth; cv.height = vid.videoHeight; }
        const ctx = cv.getContext('2d');
        ctx.clearRect(0, 0, cv.width, cv.height);
        if (!lms) return;
        ctx.strokeStyle = atGoal ? '#5CC8C2' : '#E9B949';
        ctx.lineWidth = 3;
        for (const [a, b] of BONES) {
          const pa = lms[a], pb = lms[b];
          if (!pa || !pb || Math.min(pa.visibility ?? 1, pb.visibility ?? 1) < 0.3) continue;
          ctx.beginPath(); ctx.moveTo(pa.x * cv.width, pa.y * cv.height); ctx.lineTo(pb.x * cv.width, pb.y * cv.height); ctx.stroke();
        }
        ctx.fillStyle = '#FFFDF8';
        for (const idx of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
          const pt = lms[idx];
          if (!pt || (pt.visibility ?? 1) < 0.3) continue;
          ctx.beginPath(); ctx.arc(pt.x * cv.width, pt.y * cv.height, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      };

      const loop = (now) => {
        if (!alive) return;
        raf = requestAnimationFrame(loop);
        if (now - lastAt < 100 || !vid.videoWidth || vid.readyState < 2) return;
        const dt = lastTick ? now - lastTick : 0;
        lastTick = now; lastAt = now;
        const sw = 320, sh = Math.max(180, Math.round(vid.videoHeight * (sw / vid.videoWidth)));
        if (sample.width !== sw || sample.height !== sh) { sample.width = sw; sample.height = sh; }
        sample.getContext('2d').drawImage(vid, 0, 0, sw, sh);
        let lms = null;
        try { const out = lm.detect(sample); lms = out && out.landmarks && out.landmarks[0] || null; } catch (e) {}
        if (!lms) { drawOverlay(null, false); status.textContent = 'Step back until I can see your whole body.'; return; }
        const body = landmarksToBody(lms, sw, sh);
        eased = easeBody(eased, body, 0.55);
        const r = judge.read(eased, now / 1000);
        drawOverlay(lms, r.atGoal || r.holding);
        if (r.tip && (r.tip !== lastTip || now - lastTipAt > 2500)) {
          lastTip = r.tip; lastTipAt = now; status.textContent = r.tip;
        }
        const m = judge.match();
        const angleTxt = r.now != null ? `Angle: ${Math.round(r.now)}° (target ${judge.goal}°)` : '';
        scoreEl.textContent = [angleTxt, m != null ? `Form: ${m}%` : ''].filter(Boolean).join(' · ');
        if (r.rep && opts && opts.onRep) opts.onRep(judge.reps, m);
        if (!judge.moves && r.holding && dt > 0 && dt < 500) {
          heldMs += dt;
          if (heldMs >= 1000) { const s = Math.floor(heldMs / 1000); heldMs -= s * 1000; opts && opts.onHold && opts.onHold(s); }
        }
      };
      raf = requestAnimationFrame(loop);
    })();

    return stop;
  }

  P.Coach = { FormJudge, landmarksToBody, easeBody, startCamera };
})();
