import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabaseServer";
import { unpackArticleMeta, packArticleMeta, getStoryHref } from "@/lib/articleMeta";
import { enforceMaxFeaturedLimit } from "@/lib/featuredLimit";
import { requirePermission } from "@/lib/auth";
import {
  resolveValidCategoryId,
  resolveUniqueArticleSlug,
  registerSlugRedirect,
} from "@/lib/cmsDb";

export async function GET(req, { params }) {
  try {
    const { id } = params;
    const { data, error } = await supabaseAdmin
      .from("articles")
      .select("*, categories(*)")
      .eq("id", id)
      .single();

    if (error) throw error;

    const { status, excerptEn, meta, cleanContentEn } = unpackArticleMeta(data?.content_en);

    return NextResponse.json({
      article: {
        ...data,
        status,
        excerpt_en: excerptEn,
        meta,
        content_en: cleanContentEn,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }
}

export async function PUT(req, { params }) {
  const { errorResponse } = await requirePermission("article.edit.own");
  if (errorResponse) return errorResponse;

  try {
    const { id } = params;
    const body = await req.json();

    const { data: cur } = await supabaseAdmin
      .from("articles")
      .select("slug, content_en, is_breaking")
      .eq("id", id)
      .single();

    const existing = unpackArticleMeta(cur?.content_en);
    const targetStatus = body.status !== undefined ? body.status : existing.status;
    const nextExcerpt = body.excerpt_en !== undefined ? body.excerpt_en : existing.excerptEn;
    const nextMeta = body.meta !== undefined ? { ...existing.meta, ...body.meta } : existing.meta;
    const nextContentEn =
      body.content_en !== undefined ? body.content_en : existing.cleanContentEn;

    const effectiveBreaking =
      body.is_breaking !== undefined ? Boolean(body.is_breaking) : Boolean(cur?.is_breaking);
    const isRedAlertBreaking = effectiveBreaking && Number(nextMeta?.breakingPriority || 1) === 1;

    const updates = {
      ...body,
      ...(isRedAlertBreaking ? { is_featured: true } : {}),
      updated_at: new Date().toISOString(),
    };

    if (updates.title_ur !== undefined) {
      updates.title_ur = updates.title_ur ? String(updates.title_ur).trim() : "";
    }
    if (updates.content_ur !== undefined) {
      updates.content_ur = updates.content_ur ? String(updates.content_ur) : "";
    }
    if (updates.category_id !== undefined) {
      updates.category_id = updates.category_id
        ? await resolveValidCategoryId(updates.category_id)
        : null;
    }

    if (updates.slug !== undefined) {
      const cleaned = String(updates.slug || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-+|-+$/g, "");
      if (cleaned) {
        updates.slug = await resolveUniqueArticleSlug(cleaned, id);
      } else {
        delete updates.slug;
      }
    }

    delete updates.id;
    delete updates.categories;
    delete updates.status;
    delete updates.excerpt_en;
    delete updates.meta;

    updates.content_en = packArticleMeta({
      status: targetStatus,
      excerptEn: nextExcerpt,
      meta: nextMeta,
      contentEn: nextContentEn,
    });

    const { data, error } = await supabaseAdmin
      .from("articles")
      .update(updates)
      .eq("id", id)
      .select();

    if (error) throw error;

    if (cur?.slug && data?.[0]?.slug && cur.slug !== data[0].slug) {
      await registerSlugRedirect(cur.slug, data[0].id);
    }

    if (data?.[0]?.is_featured) {
      await enforceMaxFeaturedLimit(data[0].id);
    }

    // Automatic synchronization with breaking_news ticker
    if (updates.is_breaking !== undefined) {
      const titleUr = (updates.title_ur !== undefined ? updates.title_ur : data[0]?.title_ur) || "";
      const titleEn = (updates.title_en !== undefined ? updates.title_en : data[0]?.title_en) || titleUr;
      const slugOrId = data[0]?.slug || id;
      const linkUrl = getStoryHref({ id, slug: data[0]?.slug, title_ur: titleUr, title_en: titleEn });
      const legacyUrl = titleUr.trim() ? `/story/${id}` : `/en/story/${id}`;

      if (updates.is_breaking && (titleUr.trim() || titleEn.trim())) {
        // Find existing ticker item by text_ur or link_url
        const { data: existing } = await supabaseAdmin
          .from("breaking_news")
          .select("id")
          .or(`text_ur.eq."${titleUr}",link_url.eq."${linkUrl}",link_url.eq."${legacyUrl}"`)
          .maybeSingle();

        if (existing) {
          await supabaseAdmin
            .from("breaking_news")
            .update({ is_active: true, text_ur: titleUr, text_en: titleEn, link_url: linkUrl, priority: 0 })
            .eq("id", existing.id);
        } else {
          await supabaseAdmin
            .from("breaking_news")
            .insert({ text_ur: titleUr, text_en: titleEn, link_url: linkUrl, priority: 0, is_active: true });
        }
      } else if (!updates.is_breaking) {
        // Deactivate from ticker
        if (titleUr) {
          await supabaseAdmin
            .from("breaking_news")
            .update({ is_active: false })
            .or(`text_ur.eq."${titleUr}",link_url.eq."${linkUrl}",link_url.eq."${legacyUrl}"`);
        } else {
          await supabaseAdmin
            .from("breaking_news")
            .update({ is_active: false })
            .or(`link_url.eq."${linkUrl}",link_url.eq."${legacyUrl}"`);
        }
      }
    }

    try {
      revalidatePath("/");
      revalidatePath(`/story/${id}`);
      revalidatePath("/rss.xml");
      revalidatePath("/sitemap.xml");
    } catch (e) {
      // ignore
    }

    return NextResponse.json({
      success: true,
      article: data[0] ? { ...data[0], status: targetStatus || "published" } : null,
    });
  } catch (error) {
    console.error("PUT article error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  const { errorResponse } = await requirePermission("article.delete");
  if (errorResponse) return errorResponse;

  try {
    const { id } = params;
    const linkUrl = `/story/${id}`;
    // Get title before delete to clean up ticker
    const { data: art } = await supabaseAdmin.from("articles").select("title_ur").eq("id", id).maybeSingle();

    const { error } = await supabaseAdmin.from("articles").delete().eq("id", id);
    if (error) throw error;

    const enLinkUrl = `/en/story/${id}`;
    if (art?.title_ur) {
      await supabaseAdmin
        .from("breaking_news")
        .delete()
        .or(`text_ur.eq."${art.title_ur}",link_url.eq."${linkUrl}",link_url.eq."${enLinkUrl}"`);
    } else {
      await supabaseAdmin
        .from("breaking_news")
        .delete()
        .or(`link_url.eq."${linkUrl}",link_url.eq."${enLinkUrl}"`);
    }

    try {
      revalidatePath("/");
      revalidatePath("/rss.xml");
    } catch (e) {}

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
