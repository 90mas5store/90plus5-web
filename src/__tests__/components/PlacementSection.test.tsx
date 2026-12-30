import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PlacementSection from '@/components/admin/products/form/PlacementSection';
import type { ProductForm } from '@/components/admin/products/useProductForm';
import { EMPTY_DRAFT, EMPTY_FORM } from '@/lib/products/editor/productDraft';

const formWith = (featured: boolean) =>
    ({
        slug: { slugChecking: false, slugIsUnique: true, isAutoSlug: true, setIsAutoSlug: vi.fn() },
        setFields: vi.fn(),
        catalogs: { featuredProducts: [], teams: [], brands: [] },
        draft: { ...EMPTY_DRAFT, formData: { ...EMPTY_FORM, name: 'Local', image_url: 'x', active: false, featured } },
    }) as unknown as ProductForm;

describe('PlacementSection', () => {
    it('muestra los avisos solo al destacar, y los cuenta con la sección cerrada', () => {
        const { rerender } = render(<PlacementSection form={formWith(false)} />);
        expect(screen.queryByText(/Está oculto/)).toBeNull();

        rerender(<PlacementSection form={formWith(true)} />);
        expect(screen.getByText(/Está oculto/)).toBeInTheDocument();
        expect(screen.getByText('Destacado · puesto 1 · 2 avisos')).toBeInTheDocument();
    });
});
