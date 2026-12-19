"""Backdate cards one per day by card number: the highest number is ANCHOR, the next lower card the day before, and so on.
Cards with fixed_date: true in front matter (like the Christmas Countdown) keep their own date and are skipped; the rest stay one per day with no gap.
Renames _posts files to match. Run from the repo root: python3 _tools/redate.py 2026-12-15"""
import datetime, pathlib, re, sys
anchor = datetime.date.fromisoformat(sys.argv[1])
posts = pathlib.Path("_posts")
items = []
for p in posts.glob("*.md"):
    s = p.read_text()
    if re.search(r"^fixed_date: true", s, re.M): continue
    n = int(re.search(r"^number: (\d+)", s, re.M).group(1)); items.append((n, p, s))
items.sort(key=lambda t: t[0])
for i, (n, p, s) in enumerate(items):
    d = anchor - datetime.timedelta(days=len(items) - 1 - i)
    s = re.sub(r"^date: \S+", f"date: {d.isoformat()}", s, count=1, flags=re.M)
    slug = re.sub(r"^\d{4}-\d\d-\d\d-", "", p.stem)
    new = posts / f"{d.isoformat()}-{slug}.md"
    p.unlink(); new.write_text(s)
print(f"{len(items)} cards dated {anchor - datetime.timedelta(days=len(items) - 1)} to {anchor} (fixed-date cards left alone)")
