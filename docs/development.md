# Working on Commit Valley

## Run the app

Use Node.js 22.13 or later. Keep both Vite servers bound to loopback. A fresh checkout needs `npm ci`. Start the development server with `npm run dev`. Its default address is [127.0.0.1:5173](http://127.0.0.1:5173/).

The app opens on a fictional world. `?example=market` opens the town with a castle under construction. `?user=octocat` requests the public activity graph for that handle and opens the current calendar year. Add `&year=2024` for a specific island, `&year=rolling` for the latest 365 days or `&year=all` for the combined record. Open `?example=legacy&islands=1` to see ten offline islands. `?grow=1` focuses a blank username field. Combine these with `&theme=meadow`, `&theme=sakura` or `&theme=neon`. Add `&biome=vale`, `&biome=dunes`, `&biome=frost` or `&biome=glow` to choose the landscape. A saved history belongs to one browser origin, so the development and preview servers have separate stores.

### Generator address

Leave `COMMIT_VALLEY_PUBLIC_URL` unset for local use. Exported invitations then lead to the setup instructions in this repository. To test the hosted configuration, use a bare HTTPS origin with a domain name. Replace this example with the address you control before sharing any links.

```sh
COMMIT_VALLEY_PUBLIC_URL=https://valley.example.org npm run build
PORT=4173 npm start
```

The address is public information in the compiled bundle. It accepts an optional port and trailing slash. Paths, credentials, query strings, fragments, IP addresses and localhost are rejected. Set it in the build environment or in an ignored `.env.local`. Restart Vite for local development, or rebuild and restart the production server. Re-export to change an existing snippet.

The exported image and invitation now link to `https://valley.example.org/?grow=1&theme=meadow` for a Meadow world. The URL carries only the theme and the request to focus the form. The artwork and caption still live alongside the README.

The [built server](../server/site.ts) listens on `127.0.0.1` and serves the compiled assets, anonymous calendar API and live image endpoint. It ignores GitHub credentials. Configuring a URL does not publish anything. Keep the development and preview servers private.

### Vercel deployment

[Commit Valley](https://commit-valley.vercel.app/) serves the Vite build with a [Node function](../api/calendar.ts) at `/api/calendar`. The function shares the [calendar handler](../server/api.ts) with local development and always uses the anonymous GitHub graph. Export links use `VERCEL_PROJECT_PRODUCTION_URL` unless `COMMIT_VALLEY_PUBLIC_URL` is set explicitly.

The production project is `commit-valley` in Hong’s projects. For a direct deployment, check the linked project with `npx vercel project inspect commit-valley` and review the upload with `npx vercel deploy --dry`. Run `npx vercel deploy` for a preview or `npx vercel deploy --prod` to publish. Verify a real username, a completed year and the invitation in a fresh export.

### Live README images

Use `GET /api/valley?username=octocat` to render the latest 365 days of public activity. Add `&year=2024` to pin one public island. A current-year request uses January 1 through the latest observed date. Other optional single-value parameters are `theme=meadow|sakura|neon`, `style=evolution|card|world` and `format=gif|png`. The first value in each list is the default. A PNG shows the completed valley with its sky. The optional `biome` parameter accepts the same four landscapes as the app. Omitting it uses the landscape seeded by the handle and optional year.

The live Adventurer Card is 1280 × 832 for both GIF and PNG. The downloadable card keeps its 1280 × 960 layout. Live GIFs carry the project address in the sky. Static images and local downloads stay unbranded.

Live GIFs and downloads use all 144 frames of the 12-second loop at 12 FPS. Live GIFs also accept `fps=6` for a smaller, 72-frame version. It samples every other frame and doubles the time between frames. Omitting `fps` and passing `fps=12` share the same server cache entry. Leave `fps` off PNG requests, including the reduced-motion fallback.

The [handler](../server/live.ts) never uses a GitHub token, stored history or personal settings. It streams the first GIF frame, merges duplicate requests and caches up to 12 completed images per instance. It asks the Vercel CDN to cache successful responses for the remaining part of an hour and allow a stale image on errors for one day. Downstream clients are asked to revalidate. There is no scheduled task. GitHub can cache external images independently.

The [renderer build](../server/renderer.config.ts) packs the scene, GIF encoder, sprites and fonts into `output/renderer/valley.mjs`. The `#canvas` import selects the Node canvas adapter for this build only. Dev, test and production scripts build it automatically. Restart the dev server after editing the shared scene to rebuild the live renderer.

The **Live README** preview uses the current server. Copied links use the configured generator address or the public Commit Valley site when running locally without one. A self-hosted address must serve both the app and the [image function](../api/valley.ts). Test it with a GET twice and check for a cache hit and the correct image content type.

### Profile exports

The [caption](../src/export/profile.ts) uses visible landmarks, their recorded discovery dates and the selected theme. The weekly habit requires one contribution on the same weekday every seven days, for at least 40 weeks. Examples and imports carry a source label. Clear the caption option to omit the entire invitation. Copy Markdown and the reduced-motion ZIP use the same [embed code](../src/export/format.ts).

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

The local refresh command starts a temporary copy of the built server, loads the latest public year in a fresh Chromium context and downloads the same ZIP. With `--readme`, it maintains a single section between `<!-- commit-valley:start -->` and `<!-- commit-valley:end -->` on separate lines. The first run appends it. The command refuses ambiguous markers, a README edited during rendering or existing images outside its section. Switching styles leaves earlier files intact. It never commits, pushes or schedules changes.

## Follow a calendar

| Step      | Entry points                                                                                                                   | Contract                                                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Retrieve  | [Local API](../server/api.ts) and [GitHub adapters](../server/github.ts)                                                       | Validate the handle and year, fetch on the server, return only the lowercase handle and daily values.                                 |
| Normalize | [Calendar](../src/data/calendar.ts) and [fixtures](../src/data/examples.ts)                                                    | Sort UTC date keys. Reject impossible dates, gaps, duplicates and invalid counts within one requested window.                         |
| Remember  | [History](../src/data/history.ts) and [records](../src/data/books.ts)                                                          | Keep the most recent 365-day snapshot and the highest observed count for each recorded date.                                          |
| Grow      | [Progression](../src/world/progression.ts), [generator](../src/world/generate.ts) and [regions](../src/world/regions.ts)       | Derive reward dates, stage, land, routes and villages from stable inputs.                                                             |
| Paint     | [Artwork](../src/art/atlas.ts), [scene](../src/render/scene.ts) and [ambient motion](../src/render/ambient.ts)                 | Draw at 560 × 302 with integer pixel coordinates. Derive poses from the explicit time in the loop.                                    |
| Ground    | [Wall profiles](../src/render/plots.ts), [footings](../src/render/footing.ts) and [door walks](../src/render/walks.ts)         | Fit the selected artwork to its site on a local copy of the road grid. Preserve site coordinates, walking routes and chapter anchors. |
| Explore   | [Viewer](../src/ui/WorldView.tsx), [targets](../src/ui/targets.ts) and [Chronicle](../src/ui/Chronicle.tsx)                    | Keep each site's picture, date, keyboard target and pointer position together.                                                        |
| Replay    | [Evolution](../src/world/evolution.ts), [timeline](../src/export/timeline.ts) and [film](../src/export/film.ts)                | Pick actual dates, preserve expansions and end on the current village.                                                                |
| Export    | [Formats](../src/export/format.ts), [GIF](../src/export/gif.ts), [PNG](../src/export/image.ts) and [SVG](../src/export/svg.ts) | Reuse the preview scene, include the full land and keep every file self-contained.                                                    |

### Local calendar endpoint

`GET /api/calendar?username=octocat` returns a JSON object with `login` and `days`. Each day has a `date` in `YYYY-MM-DD` form and a nonnegative integer `count`. The rolling request returns 365 complete entries through the latest available day. Add `&year=2024` to get the complete year with leap day. A year must be a single four-digit value between 2008 and the latest year whose December 31 has arrived in UTC.

The server merges concurrent requests for the same handle and window. It caches at most 128 successful responses for 15 minutes in memory, sets `Cache-Control: no-store` on the reply and times out upstream calls after ten seconds. A restart clears the server cache. Browser records persist separately.

The default adapter reads English public graph markup. It pairs day cells with accessible tooltip labels by ID because days in the source table are grouped by weekday. An incomplete response raises an error. A valid all-zero calendar still produces a small landscape.

With `COMMIT_VALLEY_GITHUB_TOKEN` set in an ignored `.env.local`, the Vite server uses the [GitHub GraphQL contribution calendar](https://docs.github.com/en/graphql/reference/users). It requests dates and counts only. Keep the credential server-side and never use a `VITE_` prefix. Neither CLI authentication nor browser sessions are read by the app. Visibility and dates can differ between providers. Check which activity is visible before sharing an export.

| Status     | Meaning                                                |
| ---------- | ------------------------------------------------------ |
| 400 or 405 | Invalid handle or unsupported method                   |
| 404        | No profile found                                       |
| 422        | Malformed, duplicate, incomplete or out-of-range year  |
| 429        | GitHub limited or refused the request                  |
| 502        | Network failure, upstream error or incomplete calendar |
| 503        | GitHub rejected the server credential                  |
| 504        | Calendar lookup timed out                              |

### One record, multiple islands

[Island selection](../src/data/islands.ts) projects the archive into one calendar year at a time. The current year comes from the last day of the snapshot. Older islands require a full year for a fresh GitHub visit. Saved records and imports can also show partial years offline. The rolling view uses the recent calendar alone. The combined view uses all archived dates for progression and the recent calendar for season and chapters.

The record can span disjoint years. Merging by maximum makes refreshing idempotent and preserves rewards if a date leaves the rolling window. A missing date breaks a streak. The record can include work later removed from a public calendar. The History tab shows both totals and offers removal. When storage is blocked, the current tab keeps a temporary record and offers a file backup.

A saved `commit-valley/1` JSON file carries `generator`, `login`, `calendar`, `record` and optional `theme`, `personal`, `view` and `islands` fields. The view is a recorded year, `rolling` or `all`. Missing views open the original combined valley. The islands object stores per-year personal choices. Old files and unknown themes open in Meadow. Each sequence consists of runs of the form `[firstDate, counts]`. Keep runs chronological and start a new run after a gap. The loader checks the handle, bounds, year length and chronology, then merges the current calendar into the archive. The file preserves the inputs. The installed renderer interprets them, so keep an exported image to preserve a specific revision of the artwork. Importing a file cannot change a live GitHub record.

### Generation and rewards

All three skins use [generator version 15](../src/world/version.ts). A hash of `meadow:2:` and the lowercase handle preserves the original name, crest, orientation and local variations. Yearly islands append `:island:YYYY` to the geography key, including throughout the replay. The complete seed includes the generator version, recorded dates, recent dates and counts. Changing the theme or landscape does not change the seed. The [local trades](../src/world/biomes.ts) use the original plot and chapter for each new building.

The [settlement rules](../src/world/settlement.ts) use the recorded days from the first contribution through the first market, inclusive. A missing date resets runs and breaks. Check the rules in order. The first match wins.

| Calendar evidence at the market                                          | Mature Meadow layout                         |
| ------------------------------------------------------------------------ | -------------------------------------------- |
| At least 60% of active days fall on Saturday or Sunday UTC               | Forest sanctuary with a treehouse and a pond |
| At least 75% of active days fall on a single weekday                     | Island colony with two crossings             |
| A streak of at least three days and a break of at least 14 recorded days | Mountain village on a raised terrace         |
| Active on at least 80% of recorded days                                  | Trading town with walls and a market square  |
| Active on fewer than one third of recorded days                          | Lakeside settlement with a ring road         |
| All other patterns                                                       | Riverside village with a working watermill   |

The Homestead and Hamlet keep their smaller footprints. The Village starts the new geography and the Township opens the full region. Later activity preserves this choice. Adding earlier records or filling a gap before the market can change the result. A fresh public lookup from the command line uses only its own rolling window. See the [six equal-total fixtures](../tests/settlement.test.ts).

The [founding plots](../src/world/founding.ts) depend only on the handle. All six landscapes leave room for the original cottage, cabin, tower, windmill, wheat field and kitchen garden. The two crops can arrive in either order.

At Village, the [street plan](../src/world/village.ts) sets aside space for wider roads, future landings and the forge that can replace the smithy. It places the remaining fields and [smaller houses](../src/world/neighbors.ts) in a fixed order. Growth reveals each plot when it is earned. Once all 13 chapters have landmarks, additional homes remain visible as scenery. The hilltop can still change hands.

The [earned titles](../src/world/titles.ts) carry the date of their first qualifying day. Most follow discoveries. Other titles mark the layout, the 24th active weekend day or the first weekday to reach 26 active dates. The Chronicle shows the exact requirements. The default frame omits titles. The browser stores [personal choices](../src/world/personal.ts) per GitHub record. Name and motto are limited to 18 and 26 characters respectively and validated for the Markdown and picture embeds. A motto replaces the title. The renderer checks earned crests, titles and hilltop choices against the current record, including the prefix at each checkpoint. The local command starts fresh.

[Rare discoveries](../src/world/wonders.ts) follow observed UTC dates independently of growth points. The sky observatory needs 12 active dates exactly seven days apart, with all intervening days recorded and quiet. The lantern caverns need three returns after at least 14 observed quiet days each. The sun cathedral needs 60 consecutive active days. A gap in the archive breaks a run. The Chronicle shows the first qualifying date.

Two [sky islands](../src/world/islets.ts) use cumulative contributions and active days in the saved record. Beacon Isle needs 1,000 contributions and 80 active days. The Skyport needs 3,000 and 180. Each lift goes up on the later of its two qualifying dates. A sky observatory can occupy the beacon terrace.

The dragon doubles in size once the calendar has earned the dragon and reached 5,000 contributions. Its [flight path](../src/world/discovery.ts) starts in the widest gap between peaks and towers, then crosses the village above the rooftops in both directions. The Chronicle pin follows the same path. The airship and lifts stay clear of both passes.

The [growth rules](../src/world/progression.ts) run in chronological order. Each active day earns 5, 6, 7, 8, 9 or 10 points at 1, 2, 4, 8, 16 or 31 contributions respectively. Add 10 for every distinct active week after the first and 20 for every distinct active month after the first. Weeks start at midnight on Monday UTC. A break never costs points. The first date that meets every requirement becomes the discovery date.

The six stages are Homestead at 0, Hamlet at 75, Village at 300, Township at 700, Flourishing Valley at 1,400 and Grand Valley at 2,600 growth points. The 22 rewards have shared IDs and [themed names](../src/ui/naming.ts).

| Requirement                                 | Meadow             | Sakura           | Neon                 |
| ------------------------------------------- | ------------------ | ---------------- | -------------------- |
| 1 active day                                | Campsite           | Thatch shelter   | Landing dome         |
| 5 active days                               | First cottage      | First cedar home | First capsule home   |
| 3 active weeks                              | Wooden bridge      | Cedar bridge     | Steel catwalk        |
| Best streak of 5 days                       | Watchtower         | Cedar lookout    | Sensor tower         |
| 7 active days                               | Wheat farm         | Rice paddy       | Solar array          |
| 75 points                                   | Kitchen garden     | Tea garden       | Hydroponic garden    |
| 10 active weeks                             | Apple orchard      | Persimmon grove  | Lantern grove        |
| 18 active days                              | Sheep pasture      | Spotted deer     | Service robots       |
| 300 points                                  | Market stall       | Fruit stall      | Ramen cart           |
| 30 active days                              | Windmill           | Rice mill        | Wind turbine         |
| 4 active months and 300 points              | Observatory        | Star pavilion    | Radio telescope      |
| 18 active weeks                             | Blacksmith         | Charcoal smithy  | Repair shop          |
| 20 active weeks                             | Guild quarter      | Bell shrine      | Mech workshop        |
| 26 active weeks                             | Stone bridge       | Vermilion bridge | Light bridge         |
| 8 active months and 18 active weeks         | Artisan forge      | Blade workshop   | Plasma foundry       |
| 700 points                                  | Town fountain      | Bamboo fountain  | Hologram fountain    |
| 7 active months and 900 points              | Fishing village    | Fishing hamlet   | Freight harbor       |
| 1,400 points and 80 active days             | Hilltop castle     | Mountain keep    | Command station      |
| 40 active weeks in any 52 consecutive weeks | Sky dragon         | Jade dragon      | Mecha dragon         |
| 2,600 points                                | Valley airship     | Lantern airship  | Cargo zeppelin       |
| 24 active months and 1,400 points           | Lakeside academy   | Scroll archive   | Data archive         |
| 10 active calendar years                    | Ancient world tree | Ancient cherry   | Ancient network tree |

A construction site appears at 1,120 growth points and 64 active days, until the hilltop landmark is complete. The first home remains on the map. The archive occupies an island of its own. Upgrades retain the original achievement dates. Pins point to the currently visible form.

Full years have thirteen chapters of 28 days, with one or two extra days in the last chapter. Short calendars split observed days across up to thirteen nonempty chapters. Trophies earned within the displayed calendar can jump straight to their day. [Seasonal details](../src/world/season.ts) include a harvest after seven active days and lamps at an average of eight contributions per active day. Choosing night also lights the doorways.

### Changing themes

The [theme switcher](../src/ui/ThemeSwitch.tsx) updates the scene in place. It preserves the live record, active day, focus targets and animation phase. An explicit choice saves `commit-valley/theme` independently of calendar storage. A valid URL theme takes priority for that view. Importing a file selects its own theme without changing the saved preference.

[The scene](../src/render/scene.ts) uses the selected atlas, shadows, fields, lights and actors for both preview and export. Each replay checkpoint passes the same theme into the generator. Keep terrain, chapter order, placements and reward logic independent of presentation. See the [theme art guide](./theme-art.md) for sheet layouts and provenance.

The loader keeps each [picture](../src/render/picture.ts) in memory for the lifetime of the page. The map, SVG thumbnails and trophy notes reuse the same image. The six [skies](../src/render/skies.ts) load independently so an unavailable backdrop can be retried without disabling transparent exports. All image encoders ship with the page. After the artwork and fonts load, the open tab can change skins, import a record and export every format with the server disconnected.

## Review a change

```sh
npm run typecheck
npm test
npm run build
npm run format:check
npx playwright install chromium webkit
npm run test:browser
npm run preview
```

The browser suite uses the built bundle, an ephemeral loopback port, local art and simulated API responses. Rebuild after editing the source. The last command starts a separate server for checking the production bundle with live calendar requests.

1. **Start offline.** Open Newcomer, Weekend maker, Power coder and Old timer. Compare Garden keeper and Stargazer at exactly 1,500 contributions. Compare 20,000 contributions on one day with 52 Fridays. Switch themes at the same position. Compare the names, trophies and dates.
2. **Trace a date.** Pick the hilltop castle in Steady builder. The chapter containing July 29, 2025 runs from July 16 to August 12. Check hover, keyboard selection, Home, End, Escape, dialog focus restoration and touch. Follow a bridge pin from the collection.
3. **Walk the map.** Check doorway alignment and the contact between bridge piers and land in all three themes. The [foundation tests](../tests/footing.test.ts) cover narrow banks, obstructed lanes, outpost jetties and one-pixel channels. Try `1` at native pixels, `0` to reset, both bridge directions, minimum zoom on a small phone, a drag and a pinch. Review an entire 12-second loop, especially the bridge feet, turning sails, contact shadows, flags and flying rewards. See the [art guide](./art.md) before changing sprite geometry.
4. **Check failure and recovery.** Block a sprite sheet twice and retry. A failed sky image should leave transparent cutouts available. Check malformed input, a missing public handle, offline lookup and keyboard return to the last good village.
5. **Go online.** Load a public handle and check its source label. Add a previous year, including a leap year. Verify the distinct-date total, save JSON, load it through the picker without the network and compare the pixels. Only forget a test record.
6. **Try the downloads.** Preview all six files per theme in an image element with external requests blocked. Check 144 frames at 12 fps, the loop boundary and the first SVG frame with animation stripped. Evolution shows the completed world for 18 frames, replays real dates and returns to the final world for at least three seconds. A single checkpoint stays visible throughout. The optional ZIP should choose its finished still under reduced motion. Try the [README example](./example/README.md).

### Verification boundaries

The local review used Chromium and WebKit, emulated phone sizes and density, keyboard and touch input, anonymous GitHub lookup and offline image decoding. The GraphQL query and response adapter were exercised with GitHub CLI handling authentication separately. Bearer-token transport was checked with mocks. A personal token configured in Vite, physical mobile devices and animated playback on a signed-in GitHub profile still need separate verification.
