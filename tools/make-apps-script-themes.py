"""Generate the Prep AI theme blocks for the Google Apps Script apps.

Run from the repo root:  python3 tools/make-apps-script-themes.py
Writes one file per app to apps-script/theme-<app>.html. Each file is a block of
<link>/<style>/<script> that the owner pastes just before </head> in the app's HTML
file inside the Apps Script editor. It only adds styling: delete it to undo.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "apps-script"
OUT.mkdir(exist_ok=True)

HEAD = """<!-- ===== Prep AI site theme · START (paste just before </head>; delete to undo) ===== -->
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter+Tight:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500&display=swap">
"""
TAIL = "<!-- ===== Prep AI site theme · END ===== -->\n"

BASE = """
  html, body { font-family: 'Inter Tight', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important; -webkit-font-smoothing: antialiased; }
  h1, h2, h3, h4 { font-family: 'Instrument Serif', Georgia, serif !important; font-weight: 400 !important; letter-spacing: -.003em; }
  code, pre, kbd { font-family: 'JetBrains Mono', ui-monospace, monospace !important; }
  ::selection { background: #00B4D8; color: #0D1B2A; }
"""

# Site palette as Tailwind scales (navy/steel for slate, brand→cyan for blue/sky/cyan)
TW_SCALES = """{
      slate: { 50:'#F5F7FA',100:'#EBEFF4',200:'#DCE3EC',300:'#C3CFDD',400:'#8D9DB4',500:'#778DA9',600:'#536378',700:'#415A77',800:'#1B263B',900:'#0D1B2A',950:'#08121D' },
      blue:  { 50:'#E3F7FB',100:'#C9F1FA',200:'#9FE3F2',300:'#6FD2EA',400:'#2EC1E0',500:'#00B4D8',600:'#0096B4',700:'#0B5A80',800:'#0A4A69',900:'#083A52',950:'#052535' },
      cyan:  { 50:'#E3F7FB',100:'#C9F1FA',200:'#9FE3F2',300:'#6FD2EA',400:'#2EC1E0',500:'#00B4D8',600:'#0096B4',700:'#0B5A80',800:'#0A4A69',900:'#083A52',950:'#052535' },
      sky:   { 50:'#E3F7FB',100:'#C9F1FA',200:'#9FE3F2',300:'#6FD2EA',400:'#2EC1E0',500:'#00B4D8',600:'#0096B4',700:'#0B5A80',800:'#0A4A69',900:'#083A52',950:'#052535' },
      brand: { 50:'#E3F7FB',100:'#C9F1FA',200:'#9FE3F2',300:'#6FD2EA',400:'#2EC1E0',500:'#00B4D8',600:'#0096B4',700:'#0B5A80',800:'#0A4A69',900:'#083A52',950:'#052535' }
    }"""

TAILWIND_SCRIPT = """<script>
  /* Re-map the app's Tailwind colours to the Prep AI palette (status colours red/amber/green/purple are kept) */
  (function () {
    if (!window.tailwind) return;
    var c = window.tailwind.config = window.tailwind.config || {};
    c.theme = c.theme || {}; c.theme.extend = c.theme.extend || {};
    c.theme.extend.colors = Object.assign({}, c.theme.extend.colors || {}, %s);
    c.theme.extend.fontFamily = Object.assign({}, c.theme.extend.fontFamily || {}, { sans: ['Inter Tight','system-ui','sans-serif'], mono: ['JetBrains Mono','ui-monospace','monospace'] });
  })();
</script>
""" % TW_SCALES

APPS = {
    "ai-roadmap": ("AI Roadmap (AI Teaching Initiatives Roadmap)", "", """
  :root { --ink:#0D1B2A; --slate:#1B263B; --coral:#00B4D8; --bg:#F5F7FA; --card:#FFFFFF; --bdr:#DCE3EC; --sub:#536378; }
  [style*="Playfair"] { font-family: 'Instrument Serif', Georgia, serif !important; font-weight: 400 !important; }
"""),
    "cpd-roadmap": ("CPD Roadmap", TAILWIND_SCRIPT, ""),
    "mdu-roadmap": ("MDU Roadmap", TAILWIND_SCRIPT, ""),
    "testing-roadmap": ("Testing Roadmap", TAILWIND_SCRIPT, ""),
    "result-analysis": ("Result Analysis (Prep Results Analyzer)", TAILWIND_SCRIPT, ""),
    "sasu-roadmap": ("SaSu Roadmap (Project Roadmap)", "", """
  body { background: #F5F7FA !important; color: #13202F; }
  .header, .stat-icon.blue, .roadmap-table thead th { background: linear-gradient(135deg, #0D1B2A 0%, #0B5A80 100%) !important; }
  .bar-fill.color-1, .progress-bar-fill { background: linear-gradient(90deg, #0B5A80 0%, #00B4D8 100%) !important; }
  .year-btn.active { color: #0B5A80 !important; }
  .filter-group select:hover, .filter-group select:focus { border-color: #00B4D8 !important; }
  .filter-group select:focus { box-shadow: 0 0 0 3px rgba(0,180,216,.18) !important; }
"""),
    "feedback-dashboard": ("Feedback Dashboard (Prep Feedback Dashboard)", "", """
  body { background: #0D1B2A !important; color: #E0E1DD !important; }
  .login-card, .stat-card, .chart-card, .feedback-section, .gauge-bg::after { background: #1B263B !important; }
  .satisfaction-hero { background: linear-gradient(135deg, #1B263B 0%, #243450 100%) !important; }
  .login-input, .feedback-item { background: #0D1B2A !important; }
  .login-input, .feedback-item { border-color: #2E4060 !important; }
  .feedback-lang { background: #2E4060 !important; }
  .login-logo { background: linear-gradient(135deg, #0B5A80 0%, #00B4D8 100%) !important; }
  .login-input:focus { border-color: #00B4D8 !important; }
  .login-btn { background: linear-gradient(135deg, #00B4D8 0%, #5EC5E5 100%) !important; color: #0D1B2A !important; }
  .btn-export, .stat-card.total::before { background: #00B4D8 !important; color: #0D1B2A !important; }
  .stat-card.recommendations::before { background: #5EC5E5 !important; }
  .feedback-field.recommendations { border-left-color: #5EC5E5 !important; }
  .loader { border-color: #2E4060 !important; border-top-color: #00B4D8 !important; }
  ::-webkit-scrollbar-track { background: #1B263B !important; }
  ::-webkit-scrollbar-thumb { background: #415A77 !important; }
"""),
    "lab-appointment-system": ("Lab Appointment System (university Lab Booking)", "", """
  :root { --primary:#0B5A80; --primary-dark:#0D1B2A; --primary-light:#E3F7FB;
          --gray-50:#F5F7FA; --gray-100:#EBEFF4; --gray-200:#DCE3EC; --gray-300:#C3CFDD; --gray-400:#8D9DB4; --gray-500:#778DA9; --gray-600:#536378; }
  body { background: linear-gradient(135deg, #0D1B2A 0%, #0B5A80 100%) !important; }
  .logo-icon, .week-nav { background: linear-gradient(135deg, #0D1B2A 0%, #0B5A80 60%, #00B4D8 140%) !important; }
"""),
}

for key, (title, script, css) in APPS.items():
    block = HEAD + script + "<style id=\"prep-theme\">" + BASE + css + "</style>\n" + TAIL
    (OUT / f"theme-{key}.html").write_text(block, encoding="utf-8")
    print("wrote apps-script/theme-%s.html" % key)
