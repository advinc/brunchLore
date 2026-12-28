"""Builds the reading pages that search engines can read: one per plant, animal, recipe and guide, plus a few long lists.
The words come from the same files the apps on the site use, so editing those is enough; nothing is typed twice.
Runs after Jekyll (hosting/build.sh) and adds every page it writes to sitemap.xml.
A page that can't be built is left out with a warning, so a change in one app's data never blocks publishing."""
import html, json, pathlib, sys, traceback

OUT = pathlib.Path(sys.argv[1])
SITE = "https://brunchlore.com"
made = []

THEMES = {
    "bloomlore": dict(name="BloomLore", home="/bloomlore/", icon="bloomlore", colors="--ground:#FBF0F4;--card:#FFFBFC;--ink:#21101A;--soft:#5E4553;--line:#DFC2CF;--acc:#2A6130;--on:#fff",
                      dark="--ground:#1E0D16;--card:#2B1621;--ink:#fff;--soft:#D5BCC8;--line:#5B394A;--acc:#A5D77B;--on:#1E0D16", note="For information and history only, not medical advice."),
    "backyardlore": dict(name="BackyardLore", home="/backyardlore/", icon="backyardlore", colors="--ground:#F6F3EC;--card:#FFFDF8;--ink:#161412;--soft:#5E584E;--line:#E2D8C2;--acc:#805812;--on:#fff",
                         note="Watch wild animals from a distance, and leave them where they are."),
    "butterlore": dict(name="ButterLore", home="/butterlore/kitchen/", icon="butterlore", colors="--sans:ui-rounded,\"SF Pro Rounded\",-apple-system,\"Segoe UI\",system-ui,sans-serif;--ground:#fff4e8;--card:#fff;--ink:#2b1d0e;--soft:#66543c;--line:rgba(43,29,14,.12);--acc:#a05f00;--on:#fff", note=""),
    "bonelore": dict(name="BoneLore", home="/bonelore/", icon="bonelore", colors="--ground:#EFF7FD;--card:#fff;--ink:#10263A;--soft:#4A5F71;--line:#D3E3EF;--acc:#0B5C93;--on:#fff",
                     dark="--ground:#0B1A26;--card:#132635;--ink:#EEF6FC;--soft:#AABECE;--line:#274158;--acc:#7CC8F8;--on:#0E2A40", note="Calculator names belong to their makers. BoneLore is not connected with them."),
    "bodylore": dict(name="BodyLore", home="/bodylore/", icon="bodylore", colors="--head:Cochin,\"Hoefler Text\",Baskerville,\"BL Serif\",Georgia,serif;--ground:#0B0A16;--card:#15132A;--ink:#F4EFE6;--soft:#B9B2C9;--line:#3A3560;--acc:#E9B949;--on:#1A1426",
                     note="For general fitness, not medical advice. Stop if something hurts, and ask a doctor first if you are injured, pregnant or new to exercise."),
    "bricolore": dict(name="BricoLore", home="/bricolore/", icon="bricolore", colors="--ground:#FFF8EA;--card:#fff;--ink:#1E1B2E;--soft:#625C74;--line:#E9E1D2;--acc:#1E1B2E;--on:#fff", note=""),
    "bironylore": dict(name="b'ironyLore", home="/bironylore/", icon="bironylore", colors="--head:\"BL Serif\",Georgia,serif;--sans:\"BL Serif\",Georgia,serif;--ground:#05191c;--card:#0b2a2e;--ink:#f3e6c8;--soft:#d9ccab;--line:#24474a;--acc:#e9c98a;--on:#05191c", note=""),
    "burrowlore": dict(name="BurrowLore", home="/burrowlore/", icon="burrowlore", colors="--sans:ui-rounded,\"SF Pro Rounded\",\"Arial Rounded MT Bold\",\"BL Sans\",system-ui,sans-serif;--ground:#D9EFFC;--card:#fff;--ink:#17324A;--soft:#3E5A72;--line:rgba(23,50,74,.16);--acc:#1C7638;--on:#fff", note="A grown-up stays beside the child the whole time."),
}

e = lambda s: html.escape(str(s), quote=True)
load = lambda p: json.loads((OUT / p).read_text(encoding="utf-8"))
p = lambda s: f"<p>{e(s)}</p>" if s else ""
ul = lambda items, tag="ul": f"<{tag}>" + "".join(f"<li>{e(i)}</li>" for i in items) + f"</{tag}>" if items else ""


def link(url, text):
    return f'<a href="{e(url)}" rel="noopener">{e(text)}</a>' if str(url or "").startswith("https://") else e(text)


def src(items):
    """Sources: dicts with title/name, publisher and maybe url, or [title, url] pairs."""
    rows = []
    for s in items or []:
        s = {"title": s[0], "url": s[1]} if isinstance(s, list) else s
        title, pub = s.get("title") or s.get("name", ""), s.get("publisher", "")
        rows.append("<li>" + link(s.get("url"), title) + (f", {e(pub)}" if pub else "") + "</li>")
    return "<ul class=\"src\">" + "".join(dict.fromkeys(rows)) + "</ul>" if rows else ""


def fold(title, body, opened=False, level=2):
    return f'<details{" open" if opened else ""}><summary><h{level}>{e(title)}</h{level}></summary><div class="in">{body}</div></details>' if body else ""


def facts(rows):
    rows = [(k, v) for k, v in rows if v]
    return '<dl class="facts">' + "".join(f"<dt>{e(k)}</dt><dd>{e(v)}</dd>" for k, v in rows) + "</dl>" if rows else ""


def cut(text, n=155):
    text = " ".join(str(text).split())
    return text if len(text) <= n else text[:n].rsplit(" ", 1)[0].rstrip(",;:.") + "…"


def page(app, path, title, h1, desc, body, trail=(), sci="", lead="", image=None, credit=None, side="", ld=None, go=None):
    """image: site path. credit: (artist, license, url). trail: [(name, path)] between the app and this page."""
    t, url = THEMES[app], SITE + path
    full, desc = f"{title} · {t['name']}", cut(desc)
    if image and not (OUT / image.lstrip("/")).is_file():
        image = None
    crumbs = [(t["name"], t["home"]), *trail, (h1, path)]
    data = [{"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + u} for i, (n, u) in enumerate(crumbs)]}]
    if ld:
        org = {"@type": "Organization", "name": "BrunchLore", "url": SITE + "/"}
        data.append({"@context": "https://schema.org", **ld, "url": url, "description": desc, "author": org, "publisher": org, **({"image": SITE + image} if image else {})})
    fig = ""
    if image:
        who = credit and credit[0].removeprefix("Photo by ").removesuffix(" from (optional)")
        by = f"<figcaption>Photo: {e(who)}, {link(credit[2], credit[1])}</figcaption>" if credit else ""
        fig = f'<figure><img src="{e(image)}" alt="{e(h1)}" width="400" height="300">{by}</figure>'
    dark = f"@media(prefers-color-scheme:dark){{body{{{t['dark']}}}}}" if "dark" in t else ""
    doc = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="text-scale" content="scale">
<title>{e(full)}</title>
<meta name="description" content="{e(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{url}">
<meta property="og:title" content="{e(full)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="BrunchLore">
<meta property="og:image" content="{SITE}{e(image or '/assets/cards/site.png')}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/spread/{t['icon']}.png">
<link rel="stylesheet" href="/assets/topic.css?v=2">
<style>body{{{t['colors']}}}{dark}</style>
{"".join('<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False).replace("<", chr(92) + "u003c") + "</script>" for d in data)}
</head>
<body>
<header class="top"><a href="/" aria-label="BrunchLore home"><img src="/assets/spread/brunchlore.png" alt="" width="24" height="24">BrunchLore</a><a href="{t['home']}"><img src="/assets/spread/{t['icon']}.png" alt="" width="24" height="24">{e(t['name'])}</a></header>
<main>
<nav class="crumbs" aria-label="Where you are">{" › ".join(f'<a href="{u}">{e(n)}</a>' for n, u in crumbs[:-1])}</nav>
<h1>{e(h1)}</h1>{f'<p class="sci">{e(sci)}</p>' if sci else ''}
{f'<p class="lead">{e(lead)}</p>' if lead else ''}
{f'<div class="intro{" pic" if fig and side else ""}">{fig}{side}</div>' if fig or side else ''}
{body}
{f'<a class="go" href="{e(go[1])}">{e(go[0])}</a>' if go else ''}
</main>
<footer>{e(t['note'])} Part of <a href="/">BrunchLore™</a> · <a href="/apps/">All the apps</a> · <a href="/privacy/">Privacy</a>. This page does not use ads, trackers or cookies.</footer>
</body>
</html>
"""
    f = OUT / path.strip("/") / "index.html"
    if f.exists():
        raise ValueError(f"{path} already exists")
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(doc, encoding="utf-8")
    made.append(path)


def each(items, build):
    """Builds one page per item and keeps going when one fails. Returns the items that worked."""
    good = []
    for x in items:
        try:
            build(x); good.append(x)
        except Exception as err:
            print(f"::warning::topic page left out: {build.__name__} {x.get('id') if isinstance(x, dict) else x}: {err!r}")
    return good


def index(app, path, title, h1, desc, lead, groups, trail=()):
    """groups: [(heading, [(name, path)])]"""
    body = "".join(fold(f"{g} ({len(r)})", '<ul class="list">' + "".join(f'<li><a href="{u}">{e(n)}</a></li>' for n, u in sorted(r, key=lambda x: x[0].lower())) + "</ul>", i == 0) for i, (g, r) in enumerate(groups) if r)
    page(app, path, title, h1, desc, body, lead=lead, trail=trail, ld={"@type": "CollectionPage", "name": h1})


def grouped(items, key, row):
    out = {}
    for x in items:
        out.setdefault(key(x), []).append(row(x))
    return sorted(out.items())


def bloomlore():
    plants, base = load("bloomlore/guide/guide.json")["plants"], "/bloomlore/plants/"
    credits = {c["id"]: (c["artist"], c["license"], c["url"]) for c in load("bloomlore/guide/credits.json")}
    trail = [("Plants", base)]

    def plant(x):
        s, name = x["sections"], x["common"]
        tr, g, m = s["idr"]["traits"], s["grow"], s["market"]
        w, l, soil, t, h = g["water"], g["light"], g["soil"], g["temperature"], g["harvest"]
        care = f"<h3>Water</h3>{p(w['amount'] + '. ' + w['frequency'] + '.')}{p('Too much: ' + w['signsOver'] + '.')}{p('Too little: ' + w['signsUnder'] + '.')}" \
               f"<h3>Soil and feeding</h3>{p(soil['texture'] + '. pH ' + soil['ph'] + '.')}{p(soil['amendments'] + '.')}{p(g['fertilizer'] + '.')}" \
               f"<h3>Pruning</h3>{p(g['pruning'] + '.')}<h3>Get more from it</h3>{ul(g['maximize'])}"
        steps = "<ol>" + "".join(f"<li><b>{e(a['stage'])}</b> (day {a['startDay']} to {a['endDay']}): {e(a['todo'])}</li>" for a in g["timeline"]) + "</ol>"
        harvest = p(f"When: {h['window']}.") + p(f"Look for: {h['signs']}.") + p(h["method"] + ".") + p(f"Yield: {h['yield']}.") + "".join(f"<h3>{e(k['method'])}</h3>{p(k['steps'])}{p('Keeps: ' + k['shelfLife'] + '.')}" for k in m["preserve"])
        pests = "".join(f"<h3>{e(k['pest'])}</h3>{p(k['signs'] + '.')}{ul(k['natural'])}" for k in g["pests"])
        good, avoid = g["companions"]["good"], g["companions"]["avoid"]
        friends = (("<h3>Grows well with</h3>" + ul(good)) if good else "") + (("<h3>Keep apart from</h3>" + ul(avoid)) if avoid else "")
        hist = p(s["hist"]["overview"]) + "".join(f"<h3>{e(k['people'])}, {e(k['era'])}</h3>{p(k['use'])}{p(k['culture'])}<p class=\"src\">{e(k['source'])}</p>" for k in s["hist"]["entries"])
        tox = s["chem"]["safety"]["toxicity"]
        page("bloomlore", f"{base}{x['id']}/", f"How to grow {name}: care, harvest and history", name,
             f"How to grow {name} ({x['scientific']}): {l['hours']}, {w['amount'][:1].lower() + w['amount'][1:]}, soil pH {soil['ph']}. Care, pests, harvest and history.",
             fold("Care", care, True) + fold("From planting to harvest", steps) + fold("Harvest and keep it", harvest) + fold("Pests", pests) + fold("Companion plants", friends) + fold("Safety", p(tox)) + fold("Stories and history", hist) + fold("Sources", src(s["hist"]["sources"])),
             trail=trail, sci=x["scientific"], image=f"/bloomlore/guide/photos/photo-{x['id']}.jpg", credit=credits.get(x["id"]),
             side=facts([("Light", l["hours"]), ("Water", w["frequency"]), ("Soil pH", soil["ph"]), ("Temperature", t["ideal"]), ("Zones", tr["hardinessZones"]), ("Height", tr["matureHeight"]), ("Lifecycle", tr["lifecycle"]), ("First harvest", f"About day {h['firstDay']}" if h.get("firstDay") else ""), ("Native to", tr["nativeRange"])]),
             ld={"@type": "Article", "headline": f"How to grow {name}"}, go=("Open in BloomLore", f"/bloomlore/#/plant/{x['id']}"))
    ok = each(plants, plant)
    index("bloomlore", base, f"{len(ok)} plants from A to Z: how to grow each one", "Plants from A to Z", f"Care, harvest, pests and history for {len(ok)} plants: herbs, vegetables, fruit, flowers and more.",
          "Pick a plant for its light, water and soil, when to harvest it, and the stories people told about it.", grouped(ok, lambda x: x["category"].capitalize(), lambda x: (x["common"], f"{base}{x['id']}/")))


def backyardlore():
    d, base = load("backyardlore/data/guide.json"), "/backyardlore/animals/"
    credits = {c["id"]: (c["artist"], c["license"], c["url"]) for c in load("backyardlore/data/credits.json")}

    def animal(x):
        s, name = x["sections"], x["common"]
        tr, sp, le = s["idr"]["traits"], s["spot"], s["learn"]
        img = next((f"/backyardlore/img/{k}/{x['id']}{ext}" for k in ("web", "photos", "thumbs") for ext in (".webp", ".jpg") if (OUT / f"backyardlore/img/{k}/{x['id']}{ext}").is_file()), None)
        look = ul(sp.get("fieldMarks")) + (f"<h3>Sound</h3>{p(sp['voice'])}" if sp.get("voice") else "") + "".join(f"<h3>{'Easy to tell apart' if k['name'].startswith('None') else 'Looks like: ' + e(k['name'])}</h3>{p(k['how'] + ('' if k['how'].endswith('.') else '.'))}" for k in sp.get("similar", []))
        signs = ul(sp.get("signs")) + (p("Tracks: " + x["track"]["text"]) if x.get("track", {}).get("text") else "")
        life = "".join(f"<h3>{e(k['title'])}</h3>{p(k['text'])}" for k in le.get("adaptations", [])) + "".join(f"<h3>{e(k['stage'])}</h3>{p(k['text'])}" for k in le.get("lifeCycle", [])) + (f"<h3>Its place in nature</h3>{p(le['ecology'])}" if le.get("ecology") else "")
        hi = le.get("history") or {}
        story = p(hi.get("overview")) + "".join(f"<h3>{e(k.get('people', ''))}{', ' + e(k['era']) if k.get('era') else ''}</h3>{p(k.get('text'))}" for k in hi.get("entries", []))
        rep = x.get("report", {})
        report = ul(rep.get("tips")) + p(rep.get("rules")) + src([{"title": d["societies"][k]["name"], "url": d["societies"][k]["url"]} for k in rep.get("societies", []) if k in d["societies"]])
        page("backyardlore", f"{base}{x['id']}/", f"{name}: how to spot one, tracks, habitat and life", name,
             f"{name} ({x['scientific']}): {tr.get('size', '')}. Lives in {sp.get('habitat', '')}",
             fold("What it looks like", look, True) + fold("Signs and tracks", signs) + fold("Where and when to look", p(sp.get("habitat")) + p(sp.get("when")) + p(sp.get("behavior")) + p(sp.get("etiquette"))) + fold("How it lives", life) + fold("Its story with people", story) + fold("Saw one? Tell the scientists", report) + fold("Sources", src(le.get("sources") or hi.get("sources") or s.get("sources"))),
             trail=[("Animals", base)], sci=x["scientific"], image=img, credit=credits.get(x["id"]),
             side=facts([("Group", tr.get("group")), ("Size", tr.get("size")), ("Lifespan", tr.get("lifespan")), ("Eats", tr.get("diet")), ("Native to", tr.get("nativeRange")), ("Status", tr.get("status"))]),
             ld={"@type": "Article", "headline": f"{name}: how to spot one"}, go=("Open in BackyardLore", f"/backyardlore/#/animal/{x['id']}"))
    ok = each(d["animals"], animal)
    names = {"bird": "Birds", "mammal": "Mammals", "reptile": "Reptiles", "amphibian": "Amphibians", "fish": "Fish and sea life", "insect": "Insects", "spider": "Spiders"}
    index("backyardlore", base, f"{len(ok)} backyard animals: tracks, signs and how to spot them", "Animals from A to Z", f"Field notes on {len(ok)} birds, mammals, reptiles, insects and more: what they look like, their tracks and signs, and where to look.",
          "Pick an animal to see how to tell it apart, the signs it leaves, and who to tell when you see one.", grouped(ok, lambda x: names.get(x["category"], x["category"].capitalize()), lambda x: (x["common"], f"{base}{x['id']}/")))


def amount(i):
    n = i.get("amount")
    n = "" if n is None else {0.25: "1/4", 0.33: "1/3", 0.5: "1/2", 0.67: "2/3", 0.75: "3/4", 1.5: "1 1/2", 2.5: "2 1/2"}.get(n, f"{n:g}" if isinstance(n, (int, float)) else str(n))
    return " ".join(v for v in (n, i.get("unit", ""), i["name"]) if v) + (f", {i['note']}" if i.get("note") else "")


def butterlore():
    core, more = load("butterlore/kitchen/content/core.json"), load("butterlore/kitchen/content/more.json")
    base, gbase, fix = "/butterlore/recipes/", "/butterlore/guides/", lambda s: s.replace("Butterlore", "ButterLore")

    def photo(key):
        f, c = core["pictures"].get(key), more["credits"].get(key)
        return (f"/butterlore/kitchen/img/{f}", (c["a"], c["l"], c.get("s"))) if f and c else (None, None)

    def recipe(r):
        m = more["recipes"][r["id"]]
        img, cr = photo("recipe:" + r["id"])
        ing, steps = [amount(i) for i in r["ingredients"]], [s["text"] for s in m["steps"]]
        ld = {"@type": "Recipe", "name": r["title"], "recipeIngredient": ing, "recipeInstructions": [{"@type": "HowToStep", "text": s} for s in steps], "recipeYield": f"{r['servings']} servings", "totalTime": f"PT{r['minutes']}M", "recipeCategory": r["course"], "recipeCuisine": r["cuisine"]}
        page("butterlore", f"{base}{r['id']}/", f"{r['title']} recipe", r["title"], f"{r['summary']} {r['cuisine']}, {r['minutes']} minutes, serves {r['servings']}. Ingredients, steps and where the dish comes from.",
             fold("Ingredients", ul(ing), True) + fold("Steps", ul(steps, "ol"), True) + fold("Tips", ul([t["tip"] for t in m.get("tips", [])])) + fold("You will need", ul(m.get("equipment"))) + fold("Where it comes from", p(m.get("history")) + src(m.get("sources"))),
             trail=[("Recipes", base)], lead=r["summary"], image=img, credit=cr,
             side=facts([("Time", f"{r['minutes']} minutes"), ("Serves", r["servings"]), ("Kind", f"{r['cuisine']} · {r['course']}"), ("Diet", ", ".join(r.get("diets", [])))]), ld=ld, go=("Cook it step by step in ButterLore", f"/butterlore/kitchen/#recipe/{r['id']}"))

    def guide(g):
        img, cr = photo("guide:" + g["id"])
        m = more["guides"][g["id"]]
        body = "".join(fold(fix(s["heading"]), p(fix(s.get("body", ""))) + ul([fix(b) if isinstance(b, str) else fix(b.get("text", "")) for b in s.get("bullets", [])]) + src(s.get("sources")), i == 0) for i, s in enumerate(m["sections"]))
        page("butterlore", f"{gbase}{g['id']}/", g["title"], g["title"], fix(g["summary"]), body + fold("Sources", src(m.get("sources"))), trail=[("Guides", gbase)], lead=fix(g["summary"]), image=img, credit=cr,
             ld={"@type": "Article", "headline": g["title"]}, go=("Open in ButterLore", f"/butterlore/kitchen/#guide/{g['id']}"))
    titles = [r["title"] for r in core["recipes"]]   # one dish is listed twice in the app: only its last entry gets a page
    ok = each([r for i, r in enumerate(core["recipes"]) if r["title"] not in titles[i + 1:]], recipe)
    index("butterlore", base, f"{len(ok)} recipes by cuisine, with the story behind each dish", "Recipes by cuisine", f"{len(ok)} step-by-step recipes sorted by cuisine, each with its ingredients, tips and where the dish comes from.",
          "Pick a dish for its ingredients, steps and history.", grouped(ok, lambda r: r["cuisine"], lambda r: (r["title"], f"{base}{r['id']}/")))
    ok = each(core["guides"], guide)
    index("butterlore", gbase, "Kitchen, dining out and food safety guides", "Kitchen and dining guides", "Plain guides to tipping, table manners, restaurant inspections, preserving, smoking meat, kitchen tools and food history, with sources.",
          "How to cook it, keep it safe, order it and tip for it.", grouped(ok, lambda g: g["group"], lambda g: (g["title"], f"{gbase}{g['id']}/")))


def bonelore():
    calcs, base = load("bonelore/data/content.json")["CALCULATORS"], "/bonelore/calculators/"

    def calculator(c):
        page("bonelore", f"{base}{c['id']}/", f"How to use the {c['name']}: graphs, zeros, tables and more", f"How to use the {c['name']}", f"{c['name']} steps, key by key: " + ", ".join(s[0].lower() for s in c["sections"]) + ".",
             "".join(fold(s[0], ul(s[1]), i == 0) for i, s in enumerate(c["sections"])), trail=[("Calculators", base)], lead=c.get("note", ""), ld={"@type": "Article", "headline": f"How to use the {c['name']}"}, go=("Solve a problem step by step in BoneLore, free", "/bonelore/"))
    ok = each(calcs, calculator)
    index("bonelore", base, "Graphing calculator how-to: TI-84, TI-Nspire, Casio, Desmos, GeoGebra", "Graphing calculators, key by key", "Which keys to press to graph, find zeros, make tables and run statistics on the TI-84 Plus CE, TI-Nspire, Casio, Desmos and GeoGebra.",
          "Pick yours to see which keys to press.", [("Calculators", [(c["name"], f"{base}{c['id']}/") for c in ok])])


def bodylore():
    forms = load("bodylore/play/content.json")["forms"]
    body = "".join(fold(n, ul(f["steps"], "ol") + (p("Watch for: " + f["watch"]) if f.get("watch") else "") + (p("Where you feel it: " + f["feel"]) if f.get("feel") else ""), i == 0) for i, (n, f) in enumerate(sorted(forms.items())))
    page("bodylore", "/bodylore/exercises/", f"How to do {len(forms)} exercises with good form", "Exercises, step by step", f"Good form for {len(forms)} home exercises, from the goblet squat to child's pose: the steps, the mistake to watch for and where you should feel it.", body,
         lead="The steps, the mistake to watch for, and where you should feel it.", ld={"@type": "Article", "headline": "Exercises, step by step"}, go=("Train with a guide in BodyLore", "/bodylore/"))


def bricolore():
    rows = sorted(load("bricolore/data/lore.json"), key=lambda x: x["y"])
    body = "".join(fold(f"{x['title']} · {x['when']}", "".join(p(t) for t in x["text"]) + (p("Did you know? " + x["know"]) if x.get("know") else "") + src(x.get("src")), i == 0) for i, x in enumerate(rows))
    page("bricolore", "/bricolore/fashion-history/", f"Fashion and sewing history: {len(rows)} moments, with sources", "Fashion and sewing history", "From the first fibers 30,000 years ago to today: a timeline of cloth, clothes, sewing and craft around the world, each with its source.", body,
         lead="A timeline of cloth, clothes and craft from around the world.", ld={"@type": "Article", "headline": "Fashion and sewing history"}, go=("Make something in BricoLore", "/bricolore/"))


def bironylore():
    people = sorted(load("bironylore/greats/people.json")["people"], key=lambda x: x["born"])
    body = "".join(fold(region, "".join(f"<h3>{e(x['name'])} ({e(x['years'])})</h3>{p(x['story'])}{p(x.get('twist'))}" + (f"<p>Read: {link(x['read']['url'], x['read']['title'])}</p>" if x.get("read") else "") + src(x.get("sources")) for x in rows), i == 0)
                   for i, (region, rows) in enumerate(grouped(people, lambda x: x["region"], lambda x: x)))
    page("bironylore", "/bironylore/greats/all/", f"{len(people)} ironic, funny and philosophical writers in history", "Ironic, funny and philosophical writers", f"{len(people)} of history's sharpest writers by region, from ancient Egypt to now: who they were, the ironic twist, and where to read them free.", body,
         trail=[("The greats", "/bironylore/greats/")], lead="Who they were, the ironic twist, and where to read them.", ld={"@type": "Article", "headline": "Ironic, funny and philosophical writers"}, go=("Meet the greats in b'ironyLore", "/bironylore/greats/"))


def burrowlore():
    c = load("burrowlore/play/content.json")
    tries = "".join(fold(x["title"], p(x["wonder"]) + p("You need: " + x["need"]) + ul(x["steps"], "ol") + p("Why: " + x["why"]), i == 0) for i, x in enumerate(c["experiments"]))
    make = "".join(fold(x["title"], p("You need: " + x["need"]) + ul([("Grown-up's job: " if s.get("grownUp") else "") + s["text"] for s in x["steps"]], "ol") + p("Safety: " + x["safety"] if x.get("safety") else "") + p("Why: " + x["why"] if x.get("why") else "")) for x in c["make"])
    page("burrowlore", "/burrowlore/experiments/", f"{len(c['experiments']) + len(c['make'])} easy science experiments and things to make, ages 3 to 5", "Easy experiments for little ones", "Simple science experiments and things to make with ages 3 to 5: float or sink, magnets, a baking soda volcano and more, with what you need and why it works.",
         fold("Safety first", p(c["safety"]) + p(c["makeSafety"]), True) + tries + make, lead="What you need, what to do, and why it works.", ld={"@type": "Article", "headline": "Easy experiments for little ones"}, go=("Play BurrowLore free", "/burrowlore/"))


for build in (bloomlore, backyardlore, butterlore, bonelore, bodylore, bricolore, bironylore, burrowlore):
    try:
        build()
    except Exception:
        traceback.print_exc()
        print(f"::warning::{build.__name__}: some topic pages were left out")

sitemap = OUT / "sitemap.xml"
xml = sitemap.read_text(encoding="utf-8")
sitemap.write_text(xml.replace("</urlset>", "".join(f"  <url><loc>{SITE}{u}</loc></url>\n" for u in made) + "</urlset>"), encoding="utf-8")
print(f"{len(made)} topic pages")
