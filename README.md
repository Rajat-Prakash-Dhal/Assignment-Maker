# Assignment-Maker

**v0.1.0 — Phase 1 · student-focused browser office workspace**

Assignment-Maker is an independently designed, free browser office workspace for reports, spreadsheets and presentations. It is not affiliated with Microsoft. The first release focuses on a useful, recoverable student workflow rather than complete Office compatibility.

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

## What is included

| Workspace | Features |
| --- | --- |
| Documents | Rich text; font family and size; headings; color and highlighting; bold, italic, underline, strike, subscript, superscript; alignment, lists, indentation; tables, images, links, page breaks; find/replace; page size, margins and orientation; print / Save as PDF; basic DOCX import/export; HTML and text export. |
| Spreadsheets | Virtualized editable grid, cell ranges, formula bar, multi-sheet workbooks, arithmetic and a curated subset of common Excel-style functions, cell styles and number formats, clipboard, sorting, chart preview, CSV and basic XLSX import/export. |
| Presentations | Editable text, shapes, images, user-selected audio and video; position, size, rotation, appearance and order; add/reorder/duplicate slides; backgrounds, speaker notes; native presentation mode; basic object animations; fade/push/wipe/zoom and Morph-like transitions; basic PPTX import/export. |
| Workspace | Recent/local files, templates, search, duplicate, rename, delete, autosave, manual save, version checkpoints, native project download/import, workspace backup/restore. |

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

- **DOCX:** text, headings, basic inline styling, lists, images, tables and basic page setup. The editor is a continuous page-like canvas; printed page breaks/layout depend on the browser. Exact Word pagination, headers/footers, tracked changes, references, complex tables, fields and custom styles are not preserved. PDF output is through the browser print dialog, not a PDF editor.
- **XLSX:** basic values, supported formulas, number and cell formatting and sheets. The editor supports up to 20,000 rows and 256 columns, and up to 100 sheets. It does not calculate every Excel function. Chart preview is not an embedded editable XLSX chart. No pivot tables, Power Query, VBA/macros, complex data validation or full conditional formatting. Sorting uses literal formulas and does not rewrite their references. Unsupported workbook features are not preserved.
- **PPTX:** common text, geometry, image content, background, basic standard transitions, speaker-note text and a best-effort Microsoft Morph extension with stable object names and fade fallback. This Morph extension has **not** been verified in Microsoft PowerPoint. Browser presentation mode supports native object animation, including Morph-like motion of matching objects on adjacent slides; native animation timings and playback are not faithfully exported as PowerPoint animations. Supported local audio/video is embedded on a best-effort basis, with a poster; compatibility and playback depend on codecs and the receiving player. Media playback in PowerPoint has not been verified. Only use media you have permission to use. Imported layouts, master themes, animations, charts, SmartArt, complex objects and media can be lost or simplified.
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

**Verified for this release:** Node core tests (4/4 passed), syntax checks, static build, OOXML ZIP integrity and XML well-formedness, sample files opened by python-docx, openpyxl and python-pptx (the DOCX fixture uses a minimal test-only DOM adapter). The full browser smoke test could not run in the build environment because the installed Chromium launcher lacked its executable. UI interactions, persistence in an actual browser, real PowerPoint playback and rendering fidelity remain to be tested. See TESTING.md.

## Project layout

```
index.html
src/
  app.js            workspace shell and lifecycle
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
