import { landscape, type Biome } from './biomes'
import { emblems, identity, type Identity } from './identity'
import type { World } from './model'
import type { Reward } from './progression'
import { regionFor } from './regions'
import { titles } from './titles'

export const companions = { cat: 'Tabby cat', fox: 'Red fox', rabbit: 'Snow rabbit' }
export const light = { morning: 'Morning', sunset: 'Sunset', night: 'Night' }
const badges: Record<Identity['emblem'], Reward> = {
  heart: 'camp',
  bloom: 'garden',
  sun: 'wheat',
  tower: 'tower',
  oak: 'orchard',
  diamond: 'market',
  moon: 'observatory',
  anchor: 'harbor',
  crown: 'castle',
  wings: 'dragon',
  star: 'airship',
  peaks: 'library',
}
const landmarks = {
  belfry: 'market',
  orrery: 'observatory',
  spires: 'castle',
  canopy: 'ancient',
} as const
export const skylines = {
  belfry: 'Bell tower',
  orrery: 'Celestial dome',
  spires: 'Royal spires',
  canopy: 'Ancient canopy',
}
export interface Personal {
  biome?: Biome
  name?: string
  crest?: Identity['emblem']
  companion?: keyof typeof companions
  light?: keyof typeof light
  focal?: keyof typeof skylines
  motto?: string
  title?: string
}
export function options({ region, progress: { earned } }: World) {
  const original = identity(region, regionFor(region))
  const crests = (Object.keys(emblems) as Identity['emblem'][]).filter(
    (id) => id !== original.emblem && earned[badges[id]],
  )
  const focal = (Object.keys(landmarks) as (keyof typeof landmarks)[]).filter(
    (id) => earned[landmarks[id]],
  )
  return { original, crests, focal }
}

// Shared by the editor and portable files. Keep names safe in both HTML
// attributes and Markdown labels. Never carry arbitrary keys into a save.
export function inscription(value: unknown, limit: number) {
  return typeof value === 'string'
    ? value
        .normalize('NFC')
        .replace(/[^\p{L}\p{M}\p{N} '’.,!+?-]/gu, '')
        .slice(0, limit)
    : ''
}
function choice<T extends object>(value: unknown, list: T) {
  return typeof value === 'string' && Object.hasOwn(list, value) ? (value as keyof T) : undefined
}
export function readPersonal(value: unknown): Personal | undefined {
  if (!value || typeof value !== 'object') return
  const v = value as Record<string, unknown>
  const result: Personal = {
    biome: choice(v.biome, landscape),
    name: inscription(v.name, 18).trim() || undefined,
    motto: inscription(v.motto, 26).trim() || undefined,
    title: inscription(v.title, 32).trim() || undefined,
    light: choice(v.light, light),
    companion: choice(v.companion, companions),
    focal: choice(v.focal, skylines),
    crest: choice(v.crest, emblems),
  }
  if (Object.values(result).some(Boolean)) return result
}

export function personalize(world: World, input?: Personal): World {
  const personal = readPersonal(input)
  if (!personal) return world
  const { crests, focal } = options(world)
  if (personal.crest && !crests.includes(personal.crest)) delete personal.crest
  if (personal.focal && !focal.includes(personal.focal)) delete personal.focal
  if (personal.title && (personal.motto || !titles(world).some((t) => t.name === personal.title)))
    delete personal.title
  return {
    ...world,
    biome: personal.biome ?? world.biome,
    personal,
    identity: {
      ...world.identity,
      name: personal.name ?? world.identity.name,
      emblem: personal.crest ?? world.identity.emblem,
    },
  }
}
