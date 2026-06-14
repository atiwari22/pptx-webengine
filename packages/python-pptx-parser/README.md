# python-pptx-parser

An open-source Python library that asynchronously extracts PowerPoint (`.pptx`) files into a structured, web-ready JSON representation.

## Features

- **Asynchronous API** – non-blocking file I/O and parsing via `aiofiles`.
- **Pydantic-Validated Output** – every field is typed and validated for frontend consumption.
- **Rich Element Support** – text boxes, tables, charts, images, shapes, and groups.
- **Zero Web Framework Lock-in** – return pure JSON; consume it from React, Vue, Svelte, or mobile.
- **Image Extraction** – optional base-64 embedding or filesystem export of slide images.

## Installation

```bash
pip install python-pptx-parser
```

## Quick Start

```python
import asyncio
from pptx_parser import convert_pptx_to_json

async def main():
    result = await convert_pptx_to_json("deck.pptx")
    print(result.model_dump_json(indent=2))

asyncio.run(main())
```

## Advanced Usage

```python
from pptx_parser import convert_pptx_to_json, ConversionOptions

options = ConversionOptions(
    extract_images=True,          # embed images as base64
    image_format="png",
    image_max_size=(1920, 1080),
    include_notes=False,
)

result = await convert_pptx_to_json("deck.pptx", options=options)
```

## Data Model

The library exports strict Pydantic models:

- `PresentationModel` – top-level deck metadata + slides array
- `SlideModel` – slide index, layout, background, elements
- `BaseElement` – common positional and styling fields
- `TextElement`, `TableElement`, `ChartElement`, `ImageElement`, `ShapeElement`

See `src/pptx_parser/models.py` for the full schema.

## Contributing

PRs are welcome! Please open an issue first for substantial changes.

## License

MIT
