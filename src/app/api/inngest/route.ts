import { serve } from 'inngest/next'

import { inngest } from '@/lib/inngest'
import { processContent } from '@inngest/functions/process-content'

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [processContent]
})
