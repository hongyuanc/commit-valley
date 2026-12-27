# Working on Meadow

## Run the app

Use Node.js 22.13 or later. Keep both Vite servers bound to loopback. A fresh checkout needs `npm ci`. Start the development server with `npm run dev`. Its default address is [127.0.0.1:5173](http://127.0.0.1:5173/).

The app opens on a fictional world. `?example=market` opens the town with a castle under construction. `?user=octocat` requests the public activity graph for that handle. Links refer to the local instance. A saved history belongs to one browser origin, so the development and preview servers have separate stores.

## Follow a calendar

| Step      | Entry points                                                                                                                   | Contract                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Retrieve  | [Local API](../server/api.ts) and [GitHub adapters](../server/github.ts)                                                       | Validate the handle and year, fetch on the server, return only the lowercase handle and daily values.         |
| Normalize | [Calendar](../src/data/calendar.ts) and [fixtures](../src/data/examples.ts)                                                    | Sort UTC date keys. Reject impossible dates, gaps, duplicates and invalid counts within one requested window. |
| Remember  | [History](../src/data/history.ts) and [records](../src/data/books.ts)                                                          | Keep the most recent 365-day snapshot and the highest observed count for each recorded date.                  |
| Grow      | [Progression](../src/world/progression.ts), [generator](../src/world/generate.ts) and [regions](../src/world/regions.ts)       | Derive reward dates, stage, land, routes and villages from stable inputs.                                     |
| Paint     | [Artwork](../src/art/atlas.ts), [scene](../src/render/scene.ts) and [ambient motion](../src/render/ambient.ts)                 | Draw at 560 × 302 with integer pixel coordinates. Derive poses from the explicit time in the loop.            |
| Explore   | [Viewer](../src/ui/WorldView.tsx), [targets](../src/ui/targets.ts) and [Chronicle](../src/ui/Chronicle.tsx)                    | Keep each site's picture, date, keyboard target and pointer position together.                                |
| Replay    | [Evolution](../src/world/evolution.ts), [timeline](../src/export/timeline.ts) and [film](../src/export/film.ts)                | Pick actual dates, preserve expansions and end on the current village.                                        |
| Export    | [Formats](../src/export/format.ts), [GIF](../src/export/gif.ts), [PNG](../src/export/image.ts) and [SVG](../src/export/svg.ts) | Reuse the preview scene, include the full land and keep every file self-contained.                            |

### Local calendar endpoint

`GET /api/calendar?username=octocat` returns a JSON object with `login` and `days`. Each day has a `date` in `YYYY-MM-DD` form and a nonnegative integer `count`. The rolling request returns 365 complete entries through the latest available day. Add `&year=2024` to get the complete year with leap day. A year must be a single four-digit value between 2008 and the last completed UTC year.

The server merges concurrent requests for the same handle and window. It caches at most 128 successful responses for 15 minutes in memory, sets `Cache-Control: no-store` on the reply and times out upstream calls after ten seconds. A restart clears the server cache. Browser records persist separately.

The default adapter reads English public graph markup. It pairs day cells with accessible tooltip labels by ID because days in the source table are grouped by weekday. An incomplete response raises an error. A valid all-zero calendar still produces a small landscape.

With `COMMIT_VALLEY_GITHUB_TOKEN` set in an ignored `.env.local`, the Vite server uses the [GitHub GraphQL contribution calendar](https://docs.github.com/en/graphql/reference/users). It requests dates and counts only. Keep the credential server-side and never use a `VITE_` prefix. Neither CLI authentication nor browser sessions are read by the app. Visibility and dates can differ between providers. Check which activity is visible before sharing an export.

| Status     | Meaning                                                |
| ---------- | ------------------------------------------------------ |
| 400 or 405 | Invalid handle or unsupported method                   |
| 404        | No profile found                                       |
| 422        | Malformed, duplicate, current or out-of-range year     |
| 429        | GitHub limited or refused the request                  |
| 502        | Network failure, upstream error or incomplete calendar |
| 503        | GitHub rejected the server credential                  |
| 504        | Calendar lookup timed out                              |

### A record and a season

The record can span disjoint years. Merging by maximum makes refreshing idempotent and preserves rewards if a date leaves the rolling window. A missing date breaks a streak. The record can include work later removed from a public calendar. The History tab shows both totals and offers removal. When storage is blocked, the current tab keeps a temporary record and offers a file backup.

A saved `commit-valley/1` JSON file carries `generator`, `login`, `calendar` and `record`. Each sequence consists of runs of the form `[firstDate, counts]`. Keep runs chronological and start a new run after a gap. The loader checks the handle, bounds, year length and chronology, then merges the current calendar into the archive. The file preserves the inputs. The installed renderer interprets them, so keep an exported image to preserve a specific revision of the artwork. Importing a file cannot change a live GitHub record.

### Generation and rewards

Meadow uses [generator version 4](../src/world/version.ts). The geographic seed is a hash of `meadow:2:` and the lowercase handle. The second-generation geography stays stable across later revisions. The complete fingerprint also includes generation version, recorded dates, recent dates and counts. Keep calendar processing and world generation independent of the camera, locale, global randomness and frame duration.

At 0, 25, 100, 500, 1,000 and 2,500 contributions, the territory becomes a Homestead, Settlement, Village, Town, Kingdom and Empire respectively. The following requirements are evaluated against the record. Dates mark first attainment.

| Activity            | Rewards                                                                                                                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Total contributions | 1 campsite, 10 cottage, 25 kitchen garden, 100 market stall, 250 blacksmith, 500 town fountain, 1,000 fortified harbor, 2,500 royal airship, 5,000 imperial citadel                |
| Active days         | 7 wheat farm, 30 sheep pasture, 50 windmill                                                                                                                                        |
| Longest streak      | 7 wooden bridge, 14 watchtower, 30 grand stone bridge, 100 sky dragon                                                                                                              |
| Concentrated work   | 50 in a day for an observatory. 250 total and ten days with at least ten each for the grand forge.                                                                                 |
| Sustained work      | Six Monday-based UTC weeks with at least three active days each for an apple orchard. Six active months for a guild quarter. Ten active calendar years for the ancient world tree. |
| Hilltop castle      | 1,000 total and 100 active days. Scaffolding appears from 800 total and 80 active days while the goal is unfinished, unless a citadel already stands.                              |

Upgrades keep earlier achievement dates. The collection directs a player to the current visible form when a pin is available. Thirteen recent chapters of 28 days, with one extra day in the last chapter, supply the date strips. Earned dates and pins connect the long record to these recent landmarks. [Seasonal details](../src/world/season.ts) include the harvest at seven active days and brass lanterns at an average of eight contributions per active day.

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

1. **Start offline.** Open Newcomer, Weekend maker, Power coder and Old timer. Compare Garden keeper and Stargazer at exactly 1,500 contributions. Check that their different streaks affect the bridges.
2. **Trace a date.** Pick the hilltop castle in Steady builder. The chapter containing September 24, 2025 runs from September 10 to October 7. Check hover, keyboard selection, Home, End, Escape, dialog focus restoration and touch. Follow a bridge pin from the collection.
3. **Walk the map.** Try `1` at native pixels, `0` to reset, both bridge directions, minimum zoom on a small phone, a drag and a pinch. Review an entire 12-second loop, especially the bridge feet, turning sails, contact shadows, flags and flying rewards. See the [art guide](./art.md) before changing sprite geometry.
4. **Check failure and recovery.** Block a sprite sheet twice and retry. A failed sky image should leave transparent cutouts available. Check malformed input, a missing public handle, offline lookup and keyboard return to the last good village.
5. **Go online.** Load a public handle and check its source label. Add a previous year, including a leap year. Verify the distinct-date total, save JSON, load it through the picker without the network and compare the pixels. Only forget a test record.
6. **Try the downloads.** Preview all six files in an image element with external requests blocked. Check 144 frames at 12 fps, the loop boundary, the first SVG frame with animation stripped and the last completed Evolution checkpoint. The optional ZIP should choose its still under reduced motion. Try the [README example](./example/README.md).

### Verification boundaries

The local review used Chromium and WebKit, emulated phone sizes and density, keyboard and touch input, anonymous GitHub lookup and offline image decoding. The GraphQL query and response adapter were exercised with GitHub CLI handling authentication separately. Bearer-token transport was checked with mocks. A personal token configured in Vite, physical mobile devices and animated playback on a signed-in GitHub profile still need separate verification.
