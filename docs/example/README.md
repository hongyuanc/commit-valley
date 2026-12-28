# A valley in a README

The six Meadow examples below are unmodified downloads of **Steady builder**, a fictional calendar. The **Evolution** ZIP opens on the finished village. The animation then jumps back to the first campsite. Readers who prefer reduced motion keep the finished view.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./commit-valley-evolution-still.png">
  <img src="./commit-valley-evolution.gif" alt="Fictional example · Larkbrook, a pixel valley in Meadow · 1,386 GitHub contributions across 251 active days · Growth replay">
</picture>

Fictional example · After 40 active weeks on GitHub, a sky dragon moved into Larkbrook on Oct 6, 2025.

[Grow yours with Commit Valley](https://commit-valley.vercel.app/?grow=1)

## Use this in a profile

For automatic updates, [open Commit Valley](https://commit-valley.vercel.app/?grow=1), enter your GitHub username and choose **Generate**. Open **Export** and choose **Copy live Markdown**. Paste the snippet into your profile README once. [See how the live image refreshes](../../README.md#keep-it-up-to-date).

To keep a snapshot like the one above, follow these steps.

1. [Open Commit Valley](https://commit-valley.vercel.app/?grow=1) or [run it locally](../../README.md#run-locally). Look up your username and add any earlier years you want to include.
2. Choose **Export → Download files → Evolution**. The default image shows your handle, contributions, active days, crest and village name. Open **Personalize your valley** for optional changes. Enable **Include a still for reduced motion (ZIP)**, then download and open the archive.
3. Put both images beside your `README.md`. Paste the contents of `embed.md` into the README. Commit your images and README together.

```markdown
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./commit-valley-evolution-still.png">
  <img src="./commit-valley-evolution.gif" alt="Fictional example · Larkbrook, a pixel valley in Meadow · 1,386 GitHub contributions across 251 active days · Growth replay">
</picture>

Fictional example · After 40 active weeks on GitHub, a sky dragon moved into Larkbrook on Oct 6, 2025.

[Grow yours with Commit Valley](https://github.com/hongyuanc/commit-valley#grow-your-first-valley)
```

The images work offline. The setup link requires repository access until you [configure a generator address](../development.md#generator-address). To refresh the picture, export again or use the [local refresh command](../development.md#refresh-from-the-command-line). If you move the images into a folder, update both relative paths. The shorter snippets below have **Include a personal caption and link** turned off.

## Pure World

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./commit-valley.png">
  <img src="./commit-valley.gif" alt="My Commit Valley">
</picture>

The [GIF](./commit-valley.gif) runs for 12 seconds at 1280 × 720. The [transparent PNG](./commit-valley.png) captures the complete scene at 1680 × 906. If you only want one image, use the Markdown copied by the app.

```markdown
![My Commit Valley](./commit-valley.gif)
```

<details>
<summary>See the transparent cutout</summary>

![My Commit Valley](./commit-valley.png)

```markdown
![My Commit Valley](./commit-valley.png)
```

</details>

<details>
<summary>Try the animated SVG</summary>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./commit-valley.png">
  <img src="./commit-valley.svg" alt="My Commit Valley">
</picture>

```markdown
![My Commit Valley](./commit-valley.svg)
```

The [1120 × 604 SVG](./commit-valley.svg) uses colored paths and discrete animation. It contains no scripts, fonts, embedded bitmaps or external resources. A complete first frame remains visible when animation is unavailable. GitHub describes limitations in its [file viewer](https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files). For readers who prefer reduced motion, use the paired embed. Standalone SVG and SVG inside an image element can behave differently.

</details>

## Adventurer Card

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./commit-valley-card.png">
  <img src="./commit-valley-card.gif" alt="My Commit Valley adventurer card">
</picture>

[GIF](./commit-valley-card.gif) · [PNG](./commit-valley-card.png) · 1280 × 960

```markdown
![My Commit Valley adventurer card](./commit-valley-card.png)
```

Watch the jade dragon in the [animated Sakura card](./commit-valley-sakura-card.gif) or compare the stills for [Sakura](./commit-valley-sakura-card.png) and [Neon](./commit-valley-neon-card.png). Their 19 discovery dates and 2,469 growth points match Meadow. The theme in the filename keeps the three downloads separate.

The card includes the handle, world name and statistics. Check them before posting. The replay at the top of this page is [1280 × 768](./commit-valley-evolution.gif). The [finished village](./commit-valley-evolution-still.png) has the same dimensions.
