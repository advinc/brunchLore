/* Lore Plus on the web: the same free amounts and the same plans as the iPhone apps, paid through Stripe.
   Used by BloomLore, the ButterLore kitchen, BricoLore, BowerLore, BodyLore, b’ironyLore, BeatLore and BrunchLore.

   How it works
   - Counts and the unlock stay in this browser. What a person types, plants, cooks or reads is never sent.
   - After paying, Stripe sends the buyer to /plus/ with a receipt code (cs_...). We ask the small checker at
     CHECKER whether that code is still paid. It asks Stripe, answers yes or no with an end date, and stores nothing.
   - An unlock works offline until its end date. It is checked again once a day, so a canceled or refunded plan ends.
   - A bundle (bundle1 to bundle3) unlocks the sites in its `sites` list. Its receipt is kept under its own key.
   - Until LIVE is true nobody is limited, the same as in the apps while there is not anything to buy yet. */
(function () {
  'use strict';
  var LIVE = true;                        // false switches every web limit off
  var CHECKER = 'https://lore-check.brunchlore.workers.dev/check'; // the payment checker, a Cloudflare Worker
  var MANAGE = 'https://billing.stripe.com/p/login/9B6cN7gNWeV1fYG73U8so00';
  var DAY = 864e5;

  // Prices match App Store Connect. A price change means a new Stripe price and link too.
  var APPS = {
    bloomlore: { name: 'BloomLore Plus', emoji: '🌱', home: '/bloomlore/',
      perks: ['As many plants in your garden as you like', 'Unlimited care logs and health checks', 'Every story in Lore'],
      free: 'Plant safety, care plans, the full plant gallery, Lore of the day and the daily riddle are always free.',
      plans: [
        { id: 'monthly', price: '$3.99', per: 'a month', buy: 'https://buy.stripe.com/fZu4gBbtCaEL5k2ewm8so05' },
        { id: 'yearly', price: '$28.99', per: 'a year', buy: 'https://buy.stripe.com/fZufZj7dm8wD5k273U8so06' },
        { id: 'lifetime', price: '$49.99', per: 'once, yours for life', once: true, buy: 'https://buy.stripe.com/5kQ14papy6ov7saewm8so07' }] },
    butterlore: { name: 'ButterLore Plus', emoji: '🧈', home: '/butterlore/kitchen/',
      perks: ['Ask the chef as much as you like', 'Unlimited showdowns', 'Save, write and film as many recipes as you like'],
      free: 'Food safety and allergy questions, recipes, the pantry and shopping lists are always free.',
      plans: [
        { id: 'monthly', price: '$5.99', per: 'a month', trial: '1 week', buy: 'https://buy.stripe.com/28E8wRcxGbIPbIqgEu8so08' },
        { id: 'yearly', price: '$53.99', per: 'a year', trial: '1 month', buy: 'https://buy.stripe.com/fZubJ3cxGcMTcMugEu8so09' }] },
    bricolore: { name: 'BricoLore Plus', emoji: '🎨', home: '/bricolore/',
      perks: ['Unlimited saving and printing: patterns, print sheets, doll pictures, home covers, drawings, rug charts and songs'],
      free: 'Every doll, pattern, lesson and lore entry is free to play, and playing never runs out.',
      plans: [
        { id: 'monthly', price: '$1.99', per: 'a month', trial: '1 week', buy: 'https://buy.stripe.com/eVq3cxgNWdQXcMu4VM8so0c' },
        { id: 'yearly', price: '$19.99', per: 'a year', trial: '1 month', buy: 'https://buy.stripe.com/28EfZjeFOeV1dQy87Y8so0d' }] },
    // grownups: the app asks a grown-up a sum before it shows the plans (FamilyUnlock.swift), so the website does too.
    bowerlore: { name: 'BowerLore Plus', emoji: '🌿', home: '/bowerlore/', grownups: true,
      perks: ['Every daily limit lifted, for the whole family: the lore book, wishes, nature journal, field guide, recipe cards, practice tests and dad jokes', 'All the maths wonders, any day', 'The week ahead: a 7-day forecast, your guess chart, the daylight trend and a spreadsheet to share'],
      free: 'The passport, the safety notes, the toolbox and today’s weather are always free, and everything you saved always stays.',
      plans: [
        { id: 'monthly', price: '$2.99', per: 'a month', trial: '1 week', buy: 'https://buy.stripe.com/3cI8wRcxG14bcMu5ZQ8so0e' },
        { id: 'yearly', price: '$34.99', per: 'a year', trial: '1 month', buy: 'https://buy.stripe.com/9B69AVdBKeV1cMu4VM8so0f' }] },
    bodylore: { name: 'BodyLore Plus', emoji: '🏛️', home: '/bodylore/',
      perks: ['As many Trials and guided practices as you like', 'Ask your coach as often as you like', 'As many Games and bae workouts as you like', 'The whole Lore Library, any day'],
      free: 'Free every day: 2 Trials, 2 guided practices, 5 questions for your coach, 2 bae workouts, 3 Games and 5 Lore stories. They come back at midnight. Safety advice, injury swaps, the Body Log and your sources are always free.',
      plans: [
        { id: 'monthly', price: '$1.99', per: 'a month', trial: '1 week', buy: 'https://buy.stripe.com/aFa28t2X66ovdQy3RI8so0g' },
        { id: 'yearly', price: '$22.99', per: 'a year', trial: '1 month', buy: 'https://buy.stripe.com/4gM6oJ9lu9AHfYG5ZQ8so0h' }] },
    // Its own page counts the free answers (bironylore/plus.js), so prices and links go in both. The plan also works in the Chrome extension.
    bironylore: { name: 'b’ironyLore Plus', emoji: '🎭', home: '/bironylore/',
      perks: ['Every story, as many as you like'],
      free: 'One story is free every day, and the next one comes at midnight. The paintings, quizzes, museums and free books are always free.',
      plans: [
        { id: 'monthly', price: '$2.99', per: 'a month', buy: 'https://buy.stripe.com/4gMfZjapy8wDh2KfAq8so0o' },
        { id: 'yearly', price: '$19.99', per: 'a year', buy: 'https://buy.stripe.com/cNiaEZgNW28f3bUewm8so0p' }] },
    // BeatLore's page can't reach the network, so it keeps its own copy of these plans (beatlore/index.html). Prices and links go in both.
    beatlore: { name: 'BeatLore', emoji: '🎶', home: '/beatlore/',
      perks: ['Save as many videos and songs as you like', 'Play every game and contest as often as you like', 'Print all the sheet music you want', 'Keep every hum and every routine'],
      free: 'BeatLore is free to use with limits: 3 saved videos, 3 saved songs and 3 printed pages a month, and a few games a day.',
      plans: [
        { id: 'monthly', price: '$12.99', per: 'a month', buy: 'https://buy.stripe.com/eVq3cxfJScMT7sa2NE8so0A' },
        { id: 'yearly', price: '$99', per: 'a year', trial: '14 days', buy: 'https://buy.stripe.com/dRm7sN1T29AHfYG5ZQ8so0z' }] },
    brunchlore: { name: 'Bottomless Trivia', emoji: '🥂', home: '/trivia/play/',
      perks: ['Unlimited rounds, any time', 'Pick your topic, era and place'],
      free: 'Every BrunchLore card, the daily round and friends’ challenges are always free.',
      plans: [
        { id: 'monthly', price: '$1.99', per: 'a month', buy: 'https://buy.stripe.com/28EbJ3gNW3cj4fY9c28so0a' },
        { id: 'yearly', price: '$18.99', per: 'a year', buy: 'https://buy.stripe.com/3cI3cx9lu14bfYG1JA8so0b' }] }
  };

  // Bundles, cheapest sites together (Yessi, 2026-12-26). There is not one plan for everything, on purpose.
  // b'ironyLore keeps its own copy of which bundle covers it (bironylore/plus.js).
  var BUNDLES = {
    bundle1: { sites: ['brunchlore', 'bricolore', 'bodylore'], emoji: '🥂', plans: [
      { id: 'monthly', price: '$3.99', per: 'a month', trial: '1 week', buy: 'https://buy.stripe.com/cNieVfeFO9AH3bU2NE8so0r' }, { id: 'yearly', price: '$39.99', per: 'a year', trial: '1 month', buy: 'https://buy.stripe.com/3cIfZjbtCaEL5k22NE8so0s' }] },
    bundle2: { sites: ['bowerlore', 'bironylore'], emoji: '🌿', grownups: true, plans: [
      { id: 'monthly', price: '$4.99', per: 'a month', trial: '1 week', buy: 'https://buy.stripe.com/bJe7sNdBK28fbIq0Fw8so0t' }, { id: 'yearly', price: '$44.99', per: 'a year', trial: '1 month', buy: 'https://buy.stripe.com/dRm00l2X6fZ55k2fAq8so0u' }] },
    bundle3: { sites: ['bloomlore', 'butterlore'], emoji: '🧈', plans: [
      { id: 'monthly', price: '$7.99', per: 'a month', trial: '1 week', buy: 'https://buy.stripe.com/7sY6oJeFO7szeUCgEu8so0v' }, { id: 'yearly', price: '$66.99', per: 'a year', trial: '1 month', buy: 'https://buy.stripe.com/00wbJ3cxG8wD4fYgEu8so0w' }] }
  };
  function short(id) { return APPS[id].name.replace(' Plus', ''); }
  function list(a) { return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  Object.keys(BUNDLES).forEach(function (id) {
    var B = BUNDLES[id]; B.bundle = true; B.home = '/plus/'; B.name = list(B.sites.map(short));
    B.perks = B.sites.map(function (x) { return APPS[x].name + ': every limit lifted'; });
    B.free = 'Already paying for one of these on its own? That plan does not stop by itself, so cancel it on the manage page and you won’t pay twice.';
    APPS[id] = B;
  });
  function bundleOf(app) { return Object.keys(BUNDLES).filter(function (id) { return BUNDLES[id].sites.indexOf(app) >= 0; })[0]; }

  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  var key = function (app) { return 'lore.plus.' + app; };
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  // Accepts the bare code or the whole unlock link.
  function codeIn(text) { var m = /cs_(?:live|test)_[A-Za-z0-9]{10,250}/.exec(String(text || '')); return m ? m[0] : ''; }

  function paid(id) { var u = read(key(id)); return !!(u && u.code && u.until > Date.now()); }
  function active(app) { var b = bundleOf(app); return paid(app) || !!(b && paid(b)); }
  function limited(app) { return LIVE && !active(app); }

  // Asks the checker about one receipt code. Resolves to { active, app, until } or rejects when it can't be reached.
  function check(code) {
    if (!CHECKER) return Promise.reject(new Error('checker'));
    return fetch(CHECKER + '?s=' + encodeURIComponent(code), { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (r) { if (!r.ok) throw new Error('checker ' + r.status); return r.json(); });
  }
  function tell(app) { window.dispatchEvent(new CustomEvent('loreplus', { detail: { app: app, active: active(app) } })); }
  // Turns a receipt code into an unlock on this browser. Resolves to the app's id, or '' when the code is not paid.
  function unlock(text) {
    var code = codeIn(text); if (!code) return Promise.resolve('');
    return check(code).then(function (a) {
      if (!a.active || !APPS[a.app]) return '';
      write(key(a.app), { code: code, until: a.until, seen: Date.now() }); tell(a.app); return a.app;
    });
  }
  // Once a day, make sure the plan is still paid. Offline or a checker that is down never locks anyone out early.
  function refresh(app) { renew(app, app); var b = bundleOf(app); if (b) renew(b, app); }
  function renew(id, app) {
    var u = read(key(id)); if (!LIVE || !u || !u.code || Date.now() - (u.seen || 0) < DAY) return;
    check(u.code).then(function (a) {
      var was = active(app);
      write(key(id), { code: u.code, until: a.active && a.app === id ? a.until : 0, seen: Date.now() });
      if (was !== active(app)) tell(app);
    }).catch(function () { /* try again on the next visit */ });
  }

  /* ---------- the plans card ---------- */
  function h(tag, attrs) {
    var el = document.createElement(tag), kids = [].slice.call(arguments, 2);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'onclick') el.addEventListener('click', attrs[k]); else if (attrs[k] != null) el.setAttribute(k, attrs[k]); });
    kids.forEach(function (k) { if (k != null) el.append(k); });
    return el;
  }
  // Sizes are in rem, so the text size set on the phone reaches them.
  var CSS = '.lore-plus{box-sizing:border-box;width:min(440px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;margin:auto;padding:20px;border:0;border-radius:22px;background:#fffdf8;color:#1f1b16;font:400 1rem/1.4 system-ui,sans-serif;text-align:left;box-shadow:0 20px 60px rgba(0,0,0,.35)}.lore-plus::backdrop{background:rgba(20,18,15,.55)}.lore-plus *{box-sizing:border-box}.lore-plus h2{all:unset;display:block;font:800 1.375rem/1.2 system-ui,sans-serif;padding-right:40px}.lore-plus p{margin:8px 0;color:inherit;font-size:0.9375rem}.lore-plus ul{margin:8px 0;padding-left:20px;font-size:0.9375rem}.lore-plus .lp-plans{display:grid;gap:8px;margin:12px 0}.lore-plus a.lp-buy{display:block;padding:11px 14px;border-radius:14px;background:#1f1b16;color:#fff;text-decoration:none;font-weight:700}.lore-plus a.lp-buy small{display:block;font-weight:400;font-size:0.8125rem;opacity:.9}.lore-plus a.lp-buy:hover{background:#3a332a}.lore-plus .lp-apart{padding:10px 12px;border-radius:12px;background:#ffe9b0;font-size:0.875rem}.lore-plus .lp-small{font-size:0.8125rem;color:#5c5347}.lore-plus .lp-small a{color:#1f4fa3}.lore-plus button{font:inherit;cursor:pointer;color:inherit}.lore-plus .lp-x{position:absolute;display:grid;place-items:center;padding:0;margin:0;top:12px;right:12px;width:40px;height:40px;border:0;border-radius:50%;background:#eee6d8;font-size:1.25rem;line-height:1}.lore-plus .lp-all{display:block;width:100%;min-height:44px;margin:0 0 12px;padding:11px 14px;border:2px solid #1f1b16;border-radius:14px;background:none;font-weight:700;text-align:left}.lore-plus .lp-all small{display:block;font-weight:400;font-size:0.8125rem}.lore-plus .lp-all:hover{background:#f3ead9}.lore-plus details{margin-top:6px;font-size:0.875rem}.lore-plus summary{cursor:pointer;font-weight:700;padding:6px 0}.lore-plus form{display:flex;gap:8px}.lore-plus input{flex:1;min-width:0;padding:10px;border:1px solid #a89d8c;border-radius:10px;font:inherit;background:#fff;color:#1f1b16}.lore-plus form button{padding:10px 14px;border:0;border-radius:10px;background:#1f1b16;color:#fff;font-weight:700}.lore-plus :focus-visible{outline:3px solid #3b6fe0;outline-offset:2px}@media(max-width:17.5em){.lore-plus h2{font-size:1rem;overflow-wrap:break-word}.lore-plus form{flex-wrap:wrap}.lore-plus input{flex-basis:100%}.lore-plus .lp-x{font-size:1.25em}}';
  function style() { if (!document.getElementById('lore-plus-css')) document.head.append(h('style', { id: 'lore-plus-css' }, CSS)); }

  function renews(p) {
    if (p.once) return 'One payment. It does not renew.';
    return (p.trial ? 'Free for ' + p.trial + ', then ' : '') + p.price + ' ' + p.per + (p.trial ? '. Cancel before then and you pay nothing.' : ', until you cancel.');
  }
  var WORDS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
  // A sum in words, the same check as the app. `rest` (the plans) shows after the right answer.
  function gate(A, rest) {
    var a = 11 + Math.floor(Math.random() * 10), b = 3 + Math.floor(Math.random() * 7);
    var input = h('input', { type: 'text', inputmode: 'numeric', 'data-novoice': '', 'aria-label': 'Answer in numbers', autocomplete: 'off', required: '' });
    var note = h('p', { class: 'lp-small', role: 'status' }), form = h('form', {}, input, h('button', {}, 'Continue'));
    var box = h('div', {}, h('p', {}, h('b', {}, 'For grown-ups'), ': to see ' + A.name + ', type the answer to ' + WORDS[a] + ' plus ' + WORDS[b] + ' in numbers.'), form, note);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (+input.value.trim() !== a + b) { note.textContent = 'That answer is not right. Only a grown-up can open ' + A.name + '.'; return; }
      box.remove(); rest.hidden = false; rest.querySelector('a').focus();
    });
    rest.hidden = true;
    return box;
  }
  // Shows the plans. `why` is one sentence saying what ran out.
  function open(app, why, passed) { // `passed`: the grown-up sum was already answered
    var A = APPS[app], B = bundleOf(app); style();
    var old = document.getElementById('lore-plus'); if (old) old.remove();
    var note = h('p', { class: 'lp-small', role: 'status' });
    var input = h('input', { type: 'text', 'data-novoice': '', 'aria-label': 'Your unlock link', placeholder: 'Paste your unlock link', autocomplete: 'off', required: '' });
    var form = h('form', {}, input, h('button', {}, 'Unlock'));
    form.addEventListener('submit', function (e) {
      e.preventDefault(); note.textContent = 'Checking…';
      unlock(input.value).then(function (got) {
        if (got && (got === app || got === B)) d.close(); else note.textContent = got ? 'That link unlocked ' + APPS[got].name + '. It is not for ' + A.name + '.' : 'That link is not active. Check that you copied all of it, or email hello@brunchlore.com.';
      }).catch(function () { note.textContent = 'We could not check that right now. Try again in a minute.'; });
    });
    var rest = h('div', {},
      h('ul', {}, ...A.perks.map(function (x) { return h('li', {}, x); })),
      h('p', { class: 'lp-apart' }, h('b', {}, 'Web plans and App Store plans are separate.'), A.bundle ? ' This plan works on these websites only. It does not unlock an iPhone, iPad or Mac app, or a plugin, and an App Store plan does not unlock a website.' : ' This plan works on the website only. It does not unlock the iPhone or iPad app, and an App Store plan does not unlock the website.'),
      h('div', { class: 'lp-plans' }, ...A.plans.map(function (p) {
        return h('a', { class: 'lp-buy', href: p.buy || null, rel: 'noopener' }, p.price + ' ' + p.per, h('small', {}, renews(p)));
      })),
      B ? h('button', { class: 'lp-all', type: 'button', onclick: function () { open(B, '', true); } }, 'Bundle: ' + APPS[B].name, h('small', {}, APPS[B].plans.map(function (p) { return p.price + ' ' + p.per; }).join(' or '))) : null,
      h('p', { class: 'lp-small' }, A.free),
      h('p', { class: 'lp-small' }, 'You pay on Stripe’s secure page. The seller is Adventure, the company behind BrunchLore. Plans renew until you cancel, and sales tax may be added. ',
        h('a', { href: MANAGE, rel: 'noopener' }, 'Manage or cancel'), ' · ', h('a', { href: '/terms/#web-plans' }, 'Terms'), ' · ', h('a', { href: '/privacy/#web-plans' }, 'Privacy')),
      h('details', {}, h('summary', {}, 'Already paid?'), form, note));
    var d = h('dialog', { id: 'lore-plus', class: 'lore-plus', 'aria-labelledby': 'lp-h' },
      h('button', { class: 'lp-x', type: 'button', 'aria-label': 'Close', onclick: function () { d.close(); } }, '×'),
      h('h2', { id: 'lp-h' }, A.emoji + ' ' + A.name),
      why ? h('p', {}, why) : null, A.grownups && !passed ? gate(A, rest) : null, rest);
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () { d.remove(); });
    // BricoLore's Compact view shows the studio in a frame, and Stripe's page does not open inside one.
    if (window.top !== window) d.querySelectorAll('a[href]').forEach(function (a) { a.target = '_top'; });
    document.body.append(d); d.showModal();
  }

  /* ---------- one app's allowances ---------- */
  function forApp(app) {
    var K = 'lore.uses.' + app;
    function uses() { var u = read(K); return u && u.day === today() ? u : { day: today(), n: {} }; }
    refresh(app);
    var me = {
      active: function () { return active(app); },
      limited: function () { return limited(app); },
      // Daily amounts
      left: function (f, max) { return limited(app) ? Math.max(0, max - (uses().n[f] || 0)) : Infinity; },
      use: function (f, max, why) {
        if (!limited(app)) return true;
        var u = uses(); if ((u.n[f] || 0) >= max) { open(app, why); return false; }
        u.n[f] = (u.n[f] || 0) + 1; write(K, u); return true;
      },
      // Keep-this-many amounts. What someone already has is never taken away.
      fits: function (have, max, why) { if (!limited(app) || have < max) return true; open(app, why); return false; },
      open: function (why) { open(app, why); }
    };
    return me;
  }

  window.LorePlus = { app: forApp, unlock: unlock, open: open, apps: APPS, manage: MANAGE, live: LIVE, codeIn: codeIn };
})();
