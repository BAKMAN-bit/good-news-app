import { NextRequest, NextResponse } from 'next/server'
import { promises as fs } from 'fs'
import path from 'path'
import type { NewsData, NewsItem } from '@/lib/types'

function getNewsFilePath(): string {
  return path.join(process.cwd(), 'src', 'data', 'news.json')
}

async function loadData(): Promise<NewsData> {
  const newsFilePath = getNewsFilePath()
  const fileContent = await fs.readFile(newsFilePath, 'utf8')
  return JSON.parse(fileContent)
}

async function saveData(data: NewsData): Promise<void> {
  const newsFilePath = getNewsFilePath()
  await fs.writeFile(newsFilePath, JSON.stringify(data, null, 2), 'utf8')
}

// GET: Alle Nachrichten laden (für Admin)
export async function GET() {
  try {
    const data = await loadData()

    // Sortiere nach Datum (neueste zuerst)
    data.news.sort(
      (a, b) => new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime()
    )

    // Sortiere Papierkorb nach Löschdatum (neueste zuerst)
    if (data.trash) {
      data.trash.sort(
        (a, b) => new Date(b.trashedAt || 0).getTime() - new Date(a.trashedAt || 0).getTime()
      )
    }

    return NextResponse.json({
      news: data.news,
      trash: data.trash || [],
    })
  } catch (error) {
    console.error('GET /api/admin/news error:', error)
    return NextResponse.json({ error: 'Fehler beim Laden' }, { status: 500 })
  }
}

// DELETE: Nachricht in Papierkorb verschieben
export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json()

    if (!id) {
      return NextResponse.json({ error: 'Keine ID angegeben' }, { status: 400 })
    }

    const data = await loadData()

    // Finde die Nachricht
    const itemIndex = data.news.findIndex((item) => item.id === id)

    if (itemIndex === -1) {
      return NextResponse.json({ error: 'Nachricht nicht gefunden' }, { status: 404 })
    }

    // Entferne aus news und füge zu trash hinzu
    const [item] = data.news.splice(itemIndex, 1)
    item.trashedAt = new Date().toISOString()

    if (!data.trash) {
      data.trash = []
    }
    data.trash.push(item)

    await saveData(data)

    return NextResponse.json({ success: true, message: 'In Papierkorb verschoben' })
  } catch (error) {
    console.error('DELETE /api/admin/news error:', error)
    return NextResponse.json({ error: 'Fehler beim Löschen' }, { status: 500 })
  }
}

// PATCH: Aktionen auf Nachrichten (Wiederherstellen, endgültig löschen)
export async function PATCH(request: NextRequest) {
  try {
    const { id, action } = await request.json()

    if (!id || !action) {
      return NextResponse.json({ error: 'ID und Aktion erforderlich' }, { status: 400 })
    }

    const data = await loadData()

    if (action === 'restore') {
      // Aus Papierkorb wiederherstellen
      if (!data.trash) {
        return NextResponse.json({ error: 'Papierkorb ist leer' }, { status: 404 })
      }

      const itemIndex = data.trash.findIndex((item) => item.id === id)

      if (itemIndex === -1) {
        return NextResponse.json({ error: 'Nachricht nicht im Papierkorb' }, { status: 404 })
      }

      const [item] = data.trash.splice(itemIndex, 1)
      delete item.trashedAt
      data.news.push(item)

      await saveData(data)

      return NextResponse.json({ success: true, message: 'Wiederhergestellt' })
    }

    if (action === 'delete-permanent') {
      // Endgültig löschen
      if (!data.trash) {
        return NextResponse.json({ error: 'Papierkorb ist leer' }, { status: 404 })
      }

      const itemIndex = data.trash.findIndex((item) => item.id === id)

      if (itemIndex === -1) {
        return NextResponse.json({ error: 'Nachricht nicht im Papierkorb' }, { status: 404 })
      }

      data.trash.splice(itemIndex, 1)

      await saveData(data)

      return NextResponse.json({ success: true, message: 'Endgültig gelöscht' })
    }

    if (action === 'empty-trash') {
      // Papierkorb leeren
      data.trash = []
      await saveData(data)

      return NextResponse.json({ success: true, message: 'Papierkorb geleert' })
    }

    return NextResponse.json({ error: 'Unbekannte Aktion' }, { status: 400 })
  } catch (error) {
    console.error('PATCH /api/admin/news error:', error)
    return NextResponse.json({ error: 'Fehler bei der Aktion' }, { status: 500 })
  }
}
