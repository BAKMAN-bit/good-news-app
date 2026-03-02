import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import type { NewsItem } from '@/lib/types'

function getTodayDate(): Date {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return today
}

// Konvertiert Prisma-Objekt zu NewsItem (für Frontend-Kompatibilität)
function toNewsItem(item: any): NewsItem {
  return {
    id: item.id,
    headline: item.headline,
    body: item.body,
    context: item.context || undefined,
    imageUrl: item.imageUrl || undefined,
    source: item.source,
    sourceUrl: item.sourceUrl || undefined,
    publishDate: item.publishDate.toISOString().split('T')[0],
    status: item.status,
    shareTextShort: item.shareTextShort || undefined,
    shareTextNeutral: item.shareTextNeutral || undefined,
    shareTextEmotional: item.shareTextEmotional || undefined,
    createdBy: item.createdBy || undefined,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    aiAssisted: item.aiAssisted || undefined,
    trashedAt: item.trashedAt?.toISOString() || undefined,
  }
}

// GET: Hole die Nachricht des Tages
export async function GET() {
  try {
    const today = getTodayDate()

    // Finde die Nachricht für heute (published oder scheduled)
    let todaysNews = await prisma.news.findFirst({
      where: {
        publishDate: today,
        status: { in: ['published', 'scheduled'] },
        trashedAt: null, // Nicht im Papierkorb
      },
    })

    if (todaysNews) {
      return NextResponse.json(toNewsItem(todaysNews))
    }

    // Fallback: Zeige die neueste published Nachricht
    const latestPublished = await prisma.news.findFirst({
      where: {
        status: 'published',
        publishDate: { lte: today },
        trashedAt: null,
      },
      orderBy: { publishDate: 'desc' },
    })

    if (latestPublished) {
      return NextResponse.json(toNewsItem(latestPublished))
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

    const publishDate = new Date(input.publishDate)
    publishDate.setHours(0, 0, 0, 0)

    // Prüfe ob bereits ein Eintrag für dieses Datum existiert (nicht im Papierkorb)
    const existing = await prisma.news.findFirst({
      where: {
        publishDate: publishDate,
        trashedAt: null,
      },
    })

    const newsData = {
      headline: input.headline,
      body: input.body,
      context: input.context || null,
      imageUrl: input.imageUrl || null,
      source: input.source,
      sourceUrl: input.sourceUrl || null,
      publishDate: publishDate,
      status: input.status || 'draft',
      shareTextShort: input.shareTextShort || null,
      shareTextNeutral: input.shareTextNeutral || null,
      shareTextEmotional: input.shareTextEmotional || null,
      createdBy: input.createdBy || null,
      aiAssisted: input.aiAssisted || false,
    }

    let newsItem

    if (existing) {
      // Update existierender Eintrag
      newsItem = await prisma.news.update({
        where: { id: existing.id },
        data: newsData,
      })
    } else {
      // Neuer Eintrag
      newsItem = await prisma.news.create({
        data: newsData,
      })
    }

    return NextResponse.json({ success: true, news: toNewsItem(newsItem) })
  } catch (error) {
    console.error('POST /api/news error:', error)
    return NextResponse.json({ error: 'Fehler beim Speichern' }, { status: 500 })
  }
}
