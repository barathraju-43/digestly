import { randomBytes } from 'crypto'

const DEFAULT_FORWARDING_DOMAIN = 'digest.yourdomain.com'

const forwardingDomain =
  process.env.FORWARDING_DOMAIN?.trim() || DEFAULT_FORWARDING_DOMAIN

const HANDLE_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])?$/

const RESERVED_HANDLES = new Set(['admin', 'support', 'digest', 'mail', 'postmaster'])

const ADJECTIVES = [
  'brisk',
  'bold',
  'calm',
  'crisp',
  'daring',
  'eager',
  'electric',
  'fearless',
  'gentle',
  'glowing',
  'hazy',
  'heroic',
  'icy',
  'jaunty',
  'keen',
  'lively',
  'lunar',
  'mellow',
  'nimble',
  'novel',
  'opal',
  'prime',
  'quirky',
  'radiant',
  'rapid',
  'ready',
  'shiny',
  'silent',
  'solar',
  'spark',
  'steady',
  'stellar',
  'sunny',
  'swift',
  'tidy',
  'true',
  'urban',
  'vivid',
  'wild',
  'witty',
  'zen',
  'amber',
  'breezy',
  'clever',
  'dusky',
  'ember',
  'fresh',
  'grand',
  'honey',
  'ivory',
  'jolly',
  'kind',
  'lucky',
  'mint',
  'neon',
  'open',
  'polar',
  'quick',
  'royal',
  'spring',
  'tidal',
  'ultra',
  'vintage',
  'whimsical',
  'young',
  'zesty'
]

const NOUNS = [
  'acorn',
  'avocado',
  'bison',
  'blossom',
  'canyon',
  'cascade',
  'cedar',
  'comet',
  'cricket',
  'drift',
  'ember',
  'falcon',
  'fjord',
  'galaxy',
  'harbor',
  'horizon',
  'isle',
  'jungle',
  'lantern',
  'maple',
  'meadow',
  'meteor',
  'nebula',
  'oasis',
  'orchid',
  'otter',
  'pebble',
  'penguin',
  'pioneer',
  'prairie',
  'quartz',
  'rainbow',
  'reef',
  'river',
  'savanna',
  'silk',
  'sprout',
  'summit',
  'sunrise',
  'thunder',
  'tundra',
  'valley',
  'violet',
  'willow',
  'zephyr',
  'aurora',
  'bamboo',
  'cider',
  'constellation',
  'dolphin',
  'ember',
  'feather',
  'glacier',
  'harvest',
  'ink',
  'jade',
  'kelp',
  'lotus',
  'mirage',
  'nectar',
  'obsidian',
  'plume',
  'quill',
  'raven',
  'saffron',
  'terrace',
  'vista'
]

export function getForwardingDomain() {
  return forwardingDomain
}

export function buildForwardingAddress(localPart: string) {
  return `${localPart}@${forwardingDomain}`
}

export function normalizeForwardingHandle(value: string) {
  return value.trim().toLowerCase()
}

export function isForwardingHandleReserved(handle: string) {
  return RESERVED_HANDLES.has(handle)
}

export function isValidForwardingHandle(handle: string) {
  return HANDLE_REGEX.test(handle)
}

function randomSuffix(length: number) {
  return randomBytes(Math.ceil(length / 2))
    .toString('hex')
    .slice(0, length)
}

function pickRandom<T>(list: readonly T[]): T {
  const randomBuffer = randomBytes(2)
  const value = (randomBuffer[0] << 8) + randomBuffer[1]
  const index = value % list.length
  return list[index]
}

export function sanitizeUserIdForHandle(userId: string) {
  const normalized = normalizeForwardingHandle(userId.replace(/[^a-zA-Z0-9-]/g, ''))
  if (normalized.length >= 3) {
    return normalized.slice(0, 16)
  }
  const fallback = normalized || 'reader'
  return fallback.slice(0, 16)
}

export function generateDefaultForwardingHandle(userId: string) {
  const adjective = pickRandom(ADJECTIVES)
  const noun = pickRandom(NOUNS)
  const suffix = randomSuffix(3)

  const candidate = `${adjective}-${noun}-${suffix}`
  if (candidate.length <= 32) {
    return candidate
  }

  return candidate.slice(0, 32)
}
