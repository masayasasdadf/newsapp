"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Profile, Industry, InterestTheme, Tone } from "@/types";

const INDUSTRIES: Industry[] = [
  "飲食店", "美容室・サロン", "ジム・フィットネス", "買取・リユース",
  "医療・クリニック", "士業", "建設・工務店", "不動産", "EC",
  "BtoBサービス", "広告・マーケティング", "その他",
];

const INTEREST_THEMES: InterestTheme[] = [
  "生成AI", "広告", "SEO", "MEO", "SNS", "補助金",
  "法改正", "採用", "地域経済", "セキュリティ", "詐欺注意", "経済全般",
];

const TONES: Tone[] = [
  "短く実務的", "やさしくわかりやすく", "経営者向けに深く", "社員共有しやすく",
];

const DELIVERY_TIMES = ["06:00", "07:00", "08:00", "09:00"];

interface SettingsClientProps {
  profile: Profile | null;
  userId: string;
  userEmail: string;
}

export default function SettingsClient({ profile, userId, userEmail }: SettingsClientProps) {
  const router = useRouter();
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    company_name: profile?.company_name || "",
    industry: profile?.industry || ("" as Industry | ""),
    region: profile?.region || "",
    company_size: profile?.company_size || "",
    interests: profile?.interests || ([] as InterestTheme[]),
    delivery_time: profile?.delivery_time || "07:00",
    tone: profile?.tone || ("短く実務的" as Tone),
  });

  const toggleInterest = (theme: InterestTheme) => {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(theme)
        ? prev.interests.filter((i) => i !== theme)
        : [...prev.interests, theme],
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);

    const { error } = await supabase.from("profiles").upsert({
      id: userId,
      company_name: form.company_name,
      industry: form.industry || null,
      region: form.region,
      company_size: form.company_size,
      interests: form.interests,
      delivery_time: form.delivery_time,
      tone: form.tone,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      setError("保存に失敗しました。");
    } else {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
    setSaving(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="bg-white px-4 pt-12 pb-4 border-b border-gray-100">
        <h1 className="text-xl font-bold text-gray-900">設定</h1>
        <p className="text-xs text-gray-500 mt-0.5">{userEmail}</p>
      </div>

      <div className="px-4 py-4 space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        {/* Company Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            会社名・屋号
          </label>
          <input
            type="text"
            value={form.company_name}
            onChange={(e) => setForm({ ...form, company_name: e.target.value })}
            className="input-field"
          />
        </div>

        {/* Industry */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">業種</label>
          <div className="grid grid-cols-2 gap-2">
            {INDUSTRIES.map((ind) => (
              <button
                key={ind}
                onClick={() => setForm({ ...form, industry: ind })}
                className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors text-left ${
                  form.industry === ind
                    ? "bg-primary-600 text-white border-primary-600"
                    : "bg-white text-gray-700 border-gray-200"
                }`}
              >
                {ind}
              </button>
            ))}
          </div>
        </div>

        {/* Region */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            主な営業地域
          </label>
          <input
            type="text"
            value={form.region}
            onChange={(e) => setForm({ ...form, region: e.target.value })}
            className="input-field"
            placeholder="例：東京都渋谷区"
          />
        </div>

        {/* Interests */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            関心テーマ
          </label>
          <div className="flex flex-wrap gap-2">
            {INTEREST_THEMES.map((theme) => (
              <button
                key={theme}
                onClick={() => toggleInterest(theme)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                  form.interests.includes(theme)
                    ? "bg-primary-600 text-white border-primary-600"
                    : "bg-white text-gray-700 border-gray-200"
                }`}
              >
                {theme}
              </button>
            ))}
          </div>
        </div>

        {/* Delivery Time */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            配信希望時間
          </label>
          <div className="grid grid-cols-4 gap-2">
            {DELIVERY_TIMES.map((time) => (
              <button
                key={time}
                onClick={() => setForm({ ...form, delivery_time: time })}
                className={`py-2 rounded-xl text-sm font-medium border transition-colors ${
                  form.delivery_time === time
                    ? "bg-primary-600 text-white border-primary-600"
                    : "bg-white text-gray-700 border-gray-200"
                }`}
              >
                {time}
              </button>
            ))}
          </div>
        </div>

        {/* Tone */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            解説のトーン
          </label>
          <div className="space-y-2">
            {TONES.map((tone) => (
              <button
                key={tone}
                onClick={() => setForm({ ...form, tone })}
                className={`w-full px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors text-left ${
                  form.tone === tone
                    ? "bg-primary-600 text-white border-primary-600"
                    : "bg-white text-gray-700 border-gray-200"
                }`}
              >
                {tone}
              </button>
            ))}
          </div>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary w-full"
        >
          {saving ? "保存中..." : saved ? "✓ 保存しました" : "設定を保存"}
        </button>

        {/* Logout */}
        <div className="pt-4 border-t border-gray-200">
          <button
            onClick={handleLogout}
            className="w-full text-center text-sm text-red-500 py-3"
          >
            ログアウト
          </button>
        </div>
      </div>
    </div>
  );
}
