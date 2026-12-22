#!/usr/bin/env python3
"""
build_docx.py

Converts a structured JSON academic document specification into a clean,
genuinely editable US Letter Word (.docx) file using python-docx + Pillow.
Automatically bootstraps the isolated ~/.local/share/astewrist-docs venv if
invoked with system python3.

Usage:
  python3 docs/se1-papers/scripts/build_docx.py spec.json output.docx
  python3 docs/se1-papers/scripts/build_docx.py --input spec.json --output output.docx
"""

from __future__ import annotations

import os
import re
import sys

# Auto-bootstrap isolated venv when invoked via system python3
try:
    import docx  # noqa: F401
    from PIL import Image  # noqa: F401
except ImportError:
    venv_dir = os.path.expanduser("~/.local/share/astewrist-docs")
    venv_py = os.path.join(venv_dir, "bin", "python")
    if os.path.exists(venv_py) and os.path.abspath(sys.prefix) != os.path.abspath(venv_dir):
        os.execv(venv_py, [venv_py, *sys.argv])
    raise

import argparse
import json
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Any

from docx import Document
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Inches, Pt, RGBColor
from PIL import Image

SCRIPT_DIR = Path(__file__).resolve().parent
SE1_ROOT = SCRIPT_DIR.parent
DEFAULT_EMBLEM = SE1_ROOT / "assets" / "cvsu-header-emblem.png"

# Brand & academic palette
HEX_NAVY = "102653"
HEX_ROYAL = "2857DB"
HEX_ROYAL_SOFT = "EEF4FF"
HEX_CVSU_GREEN = "0F5A2E"
HEX_CVSU_GOLD = "C89B2B"
HEX_HEADER_BLUE_GREY = "D9E6F2"
HEX_STRIPE = "F8FAFC"
HEX_TOTAL = "EDF2F7"
HEX_BORDER = "94A3B8"
HEX_BORDER_LIGHT = "CBD5E1"
HEX_INK = "111827"
HEX_MUTED = "475569"
HEX_SUBHEADING = "1E3A5F"
HEX_AMBER = "D97706"
HEX_AMBER_SOFT = "FFFBEB"
HEX_GREEN_SOFT = "ECFDF5"
HEX_SLATE_SOFT = "F1F5F9"

USABLE_WIDTH_IN = 6.5
MAX_IMAGE_WIDTH_IN = 6.3
MAX_IMAGE_HEIGHT_IN = 7.4


def rgb(hex_str: str) -> RGBColor:
    cleaned = hex_str.lstrip("#")
    return RGBColor(int(cleaned[0:2], 16), int(cleaned[2:4], 16), int(cleaned[4:6], 16))


def set_run_font(run, font_name: str, size_pt: float | None = None, color_hex: str | None = None,
                 bold: bool | None = None, italic: bool | None = None, underline: bool | None = None):
    run.font.name = font_name
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    rFonts.set(qn("w:ascii"), font_name)
    rFonts.set(qn("w:hAnsi"), font_name)
    rFonts.set(qn("w:cs"), font_name)
    if size_pt is not None:
        run.font.size = Pt(size_pt)
    if color_hex is not None:
        run.font.color.rgb = rgb(color_hex)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic
    if underline is not None:
        run.underline = underline


def set_style_font(style, font_name: str, size_pt: float, color_hex: str, bold: bool = False):
    style.font.name = font_name
    style.font.size = Pt(size_pt)
    style.font.color.rgb = rgb(color_hex)
    style.font.bold = bold
    rPr = style._element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    rFonts.set(qn("w:ascii"), font_name)
    rFonts.set(qn("w:hAnsi"), font_name)
    rFonts.set(qn("w:cs"), font_name)


def set_cell_shading(cell, fill_hex: str):
    tcPr = cell._tc.get_or_add_tcPr()
    existing = tcPr.find(qn("w:shd"))
    if existing is not None:
        tcPr.remove(existing)
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex.lstrip("#")}"/>')
    tcPr.append(shd)


def set_cell_margins(cell, top: int = 75, bottom: int = 75, left: int = 110, right: int = 110):
    tcPr = cell._tc.get_or_add_tcPr()
    existing = tcPr.find(qn("w:tcMar"))
    if existing is not None:
        tcPr.remove(existing)
    tcMar = OxmlElement("w:tcMar")
    for side, val in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
        node = OxmlElement(f"w:{side}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def set_cell_borders(cell, **sides):
    """sides keys: top, bottom, left, right -> dict(val, sz, color)"""
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = tcPr.find(qn("w:tcBorders"))
    if tcBorders is None:
        tcBorders = OxmlElement("w:tcBorders")
        tcPr.append(tcBorders)
    for side, spec in sides.items():
        old = tcBorders.find(qn(f"w:{side}"))
        if old is not None:
            tcBorders.remove(old)
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:val"), spec.get("val", "single"))
        if spec.get("val") != "none":
            el.set(qn("w:sz"), str(spec.get("sz", 4)))
            el.set(qn("w:space"), "0")
            el.set(qn("w:color"), spec.get("color", HEX_BORDER).lstrip("#"))
        tcBorders.append(el)


def set_table_borders(table, color: str = HEX_BORDER, sz: int = 4, val: str = "single"):
    tblPr = table._tbl.tblPr
    existing = tblPr.find(qn("w:tblBorders"))
    if existing is not None:
        tblPr.remove(existing)
    borders = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:val"), val)
        if val != "none":
            el.set(qn("w:sz"), str(sz))
            el.set(qn("w:space"), "0")
            el.set(qn("w:color"), color.lstrip("#"))
        borders.append(el)
    tblPr.append(borders)


def set_table_fixed_widths(table, col_widths_in: list[float]):
    tblPr = table._tbl.tblPr
    # Fixed table layout
    existing_layout = tblPr.find(qn("w:tblLayout"))
    if existing_layout is not None:
        tblPr.remove(existing_layout)
    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    tblPr.append(layout)

    # Total width
    total_twips = int(round(sum(col_widths_in) * 1440))
    existing_w = tblPr.find(qn("w:tblW"))
    if existing_w is not None:
        tblPr.remove(existing_w)
    tblW = OxmlElement("w:tblW")
    tblW.set(qn("w:w"), str(total_twips))
    tblW.set(qn("w:type"), "dxa")
    tblPr.append(tblW)

    # tblGrid
    tblGrid = table._tbl.tblGrid
    if tblGrid is not None:
        for child in list(tblGrid):
            tblGrid.remove(child)
        for w in col_widths_in:
            gridCol = OxmlElement("w:gridCol")
            gridCol.set(qn("w:w"), str(int(round(w * 1440))))
            tblGrid.append(gridCol)

    for row in table.rows:
        for idx, cell in enumerate(row.cells):
            if idx < len(col_widths_in):
                twips = int(round(col_widths_in[idx] * 1440))
                tcPr = cell._tc.get_or_add_tcPr()
                old_w = tcPr.find(qn("w:tcW"))
                if old_w is not None:
                    tcPr.remove(old_w)
                tcW = OxmlElement("w:tcW")
                tcW.set(qn("w:w"), str(twips))
                tcW.set(qn("w:type"), "dxa")
                tcPr.append(tcW)


def set_row_cant_split(row):
    trPr = row._tr.get_or_add_trPr()
    if trPr.find(qn("w:cantSplit")) is None:
        trPr.append(OxmlElement("w:cantSplit"))


def set_row_header(row):
    trPr = row._tr.get_or_add_trPr()
    if trPr.find(qn("w:tblHeader")) is None:
        trPr.append(OxmlElement("w:tblHeader"))


def set_paragraph_bottom_border(paragraph, color: str = HEX_NAVY, sz: int = 12, val: str = "single", space: int = 3):
    pPr = paragraph._p.get_or_add_pPr()
    pBdr = pPr.find(qn("w:pBdr"))
    if pBdr is None:
        pBdr = OxmlElement("w:pBdr")
        pPr.append(pBdr)
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), val)
    bottom.set(qn("w:sz"), str(sz))
    bottom.set(qn("w:space"), str(space))
    bottom.set(qn("w:color"), color.lstrip("#"))
    pBdr.append(bottom)


def set_paragraph_top_border(paragraph, color: str = HEX_NAVY, sz: int = 24, val: str = "single", space: int = 4):
    pPr = paragraph._p.get_or_add_pPr()
    pBdr = pPr.find(qn("w:pBdr"))
    if pBdr is None:
        pBdr = OxmlElement("w:pBdr")
        pPr.append(pBdr)
    top = OxmlElement("w:top")
    top.set(qn("w:val"), val)
    top.set(qn("w:sz"), str(sz))
    top.set(qn("w:space"), str(space))
    top.set(qn("w:color"), color.lstrip("#"))
    pBdr.append(top)


def add_xml_field(paragraph, field_instr: str, font_name: str, size_pt: float, color_hex: str = HEX_MUTED,
                  placeholder: str = "1"):
    r_begin = paragraph.add_run()
    set_run_font(r_begin, font_name, size_pt, color_hex)
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    r_begin._r.append(fld_begin)

    r_instr = paragraph.add_run()
    set_run_font(r_instr, font_name, size_pt, color_hex)
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = f" {field_instr} "
    r_instr._r.append(instr)

    r_sep = paragraph.add_run()
    set_run_font(r_sep, font_name, size_pt, color_hex)
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    r_sep._r.append(fld_sep)

    r_val = paragraph.add_run(placeholder)
    set_run_font(r_val, font_name, size_pt, color_hex)

    r_end = paragraph.add_run()
    set_run_font(r_end, font_name, size_pt, color_hex)
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    r_end._r.append(fld_end)


def enable_update_fields_on_open(doc: Document):
    settings = doc.settings.element
    if settings.find(qn("w:updateFields")) is None:
        uf = OxmlElement("w:updateFields")
        uf.set(qn("w:val"), "true")
        settings.append(uf)


def _find_closing_delimiter(text: str, start: int, delim: str) -> int:
    """Find matching closing delimiter (`***`, `**`, or `*`) starting from `start`,
    skipping inline `` `...` `` spans so wildcards like `` `pabantay_*` `` never
    prematurely terminate bold/italic formatting."""
    i = start
    n = len(text)
    while i < n:
        if text[i] == "`":
            end_code = text.find("`", i + 1)
            if end_code != -1:
                i = end_code + 1
                continue
        if delim == "***":
            if text.startswith("***", i) and i > start and not text[i - 1].isspace():
                return i
        elif delim == "**":
            if text.startswith("***", i) and i > start and not text[i - 1].isspace():
                return i + 1
            if text.startswith("**", i) and i > start and not text[i - 1].isspace():
                return i
        else:  # single `*`
            if text.startswith("**", i):
                i += 2
                continue
            if text[i] == "*" and i > start and not text[i - 1].isspace():
                return i
        i += 1
    return -1


def add_rich_runs(paragraph, text: str, font_name: str, size_pt: float, color_hex: str = HEX_INK,
                  base_bold: bool = False, base_italic: bool = False):
    """Parse inline Markdown (`code`, **bold**, *italic*, ***bold-italic***) with
    full nesting support (e.g. `` `code` `` or `` `pabantay_*` `` inside `**bold**`)."""
    if not text:
        return

    code_color = "FFFFFF" if color_hex.lstrip("#").upper() == "FFFFFF" else HEX_NAVY
    buf: list[str] = []

    def flush():
        if buf:
            r = paragraph.add_run("".join(buf))
            set_run_font(r, font_name, size_pt, color_hex, bold=base_bold, italic=base_italic)
            buf.clear()

    i = 0
    n = len(text)
    while i < n:
        ch = text[i]

        # 1. Inline code span: `...` (raw literal content, highest precedence)
        if ch == "`":
            end = text.find("`", i + 1)
            if end != -1 and end > i + 1:
                flush()
                r = paragraph.add_run(text[i + 1:end])
                set_run_font(
                    r,
                    "Courier New",
                    max(size_pt - 1.0, 8.0),
                    code_color,
                    bold=base_bold,
                    italic=base_italic,
                )
                i = end + 1
                continue

        # 2. Bold + italic: ***...***
        if text.startswith("***", i) and i + 3 < n and not text[i + 3].isspace():
            end = _find_closing_delimiter(text, i + 3, "***")
            if end != -1:
                flush()
                add_rich_runs(
                    paragraph,
                    text[i + 3:end],
                    font_name,
                    size_pt,
                    color_hex,
                    base_bold=True,
                    base_italic=True,
                )
                i = end + 3
                continue

        # 3. Bold: **...** (recursively formats nested `code` and *italic*)
        if text.startswith("**", i) and i + 2 < n and not text[i + 2].isspace():
            end = _find_closing_delimiter(text, i + 2, "**")
            if end != -1:
                flush()
                add_rich_runs(
                    paragraph,
                    text[i + 2:end],
                    font_name,
                    size_pt,
                    color_hex,
                    base_bold=True,
                    base_italic=base_italic,
                )
                i = end + 2
                continue

        # 4. Italic: *...* (recursively formats nested `code` and **bold**)
        if ch == "*" and not text.startswith("**", i) and i + 1 < n and not text[i + 1].isspace():
            end = _find_closing_delimiter(text, i + 1, "*")
            if end != -1:
                flush()
                add_rich_runs(
                    paragraph,
                    text[i + 1:end],
                    font_name,
                    size_pt,
                    color_hex,
                    base_bold=base_bold,
                    base_italic=True,
                )
                i = end + 1
                continue

        buf.append(ch)
        i += 1

    flush()


def align_enum(name: str | None, default=WD_ALIGN_PARAGRAPH.LEFT):
    mapping = {
        "left": WD_ALIGN_PARAGRAPH.LEFT,
        "center": WD_ALIGN_PARAGRAPH.CENTER,
        "right": WD_ALIGN_PARAGRAPH.RIGHT,
        "justify": WD_ALIGN_PARAGRAPH.JUSTIFY,
    }
    return mapping.get((name or "").lower(), default)


def parse_toc_pages_from_html(html_path: Path) -> dict[str, str]:
    if not html_path.exists():
        return {}
    content = html_path.read_text(encoding="utf-8")
    pattern = re.compile(
        r'<span\b(?:[^>]*\bclass\s*=\s*["\'][^"\']*\btoc-page\b[^"\']*["\'][^>]*\bdata-target\s*=\s*["\']([^"\']+)["\'][^>]*|'
        r'[^>]*\bdata-target\s*=\s*["\']([^"\']+)["\'][^>]*\bclass\s*=\s*["\'][^"\']*\btoc-page\b[^"\']*["\'][^>]*)>([^<]*)</span>',
        re.IGNORECASE,
    )
    pages: dict[str, str] = {}
    for m in pattern.finditer(content):
        target = (m.group(1) or m.group(2) or "").strip()
        val = m.group(3).strip()
        if target and val:
            pages[target] = val
    return pages


class DocxBuilder:
    def __init__(self, spec: dict[str, Any], spec_dir: Path):
        self.spec = spec
        self.meta = spec.get("meta", {})
        self.paper_type = spec.get("paperType") or self.meta.get("paperType", "generic")
        self.spec_dir = spec_dir
        base_dir = self.meta.get("baseDir")
        self.base_dir = (spec_dir / base_dir).resolve() if base_dir else spec_dir

        theme = (self.meta.get("theme") or "").lower()
        if not theme:
            theme = "serif" if self.paper_type in ("srs", "tech_doc") else "sans"
        self.theme = theme
        self.font_name = "Times New Roman" if theme == "serif" else "Arial"
        self.body_pt = 11.0 if theme == "serif" else 10.0

        self.doc = Document()
        self._configure_page_and_styles()
        self._configure_headers_and_footers()

    def _resolve_asset(self, raw_path: str | None) -> Path | None:
        if not raw_path:
            return None
        p = Path(raw_path)
        if p.is_absolute() and p.exists():
            return p
        for root in (self.base_dir, self.spec_dir, SE1_ROOT, SE1_ROOT / "diagrams", SE1_ROOT / "assets"):
            candidate = (root / raw_path).resolve()
            if candidate.exists():
                return candidate
        raise FileNotFoundError(f"Referenced image/file not found: {raw_path} (searched {self.base_dir}, {SE1_ROOT})")

    def _configure_page_and_styles(self):
        section = self.doc.sections[0]
        section.page_width = Inches(8.5)
        section.page_height = Inches(11.0)
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)
        section.header_distance = Inches(0.45)
        section.footer_distance = Inches(0.45)

        # Document metadata properties
        cp = self.doc.core_properties
        if self.meta.get("title"):
            cp.title = str(self.meta["title"])
        cp.author = str(self.meta.get("author") or "Team Astewrist (BSCS 3-1)")
        cp.subject = str(self.meta.get("course") or "COSC 70: Software Engineering I")

        # Configure base Normal style
        normal = self.doc.styles["Normal"]
        set_style_font(normal, self.font_name, self.body_pt, HEX_INK, bold=False)
        normal.paragraph_format.line_spacing = 1.15
        normal.paragraph_format.space_after = Pt(5.5)
        normal.paragraph_format.space_before = Pt(0)

        # Configure Heading 1-4 native Word styles
        heading_specs = [
            ("Heading 1", 14.0 if self.theme == "serif" else 13.5, HEX_NAVY, 14, 5),
            ("Heading 2", 12.0 if self.theme == "serif" else 11.5, HEX_NAVY, 11, 4),
            ("Heading 3", 10.5, HEX_SUBHEADING, 8, 3),
            ("Heading 4", 10.0, "334155", 6, 2),
        ]
        for style_name, sz, color_hex, sp_before, sp_after in heading_specs:
            st = self.doc.styles[style_name]
            set_style_font(st, self.font_name, sz, color_hex, bold=True)
            st.paragraph_format.keep_with_next = True
            st.paragraph_format.space_before = Pt(sp_before)
            st.paragraph_format.space_after = Pt(sp_after)

        # Configure List Bullet styles
        for list_style in ("List Bullet", "List Bullet 2"):
            if list_style in self.doc.styles:
                st = self.doc.styles[list_style]
                set_style_font(st, self.font_name, self.body_pt, HEX_INK, bold=False)
                st.paragraph_format.space_after = Pt(3)
                st.paragraph_format.line_spacing = 1.12

    def _configure_headers_and_footers(self):
        section = self.doc.sections[0]
        blocks = self.spec.get("sections", [])
        starts_with_cover = bool(blocks and isinstance(blocks[0], dict) and blocks[0].get("type") == "cover")
        diff_first = self.meta.get("differentFirstPageHeaderFooter", starts_with_cover)
        section.different_first_page_header_footer = bool(diff_first)

        header_left = self.meta.get("headerLeft", "")
        header_right = self.meta.get("headerRight", "")
        footer_left = self.meta.get("footerLeft", "Team Astewrist (BSCS 3-1) | Cavite State University — CEIT")
        footer_style = self.meta.get("footerStyle") or (
            "project_plan" if self.paper_type == "project_plan" else "standard"
        )

        # Header
        if header_left or header_right:
            header = section.header
            header.is_linked_to_previous = False
            p0 = header.paragraphs[0]
            p0.paragraph_format.space_after = Pt(0)
            tbl = header.add_table(rows=1, cols=2, width=Inches(USABLE_WIDTH_IN))
            tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
            set_table_borders(tbl, val="none")
            set_table_fixed_widths(tbl, [4.3, 2.2])
            c_left, c_right = tbl.rows[0].cells
            for c in (c_left, c_right):
                set_cell_margins(c, top=0, bottom=55, left=0, right=0)
                set_cell_borders(c, bottom={"val": "single", "sz": 4, "color": HEX_BORDER_LIGHT})
            pl = c_left.paragraphs[0]
            pl.paragraph_format.space_after = Pt(0)
            rl = pl.add_run(header_left)
            set_run_font(rl, "Arial", 8.5, HEX_MUTED)

            pr = c_right.paragraphs[0]
            pr.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            pr.paragraph_format.space_after = Pt(0)
            rr = pr.add_run(header_right)
            set_run_font(rr, "Arial", 8.5, HEX_MUTED)
            # Remove initial blank paragraph above header table cleanly
            p0._element.getparent().remove(p0._element)

        # Footer
        footer = section.footer
        footer.is_linked_to_previous = False
        pf0 = footer.paragraphs[0]
        pf0.paragraph_format.space_after = Pt(0)

        if footer_style == "project_plan":
            ftbl = footer.add_table(rows=1, cols=3, width=Inches(USABLE_WIDTH_IN))
            ftbl.alignment = WD_TABLE_ALIGNMENT.CENTER
            set_table_borders(ftbl, color=HEX_BORDER, sz=4, val="single")
            set_table_fixed_widths(ftbl, [2.9, 2.2, 1.4])
            c0, c1, c2 = ftbl.rows[0].cells
            for c in (c0, c1, c2):
                set_cell_shading(c, HEX_STRIPE)
                set_cell_margins(c, top=45, bottom=45, left=80, right=80)
                c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER

            p_a = c0.paragraphs[0]
            p_a.paragraph_format.space_after = Pt(0)
            ra = p_a.add_run(footer_left)
            set_run_font(ra, "Arial", 8.0, HEX_NAVY, bold=True)

            center_text = self.meta.get("footerCenter") or " | ".join(
                x for x in (self.meta.get("docId"), self.meta.get("version"), self.meta.get("date")) if x
            )
            p_b = c1.paragraphs[0]
            p_b.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_b.paragraph_format.space_after = Pt(0)
            rb = p_b.add_run(center_text)
            set_run_font(rb, "Arial", 8.0, HEX_MUTED)

            p_c = c2.paragraphs[0]
            p_c.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            p_c.paragraph_format.space_after = Pt(0)
            rc1 = p_c.add_run("Page ")
            set_run_font(rc1, "Arial", 8.0, HEX_NAVY, bold=True)
            add_xml_field(p_c, "PAGE", "Arial", 8.0, HEX_NAVY)
            rc2 = p_c.add_run(" of ")
            set_run_font(rc2, "Arial", 8.0, HEX_NAVY, bold=True)
            add_xml_field(p_c, "NUMPAGES", "Arial", 8.0, HEX_NAVY)
        else:
            ftbl = footer.add_table(rows=1, cols=2, width=Inches(USABLE_WIDTH_IN))
            ftbl.alignment = WD_TABLE_ALIGNMENT.CENTER
            set_table_borders(ftbl, val="none")
            set_table_fixed_widths(ftbl, [4.8, 1.7])
            c_left, c_right = ftbl.rows[0].cells
            for c in (c_left, c_right):
                set_cell_margins(c, top=55, bottom=0, left=0, right=0)
                set_cell_borders(c, top={"val": "single", "sz": 4, "color": HEX_BORDER_LIGHT})

            pl = c_left.paragraphs[0]
            pl.paragraph_format.space_after = Pt(0)
            rl = pl.add_run(footer_left)
            set_run_font(rl, "Arial", 8.5, HEX_MUTED)

            pr = c_right.paragraphs[0]
            pr.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            pr.paragraph_format.space_after = Pt(0)
            r1 = pr.add_run("Page ")
            set_run_font(r1, "Arial", 8.5, HEX_MUTED)
            add_xml_field(pr, "PAGE", "Arial", 8.5, HEX_MUTED)
            r2 = pr.add_run(" of ")
            set_run_font(r2, "Arial", 8.5, HEX_MUTED)
            add_xml_field(pr, "NUMPAGES", "Arial", 8.5, HEX_MUTED)

        pf0._element.getparent().remove(pf0._element)

    # ------------------------------------------------------------------
    # Public Build Loop
    # ------------------------------------------------------------------
    def build(self) -> Document:
        for item in self.spec.get("sections", []):
            if not isinstance(item, dict):
                continue
            if "type" in item:
                self._render_block(item)
            elif "blocks" in item:
                if item.get("title"):
                    self._block_heading({
                        "level": item.get("level", 1),
                        "text": item["title"],
                        "pageBreakBefore": item.get("pageBreakBefore", False),
                    })
                for sub in item["blocks"]:
                    self._render_block(sub)
        return self.doc

    def _render_block(self, block: dict[str, Any]):
        btype = block.get("type")
        dispatch = {
            "cover": self._block_cover,
            "cvsu_header": self._block_cvsu_header,
            "heading": self._block_heading,
            "paragraph": self._block_paragraph,
            "bullets": self._block_bullets,
            "numbered": self._block_numbered,
            "table": self._block_table,
            "image": self._block_image,
            "image_grid": self._block_image_grid,
            "page_break": self._block_page_break,
            "signoff_grid": self._block_signoff_grid,
            "proposal_box": self._block_proposal_box,
            "callout": self._block_callout,
            "toc_table": self._block_toc_table,
        }
        handler = dispatch.get(btype)
        if handler is None:
            raise ValueError(f"Unknown block type in DOCX spec: {btype!r}")
        handler(block)

    # ------------------------------------------------------------------
    # Block Implementations
    # ------------------------------------------------------------------
    def _block_cvsu_header(self, block: dict[str, Any]):
        emblem_path = None
        raw_emblem = block.get("emblem")
        if raw_emblem:
            emblem_path = self._resolve_asset(raw_emblem)
        elif DEFAULT_EMBLEM.exists():
            emblem_path = DEFAULT_EMBLEM

        tbl = self.doc.add_table(rows=1, cols=3)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_table_borders(tbl, val="none")
        set_table_fixed_widths(tbl, [0.95, 4.6, 0.95])
        set_row_cant_split(tbl.rows[0])

        c_left, c_mid, c_right = tbl.rows[0].cells
        for c in (c_left, c_mid, c_right):
            c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(c, top=20, bottom=90, left=20, right=20)
            set_cell_borders(c, bottom={"val": "double", "sz": 12, "color": HEX_CVSU_GREEN})

        if emblem_path is not None:
            pl = c_left.paragraphs[0]
            pl.alignment = WD_ALIGN_PARAGRAPH.CENTER
            pl.paragraph_format.space_after = Pt(0)
            pl.add_run().add_picture(str(emblem_path), width=Inches(0.82))

        pm = c_mid.paragraphs[0]
        pm.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pm.paragraph_format.space_after = Pt(0)
        pm.paragraph_format.line_spacing = 1.15

        lines = [
            (block.get("republic", "Republic of the Philippines"), 9.5, HEX_INK, False, False),
            (block.get("university", "CAVITE STATE UNIVERSITY"), 13.0, HEX_CVSU_GREEN, True, False),
            (block.get("campus", "Don Severino delas Alas Campus"), 10.0, HEX_INK, True, False),
            (block.get("address", "Indang, Cavite"), 9.5, HEX_MUTED, False, False),
        ]
        if block.get("college", "COLLEGE OF ENGINEERING AND INFORMATION TECHNOLOGY"):
            lines.append((block.get("college", "COLLEGE OF ENGINEERING AND INFORMATION TECHNOLOGY"), 9.5, HEX_NAVY, True, False))
        if block.get("department", "Department of Computer Studies"):
            lines.append((block.get("department", "Department of Computer Studies"), 9.5, HEX_MUTED, False, True))

        for idx, (txt, sz, col, bld, itl) in enumerate(lines):
            if idx > 0:
                pm.add_run("\n")
            r = pm.add_run(txt)
            set_run_font(r, self.font_name, sz, col, bold=bld, italic=itl)

        c_right.paragraphs[0].paragraph_format.space_after = Pt(0)

        spacer = self.doc.add_paragraph()
        spacer.paragraph_format.space_after = Pt(6)

    def _block_cover(self, block: dict[str, Any]):
        variant = (block.get("variant") or "").lower()
        if not variant:
            if self.paper_type == "project_plan":
                variant = "project_plan"
            elif self.paper_type in ("srs", "tech_doc"):
                variant = "cvsu"
            else:
                variant = "clean"

        if variant == "cvsu":
            self._block_cvsu_header(block)
            p_sp = self.doc.add_paragraph()
            p_sp.paragraph_format.space_before = Pt(24)
            p_sp.paragraph_format.space_after = Pt(4)

            if block.get("docType"):
                p_dt = self.doc.add_paragraph()
                p_dt.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_dt.paragraph_format.space_after = Pt(10)
                r = p_dt.add_run(str(block["docType"]).upper())
                set_run_font(r, self.font_name, 12.0, HEX_CVSU_GREEN, bold=True)

            if block.get("title"):
                p_t = self.doc.add_paragraph()
                p_t.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_t.paragraph_format.space_after = Pt(10)
                p_t.paragraph_format.line_spacing = 1.25
                r = p_t.add_run(str(block["title"]))
                set_run_font(r, self.font_name, 16.0, HEX_NAVY, bold=True)

            if block.get("tagline"):
                p_tg = self.doc.add_paragraph()
                p_tg.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_tg.paragraph_format.space_after = Pt(22)
                r = p_tg.add_run(f"“{block['tagline']}”")
                set_run_font(r, self.font_name, 11.0, HEX_MUTED, italic=True)

            if block.get("fulfillment"):
                p_f = self.doc.add_paragraph()
                p_f.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_f.paragraph_format.space_before = Pt(10)
                p_f.paragraph_format.space_after = Pt(22)
                p_f.paragraph_format.left_indent = Inches(0.4)
                p_f.paragraph_format.right_indent = Inches(0.4)
                add_rich_runs(p_f, str(block["fulfillment"]), self.font_name, 10.5, HEX_INK)

            members = block.get("members") or []
            if members:
                p_lbl = self.doc.add_paragraph()
                p_lbl.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_lbl.paragraph_format.space_before = Pt(12)
                p_lbl.paragraph_format.space_after = Pt(6)
                r = p_lbl.add_run(block.get("submittedByLabel", "SUBMITTED BY:"))
                set_run_font(r, self.font_name, 9.5, HEX_MUTED, bold=True)

                for m in members:
                    pm = self.doc.add_paragraph()
                    pm.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    pm.paragraph_format.space_after = Pt(2.5)
                    text = f"{m['name']} — {m['role']}" if isinstance(m, dict) else str(m)
                    add_rich_runs(pm, text, self.font_name, 10.5, HEX_INK)

            if block.get("instructor") or block.get("course") or block.get("date"):
                p_sub = self.doc.add_paragraph()
                p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_sub.paragraph_format.space_before = Pt(22)
                p_sub.paragraph_format.space_after = Pt(4)
                if block.get("instructor"):
                    r = p_sub.add_run(f"Submitted to: {block['instructor']}\n")
                    set_run_font(r, self.font_name, 10.5, HEX_NAVY, bold=True)
                if block.get("course"):
                    line = str(block["course"])
                    if block.get("section"):
                        line += f"  |  {block['section']}"
                    r = p_sub.add_run(line + "\n")
                    set_run_font(r, self.font_name, 10.0, HEX_INK)
                if block.get("date"):
                    r = p_sub.add_run(str(block["date"]))
                    set_run_font(r, self.font_name, 10.5, HEX_NAVY, bold=True)

        elif variant == "project_plan":
            # Thick top rule
            p_top = self.doc.add_paragraph()
            p_top.paragraph_format.space_before = Pt(8)
            p_top.paragraph_format.space_after = Pt(22)
            set_paragraph_top_border(p_top, color=HEX_NAVY, sz=36)
            set_paragraph_bottom_border(p_top, color=HEX_ROYAL, sz=12)

            if block.get("kicker"):
                pk = self.doc.add_paragraph()
                pk.paragraph_format.space_after = Pt(6)
                r = pk.add_run(str(block["kicker"]).upper())
                set_run_font(r, "Arial", 10.0, HEX_ROYAL, bold=True)

            p_dt = self.doc.add_paragraph()
            p_dt.paragraph_format.space_after = Pt(8)
            r = p_dt.add_run(str(block.get("docType") or "Software Project Management Plan"))
            set_run_font(r, "Arial", 22.0, HEX_NAVY, bold=True)

            if block.get("title"):
                p_t = self.doc.add_paragraph()
                p_t.paragraph_format.space_after = Pt(6)
                r = p_t.add_run(str(block["title"]))
                set_run_font(r, "Arial", 13.0, HEX_INK, bold=True)

            if block.get("subtitle"):
                p_s = self.doc.add_paragraph()
                p_s.paragraph_format.space_after = Pt(20)
                r = p_s.add_run(str(block["subtitle"]))
                set_run_font(r, "Arial", 10.5, HEX_MUTED)

            meta_rows = block.get("metaRows") or []
            if meta_rows:
                self._block_table({
                    "headers": None,
                    "rows": [[
                        {"text": str(k), "bold": True, "fill": HEX_HEADER_BLUE_GREY},
                        {"text": str(v), "fill": "FFFFFF"},
                    ] for k, v in meta_rows],
                    "colWidths": [2.1, 4.4],
                    "striped": False,
                })

            p_bot = self.doc.add_paragraph()
            p_bot.paragraph_format.space_before = Pt(24)
            p_bot.paragraph_format.space_after = Pt(8)
            set_paragraph_top_border(p_bot, color=HEX_ROYAL, sz=12)
            set_paragraph_bottom_border(p_bot, color=HEX_NAVY, sz=36)

            if block.get("footerNote"):
                pf = self.doc.add_paragraph()
                pf.paragraph_format.space_after = Pt(4)
                r = pf.add_run(str(block["footerNote"]))
                set_run_font(r, "Arial", 9.0, HEX_MUTED)

        else:
            # Clean academic cover/header banner (Title Proposal & SWOT)
            p_bar = self.doc.add_paragraph()
            p_bar.paragraph_format.space_before = Pt(4)
            p_bar.paragraph_format.space_after = Pt(8)
            set_paragraph_top_border(p_bar, color=HEX_NAVY, sz=24)
            set_paragraph_bottom_border(p_bar, color=HEX_ROYAL, sz=8)
            if block.get("kicker"):
                rk = p_bar.add_run(str(block["kicker"]).upper() + "\n")
                set_run_font(rk, self.font_name, 9.0, HEX_ROYAL, bold=True)
            rt = p_bar.add_run(str(block.get("title") or self.meta.get("title") or "Document"))
            set_run_font(rt, self.font_name, 16.0, HEX_NAVY, bold=True)
            if block.get("subtitle"):
                rs = p_bar.add_run("\n" + str(block["subtitle"]))
                set_run_font(rs, self.font_name, 10.0, HEX_MUTED)

            meta_rows = block.get("metaRows") or []
            if meta_rows:
                self._block_table({
                    "headers": None,
                    "rows": [[
                        {"text": str(k), "bold": True, "fill": HEX_HEADER_BLUE_GREY},
                        {"text": str(v), "fill": "FFFFFF"},
                    ] for k, v in meta_rows],
                    "colWidths": [2.0, 4.5],
                    "striped": False,
                    "compact": True,
                })

        if block.get("pageBreakAfter", variant in ("cvsu", "project_plan")):
            self.doc.add_page_break()

    def _block_heading(self, block: dict[str, Any]):
        level = int(block.get("level", 1))
        level = max(1, min(4, level))
        if block.get("pageBreakBefore"):
            self.doc.add_page_break()
        p = self.doc.add_paragraph(style=f"Heading {level}")
        p.paragraph_format.keep_with_next = True
        size_map = {1: 14.0 if self.theme == "serif" else 13.5, 2: 12.0 if self.theme == "serif" else 11.5, 3: 10.5, 4: 10.0}
        color_map = {1: HEX_NAVY, 2: HEX_NAVY, 3: HEX_SUBHEADING, 4: "334155"}
        add_rich_runs(p, str(block.get("text", "")), self.font_name, size_map[level], color_map[level], base_bold=True)
        if level == 1 and block.get("underline", True):
            set_paragraph_bottom_border(p, color=HEX_NAVY, sz=10, space=3)

    def _block_paragraph(self, block: dict[str, Any]):
        p = self.doc.add_paragraph()
        default_align = WD_ALIGN_PARAGRAPH.JUSTIFY if self.theme == "serif" else WD_ALIGN_PARAGRAPH.LEFT
        p.alignment = align_enum(block.get("align"), default_align)
        if block.get("spaceAfter") is not None:
            p.paragraph_format.space_after = Pt(float(block["spaceAfter"]))
        if block.get("spaceBefore") is not None:
            p.paragraph_format.space_before = Pt(float(block["spaceBefore"]))
        if block.get("indentInches"):
            p.paragraph_format.left_indent = Inches(float(block["indentInches"]))
        if block.get("firstLineIndentInches"):
            p.paragraph_format.first_line_indent = Inches(float(block["firstLineIndentInches"]))
        if block.get("keepWithNext"):
            p.paragraph_format.keep_with_next = True

        size_pt = float(block.get("sizePt", self.body_pt))
        color_hex = str(block.get("color") or HEX_INK)
        runs = block.get("runs")
        if runs:
            for spec in runs:
                r = p.add_run(str(spec.get("text", "")))
                fn = "Courier New" if spec.get("code") else self.font_name
                set_run_font(
                    r,
                    fn,
                    float(spec.get("sizePt", size_pt - 1 if spec.get("code") else size_pt)),
                    str(spec.get("color") or (HEX_NAVY if spec.get("code") else color_hex)),
                    bold=bool(spec.get("bold", False)),
                    italic=bool(spec.get("italic", False)),
                    underline=bool(spec.get("underline", False)),
                )
        else:
            add_rich_runs(
                p,
                str(block.get("text", "")),
                self.font_name,
                size_pt,
                color_hex,
                base_bold=bool(block.get("bold", False)),
                base_italic=bool(block.get("italic", False)),
            )

    def _block_bullets(self, block: dict[str, Any]):
        items = block.get("items") or []
        for item in items:
            if isinstance(item, dict):
                text = str(item.get("text", ""))
                children = item.get("children") or []
            else:
                text = str(item)
                children = []
            p = self.doc.add_paragraph(style="List Bullet")
            p.paragraph_format.space_after = Pt(3)
            add_rich_runs(p, text, self.font_name, self.body_pt, HEX_INK)
            for child in children:
                pc = self.doc.add_paragraph(style="List Bullet 2")
                pc.paragraph_format.space_after = Pt(2)
                add_rich_runs(pc, str(child), self.font_name, self.body_pt - 0.5, HEX_INK)

    def _block_numbered(self, block: dict[str, Any]):
        items = block.get("items") or []
        start = int(block.get("start", 1))
        for idx, item in enumerate(items, start=start):
            if isinstance(item, dict):
                text = str(item.get("text", ""))
                children = item.get("children") or []
            else:
                text = str(item)
                children = []
            p = self.doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.35)
            p.paragraph_format.first_line_indent = Inches(-0.25)
            p.paragraph_format.space_after = Pt(3.5)
            p.paragraph_format.tab_stops.add_tab_stop(Inches(0.35), WD_TAB_ALIGNMENT.LEFT)
            r_num = p.add_run(f"{idx}.\t")
            set_run_font(r_num, self.font_name, self.body_pt, HEX_NAVY, bold=True)
            add_rich_runs(p, text, self.font_name, self.body_pt, HEX_INK)
            for child in children:
                pc = self.doc.add_paragraph(style="List Bullet 2")
                pc.paragraph_format.left_indent = Inches(0.6)
                pc.paragraph_format.space_after = Pt(2)
                add_rich_runs(pc, str(child), self.font_name, self.body_pt - 0.5, HEX_INK)

    def _compute_col_widths(self, num_cols: int, raw_widths: list[float] | None) -> list[float]:
        if not raw_widths or len(raw_widths) != num_cols:
            return [round(USABLE_WIDTH_IN / num_cols, 4)] * num_cols
        total = sum(float(x) for x in raw_widths)
        if total <= 0:
            return [round(USABLE_WIDTH_IN / num_cols, 4)] * num_cols
        # Scale proportionally to exact USABLE_WIDTH_IN
        return [round((float(x) / total) * USABLE_WIDTH_IN, 4) for x in raw_widths]

    def _block_table(self, block: dict[str, Any]):
        caption = block.get("caption")
        if caption:
            pc = self.doc.add_paragraph()
            pc.paragraph_format.keep_with_next = True
            pc.paragraph_format.space_before = Pt(8)
            pc.paragraph_format.space_after = Pt(4)
            add_rich_runs(pc, str(caption), self.font_name, 9.5, HEX_NAVY, base_bold=True)

        headers = block.get("headers")
        rows = block.get("rows") or []
        num_cols = len(headers) if headers else (len(rows[0]) if rows else 0)
        if num_cols == 0:
            return

        compact = bool(block.get("compact", False))
        striped = bool(block.get("striped", True))
        total_row = bool(block.get("totalRow", False))
        header_style = (block.get("headerStyle") or "blue_grey").lower()
        col_aligns = block.get("aligns") or []

        font_pt = 8.4 if compact else 9.0
        pad_v = 45 if compact else 70
        pad_h = 75 if compact else 100

        header_bg = {
            "blue_grey": HEX_HEADER_BLUE_GREY,
            "navy": HEX_NAVY,
            "green": HEX_CVSU_GREEN,
        }.get(header_style, HEX_HEADER_BLUE_GREY)
        header_fg = "FFFFFF" if header_style in ("navy", "green") else "0F172A"

        total_rows = (1 if headers else 0) + len(rows)
        tbl = self.doc.add_table(rows=total_rows, cols=num_cols)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_table_borders(tbl, color=HEX_BORDER, sz=4, val="single")

        col_widths = self._compute_col_widths(num_cols, block.get("colWidths"))

        row_cursor = 0
        if headers:
            hdr_row = tbl.rows[0]
            set_row_header(hdr_row)
            set_row_cant_split(hdr_row)
            for c_idx, h_val in enumerate(headers):
                cell = hdr_row.cells[c_idx]
                set_cell_shading(cell, header_bg)
                set_cell_margins(cell, top=pad_v, bottom=pad_v, left=pad_h, right=pad_h)
                cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
                p = cell.paragraphs[0]
                p.paragraph_format.space_after = Pt(0)
                p.paragraph_format.line_spacing = 1.1
                if c_idx < len(col_aligns):
                    p.alignment = align_enum(col_aligns[c_idx])
                add_rich_runs(p, str(h_val), self.font_name, font_pt, header_fg, base_bold=True)
            row_cursor = 1

        for r_idx, row_data in enumerate(rows):
            tr = tbl.rows[row_cursor + r_idx]
            set_row_cant_split(tr)
            is_total = total_row and (r_idx == len(rows) - 1)
            default_bg = HEX_TOTAL if is_total else (HEX_STRIPE if (striped and r_idx % 2 == 1) else None)

            c_idx = 0
            for raw_cell in row_data:
                if c_idx >= num_cols:
                    break
                if isinstance(raw_cell, dict):
                    txt = str(raw_cell.get("text", ""))
                    c_bold = bool(raw_cell.get("bold", is_total))
                    c_italic = bool(raw_cell.get("italic", False))
                    c_fill = raw_cell.get("fill") or default_bg
                    c_color = raw_cell.get("color") or (HEX_NAVY if is_total else HEX_INK)
                    c_align = raw_cell.get("align") or (col_aligns[c_idx] if c_idx < len(col_aligns) else "left")
                    col_span = int(raw_cell.get("colSpan", 1))
                else:
                    txt = str(raw_cell)
                    c_bold = is_total
                    c_italic = False
                    c_fill = default_bg
                    c_color = HEX_NAVY if is_total else HEX_INK
                    c_align = col_aligns[c_idx] if c_idx < len(col_aligns) else "left"
                    col_span = 1

                cell = tr.cells[c_idx]
                if col_span > 1 and c_idx + col_span - 1 < num_cols:
                    cell = cell.merge(tr.cells[c_idx + col_span - 1])

                if c_fill:
                    set_cell_shading(cell, c_fill)
                set_cell_margins(cell, top=pad_v, bottom=pad_v, left=pad_h, right=pad_h)
                if is_total:
                    set_cell_borders(
                        cell,
                        top={"val": "single", "sz": 10, "color": HEX_NAVY},
                        bottom={"val": "double", "sz": 8, "color": HEX_NAVY},
                    )
                cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
                p = cell.paragraphs[0]
                p.paragraph_format.space_after = Pt(0)
                p.paragraph_format.line_spacing = 1.12
                p.alignment = align_enum(c_align)
                add_rich_runs(p, txt, self.font_name, font_pt, c_color, base_bold=c_bold, base_italic=c_italic)
                c_idx += max(1, col_span)

        set_table_fixed_widths(tbl, col_widths)

        spacer = self.doc.add_paragraph()
        spacer.paragraph_format.space_after = Pt(5)

    def _fit_image_dimensions(self, img_path: Path, max_w_in: float, max_h_in: float) -> tuple[float, float]:
        with Image.open(img_path) as im:
            w_px, h_px = im.size
        if w_px <= 0 or h_px <= 0:
            return (min(max_w_in, MAX_IMAGE_WIDTH_IN), 3.0)
        aspect = w_px / h_px
        target_w = min(max_w_in, MAX_IMAGE_WIDTH_IN)
        target_h = target_w / aspect
        if target_h > max_h_in:
            target_h = max_h_in
            target_w = target_h * aspect
        return (round(target_w, 3), round(target_h, 3))

    def _block_image(self, block: dict[str, Any]):
        img_path = self._resolve_asset(block.get("path"))
        if img_path is None:
            return

        req_w = float(block.get("widthInches", MAX_IMAGE_WIDTH_IN))
        req_h = float(block.get("maxHeightInches", MAX_IMAGE_HEIGHT_IN))
        fit_w, _ = self._fit_image_dimensions(img_path, min(req_w, MAX_IMAGE_WIDTH_IN), req_h)

        caption = block.get("caption")
        p_img = self.doc.add_paragraph()
        p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_img.paragraph_format.space_before = Pt(6)
        p_img.paragraph_format.space_after = Pt(3 if caption else 8)
        if caption:
            p_img.paragraph_format.keep_with_next = True
        p_img.add_run().add_picture(str(img_path), width=Inches(fit_w))

        if caption:
            p_cap = self.doc.add_paragraph()
            p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_cap.paragraph_format.space_after = Pt(9)
            add_rich_runs(p_cap, str(caption), self.font_name, 9.0, HEX_MUTED, base_italic=True)

    def _block_image_grid(self, block: dict[str, Any]):
        images = block.get("images") or []
        if not images:
            return
        cols = max(1, min(4, int(block.get("columns", 2))))
        rows_count = (len(images) + cols - 1) // cols

        tbl = self.doc.add_table(rows=rows_count, cols=cols)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_table_borders(tbl, val="none")
        col_w = round(USABLE_WIDTH_IN / cols, 4)
        col_widths = [col_w] * cols

        max_cell_img_w = max(1.0, col_w - 0.25)
        default_max_h = float(block.get("maxHeightInches", 3.2))

        for idx, item in enumerate(images):
            r_i = idx // cols
            c_i = idx % cols
            row = tbl.rows[r_i]
            set_row_cant_split(row)
            cell = row.cells[c_i]
            set_cell_margins(cell, top=60, bottom=80, left=60, right=60)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP

            img_path = self._resolve_asset(item.get("path"))
            item_max_h = float(item.get("maxHeightInches", default_max_h))
            fit_w, _ = self._fit_image_dimensions(img_path, max_cell_img_w, item_max_h)

            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_after = Pt(3)
            p.add_run().add_picture(str(img_path), width=Inches(fit_w))

            if item.get("caption"):
                pc = cell.add_paragraph()
                pc.alignment = WD_ALIGN_PARAGRAPH.CENTER
                pc.paragraph_format.space_after = Pt(0)
                add_rich_runs(pc, str(item["caption"]), self.font_name, 8.5, HEX_MUTED, base_italic=True)

        set_table_fixed_widths(tbl, col_widths)

        if block.get("caption"):
            p_cap = self.doc.add_paragraph()
            p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_cap.paragraph_format.space_before = Pt(3)
            p_cap.paragraph_format.space_after = Pt(9)
            add_rich_runs(p_cap, str(block["caption"]), self.font_name, 9.0, HEX_MUTED, base_italic=True)
        else:
            sp = self.doc.add_paragraph()
            sp.paragraph_format.space_after = Pt(6)

    def _block_page_break(self, _block: dict[str, Any]):
        self.doc.add_page_break()

    def _block_signoff_grid(self, block: dict[str, Any]):
        if block.get("title"):
            pt = self.doc.add_paragraph()
            pt.paragraph_format.keep_with_next = True
            pt.paragraph_format.space_before = Pt(10)
            pt.paragraph_format.space_after = Pt(6)
            r = pt.add_run(str(block["title"]))
            set_run_font(r, self.font_name, 10.5, HEX_NAVY, bold=True)

        entries = block.get("entries") or []
        if not entries:
            return
        cols = max(1, min(3, int(block.get("columns", 2))))
        rows_count = (len(entries) + cols - 1) // cols

        tbl = self.doc.add_table(rows=rows_count, cols=cols)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_table_borders(tbl, val="none")
        col_widths = [round(USABLE_WIDTH_IN / cols, 4)] * cols

        for idx, entry in enumerate(entries):
            r_i = idx // cols
            c_i = idx % cols
            row = tbl.rows[r_i]
            set_row_cant_split(row)
            cell = row.cells[c_i]
            set_cell_margins(cell, top=180, bottom=90, left=100, right=100)

            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_after = Pt(2)
            if entry.get("label"):
                rl = p.add_run(str(entry["label"]) + "\n\n")
                set_run_font(rl, self.font_name, 8.8, HEX_MUTED)
            r_line = p.add_run("______________________________\n")
            set_run_font(r_line, self.font_name, 9.5, HEX_INK)
            r_name = p.add_run(str(entry.get("name", "")))
            set_run_font(r_name, self.font_name, 9.5, HEX_NAVY, bold=True)
            if entry.get("role"):
                r_role = p.add_run("\n" + str(entry["role"]))
                set_run_font(r_role, self.font_name, 8.8, HEX_MUTED, italic=True)
            if entry.get("dateLine"):
                r_date = p.add_run("\nDate: ___________________")
                set_run_font(r_date, self.font_name, 8.4, HEX_MUTED)

        set_table_fixed_widths(tbl, col_widths)
        sp = self.doc.add_paragraph()
        sp.paragraph_format.space_after = Pt(6)

    def _block_proposal_box(self, block: dict[str, Any]):
        recommended = bool(block.get("recommended", False))
        tbl = self.doc.add_table(rows=2, cols=1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_table_borders(tbl, color=HEX_NAVY, sz=10, val="single")
        set_table_fixed_widths(tbl, [USABLE_WIDTH_IN])

        # Header row
        hdr_row = tbl.rows[0]
        set_row_cant_split(hdr_row)
        c_hdr = hdr_row.cells[0]
        set_cell_shading(c_hdr, HEX_NAVY if recommended else HEX_HEADER_BLUE_GREY)
        set_cell_margins(c_hdr, top=95, bottom=95, left=140, right=140)
        ph = c_hdr.paragraphs[0]
        ph.paragraph_format.space_after = Pt(0)
        ph.paragraph_format.keep_with_next = True

        if block.get("badge"):
            rb = ph.add_run(str(block["badge"]).upper() + "\n")
            set_run_font(rb, "Arial", 8.0, "93C5FD" if recommended else HEX_ROYAL, bold=True)
        add_rich_runs(
            ph,
            str(block.get("title", "")),
            self.font_name,
            11.0,
            "FFFFFF" if recommended else HEX_NAVY,
            base_bold=True,
        )

        # Body row
        body_row = tbl.rows[1]
        if block.get("keepTogether", True):
            set_row_cant_split(body_row)
        c_body = body_row.cells[0]
        set_cell_shading(c_body, "FFFFFF")
        set_cell_margins(c_body, top=100, bottom=100, left=140, right=140)

        fields = block.get("fields") or []
        first_p = True
        for f in fields:
            p = c_body.paragraphs[0] if first_p else c_body.add_paragraph()
            first_p = False
            p.paragraph_format.space_before = Pt(0 if p is c_body.paragraphs[0] else 5)
            p.paragraph_format.space_after = Pt(2)
            if f.get("label"):
                rl = p.add_run(str(f["label"]) + ": ")
                set_run_font(rl, self.font_name, 9.5, HEX_NAVY, bold=True)
            if f.get("text"):
                add_rich_runs(p, str(f["text"]), self.font_name, 9.5, HEX_INK)
            for b in f.get("bullets") or []:
                pb = c_body.add_paragraph()
                pb.paragraph_format.left_indent = Inches(0.24)
                pb.paragraph_format.first_line_indent = Inches(-0.14)
                pb.paragraph_format.space_after = Pt(2)
                r_bul = pb.add_run("• ")
                set_run_font(r_bul, self.font_name, 9.3, HEX_ROYAL, bold=True)
                add_rich_runs(pb, str(b), self.font_name, 9.3, HEX_INK)

        sp = self.doc.add_paragraph()
        sp.paragraph_format.space_after = Pt(8)

    def _block_callout(self, block: dict[str, Any]):
        variant = (block.get("variant") or "info").lower()
        palette = {
            "info": (HEX_ROYAL, HEX_ROYAL_SOFT),
            "note": (HEX_CVSU_GREEN, HEX_GREEN_SOFT),
            "warning": (HEX_AMBER, HEX_AMBER_SOFT),
            "warn": (HEX_AMBER, HEX_AMBER_SOFT),
            "legacy": (HEX_NAVY, HEX_SLATE_SOFT),
        }
        accent, bg = palette.get(variant, (HEX_ROYAL, HEX_ROYAL_SOFT))

        tbl = self.doc.add_table(rows=1, cols=1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_table_borders(tbl, color=HEX_BORDER_LIGHT, sz=4, val="single")
        set_table_fixed_widths(tbl, [USABLE_WIDTH_IN])
        set_row_cant_split(tbl.rows[0])

        cell = tbl.rows[0].cells[0]
        set_cell_shading(cell, bg)
        set_cell_margins(cell, top=90, bottom=90, left=140, right=120)
        set_cell_borders(cell, left={"val": "single", "sz": 24, "color": accent})

        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(2 if block.get("text") or block.get("bullets") else 0)
        if block.get("title"):
            add_rich_runs(p, str(block["title"]), self.font_name, 9.5, HEX_NAVY, base_bold=True)
            if block.get("text"):
                p = cell.add_paragraph()
                p.paragraph_format.space_after = Pt(0)
        if block.get("text"):
            add_rich_runs(p, str(block["text"]), self.font_name, 9.4, HEX_INK)
        for b in block.get("bullets") or []:
            pb = cell.add_paragraph()
            pb.paragraph_format.left_indent = Inches(0.22)
            pb.paragraph_format.first_line_indent = Inches(-0.12)
            pb.paragraph_format.space_after = Pt(2)
            rb = pb.add_run("• ")
            set_run_font(rb, self.font_name, 9.2, accent, bold=True)
            add_rich_runs(pb, str(b), self.font_name, 9.2, HEX_INK)

        sp = self.doc.add_paragraph()
        sp.paragraph_format.space_after = Pt(6)

    def _block_toc_table(self, block: dict[str, Any]):
        title = block.get("title", "TABLE OF CONTENTS")
        pt = self.doc.add_paragraph()
        pt.paragraph_format.keep_with_next = True
        pt.paragraph_format.space_before = Pt(4)
        pt.paragraph_format.space_after = Pt(8)
        r = pt.add_run(str(title))
        set_run_font(r, self.font_name, 13.5, HEX_NAVY, bold=True)
        set_paragraph_bottom_border(pt, color=HEX_NAVY, sz=10, space=3)

        html_pages: dict[str, str] = {}
        if block.get("syncFromHtml"):
            html_path = self._resolve_asset(block["syncFromHtml"])
            if html_path:
                html_pages = parse_toc_pages_from_html(html_path)

        entries = block.get("entries") or []
        for entry in entries:
            level = int(entry.get("level", 1))
            num = str(entry.get("number", "")).strip()
            label = str(entry.get("title", "")).strip()
            target = str(entry.get("target", "")).strip()
            page = str(entry.get("page") or html_pages.get(target) or "").strip()

            p = self.doc.add_paragraph()
            indent_map = {1: 0.0, 2: 0.25, 3: 0.5}
            p.paragraph_format.left_indent = Inches(indent_map.get(level, 0.5))
            p.paragraph_format.space_before = Pt(3 if level == 1 else 0.5)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.tab_stops.add_tab_stop(
                Inches(USABLE_WIDTH_IN), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS
            )

            full_label = f"{num}  {label}" if num else label
            is_bold = level == 1
            font_pt = 10.0 if level == 1 else (9.5 if level == 2 else 9.0)
            color = HEX_NAVY if level == 1 else (HEX_INK if level == 2 else HEX_MUTED)

            r_lbl = p.add_run(full_label)
            set_run_font(r_lbl, self.font_name, font_pt, color, bold=is_bold)
            if page:
                r_tab = p.add_run("\t" + page)
                set_run_font(r_tab, self.font_name, font_pt, HEX_NAVY, bold=is_bold)

        if block.get("includeWordTocField"):
            enable_update_fields_on_open(self.doc)
            p_note = self.doc.add_paragraph()
            p_note.paragraph_format.space_before = Pt(6)
            p_note.paragraph_format.space_after = Pt(4)
            add_xml_field(
                p_note,
                'TOC \\o "1-3" \\h \\z \\u',
                self.font_name,
                9.0,
                HEX_MUTED,
                placeholder="(Right-click and select Update Field in Microsoft Word to refresh dynamic page numbers)",
            )

        if block.get("pageBreakAfter", True):
            self.doc.add_page_break()


def validate_docx_archive(docx_path: Path):
    with zipfile.ZipFile(docx_path, "r") as zf:
        names = set(zf.namelist())
        required = {"[Content_Types].xml", "word/document.xml"}
        missing = required - names
        if missing:
            raise RuntimeError(f"Invalid DOCX archive (missing {missing}): {docx_path}")
        for name in names:
            if name.endswith(".xml") or name.endswith(".rels"):
                ET.fromstring(zf.read(name))


def main():
    parser = argparse.ArgumentParser(description="Build a styled US Letter .docx from a structured JSON spec.")
    parser.add_argument("positional", nargs="*", help="[spec.json] [output.docx]")
    parser.add_argument("--input", "-i", dest="input_path", help="Path to input JSON spec")
    parser.add_argument("--output", "-o", dest="output_path", help="Path to output .docx file")
    args = parser.parse_args()

    in_raw = args.input_path or (args.positional[0] if len(args.positional) >= 1 else None)
    out_raw = args.output_path or (args.positional[1] if len(args.positional) >= 2 else None)

    if not in_raw:
        parser.error("Provide an input JSON spec path (positional or --input).")

    in_path = Path(in_raw).resolve()
    out_path = Path(out_raw).resolve() if out_raw else in_path.with_suffix(".docx")

    spec = json.loads(in_path.read_text(encoding="utf-8"))
    builder = DocxBuilder(spec, in_path.parent)
    doc = builder.build()

    out_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(out_path))
    validate_docx_archive(out_path)

    size_kb = out_path.stat().st_size / 1024.0
    print(f"[OK] {in_path.name} -> {out_path.name} ({size_kb:.1f} KB, valid OOXML)")


if __name__ == "__main__":
    main()
