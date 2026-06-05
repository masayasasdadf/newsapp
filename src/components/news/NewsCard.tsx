"use client";

import Link from "next/link";
import CategoryBadge from "@/components/ui/CategoryBadge";
import ScoreBadge from "@/components/ui/ScoreBadge";
import type { DailyBriefingItem, ProcessedNewsItem } from "@/types";

interface NewsCardProps {
  item: DailyBriefingItem & { processed_news: ProcessedNewsItem };
  isSaved?: boolean;
  onSave?: (newsId: string) => void;
  onUnsave?: (newsId: string) => void;
  showSaveButton?: boolean;
}

export default function NewsCard({
  item,
  isSaved = false,
  onSave,
  onUnsave,
  showSaveButton = true,
}: NewsCardProps) {
  const news = item.processed_news;

  return (
    <div className="card hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2 mb-2">
        <CategoryBadge category={news.category} />
        <div className="flex gap-1.5 flex-shrink-0">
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
      </div>

      <Link href={`/news/${news.id}`}>
        <h3 className="font-semibold text-gray-900 text-sm leading-snug mb-2 hover:text-primary-600 transition-colors">
          {news.title}
        </h3>
      </Link>

      <p className="text-xs text-gray-600 leading-relaxed mb-3">
        {news.summary_short}
      </p>

      {item.recommended_action && (
        <div className="bg-primary-50 rounded-lg px-3 py-2 mb-3">
          <p className="text-xs text-primary-700 font-medium">
            💡 {item.recommended_action}
          </p>
        </div>
      )}

      <div className="flex gap-2 mt-2">
        <Link
          href={`/news/${news.id}`}
          className="flex-1 text-center text-xs text-primary-600 font-medium py-2 border border-primary-200 rounded-lg hover:bg-primary-50 transition-colors"
        >
          詳しく見る
        </Link>
        {showSaveButton && (
          <button
            onClick={() =>
              isSaved ? onUnsave?.(news.id) : onSave?.(news.id)
            }
            className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
              isSaved
                ? "bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200"
                : "text-gray-600 border-gray-200 hover:bg-gray-50"
            }`}
          >
            {isSaved ? "保存済み" : "保存"}
          </button>
        )}
      </div>
    </div>
  );
}
