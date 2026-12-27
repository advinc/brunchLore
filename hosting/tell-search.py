"""Tells Bing, Yandex, Naver, Seznam and Yep about new pages through IndexNow (https://www.indexnow.org).
"before" saves the pages that are live now; "after" sends the ones that were added since.
"all" sends every page (used when someone starts the workflow by hand, for example after a failed send).
Only our own public page addresses are sent. A failure here never stops publishing."""
import json, pathlib, re, sys, time, urllib.error, urllib.request

HOST, SAVED = "brunchlore.com", pathlib.Path("/tmp/live-pages.json")
KEY = next(p.stem for p in pathlib.Path(".").glob("*.txt") if re.fullmatch(r"[0-9a-f]{32}", p.stem))
UA = {"User-Agent": "BrunchLore publisher"}


def get(path):
    return urllib.request.urlopen(urllib.request.Request(f"https://{HOST}{path}", headers=UA), timeout=20).read().decode()


pages = lambda xml: re.findall(r"<loc>([^<]+)</loc>", xml)
try:
    if sys.argv[1] == "before":
        SAVED.write_text(json.dumps(pages(get("/sitemap.xml"))))
    elif sys.argv[1] == "all" or SAVED.exists():
        if sys.argv[1] == "all":
            SAVED.write_text("[]")
        new = [u for u in pages(pathlib.Path(".site-out/sitemap.xml").read_text()) if u not in set(json.loads(SAVED.read_text()))]
        if new:
            body = json.dumps({"host": HOST, "key": KEY, "keyLocation": f"https://{HOST}/{KEY}.txt", "urlList": new[:10000]}).encode()
            for wait in (30, 60, 120, 0):   # new files take a little while to reach every Cloudflare location
                time.sleep(wait and 30)
                try:
                    r = urllib.request.urlopen(urllib.request.Request("https://api.indexnow.org/indexnow", data=body, headers={**UA, "Content-Type": "application/json; charset=utf-8"}), timeout=30)
                    break
                except urllib.error.HTTPError as err:
                    print(f"IndexNow answered {err.code}: {err.read()[:300]!r}")
                    if not wait:
                        raise
                    time.sleep(wait)
            print(f"IndexNow answered {r.status} for {len(new)} new pages")
        else:
            print("There are not any new pages to send")
except Exception as err:
    print(f"::warning::search engines were not told: {err!r}")
