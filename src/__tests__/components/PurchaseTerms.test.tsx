import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import PurchaseTerms from '@/components/product/purchase/PurchaseTerms';

it('resume anticipo y cambios sin abrir, y avisa si lo personalizado no se cambia', () => {
    const { container, rerender } = render(<PurchaseTerms price={1000} isPersonalized={false} />);
    const summary = () => container.querySelector('summary')!;
    expect(container.querySelector('details')).not.toHaveAttribute('open');
    expect(summary()).toHaveTextContent('Hoy pagás L 500');
    expect(summary()).toHaveTextContent('días para cambiar talla');
    expect(screen.getByRole('link', { hidden: true })).toHaveTextContent('Ver política');

    rerender(<PurchaseTerms price={1000} isPersonalized />);
    expect(summary()).toHaveTextContent('Sin cambio de talla');
});
