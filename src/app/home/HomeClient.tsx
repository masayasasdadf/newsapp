"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import NewsCard from "@/components/news/NewsCard";
import Link from "next/link";
import type { Profile, DailyBriefing, DailyBriefingItem, ProcessedNewsItem } from "@/types";

interface HomeClientProps {
  profile: Profile;
  briefing: DailyBriefing | null;
  briefingItems:
    | (DailyBriefingItem & { processed_news: ProcessedNewsItem })[]
    | null;
  savedIds: string[];
  userId: string;
}

function formatJapaneseDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${weekdays[d.getDay()]}）`;
}

export default function HomeClient({
  profile,
  briefing,
  briefingItems,
  savedIds: initialSavedIds,
  userId,
}: HomeClientProps) {
  const supabase = createClient();
  const [savedIds, setSavedIds] = useState<Set<string>>(
    new Set(initialSavedIds)
  );

  const today = new Date().toISOString().split("T")[0];

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 10) return "おはようございます";
    if (h < 18) return "こんにちは";
    return "こんばんは";
  };

  const handleSave = async (newsId: string) => {
    const { error } = await supabase.from("saved_articles").insert({
      user_id: userId,
      processed_news_id: newsId,
    });
    if (!error) {
      setSavedIds((prev) => new Set([...prev, newsId]));
    }
  };

  const handleUnsave = async (newsId: string) => {
    const { error } = await supabase
      .from("saved_articles")
      .delete()
      .eq("user_id", userId)
      .eq("processed_news_id", newsId);
    if (!error) {
      setSavedIds((prev) => {
        const next = new Set(prev);
        next.delete(newsId);
        return next;
      });
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      {/* Header */}
      <div className="bg-white px-4 pt-12 pb-6">
        <p className="text-sm text-gray-500">{getGreeting()}</p>
        <h1 className="text-xl font-bold text-gray-900 mt-0.5">
          {profile.company_name || "社長"}さん
        </h1>
        <p className="text-xs text-gray-400 mt-1">
          {formatJapaneseDate(today)}
        </p>
      </div>

      {briefing ? (
        <>
          {/* Summary Card */}
          <div className="px-4 mb-4">
            <div className="bg-primary-600 rounded-2xl p-4 text-white">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">📰</span>
                <span className="text-sm font-medium opacity-90">
                  今日の朝刊サマリー
                </span>
              </div>
              <p className="text-sm leading-relaxed">{briefing.overall_summary}</p>
            </div>
          </div>

          {/* Headline */}
          <div className="px-4 mb-3">
            <h2 className="text-sm font-semibold text-gray-700">
              今日、社長が知っておくべきニュース
            </h2>
          </div>

          {/* News Cards */}
          <div className="px-4 space-y-3">
            {briefingItems?.map((item) => (
              <NewsCard
                key={item.id}
                item={item}
                isSaved={savedIds.has(item.processed_news.id)}
                onSave={handleSave}
                onUnsave={handleUnsave}
              />
            ))}
          </div>

          {/* View All Link */}
          <div className="px-4 mt-4">
            <Link
              href="/briefing"
              className="block w-full text-center text-sm text-primary-600 font-medium py-3 border border-primary-200 rounded-xl hover:bg-primary-50 transition-colors"
            >
              今日の朝刊をすべて見る →
            </Link>
          </div>
        </>
      ) : (
        <div className="px-4">
          <div className="card text-center py-8">
            <div className="text-4xl mb-3">📭</div>
            <h3 className="font-semibold text-gray-800 mb-2">
              本日の朝刊を準備中です
            </h3>
            <p className="text-sm text-gray-500 leading-relaxed">
              毎朝自動でニュースを取得・分析しています。
              <br />
              しばらくお待ちください。
            </p>
            <p className="text-xs text-gray-400 mt-4">
              ※ 管理者がニュースを追加すると表示されます
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
