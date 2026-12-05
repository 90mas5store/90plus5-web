'use client';

import { CreditCard, Lock } from 'lucide-react';
import { CardBrandLogos, MastercardLogo, VisaLogo } from './CardBrandLogos';

export interface N1coCardFormData {
    number: string;
    cardHolder: string;
    expiry: string; // MM/AA
    cvv: string;
}

export interface N1coCardFormErrors {
    number?: string;
    cardHolder?: string;
    expiry?: string;
    cvv?: string;
}

export const INITIAL_N1CO_CARD_DATA: N1coCardFormData = {
    number: '',
    cardHolder: '',
    expiry: '',
    cvv: '',
};

export function detectCardBrand(digits: string): 'VISA' | 'MASTERCARD' | 'AMEX' | null {
    if (!digits) return null;
    if (/^4/.test(digits)) return 'VISA';
    if (/^(5[1-5]|2[2-7])/.test(digits)) return 'MASTERCARD';
    if (/^3[47]/.test(digits)) return 'AMEX';
    return null;
}

export function formatCardNumber(raw: string): string {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatCardExpiry(raw: string): string {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function parseCardExpiry(expiry: string): { month: string; year: string } | null {
    const digits = expiry.replace(/\D/g, '');
    if (digits.length !== 4) return null;
    const month = digits.slice(0, 2);
    const year = `20${digits.slice(2, 4)}`;
    return { month, year };
}

export function validateN1coCardForm(data: N1coCardFormData): N1coCardFormErrors {
    const errors: N1coCardFormErrors = {};
    const digits = data.number.replace(/\D/g, '');

    if (digits.length < 13 || digits.length > 19) {
        errors.number = 'Ingresa un número de tarjeta válido';
    }

    if (data.cardHolder.trim().length < 3) {
        errors.cardHolder = 'Ingresa el nombre tal como aparece en la tarjeta';
    }

    const parsedExp = parseCardExpiry(data.expiry);
    if (!parsedExp) {
        errors.expiry = 'Usa formato MM/AA';
    } else {
        const m = parseInt(parsedExp.month, 10);
        const y = parseInt(parsedExp.year, 10);
        const now = new Date();
        const currYear = now.getFullYear();
        const currMonth = now.getMonth() + 1;
        if (m < 1 || m > 12) {
            errors.expiry = 'Mes inválido';
        } else if (y < currYear || (y === currYear && m < currMonth)) {
            errors.expiry = 'Tarjeta vencida';
        }
    }

    const cvvDigits = data.cvv.replace(/\D/g, '');
    if (cvvDigits.length < 3 || cvvDigits.length > 4) {
        errors.cvv = 'CVV inválido';
    }

    return errors;
}

interface N1coCardFormProps {
    cardData: N1coCardFormData;
    onChange: (next: N1coCardFormData) => void;
    errors?: N1coCardFormErrors;
    disabled?: boolean;
}

export default function N1coCardForm({
    cardData,
    onChange,
    errors = {},
    disabled = false,
}: N1coCardFormProps) {
    const digits = cardData.number.replace(/\D/g, '');
    const brand = detectCardBrand(digits);
    const isSandbox = process.env.NEXT_PUBLIC_N1CO_ENV !== 'production';

    const inputBase =
        'w-full bg-black/50 border rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all disabled:opacity-50';

    return (
        <div className="relative space-y-3.5">
            <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                <span className="flex items-center gap-1.5 font-semibold text-zinc-300">
                    <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    Datos de tu tarjeta
                </span>
                <CardBrandLogos activeBrand={brand} size="md" />
            </div>

            {/* Número de Tarjeta */}
            <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Número de tarjeta
                </label>
                <div className="relative">
                    <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-number"
                        placeholder="0000 0000 0000 0000"
                        value={cardData.number}
                        disabled={disabled}
                        onChange={(e) =>
                            onChange({ ...cardData, number: formatCardNumber(e.target.value) })
                        }
                        className={`${inputBase} font-mono pr-14 ${
                            errors.number ? 'border-red-500/60' : 'border-white/[0.08]'
                        }`}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center">
                        {brand === 'VISA' ? (
                            <VisaLogo className="h-5 w-auto" />
                        ) : brand === 'MASTERCARD' ? (
                            <MastercardLogo className="h-5 w-auto" />
                        ) : (
                            <CreditCard className="w-4 h-4 text-zinc-500" />
                        )}
                    </div>
                </div>
                {errors.number && (
                    <p className="text-xs text-red-400 mt-1">{errors.number}</p>
                )}
            </div>

            {/* Titular */}
            <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Nombre en la tarjeta
                </label>
                <input
                    type="text"
                    autoComplete="cc-name"
                    placeholder="COMO APARECE EN TU TARJETA"
                    value={cardData.cardHolder}
                    disabled={disabled}
                    onChange={(e) =>
                        onChange({ ...cardData, cardHolder: e.target.value.toUpperCase() })
                    }
                    className={`${inputBase} uppercase ${
                        errors.cardHolder ? 'border-red-500/60' : 'border-white/[0.08]'
                    }`}
                />
                {errors.cardHolder && (
                    <p className="text-xs text-red-400 mt-1">{errors.cardHolder}</p>
                )}
            </div>

            {/* Expiración y CVV */}
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                        Vencimiento
                    </label>
                    <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-exp"
                        placeholder="MM/AA"
                        value={cardData.expiry}
                        disabled={disabled}
                        onChange={(e) =>
                            onChange({ ...cardData, expiry: formatCardExpiry(e.target.value) })
                        }
                        className={`${inputBase} font-mono ${
                            errors.expiry ? 'border-red-500/60' : 'border-white/[0.08]'
                        }`}
                    />
                    {errors.expiry && (
                        <p className="text-xs text-red-400 mt-1">{errors.expiry}</p>
                    )}
                </div>

                <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                        CVV
                    </label>
                    <input
                        type="password"
                        inputMode="numeric"
                        autoComplete="cc-csc"
                        placeholder="123"
                        maxLength={4}
                        value={cardData.cvv}
                        disabled={disabled}
                        onChange={(e) =>
                            onChange({
                                ...cardData,
                                cvv: e.target.value.replace(/\D/g, '').slice(0, 4),
                            })
                        }
                        className={`${inputBase} font-mono ${
                            errors.cvv ? 'border-red-500/60' : 'border-white/[0.08]'
                        }`}
                    />
                    {errors.cvv && (
                        <p className="text-xs text-red-400 mt-1">{errors.cvv}</p>
                    )}
                </div>
            </div>

            {/* Nota de seguridad + aviso discreto en modo sandbox */}
            <p className="text-[11px] text-zinc-400 leading-relaxed pt-1">
                Protegido con autenticación 3D Secure. Tus datos de tarjeta se tokenizan de forma segura y nunca se almacenan en nuestros servidores.
                {isSandbox && (
                    <span className="block text-amber-400/90 font-medium mt-1">
                        Entorno de pruebas (Sandbox) · Sin cargos reales.
                    </span>
                )}
            </p>
        </div>
    );
}
