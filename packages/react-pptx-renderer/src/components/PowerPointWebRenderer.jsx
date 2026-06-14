import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { ModernSlideRenderer } from './ModernSlideRenderer'

/**
 * Detect consecutive slides that share the same table column headers and
 * merge them into a single virtual slide with one combined table.
 */
function mergeConsecutiveTables(slides) {
  if (!slides || slides.length === 0) return slides

  const result = []
  let i = 0

  while (i < slides.length) {
    const slide = slides[i]
    const tables = (slide.elements || []).filter(e => e.type === 'table')

    // Only merge if the slide has exactly one table
    if (tables.length !== 1) {
      result.push(slide)
      i++
      continue
    }

    const baseTable = tables[0]
    const baseCells = baseTable.cells || []
    if (baseCells.length === 0) {
      result.push(slide)
      i++
      continue
    }

    // Extract column header signature from first row
    const headerSig = baseCells[0].map(c => (c?.text || '').trim()).join('|')

    // Look ahead for consecutive slides with matching headers
    let j = i + 1
    const mergedRows = [...baseCells]  // include header + data rows from first slide

    while (j < slides.length) {
      const nextSlide = slides[j]
      const nextTables = (nextSlide.elements || []).filter(e => e.type === 'table')
      if (nextTables.length !== 1) break

      const nextCells = nextTables[0].cells || []
      if (nextCells.length === 0) break

      const nextHeaderSig = nextCells[0].map(c => (c?.text || '').trim()).join('|')
      if (nextHeaderSig !== headerSig) break

      // Same headers — append data rows (skip header row at index 0)
      for (let r = 1; r < nextCells.length; r++) {
        mergedRows.push(nextCells[r])
      }
      j++
    }

    if (j > i + 1) {
      // We merged multiple slides — create a virtual combined slide
      const mergedTable = {
        ...baseTable,
        cells: mergedRows,
        rows: mergedRows.length,
        id: baseTable.id + '_merged',
      }

      // Keep non-table elements from the first slide
      const otherElements = slide.elements.filter(e => e.type !== 'table')

      const mergedSlide = {
        ...slide,
        elements: [...otherElements, mergedTable],
        _merged_from: slides.slice(i, j).map(s => s.index),
        name: slide.name + ` (merged ${j - i} slides)`,
      }
      result.push(mergedSlide)
    } else {
      result.push(slide)
    }
    i = j
  }

  return result
}

export function PowerPointWebRenderer({
  presentation,
  theme = 'light',
  enableKeyboardNavigation = true,
  onSlideChange,
  className = '',
  defaultViewMode = 'scroll',
}) {
  const [viewMode, setViewMode] = useState(defaultViewMode)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const containerRef = useRef(null)
  const slideRefs = useRef([])
  const touchStartX = useRef(0)
  const touchEndX = useRef(0)

  const rawSlides = presentation?.slides || []

  // Merge consecutive tables with matching column headers
  const slides = useMemo(() => mergeConsecutiveTables(rawSlides), [rawSlides])
  const totalSlides = slides.length
  const currentSlide = slides[currentIndex] || null

  useEffect(() => {
    if (onSlideChange && currentSlide) {
      onSlideChange(currentIndex, currentSlide)
    }
  }, [currentIndex, currentSlide, onSlideChange])

  // Keyboard navigation for Page mode
  useEffect(() => {
    if (!enableKeyboardNavigation || viewMode !== 'page') return
    const handler = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault()
        setCurrentIndex((i) => Math.min(i + 1, totalSlides - 1))
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault()
        setCurrentIndex((i) => Math.max(i - 1, 0))
      } else if (e.key === 'Home') {
        e.preventDefault()
        setCurrentIndex(0)
      } else if (e.key === 'End') {
        e.preventDefault()
        setCurrentIndex(totalSlides - 1)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [enableKeyboardNavigation, totalSlides, viewMode])

  // Touch/swipe gestures
  const handleTouchStart = (e) => {
    touchStartX.current = e.changedTouches[0].screenX
  }

  const handleTouchEnd = (e) => {
    touchEndX.current = e.changedTouches[0].screenX
    handleSwipe()
  }

  const handleSwipe = () => {
    const swipeThreshold = 50
    const diff = touchStartX.current - touchEndX.current
    if (Math.abs(diff) > swipeThreshold) {
      if (diff > 0) {
        // Swipe left → next
        if (viewMode === 'page') {
          setCurrentIndex((i) => Math.min(i + 1, totalSlides - 1))
        } else {
          const next = Math.min(currentIndex + 1, totalSlides - 1)
          scrollToSlide(next)
          setCurrentIndex(next)
        }
      } else {
        // Swipe right → prev
        if (viewMode === 'page') {
          setCurrentIndex((i) => Math.max(i - 1, 0))
        } else {
          const prev = Math.max(currentIndex - 1, 0)
          scrollToSlide(prev)
          setCurrentIndex(prev)
        }
      }
    }
  }

  const goTo = (idx) => setCurrentIndex(Math.max(0, Math.min(idx, totalSlides - 1)))
  const goNext = () => goTo(currentIndex + 1)
  const goPrev = () => goTo(currentIndex - 1)

  const rootClass = `pwr-root ${theme === 'dark' ? 'pwr-root--dark' : ''} ${className}`.trim()

  const buildPages = () => {
    const pages = []
    const maxVisible = window.innerWidth < 640 ? 3 : 7
    let start = Math.max(0, currentIndex - Math.floor(maxVisible / 2))
    let end = Math.min(totalSlides - 1, start + maxVisible - 1)
    if (end - start + 1 < maxVisible) {
      start = Math.max(0, end - maxVisible + 1)
    }
    if (start > 0) pages.push(0)
    if (start > 1) pages.push('…')
    for (let i = start; i <= end; i++) pages.push(i)
    if (end < totalSlides - 2) pages.push('…')
    if (end < totalSlides - 1) pages.push(totalSlides - 1)
    return pages
  }

  const scrollToSlide = (idx) => {
    const el = slideRefs.current[idx]
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleGoTo = (idx) => {
    goTo(idx)
    if (viewMode === 'scroll') {
      scrollToSlide(idx)
    }
  }

  // Track which slide is in view during scroll mode
  useEffect(() => {
    if (viewMode !== 'scroll') return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.dataset.slideIndex)
            if (!isNaN(idx)) setCurrentIndex(idx)
          }
        }
      },
      { threshold: 0.5 }
    )
    slideRefs.current.forEach((el) => {
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [viewMode, totalSlides])

  return (
    <div className={rootClass}>
      {/* Top nav bar */}
      <div className="pwr-topbar">
        <div className="pwr-topbar-brand">
          {presentation?.file_name?.replace(/\.pptx?$/i, '') || 'Presentation'}
        </div>
        <div className="pwr-topbar-controls">
          {/* Mobile nav toggle */}
          <button
            className="pwr-mobile-nav-toggle"
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            aria-label="Toggle navigation"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {mobileNavOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
          </button>

          <div className={`pwr-topbar-nav ${mobileNavOpen ? 'pwr-topbar-nav--open' : ''}`}>
            <div className="pwr-view-toggle">
              <button
                className={`pwr-view-btn ${viewMode === 'scroll' ? 'pwr-view-btn--active' : ''}`}
                onClick={() => { setViewMode('scroll'); setMobileNavOpen(false); }}
              >
                Scroll
              </button>
              <button
                className={`pwr-view-btn ${viewMode === 'page' ? 'pwr-view-btn--active' : ''}`}
                onClick={() => { setViewMode('page'); setMobileNavOpen(false); }}
              >
                Page
              </button>
            </div>
          </div>

          <div className="pwr-topbar-meta">
            {viewMode === 'page' && <span>Slide {currentIndex + 1} of {totalSlides}</span>}
            {viewMode === 'scroll' && <span>{totalSlides} slides</span>}
          </div>
        </div>
      </div>

      {/* Main content area with touch support */}
      <div
        className="pwr-content"
        ref={containerRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {viewMode === 'scroll' && (
          slides.map((slide, idx) => (
            <div
              key={idx}
              ref={(el) => { slideRefs.current[idx] = el }}
              data-slide-index={idx}
            >
              <ModernSlideRenderer slide={slide} index={idx} theme={presentation?.theme} />
            </div>
          ))
        )}
        {viewMode === 'page' && currentSlide && (
          <div key={currentIndex}>
            <ModernSlideRenderer slide={currentSlide} index={currentIndex} theme={presentation?.theme} />
          </div>
        )}
      </div>

      {/* Pagination / navigation footer */}
      <div className="pwr-pagination">
        <div className="pwr-pagination-inner">
          {viewMode === 'page' && (
            <>
              <button className="pwr-page-btn" onClick={goPrev} disabled={currentIndex <= 0}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
                <span>Prev</span>
              </button>
              {buildPages().map((pg, i) =>
                pg === '…' ? (
                  <span key={`gap-${i}`} className="pwr-page-gap">…</span>
                ) : (
                  <button
                    key={pg}
                    className={`pwr-page-num ${pg === currentIndex ? 'pwr-page-num--active' : ''}`}
                    onClick={() => handleGoTo(pg)}
                  >
                    {pg + 1}
                  </button>
                )
              )}
              <button className="pwr-page-btn" onClick={goNext} disabled={currentIndex >= totalSlides - 1}>
                <span>Next</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </>
          )}
          {viewMode === 'scroll' && (
            <div className="pwr-scroll-indicator">
              <span className="pwr-scroll-label">Slide {currentIndex + 1} of {totalSlides}</span>
              <span className="pwr-scroll-pages">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    className={`pwr-scroll-dot ${idx === currentIndex ? 'pwr-scroll-dot--active' : ''}`}
                    onClick={() => handleGoTo(idx)}
                    title={`Slide ${idx + 1}`}
                  />
                ))}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
