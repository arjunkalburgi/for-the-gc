// Set as GitHub Actions variables (Settings > Secrets and variables > Actions > Variables) and
// baked into the site at build time. They are public by design, so they are not secrets: PostHog's
// key can only send events, and Supabase's publishable key can only call the project functions.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? '';
export const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY ?? '';
export const POSTHOG_HOST = 'https://us.i.posthog.com';
