import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { openai, CHAT_SYSTEM_PROMPT } from "@/lib/openai/client";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { newsId, message } = await req.json();

  if (!newsId || !message) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const [newsResult, profileResult, chatHistoryResult] = await Promise.all([
    supabase.from("processed_news_items").select("*").eq("id", newsId).single(),
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("chat_messages")
      .select("*")
      .eq("user_id", user.id)
      .eq("processed_news_id", newsId)
      .order("created_at")
      .limit(10),
  ]);

  const news = newsResult.data;
  const profile = profileResult.data;
  const chatHistory = chatHistoryResult.data || [];

  if (!news) {
    return NextResponse.json({ error: "News not found" }, { status: 404 });
  }

  const newsContext = `
【対象ニュース】
タイトル: ${news.title}
カテゴリ: ${news.category}
要約: ${news.summary_long}
なぜ重要か: ${news.why_important}
中小企業への影響: ${news.business_impact}
取るべき行動: ${news.action_suggestions?.join(", ")}
元情報URL: ${news.source_url}

【ユーザーのプロフィール】
会社名: ${profile?.company_name || "不明"}
業種: ${profile?.industry || "不明"}
地域: ${profile?.region || "不明"}
関心テーマ: ${profile?.interests?.join(", ") || "未設定"}
希望トーン: ${profile?.tone || "標準"}
`;

  const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: CHAT_SYSTEM_PROMPT + "\n\n" + newsContext },
    ...chatHistory.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
    { role: "user", content: message },
  ];

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages,
    max_tokens: 1000,
    temperature: 0.7,
  });

  const reply = completion.choices[0]?.message?.content || "回答を生成できませんでした。";

  await supabase.from("chat_messages").insert([
    {
      user_id: user.id,
      processed_news_id: newsId,
      role: "user",
      content: message,
    },
    {
      user_id: user.id,
      processed_news_id: newsId,
      role: "assistant",
      content: reply,
    },
  ]);

  return NextResponse.json({ reply });
}
