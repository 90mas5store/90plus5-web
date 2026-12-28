import TrackingPageContent from '@/components/rastreo/TrackingPageContent';
import { TRACKING_TOPIC_ID } from '@/lib/config/helpCenter';
import { getHelpTopics } from '@/lib/helpSettings';

// Las preguntas salen del admin
export const revalidate = 3600;

export default async function RastreoPage() {
    const topics = await getHelpTopics();
    return <TrackingPageContent helpItems={topics.find(({ id }) => id === TRACKING_TOPIC_ID)?.items ?? []} />;
}
