'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2, TriangleAlert, X, Loader2 } from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from '@/lib/motion'
import Portal from '@/components/ui/Portal'
import { deleteOrderAction } from '@/app/admin/actions'

interface DeleteOrderButtonProps {
    orderId: string
    orderRef: string // ej: "A1B2C3D4"
}

export default function DeleteOrderButton({ orderId, orderRef }: DeleteOrderButtonProps) {
    const router = useRouter()
    const prefersReducedMotion = useReducedMotion()
    const [modalOpen, setModalOpen] = useState(false)
    const [confirmText, setConfirmText] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const inputRef = useRef<HTMLInputElement>(null)

    const CONFIRM_WORD = 'ELIMINAR'
    const isConfirmed = confirmText.trim().toUpperCase() === CONFIRM_WORD

    const openModal = () => {
        setConfirmText('')
        setError('')
        setModalOpen(true)
    }

    // Focus el input al abrir el modal
    useEffect(() => {
        if (!modalOpen) return
        const timer = setTimeout(() => inputRef.current?.focus(), 120)
        return () => clearTimeout(timer)
    }, [modalOpen])

    // Cerrar con Escape solo cuando está abierto y no está eliminando
    useEffect(() => {
        if (!modalOpen) return
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !loading) setModalOpen(false)
        }
        window.addEventListener('keydown', handleKey)
        return () => window.removeEventListener('keydown', handleKey)
    }, [modalOpen, loading])

    const handleDelete = async () => {
        if (!isConfirmed || loading) return
        setLoading(true)
        setError('')

        try {
            const result = await deleteOrderAction(orderId)

            if (result.success) {
                setModalOpen(false)
                router.push('/admin/orders')
                router.refresh()
            } else {
                setError(result.error || 'Ocurrió un error inesperado.')
                setLoading(false)
            }
        } catch (err) {
            console.error('Error al eliminar pedido:', err)
            setError('Error de conexión al eliminar el pedido.')
            setLoading(false)
        }
    }

    return (
        <>
            {/* ── Botón de apertura ── */}
            <button
                id="delete-order-btn"
                type="button"
                onClick={openModal}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl
                           bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 hover:border-rose-500/40
                           text-rose-400 hover:text-rose-300 font-bold text-xs sm:text-sm transition-all duration-200
                           active:scale-[0.98] group cursor-pointer"
            >
                <Trash2 className="w-4 h-4 group-hover:scale-110 transition-transform" />
                Eliminar pedido definitivamente
            </button>

            {/* ── Modal de confirmación (montado en document.body vía Portal para evitar recorte por backdrop-blur/overflow-hidden) ── */}
            <Portal>
                <AnimatePresence>
                    {modalOpen && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4 bg-black/80 backdrop-blur-md"
                            onClick={() => { if (!loading) setModalOpen(false) }}
                        >
                            <motion.div
                                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.97 }}
                                animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.97 }}
                                transition={
                                    prefersReducedMotion
                                        ? { duration: 0.16 }
                                        : { type: 'spring', bounce: 0, duration: 0.32 }
                                }
                                onClick={(e) => e.stopPropagation()}
                                className="relative w-full sm:max-w-md bg-[#0a0c10] border-t sm:border border-rose-500/25 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-rose-400/40 before:to-transparent"
                            >
                                {/* Grab handle móvil */}
                                <div className="sm:hidden flex justify-center pt-2.5 pb-1">
                                    <span className="w-10 h-1 rounded-full bg-white/20" />
                                </div>

                                <div className="p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                                    {/* Cerrar */}
                                    <button
                                        type="button"
                                        disabled={loading}
                                        onClick={() => setModalOpen(false)}
                                        aria-label="Cerrar"
                                        className="absolute top-4 right-4 p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-40 cursor-pointer"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>

                                    {/* Icono */}
                                    <div className="w-12 h-12 bg-rose-500/10 border border-rose-500/25 rounded-2xl flex items-center justify-center mb-4 mx-auto">
                                        <TriangleAlert className="w-6 h-6 text-rose-400" />
                                    </div>

                                    {/* Título */}
                                    <h2 className="text-lg sm:text-xl font-black text-white text-center tracking-tight mb-1.5">
                                        ¿Eliminar pedido permanentemente?
                                    </h2>
                                    <p className="text-neutral-400 text-xs sm:text-sm text-center leading-relaxed mb-5">
                                        El pedido{' '}
                                        <span className="font-mono font-bold text-white">
                                            #{orderRef}
                                        </span>{' '}
                                        y todos sus pagos, notas e historial serán eliminados{' '}
                                        <strong className="text-rose-400">para siempre</strong>. Esta acción no se puede deshacer.
                                    </p>

                                    {/* Campo de confirmación */}
                                    <div className="mb-4">
                                        <label className="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider mb-1.5">
                                            Escribe{' '}
                                            <span className="font-mono text-rose-400">{CONFIRM_WORD}</span>{' '}
                                            para confirmar
                                        </label>
                                        <input
                                            ref={inputRef}
                                            type="text"
                                            autoComplete="off"
                                            autoCapitalize="characters"
                                            value={confirmText}
                                            onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
                                            onKeyDown={(e) => { if (e.key === 'Enter') handleDelete() }}
                                            placeholder={CONFIRM_WORD}
                                            disabled={loading}
                                            className="w-full bg-black/50 border border-white/[0.1] rounded-xl px-3.5 py-2.5
                                                       text-sm text-white font-mono placeholder:text-neutral-600
                                                       outline-none focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/30
                                                       transition-all disabled:opacity-50"
                                        />
                                    </div>

                                    {/* Error */}
                                    {error && (
                                        <div className="mb-4 px-3.5 py-2.5 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-300 text-xs">
                                            {error}
                                        </div>
                                    )}

                                    {/* Acciones */}
                                    <div className="flex gap-2.5 pt-1">
                                        <button
                                            type="button"
                                            onClick={() => setModalOpen(false)}
                                            disabled={loading}
                                            className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/[0.08]
                                                       text-neutral-300 hover:text-white font-bold text-xs sm:text-sm
                                                       active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleDelete}
                                            disabled={!isConfirmed || loading}
                                            className="flex-[1.3] py-3 rounded-xl font-extrabold text-xs sm:text-sm transition-all duration-200
                                                       flex items-center justify-center gap-2 active:scale-[0.98]
                                                       bg-rose-600 hover:bg-rose-500 text-white shadow-sm cursor-pointer
                                                       disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-rose-600"
                                        >
                                            {loading ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                    Eliminando...
                                                </>
                                            ) : (
                                                <>
                                                    <Trash2 className="w-4 h-4" />
                                                    Eliminar definitivamente
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </Portal>
        </>
    )
}
