'use client';

import { FormEvent, useEffect, useState } from 'react';
import './Petition.css';

// Set at build time from the PETITION_URL repo variable. See workers/petition/README.md.
const API = process.env.NEXT_PUBLIC_PETITION_URL;
const SIGNED_KEY = 'iphone-mini-petition-signed';
const CHOICES = [['no', 'No'], ['prefer', 'Prefer'], ['yes', 'Yes']] as const;

export default function Petition() {
    const [count, setCount] = useState<number | null>(API ? null : 0);
    const [iphone, setIphone] = useState('');
    const [email, setEmail] = useState('');
    const [signed, setSigned] = useState(false);
    const [join, setJoin] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!API) return;
        try { setSigned(localStorage.getItem(SIGNED_KEY) === '1'); } catch {}
        fetch(API)
            .then(r => (r.ok ? r.json() : Promise.reject()))
            .then(d => setCount(d.count))
            .catch(() => setError("Couldn't load the count."));
    }, []);

    async function sign(e: FormEvent) {
        e.preventDefault();
        setError('');
        if (!API) {
            setSigned(true);
            setCount(1);
            return;
        }
        setBusy(true);
        try {
            const res = await fetch(API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ iphone, email: email.trim() }),
            });
            if (!res.ok) throw new Error();
            setCount((await res.json()).count);
            setSigned(true);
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
        <div className="mini-petition">
            <h3 aria-live="polite">
                {signed
                    ? `You are 1 of ${shown} ${count === 1 ? 'petitioner' : 'petitioners'}`
                    : `Join ${shown} of 10,000`}
            </h3>
            {signed ? (
                <button type="button" className="mp-button" onClick={copyLink}>
                    <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <rect x="9" y="9" width="12" height="12" rx="2" />
                        <path d="M5 15V5a2 2 0 0 1 2-2h10" />
                    </svg>
                    {copied ? 'Link copied' : 'Copy petition link'}
                </button>
            ) : (
                <form onSubmit={sign}>
                    <p>Bring back the small phone.</p>
                    <label className="mp-row">
                        <input type="checkbox" checked={join} onChange={e => setJoin(e.target.checked)} />
                        Add me to the petition
                    </label>
                    {join && (
                        <>
                            <fieldset>
                                <legend>Does it need to be an iPhone mini? <span>(optional)</span></legend>
                                <div className="mp-choices">
                                    {CHOICES.map(([value, label]) => (
                                        <label key={value} className="mp-row">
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
                            <label className="mp-email">
                                Get notified when we get 10,000? <span>(optional)</span>
                                <input
                                    type="email"
                                    placeholder="Email"
                                    maxLength={120}
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                />
                            </label>
                            <button type="submit" className="mp-button" disabled={busy}>
                                {busy ? 'Submitting…' : 'Submit'}
                            </button>
                        </>
                    )}
                </form>
            )}
            {error && <p className="mp-note" role="alert">{error}</p>}
            {!API && <p className="mp-note">Preview only: signatures aren&apos;t saved yet.</p>}
        </div>
    );
}
