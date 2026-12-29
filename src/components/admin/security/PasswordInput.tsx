import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { CONTROL } from '@/components/admin/surfaces';
import IconButton from '@/components/admin/ui/IconButton';

interface PasswordInputProps {
    id: string;
    value: string;
    onChange: (value: string) => void;
    autoComplete: 'current-password' | 'new-password';
}

/** Contraseña con el ojo para verla mientras se escribe. */
export default function PasswordInput({ id, value, onChange, autoComplete }: PasswordInputProps) {
    const [visible, setVisible] = useState(false);
    return (
        <div className="relative">
            <input id={id} type={visible ? 'text' : 'password'} autoComplete={autoComplete} required value={value} onChange={(event) => onChange(event.target.value)} className={`${CONTROL} !pr-12`} />
            <span className="absolute inset-y-0 right-0">
                <IconButton icon={visible ? EyeOff : Eye} label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVisible(!visible)} />
            </span>
        </div>
    );
}
