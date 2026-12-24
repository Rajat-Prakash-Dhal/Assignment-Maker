# Assignment-Maker

**v0.2.1 — Phase 1 · student-focused browser office workspace**

Assignment-Maker is an independently designed, free browser office workspace for reports, spreadsheets and presentations. It is not affiliated with Microsoft. This release focuses on a useful, recoverable student workflow rather than complete Office compatibility.

## Quick start

Requirements: Node.js 20+ and a modern browser (recent Chrome, Edge, Firefox or Safari recommended; cross-browser behavior has not yet been verified).

```sh
cd Assignment-Maker
npm start
```

Open **http://127.0.0.1:5173**. There are no npm dependencies to install, no API keys, no database server and no account. The development server is bound to loopback. Do not open index.html directly via file://: browser module and storage behavior requires an HTTP/HTTPS origin.

```sh
npm test       # Core unit tests
npm run build  # Creates dist/ for static hosting
```

## What is included — v0.2.1 document page and typography update

Every editor now has an original, collapsible tabbed ribbon with command groups, a File tab (save, native and Office exports, checkpoints and version history), keyboard-accessible tabs, a horizontal overflow area on narrow screens, and contextual controls. The previous GitHub sidebar link is retained.

| Workspace | Tabs |
| --- | --- |
| Documents | File, Home, Insert, Draw, Design, Layout, References, Mailings, Review, View; contextual Picture and Table |
| Spreadsheets | File, Home, Insert, Draw, Page Layout, Formulas, Data, Review, View; contextual Chart |
| Presentations | File, Home, Insert, Draw, Design, Transitions, Animations, Slide Show, Review, View; contextual Object |

### v0.2.1 document improvements

- Edit header and footer directly in dedicated rich-text areas; the Home ribbon applies font family, exact custom size (6–144 pt), bold, italic, underline, strike, subscript, superscript, colour and alignment to the active area. Use Insert → Edit header or Edit footer, or click directly on the page. Header & Footer contextual controls switch between regular and different first-page variants.
- Insert dynamic PAGE and NUMPAGES fields, choose placement and alignment, decimal/Roman/alphabetic format, starting number and optional first-page inclusion. The editor shows field placeholders; Page Preview shows calculated values. DOCX stores actual Word fields, recalculated by the receiving reader.
- Layout → Custom margins sets top/right/bottom/left independently in centimetres. Header and footer edge distances are independent. Design → Page border sets solid/double/dashed/dotted/thick styles, colour, width in points, all or individual sides, optional shadow, and separately adjustable offsets from the page edge or text margins.
- Home → Paragraph settings sets alignment, line spacing, indentation (including hanging/first-line), and paragraph spacing; Paragraph border sets a box around selected paragraphs with width, colour, style and space from text. Additional typography includes underline styles, small caps, character spacing and size increase/decrease. Fonts depend on the browser/system and bundled open-source font families.
- View → Page preview creates measured read-only pages, repeats the header/footer and resolves page fields; Print / Save PDF uses that preview. The editable body remains a continuous rich-text canvas to preserve cursor/undo behavior. Complex or oversized atomic blocks may extend onto additional printed sheets; the preview warns rather than cropping them. Use the exported DOCX to check final Office pagination. Turn off browser-generated print headers/footers if enabled.

### Previous document features
- Clipboard operations (browser permission permitting), select all, subscript/superscript, line spacing, font and document style presets.
- Symbol/date insertion, simple shape PNGs, pen/highlighter/eraser sketch dialog, image width/removal and simple table row/column editing.
- Native page colour, border, watermark, basic header/footer text, columns, outline, ruler, zoom and focus mode. The continuous editor is not a paginated Word engine.
- Static contents list based on heading styles, manually entered citations and bibliography, endnotes, captions.
- CSV mail merge into a new document and simple address label tables (use placeholders like `{{Name}}` matching CSV headers; up to 100 records; no email sending).
- Native comments and baseline-versus-current text comparison, word count, browser spellcheck. These are not tracked changes.

### New spreadsheet features
- Clipboard commands, format-as-table styling, formula menu, recalculation, gridlines, zoom, first row/column freezing, basic filtering of selected rows and duplicate removal within a selection.
- Number/whole-number/list validation, native per-cell comments, local edit lock (not encryption or security), print selection and orientation.
- Native saved bar charts from source ranges, exported as editable XLSX snapshot charts. Exported charts are not linked to their source cells; supports up to 30 numeric values and 30 charts/sheet. Chart import remains unsupported.
- User-selected images and drawings as native worksheet attachments, not free-floating XLSX grid objects.

### New presentation features
- Ribbon text/font/colour/alignment controls, shape appearance and arrangement, copy/paste object, editable shape-based tables and bar charts, sketch insertion.
- Four deck themes, background, 16:9 and 4:3 page size with proportional object resizing, all-slide theme and transition application.
- Animation effects and an editable delay/duration timeline, preview effects, native Morph-like interpolation (duplicate slides to retain object IDs).
- Presenter notes and elapsed time overlay, optional automatic advance timing, start from beginning, slide order dialog, notes visibility and zoom.
- Native slide comments and browser spelling toggle.

### Shared workspace
Local files, templates, search, duplicate, rename, delete, autosave, recovery checkpoints, native project download/import, workspace backup/restore. Compatible with prior local IndexedDB projects; import normalizes new v0.2 settings with bounds. Always back up separately before replacing an app version.

Four open-source font families are bundled: Liberation Sans, Liberation Serif, Liberation Mono and Open Sans, each with regular, bold, italic and bold italic. Additional font choices depend on your installed fonts. The font license notices are in assets/fonts/.

## Saving and recovery — please read

- Projects, including media, are stored in IndexedDB, on the current browser profile and website origin. Edits schedule a save after roughly 550 ms. Use the Save button or Ctrl/Cmd+S and wait for "Saved on this device" before closing.
- Checkpoints are made periodically while editing and manually on request. Restoring a checkpoint creates a separate document, preserving the current version.
- **Download a native .amaker project regularly**, especially before changing browsers/devices, clearing browsing data or replacing an imported file. Native files keep more editing information than Office exports. Workspace backup exports all current local projects into a single archive; import restores copies.
- A browser failure before saving, quota/eviction, private browsing, clearing site data or changing the website origin can lose access to data. There is no cloud sync or guaranteed permanent storage. Local projects are not encrypted by the app. Back up important work externally.
- Multiple tabs are not coordinated for simultaneous editing of the same document. Use a single editing tab per project.
- If storage fails, the status bar shows an error; export a native backup immediately. Media files are limited to 30 MB each, and imported ZIPs to 100 MB compressed / 180 MB expanded. Large media or documents can exhaust browser storage or memory. No arbitrary promise of unlimited projects is made.

## Office format compatibility

Assignment-Maker writes and reads a limited subset of OOXML (DOCX, XLSX, PPTX). Imported files are converted into new editable native projects; original files are not overwritten. Download native backups for highest fidelity and check Office-format exports in the application that will receive them.

- **DOCX:** text, headings, basic inline styling, lists, images, tables and basic page setup. The editor is a continuous page-like canvas; printed page breaks/layout depend on the browser. Rich default and first-page header/footer text, header/footer distances, four-sided margins, basic page/paragraph borders, paragraph spacing/indent, PAGE and NUMPAGES fields, and columns export. The import reads a supported subset. Exact Word pagination, multiple sections/even-page variants, advanced fields, complex headers/footers and tables, tracked changes, native comments, watermark, automatic references and custom styles are not fully preserved. Contents, citations and endnotes are inserted as ordinary text, not Word fields. PDF output is through the browser print dialog, not a PDF editor.
- **XLSX:** basic values, supported formulas, number and cell formatting and sheets. The editor supports up to 20,000 rows and 256 columns, and up to 100 sheets. It does not calculate every Excel function. Saved selection charts export as editable snapshot bar charts, not linked to cells; transient previews are not embedded. Basic freeze, gridlines, print setup and selected validation rules export; complex filtering/validation may differ. Chart import is not supported. Native worksheet attachments and comments are not embedded. No pivot tables, Power Query, VBA/macros, complex data validation or full conditional formatting. Sorting uses literal formulas and does not rewrite their references. Unsupported workbook features are not preserved.
- **PPTX:** common text, geometry, image content, background, basic standard transitions, 16:9 or 4:3 sizes, slide advance times, speaker-note text and a best-effort Microsoft Morph extension with stable object names and fade fallback. This Morph extension has **not** been verified in Microsoft PowerPoint. Browser presentation mode supports native object animation, including Morph-like motion of matching objects on adjacent slides; native animation timings and playback are not faithfully exported as PowerPoint animations. Supported local audio/video is embedded on a best-effort basis, with a poster; compatibility and playback depend on codecs and the receiving player. Media playback in PowerPoint has not been verified. Only use media you have permission to use. Imported layouts, master themes, animations, charts, SmartArt, complex objects and media can be lost or simplified.
- Bundled fonts are not embedded in exported Office files. Recipients may see font substitutions. Older .doc/.xls/.ppt and macro-enabled formats are not supported.
- Never rely on a conversion for final submission without checking the exported file. Keep the original.

## Hosting

The app is static and does not make document-processing requests to a server. It can be hosted on a static host using HTTPS. Online use is the intended workflow. No service worker or guaranteed offline install is provided.

1. Run `npm run build`.
2. Deploy the contents of `dist/` to the chosen static host. For a GitHub Pages project, configure the Pages deployment to publish this folder's contents; for another static host, use build command `npm run build`, output directory `dist`.
3. Visit the hosted URL; pin or bookmark it. Browser storage is tied to this origin and does not automatically transfer from localhost. Use workspace backup/import to migrate.

## Verification

```sh
npm test
npm run build
```

Optional independent Office package verification (Python dependencies are for tests only):

```sh
python3 -m venv .test-venv
source .test-venv/bin/activate
python -m pip install python-docx openpyxl python-pptx lxml playwright
node tests/office-fixtures.mjs /tmp/assignment-maker-fixtures
python tests/verify_office.py /tmp/assignment-maker-fixtures
```

For a real browser integration test, install the Playwright test browser, then start the local server in another terminal:

```sh
python -m playwright install chromium
python tests/browser_smoke.py
```

Set TEST_URL to another local deployment if needed, TEST_OUTPUT for screenshots/downloads, or CHROMIUM_EXECUTABLE for a known working Chromium binary. Playwright is a development/testing tool only; the app itself does not depend on it.

**Verified for this release:** Node core tests (8/8 passed), syntax checks, static build, OOXML ZIP integrity and XML well-formedness, sample files opened by python-docx, openpyxl and python-pptx, including DOCX rich header/footer, PAGE and NUMPAGES, page margins, border width and offset, and text formatting, XLSX chart/validation/freeze/print orientation and PPTX slide advance XML assertions (the DOCX fixture uses a minimal test-only DOM adapter). The updated full browser smoke test could not run in the build environment because the installed Chromium launcher lacked its executable. UI interactions, persistence in an actual browser, real PowerPoint playback and rendering fidelity remain to be tested. See TESTING.md.

## Project layout

```
index.html
src/
  app.js            workspace shell and lifecycle
  ribbon.js         shared ribbon, review notes and sketch dialog
  document-tools.js additional document commands
  document-page.js  rich header/footer controls and page geometry
  page-settings.js  safe page metadata and field formatting
  page-preview.js   measured page preview and printing
  grid-features.js  validation, filtering and range helpers
  xlsx-chart.js     saved chart snapshot export
  storage.js        IndexedDB, native models and checkpoints
  document.js       rich-text editor
  spreadsheet.js    virtual grid and sheet operations
  formula.js        formula parsing and calculation
  slides.js         slide editor and presentation playback
  docx.js           DOCX conversion
  xlsx.js           XLSX conversion
  pptx.js           PPTX conversion
  office-common.js  shared OOXML helpers
  zip.js            bounded ZIP reading/writing
  util.js           content sanitization and helpers
  style.css         original responsive interface
assets/
tests/
serve.mjs
build.mjs
```

No original music, sample audio/video or proprietary Office artwork is bundled. User-supplied media can be attached locally to presentations. The source is provided for your own project; third-party fonts remain under their included licenses.
