import { captureRequestError } from "@sentry/nextjs";

export async function register() {
    if (process.env.NEXT_RUNTIME === "nodejs") {
        await import("../sentry.server.config");
    }

    if (process.env.NEXT_RUNTIME === "edge") {
        await import("../sentry.edge.config");
    }
}

/** Errores al armar páginas, rutas y acciones del servidor. */
export const onRequestError = captureRequestError;
