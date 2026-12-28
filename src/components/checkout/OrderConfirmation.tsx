"use client";

import { useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Upload } from "lucide-react";
import SocialBand from "@/components/social/SocialBand";
import BankAccountsList from "@/components/checkout/BankAccountsList";
import { saveCoupon } from "@/lib/cart/savedCoupon";
import { trackPurchaseOnce } from "@/components/analytics/AnalyticsTracker";
import type { BankAccount } from "@/lib/config/banks";
import { useOrderPolicy } from "@/context/OrderPolicyContext";
import { useClientValue } from "@/hooks/useClientValue";
import { cartItemKey, describeCartItem, formatCartSize } from "@/lib/cart/cartItem";
import { parseOrderSnapshot, readOrderSnapshot, type OrderSnapshot } from "@/lib/checkout/orderSnapshot";
import { formatLeadTime } from "@/lib/config/orderPolicy";
import { INFO_ROUTES } from "@/lib/config/routes";
import { SERVICE_TIMES } from "@/lib/config/site";
import { formatPrice } from "@/lib/products/price";
import { buttonClass } from "@/lib/ui/button";
import { getWhatsappLink } from "@/lib/whatsapp";

const CARD =
  "bg-[#0a0c10]/80 border border-white/[0.08] rounded-2xl sm:rounded-3xl p-4 sm:p-6 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent";

function OrderDetails({ order, isPaid }: { order: OrderSnapshot; isPaid: boolean }) {
  const totals = [
    ...(order.discount > 0 ? [{ label: "Descuento", value: `-L ${formatPrice(order.discount)}` }] : []),
    { label: "Envío", value: order.shipping === 0 ? "Gratis" : `L ${formatPrice(order.shipping)}` },
    { label: "Total del pedido", value: `L ${formatPrice(order.total)}` },
    { label: isPaid ? "Pagado hoy" : "Anticipo por pagar", value: `L ${formatPrice(order.deposit)}` },
    ...(order.total > order.deposit
      ? [{ label: order.shipping > 0 ? "Saldo y envío, cuando llegue" : "Saldo cuando llegue", value: `L ${formatPrice(order.total - order.deposit)}` }]
      : []),
    ...(order.paymentMethodName ? [{ label: "Forma de pago", value: order.paymentMethodName }] : []),
    ...(order.destination ? [{ label: "Entrega", value: order.destination }] : []),
  ];

  return (
    <section className={CARD}>
      <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white">Tu pedido</h2>
      <ul className="mt-2 divide-y divide-white/[0.06]">
        {order.items.map((item) => (
          <li key={cartItemKey(item)} className="flex items-start gap-3.5 py-3">
            <div className="relative w-14 h-16 rounded-xl overflow-hidden bg-black border border-white/10 shrink-0">
              <Image src={item.imagen} alt="" fill sizes="56px" className="object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-white leading-snug">{item.equipo}</p>
              <p className="text-xs text-neutral-300">{item.modelo}</p>
              <p className="mt-1 text-xs text-neutral-400">
                {[`Talla ${formatCartSize(item)}`, ...describeCartItem(item), `x${item.cantidad}`].join(" · ")}
              </p>
            </div>
            <p className="text-sm font-bold text-white tabular-nums shrink-0">L {formatPrice(item.precio * item.cantidad)}</p>
          </li>
        ))}
      </ul>
      <dl className="pt-3 border-t border-white/[0.08] space-y-2 text-xs sm:text-sm">
        {totals.map(({ label, value }) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-neutral-400">{label}</dt>
            <dd className="text-right font-bold text-white tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

interface OrderConfirmationProps {
  orderId: string;
  /** Código corto que ve el cliente. */
  orderNumber: string;
  /** La pasarela externa devolvió al cliente con el pago aprobado. */
  returnedPaid: boolean;
  bankAccounts: BankAccount[];
}

export default function OrderConfirmation({ orderId, orderNumber, returnedPaid, bankAccounts }: OrderConfirmationProps) {
  const policy = useOrderPolicy();

  const rawSnapshot = useClientValue<string | null>(readOrderSnapshot, null);
  const order = useMemo(() => parseOrderSnapshot(rawSnapshot, orderNumber), [rawSnapshot, orderNumber]);
  const isPaid = returnedPaid || Boolean(order?.isPaid);
  const firstName = order?.customerName.split(/\s+/)[0];
  const deposit = order ? formatPrice(order.deposit) : null;

  // El cupón ya se usó: que no quede puesto para otro pedido
  useEffect(() => saveCoupon(null), []);

  // Los demás métodos ya registran la compra en el checkout; aquí solo la que vuelve de la pasarela
  useEffect(() => {
    if (!returnedPaid) return;
    const saved = parseOrderSnapshot(readOrderSnapshot(), orderNumber);
    trackPurchaseOnce(orderId, {
      order_id: orderId,
      order_number: orderNumber,
      total: saved?.total,
      item_count: saved?.items.length,
      payment_method: "tarjeta",
    });
  }, [returnedPaid, orderId, orderNumber]);

  useEffect(() => {
    import("canvas-confetti").then(({ default: confetti }) => {
      // Un solo disparo que desaparece en cerca de un segundo
      const burst = { particleCount: 40, spread: 60, ticks: 55, disableForReducedMotion: true };
      confetti({ ...burst, angle: 60, origin: { x: 0 } });
      confetti({ ...burst, angle: 120, origin: { x: 1 } });
    });
  }, []);

  const helpLink = getWhatsappLink({ message: `¡Hola! Tengo una duda con mi pedido #${orderNumber}.` });
  const trackingHref = `${INFO_ROUTES.tracking}?order=${orderId}`;

  return (
    <div
      style={{ paddingTop: "calc(var(--header-height, 4.5rem) + 1.5rem)" }}
      className="min-h-dvh bg-[#07080a] text-white pb-28 px-4 sm:px-6"
    >
      <div className="max-w-5xl mx-auto">
        <header className="text-center mb-6 sm:mb-8">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" aria-hidden="true" />
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
            {isPaid ? "¡Pedido confirmado" : "¡Pedido recibido"}
            {firstName ? `, ${firstName}!` : "!"}
          </h1>
          <p className="mt-2 text-sm text-neutral-300">
            Tu número de pedido es <strong className="font-mono text-white">{orderNumber}</strong>
          </p>
        </header>

        <div className={order ? "grid lg:grid-cols-2 gap-4 sm:gap-6 items-start" : "max-w-lg mx-auto"}>
          <div className="space-y-4 sm:space-y-6 min-w-0">
            <section className={CARD}>
              {isPaid ? (
                <>
                  <h2 className="text-sm sm:text-base font-extrabold tracking-tight">Tu pago fue recibido</h2>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-300">
                    No tenés que enviar comprobante. Tu pedido llega en {formatLeadTime(policy)} y te escribimos por WhatsApp
                    para coordinar la entrega.
                  </p>
                  <Link href={trackingHref} className={buttonClass("primary", "md", "w-full mt-5")}>
                    Rastrear mi pedido
                  </Link>
                </>
              ) : (
                <>
                  <h2 className="text-sm sm:text-base font-extrabold tracking-tight">
                    {deposit ? `Falta tu anticipo de L ${deposit}` : "Falta tu anticipo"}
                  </h2>
                  <p className="mt-2 mb-5 text-sm leading-relaxed text-neutral-300">
                    Transferí a una de estas cuentas y subí el comprobante. Lo revisamos y confirmamos tu pedido. Plazo de
                    revisión: {SERVICE_TIMES.proofReview}.
                  </p>
                  <BankAccountsList accounts={bankAccounts} />
                  <Link href={`/pagar/${orderId}`} className={buttonClass("primary", "md", "w-full mt-5")}>
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    Subir comprobante
                  </Link>
                </>
              )}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 text-xs text-neutral-300">
                <a href={helpLink} target="_blank" rel="noopener noreferrer" className="py-2 underline underline-offset-2 hover:text-white">
                  ¿Dudas? Escribinos por WhatsApp
                </a>
                <Link href={isPaid ? "/catalogo" : trackingHref} className="py-2 underline underline-offset-2 hover:text-white">
                  {isPaid ? "Volver al catálogo" : "Rastrear mi pedido"}
                </Link>
              </div>
            </section>
            <SocialBand />
          </div>

          {order && <OrderDetails order={order} isPaid={isPaid} />}
        </div>
      </div>
    </div>
  );
}
