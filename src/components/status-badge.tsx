import { Badge } from "@/components/ui/badge";
import { WorkflowStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: WorkflowStatus }) {
  const label =
    status === "needs_review"
      ? "Needs review"
      : status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <Badge
      className={cn(
        "rounded-full border px-2.5 py-0.5 text-xs font-medium",
        status === "new" && "border-slate-200 bg-slate-50 text-slate-700",
        status === "processing" && "border-blue-200 bg-blue-50 text-blue-700",
        status === "needs_review" &&
          "border-amber-200 bg-amber-50 text-amber-800",
        status === "approved" && "border-emerald-200 bg-emerald-50 text-emerald-700",
        status === "rejected" && "border-red-200 bg-red-50 text-red-700",
        status === "completed" &&
          "border-emerald-200 bg-emerald-50 text-emerald-700",
        status === "exported" && "border-violet-200 bg-violet-50 text-violet-700",
      )}
      variant="secondary"
    >
      {label}
    </Badge>
  );
}

