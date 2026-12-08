# CADCraft: publishing and direct drafting

CADCraft is a free CAD program (DWG, DXF, PDF) that Claude drives through its MCP server. Run commands with the `execute` tool: `execute {command, params}`. `list_commands {filter}` returns a command's exact parameters; check it when a call is rejected, because parameters change between versions.

CADCraft runs on the person's computer and opens files by their path **on that computer**. It cannot see a cloud session's files.

## Contents

1. Publish a scripted set
2. Moving files when Claude runs in the cloud
3. Direct drafting in the template
4. Checking the result
5. Quirks

## 1. Publish a scripted set

The DXF from `doc.save()` already holds the title blocks and one layout per sheet (named by sheet number, ANSI B landscape, 1:1, margins 0, one locked viewport on `Defpoints`). Three calls finish it:

```
open    {path: "<folder>/<Set>.dxf"}
execute {command: "publish", params: {layouts: ["WS-1", "WS-2", ...], path: "<folder>/<Set>.pdf"}}
execute {command: "saveas",  params: {path: "<folder>/<Project> - <Set> WS-1 to WS-7 - Rev 0.dwg", version: 2018}}
```

`publish` writes one PDF per layout: `<Set>-WS-1.pdf`, `<Set>-WS-2.pdf`, ... Merge them in sheet order into the single deliverable:

```
pdfunite "<Set>-WS-1.pdf" "<Set>-WS-2.pdf" ... "<Project> - <Set> WS-1 to WS-7 - Rev 0.pdf"
```

(`pypdf`'s `PdfWriter.append` does the same where `pdfunite` is not installed.) Each page should be 1224 x 792 pt.

Before publishing, a quick look in CADCraft catches font problems the local preview cannot: `render {window: [[0,0],[17,11]], width: 2000, background: "white"}` shows sheet 1 as it will plot; shift the window 20 units right per sheet.

## 2. Moving files when Claude runs in the cloud

In a chat linked to the person's computer, Python runs in the cloud and CADCraft runs on the computer, so files cross twice:

1. Build the DXF, copy it to `/mnt/user-data/outputs/`, and write it to the project folder with `device_commit_files`.
2. `open` it in CADCraft by its path on the computer, `publish`, `saveas`.
3. Bring the per-sheet PDFs back with `device_stage_files`; they appear under `/mnt/user-data/uploads/<folder>/` a few seconds later.
4. Merge, copy the merged PDF to `/mnt/user-data/outputs/`, commit it to the project folder, and send it to the person.

The folder must be one the person has connected to the chat. Ask for it by its exact path; do not ask for the whole Documents folder.

In Claude Code on the computer itself none of this applies: the script, CADCraft and the PDFs share one disk.

## 3. Direct drafting in the template

For a single sketch, or to edit a DWG by hand, work in the template without a script.

```
open    {path: "/Users/<name>/Documents/3FC Standards/3FC-Shop-Drawing-Template.dwg"}    # full path, no ~
execute {command: "saveas", params: {path: "<project folder>/<name>.dwg", version: 2018}}    # never draw in the template itself
```

If the template is not on the computer, copy `assets/3FC-Shop-Drawing-Template.dwg` from this skill to the `3FC Standards` folder in the person's Documents first.

**Title block.** Find the block reference and set its attributes:

```
query_entities {type: "Insert"}                         # -> handle of the 3FC-TB-11x17 reference
execute {command: "attedit", params: {handle: "<h>", values: {PROJECT_NAME: "...", DWG_TITLE: "...", ...}}}
```

**Drawing.** Model space, paper scale, on the `3F-` layers. Batch entities with one `lisp` call instead of one command per line:

```
execute {command: "lisp", params: {code: "(progn (entmake '((0 . \"LINE\") (8 . \"3F-OBJ\") (10 2.0 3.0 0.0) (11 8.0 3.0 0.0))) (entmake '((0 . \"TEXT\") (100 . \"AcDbEntity\") (8 . \"3F-TEXT\") (100 . \"AcDbText\") (10 2.0 3.6 0.0) (40 . 0.075) (1 . \"NOTE\") (7 . \"3FC\"))))"}}
```

**Another sheet.** Insert the title block 20 units to the right, copy the layout, and move the copy's viewport. The copied viewport is locked, so unlock it before moving it:

```
execute {command: "insert", params: {name: "3FC-TB-11x17", at: [20, 0], attribs: {PROJECT_NAME: "...", ..., SHEET_NO: "SD-2", SHEET_OF: "2 OF 2"}}}
execute {command: "layout.copy", params: {from: "SD-1", to: "SD-2"}}
execute {command: "layout.list", params: {}}                                   # -> the new viewport's handle
execute {command: "viewport.set", params: {handle: "<h>", locked: false}}
execute {command: "viewport.set", params: {handle: "<h>", scale: 1, center: [28.5, 5.5], locked: true}}
```

Rename a layout to match its sheet number with `layout.rename {from, to}`. Update `SHEET_OF` on every sheet when the count changes. Then `publish` and `saveas` as in section 1.

## 4. Checking the result

- Rasterize the merged PDF and look at every page (`pdftoppm -r 110 -png`). The plot is the deliverable; the preview is not.
- `pdftotext` the PDF and search for leftovers: a default attribute (`PROJECT NAME`, `MM/DD/YYYY`, `SUBTITLE`), an old revision number, a label you renamed.
- Check the title block on each page: sheet number, `n OF N`, revision, date.

## 5. Quirks

- **Locked viewports** refuse `center` and `scale`. Unlock, set, lock again.
- **Fonts.** The styles are Arial and Arial Bold by font name. A style pointed at a font file name (`arialbd.ttf`) falls back to a stroke font.
- **`insert` with `file`** defines a block from another drawing's model space. The title block is already defined in the template and in every scripted DXF, so pass only `name`.
- **Lisp `wcmatch`** treats `@` and `#` as wildcards. Escape them or match around them when searching text that contains `@ 16" O.C.`
- **The active drawing is whatever was opened last.** If CADCraft restarts, an empty `Drawing1` is active; `open` the saved file again before continuing.
- **Viewport frames** sit on `Defpoints`, which does not plot. A viewport on another layer prints its outline.
- **New server, old chat.** Tools from an MCP server added during a chat do not appear in that chat. Start a new one.
