import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import BottomNav from "@/components/layout/BottomNav";
import SavedClient from "./SavedClient";

export default async function SavedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: savedArticles } = await supabase
    .from("saved_articles")
    .select(`*, processed_news:processed_news_items(*)`)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <SavedClient savedArticles={savedArticles || []} userId={user.id} />
      <BottomNav />
    </div>
  );
}
