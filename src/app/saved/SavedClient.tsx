"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import CategoryBadge from "@/components/ui/CategoryBadge";
import type { SavedArticle, ProcessedNewsItem } from "@/types";

interface SavedClientProps {
  savedArticles: (SavedArticle & { processed_news: ProcessedNewsItem })[];
  userId: string;
}

export default function SavedClient({
  savedArticles: initialArticles,
  userId,
}: SavedClientProps) {
  const supabase = createClient();
  const [articles, setArticles] = useState(initialArticles);

  const handleUnsave = async (savedId: string, newsId: string) => {
    const { error } = await supabase
      .from("saved_articles")
      .delete()
      .eq("id", savedId)
      .eq("user_id", userId);

    if (!error) {
      setArticles((prev) => prev.filter((a) => a.id !== savedId));
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="bg-white px-4 pt-12 pb-4 border-b border-gray-100">
        <h1 className="text-xl font-bold text-gray-900">保存した記事</h1>
        <p className="text-sm text-gray-500 mt-0.5">{articles.length}件</p>
      </div>

      <div className="px-4 py-4">
        {articles.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">🔖</div>
            <p className="text-gray-500 text-sm">保存した記事はまだありません</p>
            <Link
              href="/home"
              className="inline-block mt-4 text-sm text-primary-600 font-medium"
            >
              今日の朝刊を読む →
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {articles.map((article) => {
              const news = article.processed_news;
              const savedDate = new Date(article.created_at).toLocaleDateString(
                "ja-JP",
                { month: "numeric", day: "numeric" }
              );

              return (
                <div key={article.id} className="card">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <CategoryBadge category={news.category} />
                    <span className="text-xs text-gray-400">{savedDate}保存</span>
                  </div>
                  <Link href={`/news/${news.id}`}>
                    <h3 className="font-semibold text-sm text-gray-900 leading-snug mb-1.5 hover:text-primary-600">
                      {news.title}
                    </h3>
                  </Link>
                  <p className="text-xs text-gray-600 mb-3">{news.summary_short}</p>
                  <div className="flex gap-2">
                    <Link
                      href={`/news/${news.id}`}
                      className="flex-1 text-center text-xs text-primary-600 font-medium py-2 border border-primary-200 rounded-lg hover:bg-primary-50"
                    >
                      詳しく見る
                    </Link>
                    <button
                      onClick={() => handleUnsave(article.id, news.id)}
                      className="px-3 py-2 rounded-lg text-xs font-medium border border-gray-200 text-gray-500 hover:bg-gray-50"
                    >
                      保存解除
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
