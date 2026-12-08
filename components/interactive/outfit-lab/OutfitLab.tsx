'use client';

import { useMemo, useState } from 'react';
import './OutfitLab.css';
import {
    ALL,
    BASICS,
    INITIAL_SLOTS,
    PAL,
    PRESETS,
    SLOT_NAMES,
    analyze,
    colourDistance,
    hueDiff,
    itemsFrom,
    loud,
    loudnessClass,
    mk,
    type ScoredItem,
    type SlotKey,
    type Slots,
    type Swatch,
} from './color';

const SKIN = 'rgba(128,128,128,.4)';
const OUTLINE = 'rgba(0,0,0,.22)';

function Figure({ top, layer, bottom }: { top: string; layer: string | null; bottom: string }) {
    return (
        <svg viewBox="0 0 200 332" role="img" aria-label="Outfit preview">
            <ellipse cx="100" cy="324" rx="52" ry="5" fill="rgba(128,128,128,.25)" />
            <path d="M62 150H100L97 318H64Z" fill={bottom} stroke={OUTLINE} />
            <path d="M100 150H138L136 318H103Z" fill={bottom} stroke={OUTLINE} />
            <path d="M84 156L86 196M116 156L114 196" stroke={OUTLINE} fill="none" />
            <path d="M62 150H138" stroke="rgba(0,0,0,.25)" />
            <path d="M66 62H134L138 156H62Z" fill={top} stroke={OUTLINE} />
            {layer ? (
                <>
                    <path d="M62 62L32 148L50 155L68 96Z" fill={layer} stroke={OUTLINE} />
                    <path d="M138 62L168 148L150 155L132 96Z" fill={layer} stroke={OUTLINE} />
                    <path d="M62 60H92L93 158H60Z" fill={layer} stroke={OUTLINE} />
                    <path d="M108 60H138L140 158H107Z" fill={layer} stroke={OUTLINE} />
                    <circle cx="38" cy="156" r="7" fill={SKIN} />
                    <circle cx="162" cy="156" r="7" fill={SKIN} />
                </>
            ) : (
                <>
                    <path d="M66 62L44 92L56 106L70 84Z" fill={top} stroke={OUTLINE} />
                    <path d="M134 62L156 92L144 106L130 84Z" fill={top} stroke={OUTLINE} />
                    <circle cx="46" cy="104" r="7" fill={SKIN} />
                    <circle cx="154" cy="104" r="7" fill={SKIN} />
                </>
            )}
            <rect x="92" y="40" width="16" height="22" fill={SKIN} />
            <circle cx="100" cy="30" r="16" fill={SKIN} />
        </svg>
    );
}

const WHEEL_GRADIENT = (() => {
    const stops: string[] = [];
    for (let h = 0; h <= 360; h += 30) stops.push(`oklch(0.72 0.13 ${h}) ${h / 3.6}%`);
    return `conic-gradient(${stops.join(',')})`;
})();

function Wheel({ points }: { points: ScoredItem[] }) {
    const pos = (h: number): [number, number] => {
        const r = (h * Math.PI) / 180;
        return [100 + 73 * Math.sin(r), 100 - 73 * Math.cos(r)];
    };
    const pp = points.map(p => pos(p.h));
    const lines: [number, number][] = [];
    for (let i = 0; i < pp.length; i++)
        for (let j = i + 1; j < pp.length; j++) lines.push([i, j]);

    return (
        <div className="ol-wheel">
            <div className="ol-ring" style={{ background: WHEEL_GRADIENT }} />
            <svg viewBox="0 0 200 200" aria-hidden="true">
                {lines.map(([i, j]) => (
                    <line
                        key={`${i}-${j}`}
                        x1={pp[i][0]}
                        y1={pp[i][1]}
                        x2={pp[j][0]}
                        y2={pp[j][1]}
                        stroke="var(--ol-ink)"
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                    />
                ))}
                {points.map((p, i) => (
                    <circle
                        key={p.name}
                        cx={pp[i][0]}
                        cy={pp[i][1]}
                        r="11"
                        fill={p.css}
                        stroke="var(--ol-ink)"
                        strokeWidth="2.5"
                    />
                ))}
            </svg>
        </div>
    );
}

export default function OutfitLab() {
    const [slots, setSlots] = useState<Slots>(INITIAL_SLOTS);
    const [active, setActive] = useState<SlotKey>('bottom');

    const { items, v } = useMemo(() => analyze(itemsFrom(slots)), [slots]);
    const current = slots[active];

    const setSlot = (key: SlotKey, c: Swatch | null) =>
        setSlots(prev => ({ ...prev, [key]: c }) as Slots);

    const lightness = items.map(i => i.L);
    const gap = Math.max(...lightness) - Math.min(...lightness);
    const load = items.reduce((s, i) => s + i.w * i.area, 0);

    const huePoints = items.filter(i => i.C > 0.03);
    const hueText =
        huePoints.length < 2
            ? 'Fewer than two pieces have a clear hue, so there is no tension to measure. Neutrals pair with anything.'
            : huePoints
                  .flatMap((a, i) =>
                      huePoints
                          .slice(i + 1)
                          .map(
                              b =>
                                  `${a.name.toLowerCase()} to ${b.name.toLowerCase()}: ${Math.round(hueDiff(a.h, b.h))}°`,
                          ),
                  )
                  .join('. ') + '. Dashed lines join the pieces that have a hue. 180° is exact opposite.';

    const alternatives = useMemo(() => {
        if (v.tone !== 'warn' && v.tone !== 'bad') return null;
        const target = [...v.statements].sort((a, b) => b.area - a.area)[0];
        const slotKey = target.name.toLowerCase() as SlotKey;
        const orig = slots[slotKey];
        if (!orig) return null;
        const options = ALL.filter(c => c.css !== orig.css)
            .map(c => ({
                c,
                tone: analyze(itemsFrom({ ...slots, [slotKey]: c } as Slots)).v.tone,
                d: colourDistance(c, orig),
            }))
            .filter(x => x.tone === 'good' || x.tone === 'ok' || x.tone === 'calm')
            .sort((a, b) => a.d - b.d)
            .slice(0, 8)
            .map(x => x.c);
        return options.length ? { slotKey, options } : null;
    }, [slots, v]);

    const isSelected = (c: Swatch) => !!current && current.css === c.css;

    return (
        <div className="outfit-lab">
            <h3 className="ol-h">Build an outfit</h3>
            <section className="ol-card">
                <div className="ol-fig">
                    <Figure top={slots.top.css} layer={slots.layer?.css ?? null} bottom={slots.bottom.css} />
                </div>

                <div className="ol-slots" role="group" aria-label="Outfit pieces">
                    {(['layer', 'top', 'bottom'] as SlotKey[]).map(k => {
                        const c = slots[k];
                        const w = c ? Math.round(loud(c)) : 0;
                        const tone = w < 20 ? 'calm' : w < 40 ? 'ok' : 'warn';
                        return (
                            <button
                                key={k}
                                type="button"
                                className="ol-slot"
                                aria-pressed={active === k}
                                onClick={() => setActive(k)}
                            >
                                <span className="ol-sl">{SLOT_NAMES[k]}</span>
                                <span
                                    className={`ol-chipsw${c ? '' : ' ol-nolayer'}`}
                                    style={c ? { background: c.css } : undefined}
                                />
                                <span className="ol-sc">
                                    {c ? (
                                        <>
                                            <span className={`ol-tone ol-t-${tone}`} />
                                            {loudnessClass(w)}
                                        </>
                                    ) : (
                                        'None'
                                    )}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className="ol-sub">
                    Choosing the {SLOT_NAMES[active].toLowerCase()} colour. Dark Autumn palette:
                </div>
                <div className="ol-pal" role="group" aria-label="Dark Autumn palette">
                    {PAL.map(c => (
                        <button
                            key={c.css}
                            type="button"
                            style={{ background: c.css }}
                            aria-label={c.css}
                            aria-pressed={isSelected(c)}
                            onClick={() => setSlot(active, c)}
                        />
                    ))}
                </div>

                <div className="ol-sub">Basics</div>
                <div className="ol-pal" role="group" aria-label="Basic colours">
                    {BASICS.map(c => (
                        <button
                            key={c.name}
                            type="button"
                            style={{ background: c.css }}
                            aria-label={c.name}
                            title={c.name}
                            aria-pressed={isSelected(c)}
                            onClick={() => setSlot(active, c)}
                        />
                    ))}
                </div>

                <div className="ol-custom">
                    <label htmlFor="ol-custom-colour">Any colour</label>
                    <input
                        id="ol-custom-colour"
                        type="color"
                        value={current && current.css.startsWith('#') ? current.css : '#5e9c94'}
                        onChange={e => setSlot(active, mk('Custom', e.target.value))}
                    />
                    {active === 'layer' && (
                        <button type="button" className="ol-btn" onClick={() => setSlot('layer', null)}>
                            No layer
                        </button>
                    )}
                </div>

                <div className="ol-sub">Start from an example</div>
                <div className="ol-btnrow">
                    {PRESETS.map(p => (
                        <button
                            key={p.n}
                            type="button"
                            className="ol-btn"
                            onClick={() =>
                                setSlots({
                                    layer: mk('Layer', p.l),
                                    top: mk('Top', p.t),
                                    bottom: mk('Bottom', p.b),
                                })
                            }
                        >
                            {p.n}
                        </button>
                    ))}
                </div>
            </section>

            <h3 className="ol-h">Reading</h3>
            <section className="ol-card" aria-live="polite">
                <div className="ol-pill">
                    <span className={`ol-tone ol-t-${v.tone}`} />
                    {v.label}
                </div>
                <div className="ol-vt">{v.title}</div>
                <p>{v.body}</p>
                <div className="ol-meta">
                    <div>
                        Value gap<b>{gap.toFixed(2)}</b>
                        <span className="ol-mute">
                            {gap > 0.5 ? 'Wide: strong structure' : gap > 0.25 ? 'Medium' : 'Narrow: tonal and calm'}
                        </span>
                    </div>
                    <div>
                        Colour load<b>{Math.round(load)}</b>
                        <span className="ol-mute">
                            Area-weighted loudness{load > 40 ? ', heavy' : load > 22 ? ', moderate' : ', light'}
                        </span>
                    </div>
                </div>
            </section>

            <section className="ol-card">
                <h4 className="ol-h4">Loudness per piece</h4>
                <div className="ol-bars">
                    {items.map(i => (
                        <div className="ol-bar-row" key={i.name}>
                            <span>{i.name}</span>
                            <div className="ol-track">
                                <div className="ol-fill" style={{ width: `${i.w}%`, background: i.css }} />
                                <span className="ol-tick" style={{ left: '20%' }} />
                                <span className="ol-tick" style={{ left: '40%' }} />
                            </div>
                            <span className="ol-cls">
                                {Math.round(i.w)} · {loudnessClass(i.w)}
                            </span>
                        </div>
                    ))}
                </div>
                <p className="ol-mute">
                    Ticks at 20 and 40. Under 20 reads as neutral, 20 to 40 as supporting, above 40 as a statement.
                </p>
            </section>

            <section className="ol-card">
                <h4 className="ol-h4">Hue relationships</h4>
                <div className="ol-wheelbox">
                    <Wheel points={huePoints} />
                </div>
                <p className="ol-mute">{hueText}</p>
            </section>

            {alternatives && (
                <section className="ol-card">
                    <h4 className="ol-h4">Try instead of the {alternatives.slotKey}</h4>
                    <p className="ol-mute">
                        Colours from your palette and basics that fix the pairing while staying close to the original.
                    </p>
                    <div className="ol-alts">
                        {alternatives.options.map(c => (
                            <button
                                key={c.css}
                                type="button"
                                style={{ background: c.css }}
                                aria-label={c.css}
                                onClick={() => {
                                    setSlot(alternatives.slotKey, c);
                                    setActive(alternatives.slotKey);
                                }}
                            />
                        ))}
                    </div>
                </section>
            )}

            <p className="ol-note">
                Working hypothesis, not law. The thresholds are tuned to one example (teal pants with orange). Where
                the lab disagrees with your eye, note which axis it misjudged. That tells you which threshold to move.
            </p>
        </div>
    );
}
