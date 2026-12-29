export const mapsSearchUrl = (query: string) => `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query })}`;
/** WhatsApp sin destinatario: la persona elige a quién mandarlo. */
export const whatsAppShareUrl = (text: string) => `https://wa.me/?${new URLSearchParams({ text }).toString().replace(/\+/g, '%20')}`;
