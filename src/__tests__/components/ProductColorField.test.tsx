import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ProductColorField from '@/components/admin/products/ProductColorField';
import { colorHexFor } from '@/lib/catalog/productColor';
import { COLOR_PRESETS } from '@/lib/config/colors';

const hex = (name: string) => COLOR_PRESETS.find((c) => c.name === name)!.hex;

function Harness() {
    const [data, setData] = useState({ color_name: '', color_hex: '' });
    return (
        <>
            <ProductColorField
                colorName={data.color_name}
                colorHex={data.color_hex}
                onSetFields={(patch) => setData((prev) => ({ ...prev, ...patch }))}
            />
            <output>{`${data.color_name}|${data.color_hex}`}</output>
        </>
    );
}

describe('ProductColorField', () => {
    it('elige y quita un color con un toque', () => {
        render(<Harness />);
        const black = screen.getByRole('button', { name: 'Negro' });
        fireEvent.click(black);
        expect(screen.getByRole('status')).toHaveTextContent(`Negro|${hex('Negro')}`);
        fireEvent.click(black);
        expect(screen.getByRole('status').textContent).toBe('|');
    });

    it('acepta dos colores escritos y muestra el primero', () => {
        render(<Harness />);
        fireEvent.change(screen.getByLabelText('Color principal'), { target: { value: 'Verde / Rojo' } });
        expect(screen.getByRole('status')).toHaveTextContent(`Verde / Rojo|${hex('Verde')}`);
    });
});

describe('colorHexFor', () => {
    it('usa los colores propios de la tienda y queda vacío si no conoce el nombre', () => {
        expect(colorHexFor('menta', [{ name: 'Menta', hex: '#AAFFCC' }])).toBe('#AAFFCC');
        expect(colorHexFor('Tornasol')).toBe('');
    });
});
