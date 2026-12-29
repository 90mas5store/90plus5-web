'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { groupActivity, toEntry, type AdminLogRow } from '@/lib/audit/activity';
import { ADMIN_LOG_AREAS } from '@/lib/config/adminLog';

const PAGE = 40;

interface Page {
    data: AdminLogRow[] | null;
    error: unknown;
}

/** Pide uno de más para saber si quedan otros. */
async function fetchPage(supabase: SupabaseClient, area: string, person: string, after?: AdminLogRow): Promise<Page> {
    let query = supabase
        .from('admin_logs')
        .select('id, admin_email, action, details, created_at')
        .order('created_at', { ascending: false })
        .limit(PAGE + 1);
    const actions = ADMIN_LOG_AREAS.find(({ value }) => value === area)?.actions;
    if (actions) query = query.in('action', [...actions]);
    if (person) query = query.eq('admin_email', person);
    if (after) query = query.lt('created_at', after.created_at);
    return query;
}

export function useActivity() {
    const [supabase] = useState(createClient);
    const [area, setArea] = useState('');
    const [person, setPerson] = useState('');
    const [people, setPeople] = useState<string[]>([]);
    const [rows, setRows] = useState<AdminLogRow[] | null>(null);
    const [hasMore, setHasMore] = useState(false);
    const [failed, setFailed] = useState(false);
    const [version, setVersion] = useState(0);
    const filter = `${area} ${person} ${version}`;
    const [answered, setAnswered] = useState('');
    const [loadingMore, setLoadingMore] = useState(false);
    const latest = useRef(filter);

    const show = ({ data, error }: Page, request: string, after?: AdminLogRow) => {
        setAnswered(request);
        setFailed(!!error);
        if (error) {
            console.error('[actividad]', error);
            return;
        }
        setHasMore(data.length > PAGE);
        setRows((current) => [...(after ? (current ?? []) : []), ...data.slice(0, PAGE)]);
    };

    useEffect(() => {
        latest.current = filter;
        // Si se cambia de filtro mientras tanto, esa respuesta ya no sirve
        fetchPage(supabase, area, person).then((page) => latest.current === filter && show(page, filter));
    }, [supabase, area, person, filter]);

    useEffect(() => {
        supabase
            .from('admin_whitelist')
            .select('email')
            .order('email')
            .then(({ data }) => setPeople((data ?? []).map(({ email }) => email).filter(Boolean)));
    }, [supabase]);

    const loadMore = async () => {
        setLoadingMore(true);
        const last = rows?.at(-1);
        const page = await fetchPage(supabase, area, person, last);
        if (latest.current === filter) show(page, filter, last);
        setLoadingMore(false);
    };
    const days = useMemo(() => (rows ? groupActivity(rows.map(toEntry)) : null), [rows]);
    return {
        days, people, area, setArea, person, setPerson, failed, hasMore, loadMore,
        busy: loadingMore || answered !== filter,
        retry: () => setVersion((current) => current + 1),
    };
}
