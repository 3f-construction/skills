---
name: 3fc-shop-drawings
description: Draft 3F Construction shop drawings, detail sheets and sketches as DWG + PDF in the company's standard 11x17 format with the 3FC title block, using CADCraft. Use whenever someone at 3F Construction asks to make, draw, draft, revise or reissue shop drawings, a submittal drawing, a detail, an SK or RFI sketch, or a carpentry, stair, framing, blocking, steel or equipment-support drawing, or mentions CADCraft, a DWG, the 3FC title block or the shop drawing template, even if they only say "draw this up". Also use it to set up CADCraft and its MCP server on a new computer.
license: MIT
compatibility: Requires CADCraft MCP server for DWG/PDF publishing and Python 3 (ezdxf, matplotlib) for scripted sets. Tested on macOS; Windows experimental.
metadata:
  title: "3F Construction Shop Drawings"
  author: "3F Construction"
  version: "1.0.0"
  category: "CAD & Shop Drawings"
  tags:
    - shop-drawings
    - cadcraft
    - dwg
    - dxf
    - submittals
    - aec
    - ezdxf
  tools:
    - CADCraft MCP
    - Python
    - ezdxf
    - matplotlib
---

# 3F Construction shop drawings

This skill produces 3F Construction (3FC) shop drawings: an 11x17 sheet set with the 3FC title block, delivered as one PDF plus the DWG it was plotted from. Every 3FC employee should get the same sheet, the same title block, the same layers and the same notes structure, whoever asks and whatever the trade.

The drawing is computed and drawn by a Python library in this skill (`scripts/shopdraw.py`), then opened in CADCraft, which plots the PDF and saves the DWG. CADCraft runs on the person's own computer and is reached through its MCP server.

## 1. Check the tools first

Look for the CADCraft tools: `open`, `execute`, `render`, `inspect_drawing`, `query_entities`. Their prefix depends on where you run: `mcp__cadcraft__*` in Claude Code, `mcp__remote-devices__cadcraft__*` in a chat linked to the person's computer.

- **Tools missing:** CADCraft or its MCP server is not set up on this computer. Read `references/setup.md` and take the person through it. You can still do everything up to the DXF and the preview images without CADCraft, so say what is blocked (the PDF and DWG) and carry on with the rest.
- **Tools present:** go on. CADCraft only sees files on the person's computer, so you also need a folder there to save into. Ask which project folder to use if none is connected.

Python needs `ezdxf` and `matplotlib` (`pip install ezdxf matplotlib`; add `--break-system-packages` in a cloud container).

## 2. How a set gets made

1. **Gather.** Read the contract drawings the work is built from (plans, sections, structural, wall types) and any code the person names. Shop drawings restate and detail the contract documents; they do not redesign them. Write down every dimension you take and the sheet it came from.
2. **Compute.** Work out the geometry in real inches in Python. Check anything a code or the drawings limit (clearances, heights, spans) and keep the numbers for a check table.
3. **Draw.** Write a build script next to `scripts/shopdraw.py`, starting from `scripts/example_build.py`. One script builds the whole set, so a revision is an edit and a re-run.
4. **Preview.** `PREVIEW=1 python3 build.py out.dxf && python3 scripts/preview.py out.dxf chk`, then look at every PNG. Fix overlaps and text that runs past the border before going near CADCraft.
5. **Publish.** Re-run without `PREVIEW=1`, then follow `references/cadcraft.md`: open the DXF in CADCraft, publish the layouts to PDF, save the DWG, merge the PDFs into one file.
6. **Check and deliver.** Open the merged PDF and look at each page. Send the PDF, and say where the PDF and DWG were saved.

For a one-off sketch or a small edit to an existing DWG, skip the script and draw straight into the template: see "Direct drafting" in `references/cadcraft.md`.

## 3. The standard

**Sheet.** 11x17 (ANSI B) landscape. Border 0.375" in from each edge, title strip along the bottom. Usable drawing area: x 0.5 to 16.5, y 1.4 to 10.2.

**Paper-scale model space.** Everything is drawn at plotted size: 1 unit = 1 inch on the sheet. Sheet 1 sits at 0,0 and each further sheet is 20 units to the right. A view at 3/4" = 1'-0" is real inches times 1/16. This is what keeps text and lineweights identical across views at different scales, and it is why layouts are plain 1:1 windows onto model space. `View` in the library does the scaling.

| Scale | Factor | | Scale | Factor |
|---|---|---|---|---|
| 1/4" = 1'-0" | 1/48 | | 1 1/2" = 1'-0" | 1/8 |
| 1/2" = 1'-0" | 1/24 | | 3" = 1'-0" | 1/4 |
| 3/4" = 1'-0" | 1/16 | | Full size | 1 |

**Title block.** Block `3FC-TB-11x17`, one per sheet at the sheet origin. Fill every attribute; a blank or default one on an issued sheet is a mistake.

| Attribute | Content |
|---|---|
| `PROJECT_NAME`, `PROJECT_CITY` | Project name as on the contract drawings; city and state |
| `PROJECT_REF` | `REF:` plus the contract sheets the set is built from |
| `DWG_TITLE` | The set, e.g. `WOOD STAIR SHOP DRAWINGS - DUPLEX UNITS` |
| `DWG_SUBTITLE`, `DWG_SUBTITLE2` | This sheet's content; scope or location |
| `DRAWN_BY`, `DATE`, `SCALE` | `3FC` unless told otherwise; `MM/DD/YYYY`; `AS NOTED` when a sheet mixes scales |
| `SHEET_NO`, `SHEET_OF` | Trade prefix and number (`WS-1`); `1 OF 7` |
| `REV` | `REV 0` for the first issue |
| `STATUS` | Red banner, top right. For a submittal: `SHOP DRAWING - FOR ARCHITECT / ENGINEER REVIEW - NOT FOR CONSTRUCTION UNTIL APPROVED` |

Pick a two-letter sheet prefix for the trade (WS wood stair, WB wood blocking, MF misc. framing, SK sketch) and use it for the layouts and the file names.

**Layers.** Lineweight carries the meaning, so draw on the right layer and leave color and weight ByLayer.

| Layer | Weight | Use |
|---|---|---|
| `3F-HEAVY` | 0.50 | Walls and structure cut in plan or section |
| `3F-CUT` | 0.40 | Other cut material |
| `3F-MED` | 0.30 | Framing and members in elevation |
| `3F-OBJ` | 0.25 | Object lines |
| `3F-LIGHT` | 0.13 gray | Beyond, background, minor lines |
| `3F-HID` | 0.13 gray dashed | Hidden, below or above |
| `3F-CL` | 0.13 blue | Centerlines, walklines, grid |
| `3F-KEY`, `3F-KEY-HID` | 0.35 blue | The item the drawing is about (a handrail, a new beam) |
| `3F-EXIST` | 0.25 gray | Existing construction |
| `3F-DIM`, `3F-TEXT` | 0.13, 0.18 | Dimensions; notes, leaders, titles |
| `3F-HATCH` | | Gray fills and hatches (sent behind linework) |
| `3F-FLAG` | 0.25 red | Items for A/E response, revision notes, clouds |
| `3F-NPLT` | | Reference only; does not plot |

**Text.** Styles `3FC` (Arial) and `3FC-B` (Arial Bold), all caps. Notes 0.066 to 0.075; dimensions 0.08; detail titles 0.12 bold; sheet headings 0.10 to 0.16 bold. Dimensions in feet and inches to the nearest 1/16". Keep leader notes to about 27 characters a line; longer lines collide with their neighbors.

**Sheet 1.** Heading, reference line, then general notes on the left, schedules and the code or requirements check in the middle, and on the right a red cloud titled `ITEMS FOR ARCH. / ENG. RESPONSE` with the review-stamp box under it. Plans, sections and details follow on later sheets, each view with a numbered title bubble and its scale. Refer to views as `detail/sheet` (`5/WS-7`).

## 4. What goes on a shop drawing

- **Say where each thing comes from.** Cite the contract sheet for dimensions and materials you took from it (`PER S202`). Where the set is silent and you chose something, say so on the drawing and put it in the response items.
- **Put open questions in the red cloud**, numbered `C1`, `C2`, ... One item each: what the documents show, what you drew, what you need back. Conflicts between contract sheets, anything you assumed, anything an engineer must confirm, and owner selections all go here. Do not bury them in general notes.
- **Check requirements in a table**: item, section or source, required, provided. Quote the governing text, not a model code it was amended from, and write "none stated" when the governing text sets no limit.
- **Mark field conditions** `V.I.F.` and say what to verify before cutting.
- **Stay in the contractor's lane.** Member sizes and connections come from the structural drawings or go to the engineer as a response item. Never present your own sizing as approved.
- **Avoid labels that mean something else.** "Type A" and "Type B" are accessibility unit types; name repeated layouts with a mark of their own (`DS-1`, `DS-2`).

## 5. The library

`scripts/shopdraw.py` has the full docstring. In short:

```python
from shopdraw import Doc, View, fmt
doc = Doc(project=..., city=..., ref='REF: A100, S201', title=..., subtitle2=..., prefix='WS', date='12/08/2026', rev='REV 0')
sh = doc.sheet('GENERAL NOTES, SCHEDULE AND CODE CHECK')      # sheets number themselves WS-1, WS-2, ...
sh.heading(title, ref_line, rev_note)        # sheet 1 header; rev_note prints red
y = sh.notes('GENERAL NOTES', [...], x, y, w)                 # word-wrapped; returns y below
sh.table(x, y, colw, rows); sh.response_items([...]); sh.review_box()
sh.title(1, 'STAIR PLAN', '3/4" = 1\'-0"', x, y, w)           # numbered detail title

v = View(doc, sh.i, ox, oy, 1/16, mirror=False)               # real inches -> paper
v.line(a, b, layer); v.pl(pts, layer, close); v.rect(x0, y0, x1, y1, layer, fill=215, cross=False)
v.fill(pts, gray); v.hatch(pts, 'ANSI31', 0.5); v.circle(c, r, layer); v.arc(c, r, a0, a1, layer)
v.dim(a, b, off, txt=None)                   # off = paper offset; its sign picks the side
v.leader(tip, 'LINE 1\nLINE 2', tdx, tdy)    # text block centered at tip + (tdx, tdy) in paper inches
v.text(s, at, h, align, rot, layer, style)
doc.save('out.dxf')                          # adds title blocks and one layout per sheet
```

`save()` inserts the title block on every sheet with all attributes filled and creates the paper-space layouts, so CADCraft only has to plot.

Things that cost time before:

- **Preview with `PREVIEW=1`.** It swaps in Liberation Sans, which has Arial's widths. The default fallback font is about 10% narrower, so text that looks fine locally overflows in the real plot.
- **Mirrored views** (`mirror=True`, for a section looking the other way) flip x, so horizontal offsets for vertical dimensions change sign.
- **Hidden beats wrong.** Draw things beyond or below on `3F-HID` or `3F-LIGHT` instead of leaving them out; a reader checks them against the plans.
- **Zoom in on crowded corners.** Crop the preview where leaders, dimensions and tags meet. A label whose arrow lands on a wall line reads as a wall tag.

## 6. Revisions

A revision is a new issue, not an overwrite. Bump `rev` (`REV 1`), add a one-line red revision note under the sheet 1 heading saying what changed, re-run the script, and save under a new name. Leave earlier revisions on disk.

File names, saved in a folder named for the set inside the project folder:

- `<Project> - <Set> <first>-<last sheet> - Rev <n>.pdf` and the same name `.dwg`
- the script's DXF and CADCraft's per-sheet PDFs can stay beside them

## 7. Reference files

- `references/cadcraft.md`: publishing step by step, direct drafting in the template, CADCraft quirks. Read it before the first CADCraft call.
- `references/setup.md`: installing CADCraft, adding the MCP server, placing the template. Read it when the tools are missing.
- `references/setup-prompt.md`: ready-to-paste onboarding prompt to set up CADCraft, the MCP server, this skill, and the DWG template on a new workstation.
- `assets/3FC-Shop-Drawing-Template.dwg`: the standard template (title block, layers, styles, one layout) for people and for direct drafting.
- `assets/3FC-TB-11x17.dxf`: the title block the library loads. Replace this file to change the title block everywhere.
- `scripts/make_template.py`: regenerates the template after a change to the layers or the title block.
