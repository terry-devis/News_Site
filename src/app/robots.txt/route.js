import { resolvePublicSiteUrl } from "@/lib/seoUrl";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req) {
  const isAdmin = (process.env.NEXT_PUBLIC_APP_ROLE || "").toLowerCase() === "admin";
  if (isAdmin) {
    const body = ["User-agent: *", "Disallow: /", ""].join("\n");
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  const baseUrl = resolvePublicSiteUrl(req);
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /admin/",
    "Disallow: /api/",
    "",
    `Sitemap: ${baseUrl}/sitemap.xml`,
    `Sitemap: ${baseUrl}/news-sitemap.xml`,
    "",
  ].join("\n");

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
    },
  });
}
