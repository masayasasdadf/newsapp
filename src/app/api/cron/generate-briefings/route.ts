import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { openai, BRIEFING_SYSTEM_PROMPT } from "@/lib/openai/client";

const BRIEFING_ITEM_SCHEMA = {
  name: "generate_briefing_item",
  description: "ユーザー向けにパーソナライズされたニュース解説",
  parameters: {
    type: "object" as const,
    properties: {
      personalized_relevance_score: {
        type: "integer",
        minimum: 1,
        maximum: 5,
        description: "このユーザーの会社への関係度（1〜5）",
      },
      personalized_impact: {
        type: "string",
        description: "このユーザーの会社・業種への具体的な影響（2〜3文）",
      },
      recommended_action: {
        type: "string",
        description: "今日このユーザーが取るべき最優先の1アクション（1文）",
      },
      employee_share_text: {
        type: "string",
        description: "社員に共有するための文章（100〜150字）",
      },
      customer_share_text: {
        type: "string",
        description: "顧客向けお知らせ文（100〜150字）",
      },
      sns_post_text: {
        type: "string",
        description: "SNS投稿文（X/Twitter向け、140字以内）",
      },
    },
    required: [
      "personalized_relevance_score",
      "personalized_impact",
      "recommended_action",
      "employee_share_text",
      "customer_share_text",
      "sns_post_text",
    ],
  },
};

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createServiceClient();
  const today = new Date().toISOString().split("T")[0];

  // Get all users with completed onboarding
  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("*")
    .eq("onboarding_completed", true);

  if (profilesError || !profiles) {
    return NextResponse.json({ error: "Failed to fetch profiles" }, { status: 500 });
  }

  // Get recent processed news (last 48 hours)
  const since = new Date();
  since.setHours(since.getHours() - 48);

  const { data: newsItems, error: newsError } = await supabase
    .from("processed_news_items")
    .select("*")
    .gte("created_at", since.toISOString())
    .order("importance_score", { ascending: false })
    .limit(50);

  if (newsError || !newsItems || newsItems.length === 0) {
    return NextResponse.json({
      success: true,
      message: "No news items to process",
    });
  }

  let briefingsCreated = 0;
  let briefingsSkipped = 0;

  for (const profile of profiles) {
    // Skip if briefing already exists for today
    const { data: existing } = await supabase
      .from("daily_briefings")
      .select("id")
      .eq("user_id", profile.id)
      .eq("briefing_date", today)
      .single();

    if (existing) {
      briefingsSkipped++;
      continue;
    }

    // Score and select top 5 news items for this user
    const scored = newsItems
      .map((item) => {
        let score = item.importance_score * 2;

        // Boost score for matching interest themes
        const tags = [...(item.relevance_tags || []), item.category];
        const interests = profile.interests || [];
        const matchCount = interests.filter((interest: string) =>
          tags.some((tag: string) =>
            tag.includes(interest) || interest.includes(tag)
          )
        ).length;
        score += matchCount * 3;

        return { item, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    if (scored.length === 0) continue;

    try {
      // Generate overall summary
      const newsTitles = scored.map((s) => `- ${s.item.title}`).join("\n");
      const summaryCompletion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `あなたは中小企業経営者向けのビジネスインテリジェンスAIです。
${profile.tone || "短く実務的"}なトーンで文章を書いてください。`,
          },
          {
            role: "user",
            content: `以下の${scored.length}件のニュースを、${profile.industry || "中小企業"}の経営者（${profile.region || ""}）向けに、
今日の朝刊サマリーとして2〜3文でまとめてください。どのテーマが重要で、何に注意すべきかを含めてください。

${newsTitles}`,
          },
        ],
        max_tokens: 200,
        temperature: 0.5,
      });

      const overallSummary =
        summaryCompletion.choices[0]?.message?.content ||
        "本日は重要なニュースをお届けします。";

      // Create daily briefing
      const { data: briefing, error: briefingError } = await supabase
        .from("daily_briefings")
        .insert({
          user_id: profile.id,
          briefing_date: today,
          headline: scored[0]?.item.title || "本日のニュース",
          overall_summary: overallSummary,
        })
        .select()
        .single();

      if (briefingError || !briefing) {
        console.error("Failed to create briefing:", briefingError);
        continue;
      }

      // Generate personalized items
      for (let i = 0; i < scored.length; i++) {
        const { item } = scored[i];

        try {
          const itemCompletion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
              { role: "system", content: BRIEFING_SYSTEM_PROMPT },
              {
                role: "user",
                content: `
【ユーザー情報】
会社名: ${profile.company_name || "不明"}
業種: ${profile.industry || "不明"}
地域: ${profile.region || "不明"}
関心テーマ: ${profile.interests?.join(", ") || "未設定"}
希望トーン: ${profile.tone || "標準"}

【ニュース情報】
タイトル: ${item.title}
カテゴリ: ${item.category}
要約: ${item.summary_long}
なぜ重要か: ${item.why_important}
中小企業への影響: ${item.business_impact}
取るべき行動: ${item.action_suggestions?.join(", ")}
元URL: ${item.source_url}

上記ユーザーに向けてパーソナライズされた解説を生成してください。
`,
              },
            ],
            tools: [{ type: "function", function: BRIEFING_ITEM_SCHEMA }],
            tool_choice: {
              type: "function",
              function: { name: "generate_briefing_item" },
            },
            temperature: 0.5,
          });

          const toolCall =
            itemCompletion.choices[0]?.message?.tool_calls?.[0];
          if (!toolCall?.function?.arguments) continue;

          const result = JSON.parse(toolCall.function.arguments);

          await supabase.from("daily_briefing_items").insert({
            briefing_id: briefing.id,
            processed_news_id: item.id,
            personalized_relevance_score: result.personalized_relevance_score,
            personalized_impact: result.personalized_impact,
            recommended_action: result.recommended_action,
            employee_share_text: result.employee_share_text,
            customer_share_text: result.customer_share_text,
            sns_post_text: result.sns_post_text,
            sort_order: i,
          });

          await new Promise((r) => setTimeout(r, 300));
        } catch (e) {
          console.error("Failed to generate briefing item:", e);
        }
      }

      briefingsCreated++;
    } catch (e) {
      console.error("Failed to process profile:", profile.id, e);
    }
  }

  return NextResponse.json({
    success: true,
    briefingsCreated,
    briefingsSkipped,
    totalUsers: profiles.length,
  });
}
