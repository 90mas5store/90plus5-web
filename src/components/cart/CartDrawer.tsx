"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ShoppingBag, X } from "lucide-react";
import { motion, AnimatePresence } from "@/lib/motion";
import { useCart } from "@/context/CartContext";
import { useModalDialog } from "@/hooks/useModalDialog";
import { cartItemKey } from "@/lib/cart/cartItem";
import { buttonClass } from "@/lib/ui/button";
import CartLine from "./CartLine";
import CartSummary from "./CartSummary";

const CART_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export default function CartDrawer() {
    const { items, isOpen, closeCart, clearCart } = useCart();
    const dialogRef = useModalDialog<HTMLElement>(isOpen, closeCart);
    const units = items.reduce((sum, item) => sum + item.cantidad, 0);

    // El carrito se vacía después de 7 días sin cambios
    useEffect(() => {
        const timestamp = localStorage.getItem("cartTimestamp");
        const now = Date.now();
        if (timestamp && now - parseInt(timestamp) > CART_TTL_MS) {
            clearCart();
            localStorage.removeItem("cartTimestamp");
        } else if (items.length > 0) {
            localStorage.setItem("cartTimestamp", now.toString());
        }
    }, [items, clearCart]);

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        key="overlay"
                        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[90]"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={closeCart}
                    />

                    <motion.aside
                        key="drawer"
                        ref={dialogRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="cart-title"
                        tabIndex={-1}
                        className="fixed top-0 right-0 h-dvh w-full sm:w-[450px] z-[100] flex flex-col bg-[#0a0c10] border-l border-white/[0.08] shadow-2xl outline-none"
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ type: "spring", stiffness: 300, damping: 35 }}
                    >
                        <div className="flex justify-between items-center pl-5 pr-3 py-3 border-b border-white/[0.08]">
                            <h2 id="cart-title" className="text-lg font-black text-white tracking-tight">
                                Tu carrito
                                {units > 0 && (
                                    <span className="ml-2 text-xs font-semibold text-neutral-400">
                                        {units} {units === 1 ? "artículo" : "artículos"}
                                    </span>
                                )}
                            </h2>
                            <button
                                type="button"
                                onClick={closeCart}
                                aria-label="Cerrar carrito"
                                className="w-11 h-11 flex items-center justify-center rounded-full text-neutral-300 hover:text-white hover:bg-white/[0.06] transition-colors"
                            >
                                <X className="w-5 h-5" aria-hidden="true" />
                            </button>
                        </div>

                        {items.length === 0 ? (
                            <div className="flex-1 flex flex-col justify-center items-center px-6 text-center">
                                <ShoppingBag className="w-10 h-10 text-neutral-500 mb-4" aria-hidden="true" />
                                <p className="text-lg font-bold text-white">Tu carrito está vacío</p>
                                <p className="mt-1 text-sm text-neutral-400 max-w-[260px]">
                                    Entrá al catálogo y elegí equipo, versión y talla.
                                </p>
                                <Link href="/catalogo" onClick={closeCart} className={buttonClass("primary", "md", "mt-5")}>
                                    Ver catálogo
                                </Link>
                            </div>
                        ) : (
                            <>
                                <ul className="flex-1 overflow-y-auto px-5 divide-y divide-white/[0.06] custom-scrollbar">
                                    {items.map((item) => (
                                        <li key={cartItemKey(item)}>
                                            <CartLine item={item} />
                                        </li>
                                    ))}
                                </ul>
                                <CartSummary />
                            </>
                        )}
                    </motion.aside>
                </>
            )}
        </AnimatePresence>
    );
}
