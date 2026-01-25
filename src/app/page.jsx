'use client'

import { useState, useEffect } from 'react'

export default function Home() {
  const [news, setNews] = useState(null)
  const [loading, setLoading] = useState(true)
  const [shared, setShared] = useState(false)

  useEffect(() => {
    fetchTodaysNews()
  }, [])

  async function fetchTodaysNews() {
    try {
      const response = await fetch('/api/news')
      const data = await response.json()
      setNews(data)

      // Speichere für Offline-Nutzung
      if (data && data.headline) {
        localStorage.setItem('lastNews', JSON.stringify(data))
      }
    } catch (error) {
      // Bei Fehler: Lade letzte gespeicherte Nachricht
      const cached = localStorage.getItem('lastNews')
      if (cached) {
        setNews(JSON.parse(cached))
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleShare() {
    if (!news) return

    const shareText = `${news.headline}\n\n${news.text}\n\nQuelle: ${news.source}\n\nVia GOOD NEWS – Eine gute Nachricht pro Tag`

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'GOOD NEWS',
          text: shareText,
        })
        setShared(true)
        setTimeout(() => setShared(false), 2000)
      } catch (err) {
        // User hat abgebrochen
      }
    } else {
      // Fallback: In Zwischenablage kopieren
      await navigator.clipboard.writeText(shareText)
      setShared(true)
      setTimeout(() => setShared(false), 2000)
    }
  }

  // Formatiere das Datum auf Deutsch
  function formatDate(dateString) {
    const date = new Date(dateString)
    return date.toLocaleDateString('de-DE', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-good-muted">Lädt...</div>
      </main>
    )
  }

  if (!news) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6">
        <div className="text-center text-good-muted">
          <p>Heute noch keine Nachricht verfügbar.</p>
          <p className="text-sm mt-2">Schau später wieder vorbei.</p>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="pt-8 pb-4 px-6 text-center">
        <h1 className="text-sm font-medium tracking-widest text-good-muted uppercase">
          Good News
        </h1>
        <p className="text-xs text-good-muted mt-1">
          {formatDate(news.publish_date)}
        </p>
      </header>

      {/* Hauptinhalt */}
      <article className="flex-1 flex flex-col justify-center px-6 py-8 max-w-2xl mx-auto">
        {/* Headline */}
        <h2 className="text-3xl md:text-4xl font-serif font-normal leading-tight text-center mb-8">
          {news.headline}
        </h2>

        {/* Text */}
        <p className="text-lg md:text-xl leading-relaxed text-good-dark/80 text-center mb-8">
          {news.text}
        </p>

        {/* Quelle */}
        <p className="text-sm text-good-muted text-center">
          Quelle: {news.source}
        </p>
      </article>

      {/* Teilen-Button */}
      <div className="px-6 pb-6">
        <button
          onClick={handleShare}
          className="w-full max-w-sm mx-auto block py-4 px-6 bg-good-accent text-white rounded-lg font-medium text-center transition-all hover:bg-good-accent/90 active:scale-98 no-select"
        >
          {shared ? 'Geteilt!' : 'Diese Nachricht teilen'}
        </button>
      </div>

      {/* Footer */}
      <footer className="py-6 text-center">
        <p className="text-xs text-good-muted">
          Eine Initiative von <span className="font-medium">GOODWILLRUN</span>
        </p>
      </footer>
    </main>
  )
}
