import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import BottomNav from "@/components/layout/BottomNav";
import HomeClient from "./HomeClient";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile?.onboarding_completed) redirect("/onboarding");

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
      .select(
        `
        *,
        processed_news:processed_news_items(*)
      `
      )
      .eq("briefing_id", briefing.id)
      .order("sort_order");
    briefingItems = data;
  }

  const { data: savedArticles } = await supabase
    .from("saved_articles")
    .select("processed_news_id")
    .eq("user_id", user.id);

  const savedIds = new Set(savedArticles?.map((s) => s.processed_news_id) || []);

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <HomeClient
        profile={profile}
        briefing={briefing}
        briefingItems={briefingItems}
        savedIds={Array.from(savedIds)}
        userId={user.id}
      />
      <BottomNav />
    </div>
  );
}
