import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { CARD } from '@/components/admin/surfaces';

/** Marco de las páginas de ingreso al panel que no son el login. */
export default function AdminAuthCard({ title, description, children }: { title: string; description: string; children: ReactNode }) {
    return (
        <main className="flex min-h-dvh items-center justify-center bg-[#07080a] p-4 text-white">
            <div className={`${CARD} w-full max-w-md`}>
                <span className="mb-4 inline-flex rounded-xl border border-primary/20 bg-primary/10 p-2 text-primary">
                    <ShieldCheck className="h-5 w-5" />
                </span>
                <h1 className="text-xl font-black tracking-tight sm:text-2xl">{title}</h1>
                <p className="mb-6 mt-1.5 text-sm leading-relaxed text-neutral-400">{description}</p>
                {children}
            </div>
        </main>
    );
}
