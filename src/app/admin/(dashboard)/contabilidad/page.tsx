import { Suspense } from 'react';
import AccountingScreen from '@/components/admin/contabilidad/AccountingScreen';

export default function ContabilidadPage() {
    return (
        <Suspense>
            <AccountingScreen />
        </Suspense>
    );
}
