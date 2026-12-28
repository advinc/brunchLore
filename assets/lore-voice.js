/* Voice typing for every text box on the -Lore pages. Add data-app="BloomLore" to the script tag.
   It is opt-in: the first tap explains how it works before the browser asks for the microphone.
   Skip a box with data-novoice. Browsers without speech typing simply do not show the button. */
(() => {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech) return;
  const APP = (document.currentScript && document.currentScript.dataset.app) || 'This page', KEY = 'lore.voice';
  const BOXES = 'input:not([type]),input[type=text],input[type=search],textarea';
  const css = document.createElement('style');
  css.textContent = '.lv{position:relative;display:block;min-width:0}.lv>input,.lv>textarea{width:100%;padding-right:48px!important}' +
    '.lv>button.lvb{position:absolute;right:2px;top:50%;transform:translateY(-50%);width:44px;height:44px;margin:0;padding:0;border:0;border-radius:50%;background:none;color:inherit;opacity:.75;cursor:pointer;display:grid;place-items:center;min-width:0;min-height:0;box-shadow:none}' +
    '.lv>textarea~button.lvb{top:auto;bottom:2px;transform:none}.lv>button.lvb.on{opacity:1;color:#d1343b}' +
    '.lvd{border:0;border-radius:20px;padding:20px;max-width:min(22.5rem,100vw);font:1rem/1.5 system-ui,sans-serif;color:#1b1b1f;background:#fff}.lvd::backdrop{background:rgba(0,0,0,.5)}.lvd h2{font:700 1.25rem/1.2 system-ui,sans-serif;margin:0 0 8px;color:inherit}.lvd p{margin:0 0 6px;color:inherit}.lvd button{font:600 1rem system-ui,sans-serif;min-height:44px;padding:0 16px;border-radius:12px;border:1px solid #bbb;background:#fff;color:#1b1b1f;margin:8px 8px 0 0}.lvd button[value=yes]{background:#1b1b1f;color:#fff}';
  document.head.appendChild(css);
  const ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  let live = null;
  const say = (box, t) => { box.setAttribute('placeholder', t); };
  function listen(btn, box) {
    const r = live = new Speech(), before = box.value.trim();
    r.lang = navigator.language || 'en-US'; r.interimResults = true;
    r.onresult = (e) => { box.value = (before ? before + ' ' : '') + Array.from(e.results).map((x) => x[0].transcript).join('').trim(); box.dispatchEvent(new Event('input', { bubbles: true })); };
    r.onerror = (e) => { if (/not-allowed|service/.test(e.error)) say(box, 'Allow the microphone in your browser settings'); else if (e.error === 'no-speech') say(box, 'I did not catch that. Tap the mic again'); };
    r.onend = () => { live = null; btn.classList.remove('on'); box.dispatchEvent(new Event('change', { bubbles: true })); };
    btn.classList.add('on'); r.start();
  }
  function tap(btn, box) {
    if (live) { live.stop(); return; }
    let ok = ''; try { ok = localStorage.getItem(KEY); } catch (e) {}
    if (ok === 'on') { listen(btn, box); return; }
    const d = document.createElement('dialog'); d.className = 'lvd';
    d.innerHTML = '<h2>Talk instead of typing?</h2><p>Your browser turns your speech into text. Some browsers send the sound to their own service, such as Google or Apple, to do that. ' + APP + ' only gets the words.</p><button value="yes">Turn on voice</button><button value="">Not now</button>';
    document.body.appendChild(d); d.onclose = () => d.remove();
    d.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; d.close(); if (b.value) { try { localStorage.setItem(KEY, 'on'); } catch (x) {} listen(btn, box); } };
    d.showModal();
  }
  function add(box) {
    if (box.dataset.lv || 'novoice' in box.dataset || box.readOnly) return;
    box.dataset.lv = '1';
    const active = document.activeElement === box, cs = getComputedStyle(box), w = document.createElement('span'), b = document.createElement('button');
    w.className = 'lv'; w.style.flex = cs.flex; w.style.margin = cs.margin; box.style.margin = '0';
    if (cs.gridColumn && cs.gridColumn !== 'auto' && cs.gridColumn !== 'auto / auto') w.style.gridColumn = cs.gridColumn;
    b.type = 'button'; b.className = 'lvb'; b.setAttribute('aria-label', 'Speak instead of typing'); b.innerHTML = ICON;
    b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); tap(b, box); };
    box.replaceWith(w); w.append(box, b); if (active) box.focus();
  }
  const scan = () => document.querySelectorAll(BOXES).forEach(add);
  let due = 0; const soon = () => { if (!due) due = requestAnimationFrame(() => { due = 0; scan(); }); };
  scan(); new MutationObserver(soon).observe(document.body, { childList: true, subtree: true });
})();
