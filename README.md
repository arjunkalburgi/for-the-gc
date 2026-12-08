# Arjun's Reading Room aka For the Group Chat

My goal in ~2025~ 2027 (😅) is to write more and after a few months of writing in Notion, I want a better space for irl and internet friends to interact with my writing.

## Redeploy

To redeploy the site manually, open [Redeploy the site](https://github.com/arjunkalburgi/reading-room/actions/workflows/auto-deploy.yml), select the `main` branch, and click **Run workflow**.

## Interactive posts

A Notion post can embed an interactive component. Add a code block containing exactly `interactive: <name>`
(for example `interactive: outfit-lab`). The renderer swaps it for the matching component registered in
`components/interactive/registry.tsx`. An unknown name renders a visible "isn't available" note instead of failing the build.

To add one: build it in `components/interactive/<name>/`, register it, then reference it from Notion.

## Testing without Notion

`npm run fixtures` writes sample data to `data/` (gitignored). Then `npm run dev`, or `npx next build` for a static export
(`npm run build` re-runs the Notion sync first).

## Branch previews

Every push to a branch other than `main` builds with real Notion content and publishes to
`https://arjunkalburgi.com/for-the-gc/preview/<branch>/<post-slug>/` (branch name lowercased, non-alphanumerics become `-`).
Deleting the branch removes the preview. Previews are `noindex`, but anyone with the link can open them.
Only posts with **Published** checked are synced, so a draft must have Published on to show up in a preview (use **Unlisted** to keep it off the index).

Pages must be set to "Deploy from a branch: `gh-pages` / (root)" for this to work.
