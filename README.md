# Commit Valley

**[Open the web app](https://commit-valley.vercel.app/?grow=1)** · [Live demo](https://commit-valley.vercel.app/?example=steady) · [Archipelago](#visit-a-year) · [Landscapes](#four-landscapes) · [Growth points](#how-growth-points-work) · [Run locally](#run-locally)

Commit Valley turns your GitHub contribution calendar into a pixel-art village that updates automatically in your README. Five active days build your first cottage. Three active weeks earn you a wooden bridge.

Replace `octocat` with your username and paste this line into `README.md` once.

```markdown
![My Commit Valley](https://commit-valley.vercel.app/api/valley?username=octocat)
```

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./docs/example/commit-valley-evolution-still.png">
  <img src="./docs/example/commit-valley-evolution.gif" alt="A campsite grows into a pixel-art village with a mill, a waterfall and a hilltop castle.">
</picture>

_Larkbrook grew from 1,386 contributions across 251 active days in the fictional [Steady builder](https://commit-valley.vercel.app/?example=steady&theme=meadow&biome=vale) calendar._

## Grow your first valley

1. [Enter your GitHub username](https://commit-valley.vercel.app/?grow=1) and select **Generate**.
2. Pick a [landscape](#four-landscapes) and theme, then open **Export → Live README**.
3. Select **Copy live Markdown** and paste it into your profile README.

In the app, select a roof to see the dates behind it. Open **Chronicle** to replay your village’s growth or find out what you’ll unlock next.

## Visit a year

Generate opens this year’s island. Select **Archipelago** beside the themes to revisit a saved year or add an earlier one from GitHub. Each island has its own landscape, buildings, achievements and replay. Try the [ten-year example](https://commit-valley.vercel.app/?example=legacy&year=2024&islands=1).

Choose **All years** for a village built from your entire saved record. **Chronicle → History → Save a copy** backs up the whole collection as a JSON file.

**Live README** defaults to the last 365 days, even when you’re visiting an older island. Select the year in Export to pin that island instead.

## Four landscapes

Your username and the island’s year determine where you start. Switching landscapes changes the terrain, buildings and local trades while keeping your streets and achievements.

![The same Steady builder village among Green Vale’s trees, Amber Dunes’ sandstone cliffs, Frostpine’s snowy peaks and Glowcap Grove’s giant mushrooms.](./docs/images/landscapes.png)

Look for the cottage just left of the pond in [Green Vale](https://commit-valley.vercel.app/?example=steady&theme=meadow&biome=vale). At 1,000 growth points, that same plot becomes a glassworks in [Amber Dunes](https://commit-valley.vercel.app/?example=steady&theme=meadow&biome=dunes), a sled workshop in [Frostpine](https://commit-valley.vercel.app/?example=steady&theme=meadow&biome=frost) or a lantern workshop in [Glowcap Grove](https://commit-valley.vercel.app/?example=steady&theme=meadow&biome=glow).

You can pair any landscape with [Meadow, Sakura or Neon](./docs/guide.md#one-world-in-three-themes).

## How growth points work

52 contributions in one day earn **10 points**. In the [Every Friday example](https://commit-valley.vercel.app/?example=weekly), the same 52 contributions spread over a year earn **990 points** and build an island township with a fishing village.

- **Daily** — Your first contribution earns 5 points. You earn one more at 2, 4, 8, 16 and 31 contributions, up to 10 points per day.
- **Weekly** — Each active week after the first adds 10 points. Weeks start on Monday.
- **Monthly** — Each active month after the first adds 20 points.

All dates use UTC. Breaks carry no penalty.

### What you unlock

| Points | Stage              | What opens up              |
| -----: | ------------------ | -------------------------- |
|      0 | Homestead          | A hillside camp            |
|     75 | Hamlet             | A garden island            |
|    300 | Village            | A market                   |
|    700 | Township           | A fountain and paved roads |
|  1,400 | Flourishing Valley | A hilltop plot             |
|  2,600 | Grand Valley       | An airship                 |

When the market opens, your activity so far determines one of [six layouts](./docs/guide.md#same-handle-same-total-six-worlds). Weekend projects can grow into a forest sanctuary. Regular Friday releases can build an island colony.

Some landmarks have [their own milestones](./docs/guide.md#growth-follows-your-calendar). The hilltop castle needs 1,400 points **and** 80 active days. A sky dragon visits after 40 active weeks in any 52-week stretch.

## Keep it up to date

By default the live image follows your last **365 days** of public GitHub activity. Totals can drop as older days leave that window. The first view after an hour refreshes the image. GitHub may cache it longer.

Live GIFs play at **12 FPS**. Choose **6 FPS** for a smaller file or **Still PNG** for automatic updates without animation.

[Customize the live URL](./docs/guide.md#live-readme-options) · [Save a snapshot](./docs/guide.md#keep-a-snapshot) · [Download examples](./docs/example/README.md)

## Run locally

Requires Node.js 22.13 or newer.

```sh
npm ci
npm run dev
```

[Open locally](http://127.0.0.1:5173/?grow=1) · [Village guide](./docs/guide.md) · [Development](./docs/development.md) · [Roadmap](./ROADMAP.md)
