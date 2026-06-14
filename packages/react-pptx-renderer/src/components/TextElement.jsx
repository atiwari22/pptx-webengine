import React, { useMemo } from 'react'

function colorToCss(color) {
  if (!color) return undefined
  const { r, g, b, a } = color
  if (a !== undefined && a !== null) {
    return `rgba(${r}, ${g}, ${b}, ${a / 255})`
  }
  return `rgb(${r}, ${g}, ${b})`
}

function alignmentToCss(align) {
  const map = {
    left: 'left',
    center: 'center',
    right: 'right',
    justify: 'justify',
  }
  return map[align] || 'left'
}

export function TextElement({ element }) {
  const paragraphs = element.paragraphs || []

  const containerStyle = useMemo(() => {
    const s = {
      position: 'absolute',
      left: 0,
      top: 0,
      width: '100%',
      height: '100%',
      overflow: 'hidden',
    }
    if (element.fill_color) {
      s.backgroundColor = colorToCss(element.fill_color)
    }
    if (element.stroke_color && element.stroke_width > 0) {
      s.border = `${element.stroke_width}px solid ${colorToCss(element.stroke_color)}`
    }
    return s
  }, [element.fill_color, element.stroke_color, element.stroke_width])

  return (
    <div className="pwr-text-box" style={containerStyle}>
      {paragraphs.map((para, pi) => {
        const paraAlign = alignmentToCss(para.alignment)
        const indent = para.level * 1.25

        if (para.bullet || para.level > 0) {
          return (
            <div
              key={pi}
              className="pwr-list-item"
              style={{
                paddingLeft: `${indent}rem`,
                marginTop: pi > 0 ? '0.25rem' : 0,
              }}
            >
              <span className="pwr-bullet" />
              <div style={{ flex: 1, textAlign: paraAlign }}>
                {para.runs.map((run, ri) => (
                  <RunSpan key={ri} run={run} />
                ))}
              </div>
            </div>
          )
        }

        return (
          <p
            key={pi}
            className="pwr-paragraph"
            style={{
              textAlign: paraAlign,
              paddingLeft: `${indent}rem`,
              marginTop: pi > 0 ? '0.25rem' : 0,
            }}
          >
            {para.runs.map((run, ri) => (
              <RunSpan key={ri} run={run} />
            ))}
          </p>
        )
      })}
    </div>
  )
}

function RunSpan({ run }) {
  const { font, text } = run
  const style = {
    fontFamily: font?.name ? `"${font.name}", sans-serif` : 'inherit',
    fontSize: font?.size ? `${font.size}px` : 'inherit',
    fontWeight: font?.bold ? 700 : 400,
    fontStyle: font?.italic ? 'italic' : 'normal',
    textDecoration: font?.underline ? 'underline' : 'none',
    color: colorToCss(font?.color) || 'inherit',
  }
  return (
    <span className="pwr-run" style={style}>
      {text}
    </span>
  )
}
