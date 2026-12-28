# Commit Valley

**[Open the web app](https://commit-valley.vercel.app/?grow=1)** · [Live demo](https://commit-valley.vercel.app/?example=steady) · [Run locally](#run-locally)

Turn your GitHub contributions into a pixel-art village that updates automatically in your README.

Replace `octocat` with your username and paste this line into `README.md` once.

```markdown
![My Commit Valley](https://commit-valley.vercel.app/api/valley?username=octocat)
```

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./docs/example/commit-valley-evolution-still.png">
  <img src="./docs/example/commit-valley-evolution.gif" alt="A campsite grows into a pixel-art village with a mill, a waterfall and a hilltop castle.">
</picture>

_Meadow replay of the fictional Steady builder calendar. [See more examples](./docs/example/README.md)_

## Grow your first valley

1. [Enter your GitHub username](https://commit-valley.vercel.app/?grow=1) and select **Generate**.
2. Pick a [landscape](./docs/guide.md#four-landscapes) and theme, then open **Export → Live README**.
3. Select **Copy live Markdown** and paste it into your profile README.

## Keep it up to date

The image follows your last 365 days of public GitHub activity. The first view after an hour refreshes it. GitHub may cache it longer.

Live GIFs play at **12 FPS**. Choose **6 FPS** for a smaller file or **Still PNG** for a static image.

[Customize the live URL](./docs/guide.md#live-readme-options) · [Save a snapshot](./docs/guide.md#keep-a-snapshot)

## Run locally

Requires Node.js 22.13 or newer.

```sh
npm ci
npm run dev
```

[Open locally](http://127.0.0.1:5173/?grow=1) · [Village guide](./docs/guide.md) · [Development](./docs/development.md) · [Roadmap](./ROADMAP.md)
