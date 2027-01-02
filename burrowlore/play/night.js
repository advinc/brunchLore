// Good night: bedtime stories read aloud page by page, and sounds to fall asleep to.
(() => {
  const B = Burrow, { h, say, load, save, back } = B; let shelf; const stories = () => shelf || (shelf = fetch(B.BASE + 'data/stories.json').then(r => r.json()).catch(e => { shelf = null; throw e; }));
  const THEMES = { spooky: ['👻', 'Spooky', 'Tales from the Brothers Grimm', ''], christmas: ['🎄', 'Christmas'], morals: ['🕷️', 'Morals and cultures', 'Anansi the Spider, from West Africa', 'Fables from Aesop'], animals: ['🐰', 'Animal friends'], rhymes: ['🌙', 'Rhymes'] };
  B.room('stories', (el, ctx) => {
    el.classList.add('night'); let all; const line = s => h('button.song', { onclick: () => read(s, 0) }, h('u', s.emoji), h('span', h('b', s.title), h('small', `${s.author}, ${s.year}`)));
    const list = () => { ctx.title('📖 Bedtime stories'); ctx.top(); el.replaceChildren(h('p.soft', h('a.pill', { href: '#family-voice' }, '🎙️ Record a bedtime story (grown-ups)')), ...Object.entries(THEMES).map(([k, [e, t, hi, lo]]) => { const mine = all.filter(s => s.theme === k), a = mine.filter(s => s.highlight), b = mine.filter(s => !s.highlight); return h('details.sub', { open: k === load('storytheme', ''), ontoggle: ev => { if (ev.currentTarget.open) save('storytheme', k); } }, h('summary', h('span', `${e} ${t}`, h('small', B.c.themeInside[k]))), h('div.songs', a.length && hi && h('h4', { ariaLevel: '3' }, hi), a.map(line), a.length && b.length && lo && h('h4', { ariaLevel: '3' }, lo), b.map(line))); })); };
    function read(s, p) {
      let on = false, famAudio = null, famUrl = null; ctx.title(s.title); const page = h('div.storypage', { tabIndex: 0 }), count = h('small'), famBox = h('div.row'), go = h('button.btn', { onclick: () => { on = !on; paint(); if (on) aloud(); else B.hush(); } }), prev = h('button.btn.quiet', { 'aria-label': 'Page before', onclick: () => turn(-1) }, '←'), next = h('button.btn.quiet', { 'aria-label': 'Next page', onclick: () => turn(1) }, '→');
      const stopFam = () => { if (famAudio) { try { famAudio.pause(); } catch (e) {} famAudio = null; } if (famUrl) { URL.revokeObjectURL(famUrl); famUrl = null; } };
      B.voiceDB.get('story:' + s.id).then(rec => {
        if (!rec || !ctx.alive()) return;
        const btn = h('button.pill', { onclick: () => {
          if (famAudio) { stopFam(); btn.textContent = '🎙️ Play family recording'; return; }
          B.hush(); on = false; paint();
          famUrl = URL.createObjectURL(rec.blob); famAudio = new Audio(famUrl); btn.textContent = '■ Stop family recording';
          famAudio.onended = () => { stopFam(); btn.textContent = '🎙️ Play family recording'; };
          famAudio.play().catch(() => { stopFam(); btn.textContent = '🎙️ Play family recording'; });
        } }, '🎙️ Play family recording');
        famBox.replaceChildren(btn);
      }).catch(() => {});
      const paint = () => { page.replaceChildren(p === 0 ? h('i.big', s.emoji) : '', ...s.pages[p].split('\n\n').map(t => h('p', t.split('\n').flatMap((l, i) => i ? [h('br'), l] : [l])))); page.scrollTop = 0; count.textContent = `${p + 1} of ${s.pages.length}`; go.textContent = on ? '⏸ Stop reading' : '▶ Read to me'; prev.disabled = !p; next.disabled = p === s.pages.length - 1; };
      const aloud = () => { const at = p; say(s.pages[p]).then(ok => { if (!ok || !on || at !== p) return; if (p < s.pages.length - 1) { p++; paint(); aloud(); } else { on = false; paint(); } }); }, turn = d => { p += d; B.hush(); paint(); if (on) aloud(); };
      let lock; if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { lock = l; if (!ctx.alive()) l.release(); }).catch(() => {}); ctx.off(() => { stopFam(); lock && lock.release().catch(() => {}); });
      el.replaceChildren(back('All stories', () => { on = false; stopFam(); B.hush(); list(); }), famBox, page, h('div.row.nav2', prev, go, next), count); paint(); ctx.top();
    }
    stories().then(s => { all = s; if (ctx.alive()) list(); }).catch(() => el.append(h('p', 'The stories could not load. Check the internet and try again.')));
  });
  B.room('night-sounds', (el, ctx) => {
    el.classList.add('night'); ctx.keepMusic(); const G = { nature: '🌧️ Nature sounds', classical: '🎹 Quiet classical', jazz: '🎷 Soft jazz and ragtime', world: '🌍 Around the world' }, groups = [...new Set(B.c.night.map(s => s.group))]; let mins = load('sleep', 0);
    const lit = () => el.querySelectorAll('[data-song]').forEach(b => { const on = b.dataset.song === B.music.id; b.setAttribute('aria-pressed', on); b.querySelector('u').textContent = on ? '■' : '▶'; }); B.music.on.add(lit); ctx.off(() => B.music.on.delete(lit));
    const timer = () => { clearTimeout(B.sleep); if (mins && B.music.id) B.sleep = setTimeout(() => { const a = B.music.el; if (!a) return; let v = a.volume; const f = setInterval(() => { v -= .02; if (v <= 0 || B.music.el !== a) { clearInterval(f); if (B.music.el === a) B.music.stop(); } else a.volume = v; }, 200); }, mins * 6e4); };
    el.append(h('div.row', h('b', '⏲ Stop after'), B.seg('Sleep timer', [[0, 'Keep playing'], [15, '15 min'], [30, '30 min'], [60, '1 hour']], mins, m => { mins = m; save('sleep', m); timer(); })), ...groups.flatMap(g => [h('h3', G[g] || B.cap(g)), h('div.songs', B.c.night.filter(s => s.group === g).map(s => h('button.song', { 'data-song': s.id, onclick: () => { B.music.toggle(s.id, { vol: Math.min(1, .45 * (s.gain || 1)) }); timer(); } }, h('u', '▶'), h('span', h('b', s.title), h('small', s.by)))))]), h('p.soft', 'The sound keeps playing when you close this page of BurrowLore, until you stop it or the timer ends.')); lit();
  });
})();
