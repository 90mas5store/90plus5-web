import { useEffect, useState } from 'react';
import type { PickerItem } from '@/components/admin/ui/PickerSheet';
import { createClient } from '@/lib/supabase/client';

const TABLES = ['categories', 'leagues', 'teams'] as const;
type Options = Record<(typeof TABLES)[number], PickerItem[]>;

/** Categorías, ligas y equipos a los que se puede limitar un cupón. */
export function useScopeOptions() {
    const [supabase] = useState(createClient);
    const [options, setOptions] = useState<Options>({ categories: [], leagues: [], teams: [] });

    useEffect(() => {
        TABLES.forEach(async (table) => {
            const { data, error } = await supabase.from(table).select('id, name').is('deleted_at', null).eq('active', true).order('name');
            if (error) console.error(`No se pudo cargar ${table}:`, error);
            else setOptions((prev) => ({ ...prev, [table]: data }));
        });
    }, [supabase]);

    return options;
}
