import { NextRequest, NextResponse } from "next/server";
import { clearProductCache } from "@/lib/api";
import { isRefreshSignature } from "@/lib/cache/refreshSignature";
import { REFRESH_HEADER, refreshPages } from "@/lib/cache/refreshStore";
import { invalidateSearchSettingsCache } from "@/lib/search/searchSettings";

/** Lo llama otra copia del admin (firma) o una llamada manual con REVALIDATE_SECRET. */
function isAuthorized(request: NextRequest): boolean {
    if (isRefreshSignature(request.headers.get(REFRESH_HEADER))) return true;
    const secret = process.env.REVALIDATE_SECRET;
    const received = request.headers.get("x-webhook-secret") ?? request.nextUrl.searchParams.get("secret");
    return Boolean(secret) && received === secret;
}

/** Descarta las páginas guardadas de toda la tienda para que muestre los datos actuales. */
export async function POST(request: NextRequest) {
    if (!isAuthorized(request)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    clearProductCache("all");
    invalidateSearchSettingsCache();
    refreshPages();

    return NextResponse.json({ revalidated: true, timestamp: new Date().toISOString() });
}
