"use client";

import Link from "next/link";
import { useOrderPolicy } from "@/context/OrderPolicyContext";
import { buildHowItWorks } from "@/lib/config/howItWorks";

/** Comprar por encargo en una franja: elegir, pagar el anticipo y cuándo llega. El detalle vive en Ayuda. */
export default function HomeHowItWorks() {
    const steps = buildHowItWorks(useOrderPolicy());

    return (
        <section aria-label="Cómo funciona" className="border-y border-white/[0.08]">
            <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
                <ol className="flex flex-col gap-1.5 text-sm font-bold text-white sm:text-base lg:flex-row lg:gap-10">
                    {steps.map((step, index) => (
                        <li key={step.title} className="flex gap-2.5">
                            <span aria-hidden="true" className="w-3 font-black tabular-nums text-red-500">{index + 1}</span>
                            {step.title}
                        </li>
                    ))}
                </ol>
                <Link href="/ayuda" className="inline-flex min-h-11 items-center text-sm font-semibold text-neutral-300 underline underline-offset-4 hover:text-white">
                    Cómo se compra
                </Link>
            </div>
        </section>
    );
}
