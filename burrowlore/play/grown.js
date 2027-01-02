// Grown-up tools in the browser: Family voice (including recorded bedtime stories) and Out and about.
// Both stay behind the grown-up times-table gate and save only in this browser.
(() => {
  const B = Burrow, { h, load, save, back } = B;
  function sure(btn, text) {
    if (btn.dataset.sure) { delete btn.dataset.sure; return true; }
    btn.dataset.sure = '1'; btn.textContent = text;
    setTimeout(() => { if (btn.dataset.sure) { delete btn.dataset.sure; btn.textContent = '✕'; } }, 4000);
    return false;
  }

  function gate(el, why, label, open) {
    const go = () => B.grownUp(() => open(), why);
    el.replaceChildren(
      h('div.blk',
        h('p', why),
        h('button.btn', { onclick: go }, label)
      )
    );
    go();
  }

  /* ---- Family voice & recorded bedtime stories ---- */
  B.room('family-voice', (el, ctx) => {
    ctx.title('🎙️ Family voice');
    let stream = null, rec = null, playing = null, urls = [], targetId = null;
    const stopMic = () => {
      try { if (rec && rec.state === 'recording') rec.stop(); } catch (e) {}
      if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    };
    const stopAudio = () => {
      if (playing) { try { playing.pause(); } catch (e) {} playing = null; }
      urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
    };
    ctx.off(() => { stopMic(); stopAudio(); });

    function show() {
      let kind = 'greeting', labelText = '', storyId = '', statusMsg = '';
      let stories = [];
      fetch(B.BASE + 'data/stories.json').then(r => r.ok ? r.json() : []).then(s => { stories = s || []; paintForm(); }).catch(() => {});

      const status = h('p.soft', { 'aria-live': 'polite' });
      const formBox = h('div.blk');
      const listBox = h('div.songs');
      const setStatus = m => { statusMsg = m; status.textContent = m; };

      function currentKeyAndTitle() {
        if (targetId) return { id: targetId.id, kind: targetId.kind, title: targetId.title };
        if (kind === 'story' && stories.length) {
          const s = stories.find(x => x.id === storyId) || stories[0];
          return { id: 'story:' + s.id, kind: 'story', title: 'Bedtime story: ' + s.title };
        }
        const t = labelText.trim() || (kind === 'story' ? 'Bedtime story' : 'Family voice greeting');
        return { id: 'clip:' + Date.now(), kind, title: t };
      }

      async function saveBlob(blob) {
        const meta = currentKeyAndTitle();
        targetId = null;
        await B.voiceDB.put({ id: meta.id, kind: meta.kind, title: meta.title, blob, at: Date.now() });
        labelText = '';
        setStatus(`Saved "${meta.title}" in this browser.`);
        paintForm();
        paintList();
      }

      function paintForm() {
        const recBtn = h('button.btn', {
          onclick: async () => {
            if (rec && rec.state === 'recording') { rec.stop(); return; }
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
              setStatus('This browser cannot record with the microphone. You can still pick an audio file from your device.');
              return;
            }
            stopMic();
            try {
              stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            } catch (e) {
              setStatus('Microphone access was not given. You can still pick an audio file from your device.');
              return;
            }
            const parts = [];
            try { rec = new MediaRecorder(stream); } catch (e) { stopMic(); setStatus('Could not start recording in this browser. Pick an audio file instead.'); return; }
            rec.ondataavailable = ev => { if (ev.data && ev.data.size) parts.push(ev.data); };
            rec.onstop = () => {
              const type = (rec && rec.mimeType) || 'audio/webm';
              stopMic();
              recBtn.textContent = '● Record';
              if (parts.length) saveBlob(new Blob(parts, { type })).catch(() => setStatus('Could not save that recording in this browser.'));
            };
            rec.start();
            recBtn.textContent = '■ Stop recording';
            setStatus('Microphone is on. Tap Stop recording when you finish.');
          }
        }, '● Record');

        const fileIn = h('input', {
          type: 'file', accept: 'audio/*', 'aria-label': 'Pick an audio file',
          onchange: async e => {
            const f = e.target.files && e.target.files[0]; e.target.value = '';
            if (!f) return;
            try { await saveBlob(f); } catch (err) { setStatus('Could not save that audio file in this browser.'); }
          }
        });

        const storyPick = stories.length ? h('select', {
          'aria-label': 'Bedtime story',
          onchange: e => { storyId = e.target.value; }
        }, stories.map(s => h('option', { value: s.id, selected: s.id === (storyId || stories[0].id) }, s.title))) : null;
        if (stories.length && !storyId) storyId = stories[0].id;

        formBox.replaceChildren(
          targetId ? h('p', h('b', `Recording again: ${targetId.title} `), h('button.pill', { onclick: () => { targetId = null; paintForm(); } }, 'Cancel')) : '',
          !targetId ? B.seg('Clip type', [['greeting', 'Family voice'], ['story', 'Bedtime story']], kind, k => { kind = k; paintForm(); }) : '',
          !targetId && kind === 'story' && storyPick ? h('label.lab', 'Pick a story', storyPick) : '',
          !targetId && kind !== 'story' ? h('label.lab', 'Label (optional)', h('input', { value: labelText, maxLength: 50, placeholder: 'Grandma says good job, Bedtime hello…', oninput: e => { labelText = e.target.value; } })) : '',
          h('div.row', recBtn),
          h('label.lab', 'Or pick an audio file from this device', fileIn)
        );
      }

      async function paintList() {
        stopAudio();
        let all = [];
        try { all = await B.voiceDB.all(); } catch (e) { listBox.replaceChildren(h('p.soft', 'Saved recordings are not available in this browser mode.')); return; }
        if (!all.length) { listBox.replaceChildren(h('p.soft', 'You have not saved any family recordings in this browser yet.')); return; }
        listBox.replaceChildren(...all.map(c => {
          const url = URL.createObjectURL(c.blob); urls.push(url);
          const playBtn = h('button.pill', {
            onclick: () => {
              if (playing && playing.dataset.cid === c.id) { playing.pause(); playing = null; playBtn.textContent = '▶ Play'; return; }
              if (playing) { playing.pause(); playing = null; }
              const a = new Audio(url); a.dataset.cid = c.id; playing = a; playBtn.textContent = '■ Stop';
              a.onended = () => { if (playing === a) playing = null; playBtn.textContent = '▶ Play'; };
              a.play().catch(() => { playBtn.textContent = '▶ Play'; setStatus('This browser could not play that audio format.'); });
            }
          }, '▶ Play');
          return h('div.idea',
            h('i', c.kind === 'story' ? '📖' : '🎙️'),
            h('span', h('b', c.title), h('small', new Date(c.at || Date.now()).toLocaleDateString())),
            h('div.row',
              playBtn,
              h('button.pill', { onclick: () => { targetId = { id: c.id, kind: c.kind, title: c.title }; paintForm(); ctx.top(); } }, 'Record again'),
              h('button.bin', { 'aria-label': `Delete ${c.title}`, onclick: ev => { if (sure(ev.currentTarget, 'Delete?')) B.voiceDB.del(c.id).then(() => { setStatus(`Deleted "${c.title}".`); paintList(); }); } }, '✕')
            )
          );
        }));
      }

      el.replaceChildren(
        h('p', 'Record yourself reading a greeting or a bedtime story, or bring in an audio file from someone far away. The microphone turns on only while you are recording.'),
        h('p.soft', 'Saved only in this browser. Clearing the browser’s data erases it.'),
        formBox, status, h('h3', 'Saved recordings'), listBox
      );
      paintForm();
      paintList();
    }

    gate(el, 'Family voice is for a grown-up.', 'Ask a grown-up to open Family voice', show);
  });

  /* ---- Out and about (typed town or ZIP only, never geolocation) ---- */
  const CATS = [
    ['📚', 'Libraries', 'public library'],
    ['🏛️', 'Museums', 'children museum'],
    ['🌳', 'Parks', 'park playground'],
    ['⛺', 'Camps', 'kids day camp'],
    ['🎨', 'Clubs', 'kids clubs and classes'],
    ['🛝', 'Play centres', 'indoor play center'],
    ['🎈', 'Party places', 'kids birthday party venue']
  ];
  const isApple = /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent || '');
  const mapUrl = q => isApple ? 'https://maps.apple.com/?q=' + encodeURIComponent(q) : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);

  B.room('out-and-about', (el, ctx) => {
    ctx.title('🚗 Out and about');
    function show() {
      let town = load('out.town', ''), favs = load('out.favs', []), trip = load('out.trip', []);
      const linksBox = h('div.tiles'), favBox = h('div.songs'), tripBox = h('div.songs');
      const saveAll = () => { save('out.town', town); save('out.favs', favs); save('out.trip', trip); };

      function paintLinks() {
        const t = town.trim();
        if (!t) { linksBox.replaceChildren(h('p.soft', 'Type a town, city or ZIP code above to open map searches. BurrowLore never asks for your device location.')); return; }
        linksBox.replaceChildren(...CATS.map(([e, label, q]) =>
          h('a.tl', { href: mapUrl(`${q} in ${t}`), target: '_blank', rel: 'noopener', 'data-grown-ok': '1' },
            h('i', { 'aria-hidden': 'true' }, e), h('b', label), h('small', t))
        ));
      }

      function paintFavs() {
        if (!favs.length) { favBox.replaceChildren(h('p.soft', 'Save places your family loves to keep them handy here.')); return; }
        favBox.replaceChildren(...favs.map((f, i) => h('div.idea',
          h('i', '⭐'),
          h('span', h('b', f.name), h('small', [f.place, f.note].filter(Boolean).join(' · '))),
          h('div.row',
            h('a.pill', { href: mapUrl([f.name, f.place].filter(Boolean).join(' ')), target: '_blank', rel: 'noopener', 'data-grown-ok': '1' }, 'Map'),
            h('button.pill', { onclick: () => { trip.push({ name: f.name, place: f.place, done: false }); saveAll(); paintTrip(); } }, '+ Trip'),
            h('button.bin', { 'aria-label': `Delete ${f.name}`, onclick: ev => { if (sure(ev.currentTarget, 'Delete?')) { favs.splice(i, 1); saveAll(); paintFavs(); } } }, '✕')
          )
        )));
      }

      function paintTrip() {
        if (!trip.length) { tripBox.replaceChildren(h('p.soft', 'Add stops from your favourites or type one below to plan an outing.')); return; }
        tripBox.replaceChildren(...trip.map((s, i) => h('div.idea',
          h('button.pill', { 'aria-pressed': !!s.done, onclick: () => { s.done = !s.done; saveAll(); paintTrip(); } }, s.done ? '✓' : String(i + 1)),
          h('span', h('b', s.name), s.place ? h('small', s.place) : ''),
          h('div.row',
            h('a.pill', { href: mapUrl([s.name, s.place].filter(Boolean).join(' ')), target: '_blank', rel: 'noopener', 'data-grown-ok': '1' }, 'Map'),
            h('button.bin', { 'aria-label': `Remove ${s.name}`, onclick: () => { trip.splice(i, 1); saveAll(); paintTrip(); } }, '✕')
          )
        )));
      }

      const townIn = h('input', { value: town, maxLength: 80, placeholder: 'Town, city or ZIP code', 'aria-label': 'Town, city or ZIP code', oninput: e => { town = e.target.value; save('out.town', town); paintLinks(); } });
      const favName = h('input', { maxLength: 80, placeholder: 'Place name (e.g. Oak Park Library)', 'aria-label': 'Favourite place name' });
      const favNote = h('input', { maxLength: 100, placeholder: 'Note (optional, e.g. storytime Tuesdays)', 'aria-label': 'Note' });
      const stopIn = h('input', { maxLength: 80, placeholder: 'Add a trip stop', 'aria-label': 'Trip stop' });

      el.replaceChildren(
        h('p', 'Type a town or ZIP code to open maps for kid-friendly places nearby, keep favourites, and plan a simple trip list. BurrowLore never asks for your device location.'),
        h('p.soft', 'Saved only in this browser. Clearing the browser’s data erases it.'),
        h('label.lab', 'Town, city or ZIP code', townIn),
        linksBox,
        h('h3', 'Saved favourites'),
        h('form.blk', { onsubmit: e => { e.preventDefault(); const n = favName.value.trim(); if (!n) return; favs.unshift({ name: n, place: town.trim(), note: favNote.value.trim() }); favName.value = ''; favNote.value = ''; saveAll(); paintFavs(); } },
          favName, favNote, h('button.btn', { type: 'submit' }, 'Save favourite')
        ),
        favBox,
        h('h3', 'Trip list'),
        h('form.row', { onsubmit: e => { e.preventDefault(); const n = stopIn.value.trim(); if (!n) return; trip.push({ name: n, place: town.trim(), done: false }); stopIn.value = ''; saveAll(); paintTrip(); } },
          stopIn, h('button.btn', { type: 'submit' }, 'Add stop'),
          h('button.pill', { type: 'button', onclick: () => { if (trip.length) { trip = []; saveAll(); paintTrip(); } } }, 'Clear trip')
        ),
        tripBox
      );
      paintLinks(); paintFavs(); paintTrip();
    }

    gate(el, 'Out and about is for a grown-up.', 'Ask a grown-up to open Out and about', show);
  });
})();
