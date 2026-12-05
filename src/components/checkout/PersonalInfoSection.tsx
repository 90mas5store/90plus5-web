'use client';

import { User, Mail, Phone, AlertCircle, Check, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from '@/lib/motion';
import { CheckoutFormData, CheckoutFormErrors } from '@/types/checkout';

interface PersonalInfoSectionProps {
    formData: CheckoutFormData;
    errores: CheckoutFormErrors;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
    onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
    isOpen: boolean;
    onToggle: () => void;
    onContinue?: () => void;
}

export default function PersonalInfoSection({
    formData,
    errores,
    onChange,
    onBlur,
    isOpen,
    onToggle,
    onContinue,
}: PersonalInfoSectionProps) {
    const isComplete = Boolean(
        formData.nombre.trim() &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.correo.trim()) &&
        formData.telefono.replace(/\D/g, '').length >= 8
    );

    const summaryText = [
        formData.nombre.trim(),
        formData.telefono.trim() ? `+504 ${formData.telefono.trim()}` : null,
        formData.correo.trim(),
    ]
        .filter(Boolean)
        .join(' · ');

    return (
        <section
            id="section-contacto"
            className="relative bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl scroll-mt-24 transition-all overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent"
        >
            {/* Header del Paso 1 */}
            <button
                type="button"
                onClick={onToggle}
                className="w-full flex items-center justify-between gap-3 p-4 sm:p-6 text-left cursor-pointer select-none hover:bg-white/[0.02] transition-colors"
            >
                <div className="flex items-center gap-3 min-w-0">
                    <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 transition-colors ${
                            isComplete
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : isOpen
                                    ? 'bg-white text-black'
                                    : 'bg-white/[0.06] text-zinc-400'
                        }`}
                    >
                        {isComplete && !isOpen ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : '1'}
                    </span>

                    <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                            Contacto
                        </h2>
                        {!isOpen && summaryText && (
                            <p className="text-xs text-zinc-400 truncate mt-0.5">
                                {summaryText}
                            </p>
                        )}
                    </div>
                </div>

                {!isOpen && (
                    <span className="text-xs font-semibold text-zinc-400 hover:text-white shrink-0">
                        {isComplete ? 'Editar' : 'Completar'}
                    </span>
                )}
            </button>

            {/* Contenido del Paso 1 */}
            <AnimatePresence initial={false}>
                {isOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden border-t border-white/[0.06]"
                    >
                        <div className="p-4 sm:p-6 pt-4 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                {/* Nombre Completo */}
                                <div className="space-y-1.5 sm:col-span-2">
                                    <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                                        <span>Nombre completo *</span>
                                        {errores.nombre && (
                                            <span className="text-rose-400 text-[11px] font-semibold flex items-center gap-1 normal-case tracking-normal">
                                                <AlertCircle className="w-3 h-3" /> Requerido
                                            </span>
                                        )}
                                    </label>
                                    <div className="relative">
                                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
                                        <input
                                            type="text"
                                            name="nombre"
                                            autoComplete="name"
                                            value={formData.nombre}
                                            onChange={onChange}
                                            onBlur={onBlur}
                                            placeholder="Ej. Juan Pérez"
                                            className={`w-full pl-10 pr-3.5 py-2.5 sm:py-3 rounded-xl bg-black/45 border text-base sm:text-sm text-white placeholder-zinc-500 outline-none transition-all ${
                                                errores.nombre
                                                    ? 'border-rose-500/60'
                                                    : 'border-white/[0.08] hover:border-white/20 focus:border-white/35'
                                            }`}
                                        />
                                    </div>
                                </div>

                                {/* WhatsApp / Teléfono */}
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                                        <span>WhatsApp / Teléfono *</span>
                                        {errores.telefono && (
                                            <span className="text-rose-400 text-[11px] font-semibold flex items-center gap-1 normal-case tracking-normal">
                                                <AlertCircle className="w-3 h-3" /> 8 dígitos
                                            </span>
                                        )}
                                    </label>
                                    <div className="relative flex items-center">
                                        <div className="absolute left-3.5 z-10 flex items-center gap-1 text-xs font-semibold text-zinc-400 pointer-events-none select-none font-mono">
                                            <Phone className="w-3.5 h-3.5 text-zinc-500" />
                                            <span>+504</span>
                                        </div>
                                        <input
                                            type="tel"
                                            name="telefono"
                                            autoComplete="tel"
                                            inputMode="numeric"
                                            value={formData.telefono}
                                            onChange={onChange}
                                            onBlur={onBlur}
                                            placeholder="9999-9999"
                                            maxLength={9}
                                            className={`w-full pl-[4.75rem] pr-3.5 py-2.5 sm:py-3 rounded-xl bg-black/45 border text-base sm:text-sm text-white font-mono placeholder-zinc-500 outline-none transition-all ${
                                                errores.telefono
                                                    ? 'border-rose-500/60'
                                                    : 'border-white/[0.08] hover:border-white/20 focus:border-white/35'
                                            }`}
                                        />
                                    </div>
                                </div>

                                {/* Correo Electrónico */}
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                                        <span>Correo electrónico *</span>
                                        {errores.correo && (
                                            <span className="text-rose-400 text-[11px] font-semibold flex items-center gap-1 normal-case tracking-normal">
                                                <AlertCircle className="w-3 h-3" /> Inválido
                                            </span>
                                        )}
                                    </label>
                                    <div className="relative">
                                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
                                        <input
                                            type="email"
                                            name="correo"
                                            autoComplete="email"
                                            inputMode="email"
                                            value={formData.correo}
                                            onChange={onChange}
                                            onBlur={onBlur}
                                            placeholder="juan@ejemplo.com"
                                            className={`w-full pl-10 pr-3.5 py-2.5 sm:py-3 rounded-xl bg-black/45 border text-base sm:text-sm text-white placeholder-zinc-500 outline-none transition-all ${
                                                errores.correo
                                                    ? 'border-rose-500/60'
                                                    : 'border-white/[0.08] hover:border-white/20 focus:border-white/35'
                                            }`}
                                        />
                                    </div>
                                </div>
                            </div>

                            {onContinue && (
                                <div className="pt-1 flex justify-end">
                                    <button
                                        type="button"
                                        onClick={onContinue}
                                        disabled={!isComplete}
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs sm:text-sm font-bold transition-all active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                        <span>Continuar a entrega</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Honeypot invisible (siempre presente en el DOM) */}
            <div className="hidden absolute opacity-0 -z-50 h-0 w-0 overflow-hidden" aria-hidden="true">
                <label htmlFor="description">Business Address</label>
                <input
                    type="text"
                    id="description"
                    name="description"
                    value={formData.description || ''}
                    onChange={onChange}
                    tabIndex={-1}
                    autoComplete="off"
                />
            </div>
        </section>
    );
}
