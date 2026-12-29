import { Trash2 } from 'lucide-react';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import Switch from '@/components/admin/ui/Switch';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
import type { LeagueDefinition } from '@/lib/matchdayLeagues';
import type { TorneosManager } from './useTorneosManager';

const NO_FLAG = '🏆';

interface LeagueRowProps {
    league: LeagueDefinition;
    manager: TorneosManager;
}

/** Un torneo: encenderlo, apagarlo o agregarlo si todavía no está. */
export default function LeagueRow({ league, manager }: LeagueRowProps) {
    const { slug, name, country, flag } = league;
    const isCustom = manager.isCustom(slug);
    return (
        <ListRow title={name} details={[country, isCustom && 'agregado por vos']} icon={<span aria-hidden className="text-lg">{flag || NO_FLAG}</span>}>
            {isCustom && <IconButton icon={Trash2} label={`Quitar ${name}`} danger onClick={() => manager.remove(slug)} />}
            {manager.isFollowed(slug) ? (
                <Switch hideLabel label={name} checked={manager.isOn(slug)} onChange={(isOn) => manager.toggle(slug, isOn)} />
            ) : (
                <button type="button" onClick={() => manager.add(league)} aria-label={`Agregar ${name}`} className={ADD_BUTTON}>
                    Agregar
                </button>
            )}
        </ListRow>
    );
}
