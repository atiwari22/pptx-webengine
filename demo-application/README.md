# Demo Application

This folder proves the plugin architecture by consuming both libraries in a real end-to-end stack.

## Backend (`backend-app/`)

FastAPI server that exposes the parser as an HTTP service.

```bash
cd backend-app
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python main.py
```

Endpoints:
- `POST /convert` – multipart upload of `.pptx`, returns JSON
- `GET /sample` – returns pre-generated sample deck JSON
- `GET /health` – health check

A `sample.pptx` is auto-generated on first startup so you can test immediately.

## Frontend (`frontend-app/`)

Vite + React app that consumes the renderer library.

```bash
cd frontend-app
npm install
npm run dev
```

Open `http://localhost:5173`, then either:
- **Load sample** – fetches the auto-generated deck from the backend
- **Choose file** – upload any `.pptx` from your computer

The frontend proxies API calls to `http://localhost:8000` via Vite's dev server proxy.
