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

/** How loud a colour reads, 0-100. Statement starts at 40. */
export function loud(c: Pick<Swatch, 'L' | 'C' | 'h'>): number {
    let w = Math.min(1, c.C / 0.13) * (0.45 + 0.9 * c.L);
    if (c.h >= 235 && c.h <= 290 && c.L < 0.6) w *= 0.5;
    if (c.h >= 20 && c.h <= 100 && c.C < 0.13) w *= 0.6;
    return clamp(w * 100, 0, 100);
}

export const loudnessClass = (w: number) =>
    w < 20 ? 'Neutral' : w < 40 ? 'Supporting' : 'Statement';

export const hueDiff = (a: number, b: number) => {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
};

export function analyze(rawItems: OutfitItem[]): { items: ScoredItem[]; v: Verdict } {
    const items: ScoredItem[] = rawItems.map(i => ({ ...i, w: loud(i) }));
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
        if (d < 100) {
            v = {
                tone: 'ok',
                label: 'Works with care',
                title: 'Neighbouring hues',
                body: `The ${names} are ${d}° apart, close enough to read as one colour story. Let one be deeper or smaller.`,
            };
        } else if (d < 140) {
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
