/* ButterLore app. Everything a person saves lives in this browser (localStorage and IndexedDB) and is never sent anywhere. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var load = function (k, d) { try { var v = JSON.parse(localStorage.getItem('butterlore.' + k)); return v == null ? d : v; } catch (e) { return d; } };
  var save = function (k, v) { try { localStorage.setItem('butterlore.' + k, JSON.stringify(v)); } catch (e) {} };
  var norm = function (s) { return String(s).trim().toLowerCase(); };

  /* ---------- tabs ---------- */
  var VIEWS = ['fly', 'pantry', 'kitchen', 'dine', 'speak', 'lore', 'shop'];
  function show() {
    var v = (location.hash || '#pantry').slice(1);
    if (VIEWS.indexOf(v) < 0) return;
    VIEWS.forEach(function (n) { $('#v-' + n).hidden = n !== v; });
    document.querySelectorAll('#tabs a').forEach(function (a) { a.setAttribute('aria-current', a.dataset.v === v ? 'page' : 'false'); });
    var cur = document.querySelector('#tabs a[data-v="' + v + '"]'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (v !== 'kitchen') stopCam();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', show);

  /* ---------- pantry ---------- */
  var pantry = load('pantry', []);
  var extra = load('extraIngs', []);
  var shop = load('shop', []);
  var staples = window.BL_STAPLES;

  function renderPantry() {
    var groups = Object.assign({}, window.BL_GROUPS);
    if (extra.length) groups['Added by you'] = extra;
    var html = '';
    Object.keys(groups).forEach(function (g) {
      html += '<fieldset class="group"><legend>' + esc(g) + '</legend>';
      groups[g].forEach(function (i) {
        var on = pantry.indexOf(i) >= 0;
        html += '<label class="ing' + (on ? ' on' : '') + '"><input type="checkbox" value="' + esc(i) + '"' + (on ? ' checked' : '') + '>' + esc(i) + '</label>';
      });
      html += '</fieldset>';
    });
    $('#pantryGroups').innerHTML = html;
    renderMatches();
  }
  $('#pantryGroups').addEventListener('change', function (e) {
    var i = e.target.value; if (!i) return;
    if (e.target.checked) { if (pantry.indexOf(i) < 0) pantry.push(i); } else pantry = pantry.filter(function (x) { return x !== i; });
    e.target.parentNode.classList.toggle('on', e.target.checked);
    save('pantry', pantry); renderMatches();
  });
  function addIngredient() {
    var v = norm($('#addIng').value); if (!v) return;
    var all = [].concat.apply([], Object.values(window.BL_GROUPS));
    if (all.indexOf(v) < 0 && extra.indexOf(v) < 0) { extra.push(v); save('extraIngs', extra); }
    if (pantry.indexOf(v) < 0) { pantry.push(v); save('pantry', pantry); }
    $('#addIng').value = ''; renderPantry();
  }
  $('#addIngBtn').addEventListener('click', addIngredient);
  $('#addIng').addEventListener('keydown', function (e) { if (e.key === 'Enter') addIngredient(); });
  $('#clearPantry').addEventListener('click', function () { pantry = []; save('pantry', pantry); renderPantry(); });

  function have(i) { return staples.indexOf(i) >= 0 || pantry.indexOf(i) >= 0; }
  function renderMatches() {
    var scored = window.BL_RECIPES.map(function (r) {
      var missing = r.needs.filter(function (i) { return !have(i); });
      return { r: r, missing: missing, got: r.needs.length - missing.length };
    }).filter(function (x) { return x.got > 0 && x.missing.length <= 3; })
      .sort(function (a, b) { return a.missing.length - b.missing.length || b.got - a.got; });
    if (!pantry.length) { $('#matchNote').textContent = 'Tick a few ingredients above to see what you can cook.'; $('#matches').innerHTML = ''; return; }
    var ready = scored.filter(function (x) { return !x.missing.length; }).length;
    $('#matchNote').textContent = ready ? 'You can make ' + ready + ' of these right now. The rest need three things or fewer.' : 'Nothing is a perfect match yet. These are close: each needs three things or fewer.';
    $('#matches').innerHTML = scored.slice(0, 12).map(function (x) {
      var r = x.r;
      return '<div class="card"><h3>' + esc(r.name) + '</h3><p class="small">' + esc(r.from) + ' · ' + fmtMins(r.mins) + '</p>' +
        (x.missing.length ? '<p class="miss">Missing: ' + esc(x.missing.join(', ')) + '</p>' : '<p class="ok">You have everything</p>') +
        '<div class="row"><button class="btn sm" data-recipe="' + r.id + '">Open recipe</button>' +
        (x.missing.length ? '<button class="btn sm ghost" data-addmissing="' + r.id + '">Add missing to list</button>' : '') + '</div></div>';
    }).join('') || '<p>Nothing close yet. Tick a few more, or try the AI prompt below.</p>';
  }
  function fmtMins(m) { return m >= 120 ? 'about ' + Math.round(m / 60) + ' hours' : m + ' min'; }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-recipe]');
    if (t) { e.preventDefault(); openRecipe(t.dataset.recipe); return; }
    var m = e.target.closest('[data-addmissing]');
    if (m) {
      var r = window.BL_RECIPES.find(function (x) { return x.id === m.dataset.addmissing; });
      r.needs.filter(function (i) { return !have(i); }).forEach(addShopItem);
      m.textContent = 'Added'; m.disabled = true;
    }
  });

  function openRecipe(id) {
    var r = window.BL_RECIPES.find(function (x) { return x.id === id; }); if (!r) return;
    var ing = r.needs.map(function (i) { return '<li class="' + (have(i) ? 'ok' : 'miss') + '">' + esc(i) + '</li>'; }).join('') +
      r.extras.map(function (i) { return '<li class="opt">' + esc(i) + ' (optional)</li>'; }).join('');
    var html = '<h2 class="dlgh">' + esc(r.name) + '</h2><p class="small">' + esc(r.from) + ' · ' + fmtMins(r.mins) + '</p>' +
      '<h3>Ingredients</h3><ul class="ings">' + ing + '</ul><h3>Steps</h3><ol>' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    if (r.source) html += '<p class="small">Source: <a href="' + esc(r.source[1]) + '">' + esc(r.source[0]) + '</a></p>';
    if (r.card) html += '<p class="small">The story behind it: <a href="' + esc(r.card) + '">a BrunchLore card</a></p>';
    $('#recipeBody').innerHTML = html;
    var d = $('#recipeDlg'); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }

  $('#copyPrompt').addEventListener('click', function () {
    var list = staples.concat(pantry).join(', ');
    var p = 'I have these ingredients at home: ' + list + '. Suggest three recipes I can make mostly from these, from different cuisines. For each, list any extra ingredients I would need, the steps, and safe internal cooking temperatures for any meat.';
    copy(p, '#copied', 'Copied. Paste it into your AI assistant.');
  });
  function copy(text, out, msg) {
    var done = function () { $(out).textContent = msg; setTimeout(function () { $(out).textContent = ''; }, 4000); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(t) { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }

  /* ---------- shopping list ---------- */
  function addShopItem(name) {
    name = norm(name); if (!name) return;
    if (!shop.some(function (x) { return x.n === name && !x.d; })) shop.push({ n: name, d: false });
    save('shop', shop); renderShop();
  }
  function renderShop() {
    $('#shopList').innerHTML = shop.length ? shop.map(function (x, i) {
      return '<li><label><input type="checkbox" data-i="' + i + '"' + (x.d ? ' checked' : '') + '><span' + (x.d ? ' class="done"' : '') + '>' + esc(x.n) + '</span></label></li>';
    }).join('') : '<li class="small">Your list is empty.</li>';
  }
  $('#shopList').addEventListener('change', function (e) { var i = +e.target.dataset.i; if (shop[i]) { shop[i].d = e.target.checked; save('shop', shop); renderShop(); } });
  $('#addShopBtn').addEventListener('click', function () { addShopItem($('#addShop').value); $('#addShop').value = ''; });
  $('#addShop').addEventListener('keydown', function (e) { if (e.key === 'Enter') { addShopItem(this.value); this.value = ''; } });
  $('#clearDone').addEventListener('click', function () { shop = shop.filter(function (x) { return !x.d; }); save('shop', shop); renderShop(); });
  $('#shareShop').addEventListener('click', function () {
    var text = 'Shopping list\n' + shop.filter(function (x) { return !x.d; }).map(function (x) { return '- ' + x.n; }).join('\n');
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else { copy(text, '#copied', 'List copied.'); alertSmall('List copied to your clipboard.'); }
  });
  function alertSmall(msg) { var p = document.createElement('p'); p.className = 'toast'; p.textContent = msg; document.body.appendChild(p); setTimeout(function () { p.remove(); }, 2500); }

  /* ---------- kitchen cam (IndexedDB, this device only) ---------- */
  var stream = null, recorder = null, chunks = [], facing = 'user', db = null;
  function openDB() {
    return new Promise(function (res, rej) {
      if (db) return res(db);
      var r = indexedDB.open('butterlore', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('clips', { keyPath: 'id' }); };
      r.onsuccess = function () { db = r.result; res(db); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode) { return db.transaction('clips', mode).objectStore('clips'); }
  function listClips() {
    return openDB().then(function () { return new Promise(function (res) { var q = tx('readonly').getAll(); q.onsuccess = function () { res(q.result || []); }; q.onerror = function () { res([]); }; }); });
  }
  function renderClips() {
    if (!window.indexedDB) { $('#clips').innerHTML = '<p class="small">This browser cannot save videos.</p>'; return; }
    listClips().then(function (all) {
      all.sort(function (a, b) { return b.id - a.id; });
      $('#clips').innerHTML = all.length ? all.map(function (c) {
        var url = URL.createObjectURL(c.blob);
        var ext = /mp4/.test(c.blob.type) ? 'mp4' : 'webm';
        return '<figure class="clip"><video src="' + url + '" controls playsinline preload="metadata"></video><figcaption>' +
          esc(new Date(c.id).toLocaleString()) + '<br><a class="btn sm" href="' + url + '" download="butterlore-' + c.id + '.' + ext + '">Save to device</a> ' +
          '<button class="btn sm ghost" data-delclip="' + c.id + '">Delete</button></figcaption></figure>';
      }).join('') : '<p class="small">Your recordings will appear here.</p>';
    }).catch(function () { $('#clips').innerHTML = '<p class="small">Saved videos are not available in this browser mode.</p>'; });
  }
  $('#clips').addEventListener('click', function (e) {
    var id = e.target.dataset.delclip; if (!id) return;
    openDB().then(function () { tx('readwrite').delete(+id).onsuccess = renderClips; });
  });
  function startCam() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { $('#camNote').textContent = 'This browser cannot record video. Try Safari on iPhone or Chrome.'; return; }
    stopCam();
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: true }).then(function (s) {
      stream = s; var v = $('#camPreview'); v.srcObject = s; v.play();
      $('#recBtn').disabled = false; $('#camFlip').disabled = false; $('#camStart').textContent = 'Turn off camera';
    }).catch(function () { $('#camNote').textContent = 'Camera permission was not given. You can allow it in your browser settings.'; });
  }
  function stopCam() {
    if (recorder && recorder.state === 'recording') recorder.stop();
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    var v = $('#camPreview'); if (v) v.srcObject = null;
    $('#recBtn').disabled = true; $('#camFlip').disabled = true; $('#camStart').textContent = 'Turn on camera';
    $('#recBtn').textContent = '● Record'; $('#recBtn').classList.remove('on');
  }
  $('#camStart').addEventListener('click', function () { stream ? stopCam() : startCam(); });
  $('#camFlip').addEventListener('click', function () { facing = facing === 'user' ? 'environment' : 'user'; startCam(); });
  $('#recBtn').addEventListener('click', function () {
    if (recorder && recorder.state === 'recording') { recorder.stop(); return; }
    chunks = [];
    try { recorder = new MediaRecorder(stream); } catch (e) { $('#camNote').textContent = 'Recording is not supported here.'; return; }
    recorder.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onstop = function () {
      $('#recBtn').textContent = '● Record'; $('#recBtn').classList.remove('on');
      var blob = new Blob(chunks, { type: recorder.mimeType || 'video/mp4' });
      openDB().then(function () { tx('readwrite').put({ id: Date.now(), blob: blob }).onsuccess = renderClips; });
    };
    recorder.start(1000);
    this.textContent = '■ Stop'; this.classList.add('on');
  });

  /* ---------- my recipe cards ---------- */
  var mine = load('mine', []);
  function renderMine() {
    $('#myRecipes').innerHTML = mine.map(function (r, i) {
      return '<div class="card"><h3>' + esc(r.name) + '</h3>' +
        (r.ings ? '<ul>' + r.ings.split('\n').filter(Boolean).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        (r.steps ? '<p class="pre">' + esc(r.steps) + '</p>' : '') +
        '<button class="btn sm ghost" data-delmine="' + i + '">Delete</button></div>';
    }).join('');
  }
  $('#myRecipeForm').addEventListener('submit', function (e) {
    e.preventDefault();
    mine.unshift({ name: $('#myName').value.trim(), ings: $('#myIngs').value.trim(), steps: $('#mySteps').value.trim(), at: Date.now() });
    save('mine', mine); this.reset(); renderMine();
  });
  $('#myRecipes').addEventListener('click', function (e) { var i = e.target.dataset.delmine; if (i == null) return; mine.splice(+i, 1); save('mine', mine); renderMine(); });
  $('#exportMine').addEventListener('click', function () {
    var text = mine.map(function (r) { return r.name.toUpperCase() + '\n\nIngredients:\n' + r.ings + '\n\nSteps:\n' + r.steps; }).join('\n\n----------\n\n') || 'You have not saved any recipes yet.';
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = 'my-butterlore-recipes.txt'; a.click();
  });

  /* ---------- static content ---------- */
  $('#tipTable').innerHTML = '<tr><th>Where</th><th>Suggested tip</th></tr>' + window.BL_TIPS.map(function (t) { return '<tr><td>' + esc(t[0]) + '</td><td>' + esc(t[1]) + '</td></tr>'; }).join('');
  function calc() {
    var b = parseFloat($('#bill').value), p = parseFloat($('#pct').value), n = Math.max(1, parseInt($('#people').value, 10) || 1);
    if (!(b > 0) || !(p >= 0)) { $('#tipOut').textContent = ''; return; }
    var tip = b * p / 100, total = b + tip;
    $('#tipOut').textContent = 'Tip $' + tip.toFixed(2) + ' · Total before tax $' + total.toFixed(2) + (n > 1 ? ' · Each $' + (total / n).toFixed(2) : '');
  }
  ['#bill', '#pct', '#people'].forEach(function (s) { $(s).addEventListener('input', calc); });

  var card = function (h, p, extra) { return '<div class="card"><h3>' + esc(h) + '</h3>' + (extra ? '<p class="tagline">' + esc(extra) + '</p>' : '') + '<p>' + esc(p) + '</p></div>'; };
  $('#venues').innerHTML = window.BL_VENUES.map(function (v) { return card(v[0], v[2], v[1]); }).join('');
  $('#codes').innerHTML = window.BL_CODES.map(function (v) { return card(v[0], v[1]); }).join('');
  $('#chefTips').innerHTML = window.BL_CHEF_TIPS.map(function (v) { return card(v[0], v[1]); }).join('');
  $('#gear').innerHTML = window.BL_GEAR.map(function (v) { return '<div class="card"><h3>' + esc(v[0]) + '</h3><p>' + esc(v[1]) + '</p><p class="small"><b>Great for:</b> ' + esc(v[2]) + '</p></div>'; }).join('');
  $('#watch').innerHTML = window.BL_WATCH.map(function (v) { return '<a class="card link" href="' + esc(v[2]) + '"><h3>' + esc(v[0]) + ' ↗</h3><p>' + esc(v[1]) + '</p></a>'; }).join('');
  $('#reviewSites').innerHTML = window.BL_REVIEW_SITES.map(function (v) { return '<a class="btn ghost" href="' + esc(v[1]) + '">' + esc(v[0]) + ' ↗</a>'; }).join('');
  $('#foodCards').innerHTML = window.BL_CARDS.map(function (v) { return '<li><a href="' + esc(v[1]) + '">' + esc(v[0]) + '</a></li>'; }).join('');
  var S = window.BL_SOURCES;
  $('#timeline').innerHTML = window.BL_TIMELINE.map(function (t) {
    var s = S[t[2]];
    return '<li><span class="yr">' + esc(t[0]) + '</span><p>' + esc(t[1]) + ' <a class="src" href="' + esc(s[1]) + '" title="' + esc(s[0]) + '">source</a></p></li>';
  }).join('');
  var stores = [['Grocery stores', 'grocery store'], ['Farmers markets', 'farmers market'], ['Warehouse clubs', 'warehouse club'], ['Restaurant supply', 'restaurant supply store'], ['Asian markets', 'asian grocery store'], ['Latin markets', 'latin market'], ['Butchers', 'butcher shop'], ['Kitchen stores', 'kitchen supply store']];
  var apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  $('#storeBtns').innerHTML = stores.map(function (s) {
    var q = encodeURIComponent(s[1] + ' near me');
    var url = apple ? 'https://maps.apple.com/?q=' + q : 'https://www.google.com/maps/search/' + q;
    return '<a class="btn ghost" href="' + url + '">' + esc(s[0]) + '</a>';
  }).join('');

  // Chrome on Android, Chromebooks and computers offers its own install box; use it when it is there.
  var installer = null, cros = /CrOS/.test(navigator.userAgent);
  if (!apple && !/Android/i.test(navigator.userAgent)) $('#installTip').textContent = '📲 Install ButterLore';
  window.addEventListener('beforeinstallprompt', function (e) { installer = e; });
  $('#installTip').addEventListener('click', function (e) {
    e.preventDefault();
    if (installer) { installer.prompt(); installer = null; return; }
    if (cros) { alertSmall('Choose the install icon in the address bar, or open the Chrome menu and choose "Install page as app."'); return; }
    alertSmall(apple ? 'In Safari, tap the Share button, then "Add to Home Screen."' : 'In your browser menu, choose "Install app" or "Add to Home screen."');
  });

  renderPantry(); renderShop(); renderMine(); renderClips(); show();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
})();
