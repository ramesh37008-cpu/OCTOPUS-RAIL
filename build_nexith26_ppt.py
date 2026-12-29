"""
OCTOPUS RAIL — Team ETERNALS · NEXITH '26 (Kuppam Engineering College Autonomous)
Final 12-Slide Classic Executive Pitch Deck (Soft, Smooth, Age 30-40 Judge Aesthetic)
- Real Team ETERNALS details, honest ~40% pre-hackathon progress, 60% built in 24 hrs
- Target Users: Central Government — Ministry of Railways / Indian Railways
- Sharp native prototype previews (zero blurry monitor photos, zero cropped edges)
"""
import os
from PIL import Image
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

OUT_DIR = r"C:\Users\Ramesh.k\.gemini\antigravity\scratch\rail-save-ai"
OUT_PPTX = os.path.join(OUT_DIR, "OCTOPUS_RAIL_NEXITH26_ETERNALS.pptx")

ART_DIR = r"C:\Users\Ramesh.k\.gemini\antigravity\brain\c8b6a1c2-e495-4857-9fd2-db2597ce3b85"
IMG_3D  = os.path.join(ART_DIR, r"browser_evidence\e95fb4d3-2ca2-44bb-9cf0-8a3a7c7bbfe1\final_step_234.png")
IMG_BL  = os.path.join(ART_DIR, "octopus_blender_preview.png")

# Soft, calm institutional palette (zero neon / zero Gen-Z clutter)
BG         = RGBColor(0xF7, 0xF9, 0xFC)
WHITE      = RGBColor(0xFF, 0xFF, 0xFF)
NAVY       = RGBColor(0x10, 0x2A, 0x43)
BLUE       = RGBColor(0x2C, 0x5E, 0x8A)
BLUE_SOFT  = RGBColor(0xED, 0xF3, 0xF9)
BLUE_LINE  = RGBColor(0xD0, 0xDB, 0xE7)
SLATE      = RGBColor(0x33, 0x4E, 0x68)
MUTED      = RGBColor(0x62, 0x7D, 0x98)
EMERALD    = RGBColor(0x1F, 0x7A, 0x5C)
EMERALD_BG = RGBColor(0xEB, 0xF5, 0xF0)
AMBER      = RGBColor(0xA6, 0x6E, 0x1A)
AMBER_BG   = RGBColor(0xFC, 0xF5, 0xE8)
BURGUNDY   = RGBColor(0x8B, 0x2C, 0x2C)

FONT = "Segoe UI"
prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]

# ---------------------------------------------------------------------------
# Helpers (flat crisp shapes — shadow disabled cleanly!)
# ---------------------------------------------------------------------------
def set_bg(slide, color=BG):
    f = slide.background.fill
    f.solid()
    f.fore_color.rgb = color

def box(slide, x, y, w, h, fill=WHITE, line=BLUE_LINE, line_pt=0.75, rounded=True, radius=0.04):
    kind = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    s = slide.shapes.add_shape(kind, Inches(x), Inches(y), Inches(w), Inches(h))
    if rounded:
        try:
            s.adjustments[0] = radius
        except Exception:
            pass
    if fill is None:
        s.fill.background()
    else:
        s.fill.solid()
        s.fill.fore_color.rgb = fill
    if line is None:
        s.line.fill.background()
    else:
        s.line.color.rgb = line
        s.line.width = Pt(line_pt)
    s.shadow.inherit = False
    return s

def txt(slide, x, y, w, h, text, size=12, color=SLATE, bold=False, italic=False,
        align=PP_ALIGN.LEFT, valign=MSO_ANCHOR.TOP, line_spacing=1.22):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = valign
    tf.margin_left = Inches(0.02)
    tf.margin_right = Inches(0.02)
    tf.margin_top = Inches(0.01)
    tf.margin_bottom = Inches(0.01)
    p = tf.paragraphs[0]
    p.alignment = align
    p.line_spacing = line_spacing
    r = p.add_run()
    r.text = text
    r.font.name = FONT
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.italic = italic
    r.font.color.rgb = color
    return tb

def bullets(slide, x, y, w, h, items, size=11, color=SLATE, space_after=9, mark="•  "):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.02)
    tf.margin_right = Inches(0.02)
    tf.margin_top = Inches(0.01)
    tf.margin_bottom = Inches(0.01)
    for i, item in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(space_after)
        p.line_spacing = 1.24
        if isinstance(item, tuple):
            rb = p.add_run()
            rb.text = mark + item[0] + " "
            rb.font.name = FONT; rb.font.size = Pt(size); rb.font.bold = True; rb.font.color.rgb = NAVY
            rt = p.add_run()
            rt.text = item[1]
            rt.font.name = FONT; rt.font.size = Pt(size); rt.font.color.rgb = color
        else:
            rt = p.add_run()
            rt.text = mark + item
            rt.font.name = FONT; rt.font.size = Pt(size); rt.font.color.rgb = color
    return tb

def badge(slide, x, y, w, h, label, color, bg=WHITE):
    box(slide, x, y, w, h, fill=bg, line=color, line_pt=1.0, radius=0.22)
    txt(slide, x, y, w, h, label, size=8.0, color=color, bold=True,
        align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

def fit_image(slide, img_path, x, y, bw, bh, frame=True):
    with Image.open(img_path) as im:
        iw, ih = im.size
    ratio = iw / ih
    br = bw / bh
    if ratio > br:
        w, h = bw, bw / ratio
    else:
        h, w = bh, bh * ratio
    px, py = x + (bw - w) / 2, y + (bh - h) / 2
    if frame:
        box(slide, px - 0.04, py - 0.04, w + 0.08, h + 0.08, fill=WHITE, line=BLUE_LINE, line_pt=0.9, rounded=False)
    slide.shapes.add_picture(img_path, Inches(px), Inches(py), Inches(w), Inches(h))

def arrow_r(slide, x, y, w=0.16, h=0.20, color=BLUE):
    s = slide.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(x), Inches(y), Inches(w), Inches(h))
    s.fill.solid(); s.fill.fore_color.rgb = color
    s.line.fill.background(); s.shadow.inherit = False
    return s

def chrome(slide, title, no, kicker):
    set_bg(slide, BG)
    box(slide, 0, 0, 13.333, 0.11, fill=NAVY, line=None, rounded=False)
    box(slide, 0.65, 0.44, 0.075, 0.50, fill=BLUE, line=None, rounded=False)
    txt(slide, 0.87, 0.36, 9.5, 0.24, kicker.upper(), size=8.5, color=BLUE, bold=True)
    txt(slide, 0.87, 0.56, 9.5, 0.48, title, size=26, color=NAVY, bold=True)
    box(slide, 10.65, 0.46, 2.03, 0.38, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.35)
    txt(slide, 10.65, 0.46, 2.03, 0.38, "NEXITH '26  ·  ETERNALS", size=8.6, color=NAVY, bold=True,
        align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
    box(slide, 0.65, 6.96, 12.03, 0.014, fill=BLUE_LINE, line=None, rounded=False)
    txt(slide, 0.65, 7.04, 10.2, 0.28,
        "NEXITH '26  ·  24-Hour Hackathon  ·  Department of CSE, Kuppam Engineering College (Autonomous)  ·  OCTOPUS RAIL",
        size=8.2, color=MUTED)
    txt(slide, 11.4, 7.04, 1.28, 0.28, f"{no} / 12", size=8.5, color=NAVY, bold=True, align=PP_ALIGN.RIGHT)

# ---------------------------------------------------------------------------
# SLIDE 1 — Cover
# ---------------------------------------------------------------------------
s1 = prs.slides.add_slide(BLANK)
set_bg(s1, BG)
box(s1, 0, 0, 13.333, 0.13, fill=NAVY, line=None, rounded=False)
box(s1, 0, 0.13, 13.333, 0.04, fill=BLUE, line=None, rounded=False)

txt(s1, 0.72, 0.52, 8.8, 0.28, "KUPPAM ENGINEERING COLLEGE (AUTONOMOUS)", size=12, color=NAVY, bold=True)
txt(s1, 0.72, 0.80, 8.8, 0.25, "Department of Computer Science and Engineering", size=10.5, color=SLATE)
txt(s1, 0.72, 1.07, 8.8, 0.25, "NEXITH '26  ·  24-Hour Hackathon  ·  29–30 December 2026", size=10, color=BLUE, bold=True)
box(s1, 10.90, 0.56, 1.72, 0.64, fill=WHITE, line=BLUE_LINE, radius=0.14)
txt(s1, 10.90, 0.56, 1.72, 0.64, "NAAC 'A'\nCGPA 3.22", size=9.2, color=EMERALD, bold=True,
    align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

txt(s1, 0.72, 1.98, 10.5, 0.86, "OCTOPUS RAIL", size=48, color=NAVY, bold=True)
txt(s1, 0.72, 2.92, 9.2, 0.76,
    "AI-Assisted Railway Traction Power Monitoring & Safety-Interlocked Energy Management",
    size=17.5, color=BLUE, line_spacing=1.24)
txt(s1, 0.72, 3.74, 8.8, 0.34, "Smarter Power.  Safer Railways.  Measured Energy Discipline.",
    size=12, color=NAVY, bold=True)

# Main Team Card
box(s1, 0.72, 4.38, 7.85, 1.72, fill=WHITE, line=BLUE_LINE, radius=0.05)
box(s1, 0.72, 4.38, 0.085, 1.72, fill=BLUE, line=None, rounded=False)
txt(s1, 1.02, 4.56, 7.3, 0.34, "Team:  ETERNALS", size=15.5, color=NAVY, bold=True)
bullets(s1, 1.02, 4.96, 7.3, 1.02, [
    ("Domain:", "Sustainability"),
    ("Team Lead:", "K. Ramesh  (CSE, AI & ML, 2nd Year)"),
    ("Team Members:", "B. Keerthan  ·  V. Pruthvi Narayana  ·  J. Greeshma")
], size=11.0, space_after=5, mark="")

# Right 24-Hour Build Targets
box(s1, 8.92, 4.38, 3.70, 1.72, fill=WHITE, line=BLUE_LINE, radius=0.05)
box(s1, 8.92, 4.38, 3.70, 0.055, fill=EMERALD, line=None, rounded=False)
txt(s1, 9.16, 4.54, 3.22, 0.24, "24-HOUR BUILD TARGETS", size=8.6, color=BLUE, bold=True)
targs = [("16", "Zones (target)"), ("4", "Trains (target)"), ("9", "Tests (target)"), ("7", "Workflow stages")]
for i, (val, lbl) in enumerate(targs):
    ry = 4.86 + i * 0.29
    txt(s1, 9.16, ry, 0.58, 0.26, val, size=13, color=NAVY, bold=True)
    txt(s1, 9.80, ry, 2.60, 0.26, lbl, size=10.2, color=SLATE, valign=MSO_ANCHOR.MIDDLE)

txt(s1, 0.72, 6.46, 11.9, 0.24,
    "In association with IEEE  ·  IEEE Computer Society Hyderabad Section Chapter  ·  Institution's Innovation Council",
    size=8.6, color=MUTED)
txt(s1, 0.72, 6.76, 11.9, 0.26,
    "Progress: about 40% complete before the hackathon.  Electrical values are SIMULATED (P = V × I × PF / 1000, E = P × t).",
    size=9.2, color=AMBER, bold=True)

# ---------------------------------------------------------------------------
# SLIDE 2 — Our team
# ---------------------------------------------------------------------------
s2 = prs.slides.add_slide(BLANK)
chrome(s2, "Our team", 2, "Team Skill Balance")

team = [
    ("01 · TEAM LEAD", "K. Ramesh", "Software & Frontend", BLUE,
     "CSE (AI & ML), 2nd Year", "Leads the team; builds the 3D twin and the web UI."),
    ("02 · BACKEND", "B. Keerthan", "Backend & Testing", NAVY,
     "CSE (AI & ML), 2nd Year", "Python API, SQLite storage, and automated tests."),
    ("03 · BACKEND", "V. Pruthvi Narayana", "Backend & Automation", EMERALD,
     "CSE (AI & ML), 2nd Year", "Data endpoints, test scripts, and CSV / JSON export."),
    ("04 · DEMO", "J. Greeshma", "Communication & Pitch", AMBER,
     "CSE (AI & ML), 2nd Year", "Runs the live demo and presents the pitch deck.")
]
for i, (tag, name, role, col, yr, desc) in enumerate(team):
    cx = 0.65 + i * 3.07
    box(s2, cx, 1.56, 2.82, 3.84, fill=WHITE, line=BLUE_LINE, radius=0.05)
    box(s2, cx, 1.56, 2.82, 0.06, fill=col, line=None, rounded=False)
    txt(s2, cx + 0.22, 1.84, 2.38, 0.24, tag, size=8.4, color=col, bold=True)
    txt(s2, cx + 0.22, 2.22, 2.38, 0.40, name, size=15.5, color=NAVY, bold=True)
    txt(s2, cx + 0.22, 2.68, 2.38, 0.28, role, size=10.8, color=BLUE, bold=True)
    box(s2, cx + 0.22, 3.12, 2.38, 0.015, fill=BLUE_LINE, line=None, rounded=False)
    txt(s2, cx + 0.22, 3.34, 2.38, 0.30, yr, size=10.2, color=MUTED, bold=True)
    txt(s2, cx + 0.22, 3.74, 2.38, 1.25, desc, size=10.8, color=SLATE, line_spacing=1.32)

box(s2, 0.65, 5.76, 12.03, 0.86, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.05)
txt(s2, 0.94, 5.76, 11.45, 0.86,
    "Frontend, backend, testing, and communication run in parallel and connect through one documented API — so no member waits on another during the 24-hour sprint.",
    size=11.0, color=NAVY, bold=True, valign=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------------------
# SLIDE 3 — The problem
# ---------------------------------------------------------------------------
s3 = prs.slides.add_slide(BLANK)
chrome(s3, "The problem", 3, "Problem Clarity & Impact")

probs = [
    ("01 · FIXED SECTIONS", "Energized even when empty", BLUE,
     "Traction sections stay energized for readiness, even during long gaps with no train inside."),
    ("02 · LIMITED VISIBILITY", "Totals, not sections", AMBER,
     "Operators often see substation totals, not live per-zone voltage, current, power factor, and kW."),
    ("03 · UNSAFE SWITCHING", "Blind switching is risky", BURGUNDY,
     "Turning power off with timers or manual switching can conflict with signalling, approaching trains, or fault protection.")
]
for i, (tag, head, col, body) in enumerate(probs):
    cx = 0.65 + i * 4.10
    box(s3, cx, 1.62, 3.83, 3.38, fill=WHITE, line=BLUE_LINE, radius=0.05)
    box(s3, cx, 1.62, 3.83, 0.06, fill=col, line=None, rounded=False)
    txt(s3, cx + 0.26, 1.92, 3.31, 0.24, tag, size=8.4, color=col, bold=True)
    txt(s3, cx + 0.26, 2.26, 3.31, 0.44, head, size=16, color=NAVY, bold=True)
    txt(s3, cx + 0.26, 2.86, 3.31, 1.66, body, size=12, color=SLATE, line_spacing=1.36)

box(s3, 0.65, 5.38, 12.03, 1.20, fill=WHITE, line=BLUE_LINE, radius=0.05)
box(s3, 0.65, 5.38, 0.09, 1.20, fill=AMBER, line=None, rounded=False)
txt(s3, 0.96, 5.56, 11.4, 0.24, "ENGINEERING HONESTY NOTE", size=9.0, color=AMBER, bold=True)
txt(s3, 0.96, 5.84, 11.4, 0.60,
    "Energy savings should only be recommended after occupancy and interlocking checks.\nOCTOPUS RAIL is a monitoring and decision-support layer. It does not replace certified railway protection or signalling.",
    size=11.0, color=NAVY, line_spacing=1.32)

# ---------------------------------------------------------------------------
# SLIDE 4 — Abstract
# ---------------------------------------------------------------------------
s4 = prs.slides.add_slide(BLANK)
chrome(s4, "Abstract", 4, "Executive Summary")

box(s4, 0.65, 1.56, 12.03, 1.80, fill=WHITE, line=BLUE_LINE, radius=0.05)
box(s4, 0.65, 1.56, 0.09, 1.80, fill=NAVY, line=None, rounded=False)
txt(s4, 1.00, 1.86, 11.3, 1.26,
    "OCTOPUS RAIL is a software platform that monitors traction power per zone, tracks trains on a double-line network, and recommends energize or standby actions for each zone. Every recommendation passes safety interlock checks first. A browser-based 3D digital twin shows the state of the network in real time, and a Python and SQLite backend stores and exports the data.",
    size=13.5, color=NAVY, line_spacing=1.36)

stats4 = [
    ("16", "ZONES", "Independent electrical blocks (target)", BLUE),
    ("4", "TRAINS", "Obey block signals & junction locks (target)", NAVY),
    ("7", "STAGES", "Data input to feedback loop (target)", EMERALD),
    ("9", "TESTS", "Automated scenarios to pass (target)", AMBER)
]
for i, (num, lbl, desc, col) in enumerate(stats4):
    cx = 0.65 + i * 3.07
    box(s4, cx, 3.74, 2.82, 1.72, fill=WHITE, line=BLUE_LINE, radius=0.05)
    box(s4, cx, 3.74, 2.82, 0.055, fill=col, line=None, rounded=False)
    txt(s4, cx + 0.24, 3.96, 2.34, 0.54, num, size=28, color=col, bold=True)
    txt(s4, cx + 0.24, 4.54, 2.34, 0.24, lbl, size=9.2, color=NAVY, bold=True)
    txt(s4, cx + 0.24, 4.82, 2.34, 0.52, desc, size=9.6, color=SLATE, line_spacing=1.22)

box(s4, 0.65, 5.80, 12.03, 0.80, fill=AMBER_BG, line=AMBER, line_pt=0.75, radius=0.05)
txt(s4, 0.94, 5.80, 11.45, 0.80,
    "Progress: About 40% is done before the hackathon. Remaining work is built in the 24-hour sprint. No real railway data is used; electrical values are simulated with P = V × I × PF / 1000 and E = P × t.",
    size=10.6, color=NAVY, valign=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------------------
# SLIDE 5 — Target users & impact (Central Govt. / Indian Railways)
# ---------------------------------------------------------------------------
s5 = prs.slides.add_slide(BLANK)
chrome(s5, "Who uses it, and what changes", 5, "Target Users & Impact  ·  Central Government Railways")

users = [
    ("Traction Electrical Engineers", "Traction divisions of Indian Railways", "Per-zone load and anomaly alerts.", BLUE),
    ("Control & SCADA Operators", "Section control and dispatch teams", "Clear ON / STANDBY recommendations with interlock status.", NAVY),
    ("Energy Audit & Sustainability", "Ministry of Railways energy & audit cells", "Baseline vs. dynamic kWh with CSV / JSON reports.", EMERALD),
    ("Training & Research Institutes", "Railway training centres & universities", "Safe 3D demonstration of interlocking logic.", AMBER)
]
for i, (t, who, what, col) in enumerate(users):
    cx = 0.65 + i * 3.07
    box(s5, cx, 1.54, 2.82, 2.48, fill=WHITE, line=BLUE_LINE, radius=0.05)
    box(s5, cx, 1.54, 2.82, 0.06, fill=col, line=None, rounded=False)
    txt(s5, cx + 0.22, 1.80, 2.38, 0.56, t, size=13, color=NAVY, bold=True, line_spacing=1.18)
    txt(s5, cx + 0.22, 2.48, 2.38, 0.50, who, size=9.8, color=BLUE, bold=True, line_spacing=1.22)
    txt(s5, cx + 0.22, 3.08, 2.38, 0.74, what, size=10.2, color=SLATE, line_spacing=1.26)

txt(s5, 0.65, 4.38, 12.0, 0.24, "BEFORE  vs.  WITH OCTOPUS RAIL", size=9.0, color=BLUE, bold=True)
txt(s5, 3.15, 4.66, 3.8, 0.22, "BEFORE", size=8.4, color=MUTED, bold=True)
txt(s5, 7.25, 4.66, 4.8, 0.22, "WITH OCTOPUS RAIL", size=8.4, color=EMERALD, bold=True)

shifts = [
    ("Visibility", "Substation-level totals", "→   Per-zone V, I, PF and kW"),
    ("Switching", "Manual or timer-based decisions", "→   Interlock-checked recommendations"),
    ("Reporting", "Manual logs", "→   Exportable CSV / JSON energy log")
]
for i, (k, b, a) in enumerate(shifts):
    ry = 4.94 + i * 0.58
    box(s5, 0.65, ry, 12.03, 0.48, fill=WHITE, line=BLUE_LINE, radius=0.06)
    txt(s5, 0.90, ry, 2.1, 0.48, k, size=11.0, color=NAVY, bold=True, valign=MSO_ANCHOR.MIDDLE)
    txt(s5, 3.15, ry, 3.8, 0.48, b, size=10.6, color=SLATE, valign=MSO_ANCHOR.MIDDLE)
    txt(s5, 7.25, ry, 5.1, 0.48, a, size=10.6, color=EMERALD, bold=True, valign=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------------------
# SLIDE 6 — Solution (sharp uncropped reference screenshot!)
# ---------------------------------------------------------------------------
s6 = prs.slides.add_slide(BLANK)
chrome(s6, "What we will build", 6, "Solution")

sol = [
    ("1 · Detect trains", "Track train position and occupancy for every block.", BLUE),
    ("2 · Measure zone load", "Compute P = V × I × PF / 1000 and E = P × t per zone.", NAVY),
    ("3 · Interlock first", "Occupied or approaching zones stay ON. Faults default to safe ON.", EMERALD),
    ("4 · Visualize", "Interactive 3D twin with 3-aspect signals and one-click fault tests.", AMBER)
]
for i, (h, d, col) in enumerate(sol):
    cx = 0.65 + (i % 2) * 3.04
    cy = 1.54 + (i // 2) * 2.02
    box(s6, cx, cy, 2.82, 1.80, fill=WHITE, line=BLUE_LINE, radius=0.05)
    box(s6, cx, cy, 2.82, 0.06, fill=col, line=None, rounded=False)
    txt(s6, cx + 0.22, cy + 0.24, 2.38, 0.34, h, size=13.2, color=NAVY, bold=True)
    txt(s6, cx + 0.22, cy + 0.72, 2.38, 0.86, d, size=10.4, color=SLATE, line_spacing=1.28)

box(s6, 0.65, 5.76, 5.86, 0.82, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.05)
txt(s6, 0.90, 5.76, 5.36, 0.82, "Zone power is formula-based, not random numbers.",
    size=10.8, color=NAVY, bold=True, valign=MSO_ANCHOR.MIDDLE)

# Right: crisp uncropped native screenshot (clearly labeled Reference Only!)
box(s6, 6.76, 1.54, 5.92, 4.02, fill=WHITE, line=BLUE_LINE, radius=0.04)
fit_image(s6, IMG_3D, 6.90, 1.68, 5.64, 3.74, frame=False)

box(s6, 6.76, 5.76, 5.92, 0.82, fill=WHITE, line=AMBER, line_pt=0.8, radius=0.05)
txt(s6, 7.00, 5.76, 5.44, 0.82,
    "Reference preview only: not claimed as built during the hackathon. About 40% of the work is prepared beforehand.",
    size=9.8, color=SLATE, valign=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------------------
# SLIDE 7 — 7-stage closed-loop workflow
# ---------------------------------------------------------------------------
s7 = prs.slides.add_slide(BLANK)
chrome(s7, "7-stage closed-loop workflow", 7, "How It Works")

stages = [
    ("STAGE 1", "Train detection", "Block occupancy from train positions.", BLUE),
    ("STAGE 2", "Power metering", "V, I, PF per zone;\nP = V×I×PF/1000.", BLUE),
    ("STAGE 3", "Backend API", "Python REST receives zone readings.", NAVY),
    ("STAGE 4", "Analytics", "Explainable rules for demand & idle load.", NAVY),
    ("STAGE 5", "Safety gate", "Occupancy & approach interlock check.", BURGUNDY),
    ("STAGE 6", "ON / OFF decision", "Zone set to ON, STANDBY, or HELD.", EMERALD),
    ("STAGE 7", "Feedback log", "Result saved & exported as CSV / JSON.", EMERALD)
]
bw, gap = 1.51, 0.24
for i, (st, h, d, col) in enumerate(stages):
    bx = 0.65 + i * (bw + gap)
    box(s7, bx, 1.68, bw, 2.86, fill=WHITE, line=BLUE_LINE, radius=0.05)
    box(s7, bx, 1.68, bw, 0.06, fill=col, line=None, rounded=False)
    txt(s7, bx + 0.14, 1.90, bw - 0.28, 0.24, st, size=8.0, color=col, bold=True)
    txt(s7, bx + 0.14, 2.24, bw - 0.28, 0.56, h, size=11.4, color=NAVY, bold=True, line_spacing=1.18)
    txt(s7, bx + 0.14, 3.04, bw - 0.28, 1.18, d, size=9.4, color=SLATE, line_spacing=1.3)
    if i < 6:
        arrow_r(s7, bx + bw + 0.04, 3.00, w=0.16, h=0.20, color=BLUE)

box(s7, 0.65, 4.92, 12.03, 1.64, fill=WHITE, line=BURGUNDY, line_pt=0.9, radius=0.05)
box(s7, 0.65, 4.92, 0.09, 1.64, fill=BURGUNDY, line=None, rounded=False)
txt(s7, 0.96, 5.12, 11.4, 0.26, "UNCONDITIONAL SAFETY RULES  (THE ANALYTICS LAYER NEVER OVERRIDES INTERLOCKING)",
    size=9.2, color=BURGUNDY, bold=True)
srules = [
    ("Occupied zone?", "OFF is blocked. Zone stays ON."),
    ("Train approaching?", "Zone is energized ahead of the train."),
    ("Data feed lost?", "Fail-safe: active zones default to ON."),
    ("Fault or E-Stop?", "Immediate move to the safe state.")
]
for i, (q, a) in enumerate(srules):
    rx = 0.96 + i * 2.90
    txt(s7, rx, 5.56, 2.70, 0.28, q, size=11.2, color=NAVY, bold=True)
    txt(s7, rx, 5.88, 2.70, 0.44, a, size=9.8, color=SLATE)

# ---------------------------------------------------------------------------
# SLIDE 8 — Architecture and differentiators (consistent amber 24 HRS badges + non-breaking 10 m)
# ---------------------------------------------------------------------------
s8 = prs.slides.add_slide(BLANK)
chrome(s8, "Architecture and differentiators", 8, "Technical Architecture & Innovation")

layers = [
    ("24 HRS", "3D Digital Twin (Browser)", "Three.js, 11-view dashboard, 16 zones, 3-aspect signals, 7-stage view.", EMERALD),
    ("24 HRS", "Rules Engine & Backend", "Block signalling, junction locks, Python ThreadingHTTPServer, SQLite log.", BLUE),
    ("24 HRS", "Live Data Link & Energy Report", "Backend data feeds the twin. Per-zone kWh and CSV / JSON export.", AMBER)
]
for i, (bd, h, d, col) in enumerate(layers):
    ly = 1.60 + i * 1.48
    box(s8, 0.65, ly, 6.85, 1.24, fill=WHITE, line=BLUE_LINE, radius=0.05)
    box(s8, 0.65, ly, 0.085, 1.24, fill=col, line=None, rounded=False)
    badge(s8, 0.94, ly + 0.22, 1.24, 0.32, bd, AMBER, AMBER_BG)
    txt(s8, 2.38, ly + 0.20, 4.90, 0.36, h, size=13.5, color=NAVY, bold=True)
    txt(s8, 0.94, ly + 0.68, 6.32, 0.40, d, size=10.4, color=SLATE)

box(s8, 7.82, 1.60, 4.86, 4.20, fill=WHITE, line=BLUE_LINE, radius=0.05)
box(s8, 7.82, 1.60, 4.86, 0.06, fill=NAVY, line=None, rounded=False)
txt(s8, 8.10, 1.88, 4.30, 0.26, "KEY DIFFERENTIATORS", size=9.2, color=BLUE, bold=True)
bullets(s8, 8.10, 2.32, 4.30, 3.10, [
    "Safety first: analytics recommends, interlocking decides.",
    "Transparent: every value shows its formula and a SIMULATED label.",
    "Designed to run offline in a browser — no internet needed for the demo.",
    "Four trains follow separation rules. Target minimum gap: 10\u00A0m."
], size=11.0, space_after=16, mark="✓  ")

box(s8, 0.65, 6.04, 12.03, 0.56, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.06)
txt(s8, 0.92, 6.04, 11.49, 0.56,
    "Pure Software Scope:  No 25 kV hardware or hobby relays are proposed for field switching. Real deployment strictly requires approved railway SCADA & protection.",
    size=10.0, color=NAVY, bold=True, valign=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)

# ---------------------------------------------------------------------------
# SLIDE 9 — Remaining 60% in 24 hours
# ---------------------------------------------------------------------------
s9 = prs.slides.add_slide(BLANK)
chrome(s9, "Remaining 60% in 24 hours", 9, "24-Hour Plan  ·  29–30 December 2026")

sprints = [
    ("HR 00–04", "Lock scope & API", "Freeze the JSON data format. Set up repo and test suite.", BLUE),
    ("HR 04–08", "Backend telemetry", "Add REST endpoints for zone readings and events in SQLite.", NAVY),
    ("HR 08–12", "Energy calculations", "Per-zone P and E. Baseline vs. dynamic kWh comparison.", BLUE),
    ("HR 12–16", "Interlock & anomaly rules", "Add idle-load flag. Test occupancy veto and fault fail-safe.", EMERALD),
    ("HR 16–20", "Connect twin to data", "Feed backend data into the 3D twin. Export CSV / JSON report.", AMBER),
    ("HR 20–24", "Freeze & rehearse", "Run 9/9 test suite. Prepare offline backup and 3-minute demo.", EMERALD)
]
for i, (hr, h, d, col) in enumerate(sprints):
    cx = 0.65 + (i % 3) * 4.10
    cy = 1.56 + (i // 3) * 2.12
    box(s9, cx, cy, 3.83, 1.88, fill=WHITE, line=BLUE_LINE, radius=0.05)
    box(s9, cx, cy, 3.83, 0.055, fill=col, line=None, rounded=False)
    txt(s9, cx + 0.24, cy + 0.24, 3.35, 0.24, hr, size=8.8, color=col, bold=True)
    txt(s9, cx + 0.24, cy + 0.56, 3.35, 0.36, h, size=14, color=NAVY, bold=True)
    txt(s9, cx + 0.24, cy + 1.02, 3.35, 0.66, d, size=10.6, color=SLATE, line_spacing=1.28)

box(s9, 0.65, 5.92, 12.03, 0.66, fill=WHITE, line=BLUE_LINE, radius=0.06)
txt(s9, 0.90, 5.92, 11.53, 0.66,
    "Milestones:    Hr 08 Backend live    ·    Hr 16 Twin linked to data    ·    Hr 20 Code frozen    ·    Hr 22 Demo rehearsed",
    size=10.6, color=NAVY, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------------------
# SLIDE 10 — Demo plan (razor-sharp native screenshots replacing blurry camera photo!)
# ---------------------------------------------------------------------------
s10 = prs.slides.add_slide(BLANK)
chrome(s10, "Demo plan", 10, "Reference Preview & 3-Minute Live Judge Demo")

box(s10, 0.65, 1.48, 6.22, 3.52, fill=WHITE, line=BLUE_LINE, radius=0.04)
fit_image(s10, IMG_3D, 0.79, 1.62, 5.94, 3.24, frame=False)

box(s10, 7.10, 1.48, 5.58, 3.52, fill=WHITE, line=BLUE_LINE, radius=0.04)
fit_image(s10, IMG_BL, 7.24, 1.62, 5.30, 3.24, frame=False)

txt(s10, 0.65, 5.14, 12.03, 0.24,
    "REFERENCE ONLY: early prototype preview, not claimed as built during the hackathon  ·  3-MINUTE LIVE JUDGE DEMO AT HOUR 24",
    size=8.6, color=BLUE, bold=True)

demos = [
    ("0:00 – 0:45", "Show live 3D zones", "Run 4 trains on the 16-zone network. Show signals.", BLUE),
    ("0:45 – 1:30", "Walk the workflow", "Open the 7-stage view. Show data flow and safety gate.", NAVY),
    ("1:30 – 2:15", "Trigger a safety test", "Try to switch off an occupied zone. Confirm it is blocked.", BURGUNDY),
    ("2:15 – 3:00", "Verify & export", "Run the 9-test lab and show results. Export CSV / JSON.", EMERALD)
]
for i, (tm, h, d, col) in enumerate(demos):
    cx = 0.65 + i * 3.07
    box(s10, cx, 5.46, 2.82, 1.24, fill=WHITE, line=BLUE_LINE, radius=0.05)
    box(s10, cx, 5.46, 2.82, 0.05, fill=col, line=None, rounded=False)
    txt(s10, cx + 0.18, 5.60, 2.46, 0.20, tm, size=8.2, color=col, bold=True)
    txt(s10, cx + 0.18, 5.83, 2.46, 0.28, h, size=11.0, color=NAVY, bold=True)
    txt(s10, cx + 0.18, 6.13, 2.46, 0.48, d, size=9.2, color=SLATE, line_spacing=1.2)

# ---------------------------------------------------------------------------
# SLIDE 11 — Status, links and past experience (100% real Team ETERNALS info!)
# ---------------------------------------------------------------------------
s11 = prs.slides.add_slide(BLANK)
chrome(s11, "Status, links and past experience", 11, "Team Experience & Links")

txt(s11, 0.65, 1.38, 6.8, 0.24, "PROGRESS  ·  ABOUT 40% DONE BEFORE THE HACKATHON", size=8.6, color=BLUE, bold=True)
items = [
    ("Concept, problem & system design", "DONE", EMERALD, EMERALD_BG),
    ("Reference prototype (preview only)", "REFERENCE", BLUE, BLUE_SOFT),
    ("3D web app (11 views, 16 zones)", "24 HRS", AMBER, AMBER_BG),
    ("Railway rules & collision checks", "24 HRS", AMBER, AMBER_BG),
    ("Python backend + SQLite storage", "24 HRS", AMBER, AMBER_BG),
    ("7-stage workflow view", "24 HRS", AMBER, AMBER_BG),
    ("Test suite (9 tests) & CSV / JSON report", "24 HRS", AMBER, AMBER_BG)
]
for i, (label, st, col, sbg) in enumerate(items):
    ry = 1.72 + i * 0.70
    box(s11, 0.65, ry, 6.65, 0.58, fill=WHITE, line=BLUE_LINE, radius=0.06)
    txt(s11, 0.88, ry, 4.55, 0.58, label, size=10.8, color=NAVY, valign=MSO_ANCHOR.MIDDLE)
    badge(s11, 5.56, ry + 0.13, 1.54, 0.32, st, col, sbg)

txt(s11, 7.62, 1.38, 5.06, 0.24, "LINKS", size=8.6, color=BLUE, bold=True)
box(s11, 7.62, 1.72, 5.06, 2.02, fill=WHITE, line=BLUE_LINE, radius=0.05)
txt(s11, 7.88, 1.92, 4.54, 0.24, "GitHub", size=10.2, color=NAVY, bold=True)
txt(s11, 7.88, 2.16, 4.54, 0.28, "github.com/ramesh37008-cpu/ramesh37008-cpu.github.io", size=9.6, color=BLUE)
txt(s11, 7.88, 2.54, 4.54, 0.24, "Demo video", size=10.2, color=NAVY, bold=True)
txt(s11, 7.88, 2.78, 4.54, 0.26, "To be added before submission", size=9.6, color=AMBER, italic=True)
txt(s11, 7.88, 3.20, 4.54, 0.26, "Team lead:  K. Ramesh", size=10.4, color=NAVY, bold=True)

txt(s11, 7.62, 3.98, 5.06, 0.24, "PAST EXPERIENCE", size=8.6, color=BLUE, bold=True)
box(s11, 7.62, 4.30, 5.06, 2.30, fill=WHITE, line=BLUE_LINE, radius=0.05)
bullets(s11, 7.88, 4.56, 4.54, 1.88, [
    "Chittoor Apollo University hackathon: selected in the Top 30 (K. Ramesh's earlier project).",
    "Top 15 selected to pitch earlier prototype.",
    "Smart India Hackathon: applied through college and selected for the college-level round."
], size=10.2, space_after=11, mark="•  ")

# ---------------------------------------------------------------------------
# SLIDE 12 — Thank you (sleek full-width navy band matching uploaded design!)
# ---------------------------------------------------------------------------
s12 = prs.slides.add_slide(BLANK)
set_bg(s12, WHITE)
box(s12, 0, 0, 13.333, 2.68, fill=NAVY, line=None, rounded=False)
box(s12, 0, 2.68, 13.333, 0.06, fill=BLUE, line=None, rounded=False)

txt(s12, 0.80, 0.80, 11.7, 0.90, "Thank you", size=46, color=WHITE, bold=True)
txt(s12, 0.80, 1.76, 11.7, 0.42, "Team ETERNALS   ·   OCTOPUS RAIL", size=17, color=RGBColor(0xD8, 0xE5, 0xF2))

txt(s12, 0.80, 3.26, 11.7, 0.40, "Smarter Power.  Safer Railways.  Measured Energy Discipline.",
    size=15.5, color=BLUE, bold=True)
txt(s12, 0.80, 4.08, 11.7, 0.36,
    "Team lead:  K. Ramesh   ·   +91 63049 21308   ·   ramesh37008@gmail.com",
    size=12.5, color=NAVY)
txt(s12, 0.80, 4.68, 11.7, 0.32, "Ready for questions.  Live software demo available.",
    size=11.0, color=MUTED)

box(s12, 0.65, 6.96, 12.03, 0.014, fill=BLUE_LINE, line=None, rounded=False)
txt(s12, 0.65, 7.04, 10.2, 0.28,
    "NEXITH '26  ·  Department of Computer Science and Engineering, Kuppam Engineering College (Autonomous)",
    size=8.4, color=MUTED)
txt(s12, 11.4, 7.04, 1.28, 0.28, "12 / 12", size=8.5, color=NAVY, bold=True, align=PP_ALIGN.RIGHT)

prs.save(OUT_PPTX)
print("SAVED:", OUT_PPTX, "SLIDES:", len(prs.slides), "BYTES:", os.path.getsize(OUT_PPTX))
