# Astewrist SE I Document Pipeline — Developer Contract

This contract defines the exact metadata keys, HTML/CSS classes, TOC page-sync markup, JSON schema for `.docx` generation, and CLI commands for all five COSC 70 (Software Engineering I) papers.

---

## 1. Single Source of Truth (`docs/se1-papers/metadata.json`)

Read `docs/se1-papers/metadata.json` for all canonical names, dates, team roles, problem codes (`A`–`H`), and verified system metrics:

- **Brand & Titles:** `projectName` (`Astewrist`), `tagline` (`Focus on what matters.`), `fullTitle`, `altTitle2` (`CvSU-LabQueue`), `altTitle3` (`ThesisTrack`)
- **Academic & Client Info:** `groupName`, `course`, `section`, `instructor`, `university`, `college`, `department`, `campus`, `address`, `clientName`, `contactPerson.{name,position,landline,mobile,email}`
- **Team Members (`members[0..4]`):** 5 standard COSC 70 roles (`Project Manager`, `System Analyst`, `Developer 1`, `Developer 2`, `Tester / Documenter`) with editable placeholders
- **Dates (`dates.*`):** `semester`, `titleProposal`, `swotAssigned`, `swotIssue`, `projectPlanRev10`, `techDocSubmitted`, `projectPlanIssue`, `srsRev10`, `srsFinal`
- **Framing & Notes:** `hardwareFraming`, `budgetStyle`, `legacyNote`
- **Verified Metrics (`verifiedMetrics.*`):** `subjectsCount` (`7`), `lessonsCount` (`56`), `checkpointsCount` (`459`), `flashcardQuizPromptsCount` (`515`), `lecturePdfsCount` (`61`), `lecturePdfPagesCount` (`941`), `hapticPatternsCount` (`6`), `sessionModesCount` (`4`), `dbTablesCount` (`10`), `edgeFunctionsCount` (`4`), `automatedTestsCount` (`126`), `stack.*`, `bleGatt.*`
- **Emblem Assets:** `docs/se1-papers/assets/cvsu-header-emblem.svg` and `docs/se1-papers/assets/cvsu-header-emblem.png` (`360×360` PNG)

---

## 2. HTML & CSS Contract (`docs/se1-papers/scripts/paper-styles.css`)

### Page Skeleton

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Astewrist — Document Title</title>
  <link rel="stylesheet" href="../scripts/paper-styles.css" />
  <style>
    /* Optional per-paper running header/footer text (US Letter margins preconfigured) */
    @page {
      @top-left { content: "Astewrist — Software Project Management Plan"; }
      @top-right { content: "COSC 70 | BSCS 3-1"; }
      @bottom-left { content: "Team Astewrist (BSCS 3-1) | Cavite State University — CEIT"; }
    }
  </style>
</head>
<body class="theme-sans"> <!-- use theme-serif for SRS & Tech Doc; theme-sans for Proposal, SWOT, Project Plan -->
  <main class="paper">
    ...
  </main>
</body>
</html>
```

### Core CSS Classes

| Component | Classes | Notes |
| :--- | :--- | :--- |
| **Typography Theme** | `body.theme-serif` / `body.theme-sans` | Serif (`Times New Roman` / `Liberation Serif`, 11pt) for Tech Doc & SRS; Sans (`Inter` / `Arial`, 10pt) for Proposal, SWOT, Project Plan |
| **Cover Page** | `.cover-page.cover-cvsu` or `.cover-page.cover-plan` | Uses named `@page cover` (suppresses running header/footer) and automatically breaks after page |
| **Compact Top Banner** | `.doc-header-bar` (`.doc-kicker`, `.doc-title`, `.doc-subtitle`) | For Title Proposal / SWOT Page 1 when no full cover page is needed |
| **CvSU Header Block** | `.cvsu-header` with `<img class="cvsu-emblem" src="../assets/cvsu-header-emblem.png">` + `.cvsu-header-text` (`.cvsu-republic`, `.cvsu-university`, `.cvsu-campus`, `.cvsu-address`, `.cvsu-college`, `.cvsu-dept`) + empty right `<div></div>` | Left emblem, centered institutional stack, double green/gold bottom rule |
| **Project Plan Cover** | `.cover-plan` with `.plan-top-rule`, `.plan-kicker`, `.plan-doc-type`, `.plan-project-name`, `.plan-subtitle`, `table.meta-table`, `.plan-bottom-rule`, `table.plan-footer-table` | Thick horizontal navy/royal bars + formal footer table |
| **Title Proposal Cards** | `.proposal-box` (add `.recommended` for Title #1, `.allow-split` if taller than half a page) | Contains `.proposal-box-header` (`.proposal-badge`, `.proposal-box-title`) and `.proposal-box-body` (`.proposal-field`, `.proposal-label`) |
| **Academic Tables** | `table` (default `#D9E6F2` header), `.table-navy`, `.table-green`, `.table-striped`, `.table-compact`, `.meta-table`, `.table-caption` | `thead` repeats across breaks; `tr` has `break-inside: avoid`; use `tr.total-row` / `tr.subtotal-row` and `td.num` for PHP budgets |
| **SWOT Matrix** | `.swot-matrix` with 4 `.swot-quad` children (`.strengths`, `.weaknesses`, `.opportunities`, `.threats`) | Clean 2×2 print-safe grid with `.swot-quad-header` |
| **Figures & Diagrams** | `figure.figure-block` (`.img-full`, `.img-lg`, `.img-md`, `.img-sm`, `.max-h-half`) + `figcaption.figure-caption` | Centered, never splits across pages; always reference rendered `../diagrams/<name>.png` |
| **Prototype Screenshots** | `.screenshot-grid.cols-2` (or `.cols-3`, `.cols-4`) containing `.screenshot-card` (`<img>` + `.screenshot-caption`) | Crisp print-safe multi-column phone screenshot gallery |
| **Callouts & Badges** | `.callout` (`.callout-note`, `.callout-warn`, `.callout-legacy`) with `.callout-title`; `.badge.badge-{navy,blue,green,amber,red,slate}` | Left-accented tinted boxes and inline status pills |
| **Sign-Off Grid** | `.signoff-grid` (default 2 cols; add `.cols-3` for 3 cols) containing `.signoff-item` > `.sig-line` (`.sig-name`, `.sig-role`, `.sig-date`) | Never splits across pages |
| **Pagination Utilities** | `.page-break`, `.keep-together`, `.text-center`, `.text-right`, `.num`, `.nowrap` | Headings (`h1`–`h4`) automatically enforce `break-after: avoid` |

### 2-Pass Auto-Synced Table of Contents (Project Plan & SRS)

Every TOC entry MUST include `<span class="toc-page" data-target="<id>">1</span>` where `<id>` matches the exact `id="<id>"` attribute on the target heading (or section wrapping a heading):

```html
<section class="toc">
  <div class="toc-heading">Table of Contents</div>
  <div class="toc-list">
    <a class="toc-row toc-level-1" href="#sec-1">
      <span class="toc-title">1. Introduction</span>
      <span class="toc-dots"></span>
      <span class="toc-page" data-target="sec-1">1</span>
    </a>
    <a class="toc-row toc-level-2" href="#sec-1-1">
      <span class="toc-title">1.1 Project Overview</span>
      <span class="toc-dots"></span>
      <span class="toc-page" data-target="sec-1-1">1</span>
    </a>
  </div>
</section>
<div class="page-break"></div>

<h1 id="sec-1">1. Introduction</h1>
<h2 id="sec-1-1">1.1 Project Overview</h2>
```

When `render-pdfs.mjs` compiles the HTML, Pass 1 detects every `data-target` ID's exact rendered page, writes the real page numbers back into the `.toc-page` spans in the HTML file, and Pass 2 produces the final PDF with 100% matching TOC numbers.

---

## 3. DOCX Builder JSON Contract (`docs/se1-papers/scripts/build_docx.py`)

Runtime: `python-docx 1.2.0` + `Pillow 13.0.0` installed in `~/.local/share/astewrist-docs`. Invoking `python3 docs/se1-papers/scripts/build_docx.py ...` auto-bootstraps the venv transparently.

### Top-Level Spec

```json
{
  "paperType": "title_proposal | swot | tech_doc | project_plan | srs",
  "meta": {
    "title": "Document Title",
    "author": "Team Astewrist (BSCS 3-1)",
    "course": "COSC 70: Software Engineering I",
    "theme": "serif | sans",
    "docId": "COSC70-SPMP-04",
    "version": "Rev 1.1",
    "date": "October 19, 2026",
    "headerLeft": "Astewrist — Software Project Management Plan",
    "headerRight": "COSC 70 | BSCS 3-1",
    "footerLeft": "Team Astewrist (BSCS 3-1) | CvSU CEIT",
    "footerCenter": "COSC70-SPMP-04 | Rev 1.1 | Oct 19, 2026",
    "footerStyle": "standard | project_plan",
    "differentFirstPageHeaderFooter": true,
    "baseDir": ".."
  },
  "sections": [ ...blocks ]
}
```

- `sections` accepts either a flat array of block objects (`{ "type": "..." }`) OR grouped sections (`{ "title": "1. Introduction", "level": 1, "blocks": [...] }`).
- Inline formatting supported in `paragraph`, `bullets`, `numbered`, `table` cells, `callout`, and `proposal_box`: `**bold**`, `*italic*`, and `` `code` ``.
- Image paths resolve relative to `meta.baseDir`, the JSON file's directory, `docs/se1-papers/`, `docs/se1-papers/diagrams/`, or `docs/se1-papers/assets/`. Images are auto-clamped to `<= 6.3 in` wide and `<= 7.4 in` tall while preserving aspect ratio.

### All 14 Supported Block Types

1. **`cover`**
   ```json
   {
     "type": "cover",
     "variant": "cvsu | project_plan | clean",
     "emblem": "assets/cvsu-header-emblem.png",
     "docType": "SOFTWARE REQUIREMENTS SPECIFICATION",
     "kicker": "COSC 70: Software Engineering I",
     "title": "Astewrist: ...",
     "subtitle": "Optional subtitle",
     "tagline": "Focus on what matters.",
     "fulfillment": "In Partial Fulfillment of the Requirements for COSC 70...",
     "members": [{ "name": "[Project Manager — Surname, FirstName M.I.]", "role": "Project Manager" }],
     "instructor": "Prof. Coleen Creus",
     "course": "COSC 70: Software Engineering I",
     "section": "BSCS 3 - 1",
     "date": "December 22, 2026",
     "metaRows": [["Document ID", "COSC70-SPMP-04"], ["Issue Date", "October 19, 2026"]],
     "footerNote": "Optional bottom note",
     "pageBreakAfter": true
   }
   ```
2. **`cvsu_header`**
   ```json
   {
     "type": "cvsu_header",
     "emblem": "assets/cvsu-header-emblem.png",
     "republic": "Republic of the Philippines",
     "university": "CAVITE STATE UNIVERSITY",
     "campus": "Don Severino delas Alas Campus",
     "address": "Indang, Cavite",
     "college": "COLLEGE OF ENGINEERING AND INFORMATION TECHNOLOGY",
     "department": "Department of Computer Studies"
   }
   ```
3. **`heading`**: `{ "type": "heading", "level": 1, "text": "1. Introduction", "pageBreakBefore": false, "underline": true }`
4. **`paragraph`**: `{ "type": "paragraph", "text": "Body with **bold** and `code`.", "align": "justify | left | center | right", "bold": false, "italic": false, "spaceAfter": 6 }` (or `"runs": [{ "text": "...", "bold": true, "italic": false, "code": false, "color": "102653" }]`)
5. **`bullets`**: `{ "type": "bullets", "items": ["Plain item", { "text": "**Lead-in:** detail", "children": ["Sub-bullet"] }] }`
6. **`numbered`**: `{ "type": "numbered", "start": 1, "items": ["Step one", { "text": "Step two", "children": ["Detail"] }] }`
7. **`table`**:
   ```json
   {
     "type": "table",
     "caption": "Table 1. Project Cost Breakdown (PHP)",
     "headerStyle": "blue_grey | navy | green",
     "compact": false,
     "striped": true,
     "totalRow": true,
     "colWidths": [3.0, 1.5, 2.0],
     "aligns": ["left", "center", "right"],
     "headers": ["Item", "Qty", "Subtotal (PHP)"],
     "rows": [
       ["Cloud Hosting (Free Tier)", "1", "₱0.00"],
       [{ "text": "Total Project Cost (incl. 10% Contingency)", "colSpan": 2, "bold": true }, "₱12,100.00"]
     ]
   }
   ```
8. **`image`**: `{ "type": "image", "path": "diagrams/08-system-architecture.png", "widthInches": 6.3, "maxHeightInches": 7.0, "caption": "Figure 3. High-Level System Architecture of Astewrist." }`
9. **`image_grid`**:
   ```json
   {
     "type": "image_grid",
     "columns": 3,
     "maxHeightInches": 3.0,
     "images": [
       { "path": "assets/screen-home.png", "caption": "(a) Home Dashboard" },
       { "path": "assets/screen-session.png", "caption": "(b) Focus Session" },
       { "path": "assets/screen-reviewer.png", "caption": "(c) Academic Reviewer" }
     ],
     "caption": "Figure 10. Astewrist Mobile Web Prototype Screens."
   }
   ```
10. **`page_break`**: `{ "type": "page_break" }`
11. **`signoff_grid`**:
    ```json
    {
      "type": "signoff_grid",
      "title": "Prepared and Approved By:",
      "columns": 2,
      "entries": [
        { "label": "Prepared by:", "name": "[Project Manager — Surname, FirstName M.I.]", "role": "Project Manager", "dateLine": true },
        { "label": "Noted by:", "name": "Prof. Coleen Creus", "role": "COSC 70 Instructor", "dateLine": true }
      ]
    }
    ```
12. **`proposal_box`**:
    ```json
    {
      "type": "proposal_box",
      "recommended": true,
      "badge": "Proposed Title #1 (Recommended)",
      "title": "Astewrist: A Web- and Mobile-Based Focus, Multi-Channel Haptic Alert, Build Monitoring, and Academic Review Companion System for BSCS Students of Cavite State University",
      "fields": [
        { "label": "Problem Context", "text": "..." },
        { "label": "Core Objectives", "bullets": ["Objective 1", "Objective 2"] }
      ]
    }
    ```
13. **`callout`**: `{ "type": "callout", "variant": "info | note | warning | legacy", "title": "Namespace Isolation Note", "text": "...", "bullets": [] }`
14. **`toc_table`**:
    ```json
    {
      "type": "toc_table",
      "title": "TABLE OF CONTENTS",
      "syncFromHtml": "html/04-project-plan.html",
      "includeWordTocField": false,
      "pageBreakAfter": true,
      "entries": [
        { "level": 1, "number": "1.", "title": "Introduction", "target": "sec-1", "page": "3" },
        { "level": 2, "number": "1.1", "title": "Project Overview", "target": "sec-1-1", "page": "3" }
      ]
    }
    ```
    *Tip:* Run `render-pdfs.mjs` BEFORE `build_docx.py` when using `syncFromHtml` so `toc_table` automatically inherits the exact rendered PDF page numbers!

---

## 4. Pipeline CLI Commands

```bash
# 1. Rasterize all SVG diagrams + CvSU emblem to crisp 2x/300+ DPI PNGs
node docs/se1-papers/scripts/render-diagrams.mjs
node docs/se1-papers/scripts/render-diagrams.mjs 01-problem-stratification.svg

# 2. Render HTML papers to US Letter PDFs (with automatic 2-pass TOC page sync)
node docs/se1-papers/scripts/render-pdfs.mjs
node docs/se1-papers/scripts/render-pdfs.mjs 04-project-plan.html 05-srs.html

# 3. Build editable US Letter DOCX files from JSON specs
python3 docs/se1-papers/scripts/build_docx.py docs/se1-papers/docx/04-project-plan.spec.json docs/se1-papers/docx/04-project-plan.docx
```
