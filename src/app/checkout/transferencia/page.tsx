"use client";

import { useSearchParams, useRouter } from "next/navigation";
import Button from "../../../components/ui/MainButton";
import { useEffect, Suspense } from "react";
import BankAccountsList from "@/components/checkout/BankAccountsList";

function TransferenciaContent() {
  const params = useSearchParams();
  const router = useRouter();

  const orderId = params.get("orderId");
  const nombre = params.get("nombre");
  const total = params.get("total");
  const metodo = params.get("metodo") || "transferencia";

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleConfirm = () => {
    // Redirige al done con los mismos datos
    const query = new URLSearchParams({
      orderId: orderId ?? "",
      nombre: nombre ?? "",
      total: total ?? "",
      metodo,
    }).toString();
    router.push(`/checkout/done?${query}`);
  };

  return (
    <div className="min-h-dvh bg-black text-white flex flex-col items-center justify-center px-6 py-20">
      <div
        className="animate-enter max-w-lg w-full bg-white/5 backdrop-blur-lg border border-white/10 p-8 rounded-2xl shadow-xl"
      >
        <h1 className="text-2xl font-bold text-[#E50914] mb-6 text-center">
          Transferencia bancaria
        </h1>

        <p className="text-gray-300 text-center mb-6">
          Gracias <span className="text-white font-semibold">{nombre}</span>,
          tu pedido ha sido registrado correctamente.
          Solo falta realizar el pago por transferencia.
        </p>

        <div className="mb-8">
          <BankAccountsList amount={params.get("anticipo") ?? total} />
          <p className="text-xs text-gray-500 mt-3 italic">
            Envía tu comprobante al WhatsApp o presiona el botón de abajo cuando ya hayas realizado la transferencia.
          </p>
        </div>

        <Button onClick={handleConfirm} className="w-full mt-4">
          He realizado la transferencia
        </Button>

        <button
          onClick={() => router.push("/catalogo")}
          className="mt-4 w-full text-sm text-gray-400 hover:text-white transition"
        >
          ← Volver al catálogo
        </button>
      </div>
    </div>
  );
}

export default function TransferenciaPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh flex items-center justify-center bg-black text-white">Cargando instrucciones...</div>}>
      <TransferenciaContent />
    </Suspense>
  )
}
