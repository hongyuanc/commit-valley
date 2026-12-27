# Working on Meadow

[Quick start](../README.md#grow-your-first-valley) · [Art direction](./art.md) · [README example](./example/README.md)

## Follow a calendar through the app

| Step      | Files                                                                                                           | What to preserve                                                                                                                                                                                      |
| --------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fetch     | [Server](../server/api.ts) and [GitHub adapters](../server/github.ts)                                           | Validate logins, share simultaneous lookups, time out after ten seconds and cache successful calendars only.                                                                                          |
| Normalize | [Calendar](../src/data/calendar.ts) and [examples](../src/data/examples.ts)                                     | Match counts to UTC date keys, sort them and reject gaps, duplicates and invalid counts. Keep the most recent 365 entries.                                                                            |
| Grow      | [Model](../src/world/model.ts), [generator](../src/world/generate.ts) and [placement](../src/world/woodland.ts) | A stable seed from the lowercase username, Meadow and the generation version sets the region. Activity shapes the settlement. Check the land, water, road and crop boundaries before placing scenery. |
| Draw      | [Atlas](../src/art/atlas.ts), [scene](../src/render/scene.ts) and [animation](../src/render/ambient.ts)         | Draw at native resolution and scale with nearest-neighbor sampling. A given time must produce the same pose in the viewer and downloads.                                                              |
| Explore   | [Viewer](../src/ui/WorldView.tsx) and [landmarks](../src/ui/Landmark.tsx)                                       | Project button positions with the camera. Keep each landmark reachable by keyboard and touch.                                                                                                         |
| Export    | [Formats](../src/export/format.ts), [GIF](../src/export/gif.ts) and [SVG](../src/export/svg.ts)                 | Share the live scene, include the full island, and keep output self-contained.                                                                                                                        |

### Local calendar endpoint

The browser requests `GET /api/calendar?username=octocat` from the local Vite server. The response contains `login` and `days`. Every day has a `date` in `YYYY-MM-DD` form and an integer `count`. Successful results live only in the server’s in-memory cache. Restarting the server clears it.

By default, the server reads the public calendar markup in English. It matches table cells to their accessible tooltip labels by ID because the source groups dates by weekday. An incomplete response produces an error. A valid year of zeros grows woodland and ruins.

The optional `COMMIT_VALLEY_GITHUB_TOKEN` setting switches the server to GitHub GraphQL. The query asks only for dates and counts. The token’s access may affect the calendar you see, and the two sources can place contributions on different dates. Keep the app local and check which activity is visible before sharing an export. The app never reads your GitHub CLI credentials.

| HTTP status | Meaning in the local app                               |
| ----------- | ------------------------------------------------------ |
| 400 or 405  | Invalid handle or unsupported method                   |
| 404         | No public profile found                                |
| 429         | GitHub limited or refused the request                  |
| 502         | Network failure, upstream error or incomplete calendar |
| 503         | GitHub rejected the server credential                  |
| 504         | Calendar lookup timed out                              |

## Browser review

Run `npm test`, `npm run format:check` and `npm run build`. The tests use local fixtures and mocked upstream responses. Start `npm run preview` to exercise the production bundle with the API.

1. **Start offline.** Use the example selector without contacting GitHub. Check the treehouse, chapel, two castles and observatory. Switch back to Steady builder and confirm 1,386 contributions, 251 active days and a 26-day streak.
2. **Inspect the map.** Zoom in on the bridge, the pond and the mill. Follow one villager for a full 12-second loop. Look for clipped props, blurred pixels, jumps, gliding feet or a foreground tree that hides a building.
3. **Read the dates.** Open the castle. Check August 13 through September 9, 2025 and the total of 128. Hover, tap and drag across the strip, including the ends. Use Tab, Enter, arrow keys, Home, End and Escape. Confirm the focus returns to the selected landmark.
4. **Change devices.** Try portrait and landscape layouts, a narrow phone, pinch zoom, dragging and Reset view. Enable reduced motion. The scene should stop and Export should default to PNG.
5. **Go online.** Generate a public handle and check the GitHub label. Reload its `?user=` link and compare the totals. Try a malformed handle, a missing profile and a failed request. The last good valley should stay visible.
6. **Take it home.** Zoom in, export all three formats and preview each file in an image element. Compare the full island with the viewer. The two animations have 144 frames over 12 seconds. Check the SVG with animation disabled too. Paste the copied Markdown into a README beside the downloaded file and preview it.

### Prototype verification

The local review covered Chromium and WebKit, emulated phone layouts, real anonymous lookups, keyboard and touch input, and the exported files. All five example SVG timelines were checked against the renderer. The example README and its three image files were checked through GitHub’s API.

The GraphQL query was exercised through an authenticated GitHub CLI session. The app’s bearer-token transport was tested with mock responses. Physical phones, a personal token configured in Vite and animated playback in a signed-in GitHub profile remain to be checked. A host embedding an SVG may handle motion preferences differently from a browser opening the file directly. Use PNG when a still is essential.
