import { notFound, redirect, permanentRedirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { filterPublishedArticles, getStoryHref } from "@/lib/articleMeta";
import {
  loadStoryPageData,
  buildStoryMetadata,
  buildNewsArticleJsonLd,
} from "@/lib/storySeo";
import StoryClient from "@/component/StoryClient";

export const revalidate = 60;

export async function generateMetadata({ params }) {
  return buildStoryMetadata(params.id, "en");
}

export default async function EnglishStoryDetail({ params }) {
  const storyIdOrSlug = params.id;
  let { article, related, categories, breakingNews, isHiddenDraft, redirectToSlug } =
    await loadStoryPageData(storyIdOrSlug);

  if (isHiddenDraft || !article) {
    notFound();
  }

  if (redirectToSlug) {
    permanentRedirect(getStoryHref(article, "en"));
  }

  // If article has no English edition (Urdu only), redirect directly to its Urdu edition URL
  if (!(article.title_en && article.title_en.trim())) {
    if (article.title_ur && article.title_ur.trim()) {
      redirect(`/story/${article.slug || storyIdOrSlug}`);
    }
    notFound();
  }

  if (related.length === 0) {
    try {
      const { data: latestArts } = await supabase
        .from("articles")
        .select("*")
        .neq("id", article.id)
        .order("created_at", { ascending: false })
        .limit(12);
      if (latestArts) {
        related = filterPublishedArticles(latestArts)
          .filter((a) => Boolean(a.title_en && a.title_en.trim()))
          .slice(0, 4);
      }
    } catch {}
  }

  const jsonLd = buildNewsArticleJsonLd(article, "en");

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <StoryClient
        article={article}
        related={related}
        categories={categories}
        breakingNews={breakingNews}
        initialLang="en"
      />
    </>
  );
}
