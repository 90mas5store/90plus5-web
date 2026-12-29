import { startDeferredErrorReporting } from "@/lib/monitoring/deferredErrors";

if (typeof window !== "undefined" && process.env.NODE_ENV === "production") {
    startDeferredErrorReporting();
}
