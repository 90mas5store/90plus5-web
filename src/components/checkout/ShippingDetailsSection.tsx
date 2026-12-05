'use client';

import { useState } from 'react';
import { ChevronDown, AlertCircle, Navigation, Check, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from '@/lib/motion';
import { CheckoutFormData, CheckoutFormErrors } from '@/types/checkout';

interface ShippingDetailsSectionProps {
    formData: CheckoutFormData;
    errores: CheckoutFormErrors;
    uniqueDepartments: string[];
    municipalities: string[];
    onDepartmentChange: (department: string) => void;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
    onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
    onDetectLocation: () => void;
    isOpen: boolean;
    onToggle: () => void;
    onContinue?: () => void;
}

export default function ShippingDetailsSection({
    formData,
    errores,
    uniqueDepartments,
    municipalities,
    onDepartmentChange,
    onChange,
    onBlur,
    onDetectLocation,
    isOpen,
    onToggle,
    onContinue,
}: ShippingDetailsSectionProps) {
    const [isLocating, setIsLocating] = useState(false);

    const handleLocateClick = async (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsLocating(true);
        try {
            await onDetectLocation();
        } finally {
            setTimeout(() => setIsLocating(false), 800);
        }
    };

    const isTegucigalpa =
        formData.departamento === 'Francisco Morazán' && formData.municipio === 'Distrito Central';
    const isComplete = Boolean(
        formData.departamento && formData.municipio && formData.direccion.trim().length >= 5
    );

    const summaryText = formData.municipio
        ? [
              `${formData.municipio}, ${formData.departamento}`,
              isTegucigalpa ? 'Envío gratis' : 'Envío nacional',
          ].join(' · ')
        : '';

    return (
        <section
            id="section-entrega"
            className="relative bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl scroll-mt-24 transition-all overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent"
        >
            {/* Header del Paso 2 */}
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
                        {isComplete && !isOpen ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : '2'}
                    </span>

                    <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                            Lugar de Entrega
                        </h2>
                        {!isOpen && summaryText && (
                            <p className="text-xs text-zinc-400 truncate mt-0.5">{summaryText}</p>
                        )}
                    </div>
                </div>

                {!isOpen && (
                    <span className="text-xs font-semibold text-zinc-400 hover:text-white shrink-0">
                        {isComplete ? 'Editar' : 'Completar'}
                    </span>
                )}
            </button>

            {/* Contenido del Paso 2 */}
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
                            {/* Barra ligera GPS */}
                            <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                                <span>
                                    {isTegucigalpa
                                        ? 'Envío local en Tegucigalpa · Gratis'
                                        : 'Envío nacional a todo Honduras'}
                                </span>
                                <button
                                    onClick={handleLocateClick}
                                    type="button"
                                    disabled={isLocating}
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer shrink-0"
                                >
                                    <Navigation
                                        className={`w-3.5 h-3.5 text-primary ${isLocating ? 'animate-spin' : ''}`}
                                    />
                                    <span>{isLocating ? 'Detectando...' : 'Usar GPS'}</span>
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                {/* Departamento */}
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                                        <span>Departamento *</span>
                                        {errores.departamento && (
                                            <span className="text-rose-400 text-[11px] font-semibold flex items-center gap-1 normal-case tracking-normal">
                                                <AlertCircle className="w-3 h-3" /> Requerido
                                            </span>
                                        )}
                                    </label>
                                    <div className="relative">
                                        <select
                                            name="departamento"
                                            value={formData.departamento}
                                            onChange={(e) => onDepartmentChange(e.target.value)}
                                            onBlur={onBlur}
                                            className={`w-full px-3.5 py-2.5 sm:py-3 rounded-xl bg-black/45 border text-base sm:text-sm text-white appearance-none cursor-pointer outline-none transition-all ${
                                                errores.departamento
                                                    ? 'border-rose-500/60'
                                                    : 'border-white/[0.08] hover:border-white/20 focus:border-white/35'
                                            }`}
                                        >
                                            <option value="" className="bg-[#121318] text-zinc-400">
                                                Selecciona...
                                            </option>
                                            {uniqueDepartments.map((dep) => (
                                                <option key={dep} value={dep} className="bg-[#121318] text-white">
                                                    {dep}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
                                    </div>
                                </div>

                                {/* Municipio */}
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                                        <span>Municipio *</span>
                                        {isTegucigalpa ? (
                                            <span className="text-emerald-400 text-[11px] font-bold normal-case tracking-normal">
                                                Envío gratis
                                            </span>
                                        ) : errores.municipio ? (
                                            <span className="text-rose-400 text-[11px] font-semibold flex items-center gap-1 normal-case tracking-normal">
                                                <AlertCircle className="w-3 h-3" /> Requerido
                                            </span>
                                        ) : null}
                                    </label>
                                    <div className="relative">
                                        <select
                                            name="municipio"
                                            value={formData.municipio}
                                            onChange={onChange}
                                            onBlur={onBlur}
                                            disabled={!formData.departamento}
                                            className={`w-full px-3.5 py-2.5 sm:py-3 rounded-xl bg-black/45 border text-base sm:text-sm text-white appearance-none cursor-pointer outline-none transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                                                errores.municipio
                                                    ? 'border-rose-500/60'
                                                    : 'border-white/[0.08] hover:border-white/20 focus:border-white/35'
                                            }`}
                                        >
                                            <option value="" className="bg-[#121318] text-zinc-400">
                                                {formData.departamento ? 'Selecciona...' : 'Elige departamento'}
                                            </option>
                                            {formData.departamento &&
                                                municipalities.map((mun) => (
                                                    <option key={mun} value={mun} className="bg-[#121318] text-white">
                                                        {mun}
                                                    </option>
                                                ))}
                                        </select>
                                        <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
                                    </div>
                                </div>

                                {/* Dirección Exacta */}
                                <div className="space-y-1.5 sm:col-span-2">
                                    <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                                        <span>Dirección exacta *</span>
                                        {errores.direccion && (
                                            <span className="text-rose-400 text-[11px] font-semibold flex items-center gap-1 normal-case tracking-normal">
                                                <AlertCircle className="w-3 h-3" /> Requerido
                                            </span>
                                        )}
                                    </label>
                                    <textarea
                                        name="direccion"
                                        rows={2}
                                        value={formData.direccion}
                                        onChange={onChange}
                                        onBlur={onBlur}
                                        placeholder="Colonia, calle, número de casa y referencias..."
                                        className={`w-full px-3.5 py-2.5 sm:py-3 rounded-xl bg-black/45 border text-base sm:text-sm text-white placeholder-zinc-500 outline-none transition-all resize-none ${
                                            errores.direccion
                                                ? 'border-rose-500/60'
                                                : 'border-white/[0.08] hover:border-white/20 focus:border-white/35'
                                        }`}
                                    />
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
                                        <span>Continuar a pago</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </section>
    );
}
