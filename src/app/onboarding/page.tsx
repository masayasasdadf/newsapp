"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Industry, InterestTheme, Tone } from "@/types";

const INDUSTRIES: Industry[] = [
  "飲食店",
  "美容室・サロン",
  "ジム・フィットネス",
  "買取・リユース",
  "医療・クリニック",
  "士業",
  "建設・工務店",
  "不動産",
  "EC",
  "BtoBサービス",
  "広告・マーケティング",
  "その他",
];

const INTEREST_THEMES: InterestTheme[] = [
  "生成AI",
  "広告",
  "SEO",
  "MEO",
  "SNS",
  "補助金",
  "法改正",
  "採用",
  "地域経済",
  "セキュリティ",
  "詐欺注意",
  "経済全般",
];

const TONES: Tone[] = [
  "短く実務的",
  "やさしくわかりやすく",
  "経営者向けに深く",
  "社員共有しやすく",
];

const COMPANY_SIZES = [
  "1人（個人事業主）",
  "2〜5人",
  "6〜20人",
  "21〜50人",
  "51〜100人",
  "100人以上",
];

const DELIVERY_TIMES = ["06:00", "07:00", "08:00", "09:00"];

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    company_name: "",
    industry: "" as Industry | "",
    region: "",
    company_size: "",
    interests: [] as InterestTheme[],
    delivery_time: "07:00",
    tone: "短く実務的" as Tone,
  });

  const toggleInterest = (theme: InterestTheme) => {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(theme)
        ? prev.interests.filter((i) => i !== theme)
        : [...prev.interests, theme],
    }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      company_name: form.company_name,
      industry: form.industry || null,
      region: form.region,
      company_size: form.company_size,
      interests: form.interests,
      delivery_time: form.delivery_time,
      tone: form.tone,
      onboarding_completed: true,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      setError("設定の保存に失敗しました。もう一度お試しください。");
      setLoading(false);
      return;
    }

    router.push("/home");
  };

  const canProceedStep1 = form.company_name.trim().length > 0 && form.industry;
  const canProceedStep2 = form.region.trim().length > 0 && form.company_size;
  const canProceedStep3 = form.interests.length > 0;

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Progress */}
      <div className="px-4 pt-8 pb-4">
        <div className="flex items-center gap-2 mb-2">
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                s <= step ? "bg-primary-600" : "bg-gray-200"
              }`}
            />
          ))}
        </div>
        <p className="text-xs text-gray-400">ステップ {step} / 4</p>
      </div>

      <div className="flex-1 px-4 pb-8 overflow-y-auto">
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                会社・事業について教えてください
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                あなたのビジネスに合わせた朝刊をお届けします
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                会社名・屋号
              </label>
              <input
                type="text"
                value={form.company_name}
                onChange={(e) =>
                  setForm({ ...form, company_name: e.target.value })
                }
                className="input-field"
                placeholder="例：田中商店、株式会社〇〇"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                業種
              </label>
              <div className="grid grid-cols-2 gap-2">
                {INDUSTRIES.map((ind) => (
                  <button
                    key={ind}
                    onClick={() => setForm({ ...form, industry: ind })}
                    className={`px-3 py-2.5 rounded-xl text-sm font-medium border transition-colors text-left ${
                      form.industry === ind
                        ? "bg-primary-600 text-white border-primary-600"
                        : "bg-white text-gray-700 border-gray-200 hover:border-primary-300"
                    }`}
                  >
                    {ind}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                地域と会社規模を教えてください
              </h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                主な営業地域
              </label>
              <input
                type="text"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                className="input-field"
                placeholder="例：東京都渋谷区、大阪府、全国"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                会社規模
              </label>
              <div className="grid grid-cols-2 gap-2">
                {COMPANY_SIZES.map((size) => (
                  <button
                    key={size}
                    onClick={() => setForm({ ...form, company_size: size })}
                    className={`px-3 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                      form.company_size === size
                        ? "bg-primary-600 text-white border-primary-600"
                        : "bg-white text-gray-700 border-gray-200 hover:border-primary-300"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                関心のあるテーマを選んでください
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                複数選択できます（1つ以上）
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {INTEREST_THEMES.map((theme) => (
                <button
                  key={theme}
                  onClick={() => toggleInterest(theme)}
                  className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                    form.interests.includes(theme)
                      ? "bg-primary-600 text-white border-primary-600"
                      : "bg-white text-gray-700 border-gray-200 hover:border-primary-300"
                  }`}
                >
                  {theme}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                朝刊の届け方を設定します
              </h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                希望配信時間
              </label>
              <div className="grid grid-cols-2 gap-2">
                {DELIVERY_TIMES.map((time) => (
                  <button
                    key={time}
                    onClick={() => setForm({ ...form, delivery_time: time })}
                    className={`px-3 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                      form.delivery_time === time
                        ? "bg-primary-600 text-white border-primary-600"
                        : "bg-white text-gray-700 border-gray-200 hover:border-primary-300"
                    }`}
                  >
                    毎朝 {time}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                解説文のトーン
              </label>
              <div className="space-y-2">
                {TONES.map((tone) => (
                  <button
                    key={tone}
                    onClick={() => setForm({ ...form, tone })}
                    className={`w-full px-4 py-3 rounded-xl text-sm font-medium border transition-colors text-left ${
                      form.tone === tone
                        ? "bg-primary-600 text-white border-primary-600"
                        : "bg-white text-gray-700 border-gray-200 hover:border-primary-300"
                    }`}
                  >
                    {tone}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
                {error}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom CTA */}
      <div className="px-4 pb-8 pt-4 border-t border-gray-100">
        {step < 4 ? (
          <button
            onClick={() => setStep(step + 1)}
            disabled={
              (step === 1 && !canProceedStep1) ||
              (step === 2 && !canProceedStep2) ||
              (step === 3 && !canProceedStep3)
            }
            className="btn-primary w-full"
          >
            次へ
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? "設定を保存中..." : "朝刊を始める"}
          </button>
        )}
        {step > 1 && (
          <button
            onClick={() => setStep(step - 1)}
            className="w-full text-center text-sm text-gray-500 mt-3"
          >
            戻る
          </button>
        )}
      </div>
    </div>
  );
}
