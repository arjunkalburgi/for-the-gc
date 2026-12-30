'use client';

import posthog from 'posthog-js';
import { useEffect } from 'react';
import { POSTHOG_HOST, POSTHOG_KEY } from '../../lib/services';

export default function Analytics() {
    useEffect(() => {
        // Skip local builds so testing doesn't show up as readers.
        if (!POSTHOG_KEY || ['localhost', '127.0.0.1'].includes(location.hostname) || posthog.__loaded) return;
        posthog.init(POSTHOG_KEY, {
            api_host: POSTHOG_HOST,
            capture_pageview: 'history_change',
            disable_session_recording: true,
        });
        posthog.register({ environment: process.env.NEXT_PUBLIC_PREVIEW ? 'preview' : 'production' });
    }, []);
    return null;
}
