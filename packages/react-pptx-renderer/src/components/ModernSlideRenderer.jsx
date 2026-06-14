import React from 'react'
import { ThemeProvider } from './ThemeProvider'
import { LayoutEngine } from './LayoutEngine'

/**
 * ModernSlideRenderer wraps each slide in a ThemeProvider and LayoutEngine.
 * The LayoutEngine dynamically selects the appropriate template based on
 * the slide's detected type (title_slide, section_header, data_heavy, etc.).
 */
export function ModernSlideRenderer({ slide, index, theme }) {
  const bg = slide?.background_color
    ? `rgb(${slide.background_color.r}, ${slide.background_color.g}, ${slide.background_color.b})`
    : undefined

  return (
    <ThemeProvider theme={theme}>
      <section
        className="pwr-modern-section"
        style={{ backgroundColor: bg }}
        data-slide-index={index}
      >
        <LayoutEngine slide={slide} index={index} theme={theme} />
      </section>
    </ThemeProvider>
  )
}
