"use client";

import { useEffect } from "react";
import { reportCaughtError } from "@/lib/monitoring/deferredErrors";
import { buttonClass } from "@/lib/ui/button";

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        reportCaughtError(error);
    }, [error]);

    return (
        <html lang="es">
            <body className="min-h-dvh bg-black flex items-center justify-center">
                <div className="text-center text-white p-8">
                    <h2 className="text-2xl font-bold mb-4">Algo salió mal</h2>
                    <button
                        onClick={reset}
                        className={buttonClass('primary')}
                    >
                        Intentar de nuevo
                    </button>
                </div>
            </body>
        </html>
    );
}
