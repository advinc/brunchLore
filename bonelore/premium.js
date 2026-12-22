/* BoneLore Plus: free to use every day up to the limits below, and BoneLore Plus lifts them.
   EVERY limit number lives in LIMITS, so the owner can change them in one place (Bonelore/BoneloreWebView.swift
   points here). The numbers are not final.
   The iPhone and iPad app sells BoneLore Plus through Apple. The website sells the same plans through Stripe
   (/assets/lore-plus.js), with the same free amounts, and counts only once those plans are on sale.
   Always free, never counted: the Daily challenge, the problem and trivia of the day (and any problem opened from
   a widget, the home page or a link), Wonders, videos, free textbooks, the research library, the calculator
   guides, printing, Crossroads, Help and Privacy. Counts stay on this device and are never sent anywhere.
   The iPhone app tells the page whether Plus is on and its prices through window.BonelorePass and a
   `bonelorepass` event. Prices always come from the App Store (StoreKit displayPrice), never from this file. */
(function () {
  'use strict';

  // Free uses per day. Each one starts again at local midnight.
  const LIMITS = {
    solve: 20,      // step-by-step solutions to new problems (the same problem again is free)
    photo: 3,       // homework photos read on the device
    practice: 10,   // new side-by-side practice problems
    worksheet: 2,   // new worksheets
    tool: 10,       // formula tool answers (Subjects: physics, chemistry, biology, statistics)
    party: 2,       // game nights
    duel: 3,        // Versus a friend
    climb: 3,       // Climb
    sprint: 3,      // 60-second sprints
    target: 5,      // Target number puzzles
  };

  const NAMES = {
    solve: ['step-by-step solution', 'step-by-step solutions'], photo: ['homework photo', 'homework photos'],
    practice: ['practice problem', 'practice problems'], worksheet: ['worksheet', 'worksheets'],
    tool: ['formula tool answer', 'formula tool answers'], party: ['game night', 'game nights'],
    duel: ['Versus game', 'Versus games'], climb: ['Climb', 'Climbs'], sprint: ['sprint', 'sprints'], target: ['Target puzzle', 'Target puzzles'],
  };

  const bridge = () => window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.bonelore;
  const web = !bridge() && window.LorePlus && window.LorePlus.live ? window.LorePlus.app('bonelore') : null;
  const enforce = !!bridge() || !!web;
  const KEY = 'bonelore-plus-uses';
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function load() {
    let u = {}; try { u = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { /* private mode */ }
    return u && u.day === today() ? u : { day: today(), n: {}, seen: [] };
  }
  function store(u) { try { localStorage.setItem(KEY, JSON.stringify(u)); } catch (e) { /* private mode */ } }

  const active = () => (web ? web.active() : !!(window.BonelorePass && window.BonelorePass.active));
  const used = (f) => load().n[f] || 0;
  const left = (f) => (!enforce || active() || !(f in LIMITS) ? Infinity : Math.max(0, LIMITS[f] - used(f)));
  const allowed = (f) => left(f) > 0;
  // Counts one use. With `same`, a repeat of something already counted today (like the same problem) is free.
  function use(f, same) {
    if (!enforce || active() || !(f in LIMITS)) return true;
    const u = load();
    const tag = same ? f + ':' + same : null;
    if (tag && u.seen.includes(tag)) return true;
    if ((u.n[f] || 0) >= LIMITS[f]) return false;
    u.n[f] = (u.n[f] || 0) + 1;
    if (tag) u.seen = [...u.seen, tag].slice(-200);
    store(u);
    return true;
  }

  // "$3.99 a month or $24.99 a year", straight from the App Store.
  function priceLine() {
    const p = window.BonelorePass || {};
    if (p.monthly && p.yearly) return `${p.monthly} a month or ${p.yearly} a year`;
    return p.monthly ? `${p.monthly} a month` : p.yearly ? `${p.yearly} a year` : '';
  }
  function trialLine() {
    const p = window.BonelorePass || {};
    if (p.monthlyTrial && p.monthly) return `Free for ${p.monthlyTrial}, then ${p.monthly} a month.`;
    if (p.yearlyTrial && p.yearly) return `Free for ${p.yearlyTrial}, then ${p.yearly} a year.`;
    return '';
  }

  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') el.className = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (v !== false && v != null) el.setAttribute(k, v);
    }
    kids.flat().forEach((k) => { if (k != null && k !== false && k !== '') el.append(k.nodeType ? k : document.createTextNode(k)); });
    return el;
  };
  const post = (action) => { const b = bridge(); if (b) b.postMessage({ action }); else if (web) web.open(); };
  if (web) {
    const [m, y] = window.LorePlus.apps.bonelore.plans;
    window.BonelorePass = { monthly: m.price, yearly: y.price, monthlyTrial: m.trial, yearlyTrial: y.trial };
    window.addEventListener('loreplus', (e) => { if (e.detail.app === 'bonelore') window.dispatchEvent(new Event('bonelorepass')); });
  }

  // The upsell card shown when a free limit is reached. `onBack` closes it.
  function card(f, onBack) {
    const n = LIMITS[f], name = NAMES[f] ? NAMES[f][n === 1 ? 0 : 1] : 'free uses';
    return h('div', { class: 'card gpass plus-card', role: 'region', 'aria-label': 'BoneLore Plus' },
      h('h2', { style: 'margin-top:0' }, '⭐ BoneLore Plus'),
      h('p', {}, `You've used today's ${n} free ${name}. They come back tomorrow.`),
      h('p', {}, 'BoneLore Plus lifts every daily limit: solutions, photos, practice, worksheets, formula tools and every game' + (web ? '.' : ', for your whole family with Family Sharing.')),
      h('p', {}, 'The Daily challenge, the problem and trivia of the day, Wonders, videos and textbooks are always free.'),
      priceLine() && h('p', { class: 'plus-price' }, h('b', {}, priceLine())),
      trialLine() && h('p', { class: 'small' }, trialLine()),
      h('p', { class: 'small muted' }, 'A grown-up buys it. It renews on its own until you cancel, any time' + (web ? '.' : ' in Settings.')),
      enforce ? h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: () => post('pass') }, 'See BoneLore Plus'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => post('restore') }, web ? 'Already paid?' : 'Restore purchases'),
        onBack && h('button', { class: 'btn sm ghost', type: 'button', onclick: onBack }, 'Not now'))
        : h('p', { class: 'small muted' }, 'BoneLore Plus is in the BoneLore app for iPhone and iPad.'));
  }

  // A short line such as "12 of 20 free solutions left today", or the thank-you line when Plus is on.
  function status(f) {
    if (!enforce) return '';
    if (active()) return '⭐ BoneLore Plus is on. Thank you!';
    return `${left(f)} of ${LIMITS[f]} free ${NAMES[f][1]} left today`;
  }

  // Leave an upsell card once Plus turns on.
  window.addEventListener('bonelorepass', () => { if (active()) document.querySelectorAll('.plus-card').forEach((c) => c.remove()); });

  window.BL_PLUS = { LIMITS, enforce, web: !!web, active, allowed, use, left, card, status, priceLine, trialLine, open: () => post('pass'), restore: () => post('restore') };
})();
