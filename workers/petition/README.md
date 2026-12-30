# Petition worker

Saves signatures to the post's Notion page (`Petition count` and `Petition signups` properties).
The site is static, so without this the widget runs in a "not saved" preview mode.

1. From this folder: `npx wrangler deploy`
2. `npx wrangler secret put NOTION_API_KEY` (an integration with read and update access to the page)
3. In GitHub: Settings > Secrets and variables > Actions > Variables, add `PETITION_URL` with the worker URL, then re-run the build.

Previews and production share one worker, so test signatures count. Reset both properties in Notion before sharing.
There is no rate limiting: the count is a group-chat number, not an audited one.
