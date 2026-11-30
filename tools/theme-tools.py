"""Apply the Prep AI site theme to the embedded tools in src/embed/.

Run from the repo root:  python3 tools/theme-tools.py
Safe to run again: it replaces the previous theme block (marked <!--prep-theme-->).
The untouched originals are kept in original/embeds/.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EMBED = ROOT / "src" / "embed"
FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap">'

# Shared: fonts, scrollbars, selection, focus – same as the main site
BASE = """
html, body { font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important; -webkit-font-smoothing: antialiased; }
code, pre, kbd, .mono, [class*="mono"] { font-family: 'JetBrains Mono', ui-monospace, monospace !important; }
h1, h2, h3, h4 { font-family: 'Instrument Serif', Georgia, serif !important; font-weight: 400 !important; letter-spacing: -.003em !important; }
::selection { background: #00B4D8; color: #0D1B2A; }
:focus-visible { outline: 3px solid #00B4D8 !important; outline-offset: 2px; }
* { scrollbar-color: #415A77 transparent; }
"""

THEMES = {
    "ai-language-hub.html": """
:root {
  --bg:#0D1B2A; --bg-2:#111F30; --surface:#1B263B; --surface-2:#243450; --surface-3:#2C3D5C;
  --border:rgba(119,141,169,.14); --border-2:rgba(119,141,169,.26); --border-hot:rgba(0,180,216,.5);
  --orange:#00B4D8; --orange-2:#5EC5E5; --orange-soft:#CFF3FB;
  --red:#0B5A80; --red-2:#084563; --rust:#0B5A80;
  --khaki:#778DA9; --khaki-2:#8FA3BC; --khaki-soft:#C9D4E2; --khaki-deep:#415A77;
  --text:#F0F4F8; --text-2:#C3CEDC; --text-3:#8D9DB4; --text-4:#56677F;
  --glow-orange:0 0 0 1px rgba(0,180,216,.4),0 8px 28px rgba(0,180,216,.18);
  --glow-red:0 0 0 1px rgba(11,90,128,.4),0 8px 28px rgba(11,90,128,.2);
}
[style*="Fraunces"], .serif, [class*="title"], [class*="brand"], .ov-card b { font-family: 'Instrument Serif', Georgia, serif !important; font-weight: 400 !important; letter-spacing: 0 !important; }
[style*="Fraunces"], .tool-title, .ov-card b { font-size: 1.22rem !important; line-height: 1.2; }
.ov-head h2, .ct-hdr h2 { font-size: clamp(2rem, 1.5rem + 2vw, 2.8rem) !important; color: #fff; }
.stat-num, .hero-title { font-family: 'Instrument Serif', Georgia, serif !important; font-weight: 400 !important; }
""",
    "online-report-calculator.html": """
:root {
  --bg:#F5F7FA; --surface:#FFFFFF; --sunken:#EBEFF4; --line:#DCE3EC; --line-strong:#C3CFDD;
  --ink:#13202F; --ink-2:#36475C; --ink-3:#536378; --accent:#0B5A80; --accent-soft:#E3F7FB;
  --font-display:'Inter', system-ui, sans-serif; --font-body:'Inter', system-ui, sans-serif; --font-mono:'JetBrains Mono', ui-monospace, monospace;
  --shadow:0 1px 2px rgba(13,27,42,.06), 0 10px 30px -12px rgba(13,27,42,.25);
}
[data-theme="dark"] {
  --bg:#0D1B2A; --surface:#1B263B; --sunken:#111F30; --line:#2E4060; --line-strong:#415A77;
  --ink:#F0F4F8; --ink-2:#C3CEDC; --ink-3:#8D9DB4; --accent:#00B4D8; --accent-soft:#0B3A52;
}
.toggle input:checked + .track { background: var(--accent) !important; }
""",
}


MARK = re.compile(r"\n?<!--prep-theme-->.*?<!--/prep-theme-->\n?", re.S)

for name, css in THEMES.items():
    path = EMBED / name
    html = MARK.sub("", path.read_text(encoding="utf-8"))
    block = f"\n<!--prep-theme-->\n{FONTS}\n<style id=\"prep-theme\">{BASE}{css}</style>\n<!--/prep-theme-->\n"
    i = html.lower().rfind("</head>")
    if i < 0:
        raise SystemExit(f"no </head> in {name}")
    html = html[:i] + block + html[i:]
    path.write_text(html, encoding="utf-8")
    print("themed", name)
