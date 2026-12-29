import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { ADMIN_ROUTES } from '@/lib/config/routes';

/** Aviso mientras la cuenta entre solo con contraseña. */
export default function TwoFactorNotice() {
    return (
        <Link
            href={ADMIN_ROUTES.security}
            className="mb-4 flex items-center gap-3 rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200 transition-colors hover:bg-amber-500/15"
        >
            <ShieldAlert className="h-5 w-5 shrink-0 text-amber-400" />
            <span>
                Tu cuenta entra solo con contraseña. <strong className="font-bold text-white">Activá la verificación en dos pasos</strong>
            </span>
        </Link>
    );
}
