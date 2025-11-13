import { env } from '@/lib/env'

type SummarizeResult = {
  summary: string
  keyPoints: string[]
}

const GROQ_CHAT_COMPLETIONS_URL = 'https://api.groq.com/openai/v1/chat/completions'
const DEFAULT_MODEL = env.GROQ_MODEL ?? 'mixtral-8x7b-32768'

export async function summarize(content: string, title: string): Promise<SummarizeResult> {
  const prompt = `Summarize this content in 3-5 sentences and extract 3 concise key takeaways.

Return valid JSON with the shape:
{
  "summary": "string",
  "keyPoints": ["point 1", "point 2", "point 3"]
}

Title: ${title}
Content:
${content.slice(0, 8000)}
`

  const response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GROQ_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      temperature: 0.2,
      max_tokens: 800,
      messages: [
        {
          role: 'system',
          content: 'You are an assistant that converts long-form content into concise JSON summaries.'
        },
        {
          role: 'user',
          content: prompt
        }
      ]
    })
  })

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`Groq summarization failed: ${response.status} ${errorBody}`)
  }

  const payload = await response.json()
  const text: string | undefined = payload?.choices?.[0]?.message?.content

  if (!text) {
    throw new Error('Groq returned an empty response.')
  }

  const cleaned = text
    .replace(/```json/gi, '```')
    .replace(/```/g, '')
    .replace(/^here is .*?:/i, '')
    .replace(/^json:/i, '')
    .trim()

  try {
    const parsed = JSON.parse(cleaned) as Partial<SummarizeResult>
    if (!parsed.summary || !Array.isArray(parsed.keyPoints)) {
      throw new Error('Malformed summary response.')
    }
    return {
      summary: parsed.summary,
      keyPoints: parsed.keyPoints.map((point) => String(point))
    }
  } catch (error) {
    throw new Error(`Failed to parse Groq response: ${(error as Error).message}`)
  }
}
