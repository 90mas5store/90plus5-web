"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  ArrowLeft,
  Upload,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Button from "../../../components/ui/MainButton";
import BankAccountsList from "@/components/checkout/BankAccountsList";
import { getWhatsappLink } from "@/lib/whatsapp";
import { trackPurchaseOnce } from "@/components/analytics/AnalyticsTracker";
import { buttonClass } from "@/lib/ui/button";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { SERVICE_TIMES } from "@/lib/config/site";
import { readCheckoutCustomerName } from "@/lib/checkout/customerName";
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { formatLeadTime } from '@/lib/config/orderPolicy';

interface CartItem {
  imagen: string;
  equipo: string;
  modelo: string;
  talla?: string;
  dorsalNombre?: string;
  dorsalNumero?: string;
  precio: number;
  cantidad: number;
}

const ONLINE_METHODS = new Set(["tarjeta", "pasarela", "pixelpay", "n1co"]);

function CheckoutDoneContent() {
  const policy = useOrderPolicy();
  const params = useSearchParams();
  const router = useRouter();

  const orderId = params.get("orderId");
  const fullOrderId = params.get("fullOrderId") || orderId; // UUID completo para comprobante
  const nombreParam = params.get("nombre");
  const total = params.get("total");
  const anticipo = params.get("anticipo");
  const envio = params.get("envio");
  const metodo = params.get("metodo") || "transferencia";
  const municipio = params.get("municipio");
  const departamento = params.get("departamento");
  const paymentStatus = params.get("status");
  const isPaidOnline = ONLINE_METHODS.has(metodo) && paymentStatus === "success";
  // En efectivo solo se paga el saldo: el anticipo también va por transferencia
  // Del pedido, no de la regla vigente: pudo cambiar después
  const depositPct = Number(total) > 0 ? Math.round((Number(anticipo) / Number(total)) * 100) : policy.depositPercent;
  const needsDeposit = metodo === "transferencia" || metodo === "efectivo";

  // Al volver de una pasarela externa el nombre no viene en la URL
  const [nombre, setNombre] = useState(nombreParam);
  const [productos, setProductos] = useState<CartItem[]>([]);

  useEffect(() => {
    setNombre(nombreParam || readCheckoutCustomerName());
  }, [nombreParam]);

  useEffect(() => {
    const orderKey = fullOrderId || orderId;
    if (orderKey && (paymentStatus === "success" || metodo !== "tarjeta")) {
      trackPurchaseOnce(orderKey, {
        order_id: fullOrderId || undefined,
        order_number: orderId || undefined,
        total: total ? Number(total) : undefined,
        payment_method: metodo,
      });
    }
  }, [fullOrderId, orderId, paymentStatus, metodo, total]);

  useEffect(() => {
    const savedCart = localStorage.getItem("cartItems");
    if (savedCart) {
      setProductos(JSON.parse(savedCart));
    }

    // 🎊 Confetti — carga dinámica para no incluirlo en el bundle inicial
    import("canvas-confetti").then(({ default: confetti }) => {
      // Un solo disparo que desaparece en cerca de un segundo
      const burst = { particleCount: 40, spread: 60, ticks: 55, disableForReducedMotion: true };
      confetti({ ...burst, angle: 60, origin: { x: 0 } });
      confetti({ ...burst, angle: 120, origin: { x: 1 } });
    });
  }, []);

  const handleShare = () => {
    const saludo = nombre ? `Hola, soy *${nombre}*.` : "Hola.";
    const message = isPaidOnline
      ? `${saludo} Acabo de realizar mi pedido *#${orderId}* pagado con *Tarjeta* por un monto de *L${total}*.`
      : `${saludo} Te comparto el comprobante de mi pedido *${orderId}* por un monto de *L${total}* (${metodo}).`;
    const whatsappURL = getWhatsappLink({ message });
    window.open(whatsappURL, "_blank");
  };

  return (
    <div className="min-h-dvh bg-[#0a0a0a] text-white pt-24 pb-20 px-4 sm:px-6 relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-primary/5 blur-[120px] -z-10" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-green-500/5 blur-[120px] -z-10" />

      <div className="max-w-4xl mx-auto">

        {/* ✅ SUCCESS HEADER */}
        <div
          className="animate-enter text-center mb-12"
        >
          <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center border-2 border-green-500 mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-green-500" />
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tighter uppercase mb-3">
            {isPaidOnline ? "¡Pedido confirmado!" : "¡Pedido recibido!"}
          </h1>
          <p className="text-gray-400 text-lg">
            Gracias por tu compra{nombre && <>, <span className="text-white font-bold">{nombre}</span></>}
          </p>
          {needsDeposit && (
            <p className="text-white text-base mt-2">
              Falta tu anticipo de <strong>L{anticipo}</strong>. Tu pedido queda confirmado cuando revisemos el comprobante.
            </p>
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-8">

          {/* 📋 COLUMNA IZQUIERDA: DETALLES DEL PEDIDO */}
          <div
            className="animate-enter space-y-6"
          >
            {/* Resumen del Pedido */}
            <section className="bg-white/5 backdrop-blur-md sm:backdrop-blur-xl border border-white/10 p-6 rounded-[2rem]">
              <h2 className="text-xl font-black uppercase tracking-tight mb-6">Resumen del Pedido</h2>

              <div className="space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-white/5">
                  <span className="text-gray-400 text-sm">ID del Pedido</span>
                  <span className="font-black text-primary">{orderId}</span>
                </div>

                <div className="flex justify-between items-center pb-3 border-b border-white/5">
                  <span className="text-gray-400 text-sm">Total</span>
                  <span className="text-2xl font-black text-white">L{total}</span>
                </div>

                {envio !== null && (
                  <div className="flex justify-between items-center pb-3 border-b border-white/5">
                    <span className="text-gray-400 text-sm">
                      {parseFloat(envio) === 0 ? "Envío local" : "Envío nacional"}
                    </span>
                    {parseFloat(envio) === 0 ? (
                      <span className="font-bold text-green-500">Gratis</span>
                    ) : (
                      <span className="font-bold text-white">L{parseFloat(envio).toLocaleString("es-HN")}</span>
                    )}
                  </div>
                )}

                <div className="flex justify-between items-center pb-3 border-b border-white/5">
                  <span className="text-gray-400 text-sm">
                    {isPaidOnline
                      ? (parseFloat(anticipo || "0") >= parseFloat(total || "0") ? "Monto Pagado (100%)" : `Anticipo pagado (${depositPct}%)`)
                      : `Anticipo por pagar (${depositPct}%)`}
                  </span>
                  <span className="text-xl font-black text-green-500">L{anticipo}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">Método de Pago</span>
                  <span className="font-bold text-white capitalize">
                    {metodo === "tarjeta" ? "Tarjeta de Crédito / Débito" : metodo}
                  </span>
                </div>

                {municipio && (
                  <div className="pt-3 border-t border-white/5">
                    <span className="text-gray-400 text-sm block mb-1">Dirección de Envío</span>
                    <span className="text-white font-medium">{municipio}, {departamento}</span>
                  </div>
                )}
              </div>
            </section>

            {/* Productos */}
            {productos.length > 0 && (
              <section className="bg-white/5 backdrop-blur-md sm:backdrop-blur-xl border border-white/10 p-6 rounded-[2rem]">
                <h2 className="text-xl font-black uppercase tracking-tight mb-6">Artículos</h2>
                <div className="space-y-4">
                  {productos.map((item, idx) => (
                    <div key={idx} className="flex gap-4 pb-4 border-b border-white/5 last:border-0">
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-black border border-white/10 shrink-0">
                        <Image
                          src={item.imagen}
                          alt={item.equipo}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-black text-white truncate">{item.equipo}</p>
                        <p className="text-xs text-gray-400">{item.modelo}</p>
                        {item.talla && <p className="text-xs text-gray-500">Talla: {item.talla}</p>}
                        {item.dorsalNombre && (
                          <p className="text-xs text-primary font-bold">
                            Dorsal: {item.dorsalNumero} {item.dorsalNombre}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-black text-white">L{item.precio}</p>
                        <p className="text-xs text-gray-500">x{item.cantidad}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* 🏦 COLUMNA DERECHA: INFORMACIÓN DE PAGO */}
          <div
            className="animate-enter space-y-6"
          >
            {needsDeposit && (
              <>
                {/* Instrucciones */}
                <section className="bg-primary/10 backdrop-blur-md sm:backdrop-blur-xl border border-primary/20 p-6 rounded-[2rem]">
                  <h2 className="text-xl font-black uppercase tracking-tight mb-4 text-primary">
                    Instrucciones de Pago
                  </h2>
                  <ol className="space-y-3 text-sm text-gray-300">
                    <li className="flex gap-3">
                      <span className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-xs font-black shrink-0">1</span>
                      <span>Realiza la transferencia del <strong className="text-white">anticipo de L{anticipo}</strong> a cualquiera de las cuentas de abajo</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-xs font-black shrink-0">2</span>
                      <span>Guarda tu comprobante de pago</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-xs font-black shrink-0">3</span>
                      <span>Envíanos el comprobante por WhatsApp con tu número de pedido</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-xs font-black shrink-0">4</span>
                      <span>Revisamos el comprobante y confirmamos tu pedido. Plazo de revisión: {SERVICE_TIMES.proofReview}</span>
                    </li>
                  </ol>
                </section>

                {/* Cuentas Bancarias - Acordeón */}
                <BankAccountsList amount={anticipo} />


                {/* Botón Subir Comprobante */}
                <a
                  href={`/comprobante/${fullOrderId}`}
                  className={buttonClass('primary', 'md', 'w-full')}
                >
                  <Upload className="w-5 h-5" />
                  <span>Subir comprobante de pago</span>
                </a>

                {/* Botón WhatsApp */}
                <Button
                  onClick={handleShare}
                  variant="secondary"
                  className="w-full"
                >
                  <WhatsAppIcon className="w-5 h-5" />
                  <span>Enviar por WhatsApp</span>
                </Button>
              </>
            )}

            {isPaidOnline && (
              <section className="bg-emerald-500/10 backdrop-blur-md sm:backdrop-blur-xl border border-emerald-500/20 p-6 sm:p-8 rounded-[2rem] space-y-6">
                <div className="flex items-center gap-3 text-emerald-400">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-7 h-7 text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black uppercase tracking-tight text-white">
                      Pago Verificado con Éxito
                    </h2>
                    <p className="text-xs text-emerald-400 font-bold">
                      Procesado y confirmado vía Tarjeta en línea
                    </p>
                  </div>
                </div>

                <div className="space-y-3 text-sm text-gray-300 bg-black/40 border border-white/5 p-4 rounded-2xl">
                  <p className="leading-relaxed">
                    <strong className="text-white">¡No necesitas enviar comprobante ni realizar transferencias adicionales!</strong> Tu pago fue recibido y registrado automáticamente en nuestro sistema.
                  </p>
                  <p className="text-xs text-gray-400">
                    Tu pedido bajo encargo está en gestión (llegada estimada de {formatLeadTime(policy)}). Te notificaremos vía WhatsApp cuando arribe al país para coordinar tu entrega o despacho.
                  </p>
                </div>

                <Button
                  onClick={handleShare}
                  className="w-full"
                >
                  <WhatsAppIcon className="w-5 h-5" />
                  <span>Contactar por WhatsApp</span>
                </Button>
              </section>
            )}

            {metodo === "whatsapp" && (
              <section className="bg-green-500/10 backdrop-blur-md sm:backdrop-blur-xl border border-green-500/20 p-6 rounded-[2rem] text-center">
                <h2 className="text-xl font-black uppercase tracking-tight mb-4 text-green-500">
                  Confirmación por WhatsApp
                </h2>
                <p className="text-gray-300 mb-6">
                  Te hemos redirigido a WhatsApp. Completa tu pedido enviando el mensaje.
                </p>
                <Button
                  onClick={handleShare}
                  className="w-full"
                >
                  Abrir WhatsApp de nuevo
                </Button>
              </section>
            )}
          </div>
        </div>

        {/* Botón Volver */}
        <div
          className="animate-enter mt-12 text-center"
        >
          <button
            onClick={() => router.push("/catalogo")}
            className="inline-flex items-center gap-2 text-gray-500 hover:text-white transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-bold uppercase tracking-widest">Volver al Catálogo</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutDonePage() {
  return (
    <Suspense fallback={<div className="min-h-dvh flex items-center justify-center bg-[#0a0a0a] text-white">Cargando detalles de tu pedido...</div>}>
      <CheckoutDoneContent />
    </Suspense>
  );
}
