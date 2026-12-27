import type { DataTool } from '@/lib/config/dataTools';

/** Lista "nombre: para qué" de la política de privacidad. */
export default function DataToolList({ tools }: { tools: Omit<DataTool, 'active'>[] }) {
    return (
        <ul>
            {tools.map(({ name, purpose }) => <li key={name}><strong>{name}:</strong> {purpose}</li>)}
        </ul>
    );
}
