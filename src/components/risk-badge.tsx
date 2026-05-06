import { Badge } from "@/components/ui/badge";
import { RiskLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  const label =
    risk === "low" ? "Low" : risk === "medium" ? "Medium" : "High";
  return (
    <Badge
      className={cn(
        "rounded-full border px-2.5 py-0.5 text-xs font-medium",
        risk === "low" &&
          "border-emerald-200 bg-emerald-50 text-emerald-700",
        risk === "medium" &&
          "border-amber-200 bg-amber-50 text-amber-700",
        risk === "high" && "border-red-200 bg-red-50 text-red-700",
      )}
      variant="secondary"
    >
      {label}
    </Badge>
  );
}

