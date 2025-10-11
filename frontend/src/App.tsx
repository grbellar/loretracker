import { useState } from 'react'
import './App.css'
import type { HealthResponse, TestResponse } from './types/api'

function App() {
  const [backendStatus, setBackendStatus] = useState<HealthResponse | null>(null)
  const [testData, setTestData] = useState<TestResponse | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const checkHealth = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/health')
      const data: HealthResponse = await response.json()
      setBackendStatus(data)
    } catch (err) {
      setError('Failed to connect to backend. Make sure Flask server is running on port 5001.')
      console.error('Error:', err)
    } finally {
      setLoading(false)
    }
  }

  const testConnection = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/test')
      const data: TestResponse = await response.json()
      setTestData(data)
    } catch (err) {
      setError('Failed to connect to backend. Make sure Flask server is running on port 5001.')
      console.error('Error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="App">
      <h1>Loretracker</h1>
      <h2>Frontend-Backend Connection Test</h2>

      <div className="card">
        <h3>Test Backend Connection</h3>

        <div className="button-group">
          <button onClick={checkHealth} disabled={loading}>
            {loading ? 'Loading...' : 'Check Backend Health'}
          </button>

          <button onClick={testConnection} disabled={loading}>
            {loading ? 'Loading...' : 'Test API Connection'}
          </button>
        </div>

        {error && (
          <div className="error">
            <p style={{ color: 'red' }}>{error}</p>
          </div>
        )}

        {backendStatus && (
          <div className="result">
            <h4>Health Check Response:</h4>
            <pre>{JSON.stringify(backendStatus, null, 2)}</pre>
          </div>
        )}

        {testData && (
          <div className="result">
            <h4>Test API Response:</h4>
            <pre>{JSON.stringify(testData, null, 2)}</pre>
          </div>
        )}
      </div>

      <div className="info">
        <p><strong>Frontend:</strong> React + Vite (http://localhost:5173)</p>
        <p><strong>Backend:</strong> Flask (http://localhost:5001)</p>
      </div>
    </div>
  )
}

export default App
