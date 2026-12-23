// Search: every word you type has to match a book's title, author, cuisine, skill or dishes, or a country's name. Nothing leaves this page.
(() => {
  const q = document.getElementById('q'), hits = document.getElementById('hits'), all = document.getElementById('all');
  if (!q) return;
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const books = [...document.querySelectorAll('[data-q]')].map(el => ({ to: el.dataset.to || '#' + el.id, title: el.dataset.title, by: el.dataset.by, text: plain(el.dataset.q) }));
  const list = hits.tagName === 'UL', grumbles = q.dataset.none.split('|');
  let misses = -1, lost = false;
  q.addEventListener('input', () => {
    const words = plain(q.value).split(/\s+/).filter(Boolean), found = words.length ? books.filter(b => words.every(w => b.text.includes(w))) : [];
    hits.hidden = !words.length; if (all) all.hidden = !!words.length;
    hits.replaceChildren(...found.map(b => {
      const a = document.createElement('a'), s = document.createElement('span'), t = document.createElement('b'), m = document.createElement('small');
      a.href = b.to; t.textContent = b.title; m.textContent = b.by; s.append(t, m); a.append(s);
      if (!list) { a.className = 'set'; return a; }
      const li = document.createElement('li'); li.append(a); return li;
    }));
    if (words.length && !found.length) { const p = document.createElement(list ? 'li' : 'div'), box = document.createElement('div'), chef = new Image(108, 120), says = document.createElement('p'), tip = document.createElement('p');
      if (!lost) misses++; box.className = 'says'; chef.className = 'chefart'; chef.src = 'img/chef-face.webp'; chef.alt = ''; says.className = 'say'; says.textContent = grumbles[misses % grumbles.length]; box.append(chef, says);
      p.className = 'none'; tip.textContent = 'Nothing on the shelf matches that yet. Try a cuisine, such as Thai.'; p.append(box, tip); hits.append(p); }
    lost = words.length > 0 && !found.length;
  });
})();

// Tap Chef de Lore and he picks a book for you.
(() => {
  const chef = document.getElementById('chef'), say = document.getElementById('say');
  if (!chef) return;
  const books = [...document.querySelectorAll('.pop.book')], lines = say.dataset.picks.split('|');
  say.textContent = document.querySelector('.tonight:not([hidden])').dataset.say;
  let last = -1, n = 0;
  chef.addEventListener('click', () => {
    let i; do i = Math.floor(Math.random() * books.length); while (i === last); last = i;
    const a = document.createElement('a');
    a.href = '#' + books[i].id; a.textContent = books[i].dataset.title;
    say.replaceChildren(lines[n++ % lines.length], a);
    chef.classList.remove('nod'); void chef.offsetWidth; chef.classList.add('nod');
  });
})();

// A region's sheet: one part of the world after another, with the names on top to jump between them.
document.querySelectorAll('.region').forEach(sheet => {
  const cloth = sheet.querySelector('.cloth'), bar = sheet.querySelector('.places'), parts = [...cloth.children];
  const ready = i => parts.slice(i, i + 2).forEach(p => p.querySelectorAll('[loading]').forEach(x => { x.loading = 'eager'; }));
  sheet.addEventListener('shown', () => ready(0));
  if (!bar) return;
  const row = bar.querySelector('.names'), names = [...row.children], turns = bar.querySelectorAll('.turn');
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), how = () => calm.matches ? 'auto' : 'smooth';
  // Chef de Lore has something to say about every part, and more when you keep turning.
  const say = sheet.querySelector('.say'), dither = cloth.dataset.dither.split('|');
  let at = 0, turned = 0, soon;
  const grumble = () => { say.textContent = ++turned % 6 ? parts[at].dataset.say : dither[(turned / 6 - 1) % dither.length]; };
  const go = (i, behavior = how()) => cloth.scrollTo({ left: parts[i].offsetLeft - parts[0].offsetLeft, behavior });
  const show = i => {
    turns[0].disabled = !i; turns[1].disabled = i === parts.length - 1;
    names.forEach((n, k) => n.toggleAttribute('aria-current', k === i));
    row.scrollTo({ left: names[i].offsetLeft - row.offsetLeft - (row.clientWidth - names[i].offsetWidth) / 2, behavior: how() });
    ready(i);
  };
  const mark = () => {
    if (!cloth.clientWidth) return;
    const i = Math.round(cloth.scrollLeft / cloth.clientWidth);
    if (i === at) return;
    at = i; clearTimeout(soon); soon = setTimeout(grumble, 220); show(i);
  };
  names.forEach((n, i) => n.addEventListener('click', () => go(i)));
  turns.forEach(t => t.addEventListener('click', () => go(Math.min(parts.length - 1, Math.max(0, at + +t.dataset.d)))));
  cloth.addEventListener('scroll', mark, { passive: true });
  // Coming back from a country lands on the part you left.
  sheet.addEventListener('shown', () => { const i = at; go(i, 'instant'); show(i); });
});

// The globe loads only when the World page is opened.
(() => {
  const ball = document.getElementById('ball');
  if (!ball) return;
let on = false;
  const load = () => { if (on || !ball.offsetParent) return; on = true; const s = document.createElement('script'); s.src = 'globe.js?v=6'; document.body.append(s); };
  new IntersectionObserver(load).observe(ball);
  document.addEventListener('click', () => setTimeout(load, 60)); addEventListener('popstate', () => setTimeout(load, 60));
})();

// In the Compact view a country sits two dropdowns deep, so a link to one opens both.
(() => {
  if (!document.querySelector('.spot')) return;
  const open = () => { const el = location.hash.startsWith('#in-') && document.getElementById(location.hash.slice(1)); if (!el) return; for (let d = el; d; d = d.parentElement.closest('details')) d.open = true; el.scrollIntoView({ block: 'nearest' }); };
  addEventListener('hashchange', () => setTimeout(open)); addEventListener('load', () => setTimeout(open));
})();

// Chef de Lore never says the same thing twice in a row: his next line is ready by the time you come back.
(() => {
  const lines = el => el.dataset.lines.split('|'), next = el => { const all = lines(el); el.dataset.at = (+(el.dataset.at || 0) + 1) % all.length; el.textContent = all[el.dataset.at]; };
  const seen = new WeakSet(), eye = new IntersectionObserver(list => list.forEach(({ target, isIntersecting }) => { if (isIntersecting) seen.add(target); else if (seen.delete(target)) next(target); }));
  document.querySelectorAll('.says .say[data-lines]').forEach(el => eye.observe(el));
  const hero = document.getElementById('hero');
  if (hero) document.querySelectorAll('.rows > details').forEach(d => d.addEventListener('toggle', () => { if (d.open) next(hero); }));
  // On the stories he comments as you turn the pages.
  const tales = document.querySelector('.tales'), say = document.querySelector('#stories .says .say[data-lines]');
  if (!tales || !say) return;
  let page = 0, soon;
  tales.addEventListener('scroll', () => { clearTimeout(soon); soon = setTimeout(() => { const now = Math.round(tales.scrollLeft / tales.firstElementChild.offsetWidth); if (now !== page) { page = now; next(say); } }, 200); }, { passive: true });
})();

// The little donuts are a crew. Tap one: it jumps, its friends look over, and Chef de Lore is not impressed.
(() => {
  const crew = document.getElementById('crew');
  if (!crew) return;
  const say = crew.closest('.pop').querySelector('.say');
  const pals = [...crew.querySelectorAll('.pal')], says = crew.dataset.says.split('|');
  let n = 0;
  const play = (el, name) => { el.classList.remove('hop', 'look'); void el.offsetWidth; el.classList.add(name); };
  crew.addEventListener('animationend', e => { if (/^(hop|look)$/.test(e.animationName)) e.target.closest('.pal').classList.remove('hop', 'look'); });
  crew.addEventListener('click', e => {
    const i = Math.max(0, pals.indexOf(e.target.closest('.pal') || pals[n % 5]));
    play(pals[i], 'hop'); [pals[i - 1], pals[i + 1]].forEach(p => p && play(p, 'look'));
    say.textContent = says[n++ % says.length];
  });
})();
