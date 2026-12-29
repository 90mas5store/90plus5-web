'use client'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useTransition, useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { INPUT } from '@/components/admin/surfaces'
import { isCurrentStatus, normalizeOrderStatus, ORDER_STATUS_LABELS } from '@/lib/config/orderStatus'

const LABEL = 'block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5'

/** Botón y panel van en la misma fila flexible: el panel ocupa el renglón de abajo, sin flotar sobre la lista. */
export default function OrderFilters() {
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const [, startTransition] = useTransition()
    const [open, setOpen] = useState(false)

    const status = normalizeOrderStatus(searchParams.get('status') || '')
    const start = searchParams.get('startDate') || ''
    const end = searchParams.get('endDate') || ''
    // Las etapas se eligen en las pestañas; acá solo cuenta un estado suelto
    const exactStatus = isCurrentStatus(status) ? status : ''
    const hasFilters = !!(exactStatus || start || end)

    const push = (params: URLSearchParams) => startTransition(() => router.push(`${pathname}?${params.toString()}`))

    const applyFilter = (key: string, value: string) => {
        const params = new URLSearchParams(searchParams.toString())
        if (value) params.set(key, value)
        else params.delete(key)
        params.delete('page')
        push(params)
    }

    const clearFilters = () => {
        const params = new URLSearchParams()
        const q = searchParams.get('q')
        if (q) params.set('q', q)
        push(params)
        setOpen(false)
    }

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-label="Filtros por estado y fecha"
                className={`w-11 h-11 inline-flex items-center justify-center rounded-xl border transition-all active:scale-[0.98] ${
                    hasFilters || open
                        ? 'border-white/30 bg-white/15 text-white'
                        : 'border-white/[0.08] bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white'
                }`}
            >
                <SlidersHorizontal className="w-4 h-4" />
            </button>

            {open && (
                <div className="basis-full grid grid-cols-2 md:grid-cols-3 gap-3 pt-3 border-t border-white/[0.06]">
                    <div className="col-span-2 md:col-span-1">
                        <label htmlFor="filter-status" className={LABEL}>Estado exacto</label>
                        <select id="filter-status" value={exactStatus} onChange={(e) => applyFilter('status', e.target.value)} className={INPUT}>
                            <option value="">Cualquiera</option>
                            {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                    </div>
                    <div className="min-w-0">
                        <label htmlFor="filter-start" className={LABEL}>Desde</label>
                        <input id="filter-start" type="date" value={start} onChange={(e) => applyFilter('startDate', e.target.value)} className={INPUT} />
                    </div>
                    <div className="min-w-0">
                        <label htmlFor="filter-end" className={LABEL}>Hasta</label>
                        <input id="filter-end" type="date" value={end} onChange={(e) => applyFilter('endDate', e.target.value)} className={INPUT} />
                    </div>
                    {hasFilters && (
                        <button type="button" onClick={clearFilters} className="col-span-2 md:col-span-3 min-h-[44px] text-xs font-semibold text-neutral-400 hover:text-white text-left">
                            Limpiar filtros
                        </button>
                    )}
                </div>
            )}
        </>
    )
}
