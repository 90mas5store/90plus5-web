import { LogOut } from 'lucide-react';
import { SECONDARY } from '@/components/admin/surfaces';

export default function SignOutButton() {
    return (
        <form action="/auth/signout" method="post">
            <button type="submit" className={`${SECONDARY} min-h-11 w-full`}>
                <LogOut aria-hidden className="h-4 w-4" />
                Cerrar sesión
            </button>
        </form>
    );
}
