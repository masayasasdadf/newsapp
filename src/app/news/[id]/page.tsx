import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import BottomNav from "@/components/layout/BottomNav";
import NewsDetailClient from "./NewsDetailClient";

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: news } = await supabase
    .from("processed_news_items")
    .select("*")
    .eq("id", id)
    .single();

  if (!news) notFound();

  // Find briefing item for this user (for personalized content)
  const { data: briefingItem } = await supabase
    .from("daily_briefing_items")
    .select(
      `
      *,
      briefing:daily_briefings!inner(user_id)
    `
    )
    .eq("processed_news_id", id)
    .eq("daily_briefings.user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  const { data: savedArticle } = await supabase
    .from("saved_articles")
    .select("id")
    .eq("user_id", user.id)
    .eq("processed_news_id", id)
    .single();

  const { data: chatMessages } = await supabase
    .from("chat_messages")
    .select("*")
    .eq("user_id", user.id)
    .eq("processed_news_id", id)
    .order("created_at");

  const { data: profile } = await supabase
    .from("profiles")
    .select("company_name, industry, tone")
    .eq("id", user.id)
    .single();

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <NewsDetailClient
        news={news}
        briefingItem={briefingItem}
        isSaved={!!savedArticle}
        chatMessages={chatMessages || []}
        userId={user.id}
        profile={profile}
      />
      <BottomNav />
    </div>
  );
}
