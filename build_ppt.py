#!/usr/bin/env python3
"""
Generates OCTOPUS_6_Slide_Executive_Deck.pptx
Clean, corporate, SIH-compliant 6-slide executive pitch deck for age-30+ judges.
Palette: Railway Navy (#0B1F33), White (#FFFFFF), Slate (#F3F6F9),
         Engineering Green (#15803D), Catenary Blue (#1D4ED8),
         Amber (#B45309), Crimson (#B91C1C).
"""

from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_LEGEND_POSITION, XL_LABEL_POSITION

# --- Executive Palette ---
NAVY       = RGBColor(0x0B, 0x1F, 0x33)
NAVY_2     = RGBColor(0x13, 0x32, 0x52)
WHITE      = RGBColor(0xFF, 0xFF, 0xFF)
BG         = RGBColor(0xF3, 0xF5, 0xF8)
BORDER     = RGBColor(0xD5, 0xDC, 0xE4)
TEXT       = RGBColor(0x1A, 0x26, 0x34)
MUTED      = RGBColor(0x5B, 0x6B, 0x7D)
GREEN      = RGBColor(0x15, 0x80, 0x3D)
GREEN_BG   = RGBColor(0xEE, 0xFA, 0xF2)
GREEN_LT   = RGBColor(0x86, 0xEF, 0xAC)
BLUE       = RGBColor(0x1D, 0x4E, 0xD8)
BLUE_BG    = RGBColor(0xEF, 0xF6, 0xFF)
TEAL       = RGBColor(0x0F, 0x76, 0x6E)
AMBER      = RGBColor(0xB4, 0x53, 0x09)
AMBER_BG   = RGBColor(0xFF, 0xFB, 0xEB)
RED        = RGBColor(0xB9, 0x1C, 0x1C)
RED_BG     = RGBColor(0xFE, 0xF2, 0xF2)
OFF_GREY   = RGBColor(0x64, 0x74, 0x8B)
LIGHT_LINE = RGBColor(0xE2, 0xE8, 0xF0)

FONT = "Segoe UI"
SW, SH = Inches(13.333), Inches(7.5)


def set_bg(slide, color):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rect(slide, x, y, w, h, fill=None, line=None, line_w=0.75, rounded=False):
    st = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(st, Inches(x), Inches(y), Inches(w), Inches(h))
    if rounded:
        shp.adjustments[0] = 0.04
    if fill is not None:
        shp.fill.solid()
        shp.fill.fore_color.rgb = fill
    else:
        shp.fill.background()
    if line is not None:
        shp.line.color.rgb = line
        shp.line.width = Pt(line_w)
    else:
        shp.line.fill.background()
    shp.shadow.inherit = False
    return shp


def add_text(slide, x, y, w, h, text, size=12, color=TEXT, bold=False,
             italic=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, line_spacing=1.18):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = Inches(0.03)
    tf.margin_right = Inches(0.03)
    tf.margin_top = Inches(0.02)
    tf.margin_bottom = Inches(0.02)
    p = tf.paragraphs[0]
    p.alignment = align
    p.line_spacing = line_spacing
    r = p.add_run()
    r.text = text
    r.font.name = FONT
    r.font.size = Pt(size)
    r.font.color.rgb = color
    r.font.bold = bold
    r.font.italic = italic
    return tb


def add_bullets(slide, x, y, w, h, items, size=10.5, color=TEXT, bullet_color=NAVY, space_after=5):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.02)
    tf.margin_right = Inches(0.02)
    tf.margin_top = Inches(0.02)
    tf.margin_bottom = Inches(0.02)
    for i, item in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(space_after)
        p.line_spacing = 1.15
        if isinstance(item, tuple):
            lead, rest = item
            rb = p.add_run()
            rb.text = "â–ª  "
            rb.font.name = FONT; rb.font.size = Pt(size - 0.5); rb.font.bold = True; rb.font.color.rgb = bullet_color
            rl = p.add_run()
            rl.text = lead + " "
            rl.font.name = FONT; rl.font.size = Pt(size); rl.font.bold = True; rl.font.color.rgb = NAVY
            rr = p.add_run()
            rr.text = rest
            rr.font.name = FONT; rr.font.size = Pt(size); rr.font.color.rgb = color
        else:
            rb = p.add_run()
            rb.text = "â–ª  "
            rb.font.name = FONT; rb.font.size = Pt(size - 0.5); rb.font.bold = True; rb.font.color.rgb = bullet_color
            rr = p.add_run()
            rr.text = item
            rr.font.name = FONT; rr.font.size = Pt(size); rr.font.color.rgb = color
    return tb


def add_chrome(slide, page_num, title, subtitle):
    """Consistent corporate header & footer for content slides (2â€“6)."""
    set_bg(slide, BG)
    # Top navy bar
    add_rect(slide, 0, 0, 13.333, 0.92, fill=NAVY)
    add_rect(slide, 0, 0.92, 13.333, 0.045, fill=GREEN)
    add_text(slide, 0.55, 0.14, 9.6, 0.42, title, size=20, color=WHITE, bold=True)
    add_text(slide, 0.55, 0.55, 10.2, 0.28, subtitle, size=10.5, color=RGBColor(0xC2, 0xD2, 0xE2))
    # Right brand pill
    add_text(slide, 10.7, 0.26, 2.1, 0.35, "OCTOPUS", size=12, color=GREEN_LT, bold=True, align=PP_ALIGN.RIGHT)
    # Footer
    add_rect(slide, 0.55, 7.08, 12.23, 0.012, fill=BORDER)
    add_text(slide, 0.55, 7.12, 8.8, 0.28,
             "OCTOPUS  |  Smarter Power. Safer Railways. Less Energy.  |  SIH-Style 6-Slide Executive Pitch",
             size=8.2, color=MUTED)
    add_text(slide, 11.4, 7.12, 1.38, 0.28, f"Slide {page_num} of 6",
             size=8.5, color=NAVY, bold=True, align=PP_ALIGN.RIGHT)


def add_card(slide, x, y, w, h, heading, accent=NAVY, badge=None, badge_bg=BG, badge_fg=NAVY):
    add_rect(slide, x, y, w, h, fill=WHITE, line=BORDER, line_w=0.8)
    add_rect(slide, x, y, w, 0.06, fill=accent)
    add_text(slide, x + 0.18, y + 0.13, w - 0.36, 0.32, heading.upper(),
             size=10.5, color=NAVY, bold=True)
    add_rect(slide, x + 0.18, y + 0.46, w - 0.36, 0.012, fill=LIGHT_LINE)
    if badge:
        bw = max(0.85, len(badge) * 0.075 + 0.22)
        add_rect(slide, x + w - bw - 0.16, y + 0.14, bw, 0.24, fill=badge_bg, line=badge_fg, line_w=0.6, rounded=True)
        add_text(slide, x + w - bw - 0.16, y + 0.14, bw, 0.24, badge,
                 size=7.5, color=badge_fg, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)


def add_notes(slide, text):
    ns = slide.notes_slide
    ns.notes_text_frame.text = text


def build_deck(out_path: Path):
    prs = Presentation()
    prs.slide_width = SW
    prs.slide_height = SH
    blank = prs.slide_layouts[6]

    # =========================================================================
    # SLIDE 1 â€” TITLE, THEME, TEAM NAME
    # =========================================================================
    s1 = prs.slides.add_slide(blank)
    set_bg(s1, NAVY)
    # Subtle geometric panel accent on right
    add_rect(s1, 8.65, 0, 4.683, 7.5, fill=NAVY_2)
    add_rect(s1, 0, 0, 0.12, 7.5, fill=GREEN)
    add_rect(s1, 0.72, 1.08, 1.85, 0.05, fill=GREEN)

    add_text(s1, 0.72, 1.28, 7.5, 0.35,
             "SMART RAILWAY INFRASTRUCTURE  |  ENERGY & SUSTAINABILITY",
             size=10.5, color=GREEN_LT, bold=True)
    add_text(s1, 0.72, 1.72, 7.6, 1.15,
             "OCTOPUS", size=56, color=WHITE, bold=True)
    add_text(s1, 0.72, 2.86, 7.4, 0.85,
             "Intelligent Railway Traction Power Management\nand Energy Conservation System",
             size=21, color=RGBColor(0xD8, 0xE3, 0xEE), bold=False, line_spacing=1.2)

    # Tagline pill
    add_rect(s1, 0.72, 3.96, 4.95, 0.44, fill=RGBColor(0x11, 0x36, 0x26), line=GREEN_LT, line_w=1.0, rounded=True)
    add_text(s1, 0.88, 3.96, 4.65, 0.44,
             "Smarter Power.  Safer Railways.  Less Energy.",
             size=12.5, color=GREEN_LT, bold=True, anchor=MSO_ANCHOR.MIDDLE)

    # Left metadata grid (Theme, Category, Team Name, Problem ID)
    meta_rows = [
        ("THEME", "Smart Automation & Sustainable Railway Infrastructure"),
        ("CATEGORY", "Hardware + Software  (IoT  |  Control AI  |  3D WebGL)"),
        ("TEAM NAME", "[Enter Your Team Name Here]"),
        ("PROBLEM FOCUS", "Dynamic Traction Power Supply & Energy Conservation"),
    ]
    my = 4.86
    for lbl, val in meta_rows:
        add_text(s1, 0.72, my, 1.65, 0.34, lbl, size=9, color=RGBColor(0x94, 0xA8, 0xBD), bold=True, anchor=MSO_ANCHOR.MIDDLE)
        add_text(s1, 2.40, my, 5.8, 0.34, val, size=11.5, color=WHITE, bold=(lbl == "TEAM NAME"), anchor=MSO_ANCHOR.MIDDLE)
        add_rect(s1, 0.72, my + 0.36, 7.2, 0.008, fill=RGBColor(0x23, 0x41, 0x5E))
        my += 0.42

    # Right side executive stat cards
    add_text(s1, 9.15, 1.08, 3.6, 0.3, "EXECUTIVE SNAPSHOT", size=10, color=GREEN_LT, bold=True)
    stats = [
        ("99%+", "BG Network Electrified", "Standardised 25 kV AC (FY 2024â€“25)"),
        ("â‚¹32,378 Cr", "Annual Traction Spend", "Ministry of Railways / PIB disclosure*"),
        ("~â‚¹5,460", "Safe 12 V Prototype BOM", "ESP32 + INA219 + Hall/RFID + E-Stop"),
        ("SIL 0â€“2", "Target Control Layer", "Read-only overlay; SIL 4 stays intact"),
    ]
    sy = 1.56
    for big, title, sub in stats:
        add_rect(s1, 9.15, sy, 3.62, 1.12, fill=RGBColor(0x0B, 0x1F, 0x33), line=RGBColor(0x2B, 0x4C, 0x6F), line_w=0.9)
        add_rect(s1, 9.15, sy, 0.07, 1.12, fill=GREEN)
        add_text(s1, 9.40, sy + 0.13, 3.2, 0.46, big, size=24, color=WHITE, bold=True)
        add_text(s1, 9.40, sy + 0.58, 3.2, 0.25, title, size=10.5, color=GREEN_LT, bold=True)
        add_text(s1, 9.40, sy + 0.82, 3.2, 0.22, sub, size=8.5, color=RGBColor(0xB0, 0xC2, 0xD4))
        sy += 1.28

    add_text(s1, 9.15, 6.80, 3.65, 0.35,
             "*Includes residual diesel, fixed/demand charges & taxes.",
             size=7.6, color=RGBColor(0x94, 0xA8, 0xBD), italic=True)
    add_notes(s1, "Opening slide: Introduce Team Name, theme, and the FY25 Indian Railways scale (99%+ electrified, â‚¹32,378 Cr annual traction expenditure). Replace [Enter Your Team Name Here] before exporting to PDF.")

    # =========================================================================
    # SLIDE 2 â€” PROBLEM AT HAND, SOLUTION, KEY FEATURES
    # =========================================================================
    s2 = prs.slides.add_slide(blank)
    add_chrome(s2, 2, "Problem at Hand, Proposed Solution & Key Features",
               "Addressing avoidable traction power waste without compromising 25 kV safety or switchgear life")

    # 3 crisp equal columns
    cw, gap, top_y, ch = 3.92, 0.23, 1.18, 5.12
    x1, x2, x3 = 0.55, 0.55 + cw + gap, 0.55 + 2 * (cw + gap)

    # Col 1: Problem at Hand
    add_card(s2, x1, top_y, cw, ch, "1. Problem at Hand", accent=RED, badge="Root Cause", badge_bg=RED_BG, badge_fg=RED)
    add_bullets(s2, x1 + 0.18, top_y + 0.64, cw - 0.36, 3.3, [
        ("Always-ON Fixed Sections:", "Yards, sidings, loop lines, branch routes & night blocks remain energized with zero trains present."),
        ("Unabsorbed Regen Braking:", "IGBT locos recover 20â€“30% braking energy, yet waste excess as heat if no accelerating train is nearby."),
        ("Reactive Manual SCADA:", "Controllers lack automated arrival ETA, speed-scaled look-ahead, and tail-clearance awareness."),
        ("Hidden Leakage & Faults:", "Polluted wet insulators cause silent leakage loss and sudden flashover trips across 25 kV feeders."),
    ], size=10.3, bullet_color=RED, space_after=8)

    add_rect(s2, x1 + 0.18, top_y + 3.92, cw - 0.36, 1.0, fill=AMBER_BG, line=AMBER, line_w=0.8)
    add_text(s2, x1 + 0.30, top_y + 4.00, cw - 0.60, 0.24, "CRITICAL ENGINEERING TRUTH", size=8.3, color=AMBER, bold=True)
    add_text(s2, x1 + 0.30, top_y + 4.24, cw - 0.60, 0.62,
             "Pure mainline OHE charging loss is tiny (~2.8 W/20 km), and 5-min switching burns out a 10,000-op VCB in ~35 days. Smart targeting beats naive shutoff.",
             size=8.6, color=TEXT, line_spacing=1.18)

    # Col 2: Proposed Solution
    add_card(s2, x2, top_y, cw, ch, "2. Proposed Solution", accent=GREEN, badge="Core Idea", badge_bg=GREEN_BG, badge_fg=GREEN)
    add_bullets(s2, x2 + 0.18, top_y + 0.64, cw - 0.36, 3.3, [
        ("Auto Train-Position Control:", "Detects arrival & departure automatically via axle counters + RFID â€” zero manual clicking."),
        ("Speed-Adaptive Power Bubble:", "Express trains auto-energize 2 zones ahead; slower Freight trains energize 1 zone ahead."),
        ("Tail-Clearance Protection:", "Counts entry vs exit pulses (IN âˆ’ OUT = 0) so overhead power never drops mid-train."),
        ("Smart Deployment Scope:", "Isolates sustained-idle yards/sidings/branch lines; bridges same-phase zones for regen sharing."),
        ("Safety-First Overlay:", "Read-only data diode sits above existing traction SCADA â€” never overrides signalling or Kavach."),
    ], size=10.3, bullet_color=GREEN, space_after=7)

    add_rect(s2, x2 + 0.18, top_y + 3.92, cw - 0.36, 1.0, fill=GREEN_BG, line=GREEN, line_w=0.8)
    add_text(s2, x2 + 0.30, top_y + 4.00, cw - 0.60, 0.24, "WHY JUDGES CARE", size=8.3, color=GREEN, bold=True)
    add_text(s2, x2 + 0.30, top_y + 4.24, cw - 0.60, 0.62,
             "Delivers the exact ON-ahead / OFF-behind vision visibly on our 3-track night 3D prototype while staying 100% honest about real 25 kV physics & safety.",
             size=8.6, color=TEXT, line_spacing=1.18)

    # Col 3: Key Features
    add_card(s2, x3, top_y, cw, ch, "3. Key Features", accent=BLUE, badge="MVP Built", badge_bg=BLUE_BG, badge_fg=BLUE)
    feats = [
        ("Hands-Free Auto-Dispatch", "Zero-touch timetable simulation"),
        ("Multi-Train Zone Locking", "Blocks shutoff if Train 2 shares zone"),
        ("Station-Dwell Auto-Sleep", "Suppresses look-ahead while stopped"),
        ("Regen Sharing Detection", "Pairs braking + accelerating loads"),
        ("Watchdog Fail-Safe ON", "Comms loss locks mainline energized"),
        ("Hardwired E-Stop Cutoff", "Physical 0 V rail disconnect"),
        ("Live 3D WebGL Prototype", "3-track, 18-zone night mode + TSS/SSP"),
        ("Analytics & Audit Export", "Live kW chart, ROI calc, CSV & PDF"),
    ]
    fy = top_y + 0.64
    for title, sub in feats:
        add_rect(s2, x3 + 0.18, fy, 0.06, 0.44, fill=BLUE)
        add_text(s2, x3 + 0.32, fy - 0.01, cw - 0.52, 0.23, title, size=9.6, color=NAVY, bold=True)
        add_text(s2, x3 + 0.32, fy + 0.21, cw - 0.52, 0.21, sub, size=8.3, color=MUTED)
        fy += 0.53

    # Bottom takeaway strip
    add_rect(s2, 0.55, 6.46, 12.23, 0.48, fill=NAVY)
    add_text(s2, 0.78, 6.46, 11.75, 0.48,
             "Core Principle:   Detect Automatically   â†’   Energize Ahead Safely   â†’   Hold Until Last Coach Clears   â†’   Isolate Idle Sections / Share Regen   â†’   Fail-Safe ON",
             size=10.3, color=WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    add_notes(s2, "Highlight the engineering honesty box on Column 1 â€” judges appreciate teams that explain why pure mainline wire shutoff has limits, and how OCTOPUS targets real energy losses safely like an intelligent multi-arm power network.")

    # =========================================================================
    # SLIDE 3 â€” TECHNICAL APPROACH
    # =========================================================================
    s3 = prs.slides.add_slide(blank)
    add_chrome(s3, 3, "Technical Approach & System Architecture",
               "5-stage safety-isolated pipeline combining deterministic control rules, predictive ML, and offline 3D WebGL")

    # Top Strip: 5-Stage Vector Pipeline Diagram
    add_text(s3, 0.55, 1.09, 6.0, 0.24, "END-TO-END ARCHITECTURE & DATA FLOW", size=9.5, color=NAVY, bold=True)
    stages = [
        ("1. SENSING", "MSDAC Axle Counters\nKavach / RFID Tags\nTrack Circuits\n(Proto: 5Ã— Hall + RC522)", NAVY),
        ("2. DATA DIODE", "One-Way Hardware\nRead-Only Firewall\nProtects SIL 4\nVital Signalling", AMBER),
        ("3. EDGE & RULES", "Deterministic FSM\nTail Clearance (INâˆ’OUT)\nMulti-Train Lock\nVCB Cycle Cap", GREEN),
        ("4. AI / ML LAYER", "Arrival ETA Model\nSpeed Bubble Sizing\nRegen Pairing\nLeakage Anomaly", BLUE),
        ("5. SCADA / 3D UI", "TPC Approval Queue\nIEC 61850 / 104 RTU\nLive 3D WebGL Twin\nCSV / PDF Audit", TEAL),
    ]
    sw, sgap, sx0, sy0, sh = 2.22, 0.28, 0.55, 1.38, 1.48
    for idx, (st_title, st_body, st_col) in enumerate(stages):
        bx = sx0 + idx * (sw + sgap)
        add_rect(s3, bx, sy0, sw, sh, fill=WHITE, line=st_col, line_w=1.4, rounded=True)
        add_rect(s3, bx, sy0, sw, 0.36, fill=st_col)
        add_text(s3, bx, sy0, sw, 0.36, st_title, size=9.5, color=WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        add_text(s3, bx + 0.12, sy0 + 0.44, sw - 0.24, 0.96, st_body, size=8.8, color=TEXT, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, line_spacing=1.22)
        if idx < 4:
            arr = s3.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(bx + sw + 0.05), Inches(sy0 + 0.58), Inches(0.18), Inches(0.32))
            arr.fill.solid(); arr.fill.fore_color.rgb = OFF_GREY; arr.line.fill.background()

    # Middle-Left: Tech Stack Card (4 clean horizontal strips)
    add_card(s3, 0.55, 3.08, 5.95, 3.16, "Technology Stack Blueprint", accent=NAVY)
    stack_rows = [
        ("HARDWARE (12 V)", "ESP32 DevKit V1 Â· 5Ã— A3144 Hall Gates Â· RC522 RFID Â· 4Ã— INA219 IÂ²C Â· 4-Ch Opto Relay Â· 0.96\" OLED Â· Hardwired NC E-Stop", GREEN),
        ("BACKEND & COMMS", "Python REST / CSV Server (zero-dep) Â· WebSocket JSON (250 ms) Â· Field Target: IEC 61850 / 60870-5-104", BLUE),
        ("FRONTEND & 3D", "HTML5 / CSS3 / JS Â· Bundled Offline Three.js WebGL + OrbitControls Â· Live Canvas Power & ROI Charts", TEAL),
        ("AI vs RULES SPLIT", "Deterministic Rules = Safety, Locks, E-Stop Â· ML (LightGBM / Isolation Forest) = ETA, Regen & Leakage", AMBER),
    ]
    ry = 3.66
    for lbl, desc, col in stack_rows:
        add_rect(s3, 0.74, ry, 1.48, 0.52, fill=col, rounded=True)
        add_text(s3, 0.74, ry, 1.48, 0.52, lbl, size=8.0, color=WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        add_text(s3, 2.34, ry + 0.02, 3.98, 0.50, desc, size=8.8, color=TEXT, anchor=MSO_ANCHOR.MIDDLE, line_spacing=1.18)
        ry += 0.62

    # Middle-Right: Dynamic Moving Power Bubble Zone Visual Diagram
    add_card(s3, 6.72, 3.08, 6.06, 3.16, "Zone State Machine â€” Moving Power Bubble", accent=GREEN, badge="Working Demo", badge_bg=GREEN_BG, badge_fg=GREEN)
    # Draw 6 miniature overhead zones Z1-Z6
    zones_viz = [
        ("Z1", "OFF", OFF_GREY, False),
        ("Z2", "HOLD", AMBER, False),
        ("Z3", "ON (EXP)", GREEN, True),
        ("Z4", "PRE-ON", BLUE, False),
        ("Z5", "PRE-ON", BLUE, False),
        ("Z6", "OFF", OFF_GREY, False),
    ]
    zw, zgap, zx0, zy = 0.87, 0.08, 0.74 + 6.72 - 0.55, 4.02
    for i, (zlbl, zst, zcol, has_train) in enumerate(zones_viz):
        bx = 6.96 + i * (zw + zgap)
        # Contact wire bar
        add_rect(s3, bx, zy, zw, 0.10, fill=zcol)
        # Zone card
        add_rect(s3, bx, zy + 0.18, zw, 0.72, fill=BG, line=zcol, line_w=1.2)
        add_text(s3, bx, zy + 0.24, zw, 0.26, zlbl, size=9.5, color=NAVY, bold=True, align=PP_ALIGN.CENTER)
        add_text(s3, bx, zy + 0.52, zw, 0.28, zst, size=7.6, color=zcol, bold=True, align=PP_ALIGN.CENTER)
        # Axle gate dot on left edge
        if has_train:
            add_rect(s3, bx + 0.06, zy - 0.28, zw - 0.12, 0.22, fill=NAVY, rounded=True)
            add_text(s3, bx + 0.06, zy - 0.28, zw - 0.12, 0.22, "EXP â†’", size=7.2, color=WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        # Rail line
        add_rect(s3, bx, zy + 1.00, zw, 0.05, fill=NAVY)
    add_text(s3, 6.96, 5.20, 5.6, 0.26,
             "Fast Express = 2 Zones Ahead (Z4, Z5)  |  Heavy Freight = 1 Zone Ahead  |  Direction: L â†’ R",
             size=8.4, color=NAVY, bold=True, align=PP_ALIGN.CENTER)

    # State legend pills
    pills = [
        ("ON / LOCKED", GREEN), ("PRE-ON", BLUE), ("REGEN SHARE", TEAL),
        ("HOLD / FAIL-SAFE", AMBER), ("OFF (IDLE)", OFF_GREY), ("E-STOP 0V", RED),
    ]
    px = 6.96
    for ptxt, pcol in pills:
        pw = 0.89
        add_rect(s3, px, 5.56, pw, 0.26, fill=pcol, rounded=True)
        add_text(s3, px, 5.56, pw, 0.26, ptxt, size=6.3, color=WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        px += pw + 0.05
    add_text(s3, 6.96, 5.90, 5.6, 0.26,
             "3-Track / 18-Zone Night 3D Twin:  TSS + SSP-1/2 + SP Neutral  Â·  index.html  Â·  rail_save_ai.ino",
             size=7.9, color=MUTED, align=PP_ALIGN.CENTER)

    # Bottom strip
    add_rect(s3, 0.55, 6.46, 12.23, 0.48, fill=NAVY)
    add_text(s3, 0.78, 6.46, 11.75, 0.48,
             "Fail-Safe Rule:  On any sensor timeout or comms drop  â†’  Watchdog automatically forces ALL mainline sections ON  |  PTW padlocks override remote commands.",
             size=9.9, color=WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    add_notes(s3, "Walk judges left-to-right across the 5-stage pipeline. Emphasize the read-only data diode separating SIL 4 signalling from our SIL 0-2 advisory engine, then transition to the live 3D WebGL demo.")

    # =========================================================================
    # SLIDE 4 â€” TECHNICAL FEASIBILITY, ECONOMIC & OPERATIONAL VIABILITY
    # =========================================================================
    s4 = prs.slides.add_slide(blank)
    add_chrome(s4, 4, "Technical Feasibility, Economic & Operational Viability",
               "Honest assessment of buildability, 100 RKM pilot economics, implementation barriers, maintenance & safety")

    qw, qh, qgx, qgy = 5.98, 2.52, 0.27, 0.20
    qx1, qx2 = 0.55, 0.55 + qw + qgx
    qy1, qy2 = 1.16, 1.16 + qh + qgy

    # Q1: Technical Feasibility
    add_card(s4, qx1, qy1, qw, qh, "Technical Feasibility", accent=BLUE, badge="TRL 4â€“5 Ready", badge_bg=BLUE_BG, badge_fg=BLUE)
    add_bullets(s4, qx1 + 0.18, qy1 + 0.60, qw - 0.36, 1.82, [
        ("Existing Infrastructure:", "Reuses MSDAC axle counters, Kavach/RFID telemetry & IEC 61850 SCADA â€” no track reconstruction."),
        ("Working Bench Demo:", "Safe 12 V DC prototype built for ~â‚¹5,460 INR (ESP32, 4Ã— INA219, Hall/RFID, relay, OLED, NC E-Stop)."),
        ("Offline Software Twin:", "3-track, 18-zone night 3D WebGL simulation & Python REST backend run offline without internet."),
        ("Switchgear Limit Respected:", "Software enforces daily VCB-op budgets to preserve 10,000-op spring / 100k+ magnetic endurance."),
    ], size=9.6, bullet_color=BLUE, space_after=6)

    # Q2: Economic Feasibility (Compact Native Table!)
    add_card(s4, qx2, qy1, qw, qh, "Economic Feasibility (100 RKM Pilot*)", accent=GREEN, badge="Hypothetical*", badge_bg=AMBER_BG, badge_fg=AMBER)
    tbl_shape = s4.shapes.add_table(4, 5, Inches(qx2 + 0.16), Inches(qy1 + 0.62), Inches(qw - 0.32), Inches(1.26))
    tbl = tbl_shape.table
    col_widths = [1.34, 0.85, 1.12, 1.18, 1.15]
    for ci, w_in in enumerate(col_widths):
        tbl.columns[ci].width = Inches(w_in)
    headers = ["Scenario", "Saving %", "Gross / yr", "Net / yr", "Payback / 5y"]
    rows_data = [
        ["Conservative", "0.5%", "â‚¹16.25 L", "âˆ’â‚¹1.75 L", "No payback"],
        ["Moderate (Rec.)", "1.8%", "â‚¹70.50 L", "â‚¹48.50 L", "3.7 yr | +34.7%"],
        ["Best-Case", "3.5%", "â‚¹1.34 Cr", "â‚¹1.06 Cr", "2.5 yr | +103%"],
    ]
    for ci, htxt in enumerate(headers):
        cell = tbl.cell(0, ci)
        cell.fill.solid(); cell.fill.fore_color.rgb = NAVY
        p = cell.text_frame.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
        r = p.add_run(); r.text = htxt; r.font.name = FONT; r.font.size = Pt(8.2); r.font.bold = True; r.font.color.rgb = WHITE
    for ri, rdata in enumerate(rows_data, start=1):
        bg_c = GREEN_BG if ri == 2 else (WHITE if ri % 2 == 1 else BG)
        for ci, val in enumerate(rdata):
            cell = tbl.cell(ri, ci)
            cell.fill.solid(); cell.fill.fore_color.rgb = bg_c
            p = cell.text_frame.paragraphs[0]; p.alignment = PP_ALIGN.LEFT if ci == 0 else PP_ALIGN.CENTER
            r = p.add_run(); r.text = val; r.font.name = FONT; r.font.size = Pt(8.3)
            r.font.bold = (ri == 2 or ci == 0)
            r.font.color.rgb = RED if (ri == 1 and ci >= 3) else (GREEN if (ri >= 2 and ci >= 3) else TEXT)

    add_text(s4, qx2 + 0.18, qy1 + 1.98, qw - 0.36, 0.44,
             "*Baseline: 50 GWh/yr @ â‚¹6.50/kWh. CapEx â‚¹1.2â€“2.6 Cr; OpEx â‚¹18â€“28 L/yr (excl. WESS batteries).\nRevenue: SaaS subscription Â· Paid 6-mo audit Â· OEM SCADA licensing Â· ESCO (15â€“30%) Â· AMC.",
             size=7.9, color=MUTED, line_spacing=1.2)

    # Q3: Implementation Viability
    add_card(s4, qx1, qy2, qw, qh, "Implementation Viability & Rollout", accent=TEAL, badge="Phased", badge_bg=BG, badge_fg=TEAL)
    phases = [
        ("P0  NOW", "12 V Bench Demo + 3D WebGL Twin (~â‚¹5.5k)", GREEN),
        ("P1  6â€“12 mo", "Read-Only Shadow Mode Audit (Zero Train Risk)", BLUE),
        ("P2  12â€“24 mo", "Controlled Yard / Depot / Captive Siding Pilot", TEAL),
        ("P3  24â€“48 mo", "EN 5012x + RDSO Audit â†’ Metro / Zone Scale-Out", NAVY),
    ]
    py = qy2 + 0.62
    for tag, desc, col in phases:
        add_rect(s4, qx1 + 0.18, py, 1.05, 0.33, fill=col, rounded=True)
        add_text(s4, qx1 + 0.18, py, 1.05, 0.33, tag, size=7.8, color=WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        add_text(s4, qx1 + 1.34, py, qw - 1.54, 0.33, desc, size=9.1, color=TEXT, anchor=MSO_ANCHOR.MIDDLE)
        py += 0.40
    add_text(s4, qx1 + 0.18, qy2 + 2.22, qw - 0.36, 0.24,
             "Key Barriers: GeM/IREPS tender cycles Â· legacy RTU protocols Â· EMC shielding Â· organizational sign-off.",
             size=7.9, color=MUTED, italic=True)

    # Q4: Maintenance & Safety
    add_card(s4, qx2, qy2, qw, qh, "Maintenance & Operational Safety", accent=AMBER, badge="EN 5012x", badge_bg=AMBER_BG, badge_fg=AMBER)
    add_bullets(s4, qx2 + 0.18, qy2 + 0.60, qw - 0.36, 1.82, [
        ("No Unsafe Hardware:", "Never controls real 25 kV lines with hobby relays â€” only RDSO-approved VCBs/isolators via SCADA."),
        ("Standards Pathway:", "CENELEC EN 50126 (RAMS), EN 50128 (Software), EN 50129 (Hardware) â€” advisory kept SIL 0â€“2."),
        ("Fail-Safe & PTW Locks:", "Comms/sensor loss holds mainline ON; physical Permit-to-Work padlocks protect track workers."),
        ("Preventive Maintenance:", "Weather-adjusted leakage baselines flag polluted insulators early, preventing costly flashovers."),
    ], size=9.6, bullet_color=AMBER, space_after=6)

    # Bottom bar
    add_rect(s4, 0.55, 6.56, 12.23, 0.38, fill=NAVY)
    add_text(s4, 0.78, 6.56, 11.75, 0.38,
             "First Commercial Target:  Private captive sidings, ports & urban metros (faster procurement, higher regen density) before Zonal Railway tenders.",
             size=9.5, color=WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    add_notes(s4, "Showing a negative-ROI Conservative scenario builds massive credibility with senior judges â€” it proves we did real engineering math and know exactly which corridors (high-stop metros, yards, heavy sidings) pay back first.")

    # =========================================================================
    # SLIDE 5 â€” ENVIRONMENTAL VIABILITY & IMPACT
    # =========================================================================
    s5 = prs.slides.add_slide(blank)
    add_chrome(s5, 5, "Environmental Viability & Sustainability Impact",
               "Supporting Indian Railways' Mission Net Zero Carbon Emitter (2030) with low-CapEx operational optimization")

    # Left card: Native Editable PowerPoint Column Chart â€” CO2 Avoided
    add_card(s5, 0.55, 1.18, 6.25, 4.92, "Projected Annual COâ‚‚ Avoided per 100 RKM*", accent=GREEN, badge="Native Chart", badge_bg=GREEN_BG, badge_fg=GREEN)
    chart_data = CategoryChartData()
    chart_data.categories = ["Conservative\n(0.5% saved)", "Moderate\n(1.8% saved)", "Best-Case\n(3.5% saved)"]
    chart_data.add_series("Tonnes COâ‚‚ / Year", (180, 648, 1260))

    cframe = s5.shapes.add_chart(
        XL_CHART_TYPE.COLUMN_CLUSTERED, Inches(0.82), Inches(1.82), Inches(5.72), Inches(3.55), chart_data
    )
    chart = cframe.chart
    chart.has_legend = False
    chart.has_title = False
    plot = chart.plots[0]
    plot.gap_width = 75
    series = plot.series[0]
    bar_colors = [OFF_GREY, GREEN, TEAL]
    for idx, clr in enumerate(bar_colors):
        pt = series.points[idx]
        pt.format.fill.solid()
        pt.format.fill.fore_color.rgb = clr
    plot.has_data_labels = True
    dl = plot.data_labels
    dl.position = XL_LABEL_POSITION.OUTSIDE_END
    dl.number_format = '#,##0" t"'
    dl.font.name = FONT; dl.font.size = Pt(11); dl.font.bold = True; dl.font.color.rgb = NAVY

    va = chart.value_axis
    va.maximum_scale = 1500
    va.minimum_scale = 0
    va.major_unit = 300
    va.has_major_gridlines = True
    va.major_gridlines.format.line.color.rgb = LIGHT_LINE
    va.tick_labels.font.name = FONT; va.tick_labels.font.size = Pt(9); va.tick_labels.font.color.rgb = MUTED
    ca = chart.category_axis
    ca.tick_labels.font.name = FONT; ca.tick_labels.font.size = Pt(9.5); ca.tick_labels.font.bold = True; ca.tick_labels.font.color.rgb = TEXT

    add_text(s5, 0.82, 5.46, 5.72, 0.50,
             "*Hypothetical estimates using 50 GWh/yr double-track corridor baseline & illustrative 0.72 kg COâ‚‚/kWh Indian grid factor.\nModerate scenario saves ~900,000 kWh/yr (â‰ˆ annual electricity use of ~600â€“750 average urban homes).",
             size=8.0, color=MUTED, italic=True, line_spacing=1.2)

    # Right side: 4 Crisp Environmental Viability Pillar Cards
    ep_items = [
        ("Net Zero 2030 Alignment", GREEN,
         "Directly advances Indian Railways' 2030 Net-Zero target by cutting avoidable standby and unabsorbed braking energy across electrified routes."),
        ("Peak Grid & Thermal Relief", BLUE,
         "Coordinating regenerative braking + 15-min peak demand reduces utility peak-load stress and lowers transformer winding heat losses."),
        ("Flashover & Hazard Mitigation", AMBER,
         "Early detection of wet/polluted insulator leakage currents curbs 25 kV arcing, trackside fire hazards, and disruptive feeder trips."),
        ("Low Embodied Carbon & E-Waste", TEAL,
         "Software-first overlay reuses existing substations and caps VCB switching cycles â€” avoiding heavy premature copper/steel equipment turnover."),
    ]
    ey = 1.18
    for title, col, desc in ep_items:
        add_rect(s5, 7.05, ey, 5.73, 1.10, fill=WHITE, line=BORDER, line_w=0.8)
        add_rect(s5, 7.05, ey, 0.08, 1.10, fill=col)
        add_text(s5, 7.30, ey + 0.14, 5.25, 0.28, title, size=12, color=NAVY, bold=True)
        add_text(s5, 7.30, ey + 0.44, 5.25, 0.56, desc, size=9.6, color=MUTED, line_spacing=1.2)
        ey += 1.27

    # Bottom honest attribution bar
    add_rect(s5, 0.55, 6.32, 12.23, 0.60, fill=GREEN_BG, line=GREEN, line_w=0.9)
    add_text(s5, 0.80, 6.32, 11.73, 0.60,
             "NO DOUBLE-COUNTING:   OCTOPUS measures strictly incremental additional savings ON TOP OF existing practices â€” Head-On Generation (HOG, â‚¹170.7 Cr saved by Central Railway in FY25), 3-phase IGBT regen, 2Ã—25 kV AT feeding & solar/wind open-access PPAs.",
             size=9.5, color=NAVY, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, line_spacing=1.18)
    add_notes(s5, "Native editable PowerPoint chart showing annual COâ‚‚ avoided per 100 RKM. Reiterate clearly that these are hypothetical scenario bounds pending a 6-month Shadow-Mode pilot.")

    # =========================================================================
    # SLIDE 6 â€” RESEARCH & REFERENCE LINKS
    # =========================================================================
    s6 = prs.slides.add_slide(blank)
    add_chrome(s6, 6, "Research & Reference Links",
               "Verified Indian Railways baseline data, RDSO specifications, safety standards & global prior art")

    # 2 clean executive bibliography cards
    add_card(s6, 0.55, 1.20, 5.98, 4.90, "Official Data, Standards & Specifications", accent=NAVY)
    refs_left = [
        ("Ministry of Railways / Press Information Bureau (PIB)",
         "FY 2024â€“25 traction energy spend (â‚¹32,378 Cr) & >99% BG electrification",
         "https://pib.gov.in/"),
        ("CEIC / National Electricity Utility Series",
         "Indian Railways annual electricity consumption (~33.92 B â†’ 34.50 B kWh)",
         "https://www.ceicdata.com/"),
        ("Times of India â€” Central Railway HOG Report",
         "â‚¹170.7 Cr saved in FY 2024â€“25 at 86.71% Head-On Generation operation",
         "https://timesofindia.indiatimes.com/"),
        ("RDSO Spec ETI/PSI/118 & TRNPWR/3201",
         "21.6 MVA, 132/27 kV transformer losses: â‰¤ 9.0 kW no-load, â‰¤ 85.0 kW load",
         "https://rdso.indianrailways.gov.in/"),
        ("RDSO Spec TI/SPC/PSI/LVCBIN/0120 & IEC 62271-100",
         "25 kV AC VCB endurance: ~10,000 spring ops / 100,000+ magnetic ops",
         "https://webstore.iec.ch/"),
    ]
    add_ref_list(s6, 0.74, 1.78, 5.60, refs_left)

    add_card(s6, 6.80, 1.20, 5.98, 4.90, "Safety, Global Benchmarks & Prototype Sources", accent=BLUE)
    refs_right = [
        ("CENELEC EN 50126 / 50128 / 50129 (IEC 62278â€“62425)",
         "Railway RAMS lifecycle, safety-critical software & hardware integrity (SIL 0â€“4)",
         "https://www.tuvsud.com/"),
        ("DFCCIL â€” 2Ã—25 kV Auto-Transformer Feeding",
         "High-density corridor 50 kV transmission halving current & 4Ã— lower IÂ²R loss",
         "https://dfccil.com/"),
        ("Global Automatic Neutral Section Benchmarks",
         "Japan Shinkansen changeover Â· China CTCS-3/ATO Â· Europe ETCS/APC balises",
         "https://www.jica.go.jp/"),
        ("Robu.in â€” Indian Electronics Market Pricing",
         "ESP32 DevKit V1 (~â‚¹390), RC522 RFID (~â‚¹75), INA219 sensor (~â‚¹100)",
         "https://robu.in/"),
        ("User-Submitted PPT Format Reference",
         "Instagram SIH-style 6-slide structure reference (cited for traceability)",
         "https://www.instagram.com/p/DcfPo3Oj8sx/?img_index=5&evlk=cjJoaGdsNjdtdnQ0"),
    ]
    add_ref_list(s6, 6.99, 1.78, 5.60, refs_right)

    # Bottom Closing Banner
    add_rect(s6, 0.55, 6.26, 12.23, 0.68, fill=NAVY)
    add_rect(s6, 0.55, 6.26, 0.10, 0.68, fill=GREEN)
    add_text(s6, 0.85, 6.32, 6.8, 0.56,
             "OCTOPUS   â€”   Smarter Power.  Safer Railways.  Less Energy.",
             size=14, color=WHITE, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    add_text(s6, 7.65, 6.32, 4.90, 0.56,
             "Thank You  |  Live 3D Demo Ready (Offline WebGL)\nindex.html  Â·  rail_save_ai.ino  Â·  rail_save_server.py",
             size=9.5, color=GREEN_LT, bold=True, align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE)
    add_notes(s6, "Closing & References slide. All hyperlinks are clickable inside PowerPoint and exported PDF. Open the live offline 3D prototype (index.html) right after this slide for Q&A!")

    prs.save(str(out_path))
    print(f"SAVED: {out_path} ({out_path.stat().st_size:,} bytes, {len(prs.slides)} slides)")


def add_ref_list(slide, x, y, w, refs):
    cy = y
    for title, desc, url in refs:
        add_rect(slide, x, cy + 0.04, 0.055, 0.62, fill=BLUE if "http" in url else NAVY)
        tb = slide.shapes.add_textbox(Inches(x + 0.14), Inches(cy), Inches(w - 0.16), Inches(0.74))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0.01)
        p1 = tf.paragraphs[0]
        p1.space_after = Pt(1)
        r1 = p1.add_run()
        r1.text = title
        r1.font.name = FONT; r1.font.size = Pt(9.6); r1.font.bold = True; r1.font.color.rgb = NAVY

        p2 = tf.add_paragraph()
        p2.space_after = Pt(1)
        r2 = p2.add_run()
        r2.text = desc
        r2.font.name = FONT; r2.font.size = Pt(8.5); r2.font.color.rgb = MUTED

        p3 = tf.add_paragraph()
        r3 = p3.add_run()
        r3.text = url
        r3.hyperlink.address = url
        r3.font.name = FONT; r3.font.size = Pt(7.9); r3.font.color.rgb = BLUE
        cy += 0.84


if __name__ == "__main__":
    out = Path(__file__).resolve().parent / "OCTOPUS_6_Slide_Executive_Deck.pptx"
    build_deck(out)
