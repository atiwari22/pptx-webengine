# PPTX Web Engine Workspace

A monorepo that demonstrates an end-to-end plugin architecture for converting PowerPoint (`.pptx`) files into dynamic, interactive web slides.

## Architecture

```
/packages
  python-pptx-parser    ← Backend library (Python) – extracts .pptx → JSON
  react-pptx-renderer   ← Frontend library (React) – renders JSON → web UI
/demo-application
  backend-app           ← FastAPI consumer of python-pptx-parser
  frontend-app          ← Vite-React consumer of react-pptx-renderer
```

Both libraries are **independent and distribution-ready**. They can be published to PyPI and npm (or installed directly from GitHub) and plugged into any existing project.

## Quick Start

### 1. Backend (FastAPI)

```bash
cd demo-application/backend-app
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

The server starts on `http://localhost:8000` with:
- `POST /convert` – upload a `.pptx` file, receive structured JSON
- `GET /sample` – auto-generated sample presentation JSON
- `GET /health` – health check

### 2. Frontend (Vite + React)

```bash
cd packages/react-pptx-renderer
npm install
npm run build

cd ../../demo-application/frontend-app
npm install
npm run dev
```

The app opens on `http://localhost:5173`. It proxies API calls to `http://localhost:8000`.

## Libraries

### `python-pptx-parser`

- **Async API** via `asyncio` executors + `aiofiles` ready
- **Pydantic v2** models enforce the JSON contract
- Extracts text (with formatting), tables, charts, images, shapes, and groups
- Optional base-64 image embedding

Install locally (editable):
```bash
cd packages/python-pptx-parser
pip install -e ".[dev]"
```

### `react-pptx-renderer`

- **Slide navigation** with keyboard shortcuts
- **TanStack Table** for interactive tables
- **Recharts** for interactive charts (Bar, Line, Pie, Area, Radar, Scatter)
- **Scoped CSS** with `pwr-` prefix to avoid collisions

Install locally:
```bash
cd packages/react-pptx-renderer
npm install
npm run build
```

## Testing the Plugin Architecture

1. Upload a `.pptx` in the frontend UI — the backend parses it and returns JSON.
2. The frontend feeds that JSON directly into `<PowerPointWebRenderer />`.
3. No hard-coded coupling: the two packages communicate only through the validated JSON schema.

## Customizing

- **Backend**: modify `packages/python-pptx-parser/src/pptx_parser/core.py` to extract more properties (animations, transitions, etc.).
- **Frontend**: add new element renderers in `packages/react-pptx-renderer/src/components/` and register them in `ComponentFactory.jsx`.

## License

MIT
