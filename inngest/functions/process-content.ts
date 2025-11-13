import { inngest } from '@/lib/inngest'
import { prisma } from '@/lib/db'
import { processArticle } from '@/lib/processors/article-processor'
import {
  isYouTubeUrl,
  processYouTube
} from '@/lib/processors/video-processor'
import { summarize } from '@/lib/processors/summarizer'
import { logger } from '@/lib/logger'
import { captureException } from '@/lib/telemetry'

export const processContent = inngest.createFunction(
  { id: 'process-content' },
  { event: 'content/process' },
  async ({ event, step }) => {
    const { contentId, userId } = event.data as { contentId: string; userId?: string }

    logger.info('Processing content item.', {
      contentId,
      userId: userId ?? null
    })

    const contentItem = await prisma.contentItem.findUnique({
      where: { id: contentId }
    })

    if (!contentItem) {
      throw new Error(`Content item ${contentId} not found.`)
    }

    try {
      const isYouTube = isYouTubeUrl(contentItem.url)
      const processed = await step.run('fetch-content', async () => {
        if (isYouTube) {
          return processYouTube(contentItem.url)
        }
        return processArticle(contentItem.url)
      })

      const summary = await step.run('summarize-content', async () =>
        summarize(processed.content, processed.title)
      )

      await prisma.contentItem.update({
        where: { id: contentId },
        data: {
          title: processed.title,
          rawContent: processed.content,
          summary: summary.summary,
          keyPoints: summary.keyPoints,
          status: 'processed',
          contentType: isYouTube ? 'video' : 'article',
          processedAt: new Date()
        }
      })

      logger.info('Content item processed.', {
        contentId,
        userId: userId ?? null,
        contentType: isYouTube ? 'video' : 'article'
      })
    } catch (error) {
      await prisma.contentItem.update({
        where: { id: contentId },
        data: {
          status: 'failed',
          processedAt: new Date()
        }
      })

      logger.error('Content processing failed.', {
        contentId,
        userId: userId ?? null,
        error
      })

      await captureException(error, {
        contentId,
        userId: userId ?? null,
        logger: 'inngest:process-content'
      })
      throw error
    }
  }
)
