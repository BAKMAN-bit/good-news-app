/**
 * Zentrale Type-Definitionen
 *
 * Alle Datenstrukturen an einer Stelle definiert.
 */

// Status-Workflow: draft → review → scheduled → published
export type NewsStatus = 'draft' | 'review' | 'scheduled' | 'published'

export interface NewsItem {
  // Identifikation
  id: string

  // Hauptinhalt
  headline: string
  body: string                    // Umbenannt von "text" für Klarheit
  context?: string                // NEU: Warum ist das relevant?
  imageUrl?: string               // NEU: Optionales Bild

  // Quelle
  source: string
  sourceUrl?: string              // Umbenannt von "source_url" (camelCase)

  // Veröffentlichung
  publishDate: string             // Format: YYYY-MM-DD
  status: NewsStatus

  // Share-Texte (optional, überschreiben Config-Defaults)
  shareTextShort?: string         // NEU: Kurzer Share-Text
  shareTextNeutral?: string       // NEU: Neutraler Share-Text
  shareTextEmotional?: string     // NEU: Emotionaler Share-Text

  // Metadaten
  createdBy?: string              // NEU: Wer hat es erstellt?
  createdAt: string               // ISO DateTime
  updatedAt: string               // ISO DateTime
  aiAssisted?: boolean            // NEU: Mit KI-Unterstützung erstellt?
  trashedAt?: string              // NEU: Wann in Papierkorb verschoben?
}

// Für die JSON-Datei
export interface NewsData {
  news: NewsItem[]
  trash?: NewsItem[]              // Papierkorb
}

// Für das Admin-Formular (alle Felder als Strings für einfache Handhabung)
export interface NewsFormData {
  headline: string
  body: string
  context: string
  imageUrl: string
  source: string
  sourceUrl: string
  publishDate: string
  status: NewsStatus
  shareTextShort: string
  shareTextNeutral: string
  shareTextEmotional: string
}

// Status-Konfiguration für UI
export const STATUS_CONFIG: Record<NewsStatus, { label: string; color: string }> = {
  draft: {
    label: 'Entwurf',
    color: 'bg-gray-100 text-gray-800',
  },
  review: {
    label: 'In Prüfung',
    color: 'bg-yellow-100 text-yellow-800',
  },
  scheduled: {
    label: 'Geplant',
    color: 'bg-blue-100 text-blue-800',
  },
  published: {
    label: 'Veröffentlicht',
    color: 'bg-green-100 text-green-800',
  },
}

// Helper: Leeres Formular
export const EMPTY_FORM_DATA: NewsFormData = {
  headline: '',
  body: '',
  context: '',
  imageUrl: '',
  source: '',
  sourceUrl: '',
  publishDate: '',
  status: 'draft',
  shareTextShort: '',
  shareTextNeutral: '',
  shareTextEmotional: '',
}
