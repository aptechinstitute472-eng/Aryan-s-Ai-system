# ARYAN AI — Testing & Quality Assurance Guide

## Automated Unit Tests

Run the built-in Node test runner via `tsx`:

```bash
npm test
```

What is verified automatically in `src/__tests__/core.test.ts`:
- CSV formula-injection neutralization (`=`, `+`, `-`, `@` prefixed values)
- Filename sanitization & byte formatting
- PDF page range parsing (`1-3, 5`, reversed ranges, out-of-bounds clamping, invalid token rejection)
- Real PDF generation, metadata inspection, merging, page extraction, and rotation using `pdf-lib`
- Spreadsheet auditing (empty cell detection, duplicate row detection, whitespace flagging, email validation)
- Data cleaning operations (trim whitespace, deduplicate rows, standardize case, fill empty cells)
- Batch file renaming rules

## TypeScript Verification

```bash
npm run lint
```

## Manual QA Checklist

- **Navigation:** Open every module from sidebar and mobile drawer; confirm zero console errors.
- **PDF Studio:** Generate two sample PDFs, inspect dimensions, reorder, merge, split to ZIP, extract range `1-2`, rotate `90°`.
- **Data Studio:** Load sample dataset, verify empty/duplicate/whitespace counts, click Clean Whitespace, Remove Duplicates, Standardize Text, check Charts tab, export CSV & `.xlsx`.
- **File Tools:** Upload PNG/JSON/TXT, inspect SHA-256 hash, test Batch Rename ZIP, test Format Converter (verify unsupported files clearly report unsupported).
- **Notes:** Create, edit, pin, categorize, search, refresh page (confirm IndexedDB persistence), export & re-import JSON.
- **Offline Mode:** Toggle DevTools → Network → Offline. Confirm offline indicator appears, core tools work, and AI Assistant shows clear offline fallback.
- **Settings:** Switch Dark/Light themes, switch English/Hindi/Urdu, export/restore full backup, test inline Clear Data confirmation.
