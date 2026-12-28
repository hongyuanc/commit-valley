import { options, inscription, light, companions, skylines, type Personal } from '../world/personal'
import type { World } from '../world/model'
import { titles } from '../world/titles'
import { fullDate } from './landmarks'
import { titleReason } from './settlement'

interface Props {
  world: World
  value: Personal
  change: (value: Personal) => void
  working: boolean
  framed: boolean
  onOpen: (open: boolean) => void
}
export function Personalize({ world, value, change, working, framed, onOpen }: Props) {
  const { original, crests, focal } = options(world)
  const honors = titles(world)
  const chosen = honors.find((h) => h.name === world.personal?.title)
  function select(key: keyof Personal, label: string, items: Record<string, string>) {
    return (
      <label className={key}>
        {label}
        <select
          value={world.personal?.[key] ?? ''}
          onChange={(e) =>
            change({
              ...value,
              [key]: e.target.value || undefined,
              ...(key === 'title' ? { motto: undefined } : {}),
            })
          }
        >
          {Object.entries(items).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <details className="personalize" onToggle={(e) => onOpen(e.currentTarget.open)}>
      <summary>Personalize your valley</summary>
      <fieldset disabled={working}>
        <label>
          Valley name
          <input
            placeholder={original.name}
            value={value.name ?? ''}
            maxLength={18}
            onChange={(e) => change({ ...value, name: inscription(e.target.value, 18) })}
          />
        </label>
        {select('crest', 'Crest', {
          '': original.emblem + ' · default',
          ...Object.fromEntries(crests.map((c) => [c, c])),
        })}
        {select('light', 'Time of day', {
          '': world.theme === 'neon' ? 'Twilight' : light.morning,
          sunset: light.sunset,
          night: light.night,
        })}
        {select('companion', 'Companion', {
          '': companions.cat,
          fox: companions.fox,
          rabbit: companions.rabbit,
        })}
        {focal.length > 0 &&
          select('focal', 'Hilltop landmark', {
            '': 'Automatic',
            ...Object.fromEntries(focal.map((key) => [key, skylines[key]])),
          })}
        {framed &&
          honors.length > 0 &&
          select('title', 'Earned title', {
            '': 'No title',
            ...Object.fromEntries(honors.map((h) => [h.name, h.name])),
          })}
        {framed && (
          <label className="motto">
            Motto
            <input
              placeholder="Optional · replaces title"
              value={value.motto ?? ''}
              maxLength={26}
              onChange={(e) =>
                change({ ...value, motto: inscription(e.target.value, 26), title: undefined })
              }
            />
          </label>
        )}
        {framed && chosen && (
          <small aria-live="polite">
            {titleReason(chosen)} · {fullDate(chosen.date)}
          </small>
        )}
        <div>
          <span>Activity unlocks crests and landmarks.</span>
          <button type="button" className="bare" onClick={() => change({})}>
            Reset style
          </button>
        </div>
      </fieldset>
    </details>
  )
}
