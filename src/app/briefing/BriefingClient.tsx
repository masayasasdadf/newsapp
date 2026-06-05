"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import CategoryBadge from "@/components/ui/CategoryBadge";
import ScoreBadge from "@/components/ui/ScoreBadge";
import type { DailyBriefing, DailyBriefingItem, ProcessedNewsItem } from "@/types";

interface BriefingClientProps {
  briefing: DailyBriefing | null;
  briefingItems:
    | (DailyBriefingItem & { processed_news: ProcessedNewsItem })[]
    | null;
  savedIds: string[];
  userId: string;
}

export default function BriefingClient({
  briefing,
  briefingItems,
  savedIds: initialSavedIds,
  userId,
}: BriefingClientProps) {
  const supabase = createClient();
  const [savedIds, setSavedIds] = useState<Set<string>>(
    new Set(initialSavedIds)
  );

  const handleSave = async (newsId: string) => {
    const { error } = await supabase.from("saved_articles").insert({
      user_id: userId,
      processed_news_id: newsId,
    });
    if (!error) setSavedIds((prev) => new Set([...prev, newsId]));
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

  const groupedItems = briefingItems?.reduce(
    (acc, item) => {
      const cat = item.processed_news.category;
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    },
    {} as Record<string, typeof briefingItems>
  );

  return (
    <div className="max-w-lg mx-auto">
      {/* Header */}
      <div className="bg-white px-4 pt-12 pb-4 border-b border-gray-100">
        <Link href="/home" className="text-sm text-gray-500 flex items-center gap-1 mb-3">
          ← ホームに戻る
        </Link>
        <h1 className="text-xl font-bold text-gray-900">今日の朝刊</h1>
        {briefing && (
          <p className="text-sm text-gray-500 mt-1">
            {new Date(briefing.briefing_date + "T00:00:00").toLocaleDateString(
              "ja-JP",
              { year: "numeric", month: "long", day: "numeric", weekday: "short" }
            )}
          </p>
        )}
      </div>

      {briefing && briefingItems ? (
        <div className="px-4 py-4 space-y-6">
          {/* Overall Summary */}
          <div className="bg-primary-50 rounded-2xl p-4">
            <p className="text-sm font-medium text-primary-800 leading-relaxed">
              {briefing.overall_summary}
            </p>
          </div>

          {/* Grouped by category */}
          {groupedItems &&
            Object.entries(groupedItems).map(([category, items]) => (
              <div key={category}>
                <div className="flex items-center gap-2 mb-3">
                  <CategoryBadge category={category} />
                  <span className="text-xs text-gray-500">{items.length}件</span>
                </div>
                <div className="space-y-3">
                  {items.map((item) => {
                    const news = item.processed_news;
                    const saved = savedIds.has(news.id);
                    return (
                      <div key={item.id} className="card">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <ScoreBadge
                            score={news.importance_score}
                            label="重要"
                            type="importance"
                          />
                          <ScoreBadge
                            score={item.personalized_relevance_score}
                            label="関係"
                            type="relevance"
                          />
                        </div>
                        <Link href={`/news/${news.id}`}>
                          <h3 className="font-semibold text-gray-900 text-sm leading-snug mb-1 hover:text-primary-600">
                            {news.title}
                          </h3>
                        </Link>
                        <p className="text-xs text-gray-600 mb-3">
                          {news.summary_short}
                        </p>
                        <div className="flex gap-2">
                          <Link
                            href={`/news/${news.id}`}
                            className="flex-1 text-center text-xs text-primary-600 font-medium py-2 border border-primary-200 rounded-lg hover:bg-primary-50"
                          >
                            詳しく見る
                          </Link>
                          <button
                            onClick={() =>
                              saved
                                ? handleUnsave(news.id)
                                : handleSave(news.id)
                            }
                            className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                              saved
                                ? "bg-gray-100 text-gray-600 border-gray-200"
                                : "text-gray-600 border-gray-200 hover:bg-gray-50"
                            }`}
                          >
                            {saved ? "保存済み" : "保存"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>
      ) : (
        <div className="px-4 py-8 text-center">
          <div className="text-4xl mb-3">📭</div>
          <p className="text-gray-500 text-sm">本日の朝刊はまだ準備中です</p>
        </div>
      )}
    </div>
  );
}
