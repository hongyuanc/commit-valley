# Commit Valley

**Grow a little world, one commit at a time.**

Turn a year of GitHub contributions into a living pixel-art village. Follow a villager across the mill bridge, find the stretch of work that built the castle, then take the whole valley home to your README.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./docs/example/commit-valley.png">
  <img src="./docs/example/commit-valley.gif" alt="A hilltop castle above a village, a spinning windmill, a duck pond and a river tumbling over the edge of a floating meadow">
</picture>

**Steady builder** · 1,386 contributions · 251 active days · 26-day streak

[Desktop](./docs/images/viewer.png) · [Phone](./docs/images/mobile.png) · [Try the README example](./docs/example/README.md) · [Making the artwork](./docs/art.md)

## Grow your first valley

Use Node.js 22.13 or newer and npm. Run these commands from the project root.

```sh
npm ci
npm run dev
```

Open [127.0.0.1:5173](http://127.0.0.1:5173/) or the address Vite prints. The example is ready as soon as the page opens.

1. **Select the castle.** Move along the green strip to see the contribution count for each day.
2. **Make it yours.** Enter a public GitHub username and choose **Generate**. Or open **Steady builder** at the bottom to switch between five fictional calendars. All five work locally without internet access or credentials once the dependencies are installed.
3. **Explore.** Drag to pan, scroll or pinch to zoom, and use **Focus view** for an unobstructed look around. With the map focused, use arrow keys to pan, `+` and `-` to zoom and `0` to reset. Tab to a landmark, press Enter, then Tab to explore its days with the arrow keys.
4. **Export** the full scene as an animation or a still. The app starts paused and defaults to PNG when your device requests reduced motion.

## A year in Meadow

These screenshots come from the four other built-in examples. The names open each one on the default local server.

| [Newcomer](http://127.0.0.1:5173/?example=new)                                                        | [Casual coder](http://127.0.0.1:5173/?example=casual)                                  |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| ![A treehouse, a small crop of wheat and sheep in open pasture](./docs/images/new.png)                | ![A chapel, windmill and cottages along a path by the river](./docs/images/casual.png) |
| **7 contributions** over 4 days. A treehouse watches over the flock.                                  | **163 contributions** over 50 days. A little farming village gathers around a chapel.  |
| **[Power coder](http://127.0.0.1:5173/?example=busy)**                                                | **[Sprint wizard](http://127.0.0.1:5173/?example=bursts)**                             |
| ![A fortified settlement with teal rooftops, planted fields and busy streets](./docs/images/busy.png) | ![An observatory looks out over golden woodland and a lake](./docs/images/bursts.png)  |
| **6,562 contributions** over 360 days. Broad roads link the castle, market and workshops.             | **1,427 contributions** over 49 days. A telescope peeks above the trees.               |

### What grows where

The generator uses the latest **365 days** in the calendar GitHub returns. It counts contributions, including activity beyond commits. Each username sets the shape of the land, the course of the river and a local color palette. The same username, dated counts, theme and generator version reproduce the same world.

- **Each day** scatters grass or flowers near its landmark. A quiet year leaves more room for woodland and grazing sheep. A long break widens the pond.
- **Thirteen stretches of time** each get a landmark. Twelve span four weeks and the last includes one extra day. The busiest stretch gets the hilltop. Others help choose what grows along the roads.
- **Streaks and bursts** tell different stories. A 20-day streak widens the main road. A burst of 35 or more contributions in one day can reveal an observatory in a year with fewer than 100 active days.
- **The hilltop** can hold old ruins, a treehouse, a chapel, a guild hall, an observatory or a castle. A castle takes at least 1,000 contributions across at least 110 active days.

Compare [Steady builder](http://127.0.0.1:5173/?example=steady) with [Sprint wizard](http://127.0.0.1:5173/?example=bursts). The year with the observatory has 41 more contributions spread across 202 fewer active days.

## Put a valley in your GitHub README

Choose **Export → GIF → Download GIF**, then **Copy Markdown**. Place `commit-valley.gif` beside your `README.md`, paste this line and commit both files together.

```markdown
![My Commit Valley](./commit-valley.gif)
```

GitHub resolves [relative image paths](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) from the README. See the [working example](./docs/example/README.md) for all three formats.

| Download                                | Dimensions | Best for                                                                           |
| --------------------------------------- | ---------- | ---------------------------------------------------------------------------------- |
| [GIF](./docs/example/commit-valley.gif) | 1280 × 720 | An animated README with the morning sky and a 12-second loop                       |
| [PNG](./docs/example/commit-valley.png) | 1680 × 906 | A transparent still of the first frame                                             |
| [SVG](./docs/example/commit-valley.svg) | 1120 × 604 | Transparent, scalable pixel art with native stepped animation and a still fallback |

The browser renders the entire valley at export time, regardless of your zoom. Each file is a self-contained snapshot. Replace it and commit again to update your picture. GitHub's [file viewer](https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files) has limits on SVG animation. Use GIF for motion on GitHub or PNG for a guaranteed still.

## Local development

React and TypeScript handle interaction. A small Vite plugin reads calendars. A seeded generator builds the world, and one Canvas renderer draws both the live view and the frames for every export.

```sh
npm test
npm run format:check
npm run build
npm run preview
```

The build includes type checking. Use `npm run typecheck` to run it separately. Both local servers provide `GET /api/calendar?username=octocat`. Serving `dist/` alone only provides the client.

### GitHub access and limits

- **Public mode** needs no token. The server reads GitHub’s public contribution calendar. GitHub can change the page markup, limit requests or withhold activity. Failed lookups leave your last world in view.
- **Optional GraphQL mode** uses the [contribution calendar API](https://docs.github.com/en/graphql/reference/users). Set `COMMIT_VALLEY_GITHUB_TOKEN` in an ignored `.env.local` file and restart Vite. Keep the token server-side and the server on loopback. Never use a `VITE_` prefix. Visibility and daily counts may differ between sources.
- The local server keeps up to 128 successful results in memory for 15 minutes. It returns the username, dates and counts. There is no database, visitor login, hosted image URL or automatic refresh.

See the [development guide](./docs/development.md) for the code layout and browser checks, and [AGENTS.md](./AGENTS.md) for project conventions.

## Next in the valley

Meadow is the first and only theme. The next ideas are an opt-in way to refresh a README image, a view of earlier years and more regional landmarks. [Follow the roadmap](./ROADMAP.md).
