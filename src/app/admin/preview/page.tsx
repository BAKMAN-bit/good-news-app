'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { config, formatDate, getShareText } from '@/lib/config'
import { useAuth } from '@/lib/auth'
import { type NewsItem } from '@/lib/types'

type PreviewMode = 'app' | 'share'

export default function Preview() {
  const { isAuthenticated, logout } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const dateParam = searchParams.get('date')

  const [news, setNews] = useState<NewsItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [previewMode, setPreviewMode] = useState<PreviewMode>('app')
  const [showContext, setShowContext] = useState(false)

  useEffect(() => {
    if (dateParam) {
      loadNewsForDate(dateParam)
    } else {
      loadLatestNews()
    }
  }, [dateParam])

  async function loadNewsForDate(date: string) {
    try {
      const response = await fetch('/api/admin/news')
      const data = await response.json()
      const item = data.news?.find((n: NewsItem) => n.publishDate === date)
      setNews(item || null)
    } catch (error) {
      console.error('Fehler:', error)
    } finally {
      setLoading(false)
    }
  }

  async function loadLatestNews() {
    try {
      const response = await fetch('/api/news')
      const data = await response.json()
      setNews(data)
    } catch (error) {
      console.error('Fehler:', error)
    } finally {
      setLoading(false)
    }
  }

  // Auth-Check
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/admin/login')
    }
  }, [isAuthenticated, router])

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-500">Weiterleitung zum Login...</p>
      </main>
    )
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-500">Lädt Vorschau...</p>
      </main>
    )
  }

  if (!news) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">Vorschau</h1>
            <Link href="/admin" className="text-blue-600 hover:underline">
              Zurück zum Admin
            </Link>
          </div>
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500">Keine Nachricht für dieses Datum gefunden.</p>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gray-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Vorschau</h1>
            <p className="text-sm text-gray-500">
              {news.headline.substring(0, 50)}...
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href={`/admin?edit=${news.publishDate}`}
              className="px-4 py-2 text-sm bg-gray-200 rounded-md hover:bg-gray-300"
            >
              Bearbeiten
            </Link>
            <Link href="/admin" className="text-sm text-blue-600 hover:underline">
              Zurück zum Admin
            </Link>
            <button
              onClick={logout}
              className="text-sm text-gray-500 hover:text-red-600 transition-colors"
            >
              Abmelden
            </button>
          </div>
        </div>

        {/* Modus-Umschalter */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setPreviewMode('app')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              previewMode === 'app'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            App-Vorschau
          </button>
          <button
            onClick={() => setPreviewMode('share')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              previewMode === 'share'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            Share-Vorschau
          </button>
        </div>

        {/* Vorschau-Container */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* App-Vorschau */}
          {previewMode === 'app' && (
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="bg-gray-800 text-white px-4 py-2 text-sm flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-500" />
                    <div className="w-3 h-3 rounded-full bg-yellow-500" />
                    <div className="w-3 h-3 rounded-full bg-green-500" />
                  </div>
                  <span className="ml-2">localhost:3000</span>
                </div>

                {/* Simulierte App */}
                <div
                  className="min-h-[600px] flex flex-col"
                  style={{
                    backgroundColor: config.theme.backgroundColor,
                    color: config.theme.textColor,
                  }}
                >
                  {/* Header */}
                  <header className="pt-8 pb-4 px-6 text-center">
                    <h1
                      className="text-3xl tracking-wide uppercase"
                      style={{ fontFamily: config.theme.fontHeadline }}
                    >
                      {config.projectName}
                    </h1>
                    <p
                      className="text-xs mt-2"
                      style={{ color: config.theme.mutedColor }}
                    >
                      {formatDate(news.publishDate)}
                    </p>
                  </header>

                  {/* Content */}
                  <article className="flex-1 flex flex-col justify-center px-6 py-8 max-w-2xl mx-auto">
                    <h2 className="text-3xl font-serif leading-tight text-center mb-8">
                      {news.headline}
                    </h2>

                    <p className="text-lg leading-relaxed opacity-80 text-center mb-6">
                      {news.body}
                    </p>

                    {news.context && (
                      <div className="mb-8 text-center">
                        <button
                          onClick={() => setShowContext(!showContext)}
                          className="text-sm flex items-center gap-2 mx-auto"
                          style={{ color: config.theme.mutedColor }}
                        >
                          <span>
                            {showContext ? 'Weniger' : 'Warum ist das relevant?'}
                          </span>
                          <svg
                            className={`w-4 h-4 transition-transform ${
                              showContext ? 'rotate-180' : ''
                            }`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 9l-7 7-7-7"
                            />
                          </svg>
                        </button>
                        {showContext && (
                          <p
                            className="mt-4 text-base italic"
                            style={{ color: config.theme.mutedColor }}
                          >
                            {news.context}
                          </p>
                        )}
                      </div>
                    )}

                    <p
                      className="text-sm text-center"
                      style={{ color: config.theme.mutedColor }}
                    >
                      Quelle:{' '}
                      {news.sourceUrl ? (
                        <span className="underline">{news.source}</span>
                      ) : (
                        news.source
                      )}
                    </p>
                  </article>

                  {/* Button */}
                  <div className="px-6 pb-6">
                    <div
                      className="w-full max-w-sm mx-auto py-4 px-6 rounded-lg font-medium text-center text-white"
                      style={{ backgroundColor: config.theme.primaryColor }}
                    >
                      Diese Nachricht teilen
                    </div>
                  </div>

                  {/* Footer */}
                  {config.initiator.visible && (
                    <footer className="py-6 text-center">
                      <p
                        className="text-xs"
                        style={{ color: config.theme.mutedColor }}
                      >
                        {config.initiator.prefix} {config.initiator.name}
                      </p>
                    </footer>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Share-Vorschau */}
          {previewMode === 'share' && (
            <>
              {/* Social Media Preview Card */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">
                  Social Media / Messenger
                </h3>
                <div className="bg-white rounded-lg shadow overflow-hidden border border-gray-200">
                  {/* OG Image Placeholder */}
                  <div className="bg-gray-200 h-40 flex items-center justify-center">
                    <span className="text-gray-400 text-sm">
                      OG-Image: {config.meta.ogImage}
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">
                      {typeof window !== 'undefined' ? window.location.host : 'localhost:3000'}
                    </p>
                    <h4 className="font-semibold text-gray-900 mb-1">
                      {news.headline}
                    </h4>
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {news.body}
                    </p>
                  </div>
                </div>
              </div>

              {/* Share-Texte */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">
                  Share-Texte
                </h3>
                <div className="space-y-4">
                  {/* Standard */}
                  <div className="bg-white rounded-lg shadow p-4">
                    <p className="text-xs font-medium text-gray-500 mb-2">
                      Standard
                    </p>
                    <pre className="text-sm whitespace-pre-wrap text-gray-700 font-sans">
                      {news.shareTextShort ||
                        getShareText(
                          news.headline,
                          news.body,
                          news.source,
                          news.sourceUrl,
                          'default'
                        )}
                    </pre>
                  </div>

                  {/* Neutral */}
                  <div className="bg-white rounded-lg shadow p-4">
                    <p className="text-xs font-medium text-gray-500 mb-2">
                      Neutral
                    </p>
                    <pre className="text-sm whitespace-pre-wrap text-gray-700 font-sans">
                      {news.shareTextNeutral ||
                        getShareText(
                          news.headline,
                          news.body,
                          news.source,
                          news.sourceUrl,
                          'neutral'
                        )}
                    </pre>
                  </div>

                  {/* Emotional */}
                  <div className="bg-white rounded-lg shadow p-4">
                    <p className="text-xs font-medium text-gray-500 mb-2">
                      Emotional
                    </p>
                    <pre className="text-sm whitespace-pre-wrap text-gray-700 font-sans">
                      {news.shareTextEmotional ||
                        getShareText(
                          news.headline,
                          news.body,
                          news.source,
                          news.sourceUrl,
                          'emotional'
                        )}
                    </pre>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  )
}
