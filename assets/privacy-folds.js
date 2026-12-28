// The privacy page, folded under its own headings, with a search box. Loaded at the end of privacy.md.
// The page's words stay in privacy.md, and without this script it reads as one long page. What someone searches for stays on the page.
(() => {
  const page = document.querySelector('section.page'), $ = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  if (!page) return;
  // Puts everything between one heading and the next into a closed fold.
  const fold = (box, tag) => [...box.children].filter((e) => e.tagName === tag).map((head) => {
    const body = $('div', { className: 'pf-in' });
    for (let n = head.nextElementSibling; n && n.tagName !== tag && n.tagName !== 'H2' && n.tagName !== 'SCRIPT'; n = head.nextElementSibling) body.append(n);
    const d = $('details', { className: 'pf' }); head.replaceWith(d); d.append($('summary', {}, head), body); return d;
  });
  const sections = fold(page, 'H2');
  // The words above a section's first smaller heading are a part of their own, for the search.
  const parts = new Map(sections.map((s) => {
    const box = s.lastElementChild, first = $('div', { className: 'pf-part' });
    while (box.firstElementChild && box.firstElementChild.tagName !== 'H3') first.append(box.firstElementChild);
    box.prepend(first); return [s, [first, ...fold(box, 'H3')]];
  }));
  const all = [...page.querySelectorAll('.pf')], short = document.getElementById('short-version')?.closest('.pf');
  if (short) short.open = true;
  [...page.querySelectorAll('p')].find((p) => p.textContent.startsWith('Jump to:'))?.classList.add('pf-off'); // the closed headings are the list now

  const box = $('input', { type: 'search', id: 'pf-find', autocomplete: 'off', spellcheck: false, placeholder: 'Try an app or “microphone”' });
  const said = $('p', { id: 'pf-said' }); said.setAttribute('role', 'status');
  const every = $('button', { type: 'button', className: 'pf-all' });
  sections[0].before($('div', { className: 'pf-tools' }, $('label', { htmlFor: 'pf-find', textContent: 'Search This Page' }), box, $('div', { className: 'pf-row' }, said, every)));

  const seen = () => all.filter((d) => !d.closest('[hidden]')), allOpen = () => seen().length > 0 && seen().every((d) => d.open);
  const name = () => { every.textContent = allOpen() ? 'Collapse All' : 'Expand All'; };
  every.onclick = () => { const open = !allOpen(); seen().forEach((d) => { d.open = open; }); name(); };
  page.addEventListener('toggle', name, true); name();

  const plain = (s) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"'), ink = window.Highlight && CSS.highlights;
  let before = null;
  const paint = (words) => {
    if (!ink) return; ink.delete('privacy'); if (!words.length) return;
    const marks = new Highlight();
    for (const s of sections.filter((x) => !x.hidden)) for (let w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT), n; (n = w.nextNode());) {
      if (n.parentElement.closest('[hidden]')) continue;
      const t = plain(n.data); if (t.length !== n.data.length) continue;
      for (const word of words) for (let i = t.indexOf(word); i >= 0; i = t.indexOf(word, i + word.length)) { const r = new Range(); r.setStart(n, i); r.setEnd(n, i + word.length); marks.add(r); }
    }
    ink.set('privacy', marks);
  };
  const find = () => {
    const words = plain(box.value).split(/\s+/).filter(Boolean), has = (e) => { const t = plain(e.textContent); return words.every((w) => t.includes(w)); };
    if (!words.length) { // back to how it was before the search
      for (const s of sections) { s.hidden = false; parts.get(s).forEach((p) => { p.hidden = false; }); }
      if (before) { all.forEach((d) => { d.open = before.has(d); }); before = null; }
      said.textContent = ''; paint([]); return name();
    }
    before ||= new Set(all.filter((d) => d.open));
    let count = 0;
    for (const s of sections) {
      const title = has(s.firstElementChild), mine = parts.get(s), hits = mine.filter(has), show = title || hits.length > 0 || has(s);
      s.hidden = !show; if (!show) continue; count++; s.open = true;
      const some = !title && hits.length > 0;
      mine.forEach((p) => { p.hidden = some && !hits.includes(p); if (p.tagName === 'DETAILS') p.open = !title || hits.includes(p); });
    }
    said.textContent = count ? `Found in ${count} ${count === 1 ? 'section' : 'sections'}.` : 'Nothing here has that. Try a shorter word.';
    paint(words); name();
  };
  box.addEventListener('input', find);
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.value) { e.preventDefault(); box.value = ''; find(); } });

  // Links to a section, such as /privacy/#blotlore, open all of it.
  const go = (id) => {
    let at; try { at = id && document.getElementById(decodeURIComponent(id)); } catch { return; }
    if (!at || !page.contains(at)) return;
    if (box.value) { box.value = ''; find(); }
    const own = at.closest('.pf'); if (!own) return;
    for (let d = own; d; d = d.parentElement.closest('.pf')) d.open = true;
    if (/^H[23]$/.test(at.tagName)) own.querySelectorAll('.pf').forEach((d) => { d.open = true; });
    at.scrollIntoView();
  };
  addEventListener('hashchange', () => go(location.hash.slice(1)));
  page.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash) go(a.hash.slice(1)); });
  if (location.hash) { go(location.hash.slice(1)); addEventListener('load', () => go(location.hash.slice(1)), { once: true }); }

  let printing = null;
  addEventListener('beforeprint', () => { printing = new Set(all.filter((d) => d.open)); all.forEach((d) => { d.open = true; }); });
  addEventListener('afterprint', () => { if (printing) all.forEach((d) => { d.open = printing.has(d); }); printing = null; });
})();
