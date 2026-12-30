// Writes offline sample data to ./data so you can run `npm run dev` or `npm run build`
// without Notion credentials. Shapes match what notion_sync/sync.mjs produces.
//
//   npm run fixtures && npm run dev
//
// Note: `npm run build` runs the Notion sync first (prebuild). To build against fixtures
// without Notion, run `npx next build` directly after `npm run fixtures`.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const postsDir = path.join(root, 'data', 'posts')
fs.mkdirSync(postsDir, { recursive: true })

let n = 0
const id = () => `fixture-block-${++n}`
const rt = (text, annotations = {}) => ({
    type: 'text',
    plain_text: text,
    text: { content: text, link: null },
    href: null,
    annotations,
})
const block = (type, rich, extra = {}, children) => ({
    id: id(),
    type,
    has_children: !!children,
    ...(children ? { children } : {}),
    [type]: { rich_text: rich, ...extra },
})

const outfitLab = [
    block('paragraph', [rt("I'm trying to replace my blue jeans with a pair of light teal pants. Every outfit I put them in feels like too much colour. Swap the pants for jeans and it suddenly works.")]),
    block('heading_2', [rt('The idea')]),
    block('paragraph', [rt('So the question isn\'t how many colours are in an outfit, it\'s how many '), rt('statements', { bold: true }), rt('. Neutrals are free. One statement leads. Two compete.')]),
    block('toggle', [rt('The four axes the lab scores')], {}, [
        block('bulleted_list_item', [rt('Loudness:', { bold: true }), rt(' how far a colour is from grey, weighted by how light it is.')]),
        block('bulleted_list_item', [rt('Hue relationship:', { bold: true }), rt(' the angle between the loud pieces.')]),
    ]),
    block('heading_2', [rt('Try it')]),
    block('paragraph', [rt('Pick a colour for each piece and see what the lab says.')]),
    block('code', [rt('interactive: outfit-lab')], { language: 'plain text', caption: [] }),
    block('code', [rt('interactive: does-not-exist')], { language: 'plain text', caption: [] }),
    block('code', [rt('console.log("ordinary code blocks still render")')], { language: 'javascript', caption: [] }),
    block('paragraph', [rt('send it to the gc 🤝🏾')]),
]

const hello = [block('paragraph', [rt('A listed post, so the index has something to show next to the unlisted one.')])]

const petition = [block('code', [rt('interactive: small-phone-petition')], { language: 'plain text', caption: [] })]

const index = [
    {
        title: 'Petition: bring back the iPhone mini',
        slug: 'iphone-mini-petition',
        date: '2026-12-29',
        summary: 'Fixture copy of the petition post.',
        hero: null,
        contentType: ['Thought'],
        readingMinutes: 1,
        unlisted: true,
    },
    {
        title: 'Denim is neutral by behaviour, not by definition',
        slug: 'outfit-lab',
        date: '2026-12-08',
        summary: 'Fixture copy of the unlisted interactive post.',
        hero: null,
        contentType: ['Thought'],
        readingMinutes: 2,
        unlisted: true,
    },
    {
        title: 'Hello fixture',
        slug: 'hello-fixture',
        date: '2026-12-01',
        summary: 'A listed post for comparison.',
        hero: null,
        contentType: ['Writing'],
        readingMinutes: 1,
        unlisted: false,
    },
]

fs.writeFileSync(path.join(postsDir, 'outfit-lab.json'), JSON.stringify({ blocks: outfitLab }))
fs.writeFileSync(path.join(postsDir, 'iphone-mini-petition.json'), JSON.stringify({ blocks: petition }))
fs.writeFileSync(path.join(postsDir, 'hello-fixture.json'), JSON.stringify({ blocks: hello }))
fs.writeFileSync(path.join(root, 'data', 'index.json'), JSON.stringify(index, null, 2))
console.log('Wrote fixture data to data/')
