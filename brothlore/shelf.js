// Search: every word you type has to match a book's title, author, cuisine, skill or dishes, or a country's name. Nothing leaves this page.
(() => {
  const q = document.getElementById('q'), hits = document.getElementById('hits'), all = document.getElementById('all');
  if (!q) return;
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const books = [...document.querySelectorAll('[data-q]')].map(el => ({ to: el.dataset.to || '#' + el.id, title: el.dataset.title, by: el.dataset.by, text: plain(el.dataset.q) }));
  const list = hits.tagName === 'UL';
  q.addEventListener('input', () => {
    const words = plain(q.value).split(/\s+/).filter(Boolean), found = words.length ? books.filter(b => words.every(w => b.text.includes(w))) : [];
    hits.hidden = !words.length; if (all) all.hidden = !!words.length;
    hits.replaceChildren(...found.map(b => {
      const a = document.createElement('a'), s = document.createElement('span'), t = document.createElement('b'), m = document.createElement('small');
      a.href = b.to; t.textContent = b.title; m.textContent = b.by; s.append(t, m); a.append(s);
      if (!list) { a.className = 'set'; return a; }
      const li = document.createElement('li'); li.append(a); return li;
    }));
    if (words.length && !found.length) { const p = document.createElement(list ? 'li' : 'p'); p.className = 'none'; p.textContent = 'Nothing on the shelf matches that yet. Try a cuisine, such as Thai.'; hits.append(p); }
  });
})();

// Tap Chef Butter and he picks a book for you.
(() => {
  const chef = document.getElementById('chef'), say = document.getElementById('say');
  if (!chef) return;
  const books = [...document.querySelectorAll('.pop.book')], lines = say.dataset.picks.split('|');
  let last = -1, n = 0;
  chef.addEventListener('click', () => {
    let i; do i = Math.floor(Math.random() * books.length); while (i === last); last = i;
    const a = document.createElement('a');
    a.href = '#' + books[i].id; a.textContent = books[i].dataset.title;
    say.replaceChildren(lines[n++ % lines.length], a);
    chef.classList.remove('nod'); void chef.offsetWidth; chef.classList.add('nod');
  });
})();

// On a phone the pot holds two ladlefuls of cuisines. Stirring brings up the other one.
(() => {
  const broth = document.getElementById('broth'), stir = document.getElementById('stir');
  if (!stir) return;
  stir.hidden = false;
  stir.addEventListener('click', () => {
    const two = broth.classList.toggle('two');
    stir.lastElementChild.textContent = two ? 'Stir back' : 'Stir for more';
    broth.classList.remove('swirl'); void broth.offsetWidth; broth.classList.add('swirl');
  });
})();
