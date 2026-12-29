import { ChevronDown } from 'lucide-react';
import type { AdminSize, AdminVariant } from '@/types/adminProduct';
import type { SizeOption } from '@/lib/products/editor/sizeOptions';
import { formatVersionLabel, PRODUCT_VERSIONS } from '@/lib/products/versionLabel';
import Field from '@/components/admin/ui/Field';
import MoneyInput from '@/components/admin/ui/MoneyInput';
import SizePicker from './SizePicker';
import Switch from '@/components/admin/ui/Switch';
import { HINT, TEXT_BUTTON } from '@/components/admin/ui/styles';

interface VersionCardProps {
    variant: AdminVariant;
    sizeOptions: SizeOption[];
    allSizes: AdminSize[];
    onChange: (patch: Partial<AdminVariant>) => void;
    onRemove: () => void;
    onCopySizes?: () => void;
}

const money = (value: number) => `L ${Math.round(value).toLocaleString('es-HN')}`;

function profitText({ price, cost }: AdminVariant): string {
    if (!(price > 0)) return 'Escribí el precio para poder guardar.';
    if (!(cost > 0)) return 'Sin costo no se puede calcular la ganancia.';
    const profit = price - cost;
    if (profit <= 0) return `Perdés ${money(-profit)} por prenda.`;
    return `Ganás ${money(profit)} por prenda · ${Math.round((profit / price) * 100)} %`;
}

export default function VersionCard({ variant, sizeOptions, allSizes, onChange, onRemove, onCopySizes }: VersionCardProps) {
    const label = formatVersionLabel(variant.version);
    const before = variant.active_original_price ? variant.original_price : 0;
    return (
        <article aria-label={`Versión ${label}`} className="space-y-4 py-5 first:pt-0 last:pb-0">
            <div className="flex items-center justify-between gap-3">
                <span className="relative inline-flex min-w-0 items-center">
                    <select
                        aria-label="Versión"
                        value={variant.version}
                        onChange={(event) => onChange({ version: event.target.value })}
                        className="min-h-11 cursor-pointer appearance-none truncate bg-transparent pr-6 text-lg font-black text-white outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                    >
                        {PRODUCT_VERSIONS.map((version) => (
                            <option key={version} value={version} className="bg-[#0a0c10] text-sm">
                                {formatVersionLabel(version)}
                            </option>
                        ))}
                    </select>
                    <ChevronDown aria-hidden className="pointer-events-none absolute right-0 h-4 w-4 text-neutral-500" />
                </span>
                <Switch inline label={variant.active ? 'A la venta' : 'Oculta'} checked={variant.active} onChange={(active) => onChange({ active })} />
            </div>

            <div>
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    <Field label="Precio">
                        {(id) => (
                            <MoneyInput id={id} value={variant.price} invalid={variant.active && !(variant.price > 0)} onChange={(price) => onChange({ price })} />
                        )}
                    </Field>
                    <Field label="Antes">
                        {(id) => (
                            <MoneyInput
                                id={id}
                                whole
                                value={before}
                                placeholder="—"
                                invalid={before > 0 && before <= variant.price}
                                onChange={(value) => onChange({ original_price: value, active_original_price: value > 0 })}
                            />
                        )}
                    </Field>
                    <Field label="Costo">{(id) => <MoneyInput id={id} value={variant.cost} placeholder="—" onChange={(cost) => onChange({ cost })} />}</Field>
                </div>
                <p className={`${HINT} mt-2`}>
                    {before > 0 && before <= variant.price ? 'El precio de antes tiene que ser mayor que el actual.' : profitText(variant)}
                </p>
            </div>

            <SizePicker
                options={sizeOptions}
                allSizes={allSizes}
                selected={variant.sizeIds}
                onChange={(sizeIds) => onChange({ sizeIds })}
                onCopy={onCopySizes}
            />

            {variant.sold ? (
                <p className={HINT}>Ya tiene pedidos: se puede ocultar, pero no quitar.</p>
            ) : (
                <button type="button" onClick={onRemove} className={`${TEXT_BUTTON} hover:!text-red-400`}>
                    Quitar versión
                </button>
            )}
        </article>
    );
}
