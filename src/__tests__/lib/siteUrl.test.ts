import { describe, it, expect } from "vitest";
import { resolveSiteUrl, PRODUCTION_URL } from "@/lib/config/site";

describe("resolveSiteUrl", () => {
    it("usa NEXT_PUBLIC_SITE_URL cuando es un dominio real", () => {
        expect(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://staging.90mas5.store/" })).toBe(
            "https://staging.90mas5.store"
        );
    });

    it("permite localhost en desarrollo", () => {
        expect(
            resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "http://localhost:3000", NODE_ENV: "development" })
        ).toBe("http://localhost:3000");
    });

    it("nunca usa localhost en producción de Vercel", () => {
        expect(
            resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "http://localhost:3000", VERCEL_ENV: "production" })
        ).toBe(PRODUCTION_URL);
        expect(
            resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "http://localhost:3000", NODE_ENV: "production", VERCEL: "1" })
        ).toBe(PRODUCTION_URL);
    });

    it("cae al dominio canónico si la variable no existe", () => {
        expect(resolveSiteUrl({})).toBe(PRODUCTION_URL);
    });
});
