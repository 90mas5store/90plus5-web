import CheckField from './CheckField';

interface TermsCheckboxProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
}

export default function TermsCheckbox({ checked, onChange }: TermsCheckboxProps) {
    return (
        <CheckField checked={checked} onChange={onChange}>
            Acepto los{' '}
            <a href="/legal/terminos" target="_blank" rel="noopener" className="text-white underline underline-offset-2">
                términos de servicio
            </a>{' '}
            y las{' '}
            <a href="/legal/envios" target="_blank" rel="noopener" className="text-white underline underline-offset-2">
                políticas de entrega
            </a>
            .
        </CheckField>
    );
}
