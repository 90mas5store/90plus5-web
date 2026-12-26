"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Building2, CheckCircle2, ChevronDown, Copy } from "lucide-react";
import { motion } from "@/lib/motion";
import type { BankAccount } from "@/lib/config/banks";

interface BankAccountsListProps {
  /** Monto a transferir, sin símbolo. Si falta, no se muestra ese campo. */
  amount?: string | null;
}

/** Cuentas activas del admin, en acordeón. Única vista de cuentas del checkout. */
export default function BankAccountsList({ amount }: BankAccountsListProps) {
  const [bancosDisponibles, setBancosDisponibles] = useState<BankAccount[]>([]);
  const [bancosLoading, setBancosLoading] = useState(true);
  const [expandedBank, setExpandedBank] = useState<number | null>(null); // null = todas colapsadas
  const [copied, setCopied] = useState("");

  useEffect(() => {
    fetch("/api/bank-accounts")
      .then((res) => res.json())
      .then((data) => {
        if (data.accounts?.length > 0) setBancosDisponibles(data.accounts);
      })
      .catch((err) => {
        console.error("Error al cargar cuentas bancarias:", err);
      })
      .finally(() => {
        setBancosLoading(false);
      });
  }, []);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopied(field);
    setTimeout(() => setCopied(""), 2000);
  };

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 mb-4">
        Selecciona una cuenta para transferir
      </h3>

        {/* Skeleton mientras cargan las cuentas */}
        {bancosLoading && (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white/5 border border-white/10 rounded-[1.5rem] p-5 animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/10 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-white/10 rounded w-32" />
                    <div className="h-3 bg-white/5 rounded w-20" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!bancosLoading && bancosDisponibles.map((banco, idx) => {
          const isExpanded = expandedBank === idx;

          return (
            <motion.div
              key={banco.numero}
              initial={false}
              className="bg-white/5 backdrop-blur-md sm:backdrop-blur-xl border border-white/10 rounded-[1.5rem] overflow-hidden"
            >
              {/* Header - Siempre visible */}
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => setExpandedBank(isExpanded ? null : idx)}
                className="w-full p-5 flex items-center gap-4 hover:bg-white/5 transition-colors"
              >
                {/* Logo */}
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center overflow-hidden p-1 shrink-0">
                  {banco.logo ? (
                    <Image src={banco.logo} alt={banco.banco} width={48} height={48} className="object-contain" />
                  ) : (
                    <Building2 className="w-6 h-6 text-primary" />
                  )}
                </div>

                {/* Nombre del banco */}
                <div className="flex-1 text-left">
                  <h3 className="font-black text-white text-base">{banco.banco}</h3>
                  <p className="text-xs text-gray-500">{banco.tipo}</p>
                </div>

                {/* Icono expandir/colapsar */}
                <motion.div
                  animate={{ rotate: isExpanded ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                </motion.div>
              </button>

              {/* Detalles - Expandible */}
              <motion.div
                initial={false}
                animate={{
                  height: isExpanded ? "auto" : 0,
                  opacity: isExpanded ? 1 : 0
                }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="px-5 pb-5 pt-2 space-y-4 border-t border-white/5">
                  {/* Titular */}
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-2">
                      Titular de la Cuenta
                    </label>
                    <div className="flex items-center justify-between bg-black/40 border border-white/10 rounded-xl px-4 py-3">
                      <span className="font-bold text-white text-sm">{banco.titular}</span>
                    </div>
                  </div>

                  {/* Número de cuenta */}
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-2">
                      Número de Cuenta
                    </label>
                    <div className="flex items-center justify-between bg-black/40 border border-white/10 rounded-xl px-4 py-3">
                      <span className="font-black text-primary text-lg tracking-wider">{banco.numero}</span>
                      <button
                        type="button"
                        aria-label="Copiar número de cuenta"
                        onClick={() => copyToClipboard(banco.numero, `cuenta-${idx}`)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        {copied === `cuenta-${idx}` ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                        ) : (
                          <Copy className="w-5 h-5 text-gray-400" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Monto a transferir */}
                  {amount && (
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-2">
                      Monto a Transferir
                    </label>
                    <div className="flex items-center justify-between bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3">
                      <span className="font-black text-green-500 text-2xl">L{amount}</span>
                      <button
                        type="button"
                        aria-label="Copiar monto"
                        onClick={() => copyToClipboard(amount, `monto-${idx}`)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        {copied === `monto-${idx}` ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                        ) : (
                          <Copy className="w-5 h-5 text-gray-400" />
                        )}
                      </button>
                    </div>
                  </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          );
        })}

        {!bancosLoading && bancosDisponibles.length === 0 && (
          <div className="bg-white/5 border border-white/10 rounded-[1.5rem] p-5 text-center text-gray-400 text-sm">
            No hay cuentas disponibles en este momento. Contáctanos por WhatsApp.
          </div>
        )}
    </div>
  );
}
