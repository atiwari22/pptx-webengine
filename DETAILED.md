# PPTX Web Engine — Comprehensive Project Documentation

> A plugin-based architecture that asynchronously converts PowerPoint (`.pptx`) files into dynamic, interactive web presentations. The system is built as two independent, distribution-ready libraries connected by a strict JSON contract, with a fully adaptive web-first rendering engine that analyzes each slide and generates unique webpage styles based on its actual content.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Dynamic Slide Classification](#2-dynamic-slide-classification)
3. [Backend Library: `python-pptx-parser`](#3-backend-library-python-pptx-parser)
4. [Frontend Library: `react-pptx-renderer`](#4-frontend-library-react-pptx-renderer)
5. [JSON Contract (Data Model)](#5-json-contract-data-model)
6. [Adaptive Template System](#6-adaptive-template-system)
7. [Theme Provider](#7-theme-provider)
8. [Component Deep Dive](#8-component-deep-dive)
9. [Demo Application](#9-demo-application)
10. [Running the Project](#10-running-the-project)
11. [Publishing to GitHub / PyPI / npm](#11-publishing)
12. [Extension Points](#12-extension-points)
13. [Troubleshooting](#13-troubleshooting)

---

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         PPTX Web Engine Workspace                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   ┌────────────────────────────┐     ┌──────────────────────────────┐       │
│   │   python-pptx-parser       │     │   react-pptx-renderer        │       │
│   │   (Python Package)         │────▶│   (NPM Package)              │       │
│   │                            │     │                              │       │
│   │   • python-pptx engine     │     │   • React 18+ components     │       │
│   │   • Pydantic v2 models     │     │   • Adaptive layout engine   │       │
│   │   • Slide classification   │     │   • Theme-aware rendering    │       │
│   │   • Theme extraction       │     │   • Dynamic templates          │       │
│   │   • Layout analysis        │     │   • Scroll / Page / Modern   │       │
│   │   • Async API              │     │   • Interactive data tables  │       │
│   │   • Image extraction       │     │   • Animated charts          │       │
│   └────────────┬───────────────┘     └────────────┬─────────────────┘       │
│                │                                  │                         │
│                │  Strict JSON Contract            │                         │
│                │  (PresentationModel schema)      │                         │
│                │  + slide_type + theme            │                         │
│                └──────────────────────────────────┘                         │
│                                                                             │
│   ┌─────────────────────────────────────────────────────────────────┐       │
│   │              Demo Application (Proof of Plugin)                   │       │
│   │                                                                 │       │
│   │   ┌──────────────┐                  ┌──────────────┐            │       │
│   │   │ FastAPI        │  HTTP / JSON     │ Vite + React │            │       │
│   │   │ (Python)       │◀────────────────▶│ (JavaScript) │            │       │
│   │   │                │                  │              │            │       │
│   │   │ POST /convert  │                  │ Modern view  │            │       │
│   │   │ GET  /sample   │                  │ Scroll view  │            │       │
│   │   │ GET  /health   │                  │ Page view    │            │       │
│   │   └──────────────┘                  └──────────────┘            │       │
│   └─────────────────────────────────────────────────────────────────┘       │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Design Philosophy

**Zero-coupling plugin architecture.** The backend and frontend never import each other. They communicate only through a validated JSON schema.

**Fully dynamic rendering.** The system does not assume a fixed layout. Instead:
1. The **backend analyzes** each slide to detect its type, content density, spatial layout, and color theme
2. The **frontend reads** this metadata and selects the most appropriate HTML template per slide
3. Every deck produces a **unique webpage** shaped by its actual content

---

## 2. Dynamic Slide Classification

The parser classifies each slide independently based on its element composition. This is not hardcoded to any particular deck — it works on any `.pptx`.

### Detected Slide Types

| Type | Detection Criteria | Typical Web Layout |
|------|---------------------|-------------------|
| `title_slide` | Single large title + subtitle, minimal other content | Hero section (big centered heading) |
| `title_content` | Title + body text / bullets | Standard content page with heading |
| `section_header` | Large title, sparse content, divider feel | Full-width section divider |
| `two_content` | Two distinct horizontal content zones | Two-column split layout |
| `data_heavy` | 2+ tables and/or charts | Dashboard-style grid of data cards |
| `chart_focus` | Charts dominate, minimal text | Full-width chart cards |
| `table_focus` | Tables dominate, minimal text | Full-width table cards |
| `image_gallery` | Multiple images, minimal text | Responsive image grid |
| `mixed_rich` | 4+ diverse elements (text + images + tables + charts) | Mixed content blocks |
| `sparse` | 2 or fewer elements | Minimal centered layout |
| `unknown` | Does not match any pattern | Default content template |

### Classification Algorithm

```python
def _classify_slide(elements, slide_width, slide_height) -> SlideType:
    # Count element types
    text_count = sum(e.type == 'text' for e in elements)
    table_count = sum(e.type == 'table' for e in elements)
    chart_count = sum(e.type == 'chart' for e in elements)
    image_count = sum(e.type == 'image' for e in elements)

    # Detect titles/subtitles by font size
    has_title = any(is_title_element(e) for e in elements)
    has_subtitle = any(is_subtitle_element(e) for e in elements)
    has_bullets = any(p.bullet for e in elements if e.type == 'text' for p in e.paragraphs)

    # Detect multi-column layout by horizontal gap analysis
    columns = _detect_columns(elements, slide_width)

    # Decision tree (priority order)
    if table_count + chart_count >= 2:      return SlideType.DATA_HEAVY
    if chart_count >= 1 and text_count <= 2: return SlideType.CHART_FOCUS
    if table_count >= 1 and text_count <= 2: return SlideType.TABLE_FOCUS
    if image_count >= 2 and text_count <= 2: return SlideType.IMAGE_GALLERY
    if columns >= 2 and len(elements) >= 3:  return SlideType.TWO_CONTENT
    if has_title and len(elements) <= 2:     return SlideType.SECTION_HEADER
    if has_title and has_subtitle and len(elements) <= 3:
                                              return SlideType.TITLE_SLIDE
    if has_title and (text_count >= 2 or has_bullets):
                                              return SlideType.TITLE_CONTENT
    if len(elements) >= 4 and len(set([table_count, chart_count, image_count, text_count])) >= 3:
                                              return SlideType.MIXED_RICH
    if len(elements) <= 2:                   return SlideType.SPARSE
    return SlideType.UNKNOWN
```

### Deck-Level Classification

The entire presentation is also classified:

| Deck Type | Criteria |
|-----------|----------|
| `dashboard` | > 40% of slides are data_heavy, chart_focus, or table_focus |
| `report` | > 50% title_content with some data slides |
| `pitch_deck` | > 20% title_slide or section_header |
| `gallery` | > 30% image_gallery |
| `presentation` | Default fallback |

---

## 3. Backend Library: `python-pptx-parser`

### Location

```
packages/python-pptx-parser/
├── pyproject.toml              # Hatchling build system
├── README.md
└── src/pptx_parser/
    ├── __init__.py             # Public API exports
    ├── core.py                 # Extraction + classification engine
    └── models.py               # Pydantic v2 schemas
```

### Core Features

| Feature | Description |
|---------|-------------|
| **Async API** | `convert_pptx_to_json()` runs in thread pool executor |
| **Slide Classification** | Dynamic `slide_type` detection per slide |
| **Layout Metadata** | `SlideLayoutMeta` with element counts, density, column detection |
| **Theme Extraction** | Reads actual color scheme from `.pptx` theme XML |
| **Deck Classification** | `detected_deck_type` (dashboard, report, pitch_deck, etc.) |
| **Pydantic v2** | Full type validation on all output |
| **Rich Elements** | Text, tables, charts, images, shapes, groups |
| **Font Preservation** | Name, size, bold, italic, underline, color |
| **Position & Rotation** | Exact coordinates for every element |

### Public API

```python
from pptx_parser import convert_pptx_to_json, ConversionOptions

# Simple usage
result = await convert_pptx_to_json("deck.pptx")
json_str = result.model_dump_json(indent=2)

# Access dynamic metadata
print(result.detected_deck_type)          # "dashboard"
print(result.theme.primary)               # ColorModel(r=59, g=130, b=246)
for slide in result.slides:
    print(slide.slide_type)               # SlideType.DATA_HEAVY
    print(slide.layout_meta.has_title)    # True
    print(slide.layout_meta.columns_detected)  # 2
```

### Theme Extraction

The parser attempts to read the actual color scheme from the `.pptx` file's theme XML:

```python
class PresentationTheme(BaseModel):
    primary: Optional[ColorModel]      # accent1 from theme
    secondary: Optional[ColorModel]   # accent2 from theme
    accent1: Optional[ColorModel]
    accent2: Optional[ColorModel]
    accent3: Optional[ColorModel]
    accent4: Optional[ColorModel]
    accent5: Optional[ColorModel]
    accent6: Optional[ColorModel]
    dark1: Optional[ColorModel]
    light1: Optional[ColorModel]
    background: Optional[ColorModel]   # background1
    text: Optional[ColorModel]         # text1
```

If the `.pptx` does not define a custom theme, the frontend falls back to a modern neutral palette.

---

## 4. Frontend Library: `react-pptx-renderer`

### Location

```
packages/react-pptx-renderer/
├── package.json
├── vite.config.js              # Library mode (ES + UMD)
├── tsconfig.json
├── README.md
└── src/
    ├── index.js                # 12 public exports
    ├── styles.css              # 1200+ lines: design system + templates
    └── components/
        ├── PowerPointWebRenderer.jsx   # SPA container (3 view modes)
        ├── ModernSlideRenderer.jsx     # ThemeProvider + LayoutEngine wrapper
        ├── LayoutEngine.jsx            # Dynamic template selector
        ├── ThemeProvider.jsx           # CSS custom properties from .pptx theme
        ├── SmartTextElement.jsx        # Semantic HTML detection
        ├── SmartTableElement.jsx       # Interactive data tables
        ├── SmartChartElement.jsx       # Animated modern charts
        ├── TextElement.jsx             # Legacy absolute-position text
        ├── TableElement.jsx            # Legacy absolute-position table
        ├── ChartElement.jsx            # Legacy absolute-position chart
        ├── ImageElement.jsx            # Base64 / URL images
        └── ComponentFactory.jsx        # Legacy element dispatcher
```

### Library Mode Bundling

```js
build: {
  lib: {
    entry: 'src/index.js',
    name: 'ReactPptxRenderer',
    formats: ['es', 'umd'],
  },
  rollupOptions: {
    external: ['react', 'react-dom'],
    output: { globals: { react: 'React', 'react-dom': 'ReactDOM' } },
  },
}
```

---

## 5. JSON Contract (Data Model)

### Top Level: Presentation

```json
{
  "file_name": "deck.pptx",
  "slide_width": 1280.0,
  "slide_height": 720.0,
  "slides": [ /* SlideModel[] */ ],
  "total_slides": 10,
  "detected_deck_type": "dashboard",
  "theme": {
    "primary": { "r": 59, "g": 130, "b": 246 },
    "secondary": { "r": 139, "g": 92, "b": 246 },
    "accent1": { "r": 16, "g": 185, "b": 129 },
    "background": { "r": 255, "g": 255, "b": 255 },
    "text": { "r": 30, "g": 41, "b": 59 }
  }
}
```

### Slide (with new metadata fields)

```json
{
  "index": 1,
  "name": "Q3 Results",
  "background_color": { "r": 248, "g": 250, "b": 252 },
  "elements": [ /* BaseElement[] */ ],
  "slide_type": "data_heavy",
  "layout_meta": {
    "num_elements": 5,
    "text_elements": 2,
    "table_elements": 1,
    "chart_elements": 2,
    "image_elements": 0,
    "shape_elements": 0,
    "content_density": 42.5,
    "has_title": true,
    "has_subtitle": false,
    "has_bullets": false,
    "columns_detected": 2,
    "dominant_element": "chart"
  }
}
```

---

## 6. Adaptive Template System

The `LayoutEngine` reads `slide.slide_type` and renders the most appropriate template. Each template is a completely different HTML structure — not just CSS changes.

### Template Gallery

| Template | Slide Type | Layout Description |
|----------|-----------|-------------------|
| **Hero** | `title_slide` | Centered `<h1>` + `<h2>`, generous padding, max-width 800px |
| **Section** | `section_header` | Decorative divider lines, centered title, minimal body |
| **Content** | `title_content` | Title + subtitle block, body text / lists below, optional image gallery |
| **Split** | `two_content` | CSS Grid with 2 columns, left/right element distribution |
| **Data** | `data_heavy` / `chart_focus` / `table_focus` | Grid of full-width table cards and chart cards |
| **Gallery** | `image_gallery` | Responsive image grid (1 col mobile, auto-fit desktop) |
| **Mixed** | `mixed_rich` | Stacked blocks: text → images → data cards |
| **Minimal** | `sparse` | Centered content, max-width 800px |

### Template Selection Code

```jsx
// LayoutEngine.jsx
export function LayoutEngine({ slide, index, theme }) {
  switch (slide.slide_type) {
    case 'title_slide':    return <HeroTemplate slide={slide} index={index} />
    case 'section_header': return <SectionTemplate slide={slide} index={index} />
    case 'title_content':  return <ContentTemplate slide={slide} index={index} />
    case 'two_content':    return <SplitTemplate slide={slide} index={index} />
    case 'data_heavy':     return <DataTemplate slide={slide} index={index} />
    case 'chart_focus':    return <DataTemplate slide={slide} index={index} />
    case 'table_focus':    return <DataTemplate slide={slide} index={index} />
    case 'image_gallery':  return <GalleryTemplate slide={slide} index={index} />
    case 'mixed_rich':     return <MixedTemplate slide={slide} index={index} />
    case 'sparse':         return <MinimalTemplate slide={slide} index={index} />
    default:               return <ContentTemplate slide={slide} index={index} />
  }
}
```

### Responsive Breakpoints

All templates use CSS Grid and Flexbox with mobile-first responsive design:

| Breakpoint | Behavior |
|-----------|----------|
| Desktop (> 768px) | Full multi-column layouts, side-by-side cards |
| Mobile (<= 768px) | Single column, stacked blocks, reduced font sizes |

---

## 7. Theme Provider

`ThemeProvider` consumes the `PresentationTheme` from the JSON and generates CSS custom properties that cascade through the entire render tree.

### CSS Custom Properties Generated

```css
:root {
  --pwr-primary:        rgb(59, 130, 246);    /* from .pptx accent1 */
  --pwr-primary-light:  rgb(96, 165, 250);    /* auto-lightened */
  --pwr-primary-dark:   rgb(37, 99, 235);     /* auto-darkened */
  --pwr-secondary:      rgb(139, 92, 246);    /* from .pptx accent2 */
  --pwr-accent1:         rgb(16, 185, 129);    /* from .pptx accent3 */
  --pwr-accent2:         rgb(245, 158, 11);    /* etc. */
  --pwr-accent3:         rgb(239, 68, 68);
  --pwr-accent4:         rgb(6, 182, 212);
  --pwr-accent5:         rgb(236, 72, 153);
  --pwr-accent6:         rgb(132, 204, 22);
  --pwr-bg:              rgb(255, 255, 255);   /* from .pptx background1 */
  --pwr-bg-alt:          rgba(59,130,246,0.04); /* derived from primary */
  --pwr-text:            rgb(30, 41, 59);      /* from .pptx text1 */
  --pwr-text-muted:      rgb(100, 116, 139);
  --pwr-border:          rgb(226, 232, 240);
  --pwr-card-bg:         rgb(255, 255, 255);
  --pwr-card-shadow:     0 1px 3px rgba(0,0,0,0.1);
  --pwr-radius:          0.75rem;
  --pwr-radius-sm:       0.5rem;
  --pwr-transition:      0.2s ease;
}
```

### Fallback Behavior

If the `.pptx` has no custom theme, the parser returns an empty `PresentationTheme`. The `ThemeProvider` falls back to a modern neutral palette (blue primary, gray neutrals), so every deck still looks polished.

---

## 8. Responsive Design

The entire rendering system is built mobile-first. Every template adapts to the viewport using CSS Grid, Flexbox, and media queries.

### Breakpoints

| Breakpoint | Target | Changes |
|-----------|--------|---------|
| Base (0px) | Mobile phones | Single column, compact padding (1rem), touch-friendly buttons (44px min), hamburger nav |
| 640px | Tablets | Multi-column grids activate, larger fonts, inline nav, meta info visible |
| 768px | Small desktops | Full two-column split, wider cards, 1.5rem padding |
| 1024px | Large desktops | Wider gallery grids, max-width containers (1200px) |

### Mobile Optimizations

- **Hamburger menu**: View mode toggle collapses into a hamburger on mobile, expands into a dropdown
- **Touch gestures**: Swipe left/right navigates between slides in all modes
- **Touch targets**: All buttons are at least 44×44px for easy tapping
- **Horizontal scroll**: Tables and overflow content get `-webkit-overflow-scrolling: touch`
- **Font scaling**: Title sizes scale from 1.75rem (mobile) → 2.5rem (tablet) → 3.5rem (desktop)
- **Image grids**: Gallery grids go from 1 column (mobile) → auto-fit (tablet+)
- **Chart height**: 280px (mobile) → 340px (tablet) → 400px (desktop)

### Accessibility

- Semantic HTML (`<h1>`, `<h2>`, `<ul>`, `<p>`) for screen readers
- Keyboard navigation: Arrow keys, Home, End, Space
- Focus states on all interactive elements
- `touch-action: manipulation` prevents 300ms tap delay on buttons

## 9. Component Deep Dive

### `PowerPointWebRenderer`

**Props:**

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `presentation` | object | required | JSON from `python-pptx-parser` (includes `theme` + `detected_deck_type`) |
| `theme` | `'light' \| 'dark'` | `'light'` | UI color theme |
| `enableKeyboardNavigation` | boolean | `true` | Arrow keys in Page mode |
| `onSlideChange` | function | — | Fires `(index, slide)` |
| `className` | string | — | Extra CSS classes |
| `defaultViewMode` | `'modern' \| 'scroll' \| 'page'` | `'modern'` | Initial view |

**View Modes:**

| Mode | Description |
|------|-------------|
| **Modern** (default) | Each slide rendered via `LayoutEngine` with dynamically selected template. Semantic HTML. Theme-aware. |
| **Scroll** | Slides stacked vertically, scaled via CSS transform. Legacy absolute positioning. |
| **Page** | One slide at a time. Keyboard arrows + pagination footer. |

### `ThemeProvider`

```jsx
function ThemeProvider({ theme, children }) {
  const style = buildThemeStyle(theme)  // generates CSS custom properties
  return <div style={style} className="pwr-theme-wrapper">{children}</div>
}
```

### `SmartTextElement`

Analyzes font properties to choose semantic HTML:

| Condition | HTML Tag | CSS Class |
|-----------|----------|-----------|
| font.size > 28 OR (bold && size > 20) | `<<h1>` | `pwr-smart-title` |
| font.size > 18 && font.size <= 28 | `<<h2>` | `pwr-smart-subtitle` |
| para.bullet OR para.level > 0 | `<<ul>` / `<<li>` | `pwr-smart-list` |
| Everything else | `<<p>` | `pwr-smart-paragraph` |

### `SmartTableElement`

| Feature | Implementation |
|---------|---------------|
| Global Search | `<input>` bound to `globalFilter` state |
| Column Sorting | Click header → `getToggleSortingHandler()` |
| Pagination | First / Prev / Next / Last + page size dropdown (5/10/20/50/100) |
| Row Count | "Showing X of Y rows" indicator |
| Modern Styling | Card container, sticky header, hover rows |

### `SmartChartElement`

| Feature | Implementation |
|---------|---------------|
| Animated Entrance | `animationDuration={800}` + staggered `animationBegin` |
| Custom Tooltip | Dark semi-transparent card with colored dots |
| Modern Palette | 12 curated colors |
| Chart Types | Bar, Line (monotone + dots), Area (opacity 0.15), Pie, Doughnut, Radar, Scatter |
| Responsive | `<ResponsiveContainer>` fills parent card |

---

## 9. Demo Application

### Backend (`demo-application/backend-app/`)

```python
# main.py
app = FastAPI(lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"])

@app.post("/convert")   # Upload .pptx → JSON (with slide_type + theme)
@app.get("/sample")      # Pre-generated sample → JSON
@app.get("/health")      # Health check
```

### Frontend (`demo-application/frontend-app/`)

```jsx
// App.jsx
function App() {
  const [presentation, setPresentation] = useState(null)
  // Drag-and-drop .pptx upload
  // "Load sample" fetches from backend
  // Render via <PowerPointWebRenderer presentation={data} />
}
```

---

## 10. Running the Project

### Prerequisites

- Python 3.9+
- Node.js 18+ and npm
- macOS, Linux, or WSL

### Step 1: Backend

```bash
cd demo-application/backend-app
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python main.py
```

### Step 2: Frontend

```bash
cd packages/react-pptx-renderer
npm install && npm run build

cd ../../demo-application/frontend-app
npm install
npm run dev
```

### Step 3: Use

Open `http://localhost:5173/`:

1. Click **Load sample** → see auto-generated 4-slide deck in **Modern** mode
2. Toggle **Modern** / **Scroll** / **Page** in the top bar
3. Upload your own `.pptx` → each slide gets a dynamically chosen template
4. In Page mode: use arrow keys or pagination footer

---

## 11. Publishing

### Python Library → PyPI

```bash
cd packages/python-pptx-parser
python -m build
python -m twine upload dist/*
```

**GitHub install:**

```bash
pip install git+https://github.com/your-org/python-pptx-parser.git
```

### React Library → npm

```bash
cd packages/react-pptx-renderer
npm install && npm run build
npm publish
```

**GitHub install:**

```bash
npm install github:your-org/react-pptx-renderer
```

---

## 12. Extension Points

### Add a New Slide Type

1. **Backend** (`models.py`): Add to `SlideType` enum
2. **Backend** (`core.py`): Add detection logic in `_classify_slide()`
3. **Frontend** (`LayoutEngine.jsx`): Add a new case + template component
4. **Frontend** (`styles.css`): Add template styles using CSS custom properties

### Customize Theme Extraction

Modify `_extract_theme()` in `core.py` to read additional theme properties (e.g., font scheme, effect scheme).

### Add Custom Templates

1. Create a new component in `components/` (e.g., `TimelineTemplate.jsx`)
2. Register it in `LayoutEngine.jsx`
3. Style it in `styles.css` using `--pwr-*` variables

### Custom Themes

The `theme` prop accepts `'light'` and `'dark'`. To add new themes, extend `ThemeProvider` to generate additional CSS variable sets.

---

## 13. Troubleshooting

| Issue | Cause | Fix |
|-------|-------|-----|
| `Failed to resolve import` | Wrong relative path for CSS | Check `../` count from `src/App.jsx` |
| `AttributeError: no .rgb` | `_NoneColor` from python-pptx | Wrapped in try/except in all color extractors |
| `Slide object has no slide_width` | python-pptx API quirk | Use presentation-level dimensions |
| Chart not showing data | Missing `ChartData` argument | Pass `ChartData()` to `add_chart()` |
| Recharts not found | Peer dep missing | Run `npm install` in both library and demo |
| All slides show same template | `slide_type` not in JSON | Ensure backend uses updated parser with classification |
| Theme colors not applied | `.pptx` has no custom theme | Frontend falls back to neutral palette |
| Table search not filtering | TanStack version mismatch | Ensure `^8.20.0` in both places |
| Smart mode shows body text only | Font size not detected | Check `font.size` is populated in JSON |

---

## License

MIT — Open source, free to use in commercial and personal projects.
