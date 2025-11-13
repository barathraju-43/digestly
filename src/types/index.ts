export interface ContentItem {
  id: string
  userId: string
  url: string
  title: string | null
  contentType: string | null
  rawContent: string | null
  summary: string | null
  keyPoints: string[] | null
  status: 'pending' | 'processed' | 'failed'
  source: string | null
  createdAt: Date
  processedAt: Date | null
}

export interface UserSettings {
  userId: string
  digestTime: string | null
  timezone: string | null
  maxItemsPerDigest: number
  emailEnabled: boolean
  createdAt: Date
  updatedAt: Date
}

export interface Digest {
  id: string
  userId: string
  digestDate: Date
  items: string[]
  htmlContent: string | null
  sentAt: Date | null
  createdAt: Date
}
