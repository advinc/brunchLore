"""Backdate cards one per day by card number: the highest number is ANCHOR, #(N-1) the day before, and so on.
Renames _posts files to match. Run from the repo root: python3 _tools/redate.py 2026-12-15"""
import datetime, pathlib, re, sys
anchor = datetime.date.fromisoformat(sys.argv[1])
posts = pathlib.Path("_posts")
items = []
for p in posts.glob("*.md"):
    s = p.read_text(); n = int(re.search(r"^number: (\d+)", s, re.M).group(1)); items.append((n, p, s))
top = max(n for n, _, _ in items)
for n, p, s in items:
    d = anchor - datetime.timedelta(days=top - n)
    s = re.sub(r"^date: \S+", f"date: {d.isoformat()}", s, count=1, flags=re.M)
    slug = re.sub(r"^\d{4}-\d\d-\d\d-", "", p.stem)
    new = posts / f"{d.isoformat()}-{slug}.md"
    p.unlink(); new.write_text(s)
print(f"{len(items)} cards dated {anchor - datetime.timedelta(days=top - min(n for n,_,_ in items))} to {anchor}")
