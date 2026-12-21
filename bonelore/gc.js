/* BoneLore Game Center: the iPhone and iPad app passes achievements and best scores to Game Center.
   On the website this does nothing. Progress counts are kept on this device. */
window.BLgc = (function () {
  'use strict';
  const bridge = () => window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.bonelore;
  const post = (m) => { const b = bridge(); if (b) try { b.postMessage(Object.assign({ action: 'gc' }, m)); } catch (e) { /* the app is closing */ } };
  const KEY = 'bonelore-gc';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } };
  return {
    inApp: () => !!bridge(),
    earn(name) { post({ earn: name }); },
    score(board, value) { post({ board, value: Math.max(0, value | 0) }); },
    count(name) { const s = load(); s[name] = (s[name] || 0) + 1; save(s); return s[name]; },
    collect(name, value) { const s = load(); const set = new Set(s[name] || []); set.add(value); s[name] = [...set]; save(s); return set.size; },
    open() { const b = bridge(); if (b) b.postMessage({ action: 'gcOpen' }); },
  };
})();
