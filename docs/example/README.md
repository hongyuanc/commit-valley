# A valley in a README

These are three unmodified downloads of the **Steady builder** example. All three live beside this file, just as they would in a profile repository. The image below uses the exact Markdown from **Export → GIF → Copy Markdown**.

![My Commit Valley](./commit-valley.gif)

```markdown
![My Commit Valley](./commit-valley.gif)
```

## Try your own

1. [Start Commit Valley locally](../../README.md) and generate a world.
2. Choose **Export**, download the GIF, and copy the Markdown.
3. Put `commit-valley.gif` beside the destination `README.md`. Paste the Markdown and preview it. Commit both files together.

If your browser adds a number to the filename, rename it or update the path. A new download with the same name will refresh the picture after you commit it. The file is a snapshot. It requires no app, token or image service to display.

<details>
<summary>Compare the transparent PNG</summary>

![My Commit Valley](./commit-valley.png)

```markdown
![My Commit Valley](./commit-valley.png)
```

Choose PNG for a guaranteed still. It captures the full valley even when you are zoomed in.

</details>

<details>
<summary>Compare the self-contained SVG</summary>

![My Commit Valley](./commit-valley.svg)

```markdown
![My Commit Valley](./commit-valley.svg)
```

Open the [SVG file](./commit-valley.svg) directly in a modern browser to see the stepped animation. Its PNG layers are embedded in the file. It uses no scripts, network requests or fonts. The first frame is visible without animation support.

GitHub documents limits on SVG animation in its [file viewer](https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files). Markdown viewers can also treat SVG styles and embedded images differently. Use GIF when motion matters on GitHub.

</details>
