# Commit Valley

**Grow a little world, one commit at a time.**

Seven days in a row build a bridge. Fifty active days set a windmill turning. Come back after a quiet month and your little hilltop castle will still be there.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./docs/example/commit-valley-evolution-still.png">
  <img src="./docs/example/commit-valley-evolution.gif" alt="A campsite grows into a riverside kingdom with a red-roofed keep, a working mill and a waterfall">
</picture>

**Steady builder** · 1,386 contributions · 251 active days · 26-day streak · [See all six downloads](./docs/example/README.md)

Commit Valley turns GitHub contribution calendars into animated pixel-art villages. Run it locally, look up a username and take the village home to your README. There are no chores to do in the app. Your work on GitHub shapes the land.

[Desktop](./docs/images/viewer.png) · [Phone](./docs/images/mobile.png) · [Valley Chronicle](./docs/images/journal.png) · [Art notes](./docs/art.md)

## Grow your first valley

Use Node.js 22.13 or newer and npm. From the project root, run

```sh
npm ci
npm run dev
```

Open [Commit Valley on your computer](http://127.0.0.1:5173/) or the loopback address Vite prints. The first village and all ten fictional examples work without a token or a network connection once dependencies are installed.

1. **Explore** the first village. Pick a roof to see a chapter of the latest 365 days. Follow the earned date to the day that unlocked the building.
2. **Generate** your own world with a GitHub username. Open **Chronicle → History** to add earlier calendar years, one at a time.
3. **Watch it grow** in the Chronicle. Pause on a new island or scrub back to your first recorded workday.
4. **Export** a village, a framed card or a replay. The preview and download include the whole landscape at any camera position.

Drag or use the arrow keys to pan. Pinch, scroll or use `+` and `−` to zoom. With the map focused, `1` shows one device pixel per artwork pixel and `0` restores the overview. The viewer starts paused if you prefer reduced motion.

## A place that remembers

![Six villages from a seven-contribution campsite to a mountain empire](./docs/images/stages.png)

| Contributions | Territory  | Try a local example                                                                               |
| ------------: | ---------- | ------------------------------------------------------------------------------------------------- |
|             0 | Homestead  | [Newcomer](http://127.0.0.1:5173/?example=new) · a clearing and a campfire                        |
|            25 | Settlement | [Hobbyist](http://127.0.0.1:5173/?example=hobby) · a garden across the gap                        |
|           100 | Village    | [Casual coder](http://127.0.0.1:5173/?example=casual) · a market by the lake                      |
|           500 | Town       | [Weekend maker](http://127.0.0.1:5173/?example=market) · a square and a castle under construction |
|         1,000 | Kingdom    | [Steady builder](http://127.0.0.1:5173/?example=steady) · a harbor below the falls                |
|         2,500 | Empire     | [Power coder](http://127.0.0.1:5173/?example=busy) · an airship and a dragon above the peaks      |

Total recorded contributions expand the territory. **22 achievements** give it character. A 30-day streak turns the timber bridge to stone. A day with 50 contributions unlocks a telescope. The hilltop castle needs both 1,000 contributions and 100 active days. Open the Chronicle to find your next goal or locate what you earned on the map.

### Two ways to reach 1,500

![A forest with a stone bridge and a lakeside settlement with a timber crossing and observatory](./docs/images/pair.png)

[Garden keeper](http://127.0.0.1:5173/?example=grove) earned the castle and stone bridge. [Stargazer](http://127.0.0.1:5173/?example=stargazer) had bigger days and earned the observatory. Try [Sprint wizard](http://127.0.0.1:5173/?example=bursts) for five short bursts of work, or [Old timer](http://127.0.0.1:5173/?example=legacy) for a tree that takes ten active years to grow.

<details>
<summary>One calendar in six regions of Meadow</summary>

![The same 1,386 contributions on a river, in a trading town and forest, beside a lake, across islands and in the mountains](./docs/images/regions.png)

The username sets the region, orientation, crest, name and palette. This comparison uses six fictional handles with the same Steady builder calendar. For a fixed generator version, the same handle, record and recent calendar reproduce the same world.

</details>

### The record and the season

**The record** keeps the highest count seen for each date. Repeated lookups and overlapping years count a date once. Gaps break streaks. Territory and achievements stay with the record. Upgrades can replace earlier buildings on the map. The Chronicle keeps their dates.

**The season** is the latest 365-day calendar. It changes the flowers, harvest, visitors and lanterns. A slow year can make the village quieter while the castle stays put.

The browser saves a record for each GitHub handle on this device and origin. **History → Save a copy** downloads a JSON file with the handle, dates and counts. Choose **Open a saved file** in the world picker to revisit it offline. Imports stay separate from live records. Use **Forget saved history** to remove a local record. Back up anything you want to keep before clearing browser data.

## Put your valley in a README

Choose **Export**, download an image and use **Copy Markdown**. Put the image next to your `README.md`, paste the snippet and commit both files. For example, **Evolution** produces

```markdown
![How my Commit Valley grew](./commit-valley-evolution.gif)
```

| Style           | Downloads                                                                                                                   | Contents                                                                  |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Pure World      | [GIF](./docs/example/commit-valley.gif) · [PNG](./docs/example/commit-valley.png) · [SVG](./docs/example/commit-valley.svg) | An animated sky or a transparent cutout                                   |
| Adventurer Card | [GIF](./docs/example/commit-valley-card.gif) · [PNG](./docs/example/commit-valley-card.png)                                 | Your crest, handle, village, statistics and discoveries                   |
| Evolution       | [GIF](./docs/example/commit-valley-evolution.gif)                                                                           | A 12-second replay of actual recorded dates, ending in the living village |

For motion-sensitive readers, select **Include a still for reduced motion (ZIP)**. Extract the two images alongside your README and paste the content of `embed.md`. The [working example](./docs/example/README.md) uses this option. GIF works well for motion. PNG always stays still. Some viewers show only the first frame of an animated SVG.

## Local development

```sh
npm run typecheck
npm test
npm run build
npm run format:check
npm run preview
```

Both Vite servers include the calendar API. Serving `dist/` alone supports examples and files but cannot fetch a username. See the [development guide](./docs/development.md) for browser tests, calendar formats and generation rules.

### Limits and privacy

- The default server reads the public GitHub contribution graph. Changes in GitHub's markup, rate limits or visibility settings can affect results. Counts follow the calendar and can include activity beyond commits. [GitHub's contribution guide](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/viewing-contributions-on-your-profile)
- For the optional [GraphQL calendar](https://docs.github.com/en/graphql/reference/users), put `COMMIT_VALLEY_GITHUB_TOKEN` in an ignored `.env.local` and restart Vite. Keep the server on loopback. Keep credentials out of `VITE_` variables, files you share and browser code. Review which counts are visible before sharing a snapshot.
- The first lookup covers 365 days. Earlier activity must be added from History. Counts in your saved record can exceed current public counts after corrections. The world picker identifies examples, live GitHub results, saved records and imports.
- An address like [`?user=octocat`](http://127.0.0.1:5173/?user=octocat) starts a lookup on a running local server. It does not transfer your history. Downloaded pictures are self-contained snapshots. Refreshing a README means exporting and committing a new file.

## Next in the valley

Try it on a real profile, compare how different histories feel and test touch controls on physical phones. An opt-in image refresh and a hosted generator are future decisions. See the [roadmap](./ROADMAP.md).
