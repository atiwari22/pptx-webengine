import React from 'react'

/**
 * ThemeProvider generates CSS custom properties from the extracted PPTX theme.
 * Falls back to a modern neutral palette if no theme colors are found.
 */
export function ThemeProvider({ theme, children }) {
  const style = buildThemeStyle(theme)

  return (
    <div style={style} className="pwr-theme-wrapper">
      {children}
    </div>
  )
}

function buildThemeStyle(theme) {
  const defaults = {
    '--pwr-primary': '#3b82f6',
    '--pwr-primary-light': '#60a5fa',
    '--pwr-primary-dark': '#2563eb',
    '--pwr-secondary': '#8b5cf6',
    '--pwr-accent1': '#10b981',
    '--pwr-accent2': '#f59e0b',
    '--pwr-accent3': '#ef4444',
    '--pwr-accent4': '#06b6d4',
    '--pwr-accent5': '#ec4899',
    '--pwr-accent6': '#84cc16',
    '--pwr-bg': '#ffffff',
    '--pwr-bg-alt': '#f8fafc',
    '--pwr-bg-dark': '#0f172a',
    '--pwr-text': '#1e293b',
    '--pwr-text-muted': '#64748b',
    '--pwr-text-light': '#94a3b8',
    '--pwr-border': '#e2e8f0',
    '--pwr-card-bg': '#ffffff',
    '--pwr-card-shadow': '0 1px 3px rgba(0,0,0,0.1)',
    '--pwr-radius': '0.75rem',
    '--pwr-radius-sm': '0.5rem',
    '--pwr-transition': '0.2s ease',
  }

  const t = theme || {}

  if (t.primary) defaults['--pwr-primary'] = colorToHex(t.primary)
  if (t.secondary) defaults['--pwr-secondary'] = colorToHex(t.secondary)
  if (t.accent1) defaults['--pwr-accent1'] = colorToHex(t.accent1)
  if (t.accent2) defaults['--pwr-accent2'] = colorToHex(t.accent2)
  if (t.accent3) defaults['--pwr-accent3'] = colorToHex(t.accent3)
  if (t.accent4) defaults['--pwr-accent4'] = colorToHex(t.accent4)
  if (t.accent5) defaults['--pwr-accent5'] = colorToHex(t.accent5)
  if (t.accent6) defaults['--pwr-accent6'] = colorToHex(t.accent6)
  if (t.background) {
    defaults['--pwr-bg'] = colorToHex(t.background)
    defaults['--pwr-card-bg'] = colorToHex(t.background)
  }
  if (t.text) defaults['--pwr-text'] = colorToHex(t.text)

  // Auto-generate light variant of primary
  const primary = defaults['--pwr-primary']
  defaults['--pwr-primary-light'] = lightenColor(primary, 20)
  defaults['--pwr-primary-dark'] = darkenColor(primary, 20)

  // Derive alt background from primary if available
  if (t.primary) {
    defaults['--pwr-bg-alt'] = hexToRgba(defaults['--pwr-primary'], 0.04)
  }

  return defaults
}

function colorToHex(c) {
  if (!c) return undefined
  const { r, g, b } = c
  return `rgb(${r}, ${g}, ${b})`
}

function hexToRgba(hex, alpha) {
  if (!hex || !hex.startsWith('rgb')) return hex
  const match = hex.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
  if (!match) return hex
  return `rgba(${match[1]}, ${match[2]}, ${match[3]}, ${alpha})`
}

function lightenColor(hex, percent) {
  if (!hex || !hex.startsWith('rgb')) return hex
  const match = hex.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
  if (!match) return hex
  const r = Math.min(255, parseInt(match[1]) + percent)
  const g = Math.min(255, parseInt(match[2]) + percent)
  const b = Math.min(255, parseInt(match[3]) + percent)
  return `rgb(${r}, ${g}, ${b})`
}

function darkenColor(hex, percent) {
  if (!hex || !hex.startsWith('rgb')) return hex
  const match = hex.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
  if (!match) return hex
  const r = Math.max(0, parseInt(match[1]) - percent)
  const g = Math.max(0, parseInt(match[2]) - percent)
  const b = Math.max(0, parseInt(match[3]) - percent)
  return `rgb(${r}, ${g}, ${b})`
}
