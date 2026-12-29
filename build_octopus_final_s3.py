"""
OCTOPUS — Team ETERNALS · NEXITH '26 (Kuppam Engineering College Autonomous)
FINAL 12-Slide Presentation — Style 3: Royal Blue & Amber Gold (Canva Executive Pitch)
- Project renamed: OCTOPUS RAIL -> OCTOPUS
- Natural, clear, humanized student-engineering copy (zero stiff buzzwords)
- Honest ~40% pre-hackathon progress / 60% built during the 24 hours
- Target users: Indian Railways / Ministry of Railways (Central Government)
"""
import os, math, subprocess
from PIL import Image, ImageDraw
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

OUT_DIR  = r"C:\Users\Ramesh.k\.gemini\antigravity\scratch\rail-save-ai"
OUT_PPTX = os.path.join(OUT_DIR, "OCTOPUS_NEXITH26_ETERNALS.pptx")

ART_DIR  = r"C:\Users\Ramesh.k\.gemini\antigravity\brain\c8b6a1c2-e495-4857-9fd2-db2597ce3b85"
BG_DIR   = os.path.join(ART_DIR, r"scratch\s3_final_bgs")
IMG_3D   = os.path.join(ART_DIR, r"browser_evidence\e95fb4d3-2ca2-44bb-9cf0-8a3a7c7bbfe1\final_step_234.png")
IMG_BL   = os.path.join(ART_DIR, "octopus_blender_preview.png")
os.makedirs(BG_DIR, exist_ok=True)

# ---------------------------------------------------------------------------
# Style 3 Palette — Royal Blue & Amber Gold
# ---------------------------------------------------------------------------
ROYAL      = RGBColor(0x17, 0x2C, 0x78)
COBALT     = RGBColor(0x27, 0x4C, 0x9C)
AMBER      = RGBColor(0xE6, 0x9F, 0x2C)
AMBER_DARK = RGBColor(0xB8, 0x75, 0x10)
AMBER_SOFT = RGBColor(0xFD, 0xF3, 0xDF)
BLUE_SOFT  = RGBColor(0xEA, 0xF0, 0xFA)
LINE       = RGBColor(0xD5, 0xDF, 0xEE)
WHITE      = RGBColor(0xFF, 0xFF, 0xFF)
BODY       = RGBColor(0x2B, 0x36, 0x52)
MUTED      = RGBColor(0x5E, 0x6B, 0x85)
EMERALD    = RGBColor(0x1D, 0x7A, 0x59)
EMERALD_BG = RGBColor(0xE9, 0xF5, 0xF0)
BURGUNDY   = RGBColor(0x9A, 0x2C, 0x2C)
BURG_BG    = RGBColor(0xFA, 0xEE, 0xEE)
FONT       = "Segoe UI"

# ---------------------------------------------------------------------------
# Generate Crisp Full-HD Backgrounds (Fixed multi-layer alpha compositing!)
# ---------------------------------------------------------------------------
W, H = 1920, 1080

def lerp_c(c1, c2, t):
    t = max(0.0, min(1.0, t))
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))

def diag_grad(c1, c2, c3=None, angle=0.45):
    sw, sh = 480, 270
    im = Image.new("RGB", (sw, sh))
    px = im.load()
    ca, sa = math.cos(angle), math.sin(angle)
    for y in range(sh):
        ny = y / sh
        for x in range(sw):
            nx = x / sw
            t = max(0.0, min(1.0, nx * ca + ny * sa))
            px[x, y] = lerp_c(c1, c2, t) if c3 is None else (lerp_c(c1, c2, t * 2) if t < 0.5 else lerp_c(c2, c3, (t - 0.5) * 2))
    return im.resize((W, H), Image.Resampling.BICUBIC)

def make_cover_bg():
    im = diag_grad((20, 40, 112), (39, 76, 156), (24, 52, 126), angle=0.42).convert("RGBA")
    ov1 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d1 = ImageDraw.Draw(ov1)
    d1.polygon([(1180, 0), (W, 0), (W, H), (960, H)], fill=(230, 159, 44, 255))
    d1.polygon([(1236, 0), (W, 0), (W, H), (1026, H)], fill=(255, 255, 255, 255))
    im = Image.alpha_composite(im, ov1)

    ov2 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d2 = ImageDraw.Draw(ov2)
    d2.ellipse([1320, 80, 1840, 600], fill=(39, 76, 156, 20))
    d2.ellipse([1460, 620, 2020, 1180], fill=(230, 159, 44, 34))
    d2.ellipse([-180, -140, 420, 460], fill=(255, 255, 255, 20))
    d2.ellipse([160, 740, 760, 1340], fill=(96, 165, 250, 28))
    return Image.alpha_composite(im, ov2).convert("RGB")

def make_content_bg():
    im = Image.new("RGB", (W, H), (246, 248, 253)).convert("RGBA")
    band = diag_grad((21, 42, 116), (45, 86, 168), angle=0.10).convert("RGBA")
    im.paste(band.crop((0, 0, W, 152)), (0, 0))
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    d.rectangle([0, 148, W, 158], fill=(230, 159, 44, 255))
    d.rectangle([0, 0, 38, 148], fill=(230, 159, 44, 255))
    d.rectangle([0, 158, 22, H], fill=(23, 44, 120, 255))
    d.ellipse([1590, 760, 2120, 1290], fill=(39, 76, 156, 16))
    d.ellipse([-120, 840, 260, 1220], fill=(230, 159, 44, 20))
    return Image.alpha_composite(im, ov).convert("RGB")

def make_closing_bg():
    im = diag_grad((20, 40, 112), (39, 76, 156), (26, 56, 130), angle=0.5).convert("RGBA")
    ov1 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d1 = ImageDraw.Draw(ov1)
    d1.polygon([(0, 620), (W, 500), (W, H), (0, H)], fill=(230, 159, 44, 255))
    d1.polygon([(0, 650), (W, 530), (W, H), (0, H)], fill=(255, 255, 255, 255))
    im = Image.alpha_composite(im, ov1)
    ov2 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d2 = ImageDraw.Draw(ov2)
    d2.ellipse([1360, -140, 2020, 520], fill=(255, 255, 255, 24))
    d2.ellipse([-140, -120, 420, 440], fill=(96, 165, 250, 28))
    d2.ellipse([1520, 740, 2040, 1260], fill=(39, 76, 156, 16))
    return Image.alpha_composite(im, ov2).convert("RGB")

COVER_BG   = os.path.join(BG_DIR, "cover.png")
CONTENT_BG = os.path.join(BG_DIR, "content.png")
CLOSING_BG = os.path.join(BG_DIR, "closing.png")
make_cover_bg().save(COVER_BG)
make_content_bg().save(CONTENT_BG)
make_closing_bg().save(CLOSING_BG)

# ---------------------------------------------------------------------------
# Presentation Setup & Helpers
# ---------------------------------------------------------------------------
prs = Presentation()
prs.slide_width  = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]

def rect(sl, x, y, w, h, fill=WHITE, line=None, lpt=0.8, rounded=True, r=0.06):
    s = sl.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE,
                            Inches(x), Inches(y), Inches(w), Inches(h))
    if rounded:
        try: s.adjustments[0] = r
        except Exception: pass
    if fill is None: s.fill.background()
    else: s.fill.solid(); s.fill.fore_color.rgb = fill
    if line is None: s.line.fill.background()
    else: s.line.color.rgb = line; s.line.width = Pt(lpt)
    s.shadow.inherit = False
    return s

def txt(sl, x, y, w, h, t, sz=12, col=BODY, bold=False, italic=False,
        align=PP_ALIGN.LEFT, valign=MSO_ANCHOR.TOP, ls=1.24):
    tb = sl.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = valign
    tf.margin_left = tf.margin_right = Inches(0.02)
    tf.margin_top = tf.margin_bottom = Inches(0.01)
    p = tf.paragraphs[0]; p.alignment = align; p.line_spacing = ls
    rn = p.add_run(); rn.text = t; rn.font.name = FONT; rn.font.size = Pt(sz)
    rn.font.bold = bold; rn.font.italic = italic; rn.font.color.rgb = col
    return tb

def bullets(sl, x, y, w, h, items, sz=11, col=BODY, gap=10, mark="•  "):
    tb = sl.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame; tf.word_wrap = True
    tf.margin_left = tf.margin_right = Inches(0.02)
    tf.margin_top = tf.margin_bottom = Inches(0.01)
    for i, item in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(gap); p.line_spacing = 1.26
        if isinstance(item, tuple):
            r1 = p.add_run(); r1.text = mark + item[0] + " "
            r1.font.name = FONT; r1.font.size = Pt(sz); r1.font.bold = True; r1.font.color.rgb = ROYAL
            r2 = p.add_run(); r2.text = item[1]
            r2.font.name = FONT; r2.font.size = Pt(sz); r2.font.color.rgb = col
        else:
            r2 = p.add_run(); r2.text = mark + item
            r2.font.name = FONT; r2.font.size = Pt(sz); r2.font.color.rgb = col

def pill(sl, x, y, w, h, label, bg=AMBER, col=WHITE, sz=8.5, line=None):
    rect(sl, x, y, w, h, fill=bg, line=line, lpt=0.9, rounded=True, r=0.45)
    txt(sl, x, y, w, h, label, sz=sz, col=col, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

def fit_img(sl, path, x, y, bw, bh):
    with Image.open(path) as im:
        iw, ih = im.size
    ratio, br = iw / ih, bw / bh
    w, h = (bw, bw / ratio) if ratio > br else (bh * ratio, bh)
    sl.shapes.add_picture(path, Inches(x + (bw - w) / 2), Inches(y + (bh - h) / 2), Inches(w), Inches(h))

def arrow_r(sl, x, y, w=0.16, h=0.20, col=AMBER):
    s = sl.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(x), Inches(y), Inches(w), Inches(h))
    s.fill.solid(); s.fill.fore_color.rgb = col
    s.line.fill.background(); s.shadow.inherit = False

def chrome(sl, title, no, kicker):
    sl.shapes.add_picture(CONTENT_BG, 0, 0, Inches(13.333), Inches(7.5))
    txt(sl, 0.72, 0.22, 9.2, 0.24, kicker.upper(), sz=8.6, col=RGBColor(0xFD, 0xE6, 0x8A), bold=True)
    txt(sl, 0.72, 0.44, 9.5, 0.50, title, sz=26, col=WHITE, bold=True)
    pill(sl, 10.65, 0.34, 2.02, 0.38, "NEXITH '26  ·  ETERNALS", bg=AMBER, col=WHITE, sz=8.3)
    rect(sl, 0.65, 6.96, 12.03, 0.015, fill=LINE, rounded=False)
    txt(sl, 0.65, 7.03, 10.2, 0.28,
        "NEXITH '26  ·  24-Hour Hackathon  ·  Dept. of CSE, Kuppam Engineering College (Autonomous)  ·  OCTOPUS",
        sz=8.2, col=MUTED)
    txt(sl, 11.4, 7.03, 1.28, 0.28, f"{no} / 12", sz=8.6, col=ROYAL, bold=True, align=PP_ALIGN.RIGHT)

# ---------------------------------------------------------------------------
# SLIDE 1 — Cover
# ---------------------------------------------------------------------------
s1 = prs.slides.add_slide(BLANK)
s1.shapes.add_picture(COVER_BG, 0, 0, Inches(13.333), Inches(7.5))

pill(s1, 0.78, 0.58, 4.35, 0.40, "NEXITH '26  ·  29–30 DECEMBER 2026", bg=AMBER, col=WHITE, sz=9.0)
txt(s1, 0.78, 1.12, 7.0, 0.26, "Kuppam Engineering College (Autonomous)  ·  Dept. of CSE  ·  NAAC 'A'",
    sz=9.6, col=RGBColor(0xD5, 0xE2, 0xF5))

txt(s1, 0.78, 1.84, 7.2, 0.96, "OCTOPUS", sz=56, col=WHITE, bold=True)
txt(s1, 0.78, 2.90, 6.8, 0.88,
    "Smart Railway Traction Power Monitoring\n& Safety-First Energy Management",
    sz=19, col=RGBColor(0xE6, 0xEE, 0xFA), ls=1.26)
txt(s1, 0.78, 3.94, 6.8, 0.34, "Right power.  Right track.  Safer railways.",
    sz=12.5, col=RGBColor(0xFD, 0xE6, 0x8A), bold=True)

rect(s1, 0.78, 4.62, 6.45, 1.54, fill=RGBColor(0xF6, 0xF8, 0xFC), rounded=True, r=0.07)
rect(s1, 0.78, 4.62, 0.10, 1.54, fill=AMBER, rounded=False)
txt(s1, 1.08, 4.82, 5.9, 0.32, "TEAM ETERNALS   ·   Sustainability", sz=13.5, col=ROYAL, bold=True)
txt(s1, 1.08, 5.20, 5.9, 0.78,
    "Team Lead: K. Ramesh  (CSE, AI & ML, 2nd Year)\nMembers: B. Keerthan  ·  V. Pruthvi Narayana  ·  J. Greeshma",
    sz=10.6, col=BODY, ls=1.34)

txt(s1, 0.78, 6.46, 6.6, 0.24, "In association with IEEE · IEEE CS Hyderabad · IIC",
    sz=8.4, col=RGBColor(0xC5, 0xD5, 0xEE))
txt(s1, 0.78, 6.76, 6.9, 0.26, "About 40% ready beforehand  ·  Simulated data: P = V×I×PF/1000",
    sz=8.8, col=RGBColor(0xFD, 0xE6, 0x8A), bold=True)

# Right white diagonal panel
txt(s1, 9.20, 1.88, 3.45, 0.28, "24-HOUR BUILD GOALS", sz=9.2, col=AMBER_DARK, bold=True)
for i, (num, lbl) in enumerate([
    ("16", "Power Zones"),
    ("4",  "Rule-Guided Trains"),
    ("7",  "Workflow Steps"),
    ("9",  "Safety & Logic Tests")
]):
    ry = 2.38 + i * 0.96
    rect(s1, 9.20, ry, 3.42, 0.76, fill=BLUE_SOFT, rounded=True, r=0.16)
    txt(s1, 9.44, ry, 0.72, 0.76, num, sz=23, col=ROYAL, bold=True, valign=MSO_ANCHOR.MIDDLE)
    txt(s1, 10.22, ry, 2.25, 0.76, lbl, sz=11.4, col=BODY, bold=True, valign=MSO_ANCHOR.MIDDLE)
txt(s1, 9.20, 6.32, 3.42, 0.44, "Software-only build\nBuilt for Indian Railways",
    sz=9.4, col=MUTED, bold=True, align=PP_ALIGN.CENTER)

# ---------------------------------------------------------------------------
# SLIDE 2 — Our team (humanized!)
# ---------------------------------------------------------------------------
s2 = prs.slides.add_slide(BLANK)
chrome(s2, "Our team", 2, "Team Skill Balance")

txt(s2, 0.70, 1.40, 11.9, 0.34,
    "Four 2nd-year CSE (AI & ML) students splitting the work cleanly so everything comes together on time.",
    sz=12, col=BODY)

members = [
    ("01 · TEAM LEAD", "K. Ramesh", "3D Twin & Web UI", ROYAL,
     "Leads the team and builds the interactive browser view that brings the whole network to life."),
    ("02 · BACKEND", "B. Keerthan", "API & Testing", COBALT,
     "Builds the Python API, sets up SQLite storage, and writes our automated test checks."),
    ("03 · BACKEND", "V. Pruthvi Narayana", "Data & Automation", EMERALD,
     "Handles data endpoints, helper scripts, and clean CSV / JSON report exports."),
    ("04 · DEMO & PITCH", "J. Greeshma", "Story & Live Demo", AMBER_DARK,
     "Guides the judge walkthrough, runs the live demo smoothly, and presents our story.")
]
for i, (tag, name, role, col, desc) in enumerate(members):
    cx = 0.70 + i * 3.05
    rect(s2, cx, 1.98, 2.82, 3.48, fill=WHITE, line=LINE, rounded=True, r=0.06)
    rect(s2, cx, 1.98, 2.82, 0.56, fill=col, rounded=False)
    txt(s2, cx + 0.20, 1.98, 2.42, 0.56, tag, sz=8.5, col=WHITE, bold=True, valign=MSO_ANCHOR.MIDDLE)
    txt(s2, cx + 0.22, 2.74, 2.38, 0.40, name, sz=15, col=ROYAL, bold=True)
    txt(s2, cx + 0.22, 3.16, 2.38, 0.28, role, sz=10.5, col=col, bold=True)
    rect(s2, cx + 0.22, 3.56, 2.38, 0.016, fill=LINE, rounded=False)
    txt(s2, cx + 0.22, 3.74, 2.38, 1.40, desc, sz=10.4, col=BODY, ls=1.32)

rect(s2, 0.70, 5.76, 11.97, 0.88, fill=BLUE_SOFT, line=COBALT, lpt=0.9, rounded=True, r=0.09)
rect(s2, 0.70, 5.76, 0.12, 0.88, fill=COBALT, rounded=False)
txt(s2, 1.04, 5.76, 11.35, 0.88,
    "How we work together:  Everyone builds in parallel using one agreed JSON format, so nobody gets stuck waiting during the 24-hour sprint.",
    sz=11.0, col=ROYAL, bold=True, valign=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------------------
# SLIDE 3 — The problem (humanized!)
# ---------------------------------------------------------------------------
s3 = prs.slides.add_slide(BLANK)
chrome(s3, "The problem", 3, "Problem Clarity & Impact")

probs = [
    ("01 · ALWAYS ON", "Power stays on even when empty", ROYAL,
     "Electric railway sections stay powered around the clock to stay ready — even during quiet gaps when no train is running through them."),
    ("02 · BIG PICTURE ONLY", "Totals, not section details", COBALT,
     "Teams usually see overall substation numbers rather than live voltage, current, power factor, and kW for each track section."),
    ("03 · SAFETY COMES FIRST", "Turning power off blindly is risky", AMBER_DARK,
     "Simple timers or manual switches can clash with railway signals, approaching trains, or active faults. Blind cutoffs are never safe.")
]
for i, (tag, head, col, body) in enumerate(probs):
    cx = 0.70 + i * 4.07
    rect(s3, cx, 1.66, 3.83, 3.36, fill=WHITE, line=LINE, rounded=True, r=0.06)
    rect(s3, cx, 1.66, 3.83, 0.56, fill=col, rounded=False)
    txt(s3, cx + 0.22, 1.66, 3.39, 0.56, tag, sz=8.6, col=WHITE, bold=True, valign=MSO_ANCHOR.MIDDLE)
    txt(s3, cx + 0.24, 2.46, 3.35, 0.62, head, sz=15, col=ROYAL, bold=True, ls=1.18)
    txt(s3, cx + 0.24, 3.22, 3.35, 1.50, body, sz=11.2, col=BODY, ls=1.34)

rect(s3, 0.70, 5.36, 11.97, 1.24, fill=AMBER_SOFT, line=AMBER, lpt=1.0, rounded=True, r=0.09)
rect(s3, 0.70, 5.36, 0.13, 1.24, fill=AMBER, rounded=False)
txt(s3, 1.06, 5.56, 11.3, 0.24, "HONEST NOTE ON SAFETY", sz=9.0, col=AMBER_DARK, bold=True)
txt(s3, 1.06, 5.84, 11.3, 0.62,
    "Saving energy should never get in the way of a moving train. OCTOPUS only suggests standby mode after checking track occupancy and safety locks — it supports railway teams and never replaces certified signals or protection gear.",
    sz=10.8, col=BODY, ls=1.30)

# ---------------------------------------------------------------------------
# SLIDE 4 — Abstract (humanized!)
# ---------------------------------------------------------------------------
s4 = prs.slides.add_slide(BLANK)
chrome(s4, "Abstract", 4, "What OCTOPUS Is")

rect(s4, 0.70, 1.60, 11.97, 1.84, fill=WHITE, line=LINE, rounded=True, r=0.06)
rect(s4, 0.70, 1.60, 0.12, 1.84, fill=ROYAL, rounded=False)
txt(s4, 1.08, 1.86, 11.25, 1.32,
    "OCTOPUS is a software platform that tracks electricity usage section by section, follows trains across connected tracks, and suggests when a clear section can safely switch to standby. Every suggestion passes safety checks first. A live 3D view in the browser makes the network easy to read, while a Python and SQLite backend logs data for review.",
    sz=13.0, col=ROYAL, ls=1.36)

cards4 = [
    ("16", "ZONES", "Separate power sections across the network", ROYAL),
    ("4",  "TRAINS", "Follow real block signals & junction locks", COBALT),
    ("7",  "STEPS", "From train detection to saved report", EMERALD),
    ("9",  "TESTS", "Automated checks for rules & faults", AMBER_DARK)
]
for i, (big, lbl, desc, col) in enumerate(cards4):
    cx = 0.70 + i * 3.05
    rect(s4, cx, 3.80, 2.82, 1.72, fill=WHITE, line=LINE, rounded=True, r=0.06)
    rect(s4, cx, 3.80, 2.82, 0.10, fill=col, rounded=False)
    txt(s4, cx + 0.24, 4.04, 2.34, 0.54, big, sz=30, col=col, bold=True)
    txt(s4, cx + 0.24, 4.62, 2.34, 0.24, lbl, sz=9.0, col=ROYAL, bold=True)
    txt(s4, cx + 0.24, 4.88, 2.34, 0.52, desc, sz=9.6, col=BODY, ls=1.22)

rect(s4, 0.70, 5.84, 11.97, 0.76, fill=BLUE_SOFT, line=COBALT, lpt=0.9, rounded=True, r=0.09)
txt(s4, 0.98, 5.84, 11.4, 0.76,
    "Where we stand:  About 40% is prepared before NEXITH '26. The rest is built live during the 24 hours. No real railway data is used — all readings are simulated using P = V × I × PF / 1000 and E = P × t.",
    sz=10.4, col=ROYAL, valign=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------------------
# SLIDE 5 — Target users & impact (Indian Railways — humanized!)
# ---------------------------------------------------------------------------
s5 = prs.slides.add_slide(BLANK)
chrome(s5, "Who uses it, and what changes", 5, "Target Users  ·  Central Government / Indian Railways")

users = [
    ("Traction Electrical Teams", "Indian Railways traction divisions", "Spot heavy or unusual load per section instead of guessing from totals.", ROYAL),
    ("Control Room Operators", "Section dispatch & SCADA teams", "See clear ON / STANDBY suggestions alongside live train positions.", COBALT),
    ("Energy & Audit Cells", "Ministry of Railways sustainability teams", "Compare always-on vs. dynamic usage with exportable CSV / JSON logs.", EMERALD),
    ("Training Institutes", "Railway academies & engineering labs", "Practice fault scenarios and interlocking rules safely without live power.", AMBER_DARK)
]
for i, (t, who, what, col) in enumerate(users):
    cx = 0.70 + i * 3.05
    rect(s5, cx, 1.62, 2.82, 2.42, fill=WHITE, line=LINE, rounded=True, r=0.06)
    rect(s5, cx, 1.62, 2.82, 0.10, fill=col, rounded=False)
    txt(s5, cx + 0.22, 1.88, 2.38, 0.56, t, sz=13, col=ROYAL, bold=True, ls=1.18)
    txt(s5, cx + 0.22, 2.52, 2.38, 0.44, who, sz=9.6, col=col, bold=True, ls=1.22)
    txt(s5, cx + 0.22, 3.08, 2.38, 0.80, what, sz=10.1, col=BODY, ls=1.26)

txt(s5, 0.70, 4.38, 11.9, 0.24, "WHAT CHANGES IN PRACTICE", sz=9.0, col=AMBER_DARK, bold=True)
shifts = [
    ("Visibility", "Substation-level totals only", "→   Live V, I, PF and kW for every section"),
    ("Switching", "Manual calls or fixed timers", "→   Safety-checked suggestions only"),
    ("Reporting", "Handwritten or scattered logs", "→   Clean one-click CSV / JSON reports")
]
for i, (k, b, a) in enumerate(shifts):
    ry = 4.74 + i * 0.62
    rect(s5, 0.70, ry, 11.97, 0.52, fill=WHITE, line=LINE, rounded=True, r=0.12)
    rect(s5, 0.70, ry, 0.10, 0.52, fill=COBALT, rounded=False)
    txt(s5, 0.96, ry, 2.1, 0.52, k, sz=11.0, col=ROYAL, bold=True, valign=MSO_ANCHOR.MIDDLE)
    txt(s5, 3.15, ry, 3.8, 0.52, b, sz=10.4, col=MUTED, valign=MSO_ANCHOR.MIDDLE)
    txt(s5, 7.15, ry, 5.2, 0.52, a, sz=10.6, col=EMERALD, bold=True, valign=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------------------
# SLIDE 6 — Solution (sharp full-frame reference screenshot!)
# ---------------------------------------------------------------------------
s6 = prs.slides.add_slide(BLANK)
chrome(s6, "What we will build", 6, "Solution")

sol = [
    ("1 · Follow every train", "Track where each train is, which way it heads, and which block comes next.", ROYAL),
    ("2 · Calculate real load", "Work out voltage, current, and power per section with standard formulas.", COBALT),
    ("3 · Put safety first", "Keep occupied or approaching sections ON. Faults always stay safe ON.", EMERALD),
    ("4 · Show it clearly", "A browser-based 3D view with signals, wire status, and quick fault tests.", AMBER_DARK)
]
for i, (h, d, col) in enumerate(sol):
    cx = 0.70 + (i % 2) * 3.04
    cy = 1.62 + (i // 2) * 1.98
    rect(s6, cx, cy, 2.82, 1.76, fill=WHITE, line=LINE, rounded=True, r=0.06)
    rect(s6, cx, cy, 2.82, 0.10, fill=col, rounded=False)
    txt(s6, cx + 0.22, cy + 0.28, 2.38, 0.34, h, sz=12.8, col=ROYAL, bold=True)
    txt(s6, cx + 0.22, cy + 0.74, 2.38, 0.84, d, sz=10.2, col=BODY, ls=1.28)

rect(s6, 0.70, 5.74, 5.86, 0.86, fill=BLUE_SOFT, line=COBALT, lpt=0.9, rounded=True, r=0.09)
txt(s6, 0.96, 5.74, 5.34, 0.86, "Every number comes from a formula — never random placeholders.",
    sz=10.6, col=ROYAL, bold=True, valign=MSO_ANCHOR.MIDDLE)

rect(s6, 6.80, 1.62, 5.87, 3.92, fill=WHITE, line=LINE, rounded=True, r=0.05)
fit_img(s6, IMG_3D, 6.94, 1.76, 5.59, 3.64)

rect(s6, 6.80, 5.74, 5.87, 0.86, fill=AMBER_SOFT, line=AMBER, lpt=0.9, rounded=True, r=0.09)
txt(s6, 7.06, 5.74, 5.35, 0.86, "Reference preview only — we are building the integrated version live in the 24-hour sprint.",
    sz=9.8, col=ROYAL, valign=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------------------
# SLIDE 7 — 7-step workflow (humanized!)
# ---------------------------------------------------------------------------
s7 = prs.slides.add_slide(BLANK)
chrome(s7, "How it works in 7 steps", 7, "How It Works")

steps = [
    ("STEP 1", "Spot the train", "Read block occupancy from train positions.", ROYAL),
    ("STEP 2", "Measure load", "Check V, I, and PF; work out kW.", COBALT),
    ("STEP 3", "Send to API", "Python REST collects live zone data.", ROYAL),
    ("STEP 4", "Check demand", "Simple rules spot idle power windows.", COBALT),
    ("STEP 5", "Safety check", "Is a train inside, close, or is there a fault?", BURGUNDY),
    ("STEP 6", "ON / Standby", "Suggest ON, STANDBY, or HELD.", EMERALD),
    ("STEP 7", "Log & export", "Save results in SQLite; export CSV/JSON.", EMERALD)
]
bw, gap = 1.50, 0.245
for i, (st, h, d, col) in enumerate(steps):
    bx = 0.70 + i * (bw + gap)
    rect(s7, bx, 1.72, bw, 2.86, fill=WHITE, line=LINE, rounded=True, r=0.06)
    rect(s7, bx, 1.72, bw, 0.50, fill=col, rounded=False)
    txt(s7, bx, 1.72, bw, 0.50, st, sz=8.5, col=WHITE, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
    txt(s7, bx + 0.14, 2.38, bw - 0.28, 0.56, h, sz=11.4, col=ROYAL, bold=True, ls=1.18)
    txt(s7, bx + 0.14, 3.06, bw - 0.28, 1.24, d, sz=9.4, col=BODY, ls=1.30)
    if i < 6:
        arrow_r(s7, bx + bw + 0.04, 3.04, w=0.16, h=0.20, col=AMBER)

rect(s7, 0.70, 4.94, 11.97, 1.66, fill=BURG_BG, line=BURGUNDY, lpt=1.0, rounded=True, r=0.08)
rect(s7, 0.70, 4.94, 0.13, 1.66, fill=BURGUNDY, rounded=False)
txt(s7, 1.06, 5.14, 11.3, 0.26, "SAFETY ALWAYS WINS  —  OUR SOFTWARE NEVER OVERRIDES RAILWAY LOCKS",
    sz=9.4, col=BURGUNDY, bold=True)
rules = [
    ("Train on track?", "OFF is blocked. Stays ON."),
    ("Train coming soon?", "Turned ON ahead of time."),
    ("Data connection lost?", "Defaults safely to ON."),
    ("Fault or E-Stop?", "Immediate safe stop.")
]
for i, (q, a) in enumerate(rules):
    rx = 1.06 + i * 2.86
    txt(s7, rx, 5.60, 2.66, 0.28, q, sz=11.2, col=ROYAL, bold=True)
    txt(s7, rx, 5.92, 2.66, 0.44, a, sz=10.0, col=BODY)

# ---------------------------------------------------------------------------
# SLIDE 8 — Tech stack & what makes it different
# ---------------------------------------------------------------------------
s8 = prs.slides.add_slide(BLANK)
chrome(s8, "Tech stack and what sets it apart", 8, "Technical Plan & Innovation")

layers = [
    ("24 HRS", "3D Digital Twin (Browser)", "Three.js, clean dashboard, 16 sections, 3-color signals, and 7-step view.", ROYAL),
    ("24 HRS", "Safety Rules & Backend", "Block signals, junction locks, Python HTTP server, and SQLite logs.", COBALT),
    ("24 HRS", "Live Sync & Energy Reports", "Connects backend data to the 3D view with CSV / JSON downloads.", EMERALD)
]
for i, (bd, h, d, col) in enumerate(layers):
    ly = 1.68 + i * 1.46
    rect(s8, 0.70, ly, 6.82, 1.24, fill=WHITE, line=LINE, rounded=True, r=0.06)
    rect(s8, 0.70, ly, 0.12, 1.24, fill=col, rounded=False)
    pill(s8, 1.00, ly + 0.22, 1.18, 0.32, bd, bg=AMBER_SOFT, col=AMBER_DARK, sz=8.0, line=AMBER)
    txt(s8, 2.38, ly + 0.18, 4.90, 0.36, h, sz=13.5, col=ROYAL, bold=True)
    txt(s8, 1.00, ly + 0.68, 6.26, 0.40, d, sz=10.2, col=BODY)

rect(s8, 7.82, 1.68, 4.85, 4.16, fill=WHITE, line=LINE, rounded=True, r=0.06)
rect(s8, 7.82, 1.68, 4.85, 0.54, fill=ROYAL, rounded=False)
txt(s8, 8.10, 1.68, 4.30, 0.54, "WHY OCTOPUS STANDS OUT", sz=9.4, col=WHITE, bold=True, valign=MSO_ANCHOR.MIDDLE)
bullets(s8, 8.10, 2.48, 4.30, 3.00, [
    "Suggestions only — safety locks always have the final say.",
    "Clear formulas and an honest SIMULATED label on every screen.",
    "Runs offline in a browser, so flaky venue Wi-Fi won't break the demo.",
    "Four trains share the tracks safely (target gap: 10\u00A0m+)."
], sz=10.8, gap=15, mark="✓  ")

rect(s8, 0.70, 6.06, 11.97, 0.56, fill=BLUE_SOFT, line=COBALT, lpt=0.9, rounded=True, r=0.10)
txt(s8, 0.96, 6.06, 11.45, 0.56,
    "Pure software focus — real 25 kV railway use would strictly rely on approved railway SCADA and protection equipment.",
    sz=10.0, col=ROYAL, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------------------
# SLIDE 9 — Remaining 60% in 24 hours
# ---------------------------------------------------------------------------
s9 = prs.slides.add_slide(BLANK)
chrome(s9, "Our 24-hour plan (remaining 60%)", 9, "NEXITH '26  ·  29–30 December 2026")

sprints = [
    ("HR 00–04", "Agree on API & scope", "Lock down the JSON data format, set up our repo, and sketch our tests.", ROYAL),
    ("HR 04–08", "Backend logging", "Build Python REST routes to save zone readings and events in SQLite.", COBALT),
    ("HR 08–12", "Energy math", "Calculate section kW and kWh, comparing always-on vs. dynamic usage.", ROYAL),
    ("HR 12–16", "Safety & idle flags", "Add idle-load flags, occupancy locks, and safe-ON fault handling.", EMERALD),
    ("HR 16–20", "Hook up the 3D view", "Stream backend data into the 3D twin and finish CSV / JSON exports.", AMBER_DARK),
    ("HR 20–24", "Test & rehearse", "Run all 9 tests, verify offline backup, and practice our 3-minute pitch.", EMERALD)
]
for i, (hr, h, d, col) in enumerate(sprints):
    cx = 0.70 + (i % 3) * 4.07
    cy = 1.62 + (i // 3) * 2.08
    rect(s9, cx, cy, 3.83, 1.84, fill=WHITE, line=LINE, rounded=True, r=0.06)
    rect(s9, cx, cy, 3.83, 0.44, fill=col, rounded=False)
    txt(s9, cx + 0.20, cy, 3.43, 0.44, hr, sz=9.0, col=WHITE, bold=True, valign=MSO_ANCHOR.MIDDLE)
    txt(s9, cx + 0.22, cy + 0.58, 3.39, 0.34, h, sz=13.5, col=ROYAL, bold=True)
    txt(s9, cx + 0.22, cy + 1.00, 3.39, 0.66, d, sz=10.2, col=BODY, ls=1.28)

rect(s9, 0.70, 5.94, 11.97, 0.66, fill=AMBER_SOFT, line=AMBER, lpt=0.9, rounded=True, r=0.10)
txt(s9, 0.92, 5.94, 11.53, 0.66,
    "Checkpoints:    Hr 08 Backend working    ·    Hr 16 3D view connected    ·    Hr 20 Code frozen    ·    Hr 22 Pitch rehearsed",
    sz=10.6, col=ROYAL, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

# ---------------------------------------------------------------------------
# SLIDE 10 — Demo plan (razor-sharp native screenshots!)
# ---------------------------------------------------------------------------
s10 = prs.slides.add_slide(BLANK)
chrome(s10, "How we will demo it", 10, "Reference Preview & 3-Minute Live Walkthrough")

rect(s10, 0.70, 1.56, 6.20, 3.48, fill=WHITE, line=LINE, rounded=True, r=0.04)
fit_img(s10, IMG_3D, 0.84, 1.70, 5.92, 3.20)

rect(s10, 7.12, 1.56, 5.55, 3.48, fill=WHITE, line=LINE, rounded=True, r=0.04)
fit_img(s10, IMG_BL, 7.26, 1.70, 5.27, 3.20)

txt(s10, 0.70, 5.16, 11.97, 0.24,
    "Reference preview only (early look, not claimed as finished inside the hackathon)  ·  3-MINUTE LIVE DEMO PLAN",
    sz=8.6, col=COBALT, bold=True)

demos = [
    ("0:00 – 0:45", "Live 3D network", "Run 4 trains across 16 zones and point out signals.", ROYAL),
    ("0:45 – 1:30", "7-step walkthrough", "Show how data moves and hits the safety gate.", COBALT),
    ("1:30 – 2:15", "Break it safely", "Try turning off an occupied zone — watch it block.", BURGUNDY),
    ("2:15 – 3:00", "Tests & export", "Run the 9 automated tests and download CSV / JSON.", EMERALD)
]
for i, (tm, h, d, col) in enumerate(demos):
    cx = 0.70 + i * 3.05
    rect(s10, cx, 5.46, 2.82, 1.24, fill=WHITE, line=LINE, rounded=True, r=0.06)
    rect(s10, cx, 5.46, 2.82, 0.09, fill=col, rounded=False)
    txt(s10, cx + 0.18, 5.64, 2.46, 0.20, tm, sz=8.2, col=col, bold=True)
    txt(s10, cx + 0.18, 5.86, 2.46, 0.28, h, sz=11.0, col=ROYAL, bold=True)
    txt(s10, cx + 0.18, 6.16, 2.46, 0.46, d, sz=9.1, col=BODY, ls=1.18)

# ---------------------------------------------------------------------------
# SLIDE 11 — Status, links & past experience
# ---------------------------------------------------------------------------
s11 = prs.slides.add_slide(BLANK)
chrome(s11, "Progress, links and experience", 11, "Team Experience & Links")

txt(s11, 0.70, 1.44, 6.6, 0.24, "HONEST PROGRESS  ·  ABOUT 40% READY BEFORE THE HACKATHON", sz=8.4, col=COBALT, bold=True)
rows11 = [
    ("Problem research & system design", "DONE", EMERALD, EMERALD_BG),
    ("Early reference preview", "REFERENCE", COBALT, BLUE_SOFT),
    ("3D web app (11 views, 16 zones)", "24 HRS", AMBER_DARK, AMBER_SOFT),
    ("Railway signals & collision checks", "24 HRS", AMBER_DARK, AMBER_SOFT),
    ("Python backend + SQLite storage", "24 HRS", AMBER_DARK, AMBER_SOFT),
    ("7-step workflow screen", "24 HRS", AMBER_DARK, AMBER_SOFT),
    ("9-test suite & CSV / JSON export", "24 HRS", AMBER_DARK, AMBER_SOFT)
]
for i, (lbl, st, col, sbg) in enumerate(rows11):
    ry = 1.76 + i * 0.69
    rect(s11, 0.70, ry, 6.58, 0.56, fill=WHITE, line=LINE, rounded=True, r=0.10)
    txt(s11, 0.94, ry, 4.45, 0.56, lbl, sz=10.6, col=ROYAL, valign=MSO_ANCHOR.MIDDLE)
    pill(s11, 5.56, ry + 0.12, 1.50, 0.32, st, bg=sbg, col=col, sz=7.8, line=col)

txt(s11, 7.62, 1.44, 5.05, 0.24, "PROJECT LINKS", sz=8.4, col=COBALT, bold=True)
rect(s11, 7.62, 1.76, 5.05, 2.00, fill=WHITE, line=LINE, rounded=True, r=0.06)
rect(s11, 7.62, 1.76, 5.05, 0.09, fill=COBALT, rounded=False)
txt(s11, 7.88, 1.98, 4.54, 0.22, "GitHub", sz=10.2, col=ROYAL, bold=True)
txt(s11, 7.88, 2.22, 4.54, 0.26, "github.com/ramesh37008-cpu/ramesh37008-cpu.github.io", sz=9.4, col=COBALT)
txt(s11, 7.88, 2.60, 4.54, 0.22, "Demo video", sz=10.2, col=ROYAL, bold=True)
txt(s11, 7.88, 2.84, 4.54, 0.24, "To be added before submission", sz=9.4, col=AMBER_DARK, italic=True)
txt(s11, 7.88, 3.24, 4.54, 0.24, "Team lead:  K. Ramesh", sz=10.2, col=ROYAL, bold=True)

txt(s11, 7.62, 3.98, 5.05, 0.24, "WHERE WE'VE COMPETED BEFORE", sz=8.4, col=COBALT, bold=True)
rect(s11, 7.62, 4.30, 5.05, 2.28, fill=WHITE, line=LINE, rounded=True, r=0.06)
rect(s11, 7.62, 4.30, 5.05, 0.09, fill=AMBER, rounded=False)
bullets(s11, 7.88, 4.58, 4.54, 1.82, [
    "Top 30 at Chittoor Apollo University hackathon with K. Ramesh's earlier project.",
    "Picked in Top 15 to pitch our earlier prototype live.",
    "Selected for the Smart India Hackathon college-level round."
], sz=10.2, gap=12, mark="•  ")

# ---------------------------------------------------------------------------
# SLIDE 12 — Thank you (Style 3 Royal Blue + Amber Gold diagonal wave!)
# ---------------------------------------------------------------------------
s12 = prs.slides.add_slide(BLANK)
s12.shapes.add_picture(CLOSING_BG, 0, 0, Inches(13.333), Inches(7.5))

pill(s12, 0.80, 0.72, 2.95, 0.38, "TEAM ETERNALS  ·  OCTOPUS", bg=AMBER, col=WHITE, sz=8.8)
txt(s12, 0.80, 1.38, 10.5, 0.96, "Thank you!", sz=50, col=WHITE, bold=True)
txt(s12, 0.80, 2.40, 10.5, 0.44, "Right power.  Right track.  Safer railways.",
    sz=17, col=RGBColor(0xFD, 0xE6, 0x8A), bold=True)

txt(s12, 0.80, 4.66, 11.2, 0.42,
    "Team lead:  K. Ramesh   ·   +91 63049 21308   ·   ramesh37008@gmail.com",
    sz=13.5, col=ROYAL, bold=True)
txt(s12, 0.80, 5.18, 11.2, 0.34,
    "Thanks for your time — happy to answer questions and walk through the live software demo.",
    sz=11.5, col=BODY)

rect(s12, 0.65, 6.96, 12.03, 0.015, fill=LINE, rounded=False)
txt(s12, 0.65, 7.03, 10.2, 0.28,
    "NEXITH '26  ·  Department of Computer Science and Engineering, Kuppam Engineering College (Autonomous)",
    sz=8.4, col=MUTED)
txt(s12, 11.4, 7.03, 1.28, 0.28, "12 / 12", sz=8.6, col=ROYAL, bold=True, align=PP_ALIGN.RIGHT)

prs.save(OUT_PPTX)
print("SAVED:", OUT_PPTX, "SLIDES:", len(prs.slides), "BYTES:", os.path.getsize(OUT_PPTX))
