import { ShieldCheck, Sparkles, Truck } from "lucide-react";
import { SITE_CONFIG } from "@/lib/config/site";

const BENEFITS = [
    { icon: ShieldCheck, color: "text-emerald-400", title: "Dos versiones", detail: "Jugador y Aficionado" },
    { icon: Sparkles, color: "text-amber-400", title: "Dorsal y parches", detail: "Nombre y número" },
    { icon: Truck, color: "text-blue-400", title: `Envíos a todo ${SITE_CONFIG.country}`, detail: "18 departamentos" },
];

/** Lo que incluye comprar en la tienda, debajo de los modelos del catálogo completo. */
export default function CatalogBenefits() {
    return (
        <ul className="max-w-7xl mx-auto px-4 sm:px-6 mb-10 flex flex-col sm:flex-row sm:flex-wrap sm:justify-center gap-x-8 gap-y-2.5 text-sm">
            {BENEFITS.map(({ icon: Icon, color, title, detail }) => (
                <li key={title} className="flex items-center gap-2">
                    <Icon className={`w-4 h-4 shrink-0 ${color}`} aria-hidden="true" />
                    <span className="font-bold text-white">
                        {title} <span className="font-normal text-white/60">· {detail}</span>
                    </span>
                </li>
            ))}
        </ul>
    );
}
