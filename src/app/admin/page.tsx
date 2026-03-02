'use client'

import { useState, useEffect, useMemo } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { config } from '@/lib/config'
import { useAuth } from '@/lib/auth'
import { type AiAction, type AiRequest, type AiResponse } from '@/lib/ai'
import {
  type NewsItem,
  type NewsStatus,
  type NewsFormData,
  STATUS_CONFIG,
  EMPTY_FORM_DATA,
} from '@/lib/types'

export default function Admin() {
  const { isAuthenticated, logout } = useAuth()
  const searchParams = useSearchParams()
  const router = useRouter()

  const [news, setNews] = useState<NewsItem[]>([])
  const [formData, setFormData] = useState<NewsFormData>(EMPTY_FORM_DATA)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  // Filter & Suche
  const [statusFilter, setStatusFilter] = useState<NewsStatus | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Accordion für optionale Felder
  const [showShareTexts, setShowShareTexts] = useState(false)

  // KI-Assistenz
  const [aiLoading, setAiLoading] = useState<AiAction | null>(null)
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([])
  const [showAiSuggestions, setShowAiSuggestions] = useState(false)
  const [aiUsed, setAiUsed] = useState(false)

  // Papierkorb
  const [trash, setTrash] = useState<NewsItem[]>([])
  const [showTrash, setShowTrash] = useState(false)

  // Bild-Upload
  const [imageUploading, setImageUploading] = useState(false)

  // URL-Parameter verarbeiten
  useEffect(() => {
    const editDate = searchParams.get('edit')
    const newDate = searchParams.get('date')

    if (editDate && news.length > 0) {
      const item = news.find((n) => n.publishDate === editDate)
      if (item) {
        handleEdit(item)
        // URL bereinigen
        router.replace('/admin', { scroll: false })
      }
    } else if (newDate) {
      setFormData({ ...EMPTY_FORM_DATA, publishDate: newDate })
      router.replace('/admin', { scroll: false })
    }
  }, [searchParams, news])

  useEffect(() => {
    loadNews()
  }, [])

  // Gefilterte Nachrichten
  const filteredNews = useMemo(() => {
    return news.filter((item) => {
      // Status-Filter
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false
      }
      // Suchfilter
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        return (
          item.headline.toLowerCase().includes(query) ||
          item.body.toLowerCase().includes(query) ||
          item.source.toLowerCase().includes(query)
        )
      }
      return true
    })
  }, [news, statusFilter, searchQuery])

  async function loadNews() {
    try {
      const response = await fetch('/api/admin/news')
      const data = await response.json()
      setNews(data.news || [])
      setTrash(data.trash || [])
    } catch (error) {
      console.error('Fehler beim Laden:', error)
    } finally {
      setLoading(false)
    }
  }

  // Papierkorb-Funktionen
  async function moveToTrash(id: string) {
    if (!window.confirm('Nachricht in den Papierkorb verschieben?')) return

    try {
      const response = await fetch('/api/admin/news', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })

      if (response.ok) {
        setMessage('In Papierkorb verschoben')
        loadNews()
      } else {
        const data = await response.json()
        setMessage(`Fehler: ${data.error}`)
      }
    } catch (error) {
      setMessage('Fehler beim Löschen')
    }
  }

  async function restoreFromTrash(id: string) {
    try {
      const response = await fetch('/api/admin/news', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action: 'restore' }),
      })

      if (response.ok) {
        setMessage('Wiederhergestellt')
        loadNews()
      } else {
        const data = await response.json()
        setMessage(`Fehler: ${data.error}`)
      }
    } catch (error) {
      setMessage('Fehler beim Wiederherstellen')
    }
  }

  async function deletePermanently(id: string) {
    if (!window.confirm('Nachricht endgültig löschen? Dies kann nicht rückgängig gemacht werden.')) return

    try {
      const response = await fetch('/api/admin/news', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action: 'delete-permanent' }),
      })

      if (response.ok) {
        setMessage('Endgültig gelöscht')
        loadNews()
      } else {
        const data = await response.json()
        setMessage(`Fehler: ${data.error}`)
      }
    } catch (error) {
      setMessage('Fehler beim Löschen')
    }
  }

  async function emptyTrash() {
    if (!window.confirm(`Alle ${trash.length} Nachrichten endgültig löschen? Dies kann nicht rückgängig gemacht werden.`)) return

    try {
      const response = await fetch('/api/admin/news', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: 'all', action: 'empty-trash' }),
      })

      if (response.ok) {
        setMessage('Papierkorb geleert')
        loadNews()
      } else {
        const data = await response.json()
        setMessage(`Fehler: ${data.error}`)
      }
    } catch (error) {
      setMessage('Fehler beim Leeren')
    }
  }

  // Validierungswarnungen
  const [warnings, setWarnings] = useState<string[]>([])

  function validateForm(): { valid: boolean; warnings: string[] } {
    const newWarnings: string[] = []

    // Warnung: Kein Kontext bei Veröffentlichung
    if (
      (formData.status === 'published' || formData.status === 'scheduled') &&
      !formData.context.trim()
    ) {
      newWarnings.push('Kein Kontext-Feld ausgefüllt. Empfohlen für bessere Einordnung.')
    }

    // Warnung: Doppelte Belegung
    const existingForDate = news.find(
      (item) => item.publishDate === formData.publishDate && item.id !== editingId
    )
    if (existingForDate && !editingId) {
      newWarnings.push(
        `Achtung: Für ${formData.publishDate} existiert bereits eine Nachricht.`
      )
    }

    // Warnung: Headline zu lang
    if (formData.headline.length > 100) {
      newWarnings.push('Headline ist sehr lang (>100 Zeichen). Kürzer ist wirkungsvoller.')
    }

    // Warnung: Body zu kurz oder zu lang
    if (formData.body.length < 100) {
      newWarnings.push('Text ist sehr kurz (<100 Zeichen).')
    }
    if (formData.body.length > 600) {
      newWarnings.push('Text ist sehr lang (>600 Zeichen). 3-6 Zeilen empfohlen.')
    }

    return { valid: true, warnings: newWarnings }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setMessage('')
    setWarnings([])

    // Validierung
    const validation = validateForm()
    if (validation.warnings.length > 0) {
      setWarnings(validation.warnings)
      // Bei kritischen Warnungen (doppelte Belegung) bestätigen lassen
      const hasCritical = validation.warnings.some((w) => w.includes('existiert bereits'))
      if (hasCritical && !editingId) {
        const confirmed = window.confirm(
          'Für dieses Datum existiert bereits eine Nachricht. Trotzdem fortfahren und überschreiben?'
        )
        if (!confirmed) return
      }
    }

    try {
      const response = await fetch('/api/news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, aiAssisted: aiUsed }),
      })

      const result = await response.json()

      if (response.ok) {
        setMessage(editingId ? 'Nachricht aktualisiert!' : 'Nachricht gespeichert!')
        setWarnings([])
        resetForm()
        loadNews()
      } else {
        setMessage(`Fehler: ${result.error}`)
      }
    } catch (error) {
      setMessage('Fehler beim Speichern')
    }
  }

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  function handleEdit(item: NewsItem) {
    setFormData({
      headline: item.headline,
      body: item.body,
      context: item.context || '',
      imageUrl: item.imageUrl || '',
      source: item.source,
      sourceUrl: item.sourceUrl || '',
      publishDate: item.publishDate,
      status: item.status,
      shareTextShort: item.shareTextShort || '',
      shareTextNeutral: item.shareTextNeutral || '',
      shareTextEmotional: item.shareTextEmotional || '',
    })
    setEditingId(item.id)
    setMessage('')
    setShowShareTexts(
      !!(item.shareTextShort || item.shareTextNeutral || item.shareTextEmotional)
    )
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function resetForm() {
    setFormData(EMPTY_FORM_DATA)
    setEditingId(null)
    setShowShareTexts(false)
    setAiUsed(false)
    setAiSuggestions([])
    setShowAiSuggestions(false)
  }

  // KI-Assistenz Funktion
  async function callAi(action: AiAction, targetTone?: string) {
    if (!config.features.aiAssistance) {
      setMessage('KI-Assistenz ist deaktiviert')
      return
    }

    setAiLoading(action)
    setMessage('')

    try {
      const request: AiRequest = {
        action,
        headline: formData.headline,
        body: formData.body,
        source: formData.source,
        targetTone: targetTone as AiRequest['targetTone'],
      }

      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      })

      const data: AiResponse = await response.json()

      if (!data.success) {
        setMessage(`KI-Fehler: ${data.error}`)
        return
      }

      setAiUsed(true)

      // Ergebnis verarbeiten
      if (action === 'suggest-headline' && data.result?.headlines) {
        setAiSuggestions(data.result.headlines)
        setShowAiSuggestions(true)
      } else if (action === 'shorten-text' && data.result?.text) {
        setFormData({ ...formData, body: data.result.text })
      } else if (action === 'adjust-tone' && data.result?.text) {
        setFormData({ ...formData, body: data.result.text })
      } else if (action === 'generate-share-texts' && data.result?.shareTexts) {
        setFormData({
          ...formData,
          shareTextShort: data.result.shareTexts.short,
          shareTextNeutral: data.result.shareTexts.neutral,
          shareTextEmotional: data.result.shareTexts.emotional,
        })
        setShowShareTexts(true)
      } else if (action === 'generate-context' && data.result?.context) {
        setFormData({ ...formData, context: data.result.context })
      }
    } catch (error) {
      setMessage('Fehler bei KI-Anfrage')
      console.error('AI Error:', error)
    } finally {
      setAiLoading(null)
    }
  }

  function selectSuggestion(suggestion: string) {
    setFormData({ ...formData, headline: suggestion })
    setShowAiSuggestions(false)
    setAiSuggestions([])
  }

  // Bild-Upload Funktion
  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setImageUploading(true)
    setMessage('')

    try {
      const formDataUpload = new FormData()
      formDataUpload.append('file', file)

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formDataUpload,
      })

      const result = await response.json()

      if (response.ok && result.url) {
        setFormData({ ...formData, imageUrl: result.url })
        setMessage('Bild erfolgreich hochgeladen')
      } else {
        setMessage(`Upload-Fehler: ${result.error}`)
      }
    } catch (error) {
      setMessage('Fehler beim Upload')
      console.error('Upload Error:', error)
    } finally {
      setImageUploading(false)
      // Input zurücksetzen für erneuten Upload
      e.target.value = ''
    }
  }

  function removeImage() {
    setFormData({ ...formData, imageUrl: '' })
  }

  // Statistiken
  const stats = useMemo(() => {
    const counts: Record<NewsStatus, number> = {
      draft: 0,
      review: 0,
      scheduled: 0,
      published: 0,
    }
    news.forEach((item) => {
      counts[item.status]++
    })
    return counts
  }, [news])

  // Auth-Check: Weiterleitung zur Login-Seite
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

  return (
    <main className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {config.projectName} Admin
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {news.length} Nachrichten insgesamt
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/admin/calendar"
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Kalender
            </Link>
            <Link href="/" className="text-sm text-blue-600 hover:underline">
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

        {/* Statistik-Badges */}
        <div className="flex flex-wrap gap-2 mb-6">
          {(Object.keys(STATUS_CONFIG) as NewsStatus[]).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(statusFilter === status ? 'all' : status)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${
                statusFilter === status
                  ? 'ring-2 ring-offset-2 ring-blue-500'
                  : ''
              } ${STATUS_CONFIG[status].color}`}
            >
              {STATUS_CONFIG[status].label}: {stats[status]}
            </button>
          ))}
          {statusFilter !== 'all' && (
            <button
              onClick={() => setStatusFilter('all')}
              className="px-3 py-1 rounded-full text-sm font-medium bg-gray-200 text-gray-700 hover:bg-gray-300"
            >
              Filter zurücksetzen
            </button>
          )}
        </div>

        {/* Formular */}
        <div
          className={`bg-white rounded-lg shadow p-6 mb-8 ${
            editingId ? 'ring-2 ring-blue-500' : ''
          }`}
        >
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">
              {editingId ? 'Nachricht bearbeiten' : 'Neue Nachricht erstellen'}
            </h2>
            {editingId && (
              <button
                onClick={resetForm}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Abbrechen
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Headline */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-gray-700">
                  Headline *
                </label>
                {config.features.aiAssistance && formData.body && (
                  <button
                    type="button"
                    onClick={() => callAi('suggest-headline')}
                    disabled={aiLoading !== null}
                    className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded hover:bg-purple-200 transition-colors disabled:opacity-50 flex items-center gap-1"
                  >
                    {aiLoading === 'suggest-headline' ? (
                      <>
                        <span className="animate-spin">⟳</span> Generiere...
                      </>
                    ) : (
                      <>✨ Vorschläge</>
                    )}
                  </button>
                )}
              </div>
              <input
                type="text"
                name="headline"
                value={formData.headline}
                onChange={handleChange}
                required
                className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  formData.headline.length > 100
                    ? 'border-yellow-400 bg-yellow-50'
                    : 'border-gray-300'
                }`}
                placeholder="Die plakative Hauptaussage"
              />
              {/* KI-Vorschläge */}
              {showAiSuggestions && aiSuggestions.length > 0 && (
                <div className="mt-2 p-3 bg-purple-50 border border-purple-200 rounded-md">
                  <p className="text-xs font-medium text-purple-700 mb-2">KI-Vorschläge:</p>
                  <div className="space-y-2">
                    {aiSuggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => selectSuggestion(suggestion)}
                        className="w-full text-left text-sm p-2 bg-white border border-purple-200 rounded hover:bg-purple-100 transition-colors"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAiSuggestions(false)}
                    className="mt-2 text-xs text-purple-600 hover:underline"
                  >
                    Schließen
                  </button>
                </div>
              )}
              <p className={`text-xs mt-1 ${
                formData.headline.length > 100 ? 'text-yellow-600' : 'text-gray-400'
              }`}>
                {formData.headline.length}/100 Zeichen {formData.headline.length > 100 && '(lang)'}
              </p>
            </div>

            {/* Body */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-gray-700">
                  Text * (3-6 Zeilen, 200-500 Zeichen empfohlen)
                </label>
                {config.features.aiAssistance && formData.body && (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => callAi('shorten-text')}
                      disabled={aiLoading !== null}
                      className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded hover:bg-purple-200 transition-colors disabled:opacity-50"
                    >
                      {aiLoading === 'shorten-text' ? '⟳' : '✂️ Kürzen'}
                    </button>
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          callAi('adjust-tone', e.target.value)
                          e.target.value = ''
                        }
                      }}
                      disabled={aiLoading !== null}
                      className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded hover:bg-purple-200 transition-colors disabled:opacity-50 cursor-pointer"
                      defaultValue=""
                    >
                      <option value="" disabled>🎨 Tonalität</option>
                      <option value="sachlich">Sachlich</option>
                      <option value="emotional">Emotional</option>
                      <option value="motivierend">Motivierend</option>
                      <option value="neutral">Neutral</option>
                    </select>
                  </div>
                )}
              </div>
              <textarea
                name="body"
                value={formData.body}
                onChange={handleChange}
                required
                rows={4}
                className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  formData.body.length > 600
                    ? 'border-yellow-400 bg-yellow-50'
                    : formData.body.length < 100 && formData.body.length > 0
                    ? 'border-yellow-400 bg-yellow-50'
                    : 'border-gray-300'
                }`}
                placeholder="Der ergänzende Kurztext mit Kontext und Details"
              />
              <div className="flex justify-between mt-1">
                <p className={`text-xs ${
                  formData.body.length > 600 || (formData.body.length < 100 && formData.body.length > 0)
                    ? 'text-yellow-600'
                    : formData.body.length >= 200 && formData.body.length <= 500
                    ? 'text-green-600'
                    : 'text-gray-400'
                }`}>
                  {formData.body.length} Zeichen
                  {formData.body.length < 100 && formData.body.length > 0 && ' (kurz)'}
                  {formData.body.length > 600 && ' (lang)'}
                  {formData.body.length >= 200 && formData.body.length <= 500 && ' (optimal)'}
                </p>
                <p className="text-xs text-gray-400">
                  200-500 empfohlen
                </p>
              </div>
            </div>

            {/* Kontext (NEU) */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-gray-700">
                  Kontext <span className="text-gray-400">(optional)</span>
                </label>
                {config.features.aiAssistance && formData.headline && formData.body && !formData.context && (
                  <button
                    type="button"
                    onClick={() => callAi('generate-context')}
                    disabled={aiLoading !== null}
                    className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded hover:bg-purple-200 transition-colors disabled:opacity-50 flex items-center gap-1"
                  >
                    {aiLoading === 'generate-context' ? (
                      <>
                        <span className="animate-spin">⟳</span> Generiere...
                      </>
                    ) : (
                      <>✨ Generieren</>
                    )}
                  </button>
                )}
              </div>
              <textarea
                name="context"
                value={formData.context}
                onChange={handleChange}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Warum ist das relevant? Hintergrundinformation für interessierte Leser."
              />
              <p className="text-xs text-gray-400 mt-1">
                Wird im Frontend als aufklappbarer Bereich angezeigt
              </p>
            </div>

            {/* Bild (optional) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Bild <span className="text-gray-400">(optional)</span>
              </label>

              {/* Bild-Vorschau */}
              {formData.imageUrl && (
                <div className="mb-3 relative">
                  <img
                    src={formData.imageUrl}
                    alt="Vorschau"
                    className="w-full aspect-video object-cover rounded-lg border border-gray-200"
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                    title="Bild entfernen"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* URL-Eingabe */}
                <div>
                  <input
                    type="url"
                    name="imageUrl"
                    value={formData.imageUrl}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Bild-URL eingeben"
                  />
                </div>

                {/* Datei-Upload */}
                <div>
                  <label className="flex items-center justify-center gap-2 px-3 py-2 border border-gray-300 rounded-md cursor-pointer hover:bg-gray-50 transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={imageUploading}
                    />
                    {imageUploading ? (
                      <>
                        <span className="animate-spin">...</span>
                        <span className="text-sm text-gray-600">Lädt hoch...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="text-sm text-gray-600">Bild hochladen</span>
                      </>
                    )}
                  </label>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                Empfohlenes Format: 1600×900px, Querformat (16:9). Max. 5MB.
              </p>
            </div>

            {/* Quelle + URL */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quelle *
                </label>
                <input
                  type="text"
                  name="source"
                  value={formData.source}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="z.B. Reuters, Nature, WHO"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quellen-URL
                </label>
                <input
                  type="url"
                  name="sourceUrl"
                  value={formData.sourceUrl}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="https://..."
                />
              </div>
            </div>

            {/* Datum + Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Veröffentlichungsdatum *
                </label>
                <input
                  type="date"
                  name="publishDate"
                  value={formData.publishDate}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {(Object.keys(STATUS_CONFIG) as NewsStatus[]).map((status) => (
                    <option key={status} value={status}>
                      {STATUS_CONFIG[status].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Share-Texte (aufklappbar) */}
            <div className="border border-gray-200 rounded-md">
              <button
                type="button"
                onClick={() => setShowShareTexts(!showShareTexts)}
                className="w-full px-4 py-3 flex justify-between items-center text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <span>Share-Texte (optional)</span>
                <svg
                  className={`w-5 h-5 transition-transform ${
                    showShareTexts ? 'rotate-180' : ''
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

              {showShareTexts && (
                <div className="px-4 pb-4 space-y-3 border-t border-gray-200">
                  <div className="flex justify-between items-center pt-3">
                    <p className="text-xs text-gray-500">
                      Überschreiben die Standard-Share-Texte aus der Konfiguration
                    </p>
                    {config.features.aiAssistance && formData.headline && formData.body && (
                      <button
                        type="button"
                        onClick={() => callAi('generate-share-texts')}
                        disabled={aiLoading !== null}
                        className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded hover:bg-purple-200 transition-colors disabled:opacity-50 flex items-center gap-1"
                      >
                        {aiLoading === 'generate-share-texts' ? (
                          <>
                            <span className="animate-spin">⟳</span> Generiere...
                          </>
                        ) : (
                          <>✨ Alle generieren</>
                        )}
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Kurz
                    </label>
                    <input
                      type="text"
                      name="shareTextShort"
                      value={formData.shareTextShort}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder={config.share.defaultText}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Neutral
                    </label>
                    <input
                      type="text"
                      name="shareTextNeutral"
                      value={formData.shareTextNeutral}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder={config.share.neutralText}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Emotional
                    </label>
                    <input
                      type="text"
                      name="shareTextEmotional"
                      value={formData.shareTextEmotional}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder={config.share.emotionalText}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* KI-Hinweis */}
            {aiUsed && (
              <div className="bg-purple-50 border border-purple-200 rounded-md p-3 flex items-center gap-2">
                <span className="text-purple-600">✨</span>
                <p className="text-sm text-purple-700">
                  KI-Assistenz wurde verwendet. Bitte prüfe die generierten Inhalte.
                </p>
              </div>
            )}

            {/* Warnungen */}
            {warnings.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                <p className="text-sm font-medium text-yellow-800 mb-1">Hinweise:</p>
                <ul className="text-sm text-yellow-700 list-disc list-inside space-y-1">
                  {warnings.map((warning, index) => (
                    <li key={index}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Nachricht */}
            {message && (
              <p
                className={`text-sm ${
                  message.includes('Fehler') ? 'text-red-600' : 'text-green-600'
                }`}
              >
                {message}
              </p>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className={`w-full py-3 px-4 text-white rounded-md font-medium transition-colors ${
                editingId
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {editingId ? 'Änderungen speichern' : 'Nachricht erstellen'}
            </button>
          </form>
        </div>

        {/* Suchfeld */}
        <div className="mb-4">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Nachrichten durchsuchen..."
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Übersicht */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">
              {statusFilter === 'all'
                ? 'Alle Nachrichten'
                : `${STATUS_CONFIG[statusFilter].label} (${filteredNews.length})`}
            </h2>
            {searchQuery && (
              <span className="text-sm text-gray-500">
                {filteredNews.length} Ergebnis{filteredNews.length !== 1 ? 'se' : ''}
              </span>
            )}
          </div>

          {loading ? (
            <p className="text-gray-500">Lädt...</p>
          ) : filteredNews.length === 0 ? (
            <p className="text-gray-500">
              {searchQuery
                ? 'Keine Treffer für diese Suche.'
                : 'Noch keine Nachrichten vorhanden.'}
            </p>
          ) : (
            <div className="space-y-4">
              {filteredNews.map((item) => (
                <div
                  key={item.id}
                  className={`border rounded-lg p-4 ${
                    editingId === item.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-sm text-gray-500">
                      {new Date(item.publishDate).toLocaleDateString('de-DE', {
                        weekday: 'short',
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2 py-1 rounded-full ${
                          STATUS_CONFIG[item.status].color
                        }`}
                      >
                        {STATUS_CONFIG[item.status].label}
                      </span>
                      <Link
                        href={`/admin/preview?date=${item.publishDate}`}
                        className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                      >
                        Vorschau
                      </Link>
                      <button
                        onClick={() => handleEdit(item)}
                        className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                      >
                        Bearbeiten
                      </button>
                      <button
                        onClick={() => moveToTrash(item.id)}
                        className="text-xs px-2 py-1 bg-red-50 text-red-600 rounded hover:bg-red-100 transition-colors"
                        title="In Papierkorb verschieben"
                      >
                        Löschen
                      </button>
                    </div>
                  </div>
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt=""
                      className="w-full aspect-video object-cover rounded-md mb-2"
                    />
                  )}
                  <h3 className="font-medium text-gray-900 mb-1">
                    {item.headline}
                  </h3>
                  <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                    {item.body}
                  </p>
                  {item.context && (
                    <p className="text-xs text-gray-400 italic mb-2 line-clamp-1">
                      Kontext: {item.context}
                    </p>
                  )}
                  <p className="text-xs text-gray-400">
                    Quelle:{' '}
                    {item.sourceUrl ? (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-gray-600"
                      >
                        {item.source}
                      </a>
                    ) : (
                      item.source
                    )}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Papierkorb */}
        <div className="bg-white rounded-lg shadow mt-8">
          <button
            onClick={() => setShowTrash(!showTrash)}
            className="w-full px-6 py-4 flex justify-between items-center text-left hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <span className="text-lg">🗑️</span>
              <span className="font-semibold text-gray-700">Papierkorb</span>
              {trash.length > 0 && (
                <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full">
                  {trash.length}
                </span>
              )}
            </div>
            <svg
              className={`w-5 h-5 text-gray-400 transition-transform ${showTrash ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {showTrash && (
            <div className="border-t border-gray-200 p-6">
              {trash.length === 0 ? (
                <p className="text-gray-500 text-center py-4">Der Papierkorb ist leer.</p>
              ) : (
                <>
                  <div className="flex justify-between items-center mb-4">
                    <p className="text-sm text-gray-500">
                      {trash.length} Nachricht{trash.length !== 1 ? 'en' : ''} im Papierkorb
                    </p>
                    <button
                      onClick={emptyTrash}
                      className="text-xs px-3 py-1.5 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                    >
                      Papierkorb leeren
                    </button>
                  </div>

                  <div className="space-y-3">
                    {trash.map((item) => (
                      <div
                        key={item.id}
                        className="border border-gray-200 rounded-lg p-4 bg-gray-50"
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <span className="text-sm text-gray-500">
                              {new Date(item.publishDate).toLocaleDateString('de-DE', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                              })}
                            </span>
                            {item.trashedAt && (
                              <span className="text-xs text-gray-400 ml-2">
                                (gelöscht am {new Date(item.trashedAt).toLocaleDateString('de-DE')})
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => restoreFromTrash(item.id)}
                              className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                            >
                              Wiederherstellen
                            </button>
                            <button
                              onClick={() => deletePermanently(item.id)}
                              className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                            >
                              Endgültig löschen
                            </button>
                          </div>
                        </div>
                        <h3 className="font-medium text-gray-700 mb-1">
                          {item.headline}
                        </h3>
                        <p className="text-sm text-gray-500 line-clamp-1">
                          {item.body}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
