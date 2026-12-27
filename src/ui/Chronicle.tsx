import { useState } from 'react'
import { CheckIcon, ChevronRightIcon, LockIcon, PlayIcon } from '@primer/octicons-react'
import { provenance, type WorldSelection } from '../data/books'
import type { World } from '../world/model'
import {
  catalog,
  nextStage,
  units,
  upcoming,
  type Progress,
  type Unlock,
} from '../world/progression'
import { regionName } from '../world/regions'
import { Crest } from './Crest'
import { RewardIcon } from './RewardIcon'
import { Modal } from './Modal'
import { RecordHistory } from './RecordHistory'
import { countLabel, fullDate } from './landmarks'

const fmt = (n: number) => n.toLocaleString('en-US')
const sections = ['Overview', 'Collection', 'History'] as const

function Entry({ goal, progress }: { goal: Unlock; progress: Progress }) {
  const date = progress.earned[goal.id]
  return (
    <li className={'entry ' + (date ? 'earned' : 'locked')}>
      <div className="reward">
        <RewardIcon id={goal.id} />
      </div>
      <div>
        <strong>{goal.name}</strong>
        {goal.needs.map(([key, n]) => {
          const met = progress.scores[key] >= n
          return (
            <span key={key}>
              {!date && (met ? <CheckIcon size={14} /> : fmt(progress.scores[key]) + ' / ')}
              {fmt(n)}
              {key === 'best' ? '-' : ' '}
              {key === 'total' && n === 1 ? 'contribution' : units[key]}
            </span>
          )
        })}
      </div>
      {date ? (
        <time dateTime={date}>
          <CheckIcon size={15} />
          <span className="sr-only">Earned </span>
          {fullDate(date)}
        </time>
      ) : (
        <span className="lock">
          <LockIcon size={15} />
          <span className="sr-only">Locked</span>
        </span>
      )}
    </li>
  )
}

function Territory({ world, source, name }: { world: World; source: string; name: string }) {
  const { identity, land, progress } = world
  const {
    stage,
    scores: { total },
  } = progress
  const next = nextStage(progress)
  return (
    <div className="ribbon">
      <div className="heraldry">
        <Crest value={identity} scale={3} />
        <div>
          <small>
            {source} · {name}
          </small>
          <h3>{identity.name}</h3>
          <div>
            {stage.name} · {regionName[land.kind]}
          </div>
        </div>
      </div>
      <div className="expansion">
        <div>
          <strong>{countLabel(total)}</strong>
          <span>{next ? fmt(next.at) + ' for ' + next.name : 'All six stages'}</span>
        </div>
        <div className="meter">
          <i style={{ width: (next ? (100 * total) / next.at : 100) + '%' }} />
        </div>
        {next ? (
          <div>
            {next.reward} in {countLabel(next.at - total)}.
          </div>
        ) : (
          <div>Your empire has reached its full extent.</div>
        )}
      </div>
    </div>
  )
}

type Section = (typeof sections)[number]
interface Props {
  world: World
  selection: WorldSelection
  discoveries: Unlock[]
  name: string
  close: () => void
  update: (value: WorldSelection) => void
  onForget: () => void
  watch: () => void
}

export function Chronicle({
  world,
  selection,
  discoveries,
  name,
  close,
  update,
  onForget,
  watch,
}: Props) {
  const [section, setSection] = useState<Section>('Overview')
  const p = world.progress
  const next = upcoming(p)
  const earned = catalog
    .filter((g) => p.earned[g.id])
    .sort((a, b) => p.earned[b.id]!.localeCompare(p.earned[a.id]!))
  const list = (entries: readonly Unlock[]) => (
    <ul className="entries">
      {entries.map((g) => (
        <Entry key={g.id} goal={g} progress={p} />
      ))}
    </ul>
  )
  function show(s: Section) {
    setSection(s)
    document.querySelector('.chronicle')?.scrollTo(0, 0)
  }
  return (
    <Modal
      title="Valley Chronicle"
      variant="chronicle"
      close={close}
      tabs={
        <div className="sections" role="group" aria-label="Chronicle pages">
          {sections.map((s) => (
            <button className="bare" key={s} aria-pressed={s === section} onClick={() => show(s)}>
              {s}
              {s === 'Collection' && (
                <span>
                  {earned.length}/{catalog.length}
                </span>
              )}
            </button>
          ))}
        </div>
      }
    >
      {section === 'Overview' ? (
        <>
          <Territory world={world} source={provenance[selection.source]} name={name} />
          {discoveries.length > 0 && (
            <section className="welcome-back">
              <h3>New since your last visit</h3>
              {list(discoveries)}
            </section>
          )}
          {next.length > 0 && (
            <section>
              <h3>Within reach</h3>
              {list(next.slice(0, 2))}
            </section>
          )}
          {discoveries.length === 0 && earned.length > 0 && (
            <section>
              <h3>Recently earned</h3>
              {list(earned.slice(0, 2))}
            </section>
          )}
          <div className="chronicle-actions">
            <button className="action green" onClick={watch}>
              <PlayIcon size={17} />
              Watch it grow
            </button>{' '}
            <button className="bare view-all" onClick={() => show('Collection')}>
              View all achievements <ChevronRightIcon size={16} />
            </button>
          </div>
        </>
      ) : section === 'Collection' ? (
        <>
          <p className="journal-caption">
            Each entry shows the first recorded day you met its requirements. Upgrades keep earlier
            discoveries in your book.
          </p>
          {next.length > 0 && (
            <section>
              <h3>Still to discover · {next.length}</h3>
              {list(next)}
            </section>
          )}
          {earned.length > 0 && (
            <section>
              <h3>Earned · {earned.length}</h3>
              {list(earned)}
            </section>
          )}
        </>
      ) : (
        <RecordHistory
          world={world}
          selection={selection}
          update={update}
          onForget={onForget}
          name={name}
        />
      )}
    </Modal>
  )
}
