import React from 'react'

function colorToCss(color) {
  if (!color) return undefined
  const { r, g, b, a } = color
  if (a !== undefined && a !== null) {
    return `rgba(${r}, ${g}, ${b}, ${a / 255})`
  }
  return `rgb(${r}, ${g}, ${b})`
}

function fontWeightCss(bold) {
  return bold ? 700 : 400
}

/**
 * SmartTextElement renders PowerPoint text as semantic HTML.
 * It detects headings, body text, and lists based on font size and content.
 */
export function SmartTextElement({ element }) {
  const paragraphs = element.paragraphs || []

  // Detect if this is a title (large font)
  // Matches spec: font.size > 28 OR (bold AND size > 20)
  const firstRun = paragraphs[0]?.runs?.[0]
  const isTitle = paragraphs.length <= 2 &&
    firstRun &&
    (firstRun.font?.size > 28 ||
      (firstRun.font?.bold && firstRun.font?.size > 20))

  // Detect if this is a subtitle (must not also match title criteria)
  const isSubtitle = !isTitle &&
    paragraphs.length === 1 &&
    firstRun &&
    firstRun.font?.size > 18 &&
    firstRun.font?.size <= 28

  // Detect if this is a bullet list
  const isList = paragraphs.some(p => p.bullet || p.level > 0)

  const containerStyle = {
    color: colorToCss(element.fill_color) || 'inherit',
  }

  if (isTitle) {
    const font = firstRun.font || {}
    return (
      <h1
        className="pwr-smart-title"
        style={{
          ...containerStyle,
          fontFamily: font.name ? `"${font.name}", sans-serif` : 'inherit',
          fontSize: font.size ? `${font.size * 1.2}px` : '2.5rem',
          fontWeight: fontWeightCss(font.bold),
          fontStyle: font.italic ? 'italic' : 'normal',
          textDecoration: font.underline ? 'underline' : 'none',
          color: colorToCss(font.color) || '#111827',
          textAlign: paragraphs[0].alignment || 'left',
          lineHeight: 1.2,
        }}
      >
        {paragraphs[0].runs.map((r, i) => <SmartRun key={i} run={r} />)}
      </h1>
    )
  }

  if (isSubtitle) {
    const font = firstRun.font || {}
    return (
      <h2
        className="pwr-smart-subtitle"
        style={{
          ...containerStyle,
          fontFamily: font.name ? `"${font.name}", sans-serif` : 'inherit',
          fontSize: font.size ? `${font.size * 1.1}px` : '1.5rem',
          fontWeight: fontWeightCss(font.bold),
          fontStyle: font.italic ? 'italic' : 'normal',
          textDecoration: font.underline ? 'underline' : 'none',
          color: colorToCss(font.color) || '#374151',
          textAlign: paragraphs[0].alignment || 'left',
          lineHeight: 1.3,
        }}
      >
        {paragraphs[0].runs.map((r, i) => <SmartRun key={i} run={r} />)}
      </h2>
    )
  }

  if (isList) {
    return (
      <ul className="pwr-smart-list" style={containerStyle}>
        {paragraphs.map((para, pi) => {
          const firstRun = para.runs[0]
          const font = firstRun?.font || {}
          return (
            <li
              key={pi}
              className="pwr-smart-list-item"
              style={{
                marginLeft: `${(para.level || 0) * 1.5}rem`,
                fontFamily: font.name ? `"${font.name}", sans-serif` : 'inherit',
                fontSize: font.size ? `${font.size}px` : '1rem',
                fontWeight: fontWeightCss(font.bold),
                fontStyle: font.italic ? 'italic' : 'normal',
                color: colorToCss(font.color) || '#374151',
                textAlign: para.alignment || 'left',
              }}
            >
              {para.runs.map((run, ri) => (
                <SmartRun key={ri} run={run} />
              ))}
            </li>
          )
        })}
      </ul>
    )
  }

  // Default: body text with paragraphs
  return (
    <div className="pwr-smart-body" style={containerStyle}>
      {paragraphs.map((para, pi) => (
        <p
          key={pi}
          className="pwr-smart-paragraph"
          style={{
            textAlign: para.alignment || 'left',
            marginBottom: '0.75rem',
            lineHeight: 1.6,
          }}
        >
          {para.runs.map((run, ri) => (
            <SmartRun key={ri} run={run} />
          ))}
        </p>
      ))}
    </div>
  )
}

function SmartRun({ run }) {
  const { font, text } = run
  const style = {
    fontFamily: font?.name ? `"${font.name}", sans-serif` : 'inherit',
    fontSize: font?.size ? `${font.size}px` : 'inherit',
    fontWeight: font?.bold ? 700 : 400,
    fontStyle: font?.italic ? 'italic' : 'normal',
    textDecoration: font?.underline ? 'underline' : 'none',
    color: colorToCss(font?.color) || 'inherit',
  }
  return <span style={style}>{text}</span>
}
