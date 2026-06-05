import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

interface RssItem {
  title?: string;
  link?: string;
  pubDate?: string;
  contentSnippet?: string;
  content?: string;
}

async function fetchRssFeed(rssUrl: string): Promise<RssItem[]> {
  try {
    // Dynamically import rss-parser to avoid Edge Runtime issues
    const Parser = (await import("rss-parser")).default;
    const parser = new Parser({
      timeout: 10000,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ShaochoAsakanAI/1.0)",
      },
    });
    const feed = await parser.parseURL(rssUrl);
    return feed.items as RssItem[];
  } catch (error) {
    console.error(`Failed to fetch RSS from ${rssUrl}:`, error);
    return [];
  }
}

export async function GET(req: NextRequest) {
  // Verify cron secret
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createServiceClient();

  const { data: sources, error: sourcesError } = await supabase
    .from("news_sources")
    .select("*")
    .eq("is_active", true)
    .not("rss_url", "is", null);

  if (sourcesError || !sources) {
    return NextResponse.json({ error: "Failed to fetch sources" }, { status: 500 });
  }

  let totalFetched = 0;
  let totalSkipped = 0;

  for (const source of sources) {
    if (!source.rss_url) continue;

    const items = await fetchRssFeed(source.rss_url);

    for (const item of items.slice(0, 20)) {
      if (!item.link || !item.title) continue;

      const rawContent = item.contentSnippet || item.content || item.title;
      const publishedAt = item.pubDate ? new Date(item.pubDate).toISOString() : null;

      const { error } = await supabase.from("raw_news_items").insert({
        source_id: source.id,
        title: item.title,
        url: item.link,
        published_at: publishedAt,
        raw_content: rawContent.slice(0, 5000),
        fetched_at: new Date().toISOString(),
      });

      if (error) {
        // URL unique constraint violation = already exists, skip
        if (error.code === "23505") {
          totalSkipped++;
        } else {
          console.error("Insert error:", error);
        }
      } else {
        totalFetched++;
      }
    }
  }

  return NextResponse.json({
    success: true,
    fetched: totalFetched,
    skipped: totalSkipped,
  });
}
