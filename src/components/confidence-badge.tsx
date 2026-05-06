import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function ConfidenceBadge({ confidence }: { confidence: number }) {
  const pct = Math.round((confidence ?? 0) * 100);
  const level = pct >= 90 ? "high" : pct >= 70 ? "mid" : "low";

  return (
    <Badge
      variant="secondary"
      className={cn(
        "rounded-full border px-2.5 py-0.5 text-xs font-medium",
        level === "high" && "border-emerald-200 bg-emerald-50 text-emerald-700",
        level === "mid" && "border-amber-200 bg-amber-50 text-amber-700",
        level === "low" && "border-red-200 bg-red-50 text-red-700",
      )}
    >
      {pct}% confidence
    </Badge>
  );
}

