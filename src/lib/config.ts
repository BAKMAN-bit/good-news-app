/**
 * Config-Loader
 *
 * Importiert die zentrale Projektkonfiguration und stellt
 * Helper-Funktionen für den Zugriff bereit.
 */

import config, { type ProjectConfig } from '../../project.config'

// Re-export für einfachen Import
export { config }
export type { ProjectConfig }

// Helper: CSS-Variablen aus Config generieren
export function getCSSVariables(): Record<string, string> {
  return {
    '--color-primary': config.theme.primaryColor,
    '--color-background': config.theme.backgroundColor,
    '--color-text': config.theme.textColor,
    '--color-muted': config.theme.mutedColor,
    '--font-headline': config.theme.fontHeadline,
    '--font-body': config.theme.fontBody,
  }
}

// Helper: Meta-Tags für SEO
export function getMetaTags() {
  return {
    title: config.meta.title,
    description: config.meta.description,
    openGraph: {
      title: config.meta.title,
      description: config.meta.description,
      images: [config.meta.ogImage],
    },
  }
}

// Helper: Share-Text generieren
export function getShareText(
  headline: string,
  body: string,
  source: string,
  sourceUrl?: string,
  variant: 'default' | 'emotional' | 'neutral' = 'default'
): string {
  const prefix = {
    default: config.share.defaultText,
    emotional: config.share.emotionalText,
    neutral: config.share.neutralText,
  }[variant]

  const sourceInfo = sourceUrl ? `${source} (${sourceUrl})` : source

  return `${prefix}\n\n${headline}\n\n${body}\n\nQuelle: ${sourceInfo}\n\nVia ${config.projectName}`
}

// Helper: Initiator-Text
export function getInitiatorText(): string | null {
  if (!config.initiator.visible) return null
  return `${config.initiator.prefix} ${config.initiator.name}`
}

// Helper: Datum formatieren basierend auf Locale
export function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString(config.locale, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}
