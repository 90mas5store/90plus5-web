import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ActiveFilterChips from '@/components/catalogo/ActiveFilterChips';
import { DEFAULT_FILTERS } from '@/lib/catalog/filters';

const filters = { ...DEFAULT_FILTERS, color: 'azul', gender: 'woman', sortBy: 'price_asc' as const };

describe('ActiveFilterChips', () => {
    it('tocar una etiqueta quita solo ese filtro', () => {
        const onFiltersChange = vi.fn();
        render(<ActiveFilterChips filters={filters} onFiltersChange={onFiltersChange} />);
        fireEvent.click(screen.getByRole('button', { name: 'Quitar Azul' }));
        expect(onFiltersChange).toHaveBeenCalledWith({ ...filters, color: null });
    });

    it('"Limpiar todo" quita los filtros y conserva el orden', () => {
        const onFiltersChange = vi.fn();
        render(<ActiveFilterChips filters={filters} onFiltersChange={onFiltersChange} />);
        fireEvent.click(screen.getByRole('button', { name: 'Limpiar todo' }));
        expect(onFiltersChange).toHaveBeenCalledWith({ ...DEFAULT_FILTERS, sortBy: 'price_asc' });
    });

    it('sin filtros no ocupa espacio', () => {
        const { container } = render(<ActiveFilterChips filters={DEFAULT_FILTERS} onFiltersChange={vi.fn()} />);
        expect(container).toBeEmptyDOMElement();
    });
});
