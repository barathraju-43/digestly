import * as cheerio from 'cheerio'
import { YoutubeTranscript } from 'youtube-transcript'

type VideoResult = {
  title: string
  content: string
}

const YOUTUBE_HOSTS = ['youtube.com', 'youtu.be']

function normalizeUrl(url: string) {
  try {
    return new URL(url)
  } catch {
    throw new Error('Invalid URL')
  }
}

export function isYouTubeUrl(url: string) {
  const parsed = normalizeUrl(url)
  return YOUTUBE_HOSTS.some((host) => parsed.hostname.includes(host))
}

export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/,
    /youtube\.com\/embed\/([A-Za-z0-9_-]{11})/,
    /youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/
  ]

  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) {
      return match[1]
    }
  }

  const parsed = normalizeUrl(url)
  return parsed.searchParams.get('v')
}

async function fetchVideoTitle(videoId: string) {
  const response = await fetch(`https://www.youtube.com/watch?v=${videoId}`)
  if (!response.ok) {
    return `YouTube Video ${videoId}`
  }

  const html = await response.text()
  const $ = cheerio.load(html)
  const title = $('title').text().replace('- YouTube', '').trim()
  return title || `YouTube Video ${videoId}`
}

async function fetchFallbackContent(videoId: string) {
  try {
    const response = await fetch(`https://www.youtube.com/watch?v=${videoId}`)
    if (!response.ok) {
      return null
    }

    const html = await response.text()
    const $ = cheerio.load(html)

    const description =
      $('meta[name="description"]').attr('content') ||
      $('#description').text() ||
      ''

    const title =
      $('meta[property="og:title"]').attr('content') ||
      $('title').text().replace('- YouTube', '').trim() ||
      `YouTube Video ${videoId}`

    if (!description.trim()) {
      return null
    }

    return {
      title,
      content: description.trim()
    }
  } catch {
    return null
  }
}

export async function processYouTube(url: string): Promise<VideoResult> {
  const videoId = extractVideoId(url)
  if (!videoId) {
    throw new Error('Invalid YouTube URL')
  }

  const title = await fetchVideoTitle(videoId)

  const transcriptContent = await fetchTranscriptWithFallback(videoId)
  if (transcriptContent) {
    return { title, content: transcriptContent }
  }

  const fallback = await fetchFallbackContent(videoId)
  if (fallback) {
    return fallback
  }

  throw new Error('Transcript unavailable and no fallback content found for this video.')
}

async function fetchTranscriptWithFallback(videoId: string) {
  const languageAttempts = ['en', 'en-US', 'en-GB', 'auto']

  for (const lang of languageAttempts) {
    try {
      const transcript =
        lang === 'auto'
          ? await YoutubeTranscript.fetchTranscript(videoId)
          : await YoutubeTranscript.fetchTranscript(videoId, { lang })

      const content = transcript.map((item) => item.text).join(' ').trim()
      if (content.length > 0) {
        return content
      }
    } catch {
      // try the next language
    }
  }

  return null
}
