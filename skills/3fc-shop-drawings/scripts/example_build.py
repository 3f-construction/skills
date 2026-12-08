"""Worked example: a two-sheet submittal. Copy this as the starting point for a new set.

    PREVIEW=1 python3 example_build.py example.dxf && python3 preview.py example.dxf chk
    python3 example_build.py example.dxf        # release build (Arial), then publish with CADCraft
"""
import sys
from shopdraw import Doc, View, fmt

doc = Doc(project='EXAMPLE PROJECT - 123 W. MAIN ST', city='CHICAGO, ILLINOIS',
          ref='REF: A201, S101', title='WOOD BLOCKING SHOP DRAWINGS', subtitle2='LEVEL 2 CORRIDOR',
          prefix='WB', date='12/08/2026', rev='REV 0')

# ---------------------------------------------------------------- sheet 1: notes, schedule, items
sh = doc.sheet('GENERAL NOTES AND SCHEDULE')
sh.heading('WOOD BLOCKING SHOP DRAWINGS - LEVEL 2 CORRIDOR',
           'REF: ARCHITECTURAL A201 (11-06-26); STRUCTURAL S101 (REV 2)')
sh.notes('GENERAL NOTES', [
    '1. SCOPE: FIRE-RETARDANT-TREATED WOOD BLOCKING IN STEEL STUD PARTITIONS FOR WALL-HUNG ITEMS ON LEVEL 2.',
    '2. FIELD VERIFY ALL DIMENSIONS BEFORE CUTTING. DIMENSIONS ARE TO FINISHED FACES UNLESS NOTED.',
    '3. DO NOT FABRICATE UNTIL THIS SUBMITTAL IS RETURNED REVIEWED BY THE ARCHITECT.'], 0.65, 9.6, 5.2)
sh.text('BLOCKING SCHEDULE', 6.1, 9.6, 0.1, style='3FC-B')
sh.table(6.1, 9.5, [1.0, 2.6, 1.6, 1.6],
         [['MARK', 'ITEM SUPPORTED', 'BLOCKING', 'CENTERLINE A.F.F.'],
          ['BL-1', 'HANDRAIL BRACKETS', '2x6 FRT', fmt(34)],
          ['BL-2', 'WALL CABINETS', '2x8 FRT', fmt(84)]])
# open questions for the design team go in the red cloud, numbered C1, C2, ...
sh.response_items(['C1. A201 DOES NOT GIVE THE CABINET MOUNTING HEIGHT. 7\'-0" TO CENTERLINE OF BLOCKING IS ASSUMED. CONFIRM.'])
sh.review_box()

# ---------------------------------------------------------------- sheet 2: a detail at 1 1/2" = 1'-0"
sh = doc.sheet('BLOCKING DETAILS')
v = View(doc, sh.i, ox=3.0, oy=2.6, scale=1 / 8.0)        # real inches -> paper inches
v.fill([(-4.25, 0), (-3.625, 0), (-3.625, 48), (-4.25, 48)], 215)   # gyp. bd. each side
v.fill([(-0.625, 0), (0, 0), (0, 48), (-0.625, 48)], 215)
v.rect(-4.25, 0, 0, 48, '3F-HEAVY')
v.line((-3.625, 0), (-3.625, 48), '3F-OBJ'); v.line((-0.625, 0), (-0.625, 48), '3F-OBJ')
v.rect(-3.625, 31.25, -0.625, 36.75, '3F-CUT', cross=True)         # the blocking, cut
v.circle((2.25, 35.25), 0.75, '3F-KEY')                             # the item the detail is about
v.line((-9, 0), (10, 0), '3F-HEAVY')
v.hatch([(-9, -4), (10, -4), (10, 0), (-9, 0)], 'ANSI31', 0.5)
v.dim((6, 0), (6, 34), 0.1, fmt(34) + ' TO CL OF BLOCKING', ext=False)
v.line((0.5, 34), (7, 34), '3F-CL')
v.leader((-2.1, 34), 'BL-1: 2x6 FRT BLOCKING,\n(2) #10 SCREWS EACH END\nINTO STUD', 2.6, -0.9)
v.leader((2.9, 35.7), '1 1/2" DIA. HANDRAIL', 1.6, 0.4)
v.leader((-2.1, 12), '3 5/8" 20 GA. STEEL STUDS\n@ 16" O.C. + 5/8" GYP. BD.', 2.6, 0.3)
sh.title(1, 'BLOCKING AT HANDRAIL (BL-1)', '1 1/2" = 1\'-0"', 0.75, 1.75, 3.6)

print(doc.save(sys.argv[1] if len(sys.argv) > 1 else 'example.dxf'))
