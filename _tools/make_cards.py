"""Make a 1200x630 social card (PNG) for every post in _posts/.

Run from the repo root:  python3 _tools/make_cards.py
Needs: pip install pillow fonttools brotli pyyaml
Cards land in assets/cards/<post-file-name>.png and are used for link previews.
"""
import io, pathlib, sys, textwrap
import yaml
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "cards"
NAVY, YOLK, WHITE, MUTED = "#14213D", "#FFC300", "#FFFFFF", "#C9D3E6"

def font(name, size, weight=None):
    tt = TTFont(ROOT / "assets" / "fonts" / name)
    tt.flavor = None
    buf = io.BytesIO(); tt.save(buf); buf.seek(0)
    f = ImageFont.truetype(buf, size)
    if weight:
        try: f.set_variation_by_axes([weight])
        except Exception: pass
    return f

def wrap(draw, text, f, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=f) <= width: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def card(meta, dest):
    img = Image.new("RGB", (1200, 630), NAVY)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((80, 40, 1150, 560), 36, fill="#5A5230")
    d.rounded_rectangle((60, 60, 1130, 580), 36, fill=YOLK)
    head = font("space-grotesk-700-latin.woff2", 60)
    body = font("inter-latin.woff2", 34, 600)
    small = font("inter-latin.woff2", 24, 700)
    d.text((110, 100), meta.get("lane", "Daily Inquiry").upper(), font=small, fill=NAVY)
    y = 145
    for line in wrap(d, meta["title"], head, 960)[:3]:
        d.text((110, y), line, font=head, fill=NAVY); y += 70
    y += 20
    d.line((110, y, 1080, y), fill=NAVY, width=3); y += 22
    d.text((110, y), "CONVERSATION STARTER", font=small, fill=NAVY); y += 40
    for line in wrap(d, meta.get("starter", ""), body, 960)[:4]:
        d.text((110, y), line, font=body, fill=NAVY); y += 46
    d.text((110, 592), "Brunchlore", font=font("space-grotesk-700-latin.woff2", 30), fill=WHITE)
    d.text((300, 598), "one small, curious question a day", font=font("inter-latin.woff2", 22, 400), fill=MUTED)
    img.save(dest)

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for p in sorted((ROOT / "_posts").glob("*.md")):
        meta = yaml.safe_load(p.read_text(encoding="utf-8").split("---")[1])
        card(meta, OUT / (p.stem + ".png"))
        print("made", p.stem)

if __name__ == "__main__":
    sys.exit(main())
