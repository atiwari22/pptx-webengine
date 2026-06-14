import React from 'react'

/**
 * ImageElement renders images from base64 or URL sources.
 *
 * When ``legacy`` is true (default, used by ComponentFactory in absolute-
 * position legacy modes) the wrapper is absolutely positioned to fill its
 * parent.  In Modern/template mode the LayoutEngine wraps ImageElement
 * inside ``.pwr-tpl-image-card`` which expects normal flow, so pass
 * ``legacy={false}`` or rely on the CSS override.
 */
export function ImageElement({ element, legacy = false }) {
  const src = element.base64_data
    ? `data:${element.mime_type || 'image/png'};base64,${element.base64_data}`
    : element.file_path

  const wrapperStyle = legacy
    ? {
        position: 'absolute',
        left: 0,
        top: 0,
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        backgroundColor: element.fill_color
          ? `rgb(${element.fill_color.r}, ${element.fill_color.g}, ${element.fill_color.b})`
          : undefined,
        border: element.stroke_color && element.stroke_width > 0
          ? `${element.stroke_width}px solid rgb(${element.stroke_color.r}, ${element.stroke_color.g}, ${element.stroke_color.b})`
          : undefined,
        transform: element.rotation ? `rotate(${element.rotation}deg)` : undefined,
      }
    : {
        width: '100%',
        overflow: 'hidden',
        backgroundColor: element.fill_color
          ? `rgb(${element.fill_color.r}, ${element.fill_color.g}, ${element.fill_color.b})`
          : undefined,
        border: element.stroke_color && element.stroke_width > 0
          ? `${element.stroke_width}px solid rgb(${element.stroke_color.r}, ${element.stroke_color.g}, ${element.stroke_color.b})`
          : undefined,
      }

  return (
    <div className="pwr-image-wrapper" style={wrapperStyle}>
      {src ? (
        <img
          src={src}
          alt={element.alt_text || 'Slide image'}
          draggable={false}
          style={legacy ? undefined : { width: '100%', height: 'auto', display: 'block' }}
        />
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            minHeight: '120px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#9ca3af',
            fontSize: '0.75rem',
          }}
        >
          Image unavailable
        </div>
      )}
    </div>
  )
}
