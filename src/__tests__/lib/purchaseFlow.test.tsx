import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { CartProvider, useCart, type CartItem } from "@/context/CartContext";
import { buildCartHelpMessage, describeCartItem } from "@/lib/cart/cartItem";
import { parseOrderSnapshot, readOrderSnapshot, saveOrderSnapshot, type OrderSnapshot } from "@/lib/checkout/orderSnapshot";
import { hidesFloatingHelp, isCheckoutPage } from "@/lib/navigation/purchaseFlow";
import { formatPrice, hasPriceRange } from "@/lib/products/price";
import { formatVersionLabel, isStandardVersion } from "@/lib/products/versionLabel";

const jersey = (overrides: Partial<CartItem> = {}): CartItem => ({
    id: "p1", variant_id: "v1", size_id: "m", equipo: "Olimpia", modelo: "Local", talla: "M",
    precio: 945, cantidad: 1, imagen: "/x.jpg", version: "Player", ...overrides,
});

const snapshot: OrderSnapshot = {
    orderId: "a1b2c3d4-0000-4000-8000-000000000000", orderNumber: "A1B2C3D4", items: [jersey()],
    total: 1085, deposit: 542.5, shipping: 140, discount: 0, customerName: "Ana López",
    paymentMethod: "transferencia", paymentMethodName: "Transferencia", destination: "Choluteca, Choluteca", isPaid: false,
};

describe("nombres de versión y precio", () => {
    it("traduce lo que guarda la base de datos", () => {
        expect(["Player", "Fan", "Versión Fan", "Estandar", "Retro"].map(formatVersionLabel)).toEqual([
            "Jugador", "Aficionado", "Versión Aficionado", "Estándar", "Retro",
        ]);
        expect([null, "", "Estándar", "Fan"].map(isStandardVersion)).toEqual([true, true, true, false]);
    });

    it("muestra decimales solo si existen", () => {
        expect(formatPrice(472.5)).toMatch(/472[.,]50/);
        expect(formatPrice(945)).toBe("945");
    });

    it("no hay rango sin variantes", () => {
        expect(hasPriceRange({})).toBe(false);
    });
});

describe("carrito", () => {
    beforeEach(() => localStorage.clear());

    const cartWith = (...items: CartItem[]) => {
        const hook = renderHook(() => useCart(), { wrapper: CartProvider });
        items.forEach((item) => act(() => hook.result.current.addItem(item)));
        return hook.result;
    };

    it("cambia talla y precio sin perder la personalización", () => {
        const cart = cartWith(jersey({ dorsalNombre: "BENGTSON", dorsalNumero: "27" }));
        act(() => cart.current.updateSize(cart.current.items[0], { id: "3xl", label: "3XL", price: 1045 }));
        expect(cart.current.items).toHaveLength(1);
        expect(cart.current.items[0]).toMatchObject({ talla: "3XL", size_id: "3xl", precio: 1045, dorsalNombre: "BENGTSON" });
        expect(cart.current.total).toBe(1045);
    });

    it("une la línea si la talla nueva ya estaba en el carrito", () => {
        const cart = cartWith(jersey(), jersey({ talla: "L", size_id: "l", cantidad: 2 }));
        act(() => cart.current.updateSize(cart.current.items[0], { id: "l", label: "L", price: 945 }));
        expect(cart.current.items).toHaveLength(1);
        expect(cart.current.items[0]).toMatchObject({ talla: "L", cantidad: 3 });
    });

    it("describe el artículo con los nombres que ve el cliente", () => {
        expect(describeCartItem(jersey({ parche: "Liga", dorsalNumero: "10" }))).toEqual([
            "Versión Jugador", "Parche Liga", "Dorsal 10",
        ]);
        expect(buildCartHelpMessage([jersey()])).toContain("Olimpia Local · Talla M · Versión Jugador x1");
    });
});

describe("confirmación del pedido", () => {
    beforeEach(() => sessionStorage.clear());

    it("recupera el resumen por código corto o UUID", () => {
        saveOrderSnapshot(snapshot);
        expect(parseOrderSnapshot(readOrderSnapshot(), "a1b2c3d4")).toEqual(snapshot);
        expect(parseOrderSnapshot(readOrderSnapshot(), snapshot.orderId)).toEqual(snapshot);
    });

    it("no muestra el resumen de otro pedido ni datos dañados", () => {
        saveOrderSnapshot(snapshot);
        expect(parseOrderSnapshot(readOrderSnapshot(), "FFFFFFFF")).toBeNull();
        expect(parseOrderSnapshot("{roto", "A1B2C3D4")).toBeNull();
        expect(parseOrderSnapshot(null, "A1B2C3D4")).toBeNull();
    });
});

describe("pantallas de compra", () => {
    it("solo /checkout pierde el menú", () => {
        expect(["/checkout", "/checkout/done", "/", null].map(isCheckoutPage)).toEqual([true, false, false, false]);
    });

    it("la ayuda flotante se quita en ficha, pago y saldo", () => {
        expect(["/producto/x", "/checkout", "/pagar/1", "/catalogo", null].map(hidesFloatingHelp)).toEqual([
            true, true, true, false, false,
        ]);
    });
});
