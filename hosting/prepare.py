"""Cloudflare refuses files over 25 MiB and doesn't answer "send me bytes X to Y" by itself.
Media over 1 MiB is also stored in 1 MiB pieces, so hosting/worker.js can answer those requests."""
import json, pathlib, re, sys

out = pathlib.Path(sys.argv[1])
PIECE, LIMIT = 1024 * 1024, 25 * 1024 * 1024
KINDS = {".mp3", ".mp4", ".m4a", ".wav", ".pack"}
sizes = {}
for f in sorted(p for p in out.rglob("*") if p.is_file() and p.suffix in KINDS):
    size = f.stat().st_size
    if size <= PIECE:
        continue
    name = f.relative_to(out).as_posix()
    data = f.read_bytes()
    for n in range(0, size, PIECE):
        piece = out / "_pieces" / name / str(n // PIECE)
        piece.parent.mkdir(parents=True, exist_ok=True)
        piece.write_bytes(data[n:n + PIECE])
    sizes["/" + name] = size
    if size > LIMIT:
        f.unlink()   # served from its pieces only
# Store and plan links that hosting/check-links.py found broken lead to our "help us fix it" page until they work again.
# paused-links.txt is kept by hand, for plans switched off in Stripe; the daily check never touches it.
here = pathlib.Path(__file__).parent
for link in ((here / "broken-links.txt").read_text() + (here / "paused-links.txt").read_text()).split():
    exact = re.compile(re.escape(link) + r"(?![\w/%.-]*[\w/%-])")
    for f in [p for p in out.rglob("*") if p.is_file() and p.suffix in {".html", ".js", ".json"}]:
        text = f.read_bytes().decode("utf-8", "ignore") if link.encode() in f.read_bytes() else ""
        if exact.search(text):
            f.write_text(exact.sub("https://brunchlore.com/fix/", text), encoding="utf-8")
(out / "_pieces").mkdir(exist_ok=True)
(out / "_pieces" / "sizes.json").write_text(json.dumps(sizes))
(out / "CNAME").unlink(missing_ok=True)
(out / "_headers").write_text("""/*
  Access-Control-Allow-Origin: *
  Cache-Control: max-age=600
/.well-known/apple-app-site-association
  Content-Type: application/json
https://:worker.:account.workers.dev/*
  X-Robots-Tag: noindex
""")
files = [p for p in out.rglob("*") if p.is_file()]
big = [p for p in files if p.stat().st_size > LIMIT]
if big or len(files) > 20000:
    sys.exit(f"Cloudflare would refuse this: {len(files)} files, too big: {big}")
print(f"{len(files)} files ready, {len(sizes)} media files also in pieces")
