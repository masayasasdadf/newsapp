"use client";

import { useState, useRef, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import CategoryBadge from "@/components/ui/CategoryBadge";
import ScoreBadge from "@/components/ui/ScoreBadge";
import type { ProcessedNewsItem, DailyBriefingItem, ChatMessage } from "@/types";

const SOURCE_TYPE_LABELS: Record<string, string> = {
  官公庁: "🏛️ 官公庁",
  自治体: "🏢 自治体",
  企業公式: "🏭 企業公式",
  プレスリリース: "📣 プレスリリース",
  その他: "📄 その他",
};

const QUICK_QUESTIONS = [
  "これはうちの会社に関係ありますか？",
  "社員にLINEで送る文章にしてください",
  "顧客向けのお知らせ文にしてください",
  "X（Twitter）投稿にしてください",
  "もっと簡単に説明してください",
  "具体的な施策に落とし込んでください",
];

interface NewsDetailClientProps {
  news: ProcessedNewsItem;
  briefingItem: (DailyBriefingItem & { briefing: { user_id: string } }) | null;
  isSaved: boolean;
  chatMessages: ChatMessage[];
  userId: string;
  profile: { company_name: string | null; industry: string | null; tone: string | null } | null;
}

interface Section {
  id: string;
  label: string;
  content: string | string[];
  emoji: string;
}

export default function NewsDetailClient({
  news,
  briefingItem,
  isSaved: initialSaved,
  chatMessages: initialMessages,
  userId,
  profile,
}: NewsDetailClientProps) {
  const supabase = createClient();
  const [isSaved, setIsSaved] = useState(initialSaved);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSave = async () => {
    if (isSaved) {
      await supabase
        .from("saved_articles")
        .delete()
        .eq("user_id", userId)
        .eq("processed_news_id", news.id);
      setIsSaved(false);
    } else {
      await supabase.from("saved_articles").insert({
        user_id: userId,
        processed_news_id: news.id,
      });
      setIsSaved(true);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const sendMessage = async (content: string) => {
    if (!content.trim() || chatLoading) return;
    setInput("");
    setChatLoading(true);

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      user_id: userId,
      processed_news_id: news.id,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMessage]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newsId: news.id,
          message: content,
        }),
      });

      if (!res.ok) throw new Error("Chat failed");
      const data = await res.json();

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        user_id: userId,
        processed_news_id: news.id,
        role: "assistant",
        content: data.reply,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          user_id: userId,
          processed_news_id: news.id,
          role: "assistant",
          content: "申し訳ありません。エラーが発生しました。もう一度お試しください。",
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const personalized = briefingItem;

  const shareSections: { key: string; label: string; text: string }[] = [];
  if (personalized?.employee_share_text) {
    shareSections.push({
      key: "employee",
      label: "社員向け共有文",
      text: personalized.employee_share_text,
    });
  }
  if (personalized?.customer_share_text) {
    shareSections.push({
      key: "customer",
      label: "顧客向け共有文",
      text: personalized.customer_share_text,
    });
  }
  if (personalized?.sns_post_text) {
    shareSections.push({
      key: "sns",
      label: "SNS投稿文",
      text: personalized.sns_post_text,
    });
  }

  return (
    <div className="max-w-lg mx-auto">
      {/* Header */}
      <div className="bg-white px-4 pt-12 pb-4 border-b border-gray-100 sticky top-0 z-10">
        <Link href="/home" className="text-sm text-gray-500 flex items-center gap-1 mb-2">
          ← 戻る
        </Link>
        <div className="flex items-center justify-between">
          <CategoryBadge category={news.category} />
          <button
            onClick={handleSave}
            className={`flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-full border transition-colors ${
              isSaved
                ? "bg-primary-600 text-white border-primary-600"
                : "text-gray-600 border-gray-300 hover:border-primary-400"
            }`}
          >
            {isSaved ? "✓ 保存済み" : "保存する"}
          </button>
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* Title & Meta */}
        <div>
          <h1 className="text-lg font-bold text-gray-900 leading-snug mb-3">
            {news.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
            <span>{SOURCE_TYPE_LABELS[news.source_type] || news.source_type}</span>
            <a
              href={news.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-600 underline truncate max-w-[200px]"
            >
              元情報を確認 →
            </a>
          </div>
          <div className="flex gap-2 mt-2">
            <ScoreBadge
              score={news.importance_score}
              label="重要度"
              type="importance"
            />
            {personalized && (
              <ScoreBadge
                score={personalized.personalized_relevance_score}
                label="自社関係度"
                type="relevance"
              />
            )}
          </div>
        </div>

        {/* AI Notice */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          <p className="text-xs text-amber-700">
            ※ 以下の解説はAIが元情報をもとに生成したものです。詳細は必ず元情報をご確認ください。
          </p>
        </div>

        {/* Summary */}
        <InfoCard emoji="📋" title="要約">
          <p className="text-sm text-gray-700 leading-relaxed">{news.summary_long}</p>
        </InfoCard>

        {/* Why Important */}
        <InfoCard emoji="⚡" title="なぜ重要か">
          <p className="text-sm text-gray-700 leading-relaxed">{news.why_important}</p>
        </InfoCard>

        {/* Business Impact */}
        <InfoCard emoji="🏪" title="中小企業への影響">
          <p className="text-sm text-gray-700 leading-relaxed">{news.business_impact}</p>
        </InfoCard>

        {/* Personalized Impact */}
        {personalized?.personalized_impact && (
          <InfoCard emoji="🎯" title={`${profile?.company_name || "あなたの会社"}への影響`} highlight>
            <p className="text-sm text-gray-700 leading-relaxed">
              {personalized.personalized_impact}
            </p>
          </InfoCard>
        )}

        {/* Action Suggestions */}
        {news.action_suggestions?.length > 0 && (
          <InfoCard emoji="✅" title="今日取るべき行動">
            <ul className="space-y-1.5">
              {news.action_suggestions.map((action, i) => (
                <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                  <span className="text-primary-500 font-bold flex-shrink-0">
                    {i + 1}.
                  </span>
                  {action}
                </li>
              ))}
            </ul>
          </InfoCard>
        )}

        {/* Share Texts */}
        {shareSections.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-gray-800 mb-2">
              📤 共有・投稿文
            </h3>
            <div className="space-y-3">
              {shareSections.map(({ key, label, text }) => (
                <div key={key} className="card">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-gray-600">{label}</span>
                    <button
                      onClick={() => handleCopy(text, key)}
                      className="text-xs text-primary-600 font-medium"
                    >
                      {copiedKey === key ? "✓ コピーしました" : "コピー"}
                    </button>
                  </div>
                  <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-line">
                    {text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Relevance Tags */}
        {news.relevance_tags?.length > 0 && (
          <div>
            <p className="text-xs text-gray-500 mb-1.5">関連キーワード</p>
            <div className="flex flex-wrap gap-1.5">
              {news.relevance_tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Chat Section */}
        <div className="border-t border-gray-200 pt-4">
          <h3 className="text-sm font-semibold text-gray-800 mb-3">
            💬 このニュースについて質問する
          </h3>

          {/* Quick Questions */}
          <div className="flex gap-2 overflow-x-auto pb-2 mb-3 -mx-1 px-1">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                disabled={chatLoading}
                className="flex-shrink-0 text-xs bg-gray-100 text-gray-700 px-3 py-2 rounded-full hover:bg-primary-50 hover:text-primary-700 transition-colors disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Chat Messages */}
          {messages.length > 0 && (
            <div className="space-y-3 mb-3 max-h-80 overflow-y-auto">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-primary-600 text-white rounded-tr-sm"
                        : "bg-white border border-gray-200 text-gray-800 rounded-tl-sm"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-sm px-3 py-2">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          )}

          {/* Chat Input */}
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder="質問を入力..."
              className="flex-1 input-field text-sm py-2.5"
              disabled={chatLoading}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={chatLoading || !input.trim()}
              className="btn-primary px-4 py-2.5 text-sm"
            >
              送信
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoCard({
  emoji,
  title,
  children,
  highlight = false,
}: {
  emoji: string;
  title: string;
  children: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div className={`card ${highlight ? "border-primary-200 bg-primary-50" : ""}`}>
      <h3 className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-1.5">
        <span>{emoji}</span>
        {title}
      </h3>
      {children}
    </div>
  );
}
