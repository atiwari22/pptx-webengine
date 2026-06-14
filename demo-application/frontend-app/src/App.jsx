import React, { useState, useCallback } from 'react'
import { PowerPointWebRenderer } from 'react-pptx-renderer'
import '../../../packages/react-pptx-renderer/src/styles.css'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

function App() {
  const [presentation, setPresentation] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [dragOver, setDragOver] = useState(false)

  const loadSample = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/sample`)
      if (!res.ok) throw new Error(await res.text())
      const data = await res.json()
      setPresentation(data)
    } catch (err) {
      setError(err.message || 'Failed to load sample')
    } finally {
      setLoading(false)
    }
  }, [])

  const uploadFile = useCallback(async (file) => {
    if (!file) return
    setLoading(true)
    setError(null)
    const form = new FormData()
    form.append('file', file)
    try {
      const res = await fetch(`${API_BASE}/convert`, {
        method: 'POST',
        body: form,
      })
      if (!res.ok) throw new Error(await res.text())
      const data = await res.json()
      setPresentation(data)
    } catch (err) {
      setError(err.message || 'Upload failed')
    } finally {
      setLoading(false)
    }
  }, [])

  const onDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file && file.name.endsWith('.pptx')) {
      uploadFile(file)
    } else {
      setError('Please drop a .pptx file')
    }
  }

  const onDragOver = (e) => {
    e.preventDefault()
    setDragOver(true)
  }

  const onDragLeave = () => setDragOver(false)

  const onFileChange = (e) => {
    uploadFile(e.target.files[0])
  }

  if (presentation) {
    return (
      <div style={{ width: '100%', height: '100%' }}>
        <PowerPointWebRenderer
          presentation={presentation}
          theme="light"
          enableKeyboardNavigation
        />
      </div>
    )
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f3f4f6',
      }}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 520,
          padding: 32,
          background: '#fff',
          borderRadius: 16,
          boxShadow: '0 10px 40px rgba(0,0,0,0.08)',
          textAlign: 'center',
          border: dragOver ? '2px dashed #3b82f6' : '2px dashed transparent',
        }}
      >
        <h1 style={{ margin: '0 0 8px', fontSize: '1.5rem', color: '#111827' }}>
          PPTX Web Engine
        </h1>
        <p style={{ margin: '0 0 24px', color: '#6b7280', fontSize: '0.9375rem' }}>
          Drop a .pptx file, choose one, or load the built-in sample.
        </p>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginBottom: 20 }}>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '10px 16px',
              borderRadius: 8,
              background: '#3b82f6',
              color: '#fff',
              fontSize: '0.875rem',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Choose file
            <input
              type="file"
              accept=".pptx"
              style={{ display: 'none' }}
              onChange={onFileChange}
            />
          </label>

          <button
            onClick={loadSample}
            disabled={loading}
            style={{
              padding: '10px 16px',
              borderRadius: 8,
              border: '1px solid #d1d5db',
              background: '#fff',
              color: '#374151',
              fontSize: '0.875rem',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Load sample
          </button>
        </div>

        {loading && (
          <div style={{ color: '#6b7280', fontSize: '0.875rem' }}>Processing…</div>
        )}
        {error && (
          <div
            style={{
              marginTop: 12,
              padding: 10,
              borderRadius: 6,
              background: '#fee2e2',
              color: '#991b1b',
              fontSize: '0.875rem',
            }}
          >
            {error}
          </div>
        )}
      </div>
    </div>
  )
}

export default App
