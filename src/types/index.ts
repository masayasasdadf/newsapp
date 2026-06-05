export type Industry =
  | "飲食店"
  | "美容室・サロン"
  | "ジム・フィットネス"
  | "買取・リユース"
  | "医療・クリニック"
  | "士業"
  | "建設・工務店"
  | "不動産"
  | "EC"
  | "BtoBサービス"
  | "広告・マーケティング"
  | "その他";

export type InterestTheme =
  | "生成AI"
  | "広告"
  | "SEO"
  | "MEO"
  | "SNS"
  | "補助金"
  | "法改正"
  | "採用"
  | "地域経済"
  | "セキュリティ"
  | "詐欺注意"
  | "経済全般";

export type Tone =
  | "短く実務的"
  | "やさしくわかりやすく"
  | "経営者向けに深く"
  | "社員共有しやすく";

export type SourceType =
  | "官公庁"
  | "自治体"
  | "企業公式"
  | "プレスリリース"
  | "その他";

export interface Profile {
  id: string;
  company_name: string | null;
  industry: Industry | null;
  region: string | null;
  company_size: string | null;
  interests: InterestTheme[];
  delivery_time: string | null;
  tone: Tone | null;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface NewsSource {
  id: string;
  source_name: string;
  source_type: SourceType;
  source_url: string;
  rss_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface RawNewsItem {
  id: string;
  source_id: string;
  title: string;
  url: string;
  published_at: string | null;
  raw_content: string;
  fetched_at: string;
  created_at: string;
}

export interface ProcessedNewsItem {
  id: string;
  raw_news_id: string;
  title: string;
  category: string;
  summary_short: string;
  summary_long: string;
  importance_score: number;
  relevance_tags: string[];
  why_important: string;
  business_impact: string;
  action_suggestions: string[];
  source_url: string;
  source_type: SourceType;
  created_at: string;
}

export interface DailyBriefing {
  id: string;
  user_id: string;
  briefing_date: string;
  headline: string;
  overall_summary: string;
  created_at: string;
}

export interface DailyBriefingItem {
  id: string;
  briefing_id: string;
  processed_news_id: string;
  personalized_relevance_score: number;
  personalized_impact: string;
  recommended_action: string;
  employee_share_text: string;
  customer_share_text: string;
  sns_post_text: string;
  sort_order: number;
  created_at: string;
  processed_news?: ProcessedNewsItem;
}

export interface SavedArticle {
  id: string;
  user_id: string;
  processed_news_id: string;
  created_at: string;
  processed_news?: ProcessedNewsItem;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  processed_news_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface BriefingWithItems extends DailyBriefing {
  daily_briefing_items: (DailyBriefingItem & {
    processed_news: ProcessedNewsItem;
  })[];
}
