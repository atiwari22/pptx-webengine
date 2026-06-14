"""Generate a sample .pptx file for immediate demo testing.

Creates a 4-slide deck that exercises multiple slide types:
  Slide 1 → title_slide  (large title + subtitle)
  Slide 2 → title_content (title + bullet list)
  Slide 3 → table_focus  (title + data table)
  Slide 4 → chart_focus  (title + bar chart)
"""

from pptx import Presentation
from pptx.chart.data import ChartData
from pptx.enum.chart import XL_CHART_TYPE
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt


def _add_title(slide, text, top=0.5):
    """Add a separate title text box to a slide."""
    box = slide.shapes.add_textbox(Inches(1), Inches(top), Inches(11), Inches(1.2))
    tf = box.text_frame
    tf.text = text
    p = tf.paragraphs[0]
    p.font.size = Pt(36)
    p.font.bold = True
    p.font.name = "Segoe UI"
    return box


def create_sample_presentation(path: str) -> None:
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)

    blank = prs.slide_layouts[6]  # blank layout

    # ------------------------------------------------------------------
    # Slide 1: Title Slide  (→ title_slide)
    # Two separate text boxes: big title + subtitle
    # ------------------------------------------------------------------
    slide1 = prs.slides.add_slide(blank)
    title_box = slide1.shapes.add_textbox(Inches(1), Inches(2.5), Inches(11), Inches(1.5))
    tf = title_box.text_frame
    tf.text = "Quarterly Business Review"
    p = tf.paragraphs[0]
    p.font.size = Pt(44)
    p.font.bold = True
    p.font.name = "Segoe UI"
    p.alignment = PP_ALIGN.CENTER

    subtitle = slide1.shapes.add_textbox(Inches(1), Inches(4.2), Inches(11), Inches(1))
    tf2 = subtitle.text_frame
    tf2.text = "Powered by python-pptx-parser & react-pptx-renderer"
    p2 = tf2.paragraphs[0]
    p2.font.size = Pt(20)
    p2.alignment = PP_ALIGN.CENTER

    # ------------------------------------------------------------------
    # Slide 2: Title + Content  (→ title_content)
    # Title in its own text box + separate bullet list text box
    # ------------------------------------------------------------------
    slide2 = prs.slides.add_slide(blank)
    _add_title(slide2, "Agenda")

    bullets_box = slide2.shapes.add_textbox(Inches(1), Inches(2), Inches(11), Inches(4.5))
    tf = bullets_box.text_frame
    items = [
        "Revenue Highlights",
        "Product Roadmap",
        "Customer Metrics",
        "Q&A",
    ]
    for i, item in enumerate(items):
        if i == 0:
            tf.text = item
        else:
            p = tf.add_paragraph()
            p.text = item
        para = tf.paragraphs[i]
        para.level = 1
        para.font.size = Pt(22)

    # ------------------------------------------------------------------
    # Slide 3: Table Focus  (→ table_focus)
    # Title + data table
    # ------------------------------------------------------------------
    slide3 = prs.slides.add_slide(blank)
    _add_title(slide3, "Key Metrics")

    rows, cols = 4, 3
    tbl_shape = slide3.shapes.add_table(
        rows, cols, Inches(2), Inches(2), Inches(9), Inches(4),
    )
    table = tbl_shape.table
    headers = ["Metric", "Q1", "Q2"]
    for i, h in enumerate(headers):
        table.cell(0, i).text = h
        table.cell(0, i).text_frame.paragraphs[0].font.bold = True

    data = [
        ["Revenue", "$1.2M", "$1.5M"],
        ["New Customers", "340", "420"],
        ["Churn Rate", "2.1%", "1.8%"],
    ]
    for r, row in enumerate(data, start=1):
        for c, val in enumerate(row):
            table.cell(r, c).text = val

    # ------------------------------------------------------------------
    # Slide 4: Chart Focus  (→ chart_focus)
    # Title + bar chart
    # ------------------------------------------------------------------
    slide4 = prs.slides.add_slide(blank)
    _add_title(slide4, "Revenue Trend")

    chart_data = ChartData()
    chart_data.categories = ["Q1", "Q2", "Q3", "Q4"]
    chart_data.add_series("2024", (1.2, 1.5, 1.8, 2.0))
    chart_shape = slide4.shapes.add_chart(
        XL_CHART_TYPE.COLUMN_CLUSTERED,
        Inches(2),
        Inches(2),
        Inches(9),
        Inches(5),
        chart_data,
    )
    chart = chart_shape.chart
    chart.has_title = True
    chart.chart_title.text_frame.text = "Revenue by Quarter"

    prs.save(path)
    print(f"Sample presentation saved to {path}")


if __name__ == "__main__":
    import sys
    out = sys.argv[1] if len(sys.argv) > 1 else "sample.pptx"
    create_sample_presentation(out)
