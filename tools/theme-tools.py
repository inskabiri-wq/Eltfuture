"""Apply the Prep AI site theme to the embedded tools in src/embed/.

Run from the repo root:  python3 tools/theme-tools.py
Safe to run again: it replaces the previous theme block (marked <!--prep-theme-->).
The untouched originals are kept in original/embeds/.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EMBED = ROOT / "src" / "embed"
FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap">'

# Shared: fonts, scrollbars, selection, focus – same as the main site
BASE = """
html, body { font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important; -webkit-font-smoothing: antialiased; }
code, pre, kbd, .mono, [class*="mono"] { font-family: 'JetBrains Mono', ui-monospace, monospace !important; }
h1, h2, h3, h4 { font-family: 'Inter', system-ui, sans-serif !important; letter-spacing: -.02em; }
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
[style*="Fraunces"], .serif, [class*="title"], [class*="brand"] { font-family: 'Inter', system-ui, sans-serif !important; }
""",
    "claude-power-vocabulary.html": """
:root {
  --bg:#0D1B2A; --bg2:#111F30; --side:#08121D; --panel:#1B263B; --panel-2:#243450;
  --border:#2E4060; --border-soft:#243450;
  --orange:#00B4D8; --orange-soft:#5EC5E5; --coral:#5EC5E5; --amber:#F2B552; --amber-soft:#F7D08E;
  --cream:#F0F4F8; --muted:#8D9DB4; --dim:#56677F;
}
.logo { color:#5EC5E5 !important; font-family:'Inter', system-ui, sans-serif !important; letter-spacing:-.01em; }
""",
    "mdu.html": """
:root {
  --bg-main:#0D1B2A; --bg-card:#1B263B; --text-primary:#F0F4F8; --text-secondary:#8D9DB4;
  --accent-primary:#00B4D8; --accent-secondary:#5EC5E5; --border-color:#2E4060;
  --button-bg:#00B4D8; --button-text:#0D1B2A;
}
h1 { background-image: linear-gradient(90deg, #F0F4F8, #5EC5E5) !important; }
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
    "vocabulary-bank.html": """
body, .background { background-color:#0D1B2A !important; color:#C3CEDC !important; }
.background span { display:none !important; }
.background { background-image: linear-gradient(rgba(119,141,169,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(119,141,169,.07) 1px, transparent 1px) !important; background-size: 48px 48px !important; }
""",
}

# MDU title gradient → site cyan
MDU_COLOURS = {"#a5c3f7": "#F0F4F8", "#c6a7ff": "#5EC5E5"}

# Tailwind palette of the Vocabulary Bank → site palette
VOCAB_COLOURS = {"#0a192f": "#0D1B2A", "#112240": "#1B263B", "#a8b2d1": "#C3CEDC", "#8892b0": "#8D9DB4", "#ff7a18": "#00B4D8", "#64ffda": "#5EC5E5"}

MARK = re.compile(r"\n?<!--prep-theme-->.*?<!--/prep-theme-->\n?", re.S)

for name, css in THEMES.items():
    path = EMBED / name
    html = MARK.sub("", path.read_text(encoding="utf-8"))
    if name == "mdu.html":
        for old, new in MDU_COLOURS.items():
            html = re.sub(re.escape(old), new, html, flags=re.I)
    if name == "vocabulary-bank.html":
        for old, new in VOCAB_COLOURS.items():
            html = re.sub(re.escape(old), new, html, flags=re.I)
    block = f"\n<!--prep-theme-->\n{FONTS}\n<style id=\"prep-theme\">{BASE}{css}</style>\n<!--/prep-theme-->\n"
    i = html.lower().rfind("</head>")
    if i < 0:
        raise SystemExit(f"no </head> in {name}")
    html = html[:i] + block + html[i:]
    path.write_text(html, encoding="utf-8")
    print("themed", name)
