# 社長朝刊AI

> 世の中のニュースを、あなたの会社の打ち手に変える。

中小企業経営者向けに毎朝「今日知るべきニュース」を届けるAI Webアプリ。

---

## 機能概要

- **ログイン / 新規登録**（Supabase Auth）
- **初回設定**（業種・地域・関心テーマ・配信時間・トーン）
- **ホーム画面**（今日の重要ニュース5件 + 一言サマリー）
- **朝刊詳細画面**（カテゴリ別ニュース一覧）
- **ニュース詳細 + AI解説**（要約・影響・今日の行動・共有文 + チャット）
- **保存記事**（ブックマーク管理）
- **設定画面**（プロフィール編集）
- **Vercel Cron** による自動ニュース取得・AI処理・朝刊生成

---

## 技術スタック

| 項目 | 技術 |
|------|------|
| フロントエンド | Next.js 15 (App Router) + TypeScript |
| スタイル | Tailwind CSS |
| 認証 / DB | Supabase (Auth + PostgreSQL + RLS) |
| AI | OpenAI API (gpt-4o-mini) |
| デプロイ | Vercel |
| Cron | Vercel Cron Jobs |

---

## ローカル起動手順

### 1. リポジトリをクローン

```bash
git clone <repo-url>
cd newsapp
```

### 2. 依存パッケージをインストール

```bash
npm install
```

### 3. 環境変数を設定

```bash
cp .env.example .env.local
```

`.env.local` を編集して以下を設定：

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxxx...
OPENAI_API_KEY=sk-xxx...
CRON_SECRET=your-random-secret
```

### 4. Supabaseセットアップ

1. [Supabase](https://supabase.com) でプロジェクト作成
2. **SQL Editor** で `supabase/migrations/001_initial.sql` を実行
3. **SQL Editor** で `supabase/seed.sql` を実行（ニュースソース登録）
4. Supabaseダッシュボードから URL と API Key を取得して `.env.local` に設定

### 5. 開発サーバー起動

```bash
npm run dev
```

`http://localhost:3000` でアクセス。

---

## Vercelデプロイ手順

### 1. Vercelにプロジェクトをインポート

1. [Vercel](https://vercel.com) にログイン
2. 「Add New Project」→ GitHubリポジトリを選択
3. Framework: **Next.js** を選択

### 2. 環境変数を設定

Vercel Project Settings → Environment Variables に追加：

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
OPENAI_API_KEY
CRON_SECRET
NEXT_PUBLIC_APP_URL  （例: https://your-app.vercel.app）
```

### 3. デプロイ

`git push` または Vercel ダッシュボードから Deploy。

### 4. Cron Jobs の確認

`vercel.json` の設定により、以下のCronが自動設定されます：

| パス | スケジュール | 内容 |
|------|------------|------|
| `/api/cron/fetch-news` | 毎朝2:00 (UTC) | RSSからニュース取得 |
| `/api/cron/process-news` | 毎朝2:30 (UTC) | OpenAIでニュース処理 |
| `/api/cron/generate-briefings` | 毎朝3:00 (UTC) | ユーザー向け朝刊生成 |

Vercel Cron は Vercel の Authorization ヘッダー（`Bearer CRON_SECRET`）で保護されます。

---

## Cronを手動で実行する方法

ローカルまたは管理者として実行する場合：

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" \
  https://your-app.vercel.app/api/cron/fetch-news

curl -H "Authorization: Bearer YOUR_CRON_SECRET" \
  https://your-app.vercel.app/api/cron/process-news

curl -H "Authorization: Bearer YOUR_CRON_SECRET" \
  https://your-app.vercel.app/api/cron/generate-briefings
```

---

## DB構成

```
profiles              - ユーザープロフィール
news_sources          - ニュース取得元（RSS等）
raw_news_items        - 取得した生ニュース
processed_news_items  - AI処理済みニュース
daily_briefings       - ユーザー別日次朝刊
daily_briefing_items  - 朝刊に含まれるニュース（パーソナライズ情報付）
saved_articles        - 保存記事
chat_messages         - AIチャット履歴
```

RLS（行レベルセキュリティ）により、各ユーザーは自分のデータのみアクセス可能。

---

## 管理者がニュースを手動追加する方法

### 方法1：Cronを手動実行

上記の手動実行方法でCronを実行するとRSSから自動取得されます。

### 方法2：Supabase SQLから直接挿入

**raw_news_items** に挿入後、**process-news** Cronを実行：

```sql
INSERT INTO raw_news_items (source_id, title, url, raw_content, fetched_at)
VALUES (
  null,
  '記事タイトル',
  'https://example.com/article',
  '記事の本文や要約',
  now()
);
```

### 方法3：processed_news_items に直接挿入

seed.sql のサンプルデータコメントを参照。

---

## 今後の拡張TODO

### 近期
- [ ] Googleログイン対応
- [ ] プッシュ通知（Web Push API）
- [ ] 既読管理
- [ ] ニュースのシェア機能強化

### 中期
- [ ] 管理者ダッシュボード（記事管理・ユーザー管理）
- [ ] ニュースソースの動的追加UI
- [ ] カテゴリフィルタ機能
- [ ] 週次・月次のまとめ朝刊
- [ ] メール配信連携（Resend等）

### 長期
- [ ] React Native / Expo でのネイティブアプリ化
- [ ] ニュースに対するユーザーのフィードバック学習
- [ ] 企業独自のニュースソース追加機能
- [ ] チームプラン（複数ユーザーで同じ朝刊を共有）
- [ ] Slack / LINE連携
- [ ] 多言語対応

---

## セキュリティ注意事項

- `SUPABASE_SERVICE_ROLE_KEY` はサーバーサイドのみで使用（クライアントには絶対に露出しない）
- Cron APIは `CRON_SECRET` で保護
- RLSにより各ユーザーは自分のデータのみアクセス可能
- OpenAI APIキーはサーバーサイドのみで使用
- 元ニュースの著作権を尊重し、元URLを必ず表示

---

## 著作権・免責事項

- 本アプリが生成するAI解説は元情報をもとにした要約・分析であり、正確性を保証するものではありません
- 元情報は必ず公式サイトでご確認ください
- 官公庁・企業の公式発表に基づく情報であっても、解釈は独自のものです
- 投資・法律・医療等の専門的判断は専門家にご相談ください
