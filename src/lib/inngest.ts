import { Inngest } from 'inngest'

export const inngest = new Inngest({
  id: 'daily-digest-ai',
  name: 'Daily Digest AI',
  eventKey: process.env.INNGEST_SIGNING_KEY
})
