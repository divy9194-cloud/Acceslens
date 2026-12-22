# AccessLens
Audits study materials (PDF, PPTX, DOCX, images, text) and exports a more accessible HTML view.

## Run
- No setup: open `index.html` in a browser. AI alt text needs your own Gemini key, typed into the page.
- With the server route: copy `.env.example` to `.env.local`, add your key, run `npm start` (needs Node and Vercel).
- Tests: `npm test` (Node 18+).

## Architecture
- `js/a11y.js`: contrast, issue detection and scoring (no DOM)
- `js/app.js`: parsing, workspace, AI calls, export
- `api/describe.js`: keeps the server key private

## Accessibility checks
WCAG 1.4.3 contrast, 1.1.1 image alternatives, 1.3.1 headings and table headers. The score is a study aid, not a conformance certificate.

## Privacy
Files are parsed in the browser. An image is sent to Google only when you ask for a description. Avoid private material on free tiers.

## Demo
Click "Try biology notes", tag the heading, darken the text, approve alt text, then export.

## Limits
Uploaded documents are not contrast-checked. PDF, PPTX and DOCX parsing is basic.
