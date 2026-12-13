"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

export default function GoogleAnalytics({ gaId }) {
  const pathname = usePathname();
  const initializedRef = useRef(false);

  const safeId = typeof gaId === "string" ? gaId.trim() : "";
  const isValidId = /^G-[A-Z0-9]+$/i.test(safeId);
  const isAdminRoute = pathname?.startsWith("/admin");

  useEffect(() => {
    if (!isValidId || isAdminRoute) return;
    if (!initializedRef.current) {
      initializedRef.current = true;
      return;
    }
    if (typeof window !== "undefined" && typeof window.gtag === "function") {
      const pagePath = `${window.location.pathname}${window.location.search}`;
      window.gtag("config", safeId, { page_path: pagePath });
    }
  }, [pathname, safeId, isValidId, isAdminRoute]);

  if (!isValidId || isAdminRoute) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${safeId}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', '${safeId}', { send_page_view: true });
        `}
      </Script>
    </>
  );
}
