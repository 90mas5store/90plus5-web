import { productPath } from '@/lib/config/routes';
import { audienceLabel } from '@/lib/products/audiences';

/** Una página de la tienda que se puede compartir. */
export interface ShareTarget {
    path: string;
    name: string;
    /** Lo que distingue a dos camisas con el mismo nombre. */
    detail?: string;
}

interface ShareableProduct {
    slug: string;
    name: string;
    /** Equipo, o marca si no tiene. */
    owner?: string | null;
    season?: string | null;
    gender?: string | null;
    color?: string | null;
}

const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');

/** «Equipo · Local», y debajo su temporada, para quién es y su color. */
export const productTarget = ({ slug, name, owner, season, gender, color }: ShareableProduct): ShareTarget => ({
    path: productPath(slug),
    name: join(owner, name),
    detail: join(season, audienceLabel(gender), color),
});
