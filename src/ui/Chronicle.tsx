import { landscape, localTrades } from '../world/biomes'
import { useState } from 'react'
import {
  CheckIcon,
  ChevronRightIcon,
  LockIcon,
  PlayIcon,
  LocationIcon,
} from '@primer/octicons-react'
import { viewName } from '../data/islands'
import { provenance, type WorldSelection } from '../data/books'
import type { World } from '../world/model'
import {
  catalog,
  dailyBands,
  weekBonus,
  monthBonus,
  nextStage,
  upcoming,
  upgrades,
  type Progress,
  type Unlock,
} from '../world/progression'
import { district, expansion, rewardName } from './naming'
import { useTheme } from './Theme'
import { themeName } from '../world/themes'
import { homeStory, titleReason } from './settlement'
import { titles } from '../world/titles'
import { Crest } from './Crest'
import { RewardIcon } from './RewardIcon'
import { Modal } from './Modal'
import { locate, type Visit } from './visits'
import { RecordHistory } from './RecordHistory'
import { countLabel, fullDate, requirement } from './landmarks'

const fmt = (n: number) => n.toLocaleString('en-US')
const sections = ['Overview', 'Collection', 'History'] as const

function Entry({
  goal,
  progress,
  visit,
}: {
  goal: Unlock
  progress: Progress
  visit?: () => void
}) {
  const theme = useTheme()
  const label = rewardName(goal.id, theme)
  const date = progress.earned[goal.id]
  const successor = upgrades[goal.id]
  return (
    <li className={'entry ' + (date ? 'earned' : 'locked')}>
      <div className="reward">
        <RewardIcon id={goal.id} />
      </div>
      <div>
        {visit ? (
          <button
            type="button"
            className="bare locate"
            onClick={visit}
            aria-label={'Find ' + label + ' on the map'}
          >
            <strong>{label}</strong>
            <LocationIcon size={14} />
          </button>
        ) : (
          <strong>{label}</strong>
        )}
        {date && successor && progress.earned[successor] && (
          <span>On map · {rewardName(successor, theme)}</span>
        )}
        {goal.needs.map(([key, n]) => {
          const met = progress.scores[key] >= n
          return (
            <span key={key}>
              {!date && (met ? <CheckIcon size={14} /> : fmt(progress.scores[key]) + ' / ')}
              {requirement([key, n])}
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
  const honors = titles(world)
  const {
    stage,
    scores: { growth, daily, active, weeks, months },
  } = progress
  const next = nextStage(progress)
  const trades = localTrades(world.biome)
  const pending = trades.find((t) => growth < t.at)
  return (
    <>
      <div className="ribbon">
        <div className="heraldry">
          <Crest value={identity} scale={3} />
          <div>
            <small>
              {source} · {name} · {themeName[world.theme]}
            </small>
            <h3>{identity.name}</h3>
            <div>
              {stage.name} · {district(land.kind, world.theme)}
            </div>
          </div>
        </div>
        <div className="expansion">
          <div>
            <strong>{countLabel(growth, 'growth point')}</strong>
            <span>{next ? fmt(next.at) + ' for ' + next.name : 'All six stages'}</span>
          </div>
          <div className="meter">
            <i style={{ width: (next ? (100 * growth) / next.at : 100) + '%' }} />
          </div>
          {next ? (
            <div>
              {expansion(next, world.theme)} in {countLabel(next.at - growth, 'point')}.
            </div>
          ) : (
            <div>Your valley is connected. Keep exploring its discoveries.</div>
          )}
        </div>
      </div>
      <p className="home-story">
        <strong>{landscape[world.biome]}.</strong> {homeStory(world)}
      </p>
      {trades.length > 0 && (
        <details className="growth-guide">
          <summary>
            Local trades ·{' '}
            {pending
              ? pending.name + ' in ' + countLabel(pending.at - growth, 'point')
              : 'All trades open'}
          </summary>
          <dl>
            {trades.map(({ at, name }) => (
              <div key={at}>
                <dt>{name}</dt>
                <dd>
                  {growth >= at ? 'Open · ' : ''}
                  {fmt(at)} pts
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      {world.wonders.length > 0 && (
        <details className="growth-guide honors">
          <summary>Rare discoveries · {world.wonders.length}</summary>
          <ul>
            {world.wonders.map(({ id, name, date, reason }) => (
              <li key={id}>
                <strong>{name}</strong>
                <time dateTime={date}>{fullDate(date)}</time>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {honors.length > 0 && (
        <details className="growth-guide honors">
          <summary>Earned titles · {honors.length}</summary>
          <p>Choose one for your card or replay in Export.</p>
          <ul>
            {honors.map((honor) => (
              <li key={honor.name}>
                <strong>{honor.name}</strong>
                <time dateTime={honor.date}>{fullDate(honor.date)}</time>
                <span>{titleReason(honor)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <details className="growth-guide">
        <summary>How your valley grew</summary>
        <dl>
          <div>
            <dt>{countLabel(active, 'active day')}</dt>
            <dd>{fmt(daily)} pts</dd>
          </div>
          <div>
            <dt>{countLabel(weeks, 'active week')}</dt>
            <dd>+{fmt(Math.max(0, weeks - 1) * weekBonus)} pts</dd>
          </div>
          <div>
            <dt>{countLabel(months, 'active month')}</dt>
            <dd>+{fmt(Math.max(0, months - 1) * monthBonus)} pts</dd>
          </div>
        </dl>
        <p>
          Each active day earns up to ten points. After your first week and month, earn {weekBonus}{' '}
          more per active week and {monthBonus} per active month. Weeks start on Monday.
        </p>
        <table aria-label="Daily growth points">
          <tbody>
            <tr>
              <th scope="row">Daily count</th>
              {dailyBands.map(({ min }, i) => {
                const max = (dailyBands[i + 1]?.min ?? Infinity) - 1
                return (
                  <th scope="col" key={min}>
                    {min}
                    {max === Infinity ? '+' : max === min ? '' : '–' + max}
                  </th>
                )
              })}
            </tr>
            <tr>
              <th scope="row">Points</th>
              {dailyBands.map(({ min, points }) => (
                <td key={min}>{points}</td>
              ))}
            </tr>
          </tbody>
        </table>
        <p>
          Breaks cost nothing. Your valley reflects when you contributed and what you’ve already
          earned.
        </p>
      </details>
    </>
  )
}

type Section = (typeof sections)[number]
interface Props {
  world: World
  selection: WorldSelection
  discoveries: Unlock[]
  name: string
  close: () => void
  explore: () => void
  onForget: () => void
  watch: () => void
  visit: (site: Visit) => void
}

export function Chronicle({
  world,
  selection,
  discoveries,
  name,
  close,
  explore,
  onForget,
  watch,
  visit,
}: Props) {
  const [section, setSection] = useState<Section>('Overview')
  const p = world.progress
  const view = selection.data.view ?? 'all'
  const available = (goal: Unlock) =>
    view === 'all' || (goal.id !== 'library' && goal.id !== 'ancient')
  const next = upcoming(p).filter(available)
  const earned = catalog
    .filter((g) => p.earned[g.id])
    .sort((a, b) => p.earned[b.id]!.localeCompare(p.earned[a.id]!))
  const list = (entries: readonly Unlock[]) => (
    <ul className="entries">
      {entries.map((g) => {
        const site = locate(world, g.id)
        return (
          <Entry key={g.id} goal={g} progress={p} visit={site ? () => visit(site) : undefined} />
        )
      })}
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
                  {earned.length}/{catalog.filter(available).length}
                </span>
              )}
            </button>
          ))}
        </div>
      }
    >
      {section === 'Overview' ? (
        <>
          <Territory
            world={world}
            source={provenance[selection.source] + ' · ' + viewName(view)}
            name={name}
          />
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
            {viewName(view)} · Your {themeName[world.theme]} collection shares its dates with every
            theme. Choose a pin to find the reward in your valley.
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
          explore={explore}
          onForget={onForget}
          name={name}
        />
      )}
    </Modal>
  )
}
