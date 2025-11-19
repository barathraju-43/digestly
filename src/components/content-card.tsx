"use client"

import { ExternalLink, Trash2 } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

type ContentCardProps = {
  item: {
    id: string
    url: string
    title: string | null
    summary: string | null
    keyPoints: string[] | null
    status: 'pending' | 'processed' | 'failed'
    createdAt: string
  }
  onDelete: (id: string) => Promise<void> | void
}

const badgeVariantMap: Record<
  ContentCardProps['item']['status'],
  'default' | 'success' | 'warning' | 'destructive'
> = {
  processed: 'success',
  pending: 'warning',
  failed: 'destructive'
}

export function ContentCard({ item, onDelete }: ContentCardProps) {
  return (
    <Card className="w-full border-slate-800/50 bg-slate-900/40 backdrop-blur transition-all hover:bg-slate-900/60 hover:shadow-lg hover:shadow-sky-900/10">
      <CardHeader>
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg leading-snug text-slate-100 line-clamp-2">
              {item.title || 'Processing...'}
            </CardTitle>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-medium text-sky-400 hover:text-sky-300"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View original
            </a>
          </div>
          <div className="flex items-center gap-2 self-end">
            <Badge variant={badgeVariantMap[item.status]}>{item.status}</Badge>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Delete content"
              onClick={() => onDelete(item.id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {item.summary ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-200">Summary</p>
            <p className="text-sm leading-relaxed text-slate-300">
              {item.summary}
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-400">
            Summary will appear once processing completes.
          </p>
        )}

        {item.keyPoints && item.keyPoints.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-200">Key points</p>
            <ul className="space-y-1 text-sm text-slate-300">
              {item.keyPoints.map((point, index) => (
                <li key={`${item.id}-point-${index}`} className="flex gap-2">
                  <span className="mt-[6px] h-1.5 w-1.5 flex-none rounded-full bg-sky-500" />
                  <span className="leading-snug">{point}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-xs text-slate-500">
          Saved {new Date(item.createdAt).toLocaleString()}
        </p>
      </CardContent>
    </Card>
  )
}
