import { createRoot } from 'react-dom/client';
import ContohInvitation from 'contoh-template';
import InteractionAudio from '../../invitations/_shared/components/InteractionAudio';
import { installOpeningBridge } from '../../invitations/_shared/lib/opening-bridge';
import '../../../public/assets/invitation-motion-policy.js';
import MasterMotionFrame from '../../invitations/_shared/components/MasterMotionFrame';
import {shouldApplyMasterMotion} from '../../invitations/_shared/lib/master-motion-policy.mjs';

declare const CONTOH_RENDERER_FONTS: string;
declare const CONTOH_TEMPLATE_ID: string;
declare const CONTOH_ENABLE_OPENING: boolean;
if (CONTOH_ENABLE_OPENING) installOpeningBridge(CONTOH_TEMPLATE_ID);
const invitation=<><InteractionAudio/><ContohInvitation /></>;
createRoot(document.getElementById('contoh-renderer-root')!).render(shouldApplyMasterMotion(CONTOH_TEMPLATE_ID)?<MasterMotionFrame templateId={CONTOH_TEMPLATE_ID}>{invitation}</MasterMotionFrame>:invitation);

if (CONTOH_RENDERER_FONTS) {
    const fonts = document.createElement('link');
    fonts.rel = 'stylesheet';
    fonts.href = CONTOH_RENDERER_FONTS;
    document.head.append(fonts);
}
