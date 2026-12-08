export type Swatch = {
    name: string;
    css: string;
    L: number;
    C: number;
    h: number;
    a: number;
    b: number;
};

export type OutfitItem = Swatch & { area: number };
export type ScoredItem = OutfitItem & { w: number };

export type Tone = 'good' | 'ok' | 'calm' | 'warn' | 'bad';

export type Verdict = {
    tone: Tone;
    label: string;
    title: string;
    body: string;
    statements: ScoredItem[];
};

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function toOklch(hex: string) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v: number) => {
        v /= 255;
        return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    const r = f((n >> 16) & 255);
    const g = f((n >> 8) & 255);
    const b = f(n & 255);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    let h = (Math.atan2(B, A) * 180) / Math.PI;
    if (h < 0) h += 360;
    return { L, C: Math.hypot(A, B), h, a: A, b: B };
}

export function mk(name: string, hex: string): Swatch {
    return { name, css: hex, ...toOklch(hex) };
}

/**
 * One scoring model per palette.
 * cref: chroma that counts as fully loud. base/kl: how much lightness raises loudness.
 * blue/earth/deep: damping for colours that are native to the palette (they read quieter there).
 * same/opp: hue gap in degrees under which two loud pieces read as one family / over which they are opposites.
 */
export type Model = {
    cref: number;
    base: number;
    kl: number;
    blue: number;
    earth: number;
    deep: number;
    same: number;
    opp: number;
    blurb: string;
};

const DEF = { cref: 0.13, base: 0.45, kl: 0.9, blue: 1, earth: 1, deep: 1, same: 100, opp: 140 };

export const DEFAULT_PALETTE = "Dark autumn (Arjun's)";

export const MODELS: Record<string, Model> = {
    [DEFAULT_PALETTE]: { ...DEF, blue: 0.5, earth: 0.6, blurb: 'Tuned to your teal and orange example: dark blues and muted earth tones count as quiet.' },
    'Soft autumn': { ...DEF, cref: 0.09, blue: 0.6, earth: 0.7, blurb: 'Soft colours count as loud sooner, and earth tones read quiet.' },
    'Warm autumn': { ...DEF, cref: 0.14, blue: 0.6, earth: 0.7, same: 105, opp: 145, blurb: 'Rich earth tones are the baseline, so they read quiet.' },
    'Dark winter': { ...DEF, deep: 0.6, same: 110, opp: 150, blurb: 'Deep jewel tones are the baseline, so dark colours read quiet.' },
    'Cool winter': { ...DEF, cref: 0.15, same: 115, opp: 150, blurb: 'Handles contrast well, so hues need to be further apart to clash.' },
    'Bright winter': { ...DEF, cref: 0.2, same: 130, opp: 160, blurb: 'Needs very vivid colour to count as loud, and tolerates bold hue contrast.' },
    'Light spring': { ...DEF, cref: 0.1, base: 0.6, kl: 0.5, same: 105, opp: 145, blurb: "Light colours don't count as loud just for being light." },
    'Warm spring': { ...DEF, cref: 0.15, base: 0.5, kl: 0.8, same: 110, opp: 150, blurb: 'Clear, warm colour is normal here, so it takes more chroma to stand out.' },
    'Bright spring': { ...DEF, cref: 0.2, base: 0.5, kl: 0.8, same: 130, opp: 160, blurb: 'Needs very vivid colour to count as loud, and tolerates bold hue contrast.' },
    'Light summer': { ...DEF, cref: 0.07, base: 0.6, kl: 0.5, same: 90, opp: 130, blurb: 'Low contrast palette: pale colours count as loud sooner and hues clash at smaller gaps.' },
    'Cool summer': { ...DEF, cref: 0.09, blue: 0.7, blurb: 'Muted cool colours count as loud sooner, and blues read quiet.' },
    'Soft summer': { ...DEF, cref: 0.07, blue: 0.7, same: 90, opp: 130, blurb: 'The most muted palette: very little chroma counts as loud, and hues clash at smaller gaps.' },
};

export const PALETTE_NAMES = Object.keys(MODELS);

/** How loud a colour reads, 0-100. Statement starts at 40. */
export function loud(c: Pick<Swatch, 'L' | 'C' | 'h'>, m: Model = MODELS[DEFAULT_PALETTE]): number {
    let w = Math.min(1, c.C / m.cref) * (m.base + m.kl * c.L);
    if (c.h >= 235 && c.h <= 290 && c.L < 0.6) w *= m.blue;
    if (c.h >= 20 && c.h <= 100 && c.C < m.cref) w *= m.earth;
    if (c.L < 0.4) w *= m.deep;
    return clamp(w * 100, 0, 100);
}

export const loudnessClass = (w: number) =>
    w < 20 ? 'Neutral' : w < 40 ? 'Supporting' : 'Statement';

export const hueDiff = (a: number, b: number) => {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
};

export function analyze(
    rawItems: OutfitItem[],
    m: Model = MODELS[DEFAULT_PALETTE],
): { items: ScoredItem[]; v: Verdict } {
    const items: ScoredItem[] = rawItems.map(i => ({ ...i, w: loud(i, m) }));
    const st = items.filter(i => i.w >= 40 && i.area >= 0.1);
    let v: Omit<Verdict, 'statements'>;

    if (st.length === 0) {
        v = {
            tone: 'calm',
            label: 'Quiet',
            title: 'A quiet outfit',
            body: 'Everything reads as neutral or supporting. Safe, but nothing leads. Add one statement piece if you want a focal point.',
        };
    } else if (st.length === 1) {
        v = {
            tone: 'good',
            label: 'Works',
            title: 'One voice',
            body: `Only the ${st[0].name.toLowerCase()} carries colour. Everything else steps back.`,
        };
    } else if (st.length === 2) {
        const d = Math.round(hueDiff(st[0].h, st[1].h));
        const names = `${st[0].name.toLowerCase()} and ${st[1].name.toLowerCase()}`;
        if (d < m.same) {
            v = {
                tone: 'ok',
                label: 'Works with care',
                title: 'Neighbouring hues',
                body: `The ${names} are ${d}° apart, close enough to read as one colour story. Let one be deeper or smaller.`,
            };
        } else if (d < m.opp) {
            v = {
                tone: 'warn',
                label: 'Clash',
                title: 'Two voices, unrelated',
                body: `The ${names} are ${d}° apart: unrelated, and both are loud.`,
            };
        } else {
            v = {
                tone: 'warn',
                label: 'Clash',
                title: 'Opposites, both loud',
                body: `The ${names} are ${d}° apart, near opposite sides of the wheel. Maximum contrast at full volume.`,
            };
        }
    } else {
        v = {
            tone: 'bad',
            label: 'Too much',
            title: 'Too much colour',
            body: 'Three or more loud pieces. Pick one to lead and mute the rest.',
        };
    }

    return { items, v: { ...v, statements: st } };
}

export const colourDistance = (a: Swatch, b: Swatch) =>
    Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);

/* ---------- palette (Dark Autumn, sampled from the chart) ---------- */
const PAL_HEX = [
    '#EFDFD0', '#E5D6C8', '#CFBBAD', '#EBD3AF', '#D4B087', '#C49C6C', '#C4B081', '#B59460',
    '#875E45', '#85553C', '#704D38', '#5B3F3A', '#3A302A', '#460D09', '#3A1520', '#5B2352',
    '#124C83', '#04256A', '#1B1B75', '#003152', '#62A0A0', '#00867F', '#035A5E', '#1D3B4C',
    '#B8CD82', '#587040', '#9C8A55', '#5C4D3A', '#44493A', '#38574B', '#05503A', '#04431F',
    '#D8B26A', '#B09050', '#98662E', '#C48D64', '#B3704F', '#C49D68', '#914538', '#873128',
    '#D05B5B', '#BA4A4F', '#7F3A46', '#6E2634', '#8A0020', '#700000', '#650015', '#4D0000',
    '#C21F3A', '#9A1020', '#8B0000', '#7A0C06', '#E28872', '#9B3C6B', '#AE5C8F', '#D48CAC',
];

const BASIC_HEX: [string, string][] = [
    ['Black', '#151515'],
    ['Charcoal', '#3A3D40'],
    ['Grey', '#8A8D90'],
    ['White', '#F4F4F2'],
    ['Medium denim', '#4F6D8F'],
    ['Dark denim', '#2B3A55'],
    ['Navy', '#1B2A49'],
    ['Orange sweater', '#D8661F'],
];

export const PAL: Swatch[] = PAL_HEX.map(h => mk(h, h));
export const BASICS: Swatch[] = BASIC_HEX.map(([n, h]) => mk(n, h));
export const ALL: Swatch[] = [...PAL, ...BASICS];

export type SlotKey = 'layer' | 'top' | 'bottom';
export type Slots = { layer: Swatch | null; top: Swatch; bottom: Swatch };

export const SLOT_NAMES: Record<SlotKey, string> = {
    layer: 'Layer',
    top: 'Top',
    bottom: 'Bottom',
};

const AREAS_WITH_LAYER = { layer: 0.46, top: 0.12, bottom: 0.42 };
const AREAS_NO_LAYER = { layer: 0, top: 0.52, bottom: 0.48 };

export function itemsFrom(slots: Slots): OutfitItem[] {
    const A = slots.layer ? AREAS_WITH_LAYER : AREAS_NO_LAYER;
    const out: OutfitItem[] = [];
    if (slots.layer) out.push({ ...slots.layer, name: 'Layer', area: A.layer });
    out.push({ ...slots.top, name: 'Top', area: A.top });
    out.push({ ...slots.bottom, name: 'Bottom', area: A.bottom });
    return out;
}

export const PRESETS = [
    { n: 'Teal and orange', l: '#D8661F', t: '#151515', b: '#5E9C94' },
    { n: 'Denim and orange', l: '#D8661F', t: '#151515', b: '#4F6D8F' },
    { n: 'Teal leads', l: '#3A3D40', t: '#E5D6C8', b: '#5E9C94' },
    { n: 'Earth tonal', l: '#704D38', t: '#E5D6C8', b: '#587040' },
    { n: 'Forest and camel', l: '#38574B', t: '#151515', b: '#C49D68' },
    { n: 'Burgundy and teal', l: '#6E2634', t: '#151515', b: '#035A5E' },
];

export const INITIAL_SLOTS = (): Slots => ({
    layer: mk('Orange', '#D8661F'),
    top: mk('Black', '#151515'),
    bottom: mk('Teal pants', '#5E9C94'),
});


/* ---------- palettes ----------
 * Dark autumn is the sampled chart. The other eleven are generated from each season's defining
 * traits (hue family, lightness, chroma). They are approximations, not sampled from a reference.
 * Every palette is laid out the same way: 63 swatches = 9 neutrals, then 54 colours by hue family. */

function oklchHex(L: number, C: number, h: number): string {
    const rad = (h * Math.PI) / 180;
    for (let c = C; c >= 0; c -= 0.004) {
        const a = c * Math.cos(rad);
        const b = c * Math.sin(rad);
        const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
        const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
        const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
        const lin = [
            4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
            -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
        ];
        if (lin.every(v => v >= -0.0005 && v <= 1.0005)) {
            return (
                '#' +
                lin
                    .map(v => {
                        v = Math.min(1, Math.max(0, v));
                        v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
                        return Math.round(v * 255).toString(16).padStart(2, '0');
                    })
                    .join('')
                    .toUpperCase()
            );
        }
    }
    return '#808080';
}

const WARM = [25, 45, 70, 95, 125, 150, 185, 230, 350];
const COOL = [355, 335, 305, 280, 255, 230, 200, 168, 15];

type Spec = { hues: number[]; L: number[]; C: number; n: { h: number; c: number; lo?: number } };

const SEASON_SPEC: Record<string, Spec> = {
    'Soft autumn': { hues: WARM, L: [0.5, 0.62, 0.74], C: 0.07, n: { h: 80, c: 0.018 } },
    'Warm autumn': { hues: WARM, L: [0.45, 0.58, 0.7], C: 0.115, n: { h: 75, c: 0.02 } },
    'Dark winter': { hues: COOL, L: [0.28, 0.4, 0.52], C: 0.11, n: { h: 265, c: 0.012 } },
    'Cool winter': { hues: COOL, L: [0.4, 0.55, 0.7], C: 0.15, n: { h: 265, c: 0.012 } },
    'Bright winter': { hues: COOL, L: [0.45, 0.6, 0.75], C: 0.2, n: { h: 265, c: 0.01 } },
    'Light spring': { hues: WARM, L: [0.72, 0.8, 0.88], C: 0.09, n: { h: 85, c: 0.015, lo: 0.5 } },
    'Warm spring': { hues: WARM, L: [0.6, 0.72, 0.84], C: 0.14, n: { h: 85, c: 0.018 } },
    'Bright spring': { hues: WARM, L: [0.6, 0.72, 0.84], C: 0.19, n: { h: 85, c: 0.015 } },
    'Light summer': { hues: COOL, L: [0.7, 0.8, 0.9], C: 0.05, n: { h: 260, c: 0.01, lo: 0.5 } },
    'Cool summer': { hues: COOL, L: [0.5, 0.64, 0.78], C: 0.08, n: { h: 260, c: 0.012 } },
    'Soft summer': { hues: COOL, L: [0.45, 0.6, 0.74], C: 0.055, n: { h: 250, c: 0.012 } },
};

function genPalette(sp: Spec): Swatch[] {
    const out: Swatch[] = [];
    const add = (L: number, C: number, h: number) => {
        const hex = oklchHex(L, C, h);
        out.push(mk(hex, hex));
    };
    for (const L of sp.L) for (const k of [1, 0.55]) for (const h of sp.hues) add(L, sp.C * k, h);
    // spare row: layoutSet trims the closest duplicates back to the fixed size
    for (const h of sp.hues) add(sp.L[1], sp.C * 0.8, h);
    const lo = sp.n.lo ?? 0.2;
    for (let i = 0; i < 9; i++) add(lo + ((0.98 - lo) * i) / 8, sp.n.c, sp.n.h);
    return out;
}

const SIZE = 63;
const KEEP = ['#D8661F', '#151515'];

function layoutSet(input: Swatch[]): Swatch[] {
    const list = [...new Map(input.map(c => [c.css.toUpperCase(), c])).values()];
    while (list.length > SIZE) {
        let best = -1;
        let bd = Infinity;
        list.forEach((c, i) => {
            if (KEEP.includes(c.css.toUpperCase())) return;
            list.forEach((o, j) => {
                if (i === j) return;
                const d = colourDistance(c, o);
                if (d < bd) {
                    bd = d;
                    best = i;
                }
            });
        });
        list.splice(best, 1);
    }
    const neutrals = [...list].sort((a, b) => a.C - b.C).slice(0, 9).sort((a, b) => a.L - b.L);
    const isNeutral = new Set(neutrals);
    const bucket = (c: Swatch) => Math.floor(((c.h + 20) % 360) / 30);
    const rest = list
        .filter(c => !isNeutral.has(c))
        .sort((a, b) => bucket(a) - bucket(b) || a.L - b.L);
    return [...neutrals, ...rest];
}

const SET_CACHE = new Map<string, Swatch[]>();

export function paletteSwatches(name: string): Swatch[] {
    let set = SET_CACHE.get(name);
    if (!set) {
        set =
            name === DEFAULT_PALETTE
                ? layoutSet([...BASICS, ...PAL])
                : layoutSet(genPalette(SEASON_SPEC[name]));
        SET_CACHE.set(name, set);
    }
    return set;
}
