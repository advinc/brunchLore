// Search: every word you type has to match a book's title, author, cuisine, skill or dishes. Nothing leaves this page.
(() => {
  const q = document.getElementById('q'), hits = document.getElementById('hits'), all = document.getElementById('all');
  if (!q) return;
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const books = [...document.querySelectorAll('[data-q]')].map(el => ({ id: el.id, title: el.dataset.title, by: el.dataset.by, text: plain(el.dataset.q) }));
  const list = hits.tagName === 'UL';
  q.addEventListener('input', () => {
    const words = plain(q.value).split(/\s+/).filter(Boolean), found = words.length ? books.filter(b => words.every(w => b.text.includes(w))) : [];
    hits.hidden = !words.length; if (all) all.hidden = !!words.length;
    hits.replaceChildren(...found.map(b => {
      const a = document.createElement('a'), s = document.createElement('span'), t = document.createElement('b'), m = document.createElement('small');
      a.href = '#' + b.id; t.textContent = b.title; m.textContent = b.by; s.append(t, m); a.append(s);
      if (!list) { a.className = 'set'; return a; }
      const li = document.createElement('li'); li.append(a); return li;
    }));
    if (words.length && !found.length) { const p = document.createElement(list ? 'li' : 'p'); p.className = 'none'; p.textContent = 'Nothing on the shelf matches that yet. Try a cuisine, such as Thai.'; hits.append(p); }
  });
})();
