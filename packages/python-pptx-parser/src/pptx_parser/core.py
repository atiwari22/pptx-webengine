"""Core extraction engine built on top of python-pptx."""

from __future__ import annotations

import asyncio
import base64
import io
import mimetypes
import os
import uuid
from dataclasses import dataclass
from typing import List, Optional, Tuple

from PIL import Image as PILImage
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE
from pptx.enum.shapes import MSO_SHAPE_TYPE
from pptx.util import Emu, Pt

from .models import (
    BaseElement,
    ChartElement,
    ChartSeries,
    ChartType,
    ColorModel,
    ElementType,
    FontModel,
    GroupElement,
    ImageElement,
    ParagraphRun,
    PresentationModel,
    PresentationTheme,
    ShapeElement,
    SlideLayoutMeta,
    SlideModel,
    SlideType,
    TableCell,
    TableElement,
    TextElement,
    TextParagraph,
    ThemeColor,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _uuid() -> str:
    return uuid.uuid4().hex[:12]


def _pt_to_px(pt: float, dpi: float = 96.0) -> float:
    return pt * (dpi / 72.0)


def _emu_to_px(emu: int) -> float:
    return emu / 914400.0 * 96.0


def _rgb_to_model(color: Optional[RGBColor]) -> Optional[ColorModel]:
    if color is None:
        return None
    try:
        return ColorModel(r=color[0], g=color[1], b=color[2])
    except Exception:
        return None


def _extract_font(font) -> FontModel:
    """Extract font styling from a python-pptx Font object."""
    color = None
    try:
        if font.color and font.color.rgb:
            color = _rgb_to_model(font.color.rgb)
    except Exception:
        pass
    return FontModel(
        name=font.name,
        size=_pt_to_px(font.size.pt) if font.size else None,
        bold=bool(font.bold),
        italic=bool(font.italic),
        underline=bool(font.underline),
        color=color,
    )


def _merge_font_with_para(run_font: FontModel, para_font) -> FontModel:
    """Merge run-level font with paragraph-level font as fallback.

    In python-pptx, font properties set via ``paragraph.font`` end up in
    ``<a:defRPr>`` while ``run.font`` reads ``<a:rPr>``.  When the run
    has no explicit value the attribute returns ``None``, so we must fall
    back to the paragraph default.
    """
    para_fm = _extract_font(para_font)
    return FontModel(
        name=run_font.name or para_fm.name,
        size=run_font.size if run_font.size is not None else para_fm.size,
        bold=run_font.bold or para_fm.bold,
        italic=run_font.italic or para_fm.italic,
        underline=run_font.underline or para_fm.underline,
        color=run_font.color or para_fm.color,
    )


def _extract_text_paragraphs(shape) -> List[TextParagraph]:
    paragraphs: List[TextParagraph] = []
    if not shape.has_text_frame:
        return paragraphs
    for para in shape.text_frame.paragraphs:
        runs: List[ParagraphRun] = []
        para_font_obj = para.font  # paragraph-level default run properties
        for run in para.runs:
            merged = _merge_font_with_para(_extract_font(run.font), para_font_obj)
            runs.append(
                ParagraphRun(
                    text=run.text,
                    font=merged,
                )
            )
        alignment = None
        if para.alignment is not None:
            raw = str(para.alignment)
            alignment = raw.split(".")[-1].lower().split()[0]

        # Bullet detection: explicit bullet marker, level > 0, or
        # paragraph XML contains <a:buChar>, <a:buAutoNum>, etc.
        is_bullet = para.level > 0
        if not is_bullet:
            try:
                pPr = para._p.find(
                    './/{http://schemas.openxmlformats.org/drawingml/2006/main}buChar'
                )
                if pPr is not None:
                    is_bullet = True
            except Exception:
                pass
        if not is_bullet:
            try:
                pPr = para._p.find(
                    './/{http://schemas.openxmlformats.org/drawingml/2006/main}buAutoNum'
                )
                if pPr is not None:
                    is_bullet = True
            except Exception:
                pass

        paragraphs.append(
            TextParagraph(
                runs=runs,
                level=para.level or 0,
                alignment=alignment,
                bullet=is_bullet,
            )
        )
    return paragraphs


def _chart_type_mapper(xl_type) -> ChartType:
    mapping = {
        XL_CHART_TYPE.COLUMN_CLUSTERED: ChartType.BAR,
        XL_CHART_TYPE.COLUMN_STACKED: ChartType.BAR,
        XL_CHART_TYPE.BAR_CLUSTERED: ChartType.BAR,
        XL_CHART_TYPE.BAR_STACKED: ChartType.BAR,
        XL_CHART_TYPE.LINE: ChartType.LINE,
        XL_CHART_TYPE.LINE_MARKED: ChartType.LINE,
        XL_CHART_TYPE.PIE: ChartType.PIE,
        XL_CHART_TYPE.DOUGHNUT: ChartType.DOUGHNUT,
        XL_CHART_TYPE.XY_SCATTER: ChartType.SCATTER,
        XL_CHART_TYPE.AREA: ChartType.AREA,
        XL_CHART_TYPE.RADAR: ChartType.RADAR,
    }
    return mapping.get(xl_type, ChartType.UNKNOWN)


def _extract_fill_color(shape) -> Optional[ColorModel]:
    try:
        fill = shape.fill
        if fill.type is not None and fill.fore_color and fill.fore_color.rgb:
            return _rgb_to_model(fill.fore_color.rgb)
    except Exception:
        pass
    return None


def _extract_line_color(shape) -> Optional[ColorModel]:
    try:
        line = shape.line
        if line.fill.type is not None and line.fill.fore_color and line.fill.fore_color.rgb:
            return _rgb_to_model(line.fill.fore_color.rgb)
    except Exception:
        pass
    return None


def _extract_line_width(shape) -> float:
    try:
        if shape.line and shape.line.width:
            return _pt_to_px(shape.line.width.pt)
    except Exception:
        pass
    return 0.0


# ---------------------------------------------------------------------------
# Options
# ---------------------------------------------------------------------------


@dataclass
class ConversionOptions:
    extract_images: bool = True
    image_format: str = "png"
    image_max_size: Optional[Tuple[int, int]] = (1920, 1080)
    image_output_dir: Optional[str] = None
    include_notes: bool = False
    include_hidden_slides: bool = False


# ---------------------------------------------------------------------------
# Image helpers
# ---------------------------------------------------------------------------


def _process_image_bytes(
    image_bytes: bytes,
    options: ConversionOptions,
) -> Tuple[str, str]:
    """Resize and encode image bytes; returns (mime_type, base64_string)."""
    fmt = options.image_format.lower()
    mime = mimetypes.types_map.get(f".{fmt}", "image/png")
    img = PILImage.open(io.BytesIO(image_bytes))
    if img.mode in ("RGBA", "P"):
        img = img.convert("RGB")
    if options.image_max_size:
        img.thumbnail(options.image_max_size)
    buf = io.BytesIO()
    img.save(buf, format=fmt.upper())
    encoded = base64.b64encode(buf.getvalue()).decode("ascii")
    return mime, encoded


def _extract_image(shape, options: ConversionOptions) -> Optional[ImageElement]:
    try:
        if shape.shape_type != MSO_SHAPE_TYPE.PICTURE:
            return None
        blob = shape.image.blob
        mime, b64 = _process_image_bytes(blob, options)
        return ImageElement(
            id=_uuid(),
            left=_emu_to_px(shape.left),
            top=_emu_to_px(shape.top),
            width=_emu_to_px(shape.width),
            height=_emu_to_px(shape.height),
            rotation=getattr(shape, "rotation", 0.0),
            mime_type=mime,
            base64_data=b64,
            alt_text=getattr(shape, "alt_text", None),
            fill_color=_extract_fill_color(shape),
            stroke_color=_extract_line_color(shape),
            stroke_width=_extract_line_width(shape),
        )
    except Exception:
        return None


# ---------------------------------------------------------------------------
# Shape dispatch
# ---------------------------------------------------------------------------


def _extract_shape(shape, options: ConversionOptions) -> Optional[BaseElement]:
    """Dispatch a single shape to the correct element extractor."""
    if shape.shape_type == MSO_SHAPE_TYPE.GROUP:
        children: List[BaseElement] = []
        for child in shape.shapes:
            el = _extract_shape(child, options)
            if el:
                children.append(el)
        return GroupElement(
            id=_uuid(),
            left=_emu_to_px(shape.left),
            top=_emu_to_px(shape.top),
            width=_emu_to_px(shape.width),
            height=_emu_to_px(shape.height),
            rotation=getattr(shape, "rotation", 0.0),
            children=children,
        )

    if shape.shape_type == MSO_SHAPE_TYPE.TABLE:
        return _extract_table(shape, options)

    if shape.shape_type == MSO_SHAPE_TYPE.CHART:
        return _extract_chart(shape, options)

    if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
        if options.extract_images:
            return _extract_image(shape, options)
        return None

    paragraphs = _extract_text_paragraphs(shape)
    if paragraphs and any(p.runs for p in paragraphs):
        return TextElement(
            id=_uuid(),
            left=_emu_to_px(shape.left),
            top=_emu_to_px(shape.top),
            width=_emu_to_px(shape.width),
            height=_emu_to_px(shape.height),
            rotation=getattr(shape, "rotation", 0.0),
            paragraphs=paragraphs,
            fill_color=_extract_fill_color(shape),
            stroke_color=_extract_line_color(shape),
            stroke_width=_extract_line_width(shape),
        )

    return ShapeElement(
        id=_uuid(),
        left=_emu_to_px(shape.left),
        top=_emu_to_px(shape.top),
        width=_emu_to_px(shape.width),
        height=_emu_to_px(shape.height),
        rotation=getattr(shape, "rotation", 0.0),
        shape_type=str(shape.shape_type).split(".")[-1].lower() if shape.shape_type else None,
        text=shape.text if shape.has_text_frame else None,
        fill_color=_extract_fill_color(shape),
        stroke_color=_extract_line_color(shape),
        stroke_width=_extract_line_width(shape),
    )


# ---------------------------------------------------------------------------
# Table extraction
# ---------------------------------------------------------------------------


def _extract_table(shape, options: ConversionOptions) -> TableElement:
    table = shape.table
    rows = len(table.rows)
    cols = len(table.columns)
    cells: List[List[TableCell]] = []
    for row in table.rows:
        row_cells: List[TableCell] = []
        for cell in row.cells:
            fill = None
            try:
                if cell.fill and cell.fill.fore_color and cell.fill.fore_color.rgb:
                    fill = _rgb_to_model(cell.fill.fore_color.rgb)
            except Exception:
                pass
            font = FontModel()
            try:
                if cell.text_frame and cell.text_frame.paragraphs:
                    first_para = cell.text_frame.paragraphs[0]
                    if first_para.runs:
                        font = _extract_font(first_para.runs[0].font)
            except Exception:
                pass
            alignment = None
            try:
                if cell.vertical_anchor is not None:
                    alignment = str(cell.vertical_anchor).split(".")[-1].lower()
            except Exception:
                pass
            row_cells.append(
                TableCell(
                    text=cell.text,
                    fill_color=fill,
                    font=font,
                    alignment=alignment,
                )
            )
        cells.append(row_cells)
    return TableElement(
        id=_uuid(),
        left=_emu_to_px(shape.left),
        top=_emu_to_px(shape.top),
        width=_emu_to_px(shape.width),
        height=_emu_to_px(shape.height),
        rotation=getattr(shape, "rotation", 0.0),
        rows=rows,
        cols=cols,
        cells=cells,
        fill_color=_extract_fill_color(shape),
        stroke_color=_extract_line_color(shape),
        stroke_width=_extract_line_width(shape),
    )


# ---------------------------------------------------------------------------
# Chart extraction
# ---------------------------------------------------------------------------


def _extract_chart(shape, options: ConversionOptions) -> ChartElement:
    chart = shape.chart
    chart_type = ChartType.UNKNOWN
    try:
        chart_type = _chart_type_mapper(chart.chart_type)
    except Exception:
        pass

    categories: List[str] = []
    try:
        if chart.plots and chart.plots[0].categories:
            categories = [str(c.label) if c.label else "" for c in chart.plots[0].categories]
    except Exception:
        pass

    series_list: List[ChartSeries] = []
    try:
        for ser in chart.series:
            color = None
            if ser.format and ser.format.line and ser.format.line.fill:
                try:
                    color = _rgb_to_model(ser.format.line.fill.fore_color.rgb)
                except Exception:
                    pass
            series_list.append(
                ChartSeries(
                    name=ser.name or "",
                    values=[float(v) for v in ser.values] if ser.values else [],
                    color=color,
                )
            )
    except Exception:
        pass

    title = None
    try:
        if chart.has_title and chart.chart_title.text_frame:
            title = chart.chart_title.text_frame.text
    except Exception:
        pass

    return ChartElement(
        id=_uuid(),
        left=_emu_to_px(shape.left),
        top=_emu_to_px(shape.top),
        width=_emu_to_px(shape.width),
        height=_emu_to_px(shape.height),
        rotation=getattr(shape, "rotation", 0.0),
        chart_type=chart_type,
        categories=categories,
        series=series_list,
        title=title,
        fill_color=_extract_fill_color(shape),
        stroke_color=_extract_line_color(shape),
        stroke_width=_extract_line_width(shape),
    )


# ---------------------------------------------------------------------------
# Slide classification & layout analysis
# ---------------------------------------------------------------------------


def _is_title_element(element: BaseElement) -> bool:
    """Heuristic: is this element likely a title?

    Checks the first paragraph's first run.  A single-paragraph text box
    with a large font is a clear title; a multi-paragraph box whose first
    paragraph is title-sized (and remaining are smaller) also qualifies.
    """
    if element.type != ElementType.TEXT:
        return False
    text_el: TextElement = element
    paras = text_el.paragraphs
    if not paras:
        return False
    run = paras[0].runs[0] if paras[0].runs else None
    if not run:
        return False
    font = run.font
    if not font:
        return False
    is_title_font = (font.size and font.size > 28) or (font.bold and font.size and font.size > 20)
    if len(paras) == 1:
        return is_title_font
    # Multi-paragraph: if all paragraphs with content have title-sized font,
    # it's a multi-line title. If some have small font, it's a title + body
    # mix — still counts as a title element if the first paragraph is title.
    if is_title_font:
        has_body_text = False
        for p in paras[1:]:
            if p.runs:
                sub_font = p.runs[0].font
                if sub_font and sub_font.size:
                    sub_is_title = (sub_font.size > 28) or (sub_font.bold and sub_font.size > 20)
                    if not sub_is_title:
                        has_body_text = True
                        break
        # It's a title if either all paragraphs are title-sized,
        # or it's a short element (<=3 paragraphs with title first)
        non_empty = [p for p in paras if p.runs and any(r.text.strip() for r in p.runs)]
        if not has_body_text or len(non_empty) <= 3:
            return True
    return False


def _is_subtitle_element(element: BaseElement) -> bool:
    """Heuristic: is this element likely a subtitle?"""
    if element.type != ElementType.TEXT:
        return False
    text_el: TextElement = element
    paras = text_el.paragraphs
    if not paras or len(paras) != 1:
        return False
    run = paras[0].runs[0] if paras[0].runs else None
    if not run:
        return False
    font = run.font
    if not font:
        return False
    return (font.size is not None and font.size > 18 and font.size <= 28
            and not _is_title_element(element))


def _has_bullets(elements: List[BaseElement]) -> bool:
    for el in elements:
        if el.type != ElementType.TEXT:
            continue
        for para in el.paragraphs:
            if para.bullet or para.level > 0:
                return True
    return False


def _detect_columns(elements: List[BaseElement], slide_width: float) -> int:
    """Detect multi-column layout by analyzing horizontal element distribution."""
    texts = [e for e in elements if e.type == ElementType.TEXT]
    if len(texts) < 2:
        return 1

    # Sort by left position
    texts_sorted = sorted(texts, key=lambda e: e.left)

    # Find gaps in the middle of the slide
    mid = slide_width / 2
    gaps = []
    for i in range(len(texts_sorted) - 1):
        gap = texts_sorted[i + 1].left - (texts_sorted[i].left + texts_sorted[i].width)
        if gap > slide_width * 0.05:  # 5% of slide width
            gaps.append(gap)

    if not gaps:
        return 1

    avg_gap = sum(gaps) / len(gaps)
    if avg_gap > slide_width * 0.15:
        return 2
    return 1


def _classify_slide(
    elements: List[BaseElement],
    slide_width: float,
    slide_height: float,
) -> SlideType:
    """Dynamically classify a slide based on its element composition."""
    num = len(elements)
    if num == 0:
        return SlideType.SPARSE

    text_count = sum(1 for e in elements if e.type == ElementType.TEXT)
    table_count = sum(1 for e in elements if e.type == ElementType.TABLE)
    chart_count = sum(1 for e in elements if e.type == ElementType.CHART)
    image_count = sum(1 for e in elements if e.type == ElementType.IMAGE)
    shape_count = sum(1 for e in elements if e.type == ElementType.SHAPE)

    has_title = any(_is_title_element(e) for e in elements)
    has_subtitle = any(_is_subtitle_element(e) for e in elements)
    has_bullets = _has_bullets(elements)

    # Data-heavy: tables + charts dominate
    if table_count + chart_count >= 2:
        return SlideType.DATA_HEAVY

    # Chart focus
    if chart_count >= 1 and text_count <= 2:
        return SlideType.CHART_FOCUS

    # Table focus
    if table_count >= 1 and text_count <= 2:
        return SlideType.TABLE_FOCUS

    # Image gallery — but detect "section header with decorative banners"
    # If exactly 2 images of the same size (banners) + a title, classify as section_header
    if image_count >= 2 and text_count <= 2:
        images = [e for e in elements if e.type == ElementType.IMAGE]
        if (
            image_count == 2
            and has_title
            and abs(images[0].width - images[1].width) < 5
            and abs(images[0].height - images[1].height) < 5
        ):
            return SlideType.SECTION_HEADER
        return SlideType.IMAGE_GALLERY

    # Two content
    columns = _detect_columns(elements, slide_width)
    if columns >= 2 and num >= 3:
        return SlideType.TWO_CONTENT

    # Title slide: title + subtitle, minimal — check BEFORE section_header
    if has_title and has_subtitle and num <= 3:
        return SlideType.TITLE_SLIDE

    # Section header: large title, sparse, no subtitle
    if has_title and num <= 2 and not has_subtitle and not has_bullets:
        return SlideType.SECTION_HEADER

    # Title + content
    if has_title and (text_count >= 2 or has_bullets) and table_count == 0 and chart_count == 0:
        return SlideType.TITLE_CONTENT

    # Mixed rich: 4+ elements with at least 3 distinct element types present
    types_present = sum([text_count > 0, table_count > 0, chart_count > 0, image_count > 0])
    if num >= 4 and types_present >= 3:
        return SlideType.MIXED_RICH

    # Sparse
    if num <= 2:
        return SlideType.SPARSE

    return SlideType.UNKNOWN


def _build_layout_meta(
    elements: List[BaseElement],
    slide_width: float,
    slide_height: float,
) -> SlideLayoutMeta:
    """Build spatial layout metadata for a slide."""
    text_count = sum(1 for e in elements if e.type == ElementType.TEXT)
    table_count = sum(1 for e in elements if e.type == ElementType.TABLE)
    chart_count = sum(1 for e in elements if e.type == ElementType.CHART)
    image_count = sum(1 for e in elements if e.type == ElementType.IMAGE)
    shape_count = sum(1 for e in elements if e.type == ElementType.SHAPE)

    total_area = slide_width * slide_height
    content_area = sum(e.width * e.height for e in elements)
    density = (content_area / total_area * 100) if total_area > 0 else 0.0

    # Detect dominant element type
    counts = {
        "text": text_count,
        "table": table_count,
        "chart": chart_count,
        "image": image_count,
        "shape": shape_count,
    }
    dominant = max(counts, key=counts.get) if counts else None
    if counts.get(dominant, 0) == 0:
        dominant = None

    return SlideLayoutMeta(
        num_elements=len(elements),
        text_elements=text_count,
        table_elements=table_count,
        chart_elements=chart_count,
        image_elements=image_count,
        shape_elements=shape_count,
        content_density=round(density, 2),
        has_title=any(_is_title_element(e) for e in elements),
        has_subtitle=any(_is_subtitle_element(e) for e in elements),
        has_bullets=_has_bullets(elements),
        columns_detected=_detect_columns(elements, slide_width),
        dominant_element=dominant,
    )


# ---------------------------------------------------------------------------
# Theme extraction
# ---------------------------------------------------------------------------


def _extract_theme(prs: Presentation) -> PresentationTheme:
    """Extract the presentation's color theme from the theme XML part."""
    theme = PresentationTheme()
    try:
        from lxml import etree  # always available when python-pptx is installed
        from pptx.opc.constants import RELATIONSHIP_TYPE as RT

        # Slide master's related theme part — parse from blob
        master = prs.slide_masters[0]
        theme_part = master.part.part_related_by(RT.THEME)
        theme_element = etree.fromstring(theme_part.blob)

        nsmap = {
            'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
        }

        # Color scheme lives at <a:theme>/<a:themeElements>/<a:clrScheme>
        clr_scheme = theme_element.find('.//a:themeElements/a:clrScheme', nsmap)
        if clr_scheme is None:
            return theme

        # Map XML tag names to our model field names
        tag_to_field = {
            'dk1': 'dark1',
            'dk2': None,       # we don't model dark2
            'lt1': 'light1',
            'lt2': None,       # we don't model light2
            'accent1': 'accent1',
            'accent2': 'accent2',
            'accent3': 'accent3',
            'accent4': 'accent4',
            'accent5': 'accent5',
            'accent6': 'accent6',
        }

        color_map = {}
        for child in clr_scheme:
            local = etree.QName(child.tag).localname
            field = tag_to_field.get(local)
            if field is None:
                continue

            # Each child has either <a:srgbClr val="4472C4"/>
            # or <a:sysClr val="windowText" lastClr="000000"/>
            srgb = child.find('a:srgbClr', nsmap)
            if srgb is not None:
                hex_val = srgb.get('val', '')
                if len(hex_val) == 6:
                    color_map[field] = ColorModel(
                        r=int(hex_val[0:2], 16),
                        g=int(hex_val[2:4], 16),
                        b=int(hex_val[4:6], 16),
                    )
                continue

            sys_clr = child.find('a:sysClr', nsmap)
            if sys_clr is not None:
                hex_val = sys_clr.get('lastClr', '')
                if len(hex_val) == 6:
                    color_map[field] = ColorModel(
                        r=int(hex_val[0:2], 16),
                        g=int(hex_val[2:4], 16),
                        b=int(hex_val[4:6], 16),
                    )

        theme.primary = color_map.get('accent1')
        theme.secondary = color_map.get('accent2')
        theme.accent1 = color_map.get('accent1')
        theme.accent2 = color_map.get('accent2')
        theme.accent3 = color_map.get('accent3')
        theme.accent4 = color_map.get('accent4')
        theme.accent5 = color_map.get('accent5')
        theme.accent6 = color_map.get('accent6')
        theme.dark1 = color_map.get('dark1')
        theme.light1 = color_map.get('light1')
        theme.background = color_map.get('light1')   # light1 = background
        theme.text = color_map.get('dark1')           # dark1 = text
    except Exception:
        pass
    return theme


def _detect_deck_type(slides: List[SlideModel]) -> str:
    """Classify the entire presentation based on slide composition."""
    if not slides:
        return "unknown"

    type_counts = {}
    for s in slides:
        t = s.slide_type.value
        type_counts[t] = type_counts.get(t, 0) + 1

    total = len(slides)

    # Dashboard: lots of data slides
    data_ratio = (type_counts.get('data_heavy', 0) +
                  type_counts.get('chart_focus', 0) +
                  type_counts.get('table_focus', 0)) / total
    if data_ratio > 0.4:
        return "dashboard"

    # Report: mostly title_content with some data
    content_ratio = type_counts.get('title_content', 0) / total
    if content_ratio > 0.5 and data_ratio > 0.1:
        return "report"

    # Pitch deck: title slides + section headers + sparse content
    title_ratio = (type_counts.get('title_slide', 0) +
                   type_counts.get('section_header', 0)) / total
    if title_ratio > 0.2:
        return "pitch_deck"

    # Image gallery
    image_ratio = type_counts.get('image_gallery', 0) / total
    if image_ratio > 0.3:
        return "gallery"

    # Mixed
    if data_ratio > 0.1:
        return "report"

    return "presentation"


# ---------------------------------------------------------------------------
# Slide & presentation extraction
# ---------------------------------------------------------------------------


def _extract_slide(slide, index: int, options: ConversionOptions, slide_width: float, slide_height: float) -> SlideModel:
    bg_color = None
    try:
        if slide.background.fill.type is not None:
            bg_color = _rgb_to_model(slide.background.fill.fore_color.rgb)
    except Exception:
        pass

    notes = None
    if options.include_notes and slide.has_notes_slide:
        notes = slide.notes_slide.notes_text_frame.text

    elements: List[BaseElement] = []
    for shape in slide.shapes:
        el = _extract_shape(shape, options)
        if el is not None:
            elements.append(el)

    # Classification
    slide_type = _classify_slide(elements, slide_width, slide_height)
    layout_meta = _build_layout_meta(elements, slide_width, slide_height)

    return SlideModel(
        index=index,
        name=slide.name,
        background_color=bg_color,
        notes=notes,
        elements=elements,
        slide_type=slide_type,
        layout_meta=layout_meta,
    )


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------


def _open_pptx(file_path: str):
    """Synchronous wrapper around python-pptx Presentation."""
    return Presentation(file_path)


async def convert_pptx_to_json(
    file_path: str,
    options: Optional[ConversionOptions] = None,
) -> PresentationModel:
    """Asynchronously convert a .pptx file to a validated JSON model.

    Parameters
    ----------
    file_path: str
        Absolute or relative path to the PowerPoint file.
    options: ConversionOptions, optional
        Fine-tune image extraction, notes inclusion, etc.

    Returns
    -------
    PresentationModel
        Fully validated Pydantic model including slide classification,
        layout metadata, and extracted theme colors.
    """
    opts = options or ConversionOptions()

    loop = asyncio.get_event_loop()
    prs = await loop.run_in_executor(None, _open_pptx, file_path)

    slide_width = _emu_to_px(prs.slide_width) if prs.slide_width else None
    slide_height = _emu_to_px(prs.slide_height) if prs.slide_height else None

    slides: List[SlideModel] = []
    for idx, slide in enumerate(prs.slides, start=1):
        slides.append(_extract_slide(slide, idx, opts, slide_width or 1280, slide_height or 720))

    # Extract theme and classify deck
    theme = _extract_theme(prs)
    deck_type = _detect_deck_type(slides)

    return PresentationModel(
        file_name=os.path.basename(file_path),
        slide_width=slide_width,
        slide_height=slide_height,
        slides=slides,
        total_slides=len(slides),
        theme=theme,
        detected_deck_type=deck_type,
    )
