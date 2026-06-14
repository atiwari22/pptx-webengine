import React, { useMemo } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
} from '@tanstack/react-table'

function colorToCss(color) {
  if (!color) return undefined
  const { r, g, b, a } = color
  if (a !== undefined && a !== null) {
    return `rgba(${r}, ${g}, ${b}, ${a / 255})`
  }
  return `rgb(${r}, ${g}, ${b})`
}

export function TableElement({ element }) {
  const rows = element.rows || 0
  const cols = element.cols || 0
  const cells = element.cells || []

  const data = useMemo(() => {
    const out = []
    for (let r = 0; r < rows; r++) {
      const row = {}
      for (let c = 0; c < cols; c++) {
        const cell = cells[r]?.[c] || { text: '' }
        row[`col_${c}`] = cell
      }
      out.push(row)
    }
    return out
  }, [cells, rows, cols])

  const columns = useMemo(() => {
    const out = []
    for (let c = 0; c < cols; c++) {
      out.push({
        accessorKey: `col_${c}`,
        header: () => `Col ${c + 1}`,
        cell: (info) => {
          const cell = info.getValue()
          const cellStyle = {
            backgroundColor: colorToCss(cell.fill_color),
            color: colorToCss(cell.font?.color),
            fontWeight: cell.font?.bold ? 700 : 400,
            fontStyle: cell.font?.italic ? 'italic' : 'normal',
            textDecoration: cell.font?.underline ? 'underline' : 'none',
            fontFamily: cell.font?.name ? `"${cell.font.name}", sans-serif` : 'inherit',
          }
          return (
            <span style={cellStyle}>
              {cell.text || ''}
            </span>
          )
        },
      })
    }
    return out
  }, [cols])

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  const wrapperStyle = {
    position: 'absolute',
    left: 0,
    top: 0,
    width: '100%',
    height: '100%',
    overflow: 'auto',
    backgroundColor: colorToCss(element.fill_color),
    border: element.stroke_color && element.stroke_width > 0
      ? `${element.stroke_width}px solid ${colorToCss(element.stroke_color)}`
      : undefined,
  }

  return (
    <div className="pwr-table-wrapper" style={wrapperStyle}>
      <table className="pwr-table">
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
