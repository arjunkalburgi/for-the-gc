'use client';

import dynamic from 'next/dynamic';
import { NotionRenderer } from 'react-notion-x';
import type { ExtendedRecordMap } from 'notion-types';
// This stylesheet defines :root variables (--bg-color, --fg-color, ...). Keep it out of NotionPage so the
// block-based renderer never loads it.
import 'react-notion-x/src/styles.css';

const Code = dynamic(() => import('react-notion-x/build/third-party/code').then(m => m.Code));
const Collection = dynamic(() => import('react-notion-x/build/third-party/collection').then(m => m.Collection));
const Equation = dynamic(() => import('react-notion-x/build/third-party/equation').then(m => m.Equation));
const Modal = dynamic(() => import('react-notion-x/build/third-party/modal').then(m => m.Modal), { ssr: false });

function NullComponent() {
    return null;
}

export default function RecordMapRenderer({ recordMap }: { recordMap: ExtendedRecordMap }) {
    return (
        <NotionRenderer
            recordMap={recordMap}
            fullPage={false}
            darkMode={false}
            components={{ Code, Collection, Equation, Property: NullComponent, Modal }}
        />
    );
}
