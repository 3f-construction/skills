"""Regenerate the DXF behind assets/3FC-Shop-Drawing-Template.dwg (maintenance only).

    python3 make_template.py template.dxf
Then in CADCraft: open it, make the SD-1 layout per references/cadcraft.md, and
saveas 3FC-Shop-Drawing-Template.dwg.
"""
import sys
from shopdraw import Doc, LAYERS, Sheet

USE = {'3F-HEAVY': 'WALLS AND STRUCTURE CUT IN PLAN OR SECTION', '3F-CUT': 'OTHER CUT MATERIAL',
       '3F-MED': 'FRAMING AND MEMBERS IN ELEVATION', '3F-OBJ': 'OBJECT LINES', '3F-LIGHT': 'BEYOND / BACKGROUND / MINOR',
       '3F-HID': 'HIDDEN, BELOW OR ABOVE', '3F-CL': 'CENTERLINES, WALKLINES, GRID', '3F-KEY': 'THE ITEM THE DRAWING IS ABOUT',
       '3F-KEY-HID': 'KEY ITEM, HIDDEN', '3F-EXIST': 'EXISTING CONSTRUCTION', '3F-DIM': 'DIMENSIONS', '3F-TEXT': 'NOTES, LEADERS, TITLES',
       '3F-HATCH': 'FILLS AND HATCHES', '3F-FLAG': 'ITEMS FOR A/E RESPONSE, REVISION NOTES', '3F-NPLT': 'REFERENCE ONLY - DOES NOT PLOT'}
doc = Doc()
sh = doc.sheet('SUBTITLE')
# guide below the sheet, outside every layout viewport
g = dict(layer='3F-NPLT')
sh.text('3F CONSTRUCTION SHOP DRAWING TEMPLATE - 11x17 (ANSI B) LANDSCAPE', 0.5, -0.6, 0.14, style='3FC-B', **g)
y = -0.95
for ln in ['DRAW AT PAPER SCALE IN MODEL SPACE: 1 UNIT = 1 INCH ON THE SHEET. SHEET 1 IS AT 0,0; EACH FURTHER SHEET IS 20 UNITS TO THE RIGHT (20,0  40,0 ...).',
           'DRAWING AREA: X 0.5 TO 16.5, Y 1.4 TO 10.2. SCALE GEOMETRY BY THE VIEW SCALE (3/4" = 1\'-0" IS 1/16; 1/2" IS 1/24; 1 1/2" IS 1/8; 3" IS 1/4).',
           'TEXT: STYLE 3FC (ARIAL) AND 3FC-B (ARIAL BOLD). NOTES 0.066 - 0.075, DIMENSIONS 0.08, DETAIL TITLES 0.12 BOLD, SHEET HEADINGS 0.10 - 0.16 BOLD. ALL CAPS.',
           'ONE LAYOUT PER SHEET, NAMED BY SHEET NUMBER: ANSI B LANDSCAPE, 1:1, ONE LOCKED VIEWPORT ON DEFPOINTS. COPY LAYOUT SD-1 AND RE-CENTER THE VIEWPORT.',
           'TITLE BLOCK: BLOCK 3FC-TB-11x17, INSERTED AT THE SHEET ORIGIN. FILL EVERY ATTRIBUTE. STATUS IS THE RED BANNER AT THE TOP RIGHT.']:
    sh.text(ln, 0.5, y, 0.075, **g); y -= 0.16
y -= 0.1
sh.text('LAYERS', 0.5, y, 0.1, style='3FC-B', **g); y -= 0.22
for name, (color, lw, lt) in LAYERS.items():
    doc.m.add_line((0.5, y + 0.03), (2.4, y + 0.03), dxfattribs=dict(layer=name))
    sh.text(name, 2.6, y, 0.075, style='3FC-B', **g)
    sh.text('%.2f mm   %s' % (lw / 100.0, USE[name]), 4.0, y, 0.075, **g)
    y -= 0.18
print(doc.save(sys.argv[1]))
