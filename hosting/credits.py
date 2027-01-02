"""Gathers every free photo, recording and data set we use into _data/credits.json, which brunchlore.com/credits/ shows.
It is a growing collection. Most of it comes straight from the credit files the apps on this site already keep,
so adding a photo there adds it here. Anything without such a file goes in hosting/credits-more.json:
  app > photos, music or data > [title, maker, license, link]
Runs before Jekyll (hosting/build.sh). An app whose file can't be read keeps what was listed last time."""
import html, json, pathlib, re, urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "_data/credits.json"
COMMONS = "https://commons.wikimedia.org/wiki/File:"
read = lambda p: (ROOT / p).read_text(encoding="utf-8")
load = lambda p: json.loads(read(p))
NAMES = {"bironylore": "b'ironyLore"}
name = lambda i: NAMES.get(i, i[0].upper() + i[1:-4] + "Lore")

def scenes():
    # Museum pages checked January 2, 2027. Hossein Behzad painted in the 1900s, so that one is still being checked.
    lic = lambda by, u: "Being checked" if "Behzad" in by else "CC0" if re.search(r"metmuseum|artic\.edu|clevelandart", u) else "Public domain"
    rows = re.findall(r'"[^"]+": \{ title: "([^"]*)", by: "([^"]*)".*?file: "([^"]+)"', read("bironylore/art/scenes.js"))
    return [[t, by, lic(by, u), u] for t, by, u in rows]

def people():
    rows = re.findall(r'"([a-z-]+)": "([^"]+)"', read("bonelore/img/people/list.js"))
    out = []
    for key, line in rows:
        by, lic, file = line.split(" · ")
        out.append([key.replace("-", " ").title(), by, lic, COMMONS + file.split(": ", 1)[1].replace(" ", "_")])
    return out

FROM = {
    "backyardlore": lambda: [[x["animal"], x["artist"], x["license"], x["url"]] for x in load("backyardlore/data/credits.json")],
    "bloomlore": lambda: [[x["plant"], x["artist"], x["license"], x["url"]] for x in load("bloomlore/guide/credits.json")],
    "butterlore": lambda: [[x["t"] if k.startswith(("flag:", "special:")) else k.split(":")[1].replace("-", " ").capitalize(), x["a"], x["l"], x["s"]]
                           for k, x in load("butterlore/kitchen/content/more.json")["credits"].items()],
    "brothlore": lambda: [[x["dish"], x["by"], x["license"], x["source"]] for x in load("_data/cookbooks/photos.json").values()],
    "bironylore": lambda: [["Portrait of " + k.replace("-", " ").title(), x["by"], x["license"], x["file"]] for k, x in load("bironylore/art/credits.json").items()] + scenes(),
    "bodylore": lambda: [[x["title"], x["credit"], x["license"], x["page"]] for x in load("bodylore/data/wonders.json")["art"].values()]
                      + [[x["title"], x["artist"], x["license"].split(" (")[0], x["commons"]] for x in load("bodylore/data/lore-library.json")["images"].values()],
    "bonelore": people,
}

# Where each item came from, shown beside its maker.
SOURCES = {"commons.wikimedia.org": "Wikimedia Commons", "flickr.com": "Flickr", "inaturalist.org": "iNaturalist", "metmuseum.org": "The Met",
           "artic.edu": "Art Institute of Chicago", "clevelandart.org": "Cleveland Museum of Art", "lacma.org": "LACMA", "nasa.gov": "NASA",
           "rawpixel.com": "rawpixel", "nps.gov": "National Park Service", "github.com": "GitHub", "gutenberg.org": "Project Gutenberg"}
def source(url, by):
    host = urllib.parse.urlparse(url).netloc.lower()
    found = next((n for h, n in SOURCES.items() if host == h or host.endswith("." + h)), "")
    return "" if found and found.lower() in by.lower() else found

# The maker's own page, where the link tells us which one it is. hosting/credits-makers.json adds more: {item link: maker's page}.
MAKERS = load("hosting/credits-makers.json")
def maker(url):
    m = re.match(r"https://(?:www\.)?flickr\.com/photos/([^/]+)/", url)
    return MAKERS.get(urllib.parse.unquote(url)) or (f"https://www.flickr.com/photos/{m[1]}/" if m else "")

def tidy(row):
    title, by, lic, url = (html.unescape(str(x)).strip() for x in row)
    title = re.sub(r"\.(jpe?g|png|webp|svg)$", "", title, flags=re.I).replace("_", " ")
    by = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", by)).rstrip(". ")
    by = re.sub(r"^photo by ", "", by)
    if len(by) > 90: by = by[:90].rsplit(" ", 1)[0].rstrip(",;") + "…"
    assert title and lic and url.startswith("http"), row
    return {"title": title, "by": by, "license": lic, "from": source(url, by), "maker": maker(url), "url": url}

def main():
    more = load("hosting/credits-more.json")
    try: last = {a["id"]: a for a in json.loads(OUT.read_text(encoding="utf-8"))["apps"]}
    except Exception: last = {}
    apps = []
    for i in sorted(set(FROM) | set(more)):
        try:
            groups = {k: list(v) for k, v in more.get(i, {}).items()}
            if i in FROM: groups["photos"] = FROM[i]() + groups.get("photos", [])
            app = {"id": i, "name": name(i)}
            for k in ("photos", "music", "data"):
                seen, rows = set(), []
                for r in map(tidy, groups.get(k, [])):
                    key = urllib.parse.unquote(r["url"])
                    if k == "photos" and key in seen: continue
                    seen.add(key); rows.append(r)
                if rows: app[k] = sorted(rows, key=lambda r: r["title"].lower())
        except Exception as err:
            print(f"::warning::Credits for {i} could not be read ({err!r}); the last list stays.")
            app = last.get(i)
            if not app: continue
        apps.append(app)
    total = {k: sum(len(a.get(k, [])) for a in apps) for k in ("photos", "music", "data")}
    OUT.write_text(json.dumps({"total": total, "apps": apps}, ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    print("Credits:", total, {a["id"]: sum(len(a.get(k, [])) for k in total) for a in apps})

main()
