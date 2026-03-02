import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import type { NewsItem } from '@/lib/types'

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

// GET: Alle Nachrichten laden (für Admin)
export async function GET() {
  try {
    // Aktive Nachrichten (nicht im Papierkorb)
    const newsItems = await prisma.news.findMany({
      where: { trashedAt: null },
      orderBy: { publishDate: 'desc' },
    })

    // Papierkorb
    const trashItems = await prisma.news.findMany({
      where: { trashedAt: { not: null } },
      orderBy: { trashedAt: 'desc' },
    })

    return NextResponse.json({
      news: newsItems.map(toNewsItem),
      trash: trashItems.map(toNewsItem),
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

    // Prüfe ob Nachricht existiert und nicht bereits im Papierkorb
    const item = await prisma.news.findFirst({
      where: { id, trashedAt: null },
    })

    if (!item) {
      return NextResponse.json({ error: 'Nachricht nicht gefunden' }, { status: 404 })
    }

    // In Papierkorb verschieben
    await prisma.news.update({
      where: { id },
      data: { trashedAt: new Date() },
    })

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

    if (action === 'restore') {
      // Aus Papierkorb wiederherstellen
      const item = await prisma.news.findFirst({
        where: { id, trashedAt: { not: null } },
      })

      if (!item) {
        return NextResponse.json({ error: 'Nachricht nicht im Papierkorb' }, { status: 404 })
      }

      await prisma.news.update({
        where: { id },
        data: { trashedAt: null },
      })

      return NextResponse.json({ success: true, message: 'Wiederhergestellt' })
    }

    if (action === 'delete-permanent') {
      // Endgültig löschen
      const item = await prisma.news.findFirst({
        where: { id, trashedAt: { not: null } },
      })

      if (!item) {
        return NextResponse.json({ error: 'Nachricht nicht im Papierkorb' }, { status: 404 })
      }

      await prisma.news.delete({
        where: { id },
      })

      return NextResponse.json({ success: true, message: 'Endgültig gelöscht' })
    }

    if (action === 'empty-trash') {
      // Papierkorb leeren
      await prisma.news.deleteMany({
        where: { trashedAt: { not: null } },
      })

      return NextResponse.json({ success: true, message: 'Papierkorb geleert' })
    }

    return NextResponse.json({ error: 'Unbekannte Aktion' }, { status: 400 })
  } catch (error) {
    console.error('PATCH /api/admin/news error:', error)
    return NextResponse.json({ error: 'Fehler bei der Aktion' }, { status: 500 })
  }
}
