"use client"

import { useEffect, useMemo, useState } from 'react'

import { toast } from 'sonner'

import { Button } from '@/components/ui/button'

const HANDLE_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])?$/

type SettingsState = {
  digestTime: string
  timezone: string
  maxItemsPerDigest: number
  emailEnabled: boolean
}

type SettingsFormProps = {
  forwardingDomain: string
}

const FALLBACK_SETTINGS: SettingsState = {
  digestTime: '18:00',
  timezone: 'UTC',
  maxItemsPerDigest: 10,
  emailEnabled: true
}

const TIMEZONE_OPTIONS = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Asia/Kolkata',
  'Asia/Tokyo',
  'Australia/Sydney'
]

function clampMaxItems(value: number) {
  return Math.min(Math.max(Math.round(value), 5), 20)
}

export function SettingsForm({ forwardingDomain }: SettingsFormProps) {
  const detectedTimezone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    []
  )
  const [settings, setSettings] = useState<SettingsState>({
    ...FALLBACK_SETTINGS,
    timezone: detectedTimezone || FALLBACK_SETTINGS.timezone
  })
  const [timezoneOptions, setTimezoneOptions] = useState<string[]>(() => {
    if (TIMEZONE_OPTIONS.includes(detectedTimezone)) {
      return TIMEZONE_OPTIONS
    }
    return [detectedTimezone, ...TIMEZONE_OPTIONS.filter((tz) => tz !== detectedTimezone)]
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [userIdentifier, setUserIdentifier] = useState('')
  const [forwardingHandleValue, setForwardingHandleValue] = useState('')
  const [currentHandle, setCurrentHandle] = useState<string | null>(null)
  const [isHandleSaving, setIsHandleSaving] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function fetchSettings() {
      try {
        const response = await fetch('/api/settings', {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store'
        })

        if (!response.ok) {
          throw new Error('Failed to load settings.')
        }

        const data = await response.json()

        if (!isMounted) {
          return
        }

        const sanitized: SettingsState = {
          digestTime:
            typeof data.digestTime === 'string' && data.digestTime.trim().length === 5
              ? data.digestTime
              : FALLBACK_SETTINGS.digestTime,
          timezone:
            typeof data.timezone === 'string' && data.timezone.trim().length > 0
              ? data.timezone
              : detectedTimezone || FALLBACK_SETTINGS.timezone,
          maxItemsPerDigest:
            typeof data.maxItemsPerDigest === 'number'
              ? clampMaxItems(data.maxItemsPerDigest)
              : FALLBACK_SETTINGS.maxItemsPerDigest,
          emailEnabled:
            typeof data.emailEnabled === 'boolean'
              ? data.emailEnabled
              : FALLBACK_SETTINGS.emailEnabled
        }

        setSettings(sanitized)
        setUserIdentifier(typeof data.userId === 'string' ? data.userId : '')

        const providedHandle =
          typeof data.forwardingHandle === 'string' && data.forwardingHandle.length > 0
            ? data.forwardingHandle
            : ''
        setForwardingHandleValue(providedHandle)
        setCurrentHandle(providedHandle || null)

        setTimezoneOptions((prev) =>
          prev.includes(sanitized.timezone)
            ? prev
            : [sanitized.timezone, ...prev.filter((tz) => tz !== sanitized.timezone)]
        )
      } catch (error) {
        console.error(error)
        toast.error('Unable to load your settings. Showing defaults.')
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchSettings()

    return () => {
      isMounted = false
    }
  }, [detectedTimezone])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSaving(true)

    try {
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          digestTime: settings.digestTime,
          timezone: settings.timezone,
          maxItemsPerDigest: clampMaxItems(settings.maxItemsPerDigest),
          emailEnabled: settings.emailEnabled
        })
      })

      if (!response.ok) {
        throw new Error('Failed to save settings')
      }

      toast.success('Settings saved successfully')
    } catch (error) {
      console.error(error)
      toast.error('Saving settings failed. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggle = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSettings((prev) => ({
      ...prev,
      emailEnabled: event.target.checked
    }))
  }

  const handleRangeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(event.target.value)
    setSettings((prev) => ({
      ...prev,
      maxItemsPerDigest: clampMaxItems(value)
    }))
  }

  const handleHandleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')
    setForwardingHandleValue(sanitized)
  }

  const previewHandle = useMemo(() => {
    if (forwardingHandleValue) {
      return forwardingHandleValue
    }
    if (currentHandle) {
      return currentHandle
    }
    return userIdentifier || 'your-handle'
  }, [forwardingHandleValue, currentHandle, userIdentifier])

  const forwardingPreviewEmail = `${previewHandle}@${forwardingDomain}`
  const canSaveHandle =
    forwardingHandleValue.length >= 3 &&
    forwardingHandleValue !== (currentHandle ?? '')

  const handleForwardingSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!HANDLE_PATTERN.test(forwardingHandleValue)) {
      toast.error(
        'Handle must be 3–32 characters, lowercase letters, numbers, or hyphens.'
      )
      return
    }

    setIsHandleSaving(true)
    try {
      const response = await fetch('/api/settings/forwarding-handle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ forwardingHandle: forwardingHandleValue })
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          typeof data?.error === 'string' ? data.error : 'Unable to update handle.'
        )
      }

      const updatedHandle =
        typeof data.forwardingHandle === 'string' ? data.forwardingHandle : forwardingHandleValue
      setCurrentHandle(updatedHandle)
      setForwardingHandleValue(updatedHandle)
      toast.success('Forwarding handle updated.')
    } catch (error) {
      console.error(error)
      toast.error(error instanceof Error ? error.message : 'Failed to update handle.')
    } finally {
      setIsHandleSaving(false)
    }
  }

  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-2xl border border-slate-800/60 bg-slate-900/50 p-6 shadow-lg shadow-slate-950/30 backdrop-blur">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">
            Forwarding handle
          </p>
          <p className="text-sm text-slate-300">
            Claim a memorable inbox name to use instead of the auto-generated ID.
          </p>
        </div>
        <form
          onSubmit={handleForwardingSubmit}
          className="flex flex-col gap-4 md:flex-row md:items-center"
        >
          <div className="flex-1 space-y-2">
            <label className="text-sm font-medium text-slate-200" htmlFor="forwardingHandle">
              Custom handle
            </label>
            <input
              id="forwardingHandle"
              type="text"
              inputMode="text"
              pattern="[a-z0-9-]*"
              placeholder="e.g. barath"
              value={forwardingHandleValue}
              onChange={handleHandleInputChange}
              disabled={isLoading || isHandleSaving}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/40 disabled:cursor-not-allowed"
            />
            <p className="text-xs text-slate-500">
              Lowercase letters, numbers, or hyphens. Min 3 characters.
            </p>
          </div>
          <Button
            type="submit"
            disabled={isLoading || isHandleSaving || !canSaveHandle}
            className="w-full md:w-auto md:ml-4"
          >
            {isHandleSaving ? 'Saving...' : currentHandle ? 'Update handle' : 'Save handle'}
          </Button>
        </form>
        <p className="text-xs text-slate-400">
          Preview:{' '}
          <code className="rounded border border-slate-800 bg-slate-950/60 px-2 py-1 text-slate-100">
            {forwardingPreviewEmail}
          </code>
        </p>
      </section>

      <form
        onSubmit={handleSubmit}
        className="space-y-8 rounded-2xl border border-slate-800/60 bg-slate-900/50 p-8 shadow-xl shadow-slate-950/40 backdrop-blur"
      >
        <fieldset className="grid gap-6 md:grid-cols-2" disabled={isLoading || isSaving}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-200" htmlFor="digestTime">
              Digest delivery time
            </label>
            <p className="text-xs text-slate-400">
              Choose the local time we should prepare and send your digest.
            </p>
            <input
              id="digestTime"
              type="time"
              required
              value={settings.digestTime}
              onChange={(event) =>
                setSettings((prev) => ({
                  ...prev,
                  digestTime: event.target.value
                }))
              }
              className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/40"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-200" htmlFor="timezone">
              Timezone
            </label>
            <p className="text-xs text-slate-400">
              We&apos;ll match your scheduling to this timezone.
            </p>
            <select
              id="timezone"
              className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/40"
              value={settings.timezone}
              onChange={(event) =>
                setSettings((prev) => ({
                  ...prev,
                  timezone: event.target.value
                }))
              }
            >
              {timezoneOptions.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
          </div>
        </fieldset>

        <fieldset className="space-y-6" disabled={isLoading || isSaving}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-200" htmlFor="maxItems">
              Items per digest
            </label>
            <p className="text-xs text-slate-400">
              Pick how much content we should summarize in each send.
            </p>
            <div className="flex items-center gap-4">
              <input
                id="maxItems"
                type="range"
                min={5}
                max={20}
                value={settings.maxItemsPerDigest}
                onChange={handleRangeChange}
                className="flex-1"
              />
              <span className="w-12 text-right text-sm font-semibold text-slate-100">
                {settings.maxItemsPerDigest}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-800/60 bg-slate-950/40 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-200">Email delivery</p>
              <p className="text-xs text-slate-400">
                Toggle to pause or resume daily digest emails.
              </p>
            </div>
            <label className="relative inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={settings.emailEnabled}
                onChange={handleToggle}
              />
              <div className="peer h-6 w-11 rounded-full border border-slate-700 bg-slate-800 transition peer-checked:border-sky-500 peer-checked:bg-sky-500/70">
                <div className="h-5 w-5 translate-x-[2px] rounded-full bg-white transition peer-checked:translate-x-[22px]" />
              </div>
            </label>
          </div>
        </fieldset>

        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save settings'}
        </Button>
      </form>
    </div>
  )
}
