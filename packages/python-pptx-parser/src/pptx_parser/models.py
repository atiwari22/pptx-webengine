"""Pydantic models enforcing the output contract between backend and frontend."""

from __future__ import annotations

from enum import Enum
from typing import Any, List, Optional, Union

from pydantic import BaseModel, Field


class ElementType(str, Enum):
    TEXT = "text"
    TABLE = "table"
    CHART = "chart"
    IMAGE = "image"
    SHAPE = "shape"
    GROUP = "group"


class ChartType(str, Enum):
    BAR = "bar"
    LINE = "line"
    PIE = "pie"
    DOUGHNUT = "doughnut"
    SCATTER = "scatter"
    AREA = "area"
    RADAR = "radar"
    UNKNOWN = "unknown"


class SlideType(str, Enum):
    """Dynamically detected slide archetypes based on element composition."""
    TITLE_SLIDE = "title_slide"           # Big title + subtitle, minimal other content
    TITLE_CONTENT = "title_content"       # Title + body text / bullets
    SECTION_HEADER = "section_header"       # Large title, divider feel, often sparse
    TWO_CONTENT = "two_content"           # Two distinct content zones
    DATA_HEAVY = "data_heavy"             # Tables + charts dominate
    IMAGE_GALLERY = "image_gallery"       # Mostly images
    CHART_FOCUS = "chart_focus"           # Single or multiple charts
    TABLE_FOCUS = "table_focus"           # Single or multiple tables
    MIXED_RICH = "mixed_rich"             # Diverse: text + images + charts
    SPARSE = "sparse"                     # Very few elements
    UNKNOWN = "unknown"


class ColorModel(BaseModel):
    r: int = Field(..., ge=0, le=255)
    g: int = Field(..., ge=0, le=255)
    b: int = Field(..., ge=0, le=255)
    a: Optional[int] = Field(default=None, ge=0, le=255)


class FontModel(BaseModel):
    name: Optional[str] = None
    size: Optional[float] = None
    bold: bool = False
    italic: bool = False
    underline: bool = False
    color: Optional[ColorModel] = None


class ParagraphRun(BaseModel):
    text: str
    font: FontModel = Field(default_factory=FontModel)


class TextParagraph(BaseModel):
    runs: List[ParagraphRun] = Field(default_factory=list)
    level: int = 0
    alignment: Optional[str] = None
    bullet: bool = False


class TextElement(BaseModel):
    type: ElementType = ElementType.TEXT
    id: str
    left: float
    top: float
    width: float
    height: float
    rotation: float = 0.0
    paragraphs: List[TextParagraph] = Field(default_factory=list)
    fill_color: Optional[ColorModel] = None
    stroke_color: Optional[ColorModel] = None
    stroke_width: float = 0.0


class TableCell(BaseModel):
    text: str = ""
    row_span: int = 1
    col_span: int = 1
    fill_color: Optional[ColorModel] = None
    font: FontModel = Field(default_factory=FontModel)
    alignment: Optional[str] = None
    vertical_alignment: Optional[str] = None


class TableElement(BaseModel):
    type: ElementType = ElementType.TABLE
    id: str
    left: float
    top: float
    width: float
    height: float
    rotation: float = 0.0
    rows: int
    cols: int
    cells: List[List[TableCell]] = Field(default_factory=list)
    fill_color: Optional[ColorModel] = None
    stroke_color: Optional[ColorModel] = None
    stroke_width: float = 0.0


class ChartSeries(BaseModel):
    name: str = ""
    values: List[float] = Field(default_factory=list)
    color: Optional[ColorModel] = None


class ChartElement(BaseModel):
    type: ElementType = ElementType.CHART
    id: str
    left: float
    top: float
    width: float
    height: float
    rotation: float = 0.0
    chart_type: ChartType = ChartType.UNKNOWN
    categories: List[str] = Field(default_factory=list)
    series: List[ChartSeries] = Field(default_factory=list)
    title: Optional[str] = None
    fill_color: Optional[ColorModel] = None
    stroke_color: Optional[ColorModel] = None
    stroke_width: float = 0.0


class ImageElement(BaseModel):
    type: ElementType = ElementType.IMAGE
    id: str
    left: float
    top: float
    width: float
    height: float
    rotation: float = 0.0
    mime_type: Optional[str] = None
    base64_data: Optional[str] = None
    file_path: Optional[str] = None
    alt_text: Optional[str] = None
    fill_color: Optional[ColorModel] = None
    stroke_color: Optional[ColorModel] = None
    stroke_width: float = 0.0


class ShapeElement(BaseModel):
    type: ElementType = ElementType.SHAPE
    id: str
    left: float
    top: float
    width: float
    height: float
    rotation: float = 0.0
    shape_type: Optional[str] = None
    text: Optional[str] = None
    fill_color: Optional[ColorModel] = None
    stroke_color: Optional[ColorModel] = None
    stroke_width: float = 0.0


class GroupElement(BaseModel):
    type: ElementType = ElementType.GROUP
    id: str
    left: float
    top: float
    width: float
    height: float
    rotation: float = 0.0
    children: List[Any] = Field(default_factory=list)
    fill_color: Optional[ColorModel] = None
    stroke_color: Optional[ColorModel] = None
    stroke_width: float = 0.0


BaseElement = Union[
    TextElement,
    TableElement,
    ChartElement,
    ImageElement,
    ShapeElement,
    GroupElement,
]


class SlideLayoutMeta(BaseModel):
    """Spatial layout metadata for a single slide."""
    num_elements: int = 0
    text_elements: int = 0
    table_elements: int = 0
    chart_elements: int = 0
    image_elements: int = 0
    shape_elements: int = 0
    content_density: float = 0.0   # elements per 100k px^2
    has_title: bool = False
    has_subtitle: bool = False
    has_bullets: bool = False
    columns_detected: int = 1       # 1, 2, or 3 columns
    dominant_element: Optional[str] = None


class SlideModel(BaseModel):
    index: int
    name: Optional[str] = None
    width: Optional[float] = None
    height: Optional[float] = None
    background_color: Optional[ColorModel] = None
    background_image: Optional[str] = None
    notes: Optional[str] = None
    elements: List[BaseElement] = Field(default_factory=list)
    slide_type: SlideType = SlideType.UNKNOWN
    layout_meta: SlideLayoutMeta = Field(default_factory=SlideLayoutMeta)


class ThemeColor(BaseModel):
    name: str
    color: ColorModel


class PresentationTheme(BaseModel):
    """Extracted color theme from the .pptx file."""
    primary: Optional[ColorModel] = None
    secondary: Optional[ColorModel] = None
    accent1: Optional[ColorModel] = None
    accent2: Optional[ColorModel] = None
    accent3: Optional[ColorModel] = None
    accent4: Optional[ColorModel] = None
    accent5: Optional[ColorModel] = None
    accent6: Optional[ColorModel] = None
    dark1: Optional[ColorModel] = None
    light1: Optional[ColorModel] = None
    background: Optional[ColorModel] = None
    text: Optional[ColorModel] = None


class PresentationModel(BaseModel):
    file_name: str = ""
    slide_width: Optional[float] = None
    slide_height: Optional[float] = None
    slides: List[SlideModel] = Field(default_factory=list)
    total_slides: int = 0
    theme: PresentationTheme = Field(default_factory=PresentationTheme)
    detected_deck_type: Optional[str] = None   # e.g. "report", "dashboard", "pitch_deck"
