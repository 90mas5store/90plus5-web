import AlertSignup from './AlertSignup';
import { formatCutoff, getNextCutoff } from '@/lib/config/orderCycle';
import { getAvailableAlerts } from '@/lib/customerAlertsSettings';
import { getOrderPolicy } from '@/lib/orderPolicySettings';

/** En la página de un equipo, sus modelos nuevos; en el resto del catálogo, el próximo cierre. */
export default async function CatalogAlertSignup({ team }: { team: { slug: string; name: string } | null }) {
    const available = await getAvailableAlerts();
    if (team && available.team) return <AlertSignup key={team.slug} topic="team" teamSlug={team.slug} teamName={team.name} />;
    if (available.closing) return <AlertSignup key="closing" topic="closing" cutoff={formatCutoff(getNextCutoff(await getOrderPolicy()))} />;
    return null;
}
