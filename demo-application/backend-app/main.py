"""FastAPI demo backend consuming the local python-pptx-parser library."""

import asyncio
import os
import tempfile
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from pptx_parser import convert_pptx_to_json

SAMPLE_PATH = os.path.join(os.path.dirname(__file__), "sample.pptx")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Generate a sample deck on startup if it doesn't exist
    if not os.path.exists(SAMPLE_PATH):
        from generate_sample import create_sample_presentation
        create_sample_presentation(SAMPLE_PATH)
    yield


app = FastAPI(
    title="PPTX Web Engine Demo",
    description="Converts .pptx files to structured JSON via python-pptx-parser",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/convert")
async def convert(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pptx"):
        raise HTTPException(status_code=400, detail="Only .pptx files are accepted")

    contents = await file.read()
    with tempfile.NamedTemporaryFile(suffix=".pptx", delete=False) as tmp:
        tmp.write(contents)
        tmp_path = tmp.name

    try:
        result = await convert_pptx_to_json(tmp_path)
        return JSONResponse(content=result.model_dump(mode="json"))
    finally:
        try:
            os.remove(tmp_path)
        except Exception:
            pass


@app.get("/sample")
async def sample():
    """Return the pre-generated sample presentation as JSON."""
    if not os.path.exists(SAMPLE_PATH):
        raise HTTPException(status_code=404, detail="Sample not found")
    result = await convert_pptx_to_json(SAMPLE_PATH)
    return JSONResponse(content=result.model_dump(mode="json"))


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
