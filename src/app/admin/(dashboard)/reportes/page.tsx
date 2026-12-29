import { redirect } from 'next/navigation';
import { ADMIN_ROUTES } from '@/lib/config/routes';

/** La lista de fábrica vive en Camisas; esta dirección se conserva para enlaces guardados. */
export default function ReportesPage() {
    redirect(ADMIN_ROUTES.shirts);
}
