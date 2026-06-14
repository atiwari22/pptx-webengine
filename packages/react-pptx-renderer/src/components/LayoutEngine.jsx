import React from 'react'
import { SmartTextElement } from './SmartTextElement'
import { SmartTableElement } from './SmartTableElement'
import { SmartChartElement } from './SmartChartElement'
import { ImageElement } from './ImageElement'

/**
 * LayoutEngine selects and renders the appropriate template for each slide
 * based on its dynamically detected slide_type and layout_meta.
 */
export function LayoutEngine({ slide, index, theme }) {
  const slideType = slide.slide_type || 'unknown'

  switch (slideType) {
    case 'title_slide':
      return <HeroTemplate slide={slide} index={index} theme={theme} />
    case 'section_header':
      return <SectionTemplate slide={slide} index={index} theme={theme} />
    case 'title_content':
      return <ContentTemplate slide={slide} index={index} theme={theme} />
    case 'two_content':
      return <SplitTemplate slide={slide} index={index} theme={theme} />
    case 'data_heavy':
    case 'chart_focus':
    case 'table_focus':
      return <DataTemplate slide={slide} index={index} theme={theme} />
    case 'image_gallery':
      return <GalleryTemplate slide={slide} index={index} theme={theme} />
    case 'mixed_rich':
      return <MixedTemplate slide={slide} index={index} theme={theme} />
    case 'sparse':
      return <MinimalTemplate slide={slide} index={index} theme={theme} />
    default:
      return <ContentTemplate slide={slide} index={index} theme={theme} />
  }
}

// ---------------------------------------------------------------------------
// Template: Hero (big centered title + subtitle)
// ---------------------------------------------------------------------------

function HeroTemplate({ slide, index }) {
  const elements = slide.elements || []
  const title = elements.find(e => isTitle(e))
  const subtitle = elements.find(e => isSubtitle(e))
  const rest = elements.filter(e => e !== title && e !== subtitle)

  return (
    <div className="pwr-tpl-hero">
      <div className="pwr-tpl-hero-content">
        <span className="pwr-tpl-badge">Slide {index + 1}</span>
        {title && <SmartTextElement element={title} />}
        {subtitle && <SmartTextElement element={subtitle} />}
        {rest.length > 0 && (
          <div className="pwr-tpl-hero-body">
            {rest.map(el => <SmartTextElement key={el.id} element={el} />)}
          </div>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Template: Section Header (divider slide)
// ---------------------------------------------------------------------------

function SectionTemplate({ slide, index }) {
  const elements = slide.elements || []
  const title = elements.find(e => isTitle(e))
  const images = elements.filter(e => e.type === 'image')
  const texts = elements.filter(e => e.type === 'text' && e !== title)

  // If section has decorative banner images, show one as background accent
  const bannerImage = images.length > 0 ? images[0] : null
  const bannerSrc = bannerImage?.base64_data
    ? `data:${bannerImage.mime_type || 'image/png'};base64,${bannerImage.base64_data}`
    : bannerImage?.file_path

  return (
    <div className="pwr-tpl-section" style={bannerSrc ? { position: 'relative', overflow: 'hidden' } : undefined}>
      {bannerSrc && (
        <div className="pwr-tpl-section-banner">
          <img src={bannerSrc} alt="" draggable={false} />
        </div>
      )}
      <div className="pwr-tpl-section-inner">
        <div className="pwr-tpl-section-line" />
        <span className="pwr-tpl-badge">Slide {index + 1}</span>
        {title && <SmartTextElement element={title} />}
        {texts.map(el => (
          <div key={el.id} className="pwr-tpl-section-body">
            <SmartTextElement element={el} />
          </div>
        ))}
        <div className="pwr-tpl-section-line" />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Template: Content (title + body text / bullets)
// ---------------------------------------------------------------------------

function ContentTemplate({ slide, index }) {
  const elements = slide.elements || []
  const title = elements.find(e => isTitle(e))
  const subtitle = elements.find(e => isSubtitle(e))
  const rest = elements.filter(e => e !== title && e !== subtitle && e.type === 'text')
  const images = elements.filter(e => e.type === 'image')
  const groups = elements.filter(e => e.type === 'group')
  const tables = elements.filter(e => e.type === 'table')
  const charts = elements.filter(e => e.type === 'chart')

  return (
    <div className="pwr-tpl-content">
      <span className="pwr-tpl-badge">Slide {index + 1}</span>
      {title && <SmartTextElement element={title} />}
      {subtitle && <SmartTextElement element={subtitle} />}

      <div className="pwr-tpl-content-body">
        {rest.map(el => (
          <SmartTextElement key={el.id} element={el} />
        ))}
      </div>

      {groups.map(grp => <DiagramRenderer key={grp.id} element={grp} />)}

      {tables.map(tbl => (
        <div key={tbl.id} className="pwr-tpl-data-card">
          <SmartTableElement element={tbl} />
        </div>
      ))}

      {charts.map(cht => (
        <div key={cht.id} className="pwr-tpl-data-card">
          <SmartChartElement element={cht} />
        </div>
      ))}

      {images.length > 0 && (
        <div className={`pwr-tpl-gallery pwr-tpl-gallery--${images.length > 1 ? 'grid' : 'single'}`}>
          {images.map(img => (
            <div key={img.id} className="pwr-tpl-image-card">
              <ImageElement element={img} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Template: Split (two-column layout)
// ---------------------------------------------------------------------------

function SplitTemplate({ slide, index }) {
  const elements = slide.elements || []
  const title = elements.find(e => isTitle(e))
  const leftEls = elements.filter(e => e !== title && e.left < (slide.width || 1280) / 2)
  const rightEls = elements.filter(e => e !== title && e.left >= (slide.width || 1280) / 2)

  return (
    <div className="pwr-tpl-split">
      <span className="pwr-tpl-badge">Slide {index + 1}</span>
      {title && <SmartTextElement element={title} />}
      <div className="pwr-tpl-split-grid">
        <div className="pwr-tpl-split-col">
          {leftEls.map(el => renderElement(el))}
        </div>
        <div className="pwr-tpl-split-col">
          {rightEls.map(el => renderElement(el))}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Template: Data (tables + charts)
// ---------------------------------------------------------------------------

function DataTemplate({ slide, index }) {
  const elements = slide.elements || []
  const title = elements.find(e => isTitle(e))
  const tables = elements.filter(e => e.type === 'table')
  const charts = elements.filter(e => e.type === 'chart')
  const texts = elements.filter(e => e.type === 'text' && !isTitle(e))

  return (
    <div className="pwr-tpl-data">
      <span className="pwr-tpl-badge">Slide {index + 1}</span>
      {title && <SmartTextElement element={title} />}
      {texts.length > 0 && (
        <div className="pwr-tpl-data-intro">
          {texts.map(el => <SmartTextElement key={el.id} element={el} />)}
        </div>
      )}
      <div className="pwr-tpl-data-grid">
        {tables.map(tbl => (
          <div key={tbl.id} className="pwr-tpl-data-card">
            <SmartTableElement element={tbl} />
          </div>
        ))}
        {charts.map(cht => (
          <div key={cht.id} className="pwr-tpl-data-card">
            <SmartChartElement element={cht} />
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Template: Gallery (image-focused)
// ---------------------------------------------------------------------------

function GalleryTemplate({ slide, index }) {
  const elements = slide.elements || []
  const title = elements.find(e => isTitle(e))
  const images = elements.filter(e => e.type === 'image')
  const texts = elements.filter(e => e.type === 'text' && !isTitle(e))

  return (
    <div className="pwr-tpl-gallery-tpl">
      <span className="pwr-tpl-badge">Slide {index + 1}</span>
      {title && <SmartTextElement element={title} />}
      {texts.length > 0 && (
        <div className="pwr-tpl-gallery-desc">
          {texts.map(el => <SmartTextElement key={el.id} element={el} />)}
        </div>
      )}
      <div className={`pwr-tpl-gallery pwr-tpl-gallery--${images.length > 2 ? 'grid' : 'single'}`}>
        {images.map(img => (
          <div key={img.id} className="pwr-tpl-image-card">
            <ImageElement element={img} />
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Template: Mixed (diverse content types)
// ---------------------------------------------------------------------------

function MixedTemplate({ slide, index }) {
  const elements = slide.elements || []
  const title = elements.find(e => isTitle(e))
  const rest = elements.filter(e => e !== title)

  // Group by type
  const texts = rest.filter(e => e.type === 'text')
  const tables = rest.filter(e => e.type === 'table')
  const charts = rest.filter(e => e.type === 'chart')
  const images = rest.filter(e => e.type === 'image')

  return (
    <div className="pwr-tpl-mixed">
      <span className="pwr-tpl-badge">Slide {index + 1}</span>
      {title && <SmartTextElement element={title} />}

      {texts.length > 0 && (
        <div className="pwr-tpl-mixed-block">
          {texts.map(el => <SmartTextElement key={el.id} element={el} />)}
        </div>
      )}

      {images.length > 0 && (
        <div className={`pwr-tpl-gallery pwr-tpl-gallery--${images.length > 1 ? 'grid' : 'single'}`}>
          {images.map(img => (
            <div key={img.id} className="pwr-tpl-image-card">
              <ImageElement element={img} />
            </div>
          ))}
        </div>
      )}

      {(tables.length > 0 || charts.length > 0) && (
        <div className="pwr-tpl-data-grid">
          {tables.map(tbl => (
            <div key={tbl.id} className="pwr-tpl-data-card">
              <SmartTableElement element={tbl} />
            </div>
          ))}
          {charts.map(cht => (
            <div key={cht.id} className="pwr-tpl-data-card">
              <SmartChartElement element={cht} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Template: Minimal (very few elements)
// ---------------------------------------------------------------------------

function MinimalTemplate({ slide, index }) {
  const elements = slide.elements || []

  return (
    <div className="pwr-tpl-minimal">
      <span className="pwr-tpl-badge">Slide {index + 1}</span>
      {elements.map(el => renderElement(el))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderElement(element) {
  switch (element.type) {
    case 'text': return <SmartTextElement key={element.id} element={element} />
    case 'table': return <SmartTableElement key={element.id} element={element} />
    case 'chart': return <SmartChartElement key={element.id} element={element} />
    case 'image': return (
      <div key={element.id} className="pwr-tpl-image-card">
        <ImageElement element={element} />
      </div>
    )
    case 'group': return <DiagramRenderer key={element.id} element={element} />
    case 'shape': return (
      <div key={element.id} className="pwr-tpl-shape-card">
        {element.text || ''}
      </div>
    )
    default: return null
  }
}

/**
 * DiagramRenderer — renders group elements (flowcharts, SmartArt, diagrams)
 * as a scaled positioned container preserving spatial layout.
 */
function DiagramRenderer({ element }) {
  const children = element.children || []
  if (children.length === 0) return null

  // Calculate bounding box of all children
  let minX = Infinity, minY = Infinity, maxX = 0, maxY = 0
  for (const child of children) {
    const l = child.left || 0
    const t = child.top || 0
    const r = l + (child.width || 0)
    const b = t + (child.height || 0)
    if (l < minX) minX = l
    if (t < minY) minY = t
    if (r > maxX) maxX = r
    if (b > maxY) maxY = b
  }

  const contentW = maxX - minX || 1
  const contentH = maxY - minY || 1

  return (
    <div className="pwr-diagram-container">
      <div
        className="pwr-diagram-canvas"
        style={{ paddingBottom: `${(contentH / contentW) * 100}%` }}
      >
        <div className="pwr-diagram-inner">
          {children.map((child, idx) => {
            const left = ((child.left || 0) - minX) / contentW * 100
            const top = ((child.top || 0) - minY) / contentH * 100
            const width = (child.width || 0) / contentW * 100
            const height = (child.height || 0) / contentH * 100

            const style = {
              position: 'absolute',
              left: `${left}%`,
              top: `${top}%`,
              width: `${width}%`,
              height: `${height}%`,
            }

            if (child.type === 'text') {
              const text = (child.paragraphs || [])
                .flatMap(p => (p.runs || []).map(r => r.text))
                .join(' ')
              const font = child.paragraphs?.[0]?.runs?.[0]?.font || {}
              const fillColor = child.fill_color
                ? `rgb(${child.fill_color.r},${child.fill_color.g},${child.fill_color.b})`
                : undefined
              const borderColor = child.stroke_color
                ? `rgb(${child.stroke_color.r},${child.stroke_color.g},${child.stroke_color.b})`
                : undefined

              return (
                <div key={child.id || idx} className="pwr-diagram-node" style={{
                  ...style,
                  backgroundColor: fillColor,
                  border: borderColor ? `1px solid ${borderColor}` : undefined,
                  fontSize: font.size ? `${Math.max(10, font.size * 0.7)}px` : '0.7rem',
                  fontWeight: font.bold ? 700 : 400,
                  color: font.color
                    ? `rgb(${font.color.r},${font.color.g},${font.color.b})`
                    : '#1e293b',
                }}>
                  {text}
                </div>
              )
            }

            if (child.type === 'shape') {
              const fillColor = child.fill_color
                ? `rgb(${child.fill_color.r},${child.fill_color.g},${child.fill_color.b})`
                : undefined
              const borderColor = child.stroke_color
                ? `rgb(${child.stroke_color.r},${child.stroke_color.g},${child.stroke_color.b})`
                : '#cbd5e1'
              return (
                <div key={child.id || idx} className="pwr-diagram-shape" style={{
                  ...style,
                  backgroundColor: fillColor || 'transparent',
                  border: `1px solid ${borderColor}`,
                }}>
                  {child.text || ''}
                </div>
              )
            }

            if (child.type === 'image') {
              const src = child.base64_data
                ? `data:${child.mime_type || 'image/png'};base64,${child.base64_data}`
                : child.file_path
              return (
                <div key={child.id || idx} style={style}>
                  {src && <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
                </div>
              )
            }

            return null
          })}
        </div>
      </div>
    </div>
  )
}

function isTitle(element) {
  if (element.type !== 'text') return false
  const paras = element.paragraphs || []
  if (!paras.length) return false
  const run = paras[0].runs?.[0]
  if (!run) return false
  const font = run.font || {}
  const isTitleFont = (font.size > 28) || (font.bold && font.size > 20)
  if (paras.length === 1) return isTitleFont
  // Multi-paragraph: first paragraph title-sized, rest smaller
  if (isTitleFont) {
    for (let i = 1; i < paras.length; i++) {
      const sub = paras[i].runs?.[0]?.font
      if (sub && sub.size > 28) return false
    }
    return true
  }
  return false
}

function isSubtitle(element) {
  if (element.type !== 'text') return false
  const paras = element.paragraphs || []
  if (paras.length !== 1) return false
  const run = paras[0].runs[0]
  if (!run) return false
  const font = run.font || {}
  return font.size > 18 && font.size <= 28 && !isTitle(element)
}
