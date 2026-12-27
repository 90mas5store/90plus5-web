import { z } from 'zod';
import { SERVICE_TIMES } from './site';

/** Quién responde por la tienda. Se edita en el admin (Escaparate → Ayuda y Contacto). */
export const STORE_IDENTITY_KEY = 'store_identity';

export const storeIdentitySchema = z.object({
    hours: z.string().trim().min(1, 'Escribí el horario de atención').max(80, 'El horario admite hasta 80 caracteres'),
    legalName: z.string().trim().max(120, 'El nombre admite hasta 120 caracteres'),
    rtn: z
        .string()
        .trim()
        .transform((value) => value.replace(/[\s-]/g, ''))
        .refine((value) => !value || /^\d{14}$/.test(value), 'El RTN lleva 14 dígitos'),
    address: z.string().trim().max(160, 'La dirección admite hasta 160 caracteres'),
});
export type StoreIdentity = z.infer<typeof storeIdentitySchema>;

/** Lo legal empieza vacío: no se muestra hasta que el dueño lo complete. */
export const INITIAL_STORE_IDENTITY: StoreIdentity = {
    hours: SERVICE_TIMES.whatsappHours,
    legalName: '',
    rtn: '',
    address: '',
};

/** Datos legales completados, con su etiqueta. */
export function legalIdentityRows({ legalName, rtn, address }: StoreIdentity) {
    return [
        { label: 'Responsable', value: legalName },
        { label: 'RTN', value: rtn },
        { label: 'Dirección', value: address },
    ].filter(({ value }) => value);
}
