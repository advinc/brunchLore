"""Adds one thank-you line to every app's pages, with a link to that app's list on /credits/.
It runs on the finished site (hosting/build.sh), so an app's own files stay as its project wrote them and the line
comes back by itself after each update. A page whose usual spot is gone is left alone, with a warning."""
import base64, hashlib, json, pathlib, re, sys

OUT = pathlib.Path(sys.argv[1])
ROOT = pathlib.Path(__file__).resolve().parent.parent
apps = json.loads((ROOT / "_data/credits.json").read_text(encoding="utf-8"))["apps"]
WORDS = {"photos": "photos", "music": "music", "data": "data"}

def line(a):
    kinds = [WORDS[k] for k in WORDS if a.get(k)]
    what = kinds[0] if len(kinds) == 1 else ", ".join(kinds[:-1]) + " and " + kinds[-1]
    return f'Thank you to everyone who shared the <a href="https://brunchlore.com/credits/#{a["id"]}">free {what} in {a["name"].replace(chr(39), "’")}</a>.'

def before_last(s, mark, add):
    i = s.rfind(mark)
    return None if i < 0 else s[:i] + add + s[i:]

def footer(s, t):
    for mark in ("</p></footer>", "</p>\n</footer>", "</p> </footer>"):
        if mark in s: return before_last(s, mark, " " + t)
    return before_last(s, "</footer>", f'<p class="thanks">{t}</p>' if "<div" in s[s.rfind("<footer"):s.rfind("</footer>")] else " " + t)

last_p = lambda s, t: before_last(s, "</p>", " " + t)
def after(mark, wrap="{}"):
    return lambda s, t: s.replace(mark, mark + wrap.format(t), 1) if mark in s else None

# The usual spot is the footer. These pages keep theirs elsewhere.
SPOTS = {
    "backyardlore/app.js": after('const foot = () => `<p class="foot">', "{} "),
    "backyardlore/compact.js": after('const foot = () => `<div class="foot">', "<p>{}</p>"),
    "backyardlore/compact.html": None, "backyardlore/index.html": None,
    "beforelore/index.html": after('part of <a href="https://brunchlore.com/">BrunchLore</a>', ". {}"),
    "bironylore/index.html": after('part of <a href="https://brunchlore.com/">BrunchLore</a>.', " {}"),
    "bonelore/index.html": after("free books from Rice University.", " {}"),
    "bonelore/compact.html": after("free books from Rice University.", " {}"),
    "butterlore/kitchen/pages.js": lambda s, t: s.replace("page('📷 Picture credits', ", "page('📷 Picture credits', '<p>" + t + "</p>' + ", 1) if "page('📷 Picture credits', " in s else None,
    "butterlore/index.html": None, "butterlore/compact.html": None,
    "beatlore/index.html": None, "beatlore/support/index.html": None,   # BeatLore's page is one packed file, and its help page is part of an Apple review
}
for a in ("backyardlore", "bloomlore", "bonelore", "bowerlore", "burrowlore"): SPOTS[f"{a}/support/index.html"] = last_p

done = 0
for a in apps:
    i, t = a["id"], line(a)
    if i == "brunchlore": continue
    pages = dict.fromkeys([f"{i}/index.html", f"{i}/compact.html", f"{i}/support/index.html"] + [p for p in SPOTS if p.startswith(i + "/")])
    for p in pages:
        f, how = OUT / p, SPOTS.get(p, footer)
        if not f.exists() or how is None: continue
        old = f.read_bytes(); new = how(old.decode("utf-8"), t)
        if new is None:
            print(f"::warning::The thank-you line did not fit in {p}."); continue
        new = new.encode("utf-8"); f.write_bytes(new); done += 1
        # BilkLore's offline helper keeps a fingerprint of its main page, so it gets the one of the finished page.
        sw = OUT / i / "sw.js"
        if p == f"{i}/index.html" and sw.exists():
            mark = "sha256-" + base64.b64encode(hashlib.sha256(new).digest()).decode()
            sw.write_text(re.sub(r"('\./': ')sha256-[^']+", lambda m: m[1] + mark, sw.read_text(encoding="utf-8")), encoding="utf-8")
print("Thank-you line on", done, "pages")
