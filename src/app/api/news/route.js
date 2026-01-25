import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

// Pfad zur News-Datei
const newsFilePath = path.join(process.cwd(), 'src/data/news.json')

// Hilfsfunktion: Heutiges Datum im Format YYYY-MM-DD
function getTodayString() {
  const today = new Date()
  return today.toISOString().split('T')[0]
}

// GET: Hole die Nachricht des Tages
export async function GET() {
  try {
    const fileContent = fs.readFileSync(newsFilePath, 'utf8')
    const data = JSON.parse(fileContent)

    const today = getTodayString()

    // Finde die Nachricht für heute (published oder scheduled mit heutigem Datum)
    const todaysNews = data.news.find(item =>
      item.publish_date === today &&
      (item.status === 'published' || item.status === 'scheduled')
    )

    if (todaysNews) {
      return NextResponse.json(todaysNews)
    }

    // Fallback: Zeige die neueste published Nachricht
    const latestPublished = data.news
      .filter(item => item.status === 'published' && item.publish_date <= today)
      .sort((a, b) => new Date(b.publish_date) - new Date(a.publish_date))[0]

    if (latestPublished) {
      return NextResponse.json(latestPublished)
    }

    return NextResponse.json(null)
  } catch (error) {
    return NextResponse.json({ error: 'Fehler beim Laden der Nachricht' }, { status: 500 })
  }
}

// POST: Neue Nachricht hinzufügen (für Admin)
export async function POST(request) {
  try {
    const newNews = await request.json()

    // Validierung
    if (!newNews.headline || !newNews.text || !newNews.source || !newNews.publish_date) {
      return NextResponse.json(
        { error: 'Fehlende Pflichtfelder: headline, text, source, publish_date' },
        { status: 400 }
      )
    }

    const fileContent = fs.readFileSync(newsFilePath, 'utf8')
    const data = JSON.parse(fileContent)

    // Erstelle neuen Eintrag
    const newsItem = {
      id: newNews.publish_date,
      headline: newNews.headline,
      text: newNews.text,
      source: newNews.source,
      publish_date: newNews.publish_date,
      status: newNews.status || 'scheduled'
    }

    // Prüfe ob bereits ein Eintrag für dieses Datum existiert
    const existingIndex = data.news.findIndex(item => item.publish_date === newNews.publish_date)
    if (existingIndex >= 0) {
      data.news[existingIndex] = newsItem
    } else {
      data.news.push(newsItem)
    }

    // Sortiere nach Datum
    data.news.sort((a, b) => new Date(b.publish_date) - new Date(a.publish_date))

    // Speichere
    fs.writeFileSync(newsFilePath, JSON.stringify(data, null, 2))

    return NextResponse.json({ success: true, news: newsItem })
  } catch (error) {
    return NextResponse.json({ error: 'Fehler beim Speichern' }, { status: 500 })
  }
}
