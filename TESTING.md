# Verification record — v0.1.0

## Passed in the build environment
- `npm test`: 4/4 suites — cell addresses and CSV; arithmetic, range, conditional and lookup formula evaluation including cycle detection; numeric formatting; ZIP integrity and bounds.
- Source syntax checks using `node --check`.
- `npm run build`: copies application into a static dist directory.
- `node tests/office-fixtures.mjs` and `python tests/verify_office.py`: generated DOCX, XLSX, PPTX; verified ZIP checksums and parsed each XML relationship and part. Independent readers opened the sample documents. XLSX formula and cached result, DOCX heading/body and PPTX title/object correspondence passed; checked the Morph extension and notes XML. The DOCX export fixture substitutes a minimal two-paragraph DOM, not a real browser DOM.
 
## Blocked / not verified
- The included `tests/browser_smoke.py` was attempted; Chromium could not launch because its installed launcher pointed at a missing executable. No browser interaction or UI screenshot test is claimed as passing.
- Real-world complex Office round trips, native PowerPoint transitions/animation and media playback, browser codec support, cross-browser layout, storage quota handling and interruption recovery need further testing.
- Test with a low-memory machine before advertising performance. The app is intentionally dependency-free and the sheet grid virtualized, but no 4 GB RAM benchmark was obtained.

## Recommended next test
Run the included browser smoke test on a development machine with actual Chromium, then manually exercise typing, refresh recovery, checkpoints, native backup/restore, Office conversion, slide-show transitions and media, printing, and 4 GB device performance. Check all submitted files on the target Office reader.
