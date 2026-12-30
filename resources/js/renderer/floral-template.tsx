import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import InvitationExperience from '@/components/shared/InvitationExperience';
import type { InvitationConfig } from '@/lib/config-types';
import { useContohRenderer } from '../../invitations/_shared/lib/useContohRenderer';
import { APPEARANCE_VARIABLES, appearanceVariables } from './floral-appearance';
import SourceAssetNotice from './source-asset-notice';

declare const CONTOH_TEMPLATE_ID: string;

export default function FloralTemplate() {
    const { settings, submitResponse } = useContohRenderer<InvitationConfig>(CONTOH_TEMPLATE_ID);
    const style = settings?.style;
    useEffect(() => {
        const root = document.documentElement;
        for (const property of APPEARANCE_VARIABLES) root.style.removeProperty(property);
        for (const [property, value] of Object.entries(appearanceVariables(style ?? {}))) root.style.setProperty(property, value);
        root.dataset.contohAnimation = style?.animation === true ? 'on' : style?.animation === false ? 'off' : 'user';
        return () => {
            for (const property of APPEARANCE_VARIABLES) root.style.removeProperty(property);
            delete root.dataset.contohAnimation;
        };
    }, [style]);
    if (!settings) return <main style={{ minHeight: '100svh', display: 'grid', placeContent: 'center', color: 'var(--text)' }}><p>Menyiapkan undangan…</p><small>Buka preview melalui katalog Contoh.</small></main>;
    return <MotionConfig reducedMotion={style?.animation === true ? 'never' : style?.animation === false ? 'always' : 'user'}>
        <InvitationExperience config={settings.config} initiallyOpen={settings.mode === 'private'} videoUrl={settings.videoUrl} submitResponse={settings.mode === 'public' ? submitResponse : undefined} integrated />
        <SourceAssetNotice />
    </MotionConfig>;
}
