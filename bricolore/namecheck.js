/* "Check this name": looks a design's name up in the public list of US trademarks. In the app and on the website.
   A grown-up answers a question first, every time it opens (Kids Category).
   The name stays on the device: the app downloads one numbered group of the list and compares here.
   The matching rules in trademark/ are copied from the patentLore repository; change them there. */
(function () {
  'use strict';
  const TM = window.TM;
  if (!TM || !TM.check) return;
  // What a design is likely to be sold as: apps, books and stickers, mugs, clothes, toys and dolls, shows and lessons, online software.
  const CLASSES = ['9', '16', '21', '25', '28', '41', '42'];
  const WORD = { R: 'Registered', P: 'Pending', D: 'Closed' };
  const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const k in attrs) if (k === 'text') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]);
    n.append(...kids.filter(Boolean));
    return n;
  }
  const link = (url, ...kids) => el('a', { href: url, target: '_blank', rel: 'noopener' }, ...kids);

  document.head.append(el('style', { text: `
#nameDlg{width:min(460px,calc(100vw - 24px));max-height:calc(100dvh - 48px);overflow:auto;border:0;border-radius:20px;padding:20px;background:var(--card);color:var(--ink)}
#nameDlg::backdrop{background:rgba(30,27,46,.55)}#nameDlg h3{margin:0 0 8px}#nameDlg .brand{display:flex;align-items:center;gap:12px;margin:0 0 10px;font-weight:800}#nameDlg .brand img{flex:none;width:52px;height:52px;border-radius:12px}#nameDlg .brand .night{display:none}
:root[data-theme=dark] #nameDlg .brand .day{display:none}:root[data-theme=dark] #nameDlg .brand .night{display:block}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]) #nameDlg .brand .day{display:none}:root:not([data-theme=light]) #nameDlg .brand .night{display:block}}
#nameDlg .brand small{display:block;font-weight:600;font-size:0.875rem;color:var(--muted)}#nameDlg form .row{flex-wrap:nowrap}#nameDlg [hidden]{display:none}
#nameOut{margin-top:12px}#nameOut h4{margin:14px 0 4px;font-size:0.9375rem}#nameOut ul{list-style:none;margin:0;padding:0}
#nameOut .found{border-radius:14px;padding:10px 14px;border-left:5px solid var(--c);background:color-mix(in srgb,var(--c) 12%,transparent)}
#nameOut .found b{font-size:1.125rem}#nameOut .found p{margin:2px 0 0}
#nameOut li a{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:44px;padding:6px 0;border-bottom:1px solid var(--line);text-decoration:none;overflow-wrap:anywhere}
#nameOut li small{display:block;font-weight:400;color:var(--muted)}#nameOut li i{flex:none;font-style:normal;font-size:0.8125rem;color:var(--ink)}` }));

  // ---- the window ----
  const q = el('label', { for: 'nameA' });
  const answer = el('input', { type: 'text', id: 'nameA', inputmode: 'numeric', autocomplete: 'off' });
  const wrong = el('p', { class: 'small', role: 'status' });
  const gate = el('form', {}, el('p', { text: 'This part is for grown-ups. Ask a grown-up to answer:' }), q,
    el('div', { class: 'row' }, answer, el('button', { class: 'btn', text: 'Open' })), wrong);
  const name = el('input', { type: 'text', id: 'nameQ', maxlength: '80', autocomplete: 'off' });
  const out = el('div', { id: 'nameOut', role: 'status' });
  const main = el('div', {}, el('form', {}, el('label', { for: 'nameQ', text: 'Name to check' }),
    el('div', { class: 'row' }, name, el('button', { class: 'btn', text: 'Check' }))), out,
    el('p', { class: 'small', text: 'You only need this if you want to sell or publish a design. This searches a list of US trademarks and is not legal advice. The name stays on this device unless you open a link.' }));
  const close = el('button', { class: 'btn ghost', type: 'button', text: 'Close' });
  // BilkLore's name, subtitle and icons come from trademark/config.js; whatever is missing there stays hidden.
  const { name: brandName, subtitle, icon, iconDark } = window.TM_CONFIG || {};
  const pic = (src, cls) => (src ? el('img', { src, class: cls, alt: '' }) : null);
  const brand = brandName ? el('p', { class: 'brand' }, pic(icon, 'day'), pic(iconDark || icon, 'night'), el('span', { text: brandName }, subtitle ? el('small', { text: subtitle }) : null)) : null;
  const dlg = el('dialog', { id: 'nameDlg', 'aria-labelledby': 'nameT' }, brand, el('h3', { id: 'nameT', text: 'Is this name a trademark?' }), gate, main, close);
  document.body.append(dlg);

  let sum = 0, turn = 0;
  function ask() {
    const a = 11 + Math.floor(Math.random() * 10), b = 3 + Math.floor(Math.random() * 7);
    sum = a + b; q.textContent = `What is ${NUM[a]} plus ${NUM[b]}? Use numbers.`; answer.value = '';
  }
  function open(text) {
    ask(); wrong.textContent = ''; name.value = text.trim(); out.replaceChildren();
    gate.hidden = false; main.hidden = true; dlg.showModal(); answer.focus();
  }
  gate.addEventListener('submit', (e) => {
    e.preventDefault();
    if (answer.value.trim() !== String(sum)) { ask(); wrong.textContent = 'Not quite. Ask a grown-up to help.'; answer.focus(); return; }
    gate.hidden = true; main.hidden = false;
    if (name.value) check(); else name.focus();
  });
  main.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); name.blur(); check(); });
  close.addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { turn++; });

  // ---- the answer ----
  const day = (d) => (/^\d{8}$/.test(d) ? new Date(+d.slice(0, 4), d.slice(4, 6) - 1, +d.slice(6)).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '');

  function found(color, title, text) {
    return el('div', { class: 'found', style: `--c:var(--${color})` }, el('b', { text: title }), el('p', { text }));
  }
  function list(title, hits) {
    if (!hits.length) return null;
    return el('section', {}, el('h4', { text: hits.length > 6 ? `${title} (first 6 of ${hits.length})` : title }), el('ul', {}, ...hits.slice(0, 6).map(({ row: r, how }) =>
      el('li', {}, link(TM.statusUrl(r[1]),
        el('span', { text: r[0] }, el('small', { text: [how, r[6], r[5] && 'filed ' + day(r[5]), r[4] && 'class ' + String(r[4]).replace(/,/g, ', ')].filter(Boolean).join(', ') })),
        el('i', { text: WORD[r[2]] }))))));
  }
  function sites(text) {
    return el('section', {}, el('h4', { text: 'Official places to look' }), el('ul', {}, ...window.TM_REGISTRIES[0].items.map((s) =>
      el('li', {}, link(s.url.replace('{q}', encodeURIComponent(text)), el('span', { text: s.name },
        el('small', { text: s.by + (s.url.includes('{q}') ? ', opens with this name filled in' : ', type the name there') })))))));
  }
  async function check() {
    const me = ++turn, text = name.value.trim();
    if (!text) { out.replaceChildren(); return; }
    out.replaceChildren(el('p', { text: 'Checking…' }));
    let r;
    try { r = await TM.check(text, CLASSES); } catch (e) {
      if (me !== turn) return;
      out.replaceChildren(found('blue', 'Not checked', e.code === 'unreadable' ? 'The US list is kept in English letters. Try the name the way it sounds, or use a place below.'
        : e.code === 'partial' ? 'The US list is still loading. We haven’t found a match so far, but some marks aren’t in it yet. Try again later, or use a place below.'
        : e.code === 'rules' ? 'This app needs an update to read the newest US list. A grown-up can look in the places below.'
        : navigator.onLine === false ? 'You are offline. Connect to the internet and try again.'
        : 'The US list can’t be reached right now. A grown-up can look in the places below.'), sites(text));
      return;
    }
    if (me !== turn) return;
    const top = {
      TAKEN: ['red', 'Taken', 'The same or nearly the same name is active in the US for things like yours. Pick another name if you want to sell or publish it.'],
      CLOSE: ['orange', 'Close', 'A similar name, or the same name for something else, is active in the US. A different name is safer if you want to sell or publish it.'],
      CLEAR: ['green', 'We didn’t find a match', 'Nothing active in the US list looks or sounds like it. This is a search of the register, not legal clearance. People can own a name without registering it, so search the web and app stores too.'],
    }[r.group];
    out.replaceChildren(...[found(...top), list('Active names to look at', r.live), list('Closed, but may still be in use', r.hits.filter((h) => !h.live && h.close >= 3)),
      sites(text), el('p', { class: 'small', text: 'US list as of ' + day(r.asOf) + (r.partial ? ', still loading, so there may be closer ones.' : '.') })].filter(Boolean));
  }

  // ---- a button next to each place where a name is typed ----
  ['desName', 'hsName'].forEach((id) => {
    const box = document.getElementById(id); if (!box) return;
    const b = el('button', { class: 'btn sm ghost', type: 'button', text: 'Check this name' });
    b.addEventListener('click', () => open(box.value));
    if (box.closest('.row')) box.closest('.row').after(b); else box.after(b);
    b.style.marginTop = '8px';
  });
})();
