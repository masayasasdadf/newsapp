-- ============================================================
-- 社長朝刊AI - News Sources Seed Data
-- ============================================================

insert into news_sources (source_name, source_type, source_url, rss_url, is_active)
values
  -- 官公庁
  (
    '経済産業省',
    '官公庁',
    'https://www.meti.go.jp/',
    'https://www.meti.go.jp/press/index_rss.xml',
    true
  ),
  (
    '中小企業庁',
    '官公庁',
    'https://www.chusho.meti.go.jp/',
    'https://www.chusho.meti.go.jp/rss/chusho.rdf',
    true
  ),
  (
    '総務省',
    '官公庁',
    'https://www.soumu.go.jp/',
    'https://www.soumu.go.jp/rss/new.xml',
    true
  ),
  (
    '厚生労働省',
    '官公庁',
    'https://www.mhlw.go.jp/',
    'https://www.mhlw.go.jp/rss/houdou.rdf',
    true
  ),
  (
    '消費者庁',
    '官公庁',
    'https://www.caa.go.jp/',
    'https://www.caa.go.jp/notice/rss.xml',
    true
  ),
  -- セキュリティ
  (
    'IPA（情報処理推進機構）',
    '官公庁',
    'https://www.ipa.go.jp/',
    'https://www.ipa.go.jp/security/rss/alert.rdf',
    true
  ),
  (
    'JPCERT/CC',
    '官公庁',
    'https://www.jpcert.or.jp/',
    'https://www.jpcert.or.jp/rss/jpcert.rdf',
    true
  ),
  -- Tech企業ブログ
  (
    'Google Search Central Blog',
    '企業公式',
    'https://developers.google.com/search/blog',
    'https://developers.google.com/search/blog/atom.xml',
    true
  ),
  (
    'Google Ads & Commerce Blog',
    '企業公式',
    'https://blog.google/products/ads-commerce/',
    'https://blog.google/products/ads-commerce/rss/',
    true
  ),
  (
    'OpenAI News',
    '企業公式',
    'https://openai.com/news/',
    'https://openai.com/news/rss.xml',
    true
  ),
  (
    'Microsoft Blog',
    '企業公式',
    'https://blogs.microsoft.com/',
    'https://blogs.microsoft.com/feed/',
    true
  ),
  (
    'Meta for Business',
    '企業公式',
    'https://www.facebook.com/business/news',
    null,
    false  -- RSSなし、将来対応
  ),
  -- プレスリリース
  (
    'PR TIMES',
    'プレスリリース',
    'https://prtimes.jp/',
    'https://prtimes.jp/rss2.0/news/index.rdf',
    true
  )
on conflict do nothing;


-- ============================================================
-- SAMPLE DATA for Development (optional)
-- Run this only in development to have visible data
-- ============================================================

-- Uncomment below to add sample processed news for testing:
/*
insert into processed_news_items (
  raw_news_id, title, category, summary_short, summary_long,
  importance_score, relevance_tags, why_important, business_impact,
  action_suggestions, source_url, source_type
) values (
  null,
  'Google、中小企業向けAI広告ツールを大幅強化――自動最適化機能が2025年内に全ユーザーへ展開',
  '広告',
  'Googleが中小企業向けのAI広告自動最適化機能を全ユーザーへ展開することを発表しました。少ない広告予算でも効果的な運用が可能になる見込みです。',
  'Googleは2025年内に、AIを活用した広告自動最適化機能をすべての中小企業ユーザーに展開すると発表しました。この機能により、広告のターゲティングやクリエイティブの最適化が自動で行われ、専任の広告担当者がいない事業者でも効果的な広告運用が可能になります。特に、予算が限られた小規模事業者にとって費用対効果の向上が期待されます。ただし、業種や地域によって効果に差が出る可能性もあるため、引き続き数値のモニタリングは必要です。',
  5,
  ARRAY['Google広告', 'AI', '中小企業', 'デジタルマーケティング', '自動最適化'],
  'Google広告は多くの中小企業が利用するデジタル広告プラットフォームです。AI機能の強化は広告効率に直接影響するため、今すぐ対応を検討する必要があります。',
  'AI最適化により、少ない工数で広告効果を高められる可能性があります。一方で、AIへの依存度が高まることで、手動での細かい調整が難しくなるケースも考えられます。店舗集客や商品販売を広告に頼っている事業者は特に注目すべき変更です。',
  ARRAY['Google広告アカウントのAI機能設定を確認する', '現在の広告パフォーマンスをスクリーンショットで記録しておく', 'Googleのアップデート情報を継続的にチェックする'],
  'https://blog.google/products/ads-commerce/',
  '企業公式'
);
*/
