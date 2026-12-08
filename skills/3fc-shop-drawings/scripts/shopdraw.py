"""3F Construction shop drawing library (ezdxf).

Writes a DXF with every sheet drawn at PAPER scale in model space: 1 unit = 1 inch on an
11x17 sheet. Sheet n (0-based) occupies x = n*20 .. n*20+17, y = 0 .. 11. The title block
border runs 0.375 .. 16.625 by 0.375 .. 10.625 and the title strip is below y = 1.26, so the
drawing area is x 0.5..16.5, y 1.4..10.2 (the status banner sits at y = 10.43, right side).

    doc = Doc(project='401 W. ONTARIO ST - ADAPTIVE REUSE', city='CHICAGO, ILLINOIS',
              ref='REF: A100, S201', title='WOOD STAIR SHOP DRAWINGS', prefix='WS',
              date='12/08/2026', rev='REV 0')
    sh = doc.sheet('GENERAL NOTES')            # sheet 0 -> WS-1
    v = View(doc, sh.i, ox=2.0, oy=3.0, scale=1/16)   # 3/4" = 1'-0"
    v.rect(0, 0, 96, 4.75, '3F-HEAVY', fill=215); v.dim((0, 0), (96, 0), -0.3)
    doc.save('out.dxf')                        # title blocks are added here

View  : geometry in real inches, annotation sizes in paper inches.
Sheet : everything in paper inches (notes, tables, detail titles, clouds).
"""
import math, os, ezdxf
from ezdxf.enums import TextEntityAlignment as TA

SHEET_DX = 20.0
TB_BLOCK = '3FC-TB-11x17'
TB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', '3FC-TB-11x17.dxf')
STATUS_REVIEW = 'SHOP DRAWING - FOR ARCHITECT / ENGINEER REVIEW - NOT FOR CONSTRUCTION UNTIL APPROVED'

# name: (color, lineweight in 1/100 mm, linetype)
LAYERS = {
    '3F-HEAVY':   (7, 50, None),    # walls and structure cut in plan or section
    '3F-CUT':     (7, 40, None),    # other cut material
    '3F-MED':     (7, 30, None),    # framing and members in elevation
    '3F-OBJ':     (7, 25, None),    # object lines
    '3F-LIGHT':   (8, 13, None),    # beyond, background, minor lines
    '3F-HID':     (8, 13, 'HID'),   # hidden or below/above
    '3F-CL':      (5, 13, 'CL'),    # centerlines, walklines, grid
    '3F-KEY':     (5, 35, None),    # the item the drawing is about (blue)
    '3F-KEY-HID': (5, 25, 'HID'),
    '3F-EXIST':   (8, 25, None),    # existing construction
    '3F-DIM':     (7, 13, None),
    '3F-TEXT':    (7, 18, None),
    '3F-HATCH':   (253, 0, None),
    '3F-FLAG':    (1, 25, None),    # red: items for A/E response, revision notes, clouds
    '3F-NPLT':    (9, 13, None),    # reference only, does not plot
}

def fmt(v, feet=True):
    """inches -> architectural string to 1/16"."""
    neg = v < 0; v = abs(v)
    n16 = round(v * 16)
    ft = n16 // (12 * 16) if feet else 0
    rem = n16 - ft * 12 * 16
    inch = rem // 16; fr = rem % 16
    frs = ''
    if fr:
        g = math.gcd(fr, 16); frs = f'{fr//g}/{16//g}'
    if feet and ft:
        s = f"{ft}'-{inch}" + (f' {frs}' if frs else '') + '"'
    else:
        tot = inch + ft * 12
        s = (f'{tot} {frs}' if tot and frs else (frs if frs else f'{tot}')) + '"'
    return ('-' if neg else '') + s

class Doc:
    """One drawing file. Title block attributes common to all sheets are given here."""
    def __init__(self, project='PROJECT NAME', city='CITY, STATE', ref='REF:', title='DRAWING TITLE',
                 subtitle2=' ', prefix='SD', date='MM/DD/YYYY', rev='REV 0', scale='AS NOTED',
                 drawn_by='3FC', status=STATUS_REVIEW):
        d = ezdxf.new('R2010', setup=False)
        d.units = 1
        d.header['$INSUNITS'] = 1
        d.header['$LTSCALE'] = 1.0
        d.header['$MEASUREMENT'] = 0
        pv = os.environ.get('PREVIEW')   # local preview: metric-compatible stand-ins for Arial
        d.styles.add('3FC', font='LiberationSans-Regular.ttf' if pv else 'Arial')
        d.styles.add('3FC-B', font='LiberationSans-Bold.ttf' if pv else 'Arial Bold')
        d.linetypes.add('HID', pattern=[0.09, 0.06, -0.03], description='Hidden')
        d.linetypes.add('CL', pattern=[0.42, 0.28, -0.04, 0.06, -0.04], description='Center')
        d.linetypes.add('PH', pattern=[0.5, 0.3, -0.04, 0.04, -0.04, 0.04, -0.04], description='Phantom')
        for name, (color, lw, lt) in LAYERS.items():
            kw = dict(color=color, lineweight=lw)
            if lt: kw['linetype'] = lt
            lay = d.layers.add(name, **kw)
            if name == '3F-NPLT': lay.dxf.plot = 0
        self.d = d; self.m = d.modelspace()
        self.common = dict(PROJECT_NAME=project, PROJECT_CITY=city, PROJECT_REF=ref, DWG_TITLE=title,
                           DWG_SUBTITLE2=subtitle2, DRAWN_BY=drawn_by, DATE=date, SCALE=scale, REV=rev,
                           STATUS=status)
        self.prefix = prefix; self.sheets = []
        self._titleblock_def()

    def _titleblock_def(self):
        """Copy the 3FC title block (assets/3FC-TB-11x17.dxf) into this file as a block."""
        src = ezdxf.readfile(TB_FILE)
        for lay in src.layers:
            n = lay.dxf.name
            if n.startswith('TB-') and n not in self.d.layers:
                self.d.layers.add(n, color=lay.dxf.color, lineweight=lay.dxf.lineweight)
        blk = self.d.blocks.new(TB_BLOCK)
        neutral = {'PROJECT_NAME': 'PROJECT NAME', 'PROJECT_CITY': 'CITY, STATE'}
        for e in src.modelspace():
            c = e.copy()
            if c.dxftype() == 'ATTDEF' and c.dxf.tag in neutral:
                c.dxf.text = neutral[c.dxf.tag]
            blk.add_foreign_entity(c, copy=False)

    def sheet(self, subtitle, number=None, **attribs):
        """Add the next sheet. subtitle = second title line; attribs override any title block
        attribute for this sheet only (e.g. SCALE='3/4" = 1\'-0"')."""
        sh = Sheet(self, len(self.sheets))
        sh.attribs = dict(DWG_SUBTITLE=subtitle, **attribs)
        sh.number = number or '%s-%d' % (self.prefix, len(self.sheets) + 1)
        self.sheets.append(sh)
        return sh

    def save(self, path, layouts=True):
        """Insert a title block on every sheet, send hatches to the back, add one paper-space
        layout per sheet (named by sheet number, 11x17 landscape, 1:1, locked viewport), write the DXF."""
        n = len(self.sheets)
        for sh in self.sheets:
            vals = dict(self.common); vals.update(sh.attribs)
            vals['SHEET_NO'] = sh.number; vals['SHEET_OF'] = '%d OF %d' % (sh.i + 1, n)
            ref = self.m.add_blockref(TB_BLOCK, (sh.sx, 0), dxfattribs=dict(layer='0'))
            ref.add_auto_attribs(vals)
        ents = self.m.entity_space.entities
        ents.sort(key=lambda e: 0 if e.dxftype() == 'HATCH' else 1)
        if layouts:
            if 'Defpoints' not in self.d.layers:
                self.d.layers.add('Defpoints', color=7).dxf.plot = 0
            old = [lay.name for lay in self.d.layouts if lay.name != 'Model']
            for sh in self.sheets:
                lay = self.d.layouts.new(sh.number)
                lay.page_setup(size=(17, 11), margins=(0, 0, 0, 0), units='inch', scale=(1, 1),
                               name='ANSI_B_(17.00_x_11.00_Inches)', device='DWG To PDF.pc3')
                vp = lay.add_viewport(center=(8.5, 5.5), size=(17, 11),
                                      view_center_point=(sh.sx + 8.5, 5.5), view_height=11)
                vp.dxf.layer = 'Defpoints'
                vp.dxf.flags = vp.dxf.flags | 16384      # display locked
            for name in old:
                self.d.layouts.delete(name)
        self.d.saveas(path)
        return [sh.number for sh in self.sheets]

class View:
    """Maps real inches (x,y) to paper inches on a sheet."""
    def __init__(self, doc, sheet, ox, oy, scale, mirror=False):
        self.doc = doc; self.m = doc.m
        self.sx = sheet * SHEET_DX; self.ox = ox; self.oy = oy
        self.s = scale; self.mir = -1 if mirror else 1
    def p(self, x, y):
        return (self.sx + self.ox + self.mir * x * self.s, self.oy + y * self.s)
    # --- primitives in real coordinates
    def line(self, a, b, layer='3F-OBJ', **kw):
        return self.m.add_line(self.p(*a), self.p(*b), dxfattribs=dict(layer=layer, **kw))
    def pl(self, pts, layer='3F-OBJ', close=False, **kw):
        return self.m.add_lwpolyline([self.p(*q) for q in pts], close=close, dxfattribs=dict(layer=layer, **kw))
    def rect(self, x0, y0, x1, y1, layer='3F-OBJ', fill=None, cross=False, **kw):
        pts = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        if fill is not None: self.fill(pts, fill)
        e = self.pl(pts, layer, close=True, **kw)
        if cross:
            self.line((x0, y0), (x1, y1), '3F-LIGHT'); self.line((x0, y1), (x1, y0), '3F-LIGHT')
        return e
    def fill(self, pts, gray=225):
        h = self.m.add_hatch(dxfattribs=dict(layer='3F-HATCH'))
        h.rgb = (gray, gray, gray)
        h.paths.add_polyline_path([self.p(*q) for q in pts], is_closed=True)
        return h
    def hatch(self, pts, pattern='ANSI31', scale=0.5, angle=0):
        h = self.m.add_hatch(dxfattribs=dict(layer='3F-HATCH', color=8))
        h.set_pattern_fill(pattern, scale=scale, angle=angle)
        h.paths.add_polyline_path([self.p(*q) for q in pts], is_closed=True)
        return h
    def circle(self, c, r, layer='3F-OBJ', **kw):
        return self.m.add_circle(self.p(*c), r * self.s, dxfattribs=dict(layer=layer, **kw))
    def arc(self, c, r, a0, a1, layer='3F-OBJ', **kw):
        if self.mir < 0: a0, a1 = 180 - a1, 180 - a0
        return self.m.add_arc(self.p(*c), r * self.s, a0, a1, dxfattribs=dict(layer=layer, **kw))
    # --- annotation: positions real, sizes paper
    def text(self, s, at, h=0.085, align='MC', rot=0, layer='3F-TEXT', style='3FC', dx=0, dy=0, real=True):
        pos = self.p(*at) if real else (self.sx + at[0], at[1])
        pos = (pos[0] + dx, pos[1] + dy)
        al = {'MC': TA.MIDDLE_CENTER, 'ML': TA.MIDDLE_LEFT, 'MR': TA.MIDDLE_RIGHT, 'BC': TA.BOTTOM_CENTER,
              'BL': TA.BOTTOM_LEFT, 'TL': TA.TOP_LEFT, 'TC': TA.TOP_CENTER, 'BR': TA.BOTTOM_RIGHT}[align]
        t = self.m.add_text(s, height=h, rotation=rot, dxfattribs=dict(layer=layer, style=style))
        t.set_placement(pos, align=al)
        return t
    def dim(self, a, b, off, txt=None, h=0.08, axis=None, ext=True, tside=1):
        """Linear dimension between real points a,b. off = paper offset of dim line from the points
        (perpendicular; + is up for horizontal dims, + is right for vertical dims)."""
        A = self.p(*a); B = self.p(*b)
        if axis is None:
            axis = 'h' if abs(A[0] - B[0]) >= abs(A[1] - B[1]) else 'v'
        real = abs(a[0] - b[0]) if axis == 'h' else abs(a[1] - b[1])
        if txt is None: txt = fmt(real)
        m = self.m; da = dict(layer='3F-DIM')
        tk = 0.045
        if axis == 'h':
            yb = (max(A[1], B[1]) if off > 0 else min(A[1], B[1])) + off
            sg = 1 if off > 0 else -1
            for P in (A, B):
                if ext: m.add_line((P[0], P[1] + sg * 0.04), (P[0], yb + sg * 0.05), dxfattribs=da)
                m.add_line((P[0] - tk, yb - tk), (P[0] + tk, yb + tk), dxfattribs=dict(layer='3F-DIM', lineweight=30))
            m.add_line((min(A[0], B[0]) - 0.05, yb), (max(A[0], B[0]) + 0.05, yb), dxfattribs=da)
            if txt:
                t = m.add_text(txt, height=h, dxfattribs=dict(layer='3F-DIM', style='3FC'))
                t.set_placement(((A[0] + B[0]) / 2, yb + tside * (0.03 if tside > 0 else 0.03 + h)), align=TA.BOTTOM_CENTER)
        else:
            xb = (max(A[0], B[0]) if off > 0 else min(A[0], B[0])) + off
            sg = 1 if off > 0 else -1
            for P in (A, B):
                if ext: m.add_line((P[0] + sg * 0.04, P[1]), (xb + sg * 0.05, P[1]), dxfattribs=da)
                m.add_line((xb - tk, P[1] - tk), (xb + tk, P[1] + tk), dxfattribs=dict(layer='3F-DIM', lineweight=30))
            m.add_line((xb, min(A[1], B[1]) - 0.05), (xb, max(A[1], B[1]) + 0.05), dxfattribs=da)
            if txt:
                t = m.add_text(txt, height=h, rotation=90, dxfattribs=dict(layer='3F-DIM', style='3FC'))
                t.set_placement((xb - tside * 0.03 if tside > 0 else xb + 0.03 + h, (A[1] + B[1]) / 2), align=TA.BOTTOM_CENTER)
    def leader(self, tip, txt, tdx, tdy, h=0.075, layer='3F-TEXT', width=None, real=True):
        """Leader from real point 'tip' to text placed at paper offset (tdx,tdy) from tip."""
        T = self.p(*tip) if real else (self.sx + tip[0], tip[1])
        E = (T[0] + tdx, T[1] + tdy)
        sg = 1 if tdx >= 0 else -1
        K = (E[0] - sg * 0.12, E[1])
        m = self.m
        m.add_lwpolyline([T, K, E], dxfattribs=dict(layer=layer, lineweight=13))
        # arrowhead
        ang = math.atan2(K[1] - T[1], K[0] - T[0]); a = 0.07; w = 0.35
        P1 = (T[0] + a * math.cos(ang + w), T[1] + a * math.sin(ang + w))
        P2 = (T[0] + a * math.cos(ang - w), T[1] + a * math.sin(ang - w))
        m.add_solid([T, P1, P2, P2], dxfattribs=dict(layer=layer))
        lines = txt.split('\n')
        for i, ln in enumerate(lines):
            t = m.add_text(ln, height=h, dxfattribs=dict(layer=layer, style='3FC'))
            y = E[1] + (len(lines) - 1) * h * 0.75 - i * h * 1.5
            t.set_placement((E[0] + sg * 0.04, y), align=TA.MIDDLE_LEFT if sg > 0 else TA.MIDDLE_RIGHT)

class Sheet:
    def __init__(self, doc, idx):
        self.doc = doc; self.m = doc.m; self.i = idx; self.sx = idx * SHEET_DX
    def P(self, x, y): return (self.sx + x, y)
    def text(self, s, x, y, h=0.075, align=TA.BOTTOM_LEFT, style='3FC', layer='3F-TEXT', rot=0):
        t = self.m.add_text(s, height=h, rotation=rot, dxfattribs=dict(layer=layer, style=style))
        t.set_placement(self.P(x, y), align=align); return t
    def mtext(self, s, x, y, w, h=0.075, layer='3F-TEXT', style='3FC', spacing=1.15):
        t = self.m.add_mtext(s, dxfattribs=dict(layer=layer, style=style, char_height=h, width=w,
                                                attachment_point=1, line_spacing_factor=spacing))
        t.set_location(self.P(x, y)); return t
    def para(self, s, x, y, w, h=0.068, layer='3F-TEXT', style='3FC', gap=0.07, cw=0.83):
        """word-wrapped paragraph as TEXT lines; returns y below it."""
        maxc = max(8, int(w / (h * cw))); lines = []; cur = ''
        for word in s.split(' '):
            if len(cur) + len(word) + 1 > maxc and cur:
                lines.append(cur); cur = word
            else:
                cur = (cur + ' ' + word) if cur else word
        if cur: lines.append(cur)
        for i, ln in enumerate(lines):
            self.text(('   ' if i else '') + ln, x, y - h - i * h * 1.5, h, TA.BOTTOM_LEFT, style, layer)
        return y - len(lines) * h * 1.5 - gap
    def line(self, x0, y0, x1, y1, layer='3F-DIM', **kw):
        return self.m.add_line(self.P(x0, y0), self.P(x1, y1), dxfattribs=dict(layer=layer, **kw))
    def rect(self, x0, y0, x1, y1, layer='3F-DIM', **kw):
        return self.m.add_lwpolyline([self.P(x0, y0), self.P(x1, y0), self.P(x1, y1), self.P(x0, y1)], close=True,
                                     dxfattribs=dict(layer=layer, **kw))
    def title(self, num, name, scale, x, y, w=3.2):
        m = self.m
        m.add_circle(self.P(x + 0.17, y), 0.17, dxfattribs=dict(layer='3F-TEXT', lineweight=30))
        self.text(str(num), x + 0.17, y, 0.15, TA.MIDDLE_CENTER, '3FC-B')
        self.text(name, x + 0.42, y + 0.03, 0.12, TA.BOTTOM_LEFT, '3FC-B')
        self.line(x + 0.34, y, x + 0.42 + w, y, '3F-TEXT', lineweight=30)
        self.text('SCALE: ' + scale, x + 0.42, y - 0.03, 0.07, TA.TOP_LEFT)
    def table(self, x, y, colw, rows, rowh=0.2, h=0.07, head=True):
        """rows: list of lists of strings; y = top. Cells may contain \n."""
        W = sum(colw); yy = y
        for r, row in enumerate(rows):
            nl = max(c.count('\n') + 1 for c in row)
            rh = max(rowh, nl * h * 1.5 + 0.07)
            xx = x
            for c, cell in enumerate(row):
                for k, ln in enumerate(cell.split('\n')):
                    self.text(ln, xx + 0.05, yy - 0.05 - h - k * h * 1.5, h, TA.BOTTOM_LEFT, '3FC-B' if (head and r == 0) else '3FC')
                xx += colw[c]
            self.line(x, yy - rh, x + W, yy - rh)
            if r == 0: self.line(x, yy, x + W, yy, lineweight=30)
            yy -= rh
        xx = x
        for cw in [0] + list(colw):
            xx += cw; self.line(xx, y, xx, yy)
        self.rect(x, yy, x + W, y, lineweight=30)
        return yy
    # --- standard sheet furniture
    def heading(self, title, ref_line=None, rev_note=None):
        """Big heading at the top left of the first sheet, the reference line under it, and
        the red revision note under that. Content below it starts at y = 9.6."""
        self.text(title, 0.65, 10.12, 0.16, style='3FC-B')
        if ref_line: self.text(ref_line, 0.65, 9.93, 0.075)
        if rev_note: self.text(rev_note, 0.65, 9.79, 0.062, layer='3F-FLAG')
    def notes(self, title, items, x, y, w, h=0.066, gap=0.06):
        """Bold title and word-wrapped numbered notes. Returns y below the last note."""
        self.text(title, x, y, 0.1, style='3FC-B'); y -= 0.1
        for n in items:
            y = self.para(n, x, y, w, h, gap=gap)
        return y
    def response_items(self, items, x=13.95, y=9.62, w=2.25):
        """Red clouded list of open questions for the design team ('C1. ...', 'C2. ...')."""
        self.text('ITEMS FOR ARCH. / ENG. RESPONSE', x + 0.08, y, 0.08, style='3FC-B', layer='3F-FLAG'); yy = y - 0.1
        for n in items:
            yy = self.para(n, x + 0.08, yy, w, 0.058, layer='3F-FLAG', gap=0.05)
        self.cloud(x - 0.02, yy, x + w + 0.3, y + 0.2)
        return yy
    def review_box(self, x0=13.95, y0=1.45, x1=16.5, y1=2.6):
        """Empty box for the reviewer's stamp, bottom right of the first sheet."""
        self.rect(x0, y0, x1, y1, lineweight=30)
        self.text('ARCHITECT / ENGINEER REVIEW', x0 + 0.07, y1 - 0.15, 0.07, style='3FC-B')
    def cloud(self, x0, y0, x1, y1, r=0.09, layer='3F-FLAG'):
        """revision-cloud style box (bulged polyline)."""
        pts = []
        def seg(ax, ay, bx, by):
            L = math.hypot(bx - ax, by - ay); n = max(2, int(L / (2 * r)))
            for i in range(n): pts.append((ax + (bx - ax) * i / n, ay + (by - ay) * i / n))
        seg(x0, y0, x1, y0); seg(x1, y0, x1, y1); seg(x1, y1, x0, y1); seg(x0, y1, x0, y0)
        self.m.add_lwpolyline([(self.sx + px, py, 0, 0, 0.6) for px, py in pts], format='xyseb', close=True,
                              dxfattribs=dict(layer=layer))
