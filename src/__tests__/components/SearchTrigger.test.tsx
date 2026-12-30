import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import SearchTrigger from '@/components/search/SearchTrigger';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams('query=motagua') }));
vi.mock('@/components/ui/SearchBar', () => ({
    default: ({ value }: { value: string }) => <input aria-label="Campo" autoFocus defaultValue={value} />,
}));

function Trigger() {
    const [isOpen, setIsOpen] = useState(false);
    return <SearchTrigger isOpen={isOpen} onOpen={() => setIsOpen(true)} onClose={() => setIsOpen(false)} showOnMobile={false} />;
}

it('Ctrl+K deja el campo listo al instante, con la búsqueda de la página, y Esc lo cierra', () => {
    render(<Trigger />);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.getByLabelText('Campo')).toHaveFocus();
    expect(screen.getByLabelText('Campo')).toHaveValue('motagua');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByLabelText('Campo')).toBeNull();
});
