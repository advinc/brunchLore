"""Daily check of the links people and app stores rely on: our privacy, support and plan pages, and
every App Store, Chrome Web Store and Stripe link written in this repository.
Prints a report. Ends with 1 only if something is really broken; a site that turns robots away
(403, 429) or is briefly down is listed as "not checked" and doesn't raise an alarm.
Broken store and plan links are written to hosting/broken-links.txt. hosting/prepare.py then points them at
brunchlore.com/fix/ in the published site, until they open again. The site's own source files keep the real links.
Note: Stripe can answer 200 for a payment link that was switched off, so this finds missing links, not paused ones."""
import concurrent.futures, pathlib, re, subprocess, sys, time, urllib.error, urllib.request

HOME = "https://brunchlore.com"
OURS = ["/", "/privacy/", "/terms/", "/support/", "/license/", "/license/sample/", "/plus/", "/plus/design/", "/manage/", "/whats-new/", "/fix/", "/apps/",
        "/feed.json", "/spread.json", "/bleeplore/canva-walkthrough.mp4", "/bleeplore/figma-walkthrough.mp4"]
STORES = re.compile(r"https://(?:apps\.apple\.com|chromewebstore\.google\.com|buy\.stripe\.com|billing\.stripe\.com/p/login|shop\.brunchlore\.com/product)/[\w./%-]*[\w%-]")
# Apps Apple has not released yet: their links answer 404 on purpose. Take an app out of here once it is live.
NOT_OUT = {"https://apps.apple.com/app/id6848423836": "BloomLore"}
UA = {"User-Agent": "Mozilla/5.0 (compatible; BrunchLore link check)"}

files = [f for f in subprocess.check_output(["git", "ls-files"], text=True).split("\n") if f.endswith((".html", ".md", ".js", ".yml"))]
links = {HOME + p for p in OURS}
for f in files:
    links |= set(STORES.findall(pathlib.Path(f).read_text(errors="ignore")))
    if re.fullmatch(r"[^/]+/(privacy|support)/index\.html", f):
        links.add(f"{HOME}/{f[:-10]}")


def check(url):
    gone = 0
    for wait in (15, 15, 0):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
                r.read(1)
                return "ok", url, r.status
        except urllib.error.HTTPError as e:
            why = e.code
            if url in NOT_OUT and e.code == 404:
                return "soon", url, f"{NOT_OUT[url]} is not out yet"
            if e.code in (404, 410):
                gone += 1
                if gone == 2:   # asked twice, 15 seconds apart
                    return "broken", url, why
        except Exception as e:
            why = str(e)[:80]
        time.sleep(wait)
    return ("broken" if url.startswith(HOME) else "unsure"), url, why


with concurrent.futures.ThreadPoolExecutor(6) as pool:
    results = list(pool.map(check, sorted(links)))
for kind, title in (("broken", "Broken"), ("unsure", "Not checked (the site turned the checker away)"), ("soon", "Waiting for Apple")):
    rows = [f"- {u} ({w})" for k, u, w in results if k == kind]
    if rows:
        print(f"**{title}**\n" + "\n".join(rows) + "\n")
# More than 5 at once is more likely a store having a bad day than 5 broken links: only report it.
stores = [u for k, u, _ in results if k == "broken" and not u.startswith(HOME)]
if len(stores) <= 5:
    pathlib.Path("hosting/broken-links.txt").write_text("".join(u + "\n" for u in stores))
print(f"{sum(k == 'ok' for k, _, _ in results)} of {len(results)} links opened.")
sys.exit(any(k == "broken" for k, _, _ in results))
