import React, { useMemo } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'

const DEFAULT_COLORS = [
  '#3b82f6', '#ef4444', '#10b981', '#f59e0b',
  '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16',
]

function colorToHex(color) {
  if (!color) return undefined
  const { r, g, b } = color
  return `rgb(${r}, ${g}, ${b})`
}

export function ChartElement({ element }) {
  const { chart_type, categories, series, title } = element

  const data = useMemo(() => {
    if (!categories || !series || series.length === 0) return []
    return categories.map((cat, idx) => {
      const row = { name: cat }
      series.forEach((ser, sidx) => {
        row[`s${sidx}`] = ser.values[idx] ?? 0
      })
      return row
    })
  }, [categories, series])

  const chartKeys = useMemo(() => {
    return series.map((_, i) => `s${i}`)
  }, [series])

  if (!data.length) {
    return (
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#9ca3af',
          fontSize: '0.875rem',
        }}
      >
        No chart data available
      </div>
    )
  }

  const wrapperStyle = {
    position: 'absolute',
    left: 0,
    top: 0,
    width: '100%',
    height: '100%',
    padding: '0.5rem',
    boxSizing: 'border-box',
  }

  const renderChart = () => {
    const commonProps = {
      data,
      margin: { top: 24, right: 16, bottom: 24, left: 0 },
    }

    switch (chart_type) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              {series.map((ser, idx) => (
                <Bar
                  key={idx}
                  dataKey={`s${idx}`}
                  name={ser.name || `Series ${idx + 1}`}
                  fill={colorToHex(ser.color) || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )

      case 'line':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              {series.map((ser, idx) => (
                <Line
                  key={idx}
                  type="monotone"
                  dataKey={`s${idx}`}
                  name={ser.name || `Series ${idx + 1}`}
                  stroke={colorToHex(ser.color) || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )

      case 'area':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              {series.map((ser, idx) => (
                <Area
                  key={idx}
                  type="monotone"
                  dataKey={`s${idx}`}
                  name={ser.name || `Series ${idx + 1}`}
                  stroke={colorToHex(ser.color) || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                  fill={colorToHex(ser.color) || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                  fillOpacity={0.3}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        )

      case 'pie':
      case 'doughnut': {
        const pieData = categories.map((cat, idx) => ({
          name: cat,
          value: series[0]?.values[idx] ?? 0,
        }))
        return (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip />
              <Legend />
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius="80%"
                innerRadius={chart_type === 'doughnut' ? '50%' : 0}
                label
              >
                {pieData.map((_, idx) => (
                  <Cell key={idx} fill={DEFAULT_COLORS[idx % DEFAULT_COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        )
      }

      case 'radar':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart {...commonProps}>
              <PolarGrid />
              <PolarAngleAxis dataKey="name" tick={{ fontSize: 12 }} />
              <PolarRadiusAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              {series.map((ser, idx) => (
                <Radar
                  key={idx}
                  name={ser.name || `Series ${idx + 1}`}
                  dataKey={`s${idx}`}
                  stroke={colorToHex(ser.color) || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                  fill={colorToHex(ser.color) || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                  fillOpacity={0.3}
                />
              ))}
            </RadarChart>
          </ResponsiveContainer>
        )

      case 'scatter': {
        const scatterData = series.map((ser, idx) => ({
          name: ser.name || `Series ${idx + 1}`,
          data: ser.values.map((v, i) => ({ x: i, y: v })),
          color: colorToHex(ser.color) || DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
        }))
        return (
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 24, right: 16, bottom: 24, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" dataKey="x" name="Index" tick={{ fontSize: 12 }} />
              <YAxis type="number" dataKey="y" tick={{ fontSize: 12 }} />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} />
              <Legend />
              {scatterData.map((ser, idx) => (
                <Scatter
                  key={idx}
                  name={ser.name}
                  data={ser.data}
                  fill={ser.color}
                />
              ))}
            </ScatterChart>
          </ResponsiveContainer>
        )
      }

      default:
        return renderSeries(BarChart)
    }
  }

  return (
    <div className="pwr-chart-wrapper" style={wrapperStyle}>
      {title && (
        <div
          style={{
            textAlign: 'center',
            fontSize: '0.875rem',
            fontWeight: 600,
            marginBottom: '0.25rem',
            color: '#374151',
          }}
        >
          {title}
        </div>
      )}
      <div style={{ width: '100%', height: title ? 'calc(100% - 1.5rem)' : '100%' }}>
        {renderChart()}
      </div>
    </div>
  )
}
