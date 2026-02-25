'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { config } from '@/lib/config'
import { useAuth } from '@/lib/auth'
import { type NewsItem, type NewsStatus, STATUS_CONFIG } from '@/lib/types'

// Kalender-Hilfsfunktionen
function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number): number {
  // 0 = Sonntag, wir wollen Montag = 0
  const day = new Date(year, month, 1).getDay()
  return day === 0 ? 6 : day - 1
}

function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

const MONTH_NAMES = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
]

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

export default function Calendar() {
  const { isAuthenticated, logout } = useAuth()
  const router = useRouter()
  const [news, setNews] = useState<NewsItem[]>([])
  const [loading, setLoading] = useState(true)

  // Aktueller Monat
  const today = new Date()
  const [currentYear, setCurrentYear] = useState(today.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(today.getMonth())

  useEffect(() => {
    loadNews()
  }, [])

  async function loadNews() {
    try {
      const response = await fetch('/api/admin/news')
      const data = await response.json()
      setNews(data.news || [])
    } catch (error) {
      console.error('Fehler beim Laden:', error)
    } finally {
      setLoading(false)
    }
  }

  // News nach Datum mappen
  const newsByDate = useMemo(() => {
    const map: Record<string, NewsItem> = {}
    news.forEach((item) => {
      map[item.publishDate] = item
    })
    return map
  }, [news])

  // Statistiken für den aktuellen Monat
  const monthStats = useMemo(() => {
    const daysInMonth = getDaysInMonth(currentYear, currentMonth)
    let filled = 0
    let empty = 0
    const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate())

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = formatDateKey(currentYear, currentMonth, day)
      // Nur zukünftige oder heutige Tage zählen
      if (dateKey >= todayKey) {
        if (newsByDate[dateKey]) {
          filled++
        } else {
          empty++
        }
      }
    }
    return { filled, empty }
  }, [currentYear, currentMonth, newsByDate])

  // Navigation
  function goToPreviousMonth() {
    if (currentMonth === 0) {
      setCurrentYear(currentYear - 1)
      setCurrentMonth(11)
    } else {
      setCurrentMonth(currentMonth - 1)
    }
  }

  function goToNextMonth() {
    if (currentMonth === 11) {
      setCurrentYear(currentYear + 1)
      setCurrentMonth(0)
    } else {
      setCurrentMonth(currentMonth + 1)
    }
  }

  function goToToday() {
    setCurrentYear(today.getFullYear())
    setCurrentMonth(today.getMonth())
  }

  // Klick auf Tag
  function handleDayClick(dateKey: string) {
    const existingNews = newsByDate[dateKey]
    if (existingNews) {
      // Bearbeiten: Zur Admin-Seite mit Edit-Parameter
      router.push(`/admin?edit=${dateKey}`)
    } else {
      // Neu erstellen: Zur Admin-Seite mit Datum vorausgefüllt
      router.push(`/admin?date=${dateKey}`)
    }
  }

  // Kalender rendern
  function renderCalendar() {
    const daysInMonth = getDaysInMonth(currentYear, currentMonth)
    const firstDay = getFirstDayOfMonth(currentYear, currentMonth)
    const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate())

    const cells = []

    // Leere Zellen vor dem ersten Tag
    for (let i = 0; i < firstDay; i++) {
      cells.push(
        <div key={`empty-${i}`} className="h-24 bg-gray-50 border border-gray-100" />
      )
    }

    // Tage des Monats
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = formatDateKey(currentYear, currentMonth, day)
      const newsItem = newsByDate[dateKey]
      const isToday = dateKey === todayKey
      const isPast = dateKey < todayKey

      // Status-basierte Farbe
      let bgColor = 'bg-white'
      let borderColor = 'border-gray-200'
      let textColor = 'text-gray-900'

      if (newsItem) {
        const statusConfig = STATUS_CONFIG[newsItem.status]
        if (newsItem.status === 'published') {
          bgColor = 'bg-green-50'
          borderColor = 'border-green-300'
        } else if (newsItem.status === 'scheduled') {
          bgColor = 'bg-blue-50'
          borderColor = 'border-blue-300'
        } else if (newsItem.status === 'review') {
          bgColor = 'bg-yellow-50'
          borderColor = 'border-yellow-300'
        } else {
          bgColor = 'bg-gray-50'
          borderColor = 'border-gray-300'
        }
      } else if (!isPast) {
        // Kein Eintrag und nicht vergangen = Lücke
        bgColor = 'bg-red-50'
        borderColor = 'border-red-200'
      }

      if (isPast && !newsItem) {
        bgColor = 'bg-gray-50'
        textColor = 'text-gray-400'
      }

      cells.push(
        <button
          key={dateKey}
          onClick={() => handleDayClick(dateKey)}
          className={`h-24 p-2 border ${borderColor} ${bgColor} ${textColor} text-left transition-all hover:ring-2 hover:ring-blue-400 hover:ring-inset focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            isToday ? 'ring-2 ring-blue-500' : ''
          }`}
        >
          <div className="flex justify-between items-start">
            <span
              className={`text-sm font-medium ${
                isToday
                  ? 'bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center'
                  : ''
              }`}
            >
              {day}
            </span>
            {newsItem && (
              <span
                className={`text-xs px-1.5 py-0.5 rounded ${
                  STATUS_CONFIG[newsItem.status].color
                }`}
              >
                {newsItem.status === 'published' ? '✓' : newsItem.status.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          {newsItem && (
            <p className="mt-1 text-xs line-clamp-2 leading-tight">
              {newsItem.headline}
            </p>
          )}
          {!newsItem && !isPast && (
            <p className="mt-1 text-xs text-red-400">Leer</p>
          )}
        </button>
      )
    }

    return cells
  }

  // Auth-Check
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/admin/login')
    }
  }, [isAuthenticated, router])

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Weiterleitung zum Login...</p>
      </main>
    )
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Lädt...</p>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Redaktionskalender</h1>
            <p className="text-sm text-gray-500 mt-1">
              {config.projectName} – Planung auf einen Blick
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="px-4 py-2 text-sm bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Zurück zum Admin
            </Link>
            <Link
              href="/"
              className="text-sm text-blue-600 hover:underline"
            >
              Zur App
            </Link>
            <button
              onClick={logout}
              className="text-sm text-gray-500 hover:text-red-600 transition-colors"
            >
              Abmelden
            </button>
          </div>
        </div>

        {/* Statistik */}
        <div className="flex gap-4 mb-6">
          <div className="bg-white rounded-lg shadow px-4 py-3">
            <p className="text-xs text-gray-500">Geplante Tage</p>
            <p className="text-2xl font-bold text-green-600">{monthStats.filled}</p>
          </div>
          <div className="bg-white rounded-lg shadow px-4 py-3">
            <p className="text-xs text-gray-500">Offene Lücken</p>
            <p className="text-2xl font-bold text-red-600">{monthStats.empty}</p>
          </div>
        </div>

        {/* Kalender-Navigation */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <button
              onClick={goToPreviousMonth}
              className="p-2 hover:bg-gray-100 rounded-md"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <div className="flex items-center gap-4">
              <h2 className="text-xl font-semibold">
                {MONTH_NAMES[currentMonth]} {currentYear}
              </h2>
              <button
                onClick={goToToday}
                className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200"
              >
                Heute
              </button>
            </div>

            <button
              onClick={goToNextMonth}
              className="p-2 hover:bg-gray-100 rounded-md"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Wochentage */}
          <div className="grid grid-cols-7 border-b border-gray-200">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2 text-center text-sm font-medium text-gray-500 bg-gray-50"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Kalender-Grid */}
          <div className="grid grid-cols-7">{renderCalendar()}</div>
        </div>

        {/* Legende */}
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Legende</h3>
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-green-50 border border-green-300" />
              <span className="text-sm text-gray-600">Veröffentlicht</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-blue-50 border border-blue-300" />
              <span className="text-sm text-gray-600">Geplant</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-yellow-50 border border-yellow-300" />
              <span className="text-sm text-gray-600">In Prüfung</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-gray-50 border border-gray-300" />
              <span className="text-sm text-gray-600">Entwurf</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-red-50 border border-red-200" />
              <span className="text-sm text-gray-600">Keine Nachricht</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
