/* BackyardLore's welcome and walkthrough, for Classic and Compact. The welcome shows once, on the first visit to the front page.
   After that it opens from Help, the foot of the page, or the address #/tour. It is a plain dialog: Escape or Skip closes it. */
(() => {
'use strict';
const KEY = 'beastlore.welcome', one = document.body.classList.contains('one');
const BASE = new URL('.', document.currentScript.src).href, big = id => `${BASE}img/web/${id}.webp`;
const where = one ? 'Each name on the page opens and closes. ' : 'The buttons for each part stay on screen. ';
const STEPS = [
  { t: 'Welcome to BackyardLore', img: BASE + 'img/planet.webp', html: '<p>This is a free field guide to the animals around you, with a notebook for what you see. It starts with 103 Florida animals, and more regions are coming.</p><p>You do not need an account, and there are not any ads or trackers. What you save stays in this browser until you choose to share it.</p><p>Would you like a quick look around? It has six short steps.</p>' },
  { t: 'Look up an animal', img: big('florida-panther'), html: `<p>${where}<b>Field guide</b> has every animal: how to spot it, its tracks, its story, and where to report it. Search by name, or choose a kind such as Birds.</p>`, go: '#/guide', l: 'Open the Field guide' },
  { t: 'Name what you saw', img: big('eastern-screech-owl'), html: '<p>Not sure what it was? <b>Who did I see?</b> asks three questions and shows the best matches. <b>Identify a track</b>, in the Field guide, compares a photo of a footprint without sending it anywhere.</p>', go: '#/who', l: 'Open Who did I see?' },
  { t: 'Keep a notebook', img: big('great-blue-heron'), html: '<p>Choose <b>Log a sighting</b> to save what you saw, where and when, with a photo if you have one. The <b>Notebook</b> also keeps weather logs and field notes. Classic and Compact share the same notebook.</p>', go: '#/notes', l: 'Open the Notebook' },
  { t: 'See who is likely out', img: big('roseate-spoonbill'), html: '<p>Set your town in <b>Field weather</b> to see the forecast and which animals it may bring out. It stays off until you choose a place.</p>', go: one ? '#/weather' : '#/notes/weather', l: 'Open the weather' },
  { t: 'Play and wander', img: big('raccoon'), html: '<p><b>Games</b> has a new track to solve every day, bingo, cards and more. <b>Lore</b> has the people, tales and field skills behind the animals. <b>Ask BackyardLore</b> answers questions from our own notes.</p>', go: '#/tracks', l: 'Open the Games' },
  { t: 'Make it yours', img: big('monarch'), html: `<p>At the top of the page, choose <b>Classic</b>, which looks like the app, or <b>Compact</b>, which folds everything onto one page.</p><p>You can add BackyardLore to your Home Screen and use it without a connection. To see this walkthrough again, ${one ? 'open <b>Help and walkthrough</b>' : 'choose <b>Take the walkthrough</b> at the bottom of Home'}.</p>` },
];
let d = null, at = 0;
function draw(focus) {
  const s = STEPS[at], last = at === STEPS.length - 1;
  d.innerHTML = `<div class="tr-pic" style="background-image:url('${s.img}')"></div><div class="tr-b">${at ? `<p class="tr-n">Step ${at} of ${STEPS.length - 1}</p>` : ''}<h2 id="trT" tabindex="-1">${s.t}</h2>${s.html}${s.go ? `<p><a class="lnk" href="${s.go}" data-tr="go">${s.l}</a></p>` : ''}
    <div class="btns">${at ? `<button class="bt s" data-tr="back">Back</button>` : '<button class="bt s" data-tr="skip">Skip</button>'}<button class="bt" data-tr="${last ? 'skip' : 'next'}">${at ? last ? 'Start exploring' : 'Next' : 'Take the walkthrough'}</button></div>${at && !last ? '<button class="lnk" data-tr="skip">Skip the rest</button>' : ''}</div>`;
  d.scrollTop = 0; if (focus) d.querySelector('h2').focus({ preventScroll: true });
}
const seen = () => { try { localStorage.setItem(KEY, '1'); } catch (e) { /* private window: it can show again */ } };
function open(step = 0) {
  if (!d) {
    d = document.createElement('dialog'); d.id = 'tour'; d.setAttribute('aria-labelledby', 'trT'); document.body.append(d);
    d.addEventListener('click', e => { const b = e.target.closest('[data-tr]'); if (!b) return; const k = b.dataset.tr;
      if (k === 'next' || k === 'back') { at += k === 'next' ? 1 : -1; draw(true); } else d.close(); });
  }
  seen(); at = step; draw(); if (!d.open) d.showModal(); d.querySelector('h2').focus({ preventScroll: true });
}
document.addEventListener('click', e => { if (e.target.closest('[data-tour]')) open(1); });
window.BLTour = { open, first() { try { if (localStorage.getItem(KEY)) return; } catch (e) { return; } if (/^#?\/?$/.test(location.hash) && !document.querySelector('dialog[open]')) open(0); } };
})();
