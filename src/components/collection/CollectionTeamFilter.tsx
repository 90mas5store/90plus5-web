import Image from 'next/image';
import type { CollectionTeam } from '@/lib/collections/teamFilter';

interface CollectionTeamFilterProps {
    teams: CollectionTeam[];
    selected: string | null;
    onSelect: (team: string | null) => void;
}

/** Escudo y nombre de cada equipo, como en el catálogo. */
export default function CollectionTeamFilter({ teams, selected, onSelect }: CollectionTeamFilterProps) {
    const optionClass = (active: boolean) =>
        `flex shrink-0 items-center gap-2 border-b-2 py-2 text-sm font-bold transition-colors ${
            active ? 'border-white text-white' : 'border-transparent text-white/70 hover:text-white'
        }`;

    return (
        <div role="group" aria-label="Filtrar por equipo" className="-mx-4 flex gap-5 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
            <button type="button" aria-pressed={!selected} onClick={() => onSelect(null)} className={optionClass(!selected)}>
                Todos
            </button>
            {teams.map(({ name, logo }) => (
                <button
                    key={name}
                    type="button"
                    aria-pressed={selected === name}
                    onClick={() => onSelect(selected === name ? null : name)}
                    className={optionClass(selected === name)}
                >
                    {logo && <Image src={logo} alt="" width={24} height={24} className="h-6 w-6 object-contain" />}
                    {name}
                </button>
            ))}
        </div>
    );
}
