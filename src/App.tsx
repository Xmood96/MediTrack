import './App.css'
import { AuthProvider } from './context/AuthContext'
import AppRoutes from './routes/AppRoutes'
import { useEffect, useState } from 'react'
import ErrorBanner from './components/common/ErrorBanner'
import { ConfirmProvider } from './context/ConfirmContext'
import { collection, query, limit, getDocs } from 'firebase/firestore'
import { db } from './api/firebase'
import { withRetry } from './api/retry'

function App() {
  const [error, setError] = useState('')

  useEffect(() => {
    const shouldIgnore = (m: string) => {
      const mm = m.toLowerCase()
      if (mm.includes('readablestream') || mm.includes('getreader') || mm.includes('readablestreamdefaultreader')) return true
      return false
    }

    const onRejection = (ev: PromiseRejectionEvent) => {
      try {
        const rAny = ev as any
        const reason = (rAny && (rAny.reason ?? rAny.detail)) ?? ev
        const msg = typeof reason === 'string' ? reason : (reason && reason.message) || String(reason)
        if (shouldIgnore(msg)) return console.warn('Ignored internal stream error:', msg)
        if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('network')) {
          setError('Network error: Failed to reach Firestore. Check your network, firewall, or Firebase configuration.')
        } else {
          setError(msg)
        }
      } catch (e) {
        setError('An unexpected error occurred')
      }
    }
    const onError = (ev: ErrorEvent) => {
      try {
        const msg = ev?.message || 'An unexpected error occurred'
        if (shouldIgnore(msg)) return console.warn('Ignored internal stream error:', msg)
        if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('network')) {
          setError('Network error: Failed to reach Firestore. Check your network, firewall, or Firebase configuration.')
        } else {
          setError(msg)
        }
      } catch (e) {
        setError('An unexpected error occurred')
      }
    }
    window.addEventListener('unhandledrejection', onRejection as any)
    window.addEventListener('error', onError)
    // start a periodic ping to Firestore to auto-clear network errors when connection is restored
    let mountedPing = true
    const id = window.setInterval(async () => {
      try {
        await withRetry(() => getDocs(query(collection(db, 'devices'), limit(1))), 1, 300)
        if (!mountedPing) return
        // if previously had a network-related error, clear it
        setError((prev) => {
          if (!prev) return prev
          const mm = prev.toLowerCase()
          if (mm.includes('failed to reach firestore') || mm.includes('failed to fetch') || mm.includes('network error')) return ''
          return prev
        })
      } catch (e) {
        // ignore; remains offline
      }
    }, 10000)

    return () => {
      window.removeEventListener('unhandledrejection', onRejection as any)
      window.removeEventListener('error', onError)
      mountedPing = false
      clearInterval(id)
    }
  }, [])

  const isNetworkError = error.toLowerCase().includes('failed to reach firestore') || error.toLowerCase().includes('network error') || error.toLowerCase().includes('failed to fetch')

  return (
    <AuthProvider>
      <ConfirmProvider>
        {error && (
          <div className="p-4">
            <ErrorBanner message={error} />
            {isNetworkError && (
              <div className="mt-2 flex gap-2">
                <button className="btn btn-sm" onClick={() => window.location.reload()}>Retry</button>
                <button className="btn btn-sm btn-ghost" onClick={() => window.location.reload()}>Reconnect</button>
                <button className="btn btn-sm btn-link" onClick={() => window.location.hash = '/'}>Dismiss</button>
              </div>
            )}
          </div>
        )}
        <AppRoutes />
      </ConfirmProvider>
    </AuthProvider>
  )
}

export default App
