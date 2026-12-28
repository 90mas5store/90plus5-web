import type { PublicPaymentInfo } from './paymentCopy';
import type { StoreIdentity } from './storeIdentity';

export interface FooterLink {
    label: string;
    href: string;
}

/** Lo que el pie muestra desde el admin y el catálogo. Lo arma `getFooterData()`. */
export interface FooterData {
    leagues: FooterLink[];
    payment: PublicPaymentInfo;
    identity: StoreIdentity;
}

/** Cuántas ligas se enlazan en el pie. */
export const FOOTER_LEAGUES = 5;
