# Commit Valley

**Grow a little world, one commit at a time.**

Your first active day lights a campfire. A bridge opens after three active weeks. Forty active weeks in a year bring a dragon to your sky.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./docs/example/commit-valley-evolution-still.png">
  <img src="./docs/example/commit-valley-evolution.gif" alt="A hillside camp grows into a riverside village with a small hilltop castle, a working mill and a waterfall">
</picture>

**Steady builder in Meadow** · 1,386 contributions · 251 active days · 52 active weeks · [See all six downloads](./docs/example/README.md)

Commit Valley turns a GitHub contribution calendar into an animated pixel-art world for your README. Pick a roof to revisit the dates behind it, follow your first cottage as new neighborhoods appear and save a copy to keep offline.

| [Sakura](http://127.0.0.1:5173/?example=steady&theme=sakura)                                                                                | [Neon](http://127.0.0.1:5173/?example=steady&theme=neon)                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| ![Larkbrook in Sakura with cherry trees, a mountain keep, rice paddies and vermilion bridges](./docs/example/commit-valley-sakura-card.png) | ![Larkbrook in Neon with a command station, solar arrays, a light bridge and a mecha dragon](./docs/example/commit-valley-neon-card.png) |

All three pictures use the same fictional calendar. Switch between **Meadow**, **Sakura** and **Neon** in the header. Each theme has its own buildings, wildlife, bridges, sky and trophies. Your valley keeps its name, geography, camera position, growth and discovery dates.

[Desktop](./docs/images/viewer.png) · [Phone](./docs/images/mobile.png) · [Valley Chronicle](./docs/images/journal.png) · [Meadow art](./docs/art.md) · [Sakura and Neon art](./docs/theme-art.md)

## Grow your first valley

Use Node.js 22.13 or newer and npm. From the project root, run

```sh
npm ci
npm run dev
```

Open [Commit Valley on your computer](http://127.0.0.1:5173/) or the loopback address Vite prints. All twelve fictional examples work without a token or a network connection once dependencies are installed. After the page and its artwork load, you can switch themes, open a saved calendar and export all six files offline in that tab. Reloading the page still requires the local server.

1. **Explore** the first village. Pick a roof to see a chapter of the latest 365 days. Follow the earned date to the day that unlocked the building.
2. **Generate** your own world with a GitHub username. Open **Chronicle → History** to add earlier calendar years, one at a time.
3. **Watch it grow** in the Chronicle. Pause on a new island or scrub back to your first recorded workday.
4. **Export** a village, a framed card or a replay. The preview and download include the whole landscape at any camera position.

Drag or use the arrow keys to pan. Pinch, scroll or use `+` and `−` to zoom. With the map focused, `1` shows one device pixel per artwork pixel and `0` restores the overview. The viewer starts paused if you prefer reduced motion. Use the left and right arrows on a theme button to switch looks. An explicit choice becomes the default in this browser.

## Growth follows your calendar

![Two examples. A single release earns 10 points. One contribution every Friday earns 990.](./docs/images/time.png)

Try [Release day](http://127.0.0.1:5173/?example=single) and [Every Friday](http://127.0.0.1:5173/?example=weekly). Twenty thousand contributions on a single day earn a campsite. One contribution a week for a year grows a township with a fishing village and dragon. Breaks never subtract points.

| Contributions in one UTC day | 0   | 1   | 2–3 | 4–7 | 8–15 | 16–30 | 31+ |
| ---------------------------- | --- | --- | --- | --- | ---- | ----- | --- |
| Growth points                | 0   | 5   | 6   | 7   | 8    | 9     | 10  |

After your first active week, each additional active week adds **10 points**. Each active month after the first adds **20 points**. Weeks start on Monday in UTC. Open **Chronicle → How your valley grew** to see the breakdown. Growth describes the rhythm of your calendar. It says nothing about the quality of your work.

![Six stages of Meadow, from a tent under the trees to a group of small communities with bridges](./docs/images/stages.png)

| Growth points | Stage              | Local example                                                                                     |
| ------------: | ------------------ | ------------------------------------------------------------------------------------------------- |
|             0 | Homestead          | [Newcomer](http://127.0.0.1:5173/?example=new) · a clearing and a campfire                        |
|            75 | Hamlet             | [Hobbyist](http://127.0.0.1:5173/?example=hobby) · a garden across the gap                        |
|           300 | Village            | [Casual coder](http://127.0.0.1:5173/?example=casual) · a market by the lake                      |
|           700 | Township           | [Weekend maker](http://127.0.0.1:5173/?example=market) · a square and a castle under construction |
|         1,400 | Flourishing Valley | [Steady builder](http://127.0.0.1:5173/?example=steady) · a harbor below the falls                |
|         2,600 | Grand Valley       | [Power coder](http://127.0.0.1:5173/?example=busy) · an airship and a dragon above the peaks      |

**22 discoveries** add character to your world. Five active days build your first cottage. The bridge turns to stone at 26 active weeks. The hilltop castle takes 1,400 points and 80 active days. The sky dragon visits after 40 active weeks in any stretch of 52 weeks. Open the Collection to see your next goal or locate a reward on the map.

### Two ways to reach 1,500

![A forest with a stone bridge beside a lakeside township with a timber crossing](./docs/images/pair.png)

[Garden keeper](http://127.0.0.1:5173/?example=grove) spread 1,500 contributions over 250 days. [Stargazer](http://127.0.0.1:5173/?example=stargazer) fit the same total into 65 days. Both earned the observatory. Only the first grew a hilltop castle. Try [Sprint wizard](http://127.0.0.1:5173/?example=bursts) for five bursts of activity or [Old timer](http://127.0.0.1:5173/?example=legacy) to find the original cottage, academy and ancient tree in a ten-year valley.

<details>
<summary>One calendar in six regions of Meadow</summary>

![The same 1,386 contributions on a river, in a trading town and forest, beside a lake, across islands and in the mountains](./docs/images/regions.png)

The username sets the region, orientation, crest, name and palette. This comparison uses six fictional handles with the same Steady builder calendar. For a fixed generator version, the same handle, record, recent calendar and theme reproduce the same world.

</details>

### The record and the season

**The record** keeps the highest count seen for each date. Repeated lookups and overlapping years count a date once. Gaps break streaks. Territory and achievements stay with the record. Upgrades can replace earlier buildings on the map. The Chronicle keeps their dates.

**The season** is the latest 365-day calendar. It changes the flowers, harvest, visitors and lanterns. A slow year can make the village quieter while the castle stays put.

The browser saves a record for each GitHub handle on this device and origin. **History → Save a copy** downloads a JSON file with the chosen theme, handle, dates and counts. Choose **Open a saved file** in the world picker to revisit it offline. Imports stay separate from live records. Use **Forget saved history** to remove a local record. Back up anything you want to keep before clearing browser data. Older files without a theme open in Meadow. Version 5 recalculates growth and unlock dates from recorded counts. Keep older image exports for an exact picture of an earlier version.

## Put your valley in a README

Choose **Export**, download an image and use **Copy Markdown**. Put the image next to your `README.md`, paste the snippet and commit both files. A Meadow replay uses this snippet.

```markdown
![How my Commit Valley grew](./commit-valley-evolution.gif)
```

| Style           | Downloads                                                                                                                   | Contents                                                                  |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Pure World      | [GIF](./docs/example/commit-valley.gif) · [PNG](./docs/example/commit-valley.png) · [SVG](./docs/example/commit-valley.svg) | An animated world with its sky, or a transparent cutout                   |
| Adventurer Card | [GIF](./docs/example/commit-valley-card.gif) · [PNG](./docs/example/commit-valley-card.png)                                 | Your crest, handle, village, statistics and discoveries                   |
| Evolution       | [GIF](./docs/example/commit-valley-evolution.gif)                                                                           | A 12-second replay of actual recorded dates, ending in the living village |

Sakura and Neon use distinct filenames such as `commit-valley-sakura-card.png` and `commit-valley-neon-evolution.gif`. You can keep downloads for all three themes in the same folder.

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
- An address like [`?user=octocat&theme=neon`](http://127.0.0.1:5173/?user=octocat&theme=neon) starts a lookup on a running local server. A linked theme applies to that visit. Links do not transfer your saved history. Downloaded pictures are self-contained snapshots. Refreshing a README means exporting and committing a new file.

## Next in the valley

Try it on a real profile, compare how different histories feel and test touch controls on physical phones. An opt-in image refresh and a hosted generator are future decisions. See the [roadmap](./ROADMAP.md).
