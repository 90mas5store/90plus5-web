import { Search } from 'lucide-react';
import { INPUT } from '@/components/admin/surfaces';

interface SearchInputProps {
    value: string;
    onChange: (value: string) => void;
    /** Qué se puede buscar; se lee como nombre del campo. */
    placeholder: string;
    className?: string;
}

export default function SearchInput({ value, onChange, placeholder, className = '' }: SearchInputProps) {
    return (
        <div className={`relative ${className}`}>
            <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
                type="search"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
                className={`${INPUT} min-h-11 !pl-10`}
            />
        </div>
    );
}
