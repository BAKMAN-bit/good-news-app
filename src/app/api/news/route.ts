import { NextResponse } from 'next/server'
import { promises as fs } from 'fs'
import path from 'path'
import type { NewsItem, NewsData } from '@/lib/types'

function getNewsFilePath(): string {
  return path.join(process.cwd(), 'src', 'data', 'news.json')
}

function getTodayString(): string {
  const today = new Date()
  return today.toISOString().split('T')[0]
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

// GET: Hole die Nachricht des Tages
export async function GET() {
  try {
    const newsFilePath = getNewsFilePath()
    const fileContent = await fs.readFile(newsFilePath, 'utf8')
    const data: NewsData = JSON.parse(fileContent)

    const today = getTodayString()

    // Finde die Nachricht für heute (published oder scheduled mit heutigem Datum)
    const todaysNews = data.news.find(
      (item) =>
        item.publishDate === today &&
        (item.status === 'published' || item.status === 'scheduled')
    )

    if (todaysNews) {
      return NextResponse.json(todaysNews)
    }

    // Fallback: Zeige die neueste published Nachricht
    const latestPublished = data.news
      .filter((item) => item.status === 'published' && item.publishDate <= today)
      .sort((a, b) => new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime())[0]

    if (latestPublished) {
      return NextResponse.json(latestPublished)
    }

    return NextResponse.json(null)
  } catch (error) {
    console.error('GET /api/news error:', error)
    return NextResponse.json(
      { error: 'Fehler beim Laden der Nachricht' },
      { status: 500 }
    )
  }
}

// POST: Neue Nachricht hinzufügen oder aktualisieren (für Admin)
export async function POST(request: Request) {
  try {
    const input = await request.json()

    // Validierung
    if (!input.headline || !input.body || !input.source || !input.publishDate) {
      return NextResponse.json(
        { error: 'Fehlende Pflichtfelder: headline, body, source, publishDate' },
        { status: 400 }
      )
    }

    const newsFilePath = getNewsFilePath()
    const fileContent = await fs.readFile(newsFilePath, 'utf8')
    const data: NewsData = JSON.parse(fileContent)

    const now = new Date().toISOString()

    // Prüfe ob bereits ein Eintrag für dieses Datum existiert
    const existingIndex = data.news.findIndex(
      (item) => item.publishDate === input.publishDate
    )

    const newsItem: NewsItem = {
      id: existingIndex >= 0 ? data.news[existingIndex].id : generateId(),
      headline: input.headline,
      body: input.body,
      context: input.context || undefined,
      source: input.source,
      sourceUrl: input.sourceUrl || undefined,
      publishDate: input.publishDate,
      status: input.status || 'draft',
      shareTextShort: input.shareTextShort || undefined,
      shareTextNeutral: input.shareTextNeutral || undefined,
      shareTextEmotional: input.shareTextEmotional || undefined,
      createdBy: input.createdBy || undefined,
      createdAt: existingIndex >= 0 ? data.news[existingIndex].createdAt : now,
      updatedAt: now,
    }

    if (existingIndex >= 0) {
      data.news[existingIndex] = newsItem
    } else {
      data.news.push(newsItem)
    }

    // Sortiere nach Datum (neueste zuerst)
    data.news.sort(
      (a, b) => new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime()
    )

    // Speichere
    await fs.writeFile(newsFilePath, JSON.stringify(data, null, 2))

    return NextResponse.json({ success: true, news: newsItem })
  } catch (error) {
    console.error('POST /api/news error:', error)
    return NextResponse.json({ error: 'Fehler beim Speichern' }, { status: 500 })
  }
}
