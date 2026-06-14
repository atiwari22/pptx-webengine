"""python-pptx-parser – Asynchronous PowerPoint to structured JSON converter."""

__version__ = "0.1.0"

from .core import convert_pptx_to_json, ConversionOptions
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
)

__all__ = [
    "__version__",
    "convert_pptx_to_json",
    "ConversionOptions",
    "BaseElement",
    "ChartElement",
    "ChartSeries",
    "ChartType",
    "ColorModel",
    "ElementType",
    "FontModel",
    "GroupElement",
    "ImageElement",
    "ParagraphRun",
    "PresentationModel",
    "PresentationTheme",
    "ShapeElement",
    "SlideLayoutMeta",
    "SlideModel",
    "SlideType",
    "TableCell",
    "TableElement",
    "TextElement",
    "TextParagraph",
]
