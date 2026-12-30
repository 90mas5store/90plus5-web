import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import SearchBar from "@/components/ui/SearchBar";
import { getCatalog } from "@/lib/api";
import { resetSearchCatalogMemoryCache } from "@/hooks/useSearchCatalog";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

// Mock Next.js navigation
vi.mock("next/navigation", () => ({
    useRouter: () => ({ push, replace: vi.fn() }),
    usePathname: () => "/",
}));

// Mock motion (framer-motion wrapper)
vi.mock("@/lib/motion", () => ({
    motion: {
        div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement> & { children?: React.ReactNode }) => (
            <div {...props}>{children}</div>
        ),
    },
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock API calls
vi.mock("@/lib/api", () => ({
    getCatalog: vi.fn().mockResolvedValue([]),
    getConfig: vi.fn().mockResolvedValue({ categorias: [], ligas: [], marcas: [] }),
    getSearchablePlayers: vi.fn().mockResolvedValue([]),
    getSearchSettingsClient: vi.fn().mockResolvedValue({ aliases: [], synonyms: [], quickChips: [] }),
}));

// Mock ProductImage
vi.mock("@/components/ProductImage", () => ({
    default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

// Mock next/image
vi.mock("next/image", () => ({
    default: ({ alt, ...props }: { alt: string; [key: string]: unknown }) => <img alt={alt} />,
}));

describe("SearchBar", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        resetSearchCatalogMemoryCache();
        localStorage.clear();
    });

    it("has a visible and associated label for the input", () => {
        render(<SearchBar value="" onChange={vi.fn()} onClose={vi.fn()} />);
        // sr-only label should be in the DOM
        const label = document.querySelector("label[for='search-input']");
        expect(label).toBeInTheDocument();
        expect(label?.textContent).toBe("Buscar productos");

        const input = screen.getByRole("combobox");
        expect(input).toHaveAttribute("id", "search-input");
    });

    it("placeholder alone is not the only descriptor (label exists)", () => {
        render(<SearchBar value="" onChange={vi.fn()} placeholder="Buscar por equipo..." onClose={vi.fn()} />);
        const label = document.querySelector("label[for='search-input']");
        expect(label).toBeInTheDocument();
    });

    it("renders search button with accessible label", () => {
        render(<SearchBar value="" onChange={vi.fn()} onClose={vi.fn()} />);
        const searchBtn = screen.getByRole("button", { name: /buscar/i });
        expect(searchBtn).toBeInTheDocument();
    });

    it("shows clear button with aria-label when value is non-empty", () => {
        render(<SearchBar value="barcelona" onChange={vi.fn()} onClose={vi.fn()} />);
        const clearBtn = screen.getByRole("button", { name: /limpiar búsqueda/i });
        expect(clearBtn).toBeInTheDocument();
    });

    it("does not show clear button when value is empty", () => {
        render(<SearchBar value="" onChange={vi.fn()} onClose={vi.fn()} />);
        expect(screen.queryByRole("button", { name: /limpiar búsqueda/i })).not.toBeInTheDocument();
    });

    it("calls onChange when typing", () => {
        const onChange = vi.fn();
        render(<SearchBar value="" onChange={onChange} onClose={vi.fn()} />);
        fireEvent.change(screen.getByRole("combobox"), { target: { value: "real" } });
        expect(onChange).toHaveBeenCalledWith("real");
    });

    it("renders close button and triggers onClose when clicked", () => {
        const onClose = vi.fn();
        render(<SearchBar value="" onChange={vi.fn()} onClose={onClose} />);
        const closeBtn = screen.getByRole("button", { name: /cerrar búsqueda/i });
        expect(closeBtn).toBeInTheDocument();
        fireEvent.click(closeBtn);
        expect(onClose).toHaveBeenCalled();
    });

    describe("con resultados", () => {
        const trackEvent = vi.fn();
        const product = (id: string, extra = {}) => ({
            id, slug: id, equipo: "FC Barcelona", modelo: "Local", precio: 900, imagen: "", league_ids: ["l1"], color_name: "Azul", ...extra,
        });

        beforeEach(() => {
            (window as unknown as { trackEvent: unknown }).trackEvent = trackEvent;
            trackEvent.mockClear();
            vi.mocked(getCatalog).mockResolvedValue([
                product("barca-local", { product_variants: [{ id: "a", version: "Fan", price: 900, active: true }, { id: "b", version: "Player", price: 1200, active: true }] }),
                product("tenis-nike", { equipo: "", brand_name: "Nike", modelo: "Free Metcon - Azul", league_ids: [] }),
            ] as never);
        });

        it("la búsqueda que ya traía la página no se cuenta otra vez", async () => {
            render(<SearchBar value="barselona" onChange={vi.fn()} onClose={vi.fn()} />);
            fireEvent.click(await screen.findByRole("option", { name: /Local/ }));

            expect(push).toHaveBeenCalledWith("/producto/barca-local");
            expect(trackEvent).not.toHaveBeenCalled();
        });

        it("anota la búsqueda escrita al abrir un resultado", async () => {
            const { rerender } = render(<SearchBar value="" onChange={vi.fn()} onClose={vi.fn()} />);
            rerender(<SearchBar value="barselona" onChange={vi.fn()} onClose={vi.fn()} />);
            fireEvent.click(await screen.findByRole("option", { name: /Local/ }));

            expect(trackEvent).toHaveBeenCalledWith("search", expect.objectContaining({ searchTerm: "barselona" }));
        });

        it("un acceso rápido lleva a su página y no cuenta como búsqueda", async () => {
            render(<SearchBar value="" onChange={vi.fn()} onClose={vi.fn()} />);
            fireEvent.click(await screen.findByRole("link", { name: "FC Barcelona" }));

            expect(push).toHaveBeenCalledWith("/catalogo?query=FC+Barcelona");
            expect(trackEvent).not.toHaveBeenCalled();
        });

        it("cada resultado es un enlace con color, precio desde y marca si no tiene equipo", async () => {
            const { rerender } = render(<SearchBar value="barcelona" onChange={vi.fn()} onClose={vi.fn()} />);
            const local = await screen.findByRole("option", { name: /Local/ });
            expect(local).toHaveAttribute("href", "/producto/barca-local");
            expect(local).toHaveTextContent("Local · Azul");
            expect(local).toHaveTextContent("Desde");

            rerender(<SearchBar value="metcon" onChange={vi.fn()} onClose={vi.fn()} />);
            await waitFor(() => expect(screen.getByRole("option", { name: /Metcon/ })).toHaveTextContent("Nike"));
            expect(screen.getByRole("option", { name: /Metcon/ })).not.toHaveTextContent("· Azul");
        });
    });
});
