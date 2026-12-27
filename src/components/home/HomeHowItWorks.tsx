"use client";

import { useOrderPolicy } from "@/context/OrderPolicyContext";
import { buildHowItWorks } from "@/lib/config/howItWorks";

/** Comprar por encargo en tres pasos: qué se paga hoy, cuándo se cierra y cuándo llega. */
export default function HomeHowItWorks() {
    const steps = buildHowItWorks(useOrderPolicy());

    return (
        <section aria-labelledby="como-funciona" className="max-w-7xl mx-auto px-4 sm:px-6 pb-8 sm:pb-12">
            <h2 id="como-funciona" className="text-xl sm:text-3xl font-black text-white tracking-tight">
                Cómo funciona
            </h2>
            <ol className="mt-3 sm:mt-5 grid md:grid-cols-3 md:gap-8 divide-y md:divide-y-0 divide-white/[0.08] border-y border-white/[0.08]">
                {steps.map((step, index) => (
                    <li key={step.title} className="flex gap-4 py-4 sm:py-6">
                        <span aria-hidden="true" className="text-2xl sm:text-3xl font-black leading-none text-primary tabular-nums">
                            {index + 1}
                        </span>
                        <div>
                            <h3 className="text-sm sm:text-base font-extrabold text-white">{step.title}</h3>
                            <p className="mt-1 text-sm leading-relaxed text-white/80">{step.text}</p>
                        </div>
                    </li>
                ))}
            </ol>
        </section>
    );
}
