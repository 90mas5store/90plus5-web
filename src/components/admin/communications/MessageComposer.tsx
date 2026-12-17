'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, ImagePlus, Loader2, Tag, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';
import { uploadToStorage } from '@/lib/images/uploadToStorage';
import { COMMUNICATION_PRESETS } from '@/lib/communications/templates';
import type {
    ActiveCouponOption,
    CommunicationComposePayload,
    TemplateKey,
} from '@/lib/communications/types';
import FluidSegmentedControl from './FluidSegmentedControl';

interface MessageComposerProps {
    value: CommunicationComposePayload;
    onChange: (next: CommunicationComposePayload) => void;
    coupons: ActiveCouponOption[];
    hasOrderLinkedRecipients: boolean;
}

const TEMPLATE_OPTIONS: { value: TemplateKey; label: string }[] = [
    { value: 'delay_apology', label: 'Disculpa' },
    { value: 'batch_update', label: 'Seguimiento' },
    { value: 'promotion', label: 'Promoción' },
    { value: 'custom', label: 'Libre' },
];

export default function MessageComposer({
    value,
    onChange,
    coupons,
    hasOrderLinkedRecipients,
}: MessageComposerProps) {
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const bodyRef = useRef<HTMLTextAreaElement | null>(null);
    const prefersReducedMotion = useReducedMotion();
    const [uploadingBanner, setUploadingBanner] = useState(false);
    const [extrasOpen, setExtrasOpen] = useState(false);

    const activePreset = COMMUNICATION_PRESETS[value.templateKey];
    const hasConfiguredExtras = Boolean(value.couponCode || value.bannerUrl || value.ctaUrl);
    const showExtras = extrasOpen || value.templateKey === 'promotion' || hasConfiguredExtras;

    const updateField = <K extends keyof CommunicationComposePayload>(
        field: K,
        fieldValue: CommunicationComposePayload[K]
    ) => {
        onChange({ ...value, [field]: fieldValue });
    };

    const applyPreset = (templateKey: TemplateKey) => {
        const preset = COMMUNICATION_PRESETS[templateKey];
        onChange({
            ...value,
            templateKey,
            campaignType: preset.defaultCampaignType,
            subject: preset.subject,
            heading: preset.heading,
            body: preset.body,
            ctaLabel: preset.ctaLabel,
            ctaUrl: preset.ctaUrl,
        });
    };

    const insertVariable = (token: '{{nombre}}' | '{{pedido}}') => {
        const el = bodyRef.current;
        if (!el) {
            updateField('body', `${value.body}${token}`);
            return;
        }
        const start = el.selectionStart ?? value.body.length;
        const end = el.selectionEnd ?? value.body.length;
        const nextBody = `${value.body.slice(0, start)}${token}${value.body.slice(end)}`;
        updateField('body', nextBody);
        requestAnimationFrame(() => {
            el.focus();
            const pos = start + token.length;
            el.setSelectionRange(pos, pos);
        });
    };

    const handleBannerUpload = async (file: File | undefined) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            toast.error('Selecciona un archivo de imagen válido.');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error('La imagen no debe superar 5 MB.');
            return;
        }

        setUploadingBanner(true);
        try {
            const supabase = createClient();
            const publicUrl = await uploadToStorage(supabase, file, {
                bucket: 'products',
                folder: 'communications',
            });
            updateField('bannerUrl', publicUrl);
            toast.success('Imagen subida y optimizada');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Error subiendo imagen');
        } finally {
            setUploadingBanner(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleCouponSelect = (couponCode: string) => {
        if (!couponCode) {
            onChange({ ...value, couponCode: '', couponDiscountPct: null });
            return;
        }
        const found = coupons.find((c) => c.code === couponCode);
        onChange({
            ...value,
            couponCode: found?.code || couponCode,
            couponDiscountPct: found?.discountPct ?? null,
        });
    };

    const disclosureTransition = prefersReducedMotion
        ? { duration: 0.14 }
        : { type: 'spring' as const, bounce: 0, duration: 0.34 };

    return (
        <section className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl p-4 sm:p-6 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent space-y-5">
            {/* Subheader limpio (sin controles duplicados) */}
            <div className="pb-3.5 border-b border-white/[0.06]">
                <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                    2. Mensaje
                </h2>
                <p className="text-xs text-neutral-400 mt-0.5">
                    {activePreset.shortDescription}
                    {' · '}
                    <span className="text-neutral-300 font-medium">
                        {value.campaignType === 'transactional'
                            ? 'Aviso de pedido (sin enlace de baja)'
                            : 'Difusión promocional (incluye enlace de baja)'}
                    </span>
                </p>
            </div>

            {/* Un único control segmentado para elegir el tipo de mensaje */}
            <div className="space-y-3">
                <FluidSegmentedControl<TemplateKey>
                    layoutId="comm-template-thumb"
                    ariaLabel="Tipo de mensaje"
                    fullWidth
                    options={TEMPLATE_OPTIONS}
                    value={value.templateKey}
                    onChange={applyPreset}
                />

                {/* Solo en plantilla Libre se elige si el correo es promocional u operativo */}
                <AnimatePresence initial={false}>
                    {value.templateKey === 'custom' && (
                        <motion.label
                            key="custom-marketing-toggle"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={disclosureTransition}
                            className="flex items-center gap-2.5 overflow-hidden cursor-pointer select-none pt-0.5"
                        >
                            <input
                                type="checkbox"
                                checked={value.campaignType === 'marketing'}
                                onChange={(e) =>
                                    updateField(
                                        'campaignType',
                                        e.target.checked ? 'marketing' : 'transactional'
                                    )
                                }
                                className="w-4 h-4 rounded border-white/20 bg-black/50 accent-white"
                            />
                            <span className="text-xs text-neutral-300">
                                Marcar como correo promocional (respeta bajas e incluye enlace para desuscribirse)
                            </span>
                        </motion.label>
                    )}
                </AnimatePresence>
            </div>

            {/* Asunto, Encabezado y Cuerpo */}
            <div className="space-y-3.5">
                <div className="space-y-1.5">
                    <label htmlFor="comm-subject" className="text-xs font-bold text-neutral-300">
                        Asunto del correo
                    </label>
                    <input
                        id="comm-subject"
                        type="text"
                        value={value.subject}
                        onChange={(e) => updateField('subject', e.target.value)}
                        placeholder="Ej. Actualización importante sobre tu pedido {{pedido}}"
                        className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                    />
                </div>

                <div className="space-y-1.5">
                    <label htmlFor="comm-heading" className="text-xs font-bold text-neutral-300">
                        Encabezado principal
                    </label>
                    <input
                        id="comm-heading"
                        type="text"
                        value={value.heading}
                        onChange={(e) => updateField('heading', e.target.value)}
                        placeholder="Ej. Te pedimos una sincera disculpa por la demora"
                        className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                    />
                </div>

                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="comm-body" className="text-xs font-bold text-neutral-300">
                            Mensaje
                        </label>
                        <div className="flex items-center gap-3 text-[11px]">
                            <button
                                type="button"
                                onClick={() => insertVariable('{{nombre}}')}
                                className="text-neutral-400 hover:text-white font-semibold active:scale-95 transition-all cursor-pointer"
                            >
                                + Insertar nombre
                            </button>
                            <span className="text-neutral-700" aria-hidden="true">·</span>
                            <button
                                type="button"
                                onClick={() => insertVariable('{{pedido}}')}
                                className="text-neutral-400 hover:text-white font-semibold active:scale-95 transition-all cursor-pointer"
                            >
                                + Insertar #pedido
                            </button>
                        </div>
                    </div>
                    <textarea
                        ref={bodyRef}
                        id="comm-body"
                        rows={8}
                        value={value.body}
                        onChange={(e) => updateField('body', e.target.value)}
                        placeholder="Escribe tu mensaje. Usa líneas vacías para separar párrafos y **texto** para resaltar en negrita."
                        className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all leading-relaxed resize-y"
                    />
                    <p className="text-[11px] text-neutral-500">
                        Usa <code className="text-neutral-300">**negrita**</code> para destacar frases clave. <code className="text-neutral-300">{'{{nombre}}'}</code> y <code className="text-neutral-300">{'{{pedido}}'}</code> se personalizan por cliente.
                    </p>
                </div>
            </div>

            {/* Nota interna en pedido (cuando aplica) */}
            {value.campaignType === 'transactional' && hasOrderLinkedRecipients && (
                <label className="flex items-center gap-2.5 pt-2 border-t border-white/[0.06] cursor-pointer select-none">
                    <input
                        type="checkbox"
                        checked={value.logToOrderNotes ?? true}
                        onChange={(e) => updateField('logToOrderNotes', e.target.checked)}
                        className="w-4 h-4 rounded border-white/20 bg-black/50 accent-white"
                    />
                    <span className="text-xs text-neutral-300">
                        Registrar automáticamente una nota interna en cada pedido notificado
                    </span>
                </label>
            )}

            {/* Divulgación progresiva: extras opcionales un nivel más abajo */}
            <div className="pt-3 border-t border-white/[0.06]">
                <button
                    type="button"
                    onClick={() => setExtrasOpen((prev) => !prev)}
                    className="w-full flex items-center justify-between gap-2 text-left py-1 text-xs font-bold text-neutral-300 hover:text-white active:scale-[0.99] transition-all cursor-pointer"
                >
                    <span>
                        Opciones adicionales
                        <span className="font-normal text-neutral-500">
                            {' · '}botón, cupón o imagen superior
                        </span>
                    </span>
                    <ChevronDown
                        className={`w-4 h-4 text-neutral-400 transition-transform duration-200 ${
                            showExtras ? 'rotate-180' : ''
                        }`}
                    />
                </button>

                <AnimatePresence initial={false}>
                    {showExtras && (
                        <motion.div
                            key="composer-extras"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={disclosureTransition}
                            className="overflow-hidden"
                        >
                            <div className="pt-4 space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <label
                                            htmlFor="comm-cta-label"
                                            className="text-xs font-bold text-neutral-300"
                                        >
                                            Texto del botón
                                        </label>
                                        <input
                                            id="comm-cta-label"
                                            type="text"
                                            value={value.ctaLabel || ''}
                                            onChange={(e) => updateField('ctaLabel', e.target.value)}
                                            placeholder="Ej. Ver estado de mi pedido"
                                            className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label
                                            htmlFor="comm-cta-url"
                                            className="text-xs font-bold text-neutral-300"
                                        >
                                            Enlace (vacío = rastreo)
                                        </label>
                                        <input
                                            id="comm-cta-url"
                                            type="text"
                                            value={value.ctaUrl || ''}
                                            onChange={(e) => updateField('ctaUrl', e.target.value)}
                                            placeholder="/catalogo o https://..."
                                            className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <label
                                            htmlFor="comm-coupon"
                                            className="text-xs font-bold text-neutral-300 flex items-center gap-1.5"
                                        >
                                            <Tag className="w-3.5 h-3.5 text-neutral-400" />
                                            <span>Adjuntar cupón activo</span>
                                        </label>
                                        <select
                                            id="comm-coupon"
                                            value={value.couponCode || ''}
                                            onChange={(e) => handleCouponSelect(e.target.value)}
                                            className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                        >
                                            <option value="" className="bg-[#0a0c10]">
                                                Sin cupón adjunto
                                            </option>
                                            {coupons.map((c) => (
                                                <option key={c.id} value={c.code} className="bg-[#0a0c10]">
                                                    {c.code} ({c.discountPct}% OFF)
                                                    {c.description ? ` — ${c.description}` : ''}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="space-y-1.5">
                                        <span className="text-xs font-bold text-neutral-300 block">
                                            Imagen superior
                                        </span>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => handleBannerUpload(e.target.files?.[0])}
                                        />
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={uploadingBanner}
                                                onClick={() => fileInputRef.current?.click()}
                                                className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 active:scale-[0.97] text-xs font-semibold text-neutral-200 hover:text-white transition-all cursor-pointer disabled:opacity-50"
                                            >
                                                {uploadingBanner ? (
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                ) : (
                                                    <ImagePlus className="w-3.5 h-3.5" />
                                                )}
                                                <span>
                                                    {value.bannerUrl ? 'Cambiar imagen' : 'Subir imagen'}
                                                </span>
                                            </button>
                                            {value.bannerUrl && (
                                                <button
                                                    type="button"
                                                    onClick={() => updateField('bannerUrl', '')}
                                                    className="p-2 rounded-xl bg-white/[0.04] hover:bg-red-500/15 text-neutral-400 hover:text-red-400 active:scale-95 transition-all cursor-pointer"
                                                    aria-label="Quitar imagen"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </section>
    );
}
