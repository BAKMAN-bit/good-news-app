/**
 * PROJEKT-KONFIGURATION
 *
 * Diese Datei ist die zentrale Stelle für alle projektspezifischen Einstellungen.
 * Für eine neue White-Label-Instanz: Nur diese Datei anpassen.
 */

export interface ProjectConfig {
  // Grundeinstellungen
  projectName: string
  claim: string
  locale: string

  // Theme / Design
  theme: {
    primaryColor: string
    backgroundColor: string
    textColor: string
    mutedColor: string
    fontHeadline: string
    fontBody: string
  }

  // Initiator / Absender
  initiator: {
    name: string
    visible: boolean
    prefix: string
  }

  // Share-Texte (Vorlagen für Social Sharing)
  share: {
    defaultText: string
    emotionalText: string
    neutralText: string
  }

  // Meta-Daten (SEO, Open Graph)
  meta: {
    title: string
    description: string
    ogImage: string
  }

  // Feature-Flags
  features: {
    darkMode: boolean
    offlineSupport: boolean
    aiAssistance: boolean
  }

  // KI-Einstellungen
  ai: {
    provider: 'anthropic' | 'openai'
    model: string
    tone: 'sachlich' | 'emotional' | 'motivierend' | 'neutral'
    showAiLabel: boolean  // Zeige "KI-unterstützt" im Frontend
  }

  // Admin-Bereich
  admin: {
    password: string  // Einfaches Passwort für Admin-Zugang
  }
}

const config: ProjectConfig = {
  // === GRUNDEINSTELLUNGEN ===
  projectName: "GOOD NEWS",
  claim: "Eine gute Nachricht pro Tag",
  locale: "de-DE",

  // === THEME / DESIGN ===
  theme: {
    primaryColor: "#2D5A27",      // Grün für Buttons/Akzente
    backgroundColor: "#F7F5F2",   // Warmer, heller Hintergrund
    textColor: "#1A1A1A",         // Haupttext
    mutedColor: "#6B6B6B",        // Sekundärtext, Datumsanzeige
    fontHeadline: "Mark Pro Ultra, Impact, Arial Black, sans-serif",
    fontBody: "Inter, system-ui, sans-serif",
  },

  // === INITIATOR / ABSENDER ===
  initiator: {
    name: "GOODWILLRUN GmbH",
    visible: true,
    prefix: "Eine Initiative der",
  },

  // === SHARE-TEXTE ===
  share: {
    defaultText: "Das hat mich heute bewegt:",
    emotionalText: "Eine Nachricht, die Mut macht:",
    neutralText: "Lesenswert:",
  },

  // === META-DATEN ===
  meta: {
    title: "GOOD NEWS – Deine Nachricht für heute",
    description: "Jeden Tag eine gute Nachricht. Kein Feed, kein Scroll, keine Ablenkung.",
    ogImage: "/og-default.png",
  },

  // === FEATURE-FLAGS ===
  features: {
    darkMode: false,
    offlineSupport: true,
    aiAssistance: true,  // KI-Assistenz aktivieren
  },

  // === KI-EINSTELLUNGEN ===
  ai: {
    provider: "anthropic",           // 'anthropic' oder 'openai'
    model: "claude-sonnet-4-20250514",  // Modell-ID
    tone: "motivierend",             // Grundtonalität für generierte Texte
    showAiLabel: false,              // "KI-unterstützt" im Frontend anzeigen
  },

  // === ADMIN-BEREICH ===
  admin: {
    password: "goodnews2026",  // Bitte in Produktion ändern!
  },
}

export default config
