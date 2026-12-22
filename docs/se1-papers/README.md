# Astewrist — COSC 70 (Software Engineering I) Documentation Suite

This directory holds the complete Software Engineering I academic documentation suite for **Astewrist** (*"Focus on what matters."*), prepared for **COSC 70: Software Engineering I** at **Cavite State University — College of Engineering and Information Technology (CEIT), Department of Computer Studies (DCS)** (`BSCS 3 - 1`, 1st Semester A.Y. 2026–2027).

Total suite output: **5 complete papers** (**79 US Letter PDF pages** + **5 editable OOXML `.docx` files** + **5 Markdown sources**) and **14 high-DPI diagrams** (`01`–`14` vector SVGs + 2× PNGs).

## Suite Manifest (5 Papers)

| # | Code | Paper Title | Final Deliverables (`pdfs/` & `docx/`) | Pages | Highlights | Target Date |
| :-: | :--- | :--- | :--- | :-: | :--- | :--- |
| 1 | `COSC70-TP-01` | Software Engineering I Title Proposal | `01-Astewrist-Project-Title-Proposal.{pdf,docx}` | **1 p.** | 3 boxed proposals (Astewrist recommended, CvSU-LabQueue, ThesisTrack), CvSU form header & sign-off | August 31, 2026 |
| 2 | `COSC70-SWOT-02` | SWOT and Root-Cause Analysis | `02-Astewrist-SWOT-Analysis.{pdf,docx}` | **8 pp.** | 2×2 SWOT, TOWS, locked A–H problem codes, prioritization matrix (Rank 1: Problem A), Diagrams `01`–`02` | September 14, 2026 |
| 3 | `COSC70-TD-03` | Technical Documentation | `03-Astewrist-Technical-Documentation.{pdf,docx}` | **11 pp.** | Formal CvSU serif header, 6 modules / 23 sub-modules (`19 Auto · 4 HITL`), Diagrams `03`–`05` | October 05, 2026 |
| 4 | `COSC70-SPMP-04` | Software Project Management Plan | `04-Astewrist-Project-Plan.{pdf,docx}` | **29 pp.** | `33/33` synced TOC, 18-week Gantt, WBS, `₱11,000.00` PHP budget (`10%` contingency), 10 wireframes, Diagrams `06`–`10` | October 19, 2026 |
| 5 | `COSC70-SRS-05` | Software Requirements Specification | `05-Astewrist-SRS.{pdf,docx}` | **30 pp.** | `29/29` synced TOC, `34` FR + `18` NFR, 10 `pabantay_*` ERD tables, GATT/RLS specs, Diagrams `11`–`14` | December 22, 2026 |

## Directory Structure

```text
docs/se1-papers/
├── README.md                    # Suite guide, final manifest, build commands & placeholder checklist
├── metadata.json                # Single source of truth (titles, dates, roles, verified metrics)
├── assets/
│   ├── cvsu-header-emblem.svg   # Formal green-diamond institutional emblem (vector master)
│   └── cvsu-header-emblem.png   # Rasterized 360x360 PNG for HTML/PDF/DOCX headers
├── diagrams/                    # 14 vector SVGs (01–14) & 2x/300+ DPI PNG renders
├── md/                          # Source Markdown drafts (01–05)
├── html/                        # Print-ready HTML sources & *.docx.json build specs (01–05)
├── pdfs/                        # Final US Letter PDFs (01-Astewrist-*.pdf .. 05-Astewrist-*.pdf)
├── docx/                        # Final editable US Letter Word files (01-Astewrist-*.docx .. 05-Astewrist-*.docx)
└── scripts/
    ├── CONTRACT.md              # Authoring contract (CSS classes, TOC sync, DOCX JSON schema)
    ├── paper-styles.css         # Shared US Letter academic print stylesheet
    ├── render-diagrams.mjs      # SVG -> high-DPI PNG rasterizer (Chrome + Pillow check)
    ├── render-pdfs.mjs          # HTML -> PDF compiler with 2-pass exact TOC page sync
    └── build_docx.py            # JSON spec -> editable .docx generator (python-docx)
```

## Build & Regeneration Pipeline

Prerequisites: Node `v22+`, `/usr/bin/google-chrome`, `pdftotext`/`pdfinfo` (`poppler-utils`), and Python 3 with the isolated venv at `~/.local/share/astewrist-docs` (`python-docx`, `Pillow` — auto-bootstrapped by `build_docx.py`).

```bash
# 1. Rasterize all 14 SVG diagrams + CvSU emblem to crisp 2x/300+ DPI PNGs
node docs/se1-papers/scripts/render-diagrams.mjs

# 2. Rebuild a PDF from HTML (2-pass TOC sync runs automatically on Papers 4 & 5)
node docs/se1-papers/scripts/render-pdfs.mjs \
  --input docs/se1-papers/html/05-srs.html \
  --output docs/se1-papers/pdfs/05-Astewrist-SRS.pdf

# 3. Rebuild an editable DOCX from its JSON spec (run Step 2 first for synced TOC)
python3 docs/se1-papers/scripts/build_docx.py \
  docs/se1-papers/html/05-srs.docx.json \
  docs/se1-papers/docx/05-Astewrist-SRS.docx
```

For full authoring conventions, HTML classes, and the 14 JSON block types, see [CONTRACT.md](scripts/CONTRACT.md).

## Filling In Editable Placeholders (Before Final Submission)

All five papers intentionally use crisp bracketed placeholders for student names and DCS contact details so the team can finalize them cleanly:

- `[Project Manager — Surname, FirstName M.I.]`
- `[System Analyst — Surname, FirstName M.I.]`
- `[Developer 1 — Surname, FirstName M.I.]`
- `[Developer 2 — Surname, FirstName M.I.]`
- `[Tester / Documenter — Surname, FirstName M.I.]`
- `[Name of DCS Chairperson / Faculty Contact]`
- `[TBD — (046) XXX-XXXX]`, `[TBD — +63 9XX XXX XXXX]`, `[TBD — dcs@cvsu.edu.ph]`

Two ways to replace them before submission:
1. **Direct Word / Google Docs edit (fastest):** Open any `docs/se1-papers/docx/0X-Astewrist-*.docx` file in Microsoft Word, LibreOffice Writer, or Google Docs, use **Find & Replace** for the tokens above, and save/export to PDF.
2. **Source-synchronized rebuild:** Update [metadata.json](metadata.json) and the matching sources under `md/`, `html/*.html`, and `html/*.docx.json`, then re-run Steps 2 and 3 above to regenerate synchronized `.pdf` and `.docx` artifacts.

## Legacy Naming Note

The official system brand across all five papers is **Astewrist** (*"Focus on what matters."*). Live PostgreSQL tables (`pabantay_*`), Edge Functions (`pabantay-*`), and the production Vercel URL (`https://pabantay.vercel.app`) preserve the `pabantay` namespace prefix for strict database isolation inside the shared Supabase project.

The current reviewer endpoint returns dynamically watermarked PDF bytes directly with `Cache-Control: no-store`. The legacy link table records delivery metadata. No signed Storage URL is issued.
