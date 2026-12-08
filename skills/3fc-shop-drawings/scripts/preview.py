"""Render sheets of a shopdraw DXF to PNG for checking before the CADCraft round trip.

    PREVIEW=1 python3 build.py out.dxf          # PREVIEW=1 swaps Arial for Liberation Sans
    python3 preview.py out.dxf chk 0 1 2        # -> chk/sheet-1.png, sheet-2.png, sheet-3.png

Liberation Sans has the same character widths as Arial, so text that fits here fits in the plot.
Without PREVIEW=1 the fallback font is narrower and overflow goes unnoticed.
"""
import os, sys, ezdxf
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from ezdxf.addons.drawing import RenderContext, Frontend
from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
from ezdxf.addons.drawing.config import Configuration, ColorPolicy, BackgroundPolicy

path, out = sys.argv[1], sys.argv[2]
doc = ezdxf.readfile(path); msp = doc.modelspace()
n = sum(1 for e in msp if e.dxftype() == 'INSERT' and e.dxf.name == '3FC-TB-11x17')
sheets = [int(a) for a in sys.argv[3:]] or range(max(n, 1))
os.makedirs(out, exist_ok=True)
cfg = Configuration(background_policy=BackgroundPolicy.WHITE, color_policy=ColorPolicy.COLOR, lineweight_scaling=1.6)
for i in sheets:
    fig = plt.figure(figsize=(17, 11)); ax = fig.add_axes([0, 0, 1, 1])
    Frontend(RenderContext(doc), MatplotlibBackend(ax), config=cfg).draw_layout(msp, finalize=False)
    ax.set_xlim(i * 20, i * 20 + 17); ax.set_ylim(0, 11); ax.set_aspect('equal'); ax.axis('off')
    fig.savefig(os.path.join(out, 'sheet-%d.png' % (i + 1)), dpi=115); plt.close(fig)
    print(os.path.join(out, 'sheet-%d.png' % (i + 1)))
