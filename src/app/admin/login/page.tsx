'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { config } from '@/lib/config'
import { useAuth } from '@/lib/auth'

export default function AdminLogin() {
  const router = useRouter()
  const { isAuthenticated, login } = useAuth()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Wenn bereits eingeloggt, weiterleiten
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/admin')
    }
  }, [isAuthenticated, router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    // Kurze Verzögerung für UX
    await new Promise((resolve) => setTimeout(resolve, 300))

    const success = login(password)
    if (success) {
      router.push('/admin')
    } else {
      setError('Falsches Passwort')
      setPassword('')
    }
    setIsSubmitting(false)
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo / Titel */}
        <div className="text-center mb-8">
          <h1
            className="text-3xl tracking-wide uppercase"
            style={{
              fontFamily: config.theme.fontHeadline,
              color: config.theme.textColor,
            }}
          >
            {config.projectName}
          </h1>
          <p className="text-sm text-gray-500 mt-2">Admin-Bereich</p>
        </div>

        {/* Login-Formular */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Passwort
              </label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Admin-Passwort eingeben"
                autoFocus
                required
              />
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !password}
              className="w-full py-2 px-4 bg-blue-600 text-white rounded-md font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? 'Wird geprüft...' : 'Anmelden'}
            </button>
          </form>
        </div>

        {/* Zurück-Link */}
        <div className="text-center mt-6">
          <a href="/" className="text-sm text-gray-500 hover:text-gray-700">
            Zurück zur App
          </a>
        </div>
      </div>
    </main>
  )
}
