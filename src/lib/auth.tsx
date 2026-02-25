'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { config } from './config'

interface AuthContextType {
  isAuthenticated: boolean
  login: (password: string) => boolean
  logout: () => void
}

const AuthContext = createContext<AuthContextType | null>(null)

const AUTH_STORAGE_KEY = 'goodnews_admin_auth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Beim Laden prüfen, ob bereits eingeloggt
  useEffect(() => {
    const stored = sessionStorage.getItem(AUTH_STORAGE_KEY)
    if (stored === 'true') {
      setIsAuthenticated(true)
    }
    setIsLoading(false)
  }, [])

  function login(password: string): boolean {
    if (password === config.admin.password) {
      setIsAuthenticated(true)
      sessionStorage.setItem(AUTH_STORAGE_KEY, 'true')
      return true
    }
    return false
  }

  function logout() {
    setIsAuthenticated(false)
    sessionStorage.removeItem(AUTH_STORAGE_KEY)
  }

  // Während des Ladens nichts anzeigen (verhindert Flash)
  if (isLoading) {
    return null
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// HOC für geschützte Seiten
export function withAuth<P extends object>(
  WrappedComponent: React.ComponentType<P>
) {
  return function AuthenticatedComponent(props: P) {
    const { isAuthenticated } = useAuth()

    useEffect(() => {
      if (!isAuthenticated) {
        window.location.href = '/admin/login'
      }
    }, [isAuthenticated])

    if (!isAuthenticated) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <p className="text-gray-500">Weiterleitung zum Login...</p>
        </div>
      )
    }

    return <WrappedComponent {...props} />
  }
}
