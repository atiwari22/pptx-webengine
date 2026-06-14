import React, { useState, useMemo } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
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

/**
 * SmartTableElement renders PowerPoint tables as modern interactive data tables
 * with global search, column sorting, pagination, and responsive scrolling.
 */
export function SmartTableElement({ element }) {
  const rows = element.rows || 0
  const cols = element.cols || 0
  const cells = element.cells || []

  const [globalFilter, setGlobalFilter] = useState('')

  // Detect if first row is a header (bold fonts or different bg)
  const hasHeader = useMemo(() => {
    if (rows < 2) return false
    return cells[0]?.some(c => c?.font?.bold || c?.fill_color)
  }, [cells, rows])

  // Build flat data array — skip the header row if detected
  const data = useMemo(() => {
    const out = []
    const startRow = hasHeader ? 1 : 0
    for (let r = startRow; r < rows; r++) {
      const row = {}
      for (let c = 0; c < cols; c++) {
        const cell = cells[r]?.[c] || { text: '' }
        row[`col_${c}`] = cell
      }
      out.push(row)
    }
    return out
  }, [cells, rows, cols, hasHeader])

  // Build columns
  const columns = useMemo(() => {
    const out = []
    for (let c = 0; c < cols; c++) {
      const headerCell = cells[0]?.[c]
      out.push({
        accessorKey: `col_${c}`,
        header: headerCell?.text || `Column ${c + 1}`,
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
  }, [cols, cells])

  // Custom global filter: search against cell.text (cells are objects, not strings)
  const globalFilterFn = useMemo(() => {
    return (row, columnId, filterValue) => {
      const cell = row.getValue(columnId)
      const text = cell?.text || ''
      return text.toLowerCase().includes(filterValue.toLowerCase())
    }
  }, [])

  const table = useReactTable({
    data,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: 10 },
    },
  })

  return (
    <div className="pwr-smart-table-card">
      {/* Search bar */}
      <div className="pwr-smart-table-toolbar">
        <input
          type="text"
          value={globalFilter}
          onChange={(e) => setGlobalFilter(e.target.value)}
          placeholder="Search table..."
          className="pwr-smart-table-search"
        />
        <span className="pwr-smart-table-count">
          {table.getFilteredRowModel().rows.length} of {data.length} rows
        </span>
      </div>

      {/* Table */}
      <div className="pwr-smart-table-scroll">
        <table className="pwr-smart-table">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className="pwr-smart-table-th"
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    <span className="pwr-smart-table-sort">
                      {header.column.getIsSorted() === 'asc' ? ' ▲' :
                        header.column.getIsSorted() === 'desc' ? ' ▼' : ''}
                    </span>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="pwr-smart-table-tr">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="pwr-smart-table-td">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="pwr-smart-table-pagination">
        <div className="pwr-smart-table-pageinfo">
          Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
        </div>
        <div className="pwr-smart-table-pagebuttons">
          <button
            className="pwr-smart-table-pagebtn"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
          >
            First
          </button>
          <button
            className="pwr-smart-table-pagebtn"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Prev
          </button>
          <button
            className="pwr-smart-table-pagebtn"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </button>
          <button
            className="pwr-smart-table-pagebtn"
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
          >
            Last
          </button>
        </div>
        <select
          className="pwr-smart-table-pagesize"
          value={table.getState().pagination.pageSize}
          onChange={(e) => table.setPageSize(Number(e.target.value))}
        >
          {[5, 10, 20, 50, 100].map((size) => (
            <option key={size} value={size}>
              {size} / page
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
