import { useTheme } from './Theme'
import { rewardName } from './naming'
import { Modal } from './Modal'
import { Mini } from './icons'

export function Guide({ close }: { close: () => void }) {
  const theme = useTheme()
  return (
    <Modal title="How it works" close={close}>
      <p>
        Generate a valley with a GitHub username, or choose an offline example. Your first visit
        brings in the last 365 days. Switch between Meadow, Sakura and Neon to see the same valley
        with different buildings and trophies.
      </p>
      <div className="guide-row">
        <Mini kind="camp" />
        <div>
          <strong>Grow at your own pace</strong>
          <p>
            A day with any activity earns 5–10 growth points. Coming back in another week adds 10
            points. A new active month adds 20. Take time away whenever you need it.
          </p>
        </div>
      </div>
      <div className="guide-row">
        <Mini kind="treehouse" />
        <div>
          <strong>Find your landscape</strong>
          <p>
            When the first market opens, the timing of your contributions shapes the map. Weekends
            grow woodland, sprints with long breaks raise mountains and near-daily work builds a
            trading town. Open the Chronicle to see your pattern and earned titles.
          </p>
        </div>
      </div>
      <div className="guide-row">
        <Mini kind="keep" />
        <div>
          <strong>Open the Valley Chronicle</strong>
          <p>
            Five active days unlock the {rewardName('cottage', theme).toLowerCase()}. Three active
            weeks unlock the {rewardName('bridge', theme).toLowerCase()}. Earn the{' '}
            {rewardName('dragon', theme).toLowerCase()} with 40 active weeks in any 52. Check your
            goals or add earlier years in History.
          </p>
        </div>
      </div>
      <div className="guide-row">
        <Mini kind="lighthouse" />
        <div>
          <strong>Ride the cable cars</strong>
          <p>
            Beacon Isle opens at 1,000 contributions and 80 active days. The Skyport follows at
            3,000 contributions and 180 active days. Once you reach 5,000 contributions, your{' '}
            {rewardName('dragon', theme).toLowerCase()} grows into an elder dragon.
          </p>
        </div>
      </div>
      <div className="guide-row">
        <Mini kind="blossom" />
        <div>
          <strong>Come back in any season</strong>
          <p>
            Generate again to refresh the valley. This browser remembers each handle’s best daily
            counts. Under Export, personalize your crest, companion and skyline. Save a copy or
            forget a world in History.
          </p>
        </div>
      </div>
      <p>
        To keep your README up to date, generate a GitHub world and choose{' '}
        <strong>Export → Live README</strong>. Paste the Markdown once. The image follows your last
        365 days of public activity.
      </p>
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
