import type { QuickSaleCatalogProduct } from '@/app/admin/quick-sale-actions';

export const catalogName = ({ teamName, name }: Pick<QuickSaleCatalogProduct, 'teamName' | 'name'>) => (teamName ? `${teamName} — ${name}` : name);
