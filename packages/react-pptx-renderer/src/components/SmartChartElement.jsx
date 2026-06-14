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

const MODERN_COLORS = [
  '#3b82f6', '#ef4444', '#10b981', '#f59e0b',
  '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16',
  '#f97316', '#6366f1', '#14b8a6', '#d946ef',
]

function colorToHex(color) {
  if (!color) return undefined
  const { r, g, b } = color
  return `rgb(${r}, ${g}, ${b})`
}

/**
 * SmartChartElement renders charts with modern styling:
 * - Animated entrance
 * - Custom tooltips
 * - Modern color palette
 * - Clean grid lines
 * - Responsive containers
 */
export function SmartChartElement({ element }) {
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

  const customTooltip = ({ active, payload, label }) => {
    if (!active || !payload || payload.length === 0) return null
    return (
      <div className="pwr-smart-chart-tooltip">
        <div className="pwr-smart-chart-tooltip-title">{label}</div>
        {payload.map((entry, idx) => (
          <div key={idx} className="pwr-smart-chart-tooltip-row">
            <span
              className="pwr-smart-chart-tooltip-dot"
              style={{ backgroundColor: entry.color }}
            />
            <span className="pwr-smart-chart-tooltip-label">{entry.name}:</span>
            <span className="pwr-smart-chart-tooltip-value">
              {typeof entry.value === 'number' ? entry.value.toFixed(2) : entry.value}
            </span>
          </div>
        ))}
      </div>
    )
  }

  if (!data.length) {
    return (
      <div className="pwr-smart-chart-empty">
        No chart data available
      </div>
    )
  }

  const commonProps = {
    data,
    margin: { top: 32, right: 24, bottom: 32, left: 0 },
  }

  const renderCartesianChart = (ChartComponent, SeriesComponent, extraProps = {}) => {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <ChartComponent {...commonProps}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: '#64748b', fontSize: 12 }}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#64748b', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => typeof v === 'number' ? v.toFixed(0) : v}
          />
          <Tooltip content={customTooltip} />
          <Legend
            wrapperStyle={{ fontSize: '0.8125rem', color: '#475569' }}
            iconType="circle"
          />
          {series.map((ser, idx) => (
            <SeriesComponent
              key={idx}
              dataKey={`s${idx}`}
              name={ser.name || `Series ${idx + 1}`}
              stroke={colorToHex(ser.color) || MODERN_COLORS[idx % MODERN_COLORS.length]}
              fill={colorToHex(ser.color) || MODERN_COLORS[idx % MODERN_COLORS.length]}
              strokeWidth={2}
              radius={[4, 4, 0, 0]}
              animationDuration={800}
              animationBegin={idx * 100}
              {...extraProps}
            />
          ))}
        </ChartComponent>
      </ResponsiveContainer>
    )
  }

  let chartBody

  switch (chart_type) {
    case 'bar':
      chartBody = renderCartesianChart(BarChart, Bar)
      break

    case 'line':
      chartBody = renderCartesianChart(LineChart, Line, {
        type: 'monotone',
        dot: { r: 4, strokeWidth: 2 },
        activeDot: { r: 6 },
        strokeWidth: 3,
        fill: 'none',
      })
      break

    case 'area':
      chartBody = renderCartesianChart(AreaChart, Area, {
        type: 'monotone',
        strokeWidth: 2,
        fillOpacity: 0.15,
      })
      break

    case 'pie':
    case 'doughnut': {
      const pieData = categories.map((cat, idx) => ({
        name: cat,
        value: series[0]?.values[idx] ?? 0,
      }))
      chartBody = (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip content={customTooltip} />
            <Legend
              wrapperStyle={{ fontSize: '0.8125rem', color: '#475569' }}
              iconType="circle"
            />
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="45%"
              outerRadius="70%"
              innerRadius={chart_type === 'doughnut' ? '45%' : 0}
              paddingAngle={2}
              animationDuration={800}
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              labelLine={{ stroke: '#94a3b8' }}
            >
              {pieData.map((_, idx) => (
                <Cell
                  key={idx}
                  fill={MODERN_COLORS[idx % MODERN_COLORS.length]}
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      )
      break
    }

    case 'radar':
      chartBody = (
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart {...commonProps}>
            <PolarGrid stroke="#e2e8f0" />
            <PolarAngleAxis
              dataKey="name"
              tick={{ fill: '#64748b', fontSize: 12 }}
            />
            <PolarRadiusAxis
              tick={{ fill: '#64748b', fontSize: 11 }}
              tickCount={5}
            />
            <Tooltip content={customTooltip} />
            <Legend
              wrapperStyle={{ fontSize: '0.8125rem', color: '#475569' }}
              iconType="circle"
            />
            {series.map((ser, idx) => (
              <Radar
                key={idx}
                name={ser.name || `Series ${idx + 1}`}
                dataKey={`s${idx}`}
                stroke={colorToHex(ser.color) || MODERN_COLORS[idx % MODERN_COLORS.length]}
                fill={colorToHex(ser.color) || MODERN_COLORS[idx % MODERN_COLORS.length]}
                fillOpacity={0.2}
                strokeWidth={2}
              />
            ))}
          </RadarChart>
        </ResponsiveContainer>
      )
      break

    case 'scatter': {
      const scatterData = series.map((ser, idx) => ({
        name: ser.name || `Series ${idx + 1}`,
        data: ser.values.map((v, i) => ({ x: i, y: v })),
        color: colorToHex(ser.color) || MODERN_COLORS[idx % MODERN_COLORS.length],
      }))
      chartBody = (
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 32, right: 24, bottom: 32, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              type="number"
              dataKey="x"
              name="Index"
              tick={{ fill: '#64748b', fontSize: 12 }}
              axisLine={{ stroke: '#cbd5e1' }}
              tickLine={false}
            />
            <YAxis
              type="number"
              dataKey="y"
              tick={{ fill: '#64748b', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={customTooltip} cursor={{ strokeDasharray: '3 3', stroke: '#94a3b8' }} />
            <Legend
              wrapperStyle={{ fontSize: '0.8125rem', color: '#475569' }}
              iconType="circle"
            />
            {scatterData.map((ser, idx) => (
              <Scatter
                key={idx}
                name={ser.name}
                data={ser.data}
                fill={ser.color}
                stroke={ser.color}
                strokeWidth={2}
              />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      )
      break
    }

    default:
      chartBody = renderCartesianChart(BarChart, Bar)
  }

  return (
    <div className="pwr-smart-chart-card">
      {title && (
        <h3 className="pwr-smart-chart-title">{title}</h3>
      )}
      <div className="pwr-smart-chart-body">
        {chartBody}
      </div>
    </div>
  )
}
