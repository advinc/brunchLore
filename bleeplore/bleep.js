const PACKS={"brunch":{"from":"BrunchLore","url":"/","name":"Brunch words","words":{"f":["flapjacks","French toast","frittata"],"s":["shakshuka","scones","sourdough"],"b":["brioche","benedict","bagels"],"d":["Danish","doughnuts"],"c":["crêpes","croissants"],"a":["avocado toast"],"p":["pancakes","parfait"],"w":["waffles"],"g":["granola"],"h":["hollandaise","hash browns"],"m":["mimosas"],"j":["jam"],"*":["mimosas","hash browns"]}},"emoji":{"from":"BrunchLore","url":"/","name":"Brunchy emojis","words":{"*":["🥞","🧇","🍳","🥐","🥑","🥓","🥂","☕","🍓","🧈","🍯","🫖"]}},"pun":{"from":"ButterLore","url":"/butterlore/","name":"Food puns","words":{"f":["fork","fudge","fiddlesticks"],"s":["shiitake","sugar","son of a biscuit"],"b":["butternut","biscuits"],"d":["dang it, dumplings","darn tootin'"],"c":["crêpe","crumbs"],"a":["applesauce"],"p":["pickles"],"h":["holy guacamole","hash it out"],"*":["holy guacamole","oh crêpe","what the fork"]}},"butter":{"from":"ButterLore","url":"/butterlore/","name":"ButterLore kitchen","words":{"f":["fondue","focaccia"],"s":["soufflé","sriracha"],"b":["butter","béchamel"],"d":["dumplings"],"c":["caramel","cannoli"],"p":["paprika","pesto"],"*":["butter","garlic bread"]}},"bloom":{"from":"BloomLore","url":"/bloomlore/","name":"BloomLore garden","words":{"f":["ferns","fuchsia"],"s":["succulents","sunflowers"],"b":["begonias","basil"],"d":["daisies","dahlias"],"c":["cactus","clover"],"p":["petunias","peonies"],"h":["hydrangeas"],"*":["thyme","marigolds"]}},"bone":{"from":"BoneLore","url":"/bonelore/","name":"BoneLore bones","words":{"f":["femur","fossils"],"s":["skeletons","sternum"],"b":["bones","brachiosaurus"],"d":["dinosaurs"],"c":["clavicle","coccyx"],"p":["pelvis"],"t":["T. rex"],"*":["fossils","funny bone"]}},"beast":{"from":"BackyardLore","url":"/backyardlore/","name":"BackyardLore animals","words":{"f":["ferrets","flamingos"],"s":["sloths","sea otters"],"b":["badgers","beavers"],"d":["dingoes"],"c":["capybaras"],"p":["platypus","pangolins"],"*":["wombats","narwhals"]}},"bower":{"from":"BowerLore","url":"/bowerlore/","name":"BowerLore scrapbook","words":{"f":["photo frames"],"s":["stickers","scrapbooks"],"b":["bowerbirds","buttons"],"d":["doilies"],"c":["confetti","cardstock"],"p":["polaroids"],"*":["glitter","washi tape"]}},"body":{"from":"BodyLore","url":"/bodylore/","name":"BodyLore gym","words":{"f":["flex","form check"],"s":["squats","sit-ups"],"b":["burpees","biceps"],"d":["deadlifts"],"c":["crunches","cardio"],"p":["push-ups","planks"],"*":["jumping jacks","lunges"]}},"burrow":{"from":"BurrowLore","url":"/burrowlore/","name":"BurrowLore cozy","words":{"f":["fuzzy socks","fireflies"],"s":["snuggles","story time"],"b":["bunnies","blankets"],"d":["dandelions"],"c":["cocoa","cuddles"],"p":["pillow forts"],"*":["teddy bears","bedtime"]}},"brico":{"from":"BricoLore","url":"/bricolore/","name":"BricoLore workshop","words":{"f":["fiddle-faddle","fix-it"],"s":["sawdust","screwdrivers"],"b":["bubble wrap","bolts"],"d":["duct tape"],"c":["cardboard","clothespins"],"p":["pipe cleaners"],"*":["glue sticks","paper clips"]}}};
/* The "Try it" demo on the BleepLore page, for both views. It uses BleepLore's own word packs (copied from the extension's swaps.js).
   The curse words themselves are never on this page: each one is only a first letter in data-b. What you type here stays on the page. */
(() => {
  const VERSES = [['Be ye angry, and sin not.', 'Ephesians 4:26'], ['Let all your things be done with charity.', '1 Corinthians 16:14'], ['They that wait upon the LORD shall renew their strength.', 'Isaiah 40:31'], ['Be ye kind one to another.', 'Ephesians 4:32'], ['Give us this day our daily bread.', 'Matthew 6:11']];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  document.querySelectorAll('.demo').forEach(d => {
    const $ = s => d.querySelector(s), on = $('[name=on]'), pack = $('[name=pack]'), own = $('[name=own]'), note = $('.note-pop'), lines = [...d.querySelectorAll('.msg p')].map(p => [p, [...p.childNodes].map(n => n.nodeType === 3 ? n.data : { letter: n.dataset.b })]);
    for (const k in PACKS) if (!['brunch', 'emoji', 'pun'].includes(k)) pack.append(new Option(PACKS[k].name, k));
    let turn = 0;
    const swap = (letter, i, first) => {
      if (!on.checked) return document.createTextNode(letter.length > 1 ? letter : '#%@!');
      const mode = $('[name=mode]:checked').value, b = el('button', 'sw'); b.type = 'button';
      if (mode === 'blur') { b.classList.add('hid'); b.textContent = letter.length > 1 ? letter : '#%@!'; b.setAttribute('aria-label', 'Blurred word. Tap to show it'); b.onclick = () => { b.classList.toggle('hid'); b.setAttribute('aria-label', b.textContent); }; return b; }
      if (mode === 'verse') { const v = VERSES[i % VERSES.length]; b.classList.add('vs'); b.textContent = `“${v[0]}” (${v[1]})`; b.onclick = () => tell(v[1] + ', King James Version'); return b; }
      const p = PACKS[mode === 'lore' ? pack.value : mode], list = p.words[letter[0].toLowerCase()] || p.words['*'], w = list[(turn + i) % list.length];
      b.textContent = first ? w[0].toUpperCase() + w.slice(1) : w; b.onclick = () => tell(w + ', from ' + p.from, p.url, p.from); return b;
    };
    const tell = (t, url, from) => { note.replaceChildren(el('span', '', t)); if (url) { const a = el('a', '', 'Visit ' + from); a.href = url; note.append(a); } note.hidden = false; };
    const draw = () => {
      note.hidden = true; $('.packs').hidden = $('[name=mode]:checked').value !== 'lore';
      const mine = own.value.split(/[;,]/).map(x => x.trim()).filter(x => x.length > 1).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      const re = mine.length ? new RegExp('(?<![\\p{L}\\p{N}])(' + mine.join('|') + ')(?![\\p{L}\\p{N}])', 'giu') : null;
      let i = 0;
      lines.forEach(([p, parts]) => p.replaceChildren(...parts.flatMap((x, n) => {
        if (typeof x !== 'string') { const before = parts[n - 1] || ''; return [swap(x.letter, i++, !before.trim() || /[.?!]\s*$/.test(before))]; }
        return re ? x.split(re).map((t, k) => k % 2 ? swap(t, i++, t[0] !== t[0].toLowerCase()) : document.createTextNode(t)) : [document.createTextNode(x)];
      })));
    };
    d.addEventListener('change', e => { if (e.target.name === 'own') return; turn++; draw(); }); own.addEventListener('input', draw); draw();
    document.addEventListener('click', e => { if (!note.hidden && !e.target.closest('.sw,.note-pop')) note.hidden = true; });
  });

  /* The little video: captions run, and the sound drops out for the word. The pop is the extension's own sound. */
  document.querySelectorAll('.player').forEach(p => {
    const cap = p.querySelector('.cap'), btn = p.querySelector('.play'), pop = p.querySelector('[name=pop]'); let timers = [], audio;
    const ping = () => { if (!pop.checked) return; try { audio = audio || new AudioContext(); const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(180, t + .12); g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(g).connect(audio.destination); o.start(); o.stop(t + .16); } catch (e) {} };
    const show = (a, b, c) => { cap.replaceChildren(a, ...(b ? [el('mark', '', b), c || ''] : [])); };
    const stop = () => { timers.forEach(clearTimeout); timers = []; p.classList.remove('run', 'mute'); };
    btn.onclick = () => {
      stop(); p.classList.add('run'); if (pop.checked) try { audio = audio || new AudioContext(); audio.resume(); } catch (e) {}
      const at = (ms, f) => timers.push(setTimeout(f, ms));
      show('So I open the oven, and'); at(1500, () => { show('oh, ', 'shakshuka', '!'); p.classList.add('mute'); ping(); }); at(2700, () => { p.classList.remove('mute'); show('The soufflé fell again.'); });
      at(4400, () => { show('Every ', 'flapjacks', ' time!'); p.classList.add('mute'); ping(); }); at(5600, () => { p.classList.remove('mute'); show('Anyway, who wants toast?'); }); at(7400, () => { stop(); show('Tap play to watch it again.'); });
    };
  });
})();
