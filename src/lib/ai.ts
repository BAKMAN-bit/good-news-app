import { config } from './config'

export type AiAction =
  | 'suggest-headline'
  | 'shorten-text'
  | 'adjust-tone'
  | 'generate-share-texts'
  | 'generate-context'

export interface AiRequest {
  action: AiAction
  headline?: string
  body?: string
  source?: string
  targetTone?: 'sachlich' | 'emotional' | 'motivierend' | 'neutral'
}

export interface AiResponse {
  success: boolean
  result?: {
    headlines?: string[]
    text?: string
    shareTexts?: {
      short: string
      neutral: string
      emotional: string
    }
    context?: string
  }
  error?: string
}

// System-Prompts für verschiedene Aktionen
export function getSystemPrompt(action: AiAction, tone: string): string {
  const baseContext = `Du bist ein Redaktionsassistent für "${config.projectName}", ein Projekt das täglich eine gute Nachricht veröffentlicht.
Die Zielgruppe sind Menschen, die sich eine Pause von negativen Nachrichten wünschen.
Der Ton ist ${tone}, hoffnungsvoll und authentisch - nie reißerisch oder übertrieben.
Antworte immer auf Deutsch.`

  const prompts: Record<AiAction, string> = {
    'suggest-headline': `${baseContext}

Deine Aufgabe: Generiere 3 alternative Headline-Vorschläge für eine gute Nachricht.
- Jede Headline sollte zwischen 40-80 Zeichen lang sein
- Sie soll neugierig machen, ohne zu übertreiben
- Vermeide Clickbait und Superlative
- Formatiere die Antwort als JSON-Array: ["Headline 1", "Headline 2", "Headline 3"]`,

    'shorten-text': `${baseContext}

Deine Aufgabe: Kürze den gegebenen Text auf 2-4 prägnante Sätze.
- Behalte die Kernaussage bei
- Entferne unnötige Details
- Der Text soll sich gut zum Teilen eignen
- Antworte nur mit dem gekürzten Text, ohne Anführungszeichen oder Erklärungen.`,

    'adjust-tone': `${baseContext}

Deine Aufgabe: Formuliere den Text um, um die gewünschte Tonalität zu erreichen.
- Behalte alle Fakten bei
- Passe nur den Stil und die Wortwahl an
- Antworte nur mit dem umformulierten Text, ohne Anführungszeichen oder Erklärungen.`,

    'generate-share-texts': `${baseContext}

Deine Aufgabe: Erstelle 3 Share-Text-Varianten für Social Media.
- "short": Ein kurzer, direkter Einleitungssatz (max 50 Zeichen)
- "neutral": Eine sachliche Einleitung (max 80 Zeichen)
- "emotional": Eine emotionale, persönliche Einleitung (max 80 Zeichen)

Formatiere die Antwort als JSON-Objekt:
{"short": "...", "neutral": "...", "emotional": "..."}`,

    'generate-context': `${baseContext}

Deine Aufgabe: Schreibe einen kurzen Kontext-Absatz (2-3 Sätze), der erklärt, warum diese Nachricht relevant und bedeutsam ist.
- Ordne die Nachricht in einen größeren Zusammenhang ein
- Erkläre, was das für die Leser bedeutet
- Bleibe hoffnungsvoll, aber sachlich
- Antworte nur mit dem Kontext-Text, ohne Anführungszeichen oder Erklärungen.`
  }

  return prompts[action]
}

// User-Prompt für die jeweilige Aktion
export function getUserPrompt(request: AiRequest): string {
  const { action, headline, body, source, targetTone } = request

  switch (action) {
    case 'suggest-headline':
      return `Generiere 3 Headline-Vorschläge für diese Nachricht:

Aktueller Body: ${body || '(nicht vorhanden)'}
Quelle: ${source || '(nicht angegeben)'}`

    case 'shorten-text':
      return `Kürze diesen Text:

${body}`

    case 'adjust-tone':
      return `Formuliere diesen Text um mit der Tonalität "${targetTone}":

${body}`

    case 'generate-share-texts':
      return `Erstelle Share-Texte für diese Nachricht:

Headline: ${headline}
Body: ${body}`

    case 'generate-context':
      return `Schreibe einen Kontext für diese Nachricht:

Headline: ${headline}
Body: ${body}
Quelle: ${source || '(nicht angegeben)'}`

    default:
      return ''
  }
}

// Parse AI response based on action type
export function parseAiResponse(action: AiAction, content: string): AiResponse['result'] {
  try {
    switch (action) {
      case 'suggest-headline': {
        // Versuche JSON zu parsen
        const jsonMatch = content.match(/\[[\s\S]*\]/)
        if (jsonMatch) {
          const headlines = JSON.parse(jsonMatch[0])
          return { headlines }
        }
        // Fallback: Zeilen als Headlines
        const lines = content.split('\n').filter(l => l.trim().length > 10)
        return { headlines: lines.slice(0, 3) }
      }

      case 'shorten-text':
      case 'adjust-tone':
        return { text: content.trim() }

      case 'generate-share-texts': {
        const jsonMatch = content.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0])
          return {
            shareTexts: {
              short: parsed.short || '',
              neutral: parsed.neutral || '',
              emotional: parsed.emotional || ''
            }
          }
        }
        return { shareTexts: { short: '', neutral: '', emotional: '' } }
      }

      case 'generate-context':
        return { context: content.trim() }

      default:
        return {}
    }
  } catch (e) {
    console.error('Error parsing AI response:', e)
    return { text: content.trim() }
  }
}
