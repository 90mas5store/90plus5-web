"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Copy } from "lucide-react";
import type { BankAccount } from "@/lib/config/banks";
import { NO_BANK_ACCOUNTS_MESSAGE } from "@/lib/config/paymentCopy";
import { buttonClass } from "@/lib/ui/button";

/** Cuentas activas del admin, con el número listo para copiar. */
export default function BankAccountsList({ accounts }: { accounts: BankAccount[] }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (accounts.length === 0) return <p className="text-sm text-neutral-300">{NO_BANK_ACCOUNTS_MESSAGE}</p>;

  const copy = async ({ id, numero }: BankAccount) => {
    try {
      await navigator.clipboard.writeText(numero);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Sin permiso para copiar: el número se puede seleccionar a mano
    }
  };

  return (
    <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
      {accounts.map((account) => {
        const isCopied = copiedId === account.id;
        return (
          <li key={account.id} className="flex items-center gap-3 py-3.5">
            {account.logo && (
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-white">
                <Image src={account.logo} alt="" fill sizes="36px" className="object-contain p-1" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white">{account.banco}</p>
              <p className="font-mono text-base font-black text-white select-all break-all">{account.numero}</p>
              <p className="text-xs text-neutral-400">{account.tipo} · {account.titular}</p>
            </div>
            <button
              type="button"
              onClick={() => copy(account)}
              aria-label={`Copiar el número de cuenta de ${account.banco}`}
              className={buttonClass("secondary", "sm", "shrink-0")}
            >
              {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span aria-live="polite">{isCopied ? "Copiado" : "Copiar"}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
