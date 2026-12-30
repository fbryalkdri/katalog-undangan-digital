import InvitationExperience from '@/components/shared/InvitationExperience';
import config from 'contoh-source-config';
import SourceAssetNotice from './source-asset-notice';

export default function SourceTemplate() {
    return <>
        <InvitationExperience config={config} />
        <SourceAssetNotice />
    </>;
}
