import Link from "next/link";
import { DEFAULT_HOME_STYLES_SETTINGS, type HomeStylesSettings } from "@/lib/homeStylesSettings";
import { buttonClass } from "@/lib/ui/button";

/** Tres accesos por tipo de camisa. En qué se diferencian se explica en la ficha. */
export default function HomeVersions({ settings = DEFAULT_HOME_STYLES_SETTINGS }: { settings?: HomeStylesSettings }) {
    if (settings.enabled === false) return null;
    return (
        <section aria-labelledby="versiones" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9">
            <h2 id="versiones" className="text-xl font-black tracking-tight text-white sm:text-3xl">{settings.title}</h2>
            <ul className="mt-3 grid gap-2 sm:mt-5 sm:grid-cols-3 sm:gap-3">
                {[settings.card1, settings.card2, settings.card3].map((version) => (
                    <li key={version.id}>
                        <Link href={version.href} className={buttonClass("secondary", "md", "w-full")}>{version.title}</Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
