interface ScoreBadgeProps {
  score: number;
  label: string;
  type: "importance" | "relevance";
}

export default function ScoreBadge({ score, label, type }: ScoreBadgeProps) {
  const getColor = () => {
    if (score >= 4) {
      return type === "importance"
        ? "bg-red-100 text-red-700"
        : "bg-orange-100 text-orange-700";
    }
    if (score >= 3) {
      return type === "importance"
        ? "bg-yellow-100 text-yellow-700"
        : "bg-yellow-100 text-yellow-700";
    }
    return "bg-gray-100 text-gray-600";
  };

  const dots = Array.from({ length: 5 }, (_, i) => i + 1);

  return (
    <div className={`badge ${getColor()} gap-1`}>
      <span>{label}</span>
      <span className="flex gap-0.5">
        {dots.map((d) => (
          <span
            key={d}
            className={`w-1.5 h-1.5 rounded-full ${
              d <= score ? "bg-current" : "bg-current opacity-20"
            }`}
          />
        ))}
      </span>
    </div>
  );
}
