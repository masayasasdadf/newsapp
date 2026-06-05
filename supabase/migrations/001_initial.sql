-- ============================================================
-- 社長朝刊AI - Initial Schema Migration
-- ============================================================

-- Enable required extensions
create extension if not exists "uuid-ossp";

-- ============================================================
-- PROFILES
-- ============================================================
create table if not exists profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  company_name    text,
  industry        text,
  region          text,
  company_size    text,
  interests       text[]    default '{}',
  delivery_time   text      default '07:00',
  tone            text      default '短く実務的',
  onboarding_completed boolean default false,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- Auto-create profile on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, created_at, updated_at)
  values (new.id, now(), now())
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- NEWS SOURCES
-- ============================================================
create table if not exists news_sources (
  id           uuid primary key default gen_random_uuid(),
  source_name  text not null,
  source_type  text not null,   -- 官公庁/自治体/企業公式/プレスリリース/その他
  source_url   text not null,
  rss_url      text,
  is_active    boolean default true,
  created_at   timestamptz default now()
);

-- ============================================================
-- RAW NEWS ITEMS
-- ============================================================
create table if not exists raw_news_items (
  id           uuid primary key default gen_random_uuid(),
  source_id    uuid references news_sources(id) on delete set null,
  title        text not null,
  url          text not null unique,
  published_at timestamptz,
  raw_content  text,
  fetched_at   timestamptz default now(),
  created_at   timestamptz default now()
);

create index if not exists raw_news_items_fetched_at_idx on raw_news_items(fetched_at desc);
create index if not exists raw_news_items_source_id_idx on raw_news_items(source_id);

-- ============================================================
-- PROCESSED NEWS ITEMS
-- ============================================================
create table if not exists processed_news_items (
  id                 uuid primary key default gen_random_uuid(),
  raw_news_id        uuid references raw_news_items(id) on delete set null,
  title              text not null,
  category           text not null,
  summary_short      text,
  summary_long       text,
  importance_score   integer check (importance_score between 1 and 5),
  relevance_tags     text[]  default '{}',
  why_important      text,
  business_impact    text,
  action_suggestions text[]  default '{}',
  source_url         text,
  source_type        text,
  created_at         timestamptz default now()
);

create index if not exists processed_news_created_at_idx on processed_news_items(created_at desc);
create index if not exists processed_news_category_idx on processed_news_items(category);
create index if not exists processed_news_importance_idx on processed_news_items(importance_score desc);

-- ============================================================
-- DAILY BRIEFINGS
-- ============================================================
create table if not exists daily_briefings (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references auth.users(id) on delete cascade,
  briefing_date   date not null,
  headline        text,
  overall_summary text,
  created_at      timestamptz default now(),
  unique(user_id, briefing_date)
);

create index if not exists daily_briefings_user_date_idx on daily_briefings(user_id, briefing_date desc);

-- ============================================================
-- DAILY BRIEFING ITEMS
-- ============================================================
create table if not exists daily_briefing_items (
  id                          uuid primary key default gen_random_uuid(),
  briefing_id                 uuid references daily_briefings(id) on delete cascade,
  processed_news_id           uuid references processed_news_items(id) on delete cascade,
  personalized_relevance_score integer check (personalized_relevance_score between 1 and 5),
  personalized_impact         text,
  recommended_action          text,
  employee_share_text         text,
  customer_share_text         text,
  sns_post_text               text,
  sort_order                  integer default 0,
  created_at                  timestamptz default now()
);

create index if not exists briefing_items_briefing_id_idx on daily_briefing_items(briefing_id);

-- ============================================================
-- SAVED ARTICLES
-- ============================================================
create table if not exists saved_articles (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references auth.users(id) on delete cascade,
  processed_news_id uuid references processed_news_items(id) on delete cascade,
  created_at        timestamptz default now(),
  unique(user_id, processed_news_id)
);

create index if not exists saved_articles_user_id_idx on saved_articles(user_id, created_at desc);

-- ============================================================
-- CHAT MESSAGES
-- ============================================================
create table if not exists chat_messages (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references auth.users(id) on delete cascade,
  processed_news_id uuid references processed_news_items(id) on delete cascade,
  role              text not null check (role in ('user', 'assistant')),
  content           text not null,
  created_at        timestamptz default now()
);

create index if not exists chat_messages_user_news_idx on chat_messages(user_id, processed_news_id, created_at);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table profiles enable row level security;
alter table news_sources enable row level security;
alter table raw_news_items enable row level security;
alter table processed_news_items enable row level security;
alter table daily_briefings enable row level security;
alter table daily_briefing_items enable row level security;
alter table saved_articles enable row level security;
alter table chat_messages enable row level security;

-- profiles: own data only
create policy "Users can view own profile"
  on profiles for select using (auth.uid() = id);
create policy "Users can update own profile"
  on profiles for update using (auth.uid() = id);
create policy "Users can insert own profile"
  on profiles for insert with check (auth.uid() = id);

-- news_sources: read-only for authenticated users
-- TODO: add admin role for write access
create policy "Authenticated users can read news_sources"
  on news_sources for select using (auth.role() = 'authenticated');

-- raw_news_items: read-only for authenticated users
-- TODO: add admin role for write access
create policy "Authenticated users can read raw_news_items"
  on raw_news_items for select using (auth.role() = 'authenticated');

-- processed_news_items: read-only for authenticated users
-- TODO: add admin role for write access
create policy "Authenticated users can read processed_news_items"
  on processed_news_items for select using (auth.role() = 'authenticated');

-- daily_briefings: own data only
create policy "Users can view own briefings"
  on daily_briefings for select using (auth.uid() = user_id);

-- daily_briefing_items: via briefing ownership
create policy "Users can view own briefing items"
  on daily_briefing_items for select
  using (
    briefing_id in (
      select id from daily_briefings where user_id = auth.uid()
    )
  );

-- saved_articles: own data only
create policy "Users can view own saved articles"
  on saved_articles for select using (auth.uid() = user_id);
create policy "Users can insert own saved articles"
  on saved_articles for insert with check (auth.uid() = user_id);
create policy "Users can delete own saved articles"
  on saved_articles for delete using (auth.uid() = user_id);

-- chat_messages: own data only
create policy "Users can view own chat messages"
  on chat_messages for select using (auth.uid() = user_id);
create policy "Users can insert own chat messages"
  on chat_messages for insert with check (auth.uid() = user_id);
