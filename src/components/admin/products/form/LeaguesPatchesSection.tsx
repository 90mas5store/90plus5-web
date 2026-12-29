import type { ProductForm } from '../useProductForm';
import ChosenList from './ChosenList';
import FormSection from '@/components/admin/ui/FormSection';

const countPatches = (count: number) => (count === 0 ? 'sin parches' : count === 1 ? '1 parche' : `${count} parches`);

export default function LeaguesPatchesSection({ form }: { form: ProductForm }) {
    const { catalogs, draft } = form;
    const { selectedLeagues, productPatches } = draft;
    const leagueNames = new Map(catalogs.leagues.map((league) => [league.id, league.name]));

    const leagues = catalogs.leagues.filter((league) => !league.deleted_at || selectedLeagues.has(league.id));
    const patches = catalogs.allPatches
        .filter((patch) => !patch.category_id || !draft.formData.category_id || patch.category_id === draft.formData.category_id || productPatches.has(patch.id))
        .map((patch) => ({ id: patch.id, name: patch.name, detail: leagueNames.get(patch.competition_id ?? '') }));

    const chosenLeagues = leagues.filter((league) => selectedLeagues.has(league.id)).map((league) => league.name);
    const summary = [chosenLeagues.join(', ') || 'Sin liga', countPatches(patches.filter((p) => productPatches.has(p.id)).length)].join(' · ');

    return (
        <FormSection title="Ligas y parches" summary={summary} collapsed>
            <div className="space-y-6">
                <ChosenList
                    title="Ligas"
                    pickerTitle="Ligas y torneos"
                    items={leagues}
                    selected={selectedLeagues}
                    emptyText="Sin liga, no aparece al filtrar por liga."
                    onToggle={form.toggleLeague}
                />
                <ChosenList
                    title="Parches"
                    pickerTitle="Parches"
                    items={patches}
                    selected={productPatches}
                    emptyText="El cliente no va a poder agregar parches."
                    onToggle={form.togglePatch}
                />
            </div>
        </FormSection>
    );
}
