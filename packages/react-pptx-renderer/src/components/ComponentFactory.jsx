import React from 'react'
import { TextElement } from './TextElement'
import { TableElement } from './TableElement'
import { ChartElement } from './ChartElement'
import { ImageElement } from './ImageElement'

export function ComponentFactory({ element }) {
  if (!element) return null

  const style = {
    position: 'absolute',
    left: element.left ?? 0,
    top: element.top ?? 0,
    width: element.width ?? 0,
    height: element.height ?? 0,
    transform: element.rotation ? `rotate(${element.rotation}deg)` : undefined,
    transformOrigin: 'center center',
  }

  const wrapper = (child) => (
    <div key={element.id} style={style}>
      {child}
    </div>
  )

  switch (element.type) {
    case 'text':
      return wrapper(<TextElement element={element} />)
    case 'table':
      return wrapper(<TableElement element={element} />)
    case 'chart':
      return wrapper(<ChartElement element={element} />)
    case 'image':
      return wrapper(<ImageElement element={element} />)
    case 'shape':
      return wrapper(
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: element.fill_color
              ? `rgb(${element.fill_color.r}, ${element.fill_color.g}, ${element.fill_color.b})`
              : 'transparent',
            border: element.stroke_color && element.stroke_width > 0
              ? `${element.stroke_width}px solid rgb(${element.stroke_color.r}, ${element.stroke_color.g}, ${element.stroke_color.b})`
              : undefined,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.75rem',
            color: '#6b7280',
          }}
        >
          {element.text || ''}
        </div>
      )
    case 'group':
      return wrapper(
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          {(element.children || []).map((child) => (
            <ComponentFactory key={child.id} element={child} />
          ))}
        </div>
      )
    default:
      return null
  }
}
