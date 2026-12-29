import { INPUT } from '@/components/admin/surfaces';

export const TOTP_LENGTH = 6;

interface TotpCodeInputProps {
    id: string;
    value: string;
    onChange: (code: string) => void;
    disabled?: boolean;
    autoFocus?: boolean;
}

/** Campo para el código de 6 números de la app de autenticación. */
export default function TotpCodeInput({ id, value, onChange, disabled, autoFocus }: TotpCodeInputProps) {
    return (
        <input
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus={autoFocus}
            required
            disabled={disabled}
            placeholder="123456"
            value={value}
            onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, TOTP_LENGTH))}
            className={`${INPUT} !text-lg font-mono tracking-[0.4em] text-center`}
        />
    );
}
