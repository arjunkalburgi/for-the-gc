import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

/**
 * Interactive components that a Notion post can embed.
 *
 * In Notion, add a code block containing exactly:
 *
 *     interactive: outfit-lab
 *
 * and the renderer swaps it for the matching component below. To add a new one,
 * build it under components/interactive/<name>/ and register it here.
 */
export const interactiveRegistry: Record<string, ComponentType> = {
    'outfit-lab': dynamic(() => import('./outfit-lab/OutfitLab')),
    'small-phone-petition': dynamic(() => import('./small-phone-petition/SmallPhonePetitionSignup')),
};

const MARKER = /^interactive:\s*([a-z0-9-]+)$/i;

/** Returns the registry key if the text is an interactive marker, otherwise null. */
export function parseInteractiveKey(text: string): string | null {
    const match = text.trim().match(MARKER);
    return match ? match[1].toLowerCase() : null;
}
