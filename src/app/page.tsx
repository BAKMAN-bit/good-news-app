'use client'

import { useState, useEffect } from 'react'
import { config, formatDate, getShareText, getInitiatorText } from '@/lib/config'
import type { NewsItem } from '@/lib/types'

type FontSize = 'small' | 'normal' | 'large' | 'xlarge'
type Theme = 'light' | 'dark'

export default function Home() {
  const [news, setNews] = useState<NewsItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [shared, setShared] = useState(false)
  const [showContext, setShowContext] = useState(false)

  // Accessibility-Einstellungen
  const [theme, setTheme] = useState<Theme>('light')
  const [fontSize, setFontSize] = useState<FontSize>('normal')
  const [showSettings, setShowSettings] = useState(false)

  // Theme und Schriftgröße aus localStorage laden
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as Theme
    const savedFontSize = localStorage.getItem('fontSize') as FontSize

    if (savedTheme && config.features.darkMode) {
      setTheme(savedTheme)
      document.documentElement.setAttribute('data-theme', savedTheme)
    }
    if (savedFontSize) {
      setFontSize(savedFontSize)
      document.documentElement.setAttribute('data-font-size', savedFontSize)
    }
  }, [])

  useEffect(() => {
    fetchTodaysNews()
  }, [])

  async function fetchTodaysNews() {
    try {
      const response = await fetch('/api/news')
      const data = await response.json()
      setNews(data)

      if (data && data.headline) {
        localStorage.setItem('lastNews', JSON.stringify(data))
      }
    } catch (error) {
      const cached = localStorage.getItem('lastNews')
      if (cached) {
        setNews(JSON.parse(cached))
      }
    } finally {
      setLoading(false)
    }
  }

  function toggleTheme() {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    document.documentElement.setAttribute('data-theme', newTheme)
    localStorage.setItem('theme', newTheme)
  }

  function changeFontSize(size: FontSize) {
    setFontSize(size)
    document.documentElement.setAttribute('data-font-size', size)
    localStorage.setItem('fontSize', size)
  }

  async function handleShare() {
    if (!news) return

    const shareText = news.shareTextShort
      ? `${news.shareTextShort}\n\n${news.headline}\n\n${news.body}\n\nQuelle: ${news.source}${news.sourceUrl ? ` (${news.sourceUrl})` : ''}\n\nVia ${config.projectName}`
      : getShareText(news.headline, news.body, news.source, news.sourceUrl)

    if (navigator.share) {
      try {
        await navigator.share({
          title: config.projectName,
          text: shareText,
        })
        setShared(true)
        setTimeout(() => setShared(false), 2000)
      } catch (err) {
        // User hat abgebrochen
      }
    } else {
      await navigator.clipboard.writeText(shareText)
      setShared(true)
      setTimeout(() => setShared(false), 2000)
    }
  }

  const initiatorText = getInitiatorText()

  // Loading State mit sanftem Pulsieren
  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center" role="status" aria-label="Lädt">
        <div className="text-muted animate-pulse">
          <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707" />
          </svg>
        </div>
      </main>
    )
  }

  // Leerstate mit einladendem Text
  if (!news) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6" role="main">
        <div className="text-center animate-fade-in">
          <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-primary/10 flex items-center justify-center">
            <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707" />
            </svg>
          </div>
          <h1 className="text-2xl font-serif mb-3">Morgen wartet eine neue Nachricht</h1>
          <p className="text-muted max-w-sm mx-auto">
            Heute ist noch keine Nachricht verfügbar. Schau morgen wieder vorbei für deine tägliche Portion guter Nachrichten.
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen flex flex-col" role="main">
      {/* Skip-Link für Keyboard-Navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-white focus:rounded"
      >
        Zum Inhalt springen
      </a>

      {/* Header */}
      <header className="pt-8 pb-4 px-6 text-center animate-fade-in">
        <h1 className="text-3xl md:text-4xl font-headline tracking-wide uppercase">
          {config.projectName}
        </h1>
        <p className="text-xs text-muted mt-2">
          <time dateTime={news.publishDate}>{formatDate(news.publishDate)}</time>
        </p>
      </header>

      {/* Einstellungen-Button */}
      <div className="absolute top-4 right-4 animate-fade-in-delay-3">
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 text-muted hover:text-primary transition-colors rounded-full hover:bg-black/5"
          aria-label="Einstellungen öffnen"
          aria-expanded={showSettings}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>

        {/* Einstellungen-Dropdown */}
        {showSettings && (
          <div
            className="absolute right-0 mt-2 w-48 bg-background rounded-lg shadow-lg border border-black/10 py-2 animate-fade-in"
            role="menu"
          >
            {/* Schriftgröße */}
            <div className="px-4 py-2">
              <p className="text-xs text-muted mb-2">Schriftgröße</p>
              <div className="flex gap-1">
                {(['small', 'normal', 'large', 'xlarge'] as FontSize[]).map((size) => (
                  <button
                    key={size}
                    onClick={() => changeFontSize(size)}
                    className={`flex-1 py-1 text-xs rounded transition-colors ${
                      fontSize === size
                        ? 'bg-primary text-white'
                        : 'bg-black/5 hover:bg-black/10'
                    }`}
                    aria-pressed={fontSize === size}
                  >
                    {size === 'small' && 'A'}
                    {size === 'normal' && 'A'}
                    {size === 'large' && 'A'}
                    {size === 'xlarge' && 'A'}
                  </button>
                ))}
              </div>
            </div>

            {/* Dark Mode (nur wenn aktiviert) */}
            {config.features.darkMode && (
              <div className="px-4 py-2 border-t border-black/5">
                <button
                  onClick={toggleTheme}
                  className="w-full flex items-center justify-between text-sm hover:text-primary transition-colors"
                  role="switch"
                  aria-checked={theme === 'dark'}
                >
                  <span>Dark Mode</span>
                  <div className={`w-8 h-4 rounded-full transition-colors ${theme === 'dark' ? 'bg-primary' : 'bg-black/20'}`}>
                    <div className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${theme === 'dark' ? 'translate-x-4' : ''}`} />
                  </div>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Hauptinhalt */}
      <article
        id="main-content"
        className="flex-1 flex flex-col justify-center px-6 py-8 max-w-2xl mx-auto w-full"
        aria-labelledby="news-headline"
      >
        {/* Bild (optional) */}
        {news.imageUrl && (
          <div className="mb-8 animate-fade-in">
            <img
              src={news.imageUrl}
              alt=""
              className="w-full max-h-64 object-cover rounded-lg shadow-sm"
            />
          </div>
        )}

        {/* Headline */}
        <h2
          id="news-headline"
          className="text-3xl md:text-4xl font-serif font-normal leading-tight text-center mb-8 animate-fade-in-up"
        >
          {news.headline}
        </h2>

        {/* Body */}
        <p className="text-lg md:text-xl leading-relaxed opacity-80 text-center mb-6 animate-fade-in-delay-1">
          {news.body}
        </p>

        {/* Kontext (aufklappbar) */}
        {news.context && (
          <div className="mb-8 animate-fade-in-delay-2">
            <button
              onClick={() => setShowContext(!showContext)}
              className="mx-auto flex items-center gap-2 text-sm text-muted hover:text-primary transition-colors"
              aria-expanded={showContext}
              aria-controls="context-content"
            >
              <span>{showContext ? 'Weniger' : 'Warum ist das relevant?'}</span>
              <svg
                className={`w-4 h-4 transition-transform duration-300 ${showContext ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {showContext && (
              <p
                id="context-content"
                className="mt-4 text-base leading-relaxed text-muted text-center italic context-expand"
              >
                {news.context}
              </p>
            )}
          </div>
        )}

        {/* Quelle */}
        <p className="text-sm text-muted text-center animate-fade-in-delay-3">
          Quelle:{' '}
          {news.sourceUrl ? (
            <a
              href={news.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:opacity-70 transition-opacity"
            >
              {news.source}
              <span className="sr-only"> (öffnet in neuem Tab)</span>
            </a>
          ) : (
            news.source
          )}
        </p>
      </article>

      {/* Teilen-Button */}
      <div className="px-6 pb-6 animate-fade-in-delay-3">
        <button
          onClick={handleShare}
          className="w-full max-w-sm mx-auto block py-4 px-6 bg-primary text-white rounded-lg font-medium text-center transition-all hover:opacity-90 active:scale-[0.98] no-select"
          aria-live="polite"
        >
          {shared ? 'Kopiert!' : 'Diese Nachricht teilen'}
        </button>
      </div>

      {/* Footer */}
      {initiatorText && (
        <footer className="py-6 text-center animate-fade-in-delay-3">
          <p className="text-xs text-muted">
            {initiatorText}
          </p>
        </footer>
      )}

      {/* Overlay zum Schließen der Einstellungen */}
      {showSettings && (
        <div
          className="fixed inset-0 z-[-1]"
          onClick={() => setShowSettings(false)}
          aria-hidden="true"
        />
      )}
    </main>
  )
}
