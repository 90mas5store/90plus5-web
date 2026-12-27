import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ProductCard from "@/components/ui/ProductCard";
import { Product } from "@/lib/types";

// Mock next/link
vi.mock("next/link", () => ({
    default: ({ children, href, onClick, ...props }: any) => (
        <a href={href} onClick={onClick} {...props}>{children}</a>
    ),
}));

// Mock child components
vi.mock("@/components/ProductImage", () => ({
    default: ({ alt }: { alt: string }) => <img alt={alt} data-testid="product-image" />,
}));
vi.mock("@/components/TeamLogo", () => ({
    default: ({ alt }: { alt: string }) => <img alt={alt} data-testid="team-logo" />,
}));

const mockProduct: Product = {
    id: "prod-1",
    slug: "barcelona-local-2526",
    equipo: "Barcelona",
    team_id: "team-barcelona",
    modelo: "Local 25/26",
    precio: 1200,
    imagen: "/test.jpg",
    logoEquipo: "/logo.png",
};

describe("ProductCard", () => {
    it("renders product info correctly", () => {
        render(<ProductCard item={mockProduct} />);

        expect(screen.getByText("Barcelona")).toBeInTheDocument();
        expect(screen.getByText("Local 25/26")).toBeInTheDocument();
    });

    it("is rendered as a link to the product page", () => {
        render(<ProductCard item={mockProduct} />);

        const link = screen.getByRole("link", { name: /Barcelona Local 25\/26/i });
        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute("href", "/producto/barcelona-local-2526");
    });

    it("has accessible aria-label with product name", () => {
        render(<ProductCard item={mockProduct} />);

        const link = screen.getByRole("link", { name: /Barcelona Local 25\/26/i });
        expect(link).toBeInTheDocument();
    });

    it("calls onPress when clicked", () => {
        const onPress = vi.fn();
        render(<ProductCard item={mockProduct} onPress={onPress} />);

        fireEvent.click(screen.getByRole("link"));
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it("shows product price", () => {
        render(<ProductCard item={mockProduct} />);
        expect(screen.getByText(/1,200/)).toBeInTheDocument();
        expect(screen.getByText("Elegir talla")).toBeInTheDocument();
        expect(screen.queryByText("Desde")).not.toBeInTheDocument();
    });

    it('anuncia "Desde" solo si las versiones activas cuestan distinto', () => {
        const variant = (version: string, price: number, active = true) => ({ id: version, version, price, active });
        const { rerender } = render(
            <ProductCard item={{ ...mockProduct, product_variants: [variant("Fan", 945), variant("Player", 1145)] }} />
        );
        expect(screen.getByText("Desde")).toBeInTheDocument();

        rerender(
            <ProductCard item={{ ...mockProduct, product_variants: [variant("Fan", 945), variant("Player", 1145, false)] }} />
        );
        expect(screen.queryByText("Desde")).not.toBeInTheDocument();
    });

    it("renders sneaker CTA and sibling color count when allows_customization is false", () => {
        const sneakerProduct: Product = {
            id: "shoe-1",
            slug: "adidas-samba-og-blanco-negro",
            equipo: "",
            brand_name: "Adidas",
            team_id: "",
            modelo: "Samba OG",
            precio: 2400,
            imagen: "/samba.jpg",
            allows_customization: false,
            model_group: "adidas-samba-og",
            color_name: "Blanco / Negro",
            color_hex: "#F8FAFC",
            sibling_colors: [
                { id: "shoe-1", slug: "adidas-samba-og-blanco-negro", name: "Samba OG", image_url: "/samba.jpg", color_hex: "#F8FAFC" },
                { id: "shoe-2", slug: "adidas-samba-og-triple-black", name: "Samba OG", image_url: "/samba-black.jpg", color_hex: "#111318" },
                { id: "shoe-3", slug: "adidas-samba-og-verde", name: "Samba OG", image_url: "/samba-green.jpg", color_hex: "#16A34A" },
            ],
        };

        render(<ProductCard item={sneakerProduct} />);
        expect(screen.getByText("Adidas")).toBeInTheDocument();
        expect(screen.getByText("Elegir talla")).toBeInTheDocument();
        expect(screen.getByText("3 colores")).toBeInTheDocument();
    });
});
