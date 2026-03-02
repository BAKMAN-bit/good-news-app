import { put } from '@vercel/blob'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json(
        { error: 'Keine Datei hochgeladen' },
        { status: 400 }
      )
    }

    // Nur Bilder erlauben
    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'Nur Bilddateien erlaubt' },
        { status: 400 }
      )
    }

    // Maximale Größe: 5MB
    const maxSize = 5 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'Datei zu groß (max. 5MB)' },
        { status: 400 }
      )
    }

    // Dateiname mit Timestamp für Eindeutigkeit
    const timestamp = Date.now()
    const filename = `news-images/${timestamp}-${file.name}`

    // Upload zu Vercel Blob
    const blob = await put(filename, file, {
      access: 'public',
    })

    return NextResponse.json({
      success: true,
      url: blob.url,
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { error: 'Fehler beim Upload' },
      { status: 500 }
    )
  }
}
