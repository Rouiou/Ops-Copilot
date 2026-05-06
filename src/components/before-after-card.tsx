import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function BeforeAfterCard({
  baselineMinutes,
  assistedMinutes,
}: {
  baselineMinutes?: number;
  assistedMinutes?: number;
}) {
  const baseline = baselineMinutes ?? 18;
  const assisted = assistedMinutes ?? 2;
  const saved = Math.max(0, baseline - assisted);
  const pct =
    baseline === 0 ? 0 : Math.round((saved / baseline) * 100);

  return (
    <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Before vs After</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-xs text-slate-500">Before (manual)</div>
            <div className="mt-1 text-xl font-semibold text-slate-900">
              {baseline} min
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <div className="text-xs text-emerald-700">After (Ops Copilot)</div>
            <div className="mt-1 text-xl font-semibold text-emerald-900">
              {assisted} min
            </div>
          </div>
        </div>
        <div className="text-sm text-slate-600">
          Typical workflow saves <span className="font-medium text-slate-900">{saved} min</span>{" "}
          ({pct}% faster) with policy checks, structured extraction, and audit trail.
        </div>

        <div className="grid grid-cols-1 gap-3 text-sm md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Before
            </div>
            <ul className="mt-2 space-y-1 text-slate-600">
              <li>• Copy/paste across tools</li>
              <li>• Policy checks in docs/emails</li>
              <li>• Hard to track ROI and blockers</li>
            </ul>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              After
            </div>
            <ul className="mt-2 space-y-1 text-emerald-900">
              <li>• Structured extraction + classifier</li>
              <li>• Policy-aware risk checks</li>
              <li>• Human approval + audit trail</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
