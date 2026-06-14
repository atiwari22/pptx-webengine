# react-pptx-renderer

A React component library that turns structured PowerPoint JSON (from `python-pptx-parser`) into beautiful, interactive web slides.

## Features

- **Slide Navigation** – keyboard arrow keys + clickable thumbnails.
- **Interactive Tables** – powered by `@tanstack/react-table` (sorting, resizing ready).
- **Live Charts** – powered by `recharts` (Bar, Line, Pie, Area, Radar, Scatter).
- **Rich Text Rendering** – nested lists, font styles, colors, alignments.
- **Responsive Scaling** – slides scale to fit their container while preserving aspect ratio.
- **Zero CSS Conflicts** – all styles are scoped with the `pwr-` prefix.

## Installation

```bash
npm install react-pptx-renderer
```

Peer dependencies (ensure they are installed in your app):

```bash
npm install react react-dom
```

## Quick Start

```jsx
import { PowerPointWebRenderer } from 'react-pptx-renderer'
import 'react-pptx-renderer/dist/react-pptx-renderer.css'

function App({ presentationJson }) {
  return (
    <PowerPointWebRenderer
      presentation={presentationJson}
      theme="light"
      enableKeyboardNavigation
    />
  )
}
```

## Components

### `<PowerPointWebRenderer />`

The main container.

| Prop | Type | Default | Description |
|---|---|---|---|
| `presentation` | object | required | JSON output from `python-pptx-parser` |
| `theme` | `'light' \| 'dark'` | `'light'` | Base color theme |
| `enableKeyboardNavigation` | boolean | `true` | Arrow keys to change slides |
| `onSlideChange` | function | — | Fires `(index, slide)` on navigation |
| `className` | string | — | Extra classes on the outer wrapper |

### `<ComponentFactory />`

Low-level dispatcher. Accepts a single `element` object and renders the matching component.

```jsx
import { ComponentFactory } from 'react-pptx-renderer'

<ComponentFactory element={element} slideWidth={960} slideHeight={540} />
```

### Individual Renderers

```jsx
import {
  TextElement,
  TableElement,
  ChartElement,
  ImageElement,
} from 'react-pptx-renderer'
```

## Styling

Import the bundled CSS file once at your app entry point:

```js
import 'react-pptx-renderer/dist/react-pptx-renderer.css'
```

All classes are prefixed with `pwr-` (e.g. `.pwr-slide`, `.pwr-table-cell`) to avoid collisions.

## License

MIT
