# Commit Valley

**What would your GitHub contributions look like as a village?**

Five active days build your first cottage. Three active weeks earn a bridge. Keep coming back on Fridays and your village could spread across floating islands.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./docs/example/commit-valley-evolution-still.png">
  <img src="./docs/example/commit-valley-evolution.gif" alt="A hillside camp grows into a riverside village with a hilltop castle with three blue spires, a working mill and a waterfall">
</picture>

Fictional example · After 40 active weeks on GitHub, a sky dragon moved into Larkbrook on Oct 6, 2025.

**[Grow yours with Commit Valley](https://commit-valley.vercel.app/?grow=1)** · [Run locally](#grow-your-first-valley) · [See all six downloads](./docs/example/README.md)

Commit Valley turns your GitHub calendar into an animated pixel-art world for your README. Open a roof to revisit the dates behind it. Even an empty calendar gets a pond, a tent and a cat by the campfire.

### Same handle, same total, six worlds

All six examples use the same fictional handle, 1,500 contributions and 96 active days. Only the timing changes. Look for gold roofs around the market, tall trees by the forest pond and palms along the waterfalls. In the mountains, lanterns mark a crystal cave at the foot of a snowy peak. Over the lake, a waterfall spills from a floating garden and dissolves into mist.

![Six schedules build a trading town, a forest sanctuary, a riverside village, an island colony, a mountain village and a lakeside settlement](./docs/images/regions.png)

When your first market opens at 300 growth points, the game uses your activity up to that date to choose a layout. Later days add to it. Open **Chronicle** to see the pattern that shaped your map and the titles you've earned. Your handle gives your world its name, crest, palette and local details.

### One world in three themes

| [Sakura](http://127.0.0.1:5173/?example=steady&theme=sakura)                                                                                | [Neon](http://127.0.0.1:5173/?example=steady&theme=neon)                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| ![Larkbrook in Sakura with cherry trees, a mountain keep, rice paddies and vermilion bridges](./docs/example/commit-valley-sakura-card.png) | ![Larkbrook in Neon with a command station, solar arrays, a light bridge and a mecha dragon](./docs/example/commit-valley-neon-card.png) |

All three pictures use **Steady builder**, a fictional calendar with 1,386 contributions across 251 days and 52 weeks. Switch between **Meadow**, **Sakura** and **Neon** in the header. Each theme has its own buildings, wildlife, bridges, sky and trophies. Your valley keeps its name, geography, camera position, growth and discovery dates.

[Desktop](./docs/images/viewer.png) · [Phone](./docs/images/mobile.png) · [Valley Chronicle](./docs/images/journal.png) · [Meadow art](./docs/art.md) · [Sakura and Neon art](./docs/theme-art.md)

## Grow your first valley

[Open Commit Valley](https://commit-valley.vercel.app/) to try it in your browser. The hosted app reads public GitHub activity. A local installation keeps its own separate history.

To run it locally, use Node.js 22.13 or newer and npm. From the project root, run

```sh
npm ci
npm run dev
```

Open [Commit Valley on your computer](http://127.0.0.1:5173/?grow=1) and enter your GitHub username, or use the loopback address Vite prints. All twelve fictional examples work without a token or a network connection once dependencies are installed. After the page and its artwork load, you can switch themes, open a saved calendar and export all six files offline in that tab. Reloading the page still requires the local server.

1. **Explore** the first village. Pick a roof to see a chapter of the latest 365 days. Follow the earned date to the day that unlocked the building.
2. **Generate** your own world with a GitHub username. Open **Chronicle → History** to add earlier calendar years, one at a time.
3. **Watch it grow** in the Chronicle. Pause on a new island or scrub back to your first recorded workday.
4. **Export** your replay, a framed card or a plain landscape. Choose **Live README** for an image that updates automatically, or **Download files** to personalize and keep a snapshot.

Drag or use the arrow keys to pan. Pinch, scroll or use `+` and `−` to zoom. With the map focused, `1` shows one device pixel per artwork pixel and `0` restores the overview. The viewer starts paused if you prefer reduced motion. Use the left and right arrows on a theme button to switch looks. An explicit choice becomes the default in this browser.

## Growth follows your calendar

![Two examples. A single release earns 10 points. One contribution every Friday earns 990.](./docs/images/time.png)

Try [Release day](http://127.0.0.1:5173/?example=single) and [Every Friday](http://127.0.0.1:5173/?example=weekly). Twenty thousand contributions on a single day earn a campsite. One contribution a week for a year grows a township with a fishing village and dragon. Breaks never subtract points.

| Contributions in one UTC day | 0   | 1   | 2–3 | 4–7 | 8–15 | 16–30 | 31+ |
| ---------------------------- | --- | --- | --- | --- | ---- | ----- | --- |
| Growth points                | 0   | 5   | 6   | 7   | 8    | 9     | 10  |

After your first active week, each additional active week adds **10 points**. Each active month after the first adds **20 points**. Weeks start on Monday in UTC. Open **Chronicle → How your valley grew** to see the breakdown. Growth describes the rhythm of your calendar. It says nothing about the quality of your work.

![Six stages of Meadow, from a tent under the trees to a group of small communities with bridges](./docs/images/stages.png)

| Growth points | Stage              | Local example                                                                                        |
| ------------: | ------------------ | ---------------------------------------------------------------------------------------------------- |
|             0 | Homestead          | [Newcomer](http://127.0.0.1:5173/?example=new) · a clearing and a campfire                           |
|            75 | Hamlet             | [Hobbyist](http://127.0.0.1:5173/?example=hobby) · a wheat field across the gap                      |
|           300 | Village            | [Casual coder](http://127.0.0.1:5173/?example=casual) · a market by the forest pond                  |
|           700 | Township           | [Weekend maker](http://127.0.0.1:5173/?example=market) · a treehouse and a castle under construction |
|         1,400 | Flourishing Valley | [Steady builder](http://127.0.0.1:5173/?example=steady) · a harbor below the falls                   |
|         2,600 | Grand Valley       | [Power coder](http://127.0.0.1:5173/?example=busy) · an airship and a dragon above the city walls    |

**22 achievements** add character to your world. Five active days build your first cottage. The bridge turns to stone at 26 active weeks. The hilltop castle takes 1,400 points and 80 active days. The sky dragon visits after 40 active weeks in any stretch of 52 weeks. Open the Collection to see your next goal or locate a reward on the map.

Open **Chronicle → Rare discoveries** to see when each of these first appeared in your recorded history.

- **Sky observatory** floats above the valley when you contribute on the same weekday for 12 weeks in a row with no activity in between. One contribution each week is enough.
- **Lantern caverns** light up on your third return after breaks of at least 14 days each.
- **Sun cathedral** rises on the hill after 60 consecutive active days.
- **Beacon Isle** opens its cable car at 1,000 contributions and 80 active days.
- **Skyport** opens a second route at 3,000 contributions and 180 active days. The airship docks here once you reach Grand Valley.
- **Elder dragon** takes flight once you have both the sky dragon and 5,000 contributions.

Watch a farmer carry a bundle across the field or a smith strike the anvil. On the lake, the angler reels in a fish while a sailboat returns to the dock. In the smallest camps, a visitor stops to pet your companion.

### Two ways to reach 1,500

![A walled trading town with a stone bridge beside a mountain township with a timber crossing](./docs/images/pair.png)

[Garden keeper](http://127.0.0.1:5173/?example=grove) spread 1,500 contributions over 250 days. [Stargazer](http://127.0.0.1:5173/?example=stargazer) fit the same total into 65 days. Both earned the observatory. Only the first grew a hilltop castle. Try [Sprint wizard](http://127.0.0.1:5173/?example=bursts) for five bursts of activity or [Old timer](http://127.0.0.1:5173/?example=legacy) to find the original cottage, academy and ancient tree in a ten-year valley.

### The record and the season

**The record** keeps the highest count seen for each date. Repeated lookups and overlapping years count a date once. Gaps break streaks. Territory and achievements stay with the record. Upgrades can replace earlier buildings on the map. The Chronicle keeps their dates.

**The season** is the latest 365-day calendar. It changes the flowers, harvest, visitors and lanterns. A slow year can make the village quieter while the castle stays put.

The browser saves a record for each GitHub handle on this device and origin. **History → Save a copy** downloads a JSON file with the theme, personal choices, handle, dates and counts. Choose **Open a saved file** in the world picker to revisit it offline. Imports stay separate from live records. Use **Forget saved history** to remove a local record. Back up anything you want to keep before clearing browser data. Older files without a theme open in Meadow. Version 13 leaves room above the treetops for a floating garden. Homes and fields keep their original plots as the village grows. Loading an older calendar can change the layout while keeping your village name, growth and discovery dates. Keep older image exports for an exact picture of an earlier version.

## Put your valley in a README

### Keep it up to date

[Generate a GitHub world](https://commit-valley.vercel.app/?grow=1), choose **Export → Live README**, then **Copy live Markdown**. Paste it into your README and commit once. Anyone who clicks the image can explore that handle in Commit Valley. No file uploads, scheduled workflows or repository permissions are needed.

For a simple image without a link, replace `octocat` with your username.

```markdown
![My Commit Valley](https://commit-valley.vercel.app/api/valley?username=octocat&theme=meadow&style=evolution&format=gif)
```

The image follows the **last 365 days of public GitHub activity**. The first request after an hour refreshes it. [GitHub’s image proxy](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-anonymized-urls) can take longer to show a change. Activity that rolls out of the year can change the landscape or lower the totals.

All three themes and styles support GIF and PNG. **Include a still for reduced motion** supplies two hosted URLs in a single snippet. Use a download to keep earlier years, customizations, imported calendars or examples.

### Keep a snapshot

Choose **Export** to preview Evolution. The opening frame puts your GitHub handle, contributions and active days above the village. A small crest and the valley name sit below. The replay starts on your finished village and shows how your calendar earned each featured landmark. As the clouds part, a dragon sweeps past if you earned one. Smaller settlements release lanterns. A single checkpoint keeps its quiet view throughout.

Open **Personalize your valley** to rename it, choose an unlocked crest and hilltop landmark, or pick a cat, fox or rabbit. Try sunset and night for a different sky. Titles start off. You can add one earned title or a short motto to a card or replay. **Reset style** restores the original choices. The browser saves changes with the GitHub record on this device. Examples and imported files stay separate.

Download an image and use **Copy Markdown**. Put the image next to your `README.md`, paste the snippet and commit both files. The caption comes from your own calendar and the landmarks visible in your valley. Here is the Steady builder example.

```markdown
![Fictional example · Larkbrook, a pixel valley in Meadow · 1,386 GitHub contributions across 251 active days · Growth replay](./commit-valley-evolution.gif)

Fictional example · After 40 active weeks on GitHub, a sky dragon moved into Larkbrook on Oct 6, 2025.

[Grow yours with Commit Valley](https://github.com/hongyuanc/commit-valley#grow-your-first-valley)
```

The hosted app links back to [Commit Valley](https://commit-valley.vercel.app/). Local builds use the repository setup link above by default, which requires repository access while the project is private. Clear **Include a personal caption and link** for an image alone. A [configured generator address](./docs/development.md#generator-address) makes the picture and invitation open a blank username field with your theme selected.

| Style           | Downloads                                                                                                                   | Contents                                                        |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Pure World      | [GIF](./docs/example/commit-valley.gif) · [PNG](./docs/example/commit-valley.png) · [SVG](./docs/example/commit-valley.svg) | An animated world with its sky, or a transparent cutout         |
| Adventurer Card | [GIF](./docs/example/commit-valley-card.gif) · [PNG](./docs/example/commit-valley-card.png)                                 | Your handle, crest, village, founding date and activity         |
| Evolution       | [GIF](./docs/example/commit-valley-evolution.gif)                                                                           | A 12-second replay that opens and closes on the finished valley |

Sakura and Neon use distinct filenames such as `commit-valley-sakura-card.png` and `commit-valley-neon-evolution.gif`. You can keep downloads for all three themes in the same folder.

For motion-sensitive readers, select **Include a still for reduced motion (ZIP)**. Extract the two images alongside your README and paste the content of `embed.md`. The [working example](./docs/example/README.md) uses this option. GIF works well for motion. PNG always stays still. Some viewers show only the first frame of an animated SVG.

### Refresh from the command line

After `npm ci`, install Chromium once and build the app. Replace `octocat` with your username.

```sh
npx playwright install chromium
npm run build
npm run profile -- octocat --style evolution
```

This writes the GIF, a reduced-motion PNG and `embed.md` to `output/profile/octocat/`. Choose `--style world|card|evolution` and `--theme meadow|sakura|neon`. The defaults are Evolution and Meadow. If you previously used the command without a style, add `--style world` to keep refreshing Pure World. Rebuild after changing the source or generator address.

To update an existing local profile checkout, pass the path to its README.

```sh
npm run profile -- octocat --style evolution --readme ../octocat/README.md
```

The first run appends a marked section and puts the two images beside the README. Run the same command again to replace that section and those images. Review and commit the files yourself. The command uses the latest 365 days of public activity in a fresh browser. For personal choices, saved records or earlier years, use **Export** in the app.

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
- An address like [`?user=octocat&theme=neon`](http://127.0.0.1:5173/?user=octocat&theme=neon) starts a lookup on a running local server. A linked theme applies to that visit. Links do not transfer your saved history. Downloaded pictures are self-contained snapshots. Refresh them in the app or with the local command.

## Next in the valley

Try it on a real profile, compare how different histories feel and test touch controls on physical phones. See the [roadmap](./ROADMAP.md).
