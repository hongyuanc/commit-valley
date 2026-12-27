import { CheckIcon } from '@primer/octicons-react'
import { examples, type Example } from '../data/examples'
import { Modal } from './Modal'
import { Mini } from './icons'

export function Examples({
  current,
  pick,
  close,
}: {
  current: Example | null
  pick: (id: Example) => void
  close: () => void
}) {
  return (
    <Modal title="Example worlds" close={close}>
      <p>Explore five fictional years of activity. Each one works offline.</p>
      <div className="examples">
        {examples.map((e) => (
          <button key={e.id} aria-pressed={current === e.id} onClick={() => pick(e.id)}>
            <Mini kind={e.icon} size={43} />
            <span>
              <strong>{e.name}</strong>
              <small>{e.description}</small>
            </span>
            {current === e.id && <CheckIcon size={22} />}
          </button>
        ))}
      </div>
    </Modal>
  )
}
