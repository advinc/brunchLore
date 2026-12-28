/* BleepLore's welcome screen and walkthrough, for the Classic and Compact views.
   The welcome opens by itself once, remembered in this browser (bleeplore.welcome). Any [data-welcome] button opens it again.
   Each step is a card in the page itself, just above the part it talks about, so it never covers anything at any text size,
   and the keyboard and screen readers go from the card straight on to that part. */
(() => {
  const KEY = 'bleeplore.welcome', $ = (s, el = document) => el.querySelector(s), folds = !!$('.rows'), openers = document.querySelectorAll('[data-welcome]');
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
  const button = (text, cls, onclick) => el('button', { type: 'button', className: cls, textContent: text, onclick });
  // `at` is the tab or row to open, `above` is where the card goes, `on` is what gets the ring, `show` does the step for you and returns what happened.
  const STEPS = [
    { at: '#try', above: '#try .demo', on: '#try .chat', title: 'Meet the pretend chat', text: 'These neighbors are made up, and BleepLore has already swapped their curse words. Tap a highlighted word to see where it came from.',
      show: () => { $('#try .sw').click(); look(0); return 'A note in the chat says where the first word came from.'; } },
    { at: '#try', above: '#try .demo', on: '#try .modes', title: 'Pick how to bleep', text: 'Choose brunch words, emojis, food puns, a Bible verse, a word pack or a plain blur. The chat changes right away.',
      show: () => { const was = $('#try [name=mode]:checked'), now = $('#try [value=emoji]'); choose(now); if (was !== now) undo.push(() => { if (now.checked) choose(was); }); return 'The swapped words are emojis now.'; } },
    { at: '#try', above: '#try .demo', on: '#try .own', title: 'Add your own words', text: 'You can swap any word you would rather not see. Type Monday in the box, then look at the last message.',
      show: () => { const was = $('#try [name=own]').value; if (was !== 'Monday') { type('Monday'); undo.push(() => { if ($('#try [name=own]').value === 'Monday') type(was); }); } look(-1); return 'Monday is swapped in the last message.'; } },
    { at: '#video', above: folds ? '#video .player' : '#video .vid', on: '#video .player', title: 'See a video bleep', text: 'On YouTube, BleepLore mutes the sound just for the curse word. Play this pretend cooking show to see it. It makes a small pop, and you can turn that off.',
      show: () => { $('#video .play').click(); return 'The example is playing.'; } },
    { at: '#extras', above: folds ? '#extras .subs' : '#extras .cards', on: folds ? '#extras .subs' : '#extras .cards', title: 'Look at the extras', text: 'There is a swear jar, a family PIN, word packs and more. They are all free, except Plus. Tap one to read about it.' },
    { at: '#get', above: folds ? '#get .two' : '#get .getit', on: '#get .two', title: 'Get BleepLore', text: 'It is free on the App Store for iPhone and iPad, and on the Chrome Web Store for computers and Chromebooks. To see this walkthrough again, use the ? button at the top of the page.' },
  ];
  const look = n => [...document.querySelectorAll('#try .msg')].at(n).scrollIntoView({ block: 'nearest' });
  const choose = r => { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); };
  const type = t => { const box = $('#try [name=own]'); box.value = t; box.dispatchEvent(new Event('input', { bubbles: true })); };
  let card = null, undo = [], moving = 0, opener = null;

  /* ---- the walkthrough ---- */
  const busy = on => document.body.classList.toggle('modal', on); // lore-hint.js waits while this is set
  const clear = () => { document.querySelectorAll('.wk-on').forEach(x => x.classList.remove('wk-on')); if (card) card.remove(); card = null; };
  function stop(back) {
    clearTimeout(moving); moving = 0; clear(); undo.reverse().forEach(f => f()); undo = [];
    document.documentElement.classList.remove('wk-run'); busy(false);
    if (back) (opener || openers[0]).focus();
  }
  function go(i) {
    const s = STEPS[i], last = i === STEPS.length - 1, note = el('p', { className: 'wk-did' });
    clear(); note.setAttribute('role', 'status'); document.documentElement.classList.add('wk-run'); busy(true);
    const title = el('h2', { id: 'wk-title', tabIndex: -1 }, el('small', { textContent: `Step ${i + 1} of ${STEPS.length}` }), ' ', s.title);
    card = el('section', { className: 'wk' }, el('div', { className: 'wk-say' }, title, el('p', { textContent: s.text }), note),
      el('div', { className: 'wk-go' }, button(last ? 'Done' : 'Next', 'main', () => last ? stop(true) : go(i + 1)),
        s.show && button('Show me', '', () => setTimeout(() => { note.textContent = s.show(); })), // after this click, which would close the chat's note
        i > 0 && button('Back', '', () => go(i - 1)), !last && Object.assign(button('End', 'plain', () => stop(true)), { ariaLabel: 'End walkthrough' })));
    card.setAttribute('aria-labelledby', 'wk-title');
    card.addEventListener('keydown', e => { if (e.key === 'Escape') stop(true); });
    $(s.above).before(card); $(s.on).classList.add('wk-on');
    // Both views open what the address names when they hear popstate. replaceState keeps the steps out of the Back button.
    if (location.hash !== s.at) { history.replaceState(null, '', s.at); dispatchEvent(new PopStateEvent('popstate')); }
    let tries = 0; const mine = card;
    const land = () => { // Classic changes tabs a moment later, so wait until the card is on the screen.
      moving = 0; if (card !== mine) return;
      if (!mine.getClientRects().length && tries++ < 60) { moving = setTimeout(land, 25); return; }
      title.focus({ preventScroll: true }); mine.scrollIntoView({ block: 'start' });
    };
    clearTimeout(moving); moving = setTimeout(land);
  }
  // Somebody who opens another tab or row has left the walkthrough.
  const left = () => setTimeout(() => { if (card && !moving && !card.getClientRects().length) stop(false); }, 400);
  addEventListener('popstate', left); document.addEventListener('click', left);

  /* ---- the welcome ---- */
  function welcome() {
    if (card) stop(false);
    let start = false; const seen = () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} };
    const title = el('h2', { id: 'wel-title', tabIndex: -1, textContent: 'Welcome to BleepLore' });
    // A small scene of what BleepLore does. The words below say the same, so screen readers skip it.
    const pic = el('div', { className: 'wel-pic' }, el('img', { src: '/bleeplore/img/icon.png', alt: '', width: 72, height: 72 }),
      el('div', { className: 'wel-chat' }, el('p', {}, 'What a load of ', el('i'), '!'), el('p', {}, 'What a load of ', el('mark', { textContent: 'sourdough' }), '!')));
    pic.setAttribute('aria-hidden', 'true');
    const box = el('dialog', { className: 'wel' }, pic, title,
      el('p', { textContent: 'BleepLore swaps curse words on websites and AI chats for brunch words, emojis, food puns or a Bible verse. It can mute them on YouTube, too.' }),
      el('p', { textContent: 'On this page, you can try it on a pretend chat. What you type there stays on this page.' }),
      el('div', { className: 'wel-go' }, button('Take the walkthrough', 'main', () => { start = true; seen(); box.close(); }), button('Skip', '', () => { seen(); box.close(); })),
      el('p', { className: 'wel-fine', textContent: `The walkthrough has ${STEPS.length} short steps. To open this again, use the ? button at the top of the page.` }));
    box.setAttribute('aria-labelledby', 'wel-title');
    box.addEventListener('close', () => { seen(); box.remove(); if (start) go(0); });
    document.body.append(box); box.showModal(); title.focus({ preventScroll: true });
  }
  openers.forEach(b => { b.hidden = false; b.onclick = () => { opener = b; welcome(); }; });
  // A link to one part of the page, such as #plus, goes straight there; the welcome waits for the next plain visit.
  // If this browser can't remember, it never opens by itself, which is better than every time.
  try { if (localStorage.getItem(KEY) || !['', '#try'].includes(location.hash)) return; localStorage.setItem(KEY + '.test', '1'); localStorage.removeItem(KEY + '.test'); } catch (e) { return; }
  welcome();
})();
