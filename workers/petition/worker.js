// Cloudflare Worker that stores petition signatures on the post's Notion page.
// The Notion key stays here; the static site only ever sees the count.

const COUNT = 'Petition count'
const LOG = 'Petition signups'

export default {
    async fetch(request, env) {
        const cors = {
            'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
        }
        if (request.method === 'OPTIONS') return new Response(null, { headers: cors })
        if (request.method === 'POST' && request.headers.get('Origin') !== env.ALLOWED_ORIGIN) {
            return new Response('Forbidden', { status: 403 })
        }
        // One Durable Object handles every request, so two signatures can't overwrite each other.
        const stub = env.PETITION.get(env.PETITION.idFromName('iphone-mini'))
        const res = await stub.fetch(request)
        return new Response(res.body, { status: res.status, headers: { ...cors, 'Content-Type': 'application/json' } })
    },
}

export class Petition {
    constructor(state, env) {
        this.env = env
        this.queue = Promise.resolve()
    }

    fetch(request) {
        const run = this.queue.then(() => this.handle(request))
        this.queue = run.catch(() => {})
        return run
    }

    async notion(method, body) {
        const res = await fetch(`https://api.notion.com/v1/pages/${this.env.PAGE_ID}`, {
            method,
            headers: {
                Authorization: `Bearer ${this.env.NOTION_API_KEY}`,
                'Notion-Version': '2022-06-28',
                'Content-Type': 'application/json',
            },
            body: body && JSON.stringify(body),
        })
        if (!res.ok) throw new Error(`Notion ${res.status}`)
        return res.json()
    }

    async handle(request) {
        if (!['GET', 'POST'].includes(request.method)) return new Response('{}', { status: 405 })
        let signature
        if (request.method === 'POST') {
            const body = await request.json().catch(() => null)
            if (!body) return new Response('{}', { status: 400 })
            const iphone = ['no', 'prefer', 'yes'].includes(body.iphone) ? body.iphone : '-'
            const email = typeof body.email === 'string' ? body.email.trim().slice(0, 120) : ''
            if (email && !/^[^\s@|]+@[^\s@|]+\.[^\s@|]+$/.test(email)) return new Response('{}', { status: 400 })
            signature = `${new Date().toISOString().slice(0, 10)} | iphone: ${iphone} | ${email || '-'}\n`
        }

        const { properties } = await this.notion('GET')
        let count = properties[COUNT]?.number ?? 0

        if (signature) {
            // The pages API returns at most 25 text items here, so re-chunk into 2000-character pieces.
            const log = (properties[LOG]?.rich_text ?? []).map(t => t.plain_text).join('') + signature
            const chunks = log.match(/[\s\S]{1,2000}/g)
            // Refuse rather than silently drop old signups (about 1,000 signatures).
            if (chunks.length > 25) return new Response('{}', { status: 507 })
            count += 1
            await this.notion('PATCH', {
                properties: {
                    [COUNT]: { number: count },
                    [LOG]: { rich_text: chunks.map(content => ({ text: { content } })) },
                },
            })
        }

        return new Response(JSON.stringify({ count }))
    }
}
