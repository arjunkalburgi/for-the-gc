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

    return (
        <div className={signed ? 'mini-petition mp-signed' : 'mini-petition'}>
            <p className="mp-count" aria-live="polite">
                <strong>{count ?? '–'}</strong> {count === 1 ? 'petitioner' : 'petitioners'}
            </p>
            {signed ? (
                <div className="mp-done">
                    <p>Signed</p>
                    <button type="button" onClick={copyLink}>
                        {copied ? '✅ Link copied' : '📋 Copy petition link'}
                    </button>
                </div>
            ) : (
                <form onSubmit={sign}>
                    <fieldset>
                        <legend>Does it need to be an iPhone mini? <span>(optional)</span></legend>
                        <div className="mp-choices">
                            {CHOICES.map(([value, label]) => (
                                <label key={value}>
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
                    <details>
                        <summary>Get updates</summary>
                        <input
                            type="email"
                            aria-label="Email (optional)"
                            placeholder="Email (optional)"
                            maxLength={120}
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                        />
                    </details>
                    <button type="submit" disabled={busy}>{busy ? 'Signing…' : API ? 'Sign the petition' : 'Sign (test only, not saved)'}</button>
                </form>
            )}
            {error && <p className="mp-note" role="alert">{error}</p>}
            {!API && <p className="mp-note">Preview only: signatures aren&apos;t saved yet.</p>}
        </div>
    );
}
