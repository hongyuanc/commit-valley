import { Modal } from './Modal'
import { Mini } from './icons'

export function Guide({ close }: { close: () => void }) {
  return (
    <Modal title="How it works" close={close}>
      <p>
        Generate a valley with a GitHub username, or choose an offline example. Your first visit
        brings in the last 365 days.
      </p>
      <div className="guide-row">
        <Mini kind="camp" />
        <div>
          <strong>From campsite to empire</strong>
          <p>
            Contributions expand your land. Seven active days plant wheat, a seven-day streak builds
            a bridge, and a single day with 50 contributions reveals an observatory.
          </p>
        </div>
      </div>
      <div className="guide-row">
        <Mini kind="keep" />
        <div>
          <strong>Open the Valley Chronicle</strong>
          <p>
            Check your next milestone or add earlier years in History. At 1,000 contributions and
            100 active days you’ll earn a castle.
          </p>
        </div>
      </div>
      <div className="guide-row">
        <Mini kind="blossom" />
        <div>
          <strong>Come back in any season</strong>
          <p>
            Generate again to refresh the valley. This browser remembers each handle’s best daily
            counts. Save a copy or forget a world in History.
          </p>
        </div>
      </div>
      <p className="soft">
        Pick a landmark to explore the latest 365 days. Drag to pan, scroll or pinch to zoom. With
        the map focused, use the arrow keys to pan, + and − to zoom, 1 for native pixels and 0 to
        reset.
      </p>
      <button className="action green" onClick={close}>
        Explore the valley
      </button>
    </Modal>
  )
}
