import { NextRequest, NextResponse } from 'next/server'
import { config } from '@/lib/config'
import {
  type AiRequest,
  type AiResponse,
  getSystemPrompt,
  getUserPrompt,
  parseAiResponse,
} from '@/lib/ai'

export async function POST(request: NextRequest): Promise<NextResponse<AiResponse>> {
  // Prüfe ob KI aktiviert ist
  if (!config.features.aiAssistance) {
    return NextResponse.json({
      success: false,
      error: 'KI-Assistenz ist deaktiviert',
    })
  }

  try {
    const body: AiRequest = await request.json()
    const { action } = body

    if (!action) {
      return NextResponse.json({
        success: false,
        error: 'Keine Aktion angegeben',
      })
    }

    const systemPrompt = getSystemPrompt(action, config.ai.tone)
    const userPrompt = getUserPrompt(body)

    let responseText: string

    if (config.ai.provider === 'anthropic') {
      responseText = await callAnthropic(systemPrompt, userPrompt)
    } else if (config.ai.provider === 'openai') {
      responseText = await callOpenAI(systemPrompt, userPrompt)
    } else {
      return NextResponse.json({
        success: false,
        error: 'Unbekannter KI-Provider',
      })
    }

    const result = parseAiResponse(action, responseText)

    return NextResponse.json({
      success: true,
      result,
    })
  } catch (error) {
    console.error('AI API Error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Ein Fehler ist aufgetreten',
    })
  }
}

async function callAnthropic(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY

  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY nicht konfiguriert. Bitte in .env.local setzen.')
  }

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.ai.model,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userPrompt,
        },
      ],
    }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(`Anthropic API Fehler: ${response.status} - ${JSON.stringify(errorData)}`)
  }

  const data = await response.json()
  return data.content?.[0]?.text || ''
}

async function callOpenAI(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    throw new Error('OPENAI_API_KEY nicht konfiguriert. Bitte in .env.local setzen.')
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: config.ai.model,
      max_tokens: 1024,
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: userPrompt,
        },
      ],
    }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(`OpenAI API Fehler: ${response.status} - ${JSON.stringify(errorData)}`)
  }

  const data = await response.json()
  return data.choices?.[0]?.message?.content || ''
}
