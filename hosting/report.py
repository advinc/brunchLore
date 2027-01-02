"""Adds one Coming Next line to every app's pages, with a link to the shared page /report/.
It runs on the finished site (hosting/build.sh) after thanks.py and sits right behind the thank-you line,
or in the footer of a page that has none. When an app gets the screen, add its id to IN_APP and its line changes."""
import base64, hashlib, pathlib, re, sys

OUT = pathlib.Path(sys.argv[1])
FIRST = "burrowlore"
IN_APP = set()      # apps whose newest version in the store has Report a Problem inside
NAMES = {"bironylore": "b’ironyLore"}
IDS = "bonelore bilklore bleeplore brothlore bloomlore bowerlore burrowlore butterlore bodylore bricolore backyardlore bironylore beforelore blotlore".split()
# BeatLore is left out while Apple reviews it: its page is one packed file, and its help page is part of the review.
# Short pages that only point somewhere else, or that an app's own script fills in.
SKIP = {"backyardlore/index.html", "backyardlore/compact.html", "butterlore/index.html", "butterlore/compact.html"}
EXTRA = {"backyardlore": ["backyardlore/app.js", "backyardlore/compact.js"], "butterlore": ["butterlore/kitchen/app.js"]}

def line(i):
    n, a = NAMES.get(i, i[:1].upper() + i[1:-4] + "Lore"), f'<a href="https://brunchlore.com/report/#{i}">'
    if i in IN_APP: return f"{a}Report a Problem</a>"
    return f"<b>Coming Next:</b> Report a Problem in the {n} app{', the first one to get it' if i == FIRST else ''}. {a}Use it on the web now</a>."

def place(s, i, t):
    mark = '</p><nav class="foot" aria-label="More from ButterLore">'   # the kitchen draws its own footer
    if mark in s: return s.replace(mark, " " + t + mark, 1)
    m = re.search(r'Thank you to everyone who shared the <a href="https://brunchlore\.com/credits/#' + i + r'">[^<]*</a>\.', s)
    if m: return s[:m.end()] + " " + t + s[m.end():]
    k = s.rfind("</footer>")
    if k < 0: return None
    before = s[:k].rstrip()
    return before[:-4] + " " + t + s[len(before) - 4:] if before.endswith("</p>") else s[:k] + f'<p class="report">{t}</p>' + s[k:]

done = 0
for i in IDS:
    for p in [f"{i}/index.html", f"{i}/compact.html", f"{i}/support/index.html"] + EXTRA.get(i, []):
        f = OUT / p
        if p in SKIP or not f.exists(): continue
        new = place(f.read_bytes().decode("utf-8"), i, line(i))
        if new is None:
            print(f"::warning::The Coming Next line did not fit in {p}."); continue
        new = new.encode("utf-8"); f.write_bytes(new); done += 1
        sw = OUT / i / "sw.js"   # BilkLore's offline helper keeps a fingerprint of its finished main page
        if p == f"{i}/index.html" and sw.exists():
            mark = "sha256-" + base64.b64encode(hashlib.sha256(new).digest()).decode()
            sw.write_text(re.sub(r"('\./': ')sha256-[^']+", lambda m: m[1] + mark, sw.read_text(encoding="utf-8")), encoding="utf-8")
print("Coming Next line on", done, "pages")
