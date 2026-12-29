"""Builds data/ from tools/questions/*.txt and validates everything.
Run: python3 tools/build.py [path to an unpacked simple-icons package, only to refresh logos]

Line format: level|question PL|correct;wrong;wrong;wrong|note PL|question EN|answers EN or =|note EN
brands.txt:  level|icon|correct|wrong;wrong;wrong|note PL|note EN
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT, LOGOS = ROOT / "tools/questions", ROOT / "data", ROOT / "assets/brands"
CATS = [
    ("history", "Historia", "History"), ("geography", "Geografia", "Geography"),
    ("science", "Nauka", "Science"), ("nature", "Przyroda", "Nature"),
    ("technology", "Technologia", "Technology"), ("sport", "Sport", "Sport"),
    ("film", "Film i seriale", "Film & TV"), ("marvel", "Marvel", "Marvel"),
    ("dc", "DC", "DC"), ("starwars", "Star Wars", "Star Wars"),
    ("brands", "Zgadnij logo", "Guess the logo"), ("music", "Muzyka", "Music"),
    ("literature", "Literatura i sztuka", "Books & art"), ("general", "Wiedza ogólna", "General knowledge"),
]
# These two logos include the brand name, so only the symbol is shown.
CROP = {"adidas": "0 3 24 12", "citroen": "0 1 24 15.3"}
errors = []

def parse(cat):
    items = []
    for n, line in enumerate((SRC / f"{cat}.txt").read_text("utf-8").splitlines(), 1):
        f, where = line.split("|"), f"{cat}:{n}"
        want = 6 if cat == "brands" else 7
        if len(f) != want:
            errors.append(f"{where}: {len(f)} fields, expected {want}"); continue
        if cat == "brands":
            level, icon, good, wrong, npl, nen = f
            answers = [good] + wrong.split(";")
            item = dict(pl=dict(q="Czyje to logo?", answers=answers, explain=npl),
                        en=dict(q="Whose logo is this?", answers=answers, explain=nen),
                        image=f"assets/brands/{icon}.svg")
            if not (LOGOS / f"{icon}.svg").exists(): errors.append(f"{where}: no logo file")
        else:
            level, qpl, apl, npl, qen, aen, nen = f
            item = dict(pl=dict(q=qpl, answers=apl.split(";"), explain=npl),
                        en=dict(q=qen, answers=(apl if aen == "=" else aen).split(";"), explain=nen))
        for lang in ("pl", "en"):
            t = item[lang]
            if len(t["answers"]) != 4 or len({a.strip().lower() for a in t["answers"]}) != 4:
                errors.append(f"{where} {lang}: needs 4 different answers {t['answers']}")
            if not all(x.strip() for x in [t["q"], t["explain"], *t["answers"]]):
                errors.append(f"{where} {lang}: empty text")
        if level not in "123": errors.append(f"{where}: level {level}")
        items.append(dict(id=f"{cat}-{n}", level=int(level), correct=0, **item))
    for lv in (1, 2, 3):
        if sum(i["level"] == lv for i in items) < 10: errors.append(f"{cat}: under 10 questions on level {lv}")
    return items

if len(sys.argv) > 1:
    pkg = Path(sys.argv[1])
    data = json.loads((pkg / "_data/simple-icons.json").read_text("utf-8"))["icons"]
    LOGOS.mkdir(exist_ok=True)
    slug = lambda s: re.sub(r"[^a-z0-9]", "", s.lower().replace("ë", "e").replace(".", "dot"))
    colours = {i.get("slug") or slug(i["title"]): i["hex"] for i in data}
    for line in (SRC / "brands.txt").read_text("utf-8").splitlines():
        icon = line.split("|")[1]
        svg = (pkg / f"icons/{icon}.svg").read_text("utf-8")
        hexa = colours[icon]
        r, g, b = (int(hexa[i:i + 2], 16) for i in (0, 2, 4))
        if .3 * r + .59 * g + .11 * b > 200: hexa = "1B1446"   # too pale on white
        svg = re.sub(r"<title>.*?</title>", "", svg)            # would give the answer away
        if icon in CROP: svg = svg.replace('viewBox="0 0 24 24"', f'viewBox="{CROP[icon]}"')
        (LOGOS / f"{icon}.svg").write_text(svg.replace("<svg ", f'<svg fill="#{hexa}" ', 1), "utf-8")

(OUT / "questions").mkdir(parents=True, exist_ok=True)
seen, total = {}, 0
for cat, *_ in CATS:
    items = parse(cat)
    total += len(items)
    for i in items:
        for lang in ("pl", "en"):
            key = i.get("image") if "image" in i else i[lang]["q"].lower()
            if seen.setdefault((lang, key), i["id"]) != i["id"]: errors.append(f"duplicate: {seen[lang, key]} / {i['id']}")
    (OUT / f"questions/{cat}.json").write_text(json.dumps(items, ensure_ascii=False, separators=(",", ":")), "utf-8")
(OUT / "categories.json").write_text(json.dumps(
    [dict(id=c, name=dict(pl=p, en=e), image=f"{c}.svg") for c, p, e in CATS], ensure_ascii=False, indent=1), "utf-8")
print(f"{total} questions, {len(CATS)} categories, {len(errors)} errors")
print("\n".join(errors))
sys.exit(bool(errors))
