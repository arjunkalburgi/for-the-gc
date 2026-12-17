'use client';

import { useMemo, useState } from 'react';
import './OutfitLab.css';
import {
    DEFAULT_PALETTE,
    INITIAL_SLOTS,
    MODELS,
    PALETTE_NAMES,
    PRESETS,
    SLOT_NAMES,
    analyze,
    colourDistance,
    hueDiff,
    itemsFrom,
    loudnessClass,
    mk,
    nameColour,
    paletteSwatches,
    type Model,
    type ScoredItem,
    type SlotKey,
    type Slots,
    type Swatch,
    type Tone,
} from './color';

const SKIN = 'rgba(128,128,128,.4)';
const OUTLINE = 'rgba(0,0,0,.22)';

const SLOT_KEYS: SlotKey[] = ['layer', 'top', 'bottom'];

const barTone = (w: number): Tone => (w < 20 ? 'calm' : w < 40 ? 'ok' : 'warn');

function Figure({ top, layer, bottom }: { top: string; layer: string | null; bottom: string }) {
    return (
        <svg viewBox="26 8 148 322" role="img" aria-label="Outfit preview">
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

function HueGauge({ pair, model }: { pair: [ScoredItem, ScoredItem] | null; model: Model }) {
    const d = pair ? Math.round(hueDiff(pair[0].h, pair[1].h)) : 0;
    const z1 = (model.same / 180) * 100;
    const z2 = ((model.opp - model.same) / 180) * 100;
    const z3 = 100 - z1 - z2;
    return (
        <>
            <div className="ol-gwrap">
                <div className="ol-gtrack">
                    <span className="ol-z1" style={{ width: `${z1}%` }} />
                    <span className="ol-z2" style={{ width: `${z2}%` }} />
                    <span className="ol-z3" style={{ width: `${z3}%` }} />
                </div>
                {pair && <span className="ol-gmark" style={{ left: `${(d / 180) * 100}%` }} />}
            </div>
            <div className="ol-glab">
                <span style={{ width: `${z1}%` }}>same family</span>
                <span style={{ width: `${z2}%` }}>unrelated</span>
                <span style={{ width: `${z3}%` }}>opposites</span>
            </div>
        </>
    );
}

export default function OutfitLab() {
    const [slots, setSlots] = useState<Slots>(INITIAL_SLOTS);
    const [active, setActive] = useState<SlotKey>('bottom');
    const [palette, setPalette] = useState(DEFAULT_PALETTE);
    const model = MODELS[palette];
    const swatches = useMemo(() => paletteSwatches(palette), [palette]);

    const { items, v } = useMemo(() => analyze(itemsFrom(slots), model), [slots, model]);
    const current = slots[active];

    const setSlot = (key: SlotKey, c: Swatch | null) =>
        setSlots(prev => ({ ...prev, [key]: c }) as Slots);

    // Clashing hues: only meaningful when exactly two pieces are statements.
    const st = v.statements;
    const pair: [ScoredItem, ScoredItem] | null = st.length === 2 ? [st[0], st[1]] : null;
    const gapDeg = pair ? Math.round(hueDiff(pair[0].h, pair[1].h)) : 0;
    const clashing = !!pair && gapDeg >= model.same;
    const band = gapDeg < model.same ? 'Same family' : gapDeg < model.opp ? 'Unrelated' : 'Opposites';
    const clashTitle = pair ? (clashing ? 'Clashing hues' : 'No clashing hue') : st.length >= 3 ? 'Hues not compared' : 'No clashing hue';
    const clashNote = pair
        ? band
        : st.length === 0
          ? 'no loud pieces'
          : st.length === 1
            ? 'only one loud piece'
            : 'too many loud pieces to compare';

    // Swap: colours for the selected piece that would make the whole outfit read well.
    const swap = useMemo(() => {
        if (v.tone !== 'warn' && v.tone !== 'bad') return null;
        const orig = slots[active];
        if (!orig) return null;
        const options = swatches
            .filter(c => c.css !== orig.css)
            .map(c => ({
                c,
                tone: analyze(itemsFrom({ ...slots, [active]: c } as Slots), model).v.tone,
                d: colourDistance(c, orig),
            }))
            .filter(x => x.tone === 'good' || x.tone === 'ok' || x.tone === 'calm')
            .sort((a, b) => a.d - b.d)
            .slice(0, 12)
            .map(x => x.c);
        return { options, others: v.statements.map(i => i.name.toLowerCase()).join(' or ') };
    }, [slots, active, v, model, swatches]);

    const keyName = SLOT_NAMES[active].toLowerCase();
    const isSelected = (c: Swatch) => !!current && current.css === c.css;

    return (
        <div className="outfit-lab">
          <div className="ol-layout">
            <section className="ol-readout" aria-live="polite">
                <div className="ol-verdict" style={{ ['--ol-t' as string]: `var(--ol-${v.tone})` }}>
                    <span className="ol-pill">
                        <span className={`ol-tone ol-t-${v.tone}`} />
                        {v.label}
                    </span>
                    <span className="ol-bul">•</span>
                    <span>{v.title}</span>
                </div>

                <div className="ol-rgrid">
                    <div className="ol-fig">
                        <Figure top={slots.top.css} layer={slots.layer?.css ?? null} bottom={slots.bottom.css} />
                    </div>
                    <div className="ol-rsteps">
                        <div className="ol-rows">
                            {items.map(i => (
                                <div className="ol-row" key={i.name}>
                                    <div className="ol-rtop">
                                        <span>
                                            <b>{i.name}</b> <em className="ol-sfx">saturation + lightness</em>
                                        </span>
                                        <span className="ol-rscore">
                                            <span className={`ol-tone ol-t-${barTone(i.w)}`} />
                                            {Math.round(i.w)} · {loudnessClass(i.w)}
                                        </span>
                                    </div>
                                    <div className="ol-track">
                                        <div className="ol-fill" style={{ width: `${i.w}%`, background: i.css }} />
                                        <span className="ol-tick" style={{ left: '20%' }} />
                                        <span className="ol-tick" style={{ left: '40%' }} />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className={`ol-clash${pair ? '' : ' ol-off'}`}>
                            <div className="ol-ch">
                                <b>{clashTitle}</b>
                                <span>{clashNote}</span>
                            </div>
                            <HueGauge pair={pair} model={model} />
                        </div>
                    </div>
                </div>
            </section>

            <section className="ol-controls">
                <div className="ol-lab">
                    <span>Change which piece</span>
                    {!slots.layer ? (
                        <button
                            type="button"
                            className="ol-link"
                            onClick={() => {
                                setActive('layer');
                                setSlot('layer', mk('Layer', '#D8661F'));
                            }}
                        >
                            Add layer
                        </button>
                    ) : active === 'layer' ? (
                        <button type="button" className="ol-link" onClick={() => setSlot('layer', null)}>
                            Remove layer
                        </button>
                    ) : null}
                </div>

                <div className="ol-sel" role="group" aria-label="Piece to change">
                    {SLOT_KEYS.map(k => {
                        const c = slots[k];
                        return (
                            <button
                                key={k}
                                type="button"
                                className="ol-selb"
                                aria-pressed={active === k}
                                onClick={() => setActive(k)}
                            >
                                <span
                                    className={`ol-dot${c ? '' : ' ol-none'}`}
                                    style={c ? { background: c.css } : undefined}
                                />
                                <span className="ol-st">
                                    <span>{SLOT_NAMES[k]}</span>
                                    <span className="ol-sub">{c ? nameColour(c) : 'None'}</span>
                                </span>
                            </button>
                        );
                    })}
                </div>

                {swap && (
                    <>
                        <div className="ol-lab">
                            <span>One of these should work better for the {keyName}</span>
                        </div>
                        {swap.options.length ? (
                            <div className="ol-swatches ol-swap">
                                {swap.options.map(c => (
                                    <button
                                        key={c.css}
                                        type="button"
                                        style={{ background: c.css }}
                                        aria-label={`Use ${c.css} for the ${keyName}`}
                                        onClick={() => setSlot(active, c)}
                                    />
                                ))}
                            </div>
                        ) : (
                            <p className="ol-mute">
                                Changing the {keyName} alone can&apos;t fix this. Select the {swap.others} instead.
                            </p>
                        )}
                    </>
                )}

                <div className="ol-gap" />
                <div className="ol-pal" role="group" aria-label={`${SLOT_NAMES[active]} colour`}>
                    {swatches.map(c => (
                        <button
                            key={c.css}
                            type="button"
                            style={{ background: c.css }}
                            aria-label={c.name === c.css ? c.css : c.name}
                            title={c.name === c.css ? c.css : c.name}
                            aria-pressed={isSelected(c)}
                            onClick={() => setSlot(active, c)}
                        />
                    ))}
                    <label className="ol-cust" title="Any colour">
                        <input
                            type="color"
                            aria-label="Pick any colour"
                            value={current && current.css.startsWith('#') ? current.css.toLowerCase() : '#5e9c94'}
                            onChange={e => setSlot(active, mk('Custom', e.target.value))}
                        />
                    </label>
                </div>

                {palette === DEFAULT_PALETTE && (
                    <>
                        <div className="ol-lab">
                            <span>Start from an example</span>
                        </div>
                        <div className="ol-swatches">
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
                    </>
                )}

                <div className="ol-lab">
                    <label htmlFor="ol-palette">Palette</label>
                </div>
                <select
                    id="ol-palette"
                    className="ol-select"
                    value={palette}
                    onChange={e => setPalette(e.target.value)}
                >
                    {PALETTE_NAMES.map(n => (
                        <option key={n}>{n}</option>
                    ))}
                </select>
                <p className="ol-mute ol-blurb">{model.blurb}</p>
            </section>
          </div>
        </div>
    );
}
