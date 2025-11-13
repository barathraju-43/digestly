import * as cheerio from 'cheerio'

type ArticleResult = {
  title: string
  content: string
}

const FALLBACK_TITLE = 'Untitled Article'

const contentSelectors = [
  'article',
  '.post-content',
  '.entry-content',
  'main article',
  '[role="main"]',
  '.story-body',
  '#content'
]

export async function processArticle(url: string): Promise<ArticleResult> {
  const response = await fetch(url, {
    headers: {
      'User-Agent':
        'DailyDigestBot/1.0 (+https://daily-digest-ai.example)/contact'
    }
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch article: ${response.statusText}`)
  }

  const html = await response.text()
  const $ = cheerio.load(html)

  const title =
    $('title').first().text().trim() ||
    $('h1').first().text().trim() ||
    FALLBACK_TITLE

  for (const selector of contentSelectors) {
    const text = $(selector).text().trim()
    if (text.length > 500) {
      return { title, content: text }
    }
  }

  const paragraphs = $('p')
    .map((_idx, el) => $(el).text())
    .get()
    .join('\n')
    .trim()

  if (paragraphs.length < 200) {
    throw new Error('Could not extract meaningful article content.')
  }

  return { title, content: paragraphs }
}
