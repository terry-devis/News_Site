import { headers } from "next/headers";

const FALLBACK_PUBLIC_SITE = "https://daily-afadiat-site.vercel.app";

/**
 * Resolves the canonical public site origin for sitemaps, RSS, robots.txt,
 * canonical URLs, hreflang alternates, and JSON-LD schema.
 *
 * Prioritizes the incoming request Host (so custom domains work immediately
 * without stale env vars), then falls back to NEXT_PUBLIC_SITE_URL.
 */
export function resolvePublicSiteUrl(req = null) {
  try {
    let rawHost = "";
    let rawProto = "https";
    if (req?.headers) {
      rawHost =
        req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
      rawProto =
        req.headers.get("x-forwarded-proto") ||
        (rawHost.startsWith("localhost") ? "http" : "https");
    } else {
      const h = headers();
      rawHost = h.get("x-forwarded-host") || h.get("host") || "";
      rawProto =
        h.get("x-forwarded-proto") ||
        (rawHost.startsWith("localhost") ? "http" : "https");
    }
    const host = String(rawHost).split(",")[0].trim();
    const proto = String(rawProto).split(",")[0].trim() || "https";
    if (
      host &&
      !host.includes("localhost") &&
      !host.includes("127.0.0.1") &&
      !host.includes("admin")
    ) {
      return `${proto}://${host}`;
    }
  } catch {
    // headers() is unavailable outside request context during static build
  }

  const envUrl = String(process.env.NEXT_PUBLIC_SITE_URL || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\/$/, "");
  if (
    envUrl &&
    !envUrl.includes("localhost") &&
    !envUrl.includes("127.0.0.1") &&
    !envUrl.includes("daily-insaaf")
  ) {
    return envUrl;
  }

  return FALLBACK_PUBLIC_SITE;
}
