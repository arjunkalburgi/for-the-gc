'use client';

import posthog from 'posthog-js';
import { FormEvent, useEffect, useState } from 'react';
import { rpc } from '../../../lib/supabase';
import './SmallPhonePetitionSignup.css';

const PROJECT = 'small-phone-petition';
const SIGNED_KEY = 'small-phone-petition-signed';
const CHOICES = [['no', 'No'], ['prefer', 'Prefer'], ['yes', 'Yes']] as const;

export default function SmallPhonePetitionSignup() {
    const [count, setCount] = useState<number | null>(null);
    const [iphone, setIphone] = useState('');
    const [email, setEmail] = useState('');
    const [signed, setSigned] = useState(false);
    const [join, setJoin] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        try { setSigned(localStorage.getItem(SIGNED_KEY) === '1'); } catch {}
        rpc<number>('small_phone_petition_count', {})
            .then(setCount)
            .catch(() => setError("Couldn't load the count."));
    }, []);

    async function sign(e: FormEvent) {
        e.preventDefault();
        setError('');
        setBusy(true);
        try {
            const result = await rpc<{ count: number; person_id: string }>('sign_small_phone_petition', {
                p_iphone_mini: iphone || null,
                p_email: email.trim() || null,
                p_distinct_id: posthog.__loaded ? posthog.get_distinct_id() : null,
            });
            setCount(result.count);
            setSigned(true);
            if (posthog.__loaded) {
                // PostHog's person now carries the same id as the Supabase people row. The email stays in Supabase.
                posthog.identify(result.person_id);
                posthog.capture('petition_signed', { project: PROJECT, iphone: iphone || null });
            }
            try { localStorage.setItem(SIGNED_KEY, '1'); } catch {}
        } catch {
            setError("That didn't save. Try again?");
        } finally {
            setBusy(false);
        }
    }

    async function copyLink() {
        try {
            await navigator.clipboard.writeText(window.location.origin + window.location.pathname);
            setCopied(true);
        } catch {
            setError("Couldn't copy. Grab the link from your address bar.");
        }
    }

    const shown = count?.toLocaleString('en-US') ?? '–';

    return (
        <div className="small-phone-petition">
            <h3 aria-live="polite">
                {signed
                    ? `You are 1 of ${shown} ${count === 1 ? 'petitioner' : 'petitioners'}`
                    : `Join ${shown} of 10,000`}
            </h3>
            {signed ? (
                <button type="button" className="spp-button" onClick={copyLink}>
                    <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <rect x="9" y="9" width="12" height="12" rx="2" />
                        <path d="M5 15V5a2 2 0 0 1 2-2h10" />
                    </svg>
                    {copied ? 'Link copied' : 'Copy petition link'}
                </button>
            ) : (
                <form onSubmit={sign}>
                    <p>Bring back the small phone.</p>
                    <label className="spp-row">
                        <input type="checkbox" checked={join} onChange={e => setJoin(e.target.checked)} />
                        Add me to the petition
                    </label>
                    {join && (
                        <>
                            <fieldset>
                                <legend>Does it need to be an iPhone mini? <span>(optional)</span></legend>
                                <div className="spp-choices">
                                    {CHOICES.map(([value, label]) => (
                                        <label key={value} className="spp-row">
                                            <input
                                                type="radio"
                                                name="iphone"
                                                value={value}
                                                checked={iphone === value}
                                                onChange={() => setIphone(value)}
                                            />
                                            {label}
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                            <label className="spp-email">
                                Get notified when we get 10,000? <span>(optional)</span>
                                <input
                                    type="email"
                                    placeholder="Email"
                                    maxLength={120}
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                />
                            </label>
                            <button type="submit" className="spp-button" disabled={busy}>
                                {busy ? 'Submitting…' : 'Submit'}
                            </button>
                        </>
                    )}
                </form>
            )}
            {error && <p className="spp-note" role="alert">{error}</p>}
        </div>
    );
}
