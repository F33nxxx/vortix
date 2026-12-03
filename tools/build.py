"""Build the static vor7ix.org pages from site-src/.

Each file in site-src/ is one page's main content. Its first line is a JSON header:
    {"out": "gungnir/index.html", "title": "...", "description": "...", "nav": "gungnir", "scripts": "..."}
The layout (nav, footer, fonts) is below. Two markers can be used inside page content:
    {{runes:SOME WORDS}}   that text drawn in Elder Futhark runes (SVG strokes, no runic font needed)
    {{emblem}}             the Gungnir spear between the ravens Hugin and Munin
    {{include:FILE}}       the contents of site-src/FILE (e.g. the animated Odin intro, _odin-intro.html)

    python3 tools/build.py      # writes the .html files at the repo root, ready to deploy as-is
"""
import hashlib
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "site-src")
SITE = "https://vor7ix.org"
CSS_VER = hashlib.sha256(open(os.path.join(ROOT, "assets", "site.css"), "rb").read()).hexdigest()[:8]

# Elder Futhark as strokes in a 10 x 16 box (same table as the Gungnir Trade app).
FUTHARK = {
    "F": [[0, 0, 0, 16], [0, 6, 8, 1], [0, 11, 8, 6]], "U": [[0, 16, 0, 0, 8, 5, 8, 16]], "TH": [[0, 0, 0, 16], [0, 4, 6, 8, 0, 12]],
    "A": [[0, 0, 0, 16], [0, 0, 7, 4], [0, 5, 7, 9]], "R": [[0, 16, 0, 0, 7, 4, 0, 8, 7, 16]], "K": [[7, 3, 0, 8, 7, 13]],
    "G": [[0, 0, 10, 16], [10, 0, 0, 16]], "W": [[0, 16, 0, 0, 7, 4, 0, 8]], "H": [[0, 0, 0, 16], [8, 0, 8, 16], [0, 5, 8, 11]],
    "N": [[4, 0, 4, 16], [1, 5, 7, 10]], "I": [[0, 0, 0, 16]], "J": [[4, 2, 0, 6, 4, 10], [6, 6, 10, 10, 6, 14]],
    "P": [[0, 0, 0, 16], [0, 0, 6, 5, 9, 2], [0, 16, 6, 11, 9, 14]], "Z": [[5, 0, 5, 16], [0, 0, 5, 6, 10, 0]],
    "S": [[8, 0, 2, 6, 8, 10, 2, 16]], "T": [[5, 0, 5, 16], [0, 5, 5, 0, 10, 5]], "B": [[0, 0, 0, 16, 7, 12, 0, 8, 7, 4, 0, 0]],
    "E": [[0, 16, 0, 0, 4, 6, 8, 0, 8, 16]], "M": [[0, 0, 0, 16], [8, 0, 8, 16], [0, 0, 8, 8], [8, 0, 0, 8]],
    "L": [[0, 16, 0, 0, 7, 5]], "NG": [[5, 0, 10, 5, 5, 10, 0, 5, 5, 0]], "O": [[5, 0, 10, 5, 0, 16], [5, 0, 0, 5, 10, 16]],
    "D": [[0, 0, 0, 16], [10, 0, 10, 16], [0, 0, 10, 16], [10, 0, 0, 16]],
}


def runes(text: str) -> str:
    up = re.sub(r"CK|C|Q", "K", text.upper()).replace("X", "KS").replace("V", "W").replace("Y", "I")
    paths, x, i = [], 1, 0
    while i < len(up):
        key = up[i]
        if up[i:i + 2] in ("TH", "NG"):
            key = up[i:i + 2]
            i += 1
        i += 1
        if key == " ":
            paths.append(f"M{x + 2} 8h0")
            x += 6
            continue
        glyph = FUTHARK.get(key)
        if not glyph:
            continue
        w = 0
        for line in glyph:
            paths.append("".join(("L" if j else "M") + f"{x + line[j]} {line[j + 1] + 1}" for j in range(0, len(line), 2)))
            w = max(w, *line[0::2])
        x += w + 5
    return (f'<svg class="runes" viewBox="0 0 {x} 18" aria-hidden="true" focusable="false">'
            f'<path d="{" ".join(paths)}"/></svg>')


EMBLEM = ('<span class="emblem-big" aria-hidden="true"><img class="raven" src="/assets/hugin.png" alt="">'
          '<img class="spear" src="/assets/gungnir.svg" alt=""><img class="raven" src="/assets/munin.png" alt=""></span>')

NAV = [("home", "/", "Home"), ("gungnir", "/gungnir/", "Gungnir Trade"), ("pricing", "/gungnir/#pricing", "Pricing"),
       ("faq", "/gungnir/#faq", "FAQ"), ("demo", "/demo.html", "Free 30day Demo"), ("contact", "/contact.html", "Contact"), ("login", "/app/login.html", "Member login")]

LAYOUT = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{description}">
{keywords}<meta name="theme-color" content="#0b0d10">
<link rel="canonical" href="{canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="VOR7IX">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{site}/assets/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&amp;family=Inter:wght@400;600;700;800&amp;family=Space+Mono&amp;display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v={css_ver}">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<nav class="nav" id="nav" aria-label="Main"><div class="in">
<a class="logo" href="/" aria-label="VOR7IX home"><span class="emblem" aria-hidden="true"><img class="raven" src="/assets/hugin.png" alt=""><img class="spear" src="/assets/gungnir.svg" alt=""><img class="raven" src="/assets/munin.png" alt=""></span><span class="word"><b class="gold-text">VOR7IX</b><small>Gungnir Trade</small></span></a>
<button class="tog" id="tog" type="button" aria-expanded="false" aria-controls="navlist">Menu</button>
<ul id="navlist">{nav}<li><a class="cta-link" href="/waitlist.html"{wl_current}>Join the waitlist</a></li></ul>
</div></nav>
<div class="knot" aria-hidden="true"></div>
{body}
<footer class="site"><div class="in">
<p><strong>Risk disclosure.</strong> Gungnir Trade is software, not a money printer. It has no proven edge, and trading crypto, stocks, event contracts, or prediction markets can lose money, including all the money in your account. Nothing on this site is financial, investment, legal, or tax advice, and we make no profit promises. Paper (simulated) results and any past results do not predict future results, and we do not publish backtest or paper P&amp;L figures. You keep custody of your own funds and API keys. Check that each venue is legal and available where you live.</p>
<div class="links"><a href="/">Home</a><a href="/gungnir/">Gungnir Trade</a><a href="/gungnir/#pricing">Pricing</a><a href="/demo.html">Free 30day Demo</a><a href="/waitlist.html">Waitlist</a><a href="/contact.html">Contact</a><a href="/app/login.html">Member login</a><a href="/terms.html">Terms (draft)</a><a href="/privacy.html">Privacy (draft)</a></div>
<div class="links"><span>Telegram:</span><a href="https://t.me/+bNcKc5QYFd40Mjdh" target="_blank" rel="noopener noreferrer">Gungnir Trade room</a><a href="https://t.me/Joatsupport" target="_blank" rel="noopener noreferrer">Customer support</a><span>&middot;</span><a href="mailto:jackdonovan@vor7ix.org">Business: jackdonovan@vor7ix.org</a></div>
<p class="copy">&copy; 2026 VOR7IX &middot; Gungnir Trade &middot; vor7ix.org</p>
</div></footer>
<script>(function(){{var n=document.getElementById('nav'),t=document.getElementById('tog');t.onclick=function(){{var o=n.classList.toggle('open');t.setAttribute('aria-expanded',o)}};n.querySelectorAll('ul a').forEach(function(a){{a.addEventListener('click',function(){{n.classList.remove('open');t.setAttribute('aria-expanded','false')}})}})}})();</script>
{scripts}</body>
</html>
"""


def build_page(path: str) -> str:
    with open(path, encoding="utf-8") as f:
        head, body = f.read().split("\n", 1)
    meta = json.loads(head)
    body = re.sub(r"\{\{include:([^}]*)\}\}", lambda m: open(os.path.join(SRC, m.group(1)), encoding="utf-8").read(), body)
    body = re.sub(r"\{\{runes:([^}]*)\}\}", lambda m: runes(m.group(1)), body).replace("{{emblem}}", EMBLEM)
    nav = "".join(f'<li><a href="{href}"{" aria-current=\"page\"" if key == meta.get("nav") else ""}>{label}</a></li>'
                  for key, href, label in NAV)
    out = meta["out"]
    canonical = SITE + "/" + (out[:-len("index.html")] if out.endswith("index.html") else out)
    canonical = meta.get("canonical", canonical)
    keywords = f'<meta name="keywords" content="{meta["keywords"]}">\n' if meta.get("keywords") else ""
    html = LAYOUT.format(title=meta["title"], description=meta["description"], canonical=canonical, keywords=keywords, site=SITE, nav=nav, css_ver=CSS_VER,
                         wl_current=' aria-current="page"' if meta.get("nav") == "waitlist" else "",
                         body=body.strip(), scripts=meta.get("scripts", ""))
    dest = os.path.join(ROOT, out)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, "w", encoding="utf-8") as f:
        f.write(html)
    return out


def main() -> None:
    for name in sorted(os.listdir(SRC)):
        if name.endswith(".html") and not name.startswith("_"):  # _name.html files are pieces for {{include:}}
            print("wrote", build_page(os.path.join(SRC, name)))


if __name__ == "__main__":
    main()
