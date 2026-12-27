"""Tells Bing, Yandex, Naver, Seznam and Yep about new pages through IndexNow (https://www.indexnow.org).
"before" saves the pages that are live now; "after" sends the ones that were added since. The first time, it sends every page.
Only our own public page addresses are sent. A failure here never stops publishing."""
import json, pathlib, re, sys, time, urllib.request

HOST, SAVED = "brunchlore.com", pathlib.Path("/tmp/live-pages.json")
KEY = next(p.stem for p in pathlib.Path(".").glob("*.txt") if re.fullmatch(r"[0-9a-f]{32}", p.stem))
UA = {"User-Agent": "BrunchLore publisher"}


def get(path):
    return urllib.request.urlopen(urllib.request.Request(f"https://{HOST}{path}", headers=UA), timeout=20).read().decode()


pages = lambda xml: re.findall(r"<loc>([^<]+)</loc>", xml)
try:
    if sys.argv[1] == "before":
        try:
            known = get(f"/{KEY}.txt").strip() == KEY
        except Exception:
            known = False
        SAVED.write_text(json.dumps(pages(get("/sitemap.xml")) if known else []))
    elif SAVED.exists():
        new = [u for u in pages(pathlib.Path(".site-out/sitemap.xml").read_text()) if u not in set(json.loads(SAVED.read_text()))]
        if new:
            time.sleep(20)   # let the new files reach every Cloudflare location first
            body = json.dumps({"host": HOST, "key": KEY, "keyLocation": f"https://{HOST}/{KEY}.txt", "urlList": new[:10000]}).encode()
            r = urllib.request.urlopen(urllib.request.Request("https://api.indexnow.org/indexnow", data=body, headers={**UA, "Content-Type": "application/json; charset=utf-8"}), timeout=30)
            print(f"IndexNow answered {r.status} for {len(new)} new pages")
        else:
            print("There are not any new pages to send")
except Exception as err:
    print(f"::warning::search engines were not told: {err!r}")
