# Working on Commit Valley

## Product

A local, one-page toy for growing a village from GitHub contributions. The first paint should already be a little place worth exploring. Keep the path from username to a README image short. Show the provenance of every calendar. A quiet year deserves a beautiful home too.

## Development

- Use Node 22.13+ and `npm ci`. Start Vite with `npm run dev`. Keep the local server on loopback.
- Run `npm run typecheck`, `npm test`, `npm run build` and `npm run format:check` before handing off changes. Use `npm run preview` to exercise the production bundle and the local API together.
- Keep data retrieval on the server. Return only dates and counts plus the public handle. Never put a credential in a VITE_ variable, log, browser bundle, screenshot, URL or fixture.
- Keep calendar normalization and world generation pure. Use UTC date keys, stable ordering, a named seed and explicit generator version. Changing the simulation must never depend on frame timing, the viewport or global randomness.
- Share the same scene and pixels across preview and export. A calendar snapshot must remain reproducible offline. Keep downloaded assets self-contained and usable at rest.
- Keep generated QA images, experiments and local caches in `output/`. Only check in curated examples, artwork used by the app, source, tests and documentation. Work in small, reviewable commits.

## Art direction

Meadow is a warm morning in a small medieval valley. Use an elevated isometric camera, 2:1 ground diagonals, golden light from the upper left and cooler shadows on the right. Give roofs and trees strong, distinct silhouettes. Keep dark outlines chromatic. Use crisp native pixels, coordinated color ramps and nearest-neighbor sampling.

Frame one focal landmark with smaller neighborhoods. Compose farm edges, clusters of woodland, water and winding paths around it. Leave room to walk between buildings. Place shadows at the foot of objects and sort by ground contact. Avoid visible contribution grids, identical rows, uniform noise, anonymous cubes or borrowed game assets.

Review changes in a running browser at phone and desktop sizes. Compare examples across activity levels, zoom in for seams, inspect overlaps and check a full animation loop. Test reduced motion, keyboard navigation and a downloaded image in an actual image element. Check Meadow, Sakura and Neon with the same calendar. A skin change must keep all sites, growth, trophy dates and selected chapters intact.
