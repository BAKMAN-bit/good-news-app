import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

const newsFilePath = path.join(process.cwd(), 'src/data/news.json')

// GET: Alle Nachrichten laden (für Admin)
export async function GET() {
  try {
    const fileContent = fs.readFileSync(newsFilePath, 'utf8')
    const data = JSON.parse(fileContent)

    // Sortiere nach Datum (neueste zuerst)
    data.news.sort((a, b) => new Date(b.publish_date) - new Date(a.publish_date))

    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json({ error: 'Fehler beim Laden' }, { status: 500 })
  }
}
