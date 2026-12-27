# A valley in a README

The six Meadow examples below are unmodified downloads of **Steady builder**, a fictional calendar. The replay below uses the **Evolution** ZIP option. A browser with reduced motion enabled can show the finished village immediately.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./commit-valley-evolution-still.png">
  <img src="./commit-valley-evolution.gif" alt="How my Commit Valley grew">
</picture>

## Use this in a profile

1. [Run Commit Valley locally](../../README.md), look up your username and add any earlier years you want to include.
2. Choose **Export → Evolution → Include a still for reduced motion (ZIP)**. Download and open the archive.
3. Put both images beside your `README.md`. Paste the contents of `embed.md` into the README. Commit your images and README together.

```html
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./commit-valley-evolution-still.png" />
  <img src="./commit-valley-evolution.gif" alt="How my Commit Valley grew" />
</picture>
```

These files work without a server. To refresh the picture, replace the files with new downloads under the same names. If you move the images into a folder, update both relative paths.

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

Try the same calendar as a [Sakura card](./commit-valley-sakura-card.png) or [Neon card](./commit-valley-neon-card.png). Their 19 discovery dates and 2,469 growth points match Meadow. The theme in the filename keeps the three downloads separate.

The card includes the handle, world name and statistics. Check them before posting. The replay at the top of this page is [1280 × 768](./commit-valley-evolution.gif). The [finished village](./commit-valley-evolution-still.png) has the same dimensions.
