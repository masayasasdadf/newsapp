import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import BottomNav from "@/components/layout/BottomNav";
import BriefingClient from "./BriefingClient";

export default async function BriefingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const today = new Date().toISOString().split("T")[0];

  const { data: briefing } = await supabase
    .from("daily_briefings")
    .select("*")
    .eq("user_id", user.id)
    .eq("briefing_date", today)
    .single();

  let briefingItems = null;
  if (briefing) {
    const { data } = await supabase
      .from("daily_briefing_items")
      .select(`*, processed_news:processed_news_items(*)`)
      .eq("briefing_id", briefing.id)
      .order("sort_order");
    briefingItems = data;
  }

  const { data: savedArticles } = await supabase
    .from("saved_articles")
    .select("processed_news_id")
    .eq("user_id", user.id);

  const savedIds = savedArticles?.map((s) => s.processed_news_id) || [];

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <BriefingClient
        briefing={briefing}
        briefingItems={briefingItems}
        savedIds={savedIds}
        userId={user.id}
      />
      <BottomNav />
    </div>
  );
}
