import { useTheme } from './Theme'
import { rewardName } from './naming'
import { Modal } from './Modal'
import { Mini } from './icons'

export function Guide({ close }: { close: () => void }) {
  const theme = useTheme()
  return (
    <Modal title="How it works" close={close}>
      <p>
        Enter your GitHub username and choose Generate. Open <strong>Export</strong> and choose{' '}
        <strong>Copy live Markdown</strong>. Paste it into your README once. Your valley updates
        with the last 365 days of public GitHub activity by default. Choose a year in Live README to
        keep one island on your profile.
      </p>
      <p>
        Open the world menu at the bottom left to try four landscapes on your calendar or explore an
        offline example. Each landscape works with Meadow, Sakura and Neon.
      </p>
      <div className="guide-row">
        <Mini kind="lighthouse" />
        <div>
          <strong>Sail between years</strong>
          <p>
            Generate opens this year’s island. Select Archipelago to add an earlier year from GitHub
            or revisit a saved island. Each January starts a new one. Choose All years to see your
            combined village and long-term rewards.
          </p>
        </div>
      </div>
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
            goals in Collection.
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
            counts. Choose Download files in Export to personalize your crest, companion and
            skyline. Save a copy or forget a world in History.
          </p>
        </div>
      </div>
      <p className="soft">
        Pick a landmark to explore its dates. Drag to pan, scroll or pinch to zoom. With the map
        focused, use the arrow keys to pan, + and − to zoom, 1 for native pixels and 0 to reset.
      </p>
      <button className="action green" onClick={close}>
        Explore the valley
      </button>
    </Modal>
  )
}
