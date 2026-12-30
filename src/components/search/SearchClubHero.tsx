import { ArrowRight } from 'lucide-react';
import TeamLogo from '@/components/TeamLogo';
import SearchLink from '@/components/search/SearchLink';
import { buildCatalogHref } from '@/lib/seo/catalogRoutes';
import type { QuickClub } from '@/types/search';

interface SearchClubHeroProps {
    club: QuickClub;
    onOpen: (href: string) => void;
}

/** Acceso a todo lo del club cuando la búsqueda solo muestra una parte. */
export default function SearchClubHero({ club, onOpen }: SearchClubHeroProps) {
    return (
        <SearchLink
            href={buildCatalogHref({ query: club.query })}
            onOpen={onOpen}
            className="flex min-h-14 items-center gap-3 px-6 py-2.5 transition-colors hover:bg-white/5 active:bg-white/[0.08]"
        >
            <TeamLogo src={club.logoUrl} alt="" size={28} className="h-7 w-7 shrink-0 object-contain" />
            <span className="min-w-0 flex-1 text-sm font-semibold text-white">{club.name}</span>
            <span className="flex shrink-0 items-center gap-1.5 text-xs text-neutral-300">
                {club.count === 1 ? 'Ver el modelo' : `Ver los ${club.count} modelos`}
                <ArrowRight className="h-4 w-4" />
            </span>
        </SearchLink>
    );
}
