import { Modal } from './Modal'
import { Mini } from './icons'

export function Guide({ close }: { close: () => void }) {
  return (
    <Modal title="How it works" close={close}>
      <p>
        Enter a public GitHub username to grow a valley from the last 365 days of contributions. You
        can also explore six offline examples.
      </p>
      <div className="guide-row">
        <Mini kind="blossom" />
        <div>
          <strong>Every day leaves a mark</strong>
          <p>
            Quiet days grow grass. Active days add flowers. Longer breaks make room for woodland and
            more water along the shore.
          </p>
        </div>
      </div>
      <div className="guide-row">
        <Mini kind="mill" />
        <div>
          <strong>Four weeks at a time</strong>
          <p>
            Select a landmark and slide across its green strip to inspect each day. Busy stretches
            bring workshops and longer streaks widen the roads.
          </p>
        </div>
      </div>
      <div className="guide-row">
        <Mini kind="keep" />
        <div>
          <strong>Your hilltop tells the story</strong>
          <p>
            A new valley starts with a treehouse. Big bursts can reveal an observatory. Reach 1,000
            contributions over at least 110 active days to unlock your region’s grand landmark.
          </p>
        </div>
      </div>
      <p className="soft">
        Drag to pan, scroll or pinch to zoom. With the map focused, use the arrow keys, +, − and 0
        to reset.
      </p>
      <button className="action green" onClick={close}>
        Explore the valley
      </button>
    </Modal>
  )
}
