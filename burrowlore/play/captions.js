// The linked captions: under every photo, who took it and where it is. The links open through the grown-up question in core.js.
// Same credits as credits/index.html, by file name. The garden and the roses have theirs written in the page.
(() => {
  const ART = {
    "bug-letters":[["Hummingbird","Watts, CC BY 4.0","https://commons.wikimedia.org/wiki/File%3ARuby-throated_Hummingbird_-_Hampton_Roads_-_Virginia_-_Flickr_-_watts_photos.jpg"],["Rose","Bernard Spragg, CC0","https://www.flickr.com/photos/88123769@N02/8098167473"]],
    "bug-numbers":[["Honey bee","Conall, CC BY 2.0","https://commons.wikimedia.org/wiki/File%3AHoney_bee_on_Rose_%22Garvey%22_%2843712075604%29.jpg"],["Rose","Natalka Ukraine (baby-bear.org), CC BY 4.0","https://commons.wikimedia.org/wiki/File:Rosa_Karma_flower_close-up_view_by_baby-bear.org_Natalka_Ukraine.jpg"]],
    "bug-shapes":[["Swallowtail butterfly","Joselodos, CC0","https://commons.wikimedia.org/wiki/File%3ASwallowtail_butterfly_up_close.jpg"],["Rose","Caleb Woods, CC0","https://commons.wikimedia.org/wiki/File:Pink_flower_in_close-up_(Unsplash).jpg"]],
    "bug-experimenter":[["Hummingbird moth","Insects Unlocked, CC0","https://commons.wikimedia.org/wiki/File%3ABumblebee_Hawkmoth%2C_Hemaris_sp._%2834307101735%29.jpg"],["Rose","Bernard Spragg, CC0","https://www.flickr.com/photos/88123769@N02/8098167473"]],
    "bug-trace":[["Ladybug","Romzig, CC0","https://commons.wikimedia.org/wiki/File%3AMarienk%C3%A4fer_%28M%C3%A4rz_2026%29_1.jpg"],["Rose","AsaQuathern, CC BY 4.0","https://commons.wikimedia.org/wiki/File:Pink_Rose_Closeup_With_Black_Background.jpg"]],
    "bug-science":[["Monarch butterfly","Thomas Bresson, CC BY 2.0","https://commons.wikimedia.org/wiki/File%3AComputerHotline_-_Danaus_plexippus_%28by%29_%283%29.jpg"],["Rose","Bernard Spragg, CC0","https://www.flickr.com/photos/88123769@N02/8098167473"]],
    "moon":[["The moon","NASA, Public domain","https://science.nasa.gov/moon/"]],
    "eco-satellite":[["Satellite","NASA, Public domain","https://images.nasa.gov/"]],
    "eco-rocket":[["Rocket","NASA, Public domain","https://images.nasa.gov/"]],
    "eco-rover":[["Mars rover","NASA, Public domain","https://images.nasa.gov/"]],
    "eco-station":[["Space station","NASA, Public domain","https://images.nasa.gov/"]],
    "eco-meadow":[["Meadow","Nicholas A. Tonelli, CC BY 2.0","https://commons.wikimedia.org/wiki/File:Flickr_-_Nicholas_T_-_Midday_(2).jpg"]],
    "land-meadow":[["Meadow","Nicholas A. Tonelli, CC BY 2.0","https://commons.wikimedia.org/wiki/File:Flickr_-_Nicholas_T_-_Midday_(2).jpg"]],
    "eco-bee":[["Rusty patched bumble bee","USFWS Midwest Region, CC BY 2.0","https://commons.wikimedia.org/wiki/File:Rusty_Patched_Bumble_Bee_(43003882235).jpg"]],
    "eco-bilby":[["Greater bilby","Unknown author, CC BY 4.0","https://commons.wikimedia.org/wiki/File:Greater_bilby_at_its_burrow,_Astrebla_Downs_National_Park,_2024.jpg"]],
    "eco-dam":[["Dam","Lee Ann Ratledge, CC BY 4.0","https://commons.wikimedia.org/wiki/File:Douglas_Dam_Close-Up_-_Sevier_County,_Tennessee_-_October_19,_2014.jpg"]],
    "eco-rhino":[["Black rhinos","Mussi Katz, CC0","https://commons.wikimedia.org/wiki/File:Rhinos_(22441049399).jpg"]],
    "eco-solar":[["Solar panels","U.S. Fish and Wildlife Service - Midwest Region, Public domain","https://commons.wikimedia.org/wiki/File:Solar_field_(48306874341).jpg"]],
    "eco-stork":[["Oriental stork","Christoph Moning, CC BY 4.0","https://commons.wikimedia.org/wiki/File:Ciconia_boyciana_102491887.jpg"]],
    "eco-tamarin":[["Golden lion tamarin","Rawpixel Ltd, CC BY 2.0","https://commons.wikimedia.org/wiki/File:Golden_Lion_Tamarin_(2018)_by_Skip_Brown._Original_from_Smithsonian's_National_Zoo._Digitally_enhanced_by_rawpixel._(51129518055).jpg"]],
    "eco-tortoise":[["Desert tortoise","U.S. Fish and Wildlife Service, Public domain","https://commons.wikimedia.org/wiki/File:Desert_tortoise_turtle_gopherus_morafkai.jpg"]],
    "eco-tower":[["Cell tower","David Ratledge, CC BY 4.0","https://commons.wikimedia.org/wiki/File:Cellular_Telephone_Tower_-_Knoxville,_Tennessee_-_May_26,_2014.jpg"]],
    "eco-turbine":[["Wind turbines","janie.hernandez55, CC BY 2.0","https://www.flickr.com/photos/56227271@N03/5204475317"]],
    "eco-vulture":[["Egyptian vulture","Selixshiraii, CC0","https://commons.wikimedia.org/wiki/File:Egyptian_Vulture_in_Prague_Zoo.jpg"]],
    "eco-windpump":[["Windmill","Carol M Highsmith, CC0","https://www.rawpixel.com/image/433779/free-photo-image-windmill-memorabilia-renewable-energy"]],
    "land-desert":[["Sonoran Desert","George Gentry, U.S. Fish and Wildlife Service, Public domain","https://commons.wikimedia.org/wiki/File:Saguaro_Cacti_-_DPLA_-_158e44c7609cd9180ed25b9b7ae7f2fe.jpg"]],
    "land-mountain":[["Mountain meadow","Bouke ten Cate, CC BY 4.0","https://commons.wikimedia.org/wiki/File:Tymfristos_flower-rich_grassland.jpg"]],
    "land-outback":[["Uluru","Annette Teng, CC BY 3.0","https://commons.wikimedia.org/wiki/File:Everlastings_at_The_Rock_-_panoramio.jpg"]],
    "land-pond":[["Lotus pond in Tokyo","Yoshikazu Takada, CC BY 2.0","https://commons.wikimedia.org/wiki/File:Lotus_Flower_(20617483881).jpg"]],
    "land-rainforest":[["Amazon rainforest","Andre Deak, CC BY 2.0","https://commons.wikimedia.org/wiki/File:Amazonia.jpg"]],
    "land-savanna":[["Serengeti savanna","Michelle Maria, CC BY 3.0","https://commons.wikimedia.org/wiki/File:Acacia_Tree_in_the_Serengeti,_Tanzania_-_panoramio.jpg"]],
    "photo-monarch":[["Monarch","Thomas Bresson, CC BY 2.0","https://commons.wikimedia.org/wiki/File:Danaus_plexippus_(7).jpg"]],
    "spot-cumulus":[["Cumulus clouds","Lee Ann Ratledge, CC BY 4.0","https://commons.wikimedia.org/wiki/File:Cumulus_Humilis_Clouds_-_Tennessee,_USA_-_July_7,_2014.jpg"]],
    "spot-cirrus":[["Cirrus clouds","Shocksingularity, CC0","https://commons.wikimedia.org/wiki/File:Cirrus_clouds_on_a_sunny_day.jpg"]],
    "spot-altocumulus":[["Altocumulus clouds","Magpieturtle, CC BY 4.0","https://commons.wikimedia.org/wiki/File:Altocumulus_cloud_over_Arden,_NY,_July_18,_2025_01.jpg"]],
    "spot-storm":[["Storm cloud","belgianchocolate, CC BY 2.0","https://commons.wikimedia.org/wiki/File:15_october...ready_for_Madagascar._-_Flickr_-_belgianchocolate.jpg"]],
    "spot-fog":[["Fog","Evelix210, CC BY 3.0","https://commons.wikimedia.org/wiki/File:20170812_210647_LLS.jpg"]],
    "spot-contrail":[["Plane trail","M. Cristian-Ioan, Public domain","https://commons.wikimedia.org/wiki/File:Contrails_3May_2025_(3).jpg"]],
    "spot-aurora":[["Northern lights","Sindre Skrede, CC BY 2.0","https://commons.wikimedia.org/wiki/File:Aurora_borealis_over_Bergen,_Norway_(30990582790).jpg"]],
    "spot-meteor":[["Shooting stars","Stephan Sprinz, CC BY 4.0","https://commons.wikimedia.org/wiki/File:Aurora_and_perseids.jpg"]],
    "spot-comet":[["Comet","WI-Photos, CC0","https://commons.wikimedia.org/wiki/File:Neowise_Comet_Wisconsin1.jpg"]],
    "spot-eclipse":[["Solar eclipse","Brucewaters, CC BY 4.0","https://commons.wikimedia.org/wiki/File:2024_Total_Solar_Eclipse_Corona.jpg"]],
    "spot-plane":[["Airplane","Dominik Scythe, CC0","https://commons.wikimedia.org/wiki/File:Launching_(Unsplash).jpg"]],
    "spot-tower":[["Cell tower","David Ratledge, CC BY 4.0","https://commons.wikimedia.org/wiki/File:Cellular_Telephone_Tower_-_Knoxville,_Tennessee_-_May_26,_2014.jpg"]],
    "spot-rainbow":[["Rainbow","The Eloquent Peasant, CC0","https://commons.wikimedia.org/wiki/File:Rainbow_in_Wahiawa,_Hawaii_03.jpg"]],
    "spot-lightning":[["Lightning","U.S. Air Force, Edward Aspera Jr., Public domain","https://commons.wikimedia.org/wiki/File:Lightning3.jpg"]],
    "spot-buttercup":[["Buttercup","Tb240904, Public domain","https://commons.wikimedia.org/wiki/File:Buttercup_(Ranunculus)_1.JPG"]],
    "spot-dandelion":[["Dandelions","liz west, CC BY 2.0","https://commons.wikimedia.org/wiki/File:4_dandelions.jpg"]],
    "spot-seedhead":[["Dandelion seeds","Phil Sellens, CC BY 2.0","https://commons.wikimedia.org/wiki/File:Dandelion_Seed_Head_(Taraxacum_officinale)_(3560536510).jpg"]],
    "spot-clover":[["Red clover","AnRo0002, CC0","https://commons.wikimedia.org/wiki/File:20190604Trifolium_pratense2.jpg"]],
    "spot-daisy":[["Oxeye daisy","Phil Sellens, CC BY 2.0","https://commons.wikimedia.org/wiki/File:Oxeye_Daisy_(Leucanthemum_vulgare)_(4650296605).jpg"]],
    "spot-ladybug":[["Seven-spot ladybird","gailhampshire, CC BY 2.0","https://commons.wikimedia.org/wiki/File:7-spot_Ladybird._Coccinella_7-punctata_-_Flickr_-_gailhampshire.jpg"]],
    "spot-grasshopper":[["Grasshopper","gailhampshire, CC BY 2.0","https://commons.wikimedia.org/wiki/File:-_Flickr_-_gailhampshire_(62).jpg"]],
    "spot-bee":[["Bumblebee","Mgimelfarb, Public domain","https://commons.wikimedia.org/wiki/File:Bumblebee_on_Tithonia_rotundifolia_Flower.jpg"]],
    "planet-mercury":[["The planets","NASA and partners, Public domain","https://science.nasa.gov/solar-system/planets/"]],
    "planet-venus":[["The planets","NASA and partners, Public domain","https://science.nasa.gov/solar-system/planets/"]],
    "planet-earth":[["The planets","NASA and partners, Public domain","https://science.nasa.gov/solar-system/planets/"]],
    "planet-mars":[["The planets","NASA and partners, Public domain","https://science.nasa.gov/solar-system/planets/"]],
    "planet-jupiter":[["The planets","NASA and partners, Public domain","https://science.nasa.gov/solar-system/planets/"]],
    "planet-saturn":[["The planets","NASA and partners, Public domain","https://science.nasa.gov/solar-system/planets/"]],
    "planet-uranus":[["The planets","NASA and partners, Public domain","https://science.nasa.gov/solar-system/planets/"]],
    "planet-neptune":[["The planets","NASA and partners, Public domain","https://science.nasa.gov/solar-system/planets/"]]};
  const line = keys => { const seen = new Map(); keys.forEach(k => (ART[k] || []).forEach(a => seen.set(a[0] + a[2], a))); return [...seen.values()].sort((a, b) => a[0].localeCompare(b[0])); };   // by name, so a caption never gives away a guessing game
  const put = (box, keys, before) => {
    const list = line(keys), key = list.map(a => a[2]).join(' '); let p = [...box.children].find(x => x.className === 'artcap');
    if (!list.length) { if (p) p.remove(); return; } if (p && p.dataset.k === key) return;
    if (!p) { p = document.createElement('p'); p.className = 'artcap'; box.insertBefore(p, before || null); } p.dataset.k = key; p.replaceChildren(list.length > 1 ? 'Photos: ' : 'Photo: ');
    list.forEach(([name, by, url], i) => { const a = document.createElement('a'); a.href = url; a.rel = 'noopener'; a.textContent = name; p.append(a, `, ${by}${i < list.length - 1 ? '; ' : list.length > 1 ? '. Some are cropped, recoloured or cut out.' : '. It may be cropped or cut out.'}`); });
  };
  function all() {
    document.querySelectorAll('.pop, details.r > .in, #goodnight').forEach(box => {
      if (box.querySelector('.photo')) return;
      const keys = [...box.querySelectorAll('img')].map(i => (i.getAttribute('src') || '').split('/').pop().replace(/\.\w+$/, ''));
      if (box.querySelector('canvas.moonpic')) keys.push('moon'); put(box, keys);
    });
  }
  let due = 0; const soon = () => { if (!due) due = requestAnimationFrame(() => { due = 0; all(); }); };
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); all();
})();
