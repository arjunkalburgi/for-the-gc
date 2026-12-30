# Working in this repo

Next.js static export (GitHub Pages). Post content is synced from a Notion database at build time (`notion_sync/sync.mjs` writes `data/`, which is gitignored). See `README.md` for the full explanation of each section below.

## Interactive posts

- A Notion code block whose entire text is `interactive: <key>` renders a React component from `components/interactive/registry.tsx`. The registry is the source of truth for available keys; read it rather than assuming.
- An unknown key renders a visible "isn't available" note instead of breaking the build.
- To add one: create `components/interactive/<key>/`, register it in `registry.tsx` with `next/dynamic`, then test it in a fixture post.
- Scope all CSS under a unique root class with a prefix (the outfit lab uses `.outfit-lab` and `ol-`). The post styles set global `:root` variables, so never rely on or override them from a component.
- Make components responsive to the post column, not the viewport (the outfit lab uses container queries).

## Testing without Notion

- `npm run fixtures` writes `data/index.json` and sample posts, including an unlisted one for each interactive component.
- Then run `npx next build` (not `npm run build`, which re-runs the Notion sync and needs the API key).
- Serve `out/` locally and check at phone width (about 390px) as well as desktop.

## Branch previews

- Pushing any branch other than `main` or `gh-pages` builds it under `/for-the-gc/preview/<branch-slug>/` and deploys to the `gh-pages` branch (`.github/workflows/preview.yml`).
- Deleting the branch removes the preview (`preview-cleanup.yml` runs from the default branch).
- Production deploys to the `gh-pages` root and excludes `preview/`. GitHub Pages must be set to "Deploy from a branch: gh-pages / (root)".
- A preview only includes posts that are Published in Notion. For a draft that should build but isn't ready, tick Published + Unlisted in Notion and re-run the build. Don't add code that pulls in unpublished posts.
- The preview link is `https://arjunkalburgi.com/for-the-gc/preview/<branch-slug>/<post-slug>/`.

## Writing posts

Posts are written in Notion, not in this repo, following the writing style guide in the Claude project. Do not invent facts in post content.
