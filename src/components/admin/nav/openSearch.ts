export const OPEN_SEARCH_EVENT = 'open-admin-command-palette';

/** Abre el buscador del panel desde cualquier botón. */
export const openAdminSearch = () => window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT));
