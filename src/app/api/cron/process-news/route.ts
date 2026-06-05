import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { openai, NEWS_PROCESS_SYSTEM_PROMPT } from "@/lib/openai/client";

const NEWS_PROCESS_SCHEMA = {
  name: "process_news_item",
  description: "中小企業向けニュース分析結果",
  parameters: {
    type: "object" as const,
    properties: {
      title: { type: "string", description: "ニュースのタイトル（簡潔に）" },
      category: {
        type: "string",
        enum: [
          "生成AI", "広告", "SEO", "MEO", "SNS", "補助金",
          "法改正", "採用", "地域経済", "セキュリティ", "詐欺注意", "経済全般",
        ],
        description: "最も関連するカテゴリ",
      },
      summary_short: {
        type: "string",
        description: "3文以内の短い要約（スマホカード表示用）",
      },
      summary_long: {
        type: "string",
        description: "詳細な要約（5〜8文）",
      },
      importance_score: {
        type: "integer",
        minimum: 1,
        maximum: 5,
        description: "中小企業経営者への重要度（1〜5）",
      },
      relevance_tags: {
        type: "array",
        items: { type: "string" },
        description: "関連キーワード（最大5個）",
      },
      why_important: {
        type: "string",
        description: "なぜ今重要なのか（2〜3文）",
      },
      business_impact: {
        type: "string",
        description: "中小企業・店舗ビジネスへの影響（3〜4文）",
      },
      action_suggestions: {
        type: "array",
        items: { type: "string" },
        description: "今日取るべき行動（最大3個）",
      },
      source_type: {
        type: "string",
        enum: ["官公庁", "自治体", "企業公式", "プレスリリース", "その他"],
        description: "情報源の種類",
      },
    },
    required: [
      "title", "category", "summary_short", "summary_long",
      "importance_score", "relevance_tags", "why_important",
      "business_impact", "action_suggestions", "source_type",
    ],
  },
};

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createServiceClient();

  // Get unprocessed raw news items (not yet in processed_news_items)
  const { data: rawItems, error } = await supabase
    .from("raw_news_items")
    .select(`
      *,
      processed:processed_news_items(id)
    `)
    .order("fetched_at", { ascending: false })
    .limit(20);

  if (error || !rawItems) {
    return NextResponse.json({ error: "Failed to fetch raw items" }, { status: 500 });
  }

  // Filter to only unprocessed items
  const unprocessed = rawItems.filter(
    (item: { processed?: { id: string }[] }) =>
      !item.processed || item.processed.length === 0
  );

  let processed = 0;
  let failed = 0;

  for (const item of unprocessed) {
    try {
      const userPrompt = `
以下のニュースを分析してください。

タイトル: ${item.title}
URL: ${item.url}
本文/要約: ${item.raw_content}

中小企業経営者・店舗オーナーの視点で分析し、JSON形式で返してください。
`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: NEWS_PROCESS_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        tools: [{ type: "function", function: NEWS_PROCESS_SCHEMA }],
        tool_choice: { type: "function", function: { name: "process_news_item" } },
        temperature: 0.3,
      });

      const toolCall = completion.choices[0]?.message?.tool_calls?.[0];
      if (!toolCall?.function?.arguments) {
        failed++;
        continue;
      }

      const result = JSON.parse(toolCall.function.arguments);

      await supabase.from("processed_news_items").insert({
        raw_news_id: item.id,
        title: result.title,
        category: result.category,
        summary_short: result.summary_short,
        summary_long: result.summary_long,
        importance_score: result.importance_score,
        relevance_tags: result.relevance_tags,
        why_important: result.why_important,
        business_impact: result.business_impact,
        action_suggestions: result.action_suggestions,
        source_url: item.url,
        source_type: result.source_type,
      });

      processed++;

      // Rate limit protection
      await new Promise((r) => setTimeout(r, 500));
    } catch (e) {
      console.error("Failed to process item:", item.id, e);
      failed++;
    }
  }

  return NextResponse.json({
    success: true,
    processed,
    failed,
    total: unprocessed.length,
  });
}
