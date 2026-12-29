import { useState, useEffect } from "react";
import { Category } from "../lib/types";

export function useCategories() {
    const [categorias, setCategorias] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchCategorias() {
            try {
                // El menú está en todas las páginas: el acceso a los datos se descarga aparte
                const { getConfig } = await import("../lib/api");
                const config = await getConfig();
                if (config?.categorias?.length) {
                    setCategorias(config.categorias);
                }
            } catch (err) {
                console.error("Error cargando categorías:", err);
            } finally {
                setLoading(false);
            }
        }
        fetchCategorias();
    }, []);

    return { categorias, loading };
}
