const CATEGORY_COLORS: Record<string, string> = {
  生成AI: "bg-purple-100 text-purple-700",
  広告: "bg-blue-100 text-blue-700",
  SEO: "bg-cyan-100 text-cyan-700",
  MEO: "bg-teal-100 text-teal-700",
  SNS: "bg-pink-100 text-pink-700",
  補助金: "bg-green-100 text-green-700",
  法改正: "bg-red-100 text-red-700",
  採用: "bg-indigo-100 text-indigo-700",
  地域経済: "bg-amber-100 text-amber-700",
  セキュリティ: "bg-orange-100 text-orange-700",
  詐欺注意: "bg-rose-100 text-rose-700",
  経済全般: "bg-slate-100 text-slate-700",
};

export default function CategoryBadge({ category }: { category: string }) {
  const colorClass = CATEGORY_COLORS[category] || "bg-gray-100 text-gray-700";
  return <span className={`badge ${colorClass}`}>{category}</span>;
}
