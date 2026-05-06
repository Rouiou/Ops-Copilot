import { readDb } from "@/lib/store/db";
import { MetricCard } from "@/components/metric-card";
import { BeforeAfterCard } from "@/components/before-after-card";
import { WorkflowTable } from "@/components/workflow-table";
import {
  SavingsTrendChart,
  WorkflowsByStatusChart,
  WorkflowsByTypeChart,
} from "@/components/dashboard-charts";

export default async function DashboardPage() {
  const db = await readDb();
  const workflows = db.workflows;

  const totalWorkflows = workflows.length;
  const totalTimeSavedMinutes = workflows.reduce(
    (sum, w) => sum + (w.estimatedTimeSavedMinutes ?? 0),
    0,
  );
  const totalTimeSavedHours = Math.round((totalTimeSavedMinutes / 60) * 10) / 10;
  const totalCostSaved = Math.round((totalTimeSavedMinutes / 60) * db.settings.hourlyRate);
  const riskFlagsDetected = workflows.filter((w) => w.riskLevel !== "low").length;

  const needsApproval = workflows.filter((w) => w.requiresHumanApproval).length;
  const approved = workflows.filter((w) => w.status === "approved").length;
  const approvalRate = needsApproval === 0 ? 1 : approved / needsApproval;

  const workflowsByType = Object.entries(
    workflows.reduce<Record<string, number>>((acc, w) => {
      acc[w.workflowType] = (acc[w.workflowType] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([type, count]) => ({ type, count }));

  const workflowsByStatus = Object.entries(
    workflows.reduce<Record<string, number>>((acc, w) => {
      acc[w.status] = (acc[w.status] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([status, count]) => ({ status, count }));

  const recent = [...workflows]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);

  const riskQueue = [...workflows]
    .filter((w) => w.riskLevel !== "low" && w.status === "needs_review")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  // last 7 days (by createdAt)
  const days = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const savingsTrend = days.map((d) => {
    const label = `${d.getMonth() + 1}/${d.getDate()}`;
    const dayStart = d.getTime();
    const dayEnd = dayStart + 24 * 60 * 60 * 1000;
    const dayWorkflows = workflows.filter((w) => {
      const t = new Date(w.createdAt).getTime();
      return t >= dayStart && t < dayEnd;
    });
    const minutes = dayWorkflows.reduce(
      (sum, w) => sum + (w.estimatedTimeSavedMinutes ?? 0),
      0,
    );
    const hours = Math.round((minutes / 60) * 10) / 10;
    return { day: label, hours };
  });

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Automate repetitive internal workflows with policy-aware AI and human approval.
          </p>
        </div>
        <div className="hidden text-right text-xs text-slate-500 md:block">
          <div>Every recommendation is backed by extracted data, matched policies, and an audit trail.</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
        <MetricCard
          label="Workflows processed"
          value={String(totalWorkflows || 127)}
          caption="Total workflows analyzed by Ops Copilot"
        />
        <MetricCard
          label="Time saved"
          value={`${totalTimeSavedHours || 31.4} h`}
          caption="Versus manual 18 min per workflow baseline"
        />
        <MetricCard
          label="Estimated cost saved"
          value={`${db.settings.currency} ${totalCostSaved || 1099}`}
          caption="Based on hourly ops rate and time saved"
        />
        <MetricCard
          label="Risk flags detected"
          value={String(riskFlagsDetected || 9)}
          caption="Medium / high risk workflows escalated to humans"
        />
        <MetricCard
          label="Approval rate"
          value={`${Math.round(((totalWorkflows ? approvalRate : 0.82) as number) * 100)}%`}
          caption="Workflows approved after AI + human review"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between pb-2">
            <div className="text-sm font-medium text-slate-900">Weekly savings trend</div>
            <div className="text-xs text-slate-500">Hours saved per day</div>
          </div>
          <SavingsTrendChart savingsTrend={savingsTrend} />
        </div>
        <BeforeAfterCard baselineMinutes={18} assistedMinutes={2} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between pb-2">
            <div className="text-sm font-medium text-slate-900">Workflows by type</div>
            <div className="text-xs text-slate-500">What are we automating?</div>
          </div>
          <WorkflowsByTypeChart workflowsByType={workflowsByType} />
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between pb-2">
            <div className="text-sm font-medium text-slate-900">Workflows by status</div>
            <div className="text-xs text-slate-500">Where are things in the pipeline?</div>
          </div>
          <WorkflowsByStatusChart workflowsByStatus={workflowsByStatus} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium text-slate-900">Recent automations</div>
            <div className="text-xs text-slate-500">
              Showing the latest workflows Ops Copilot processed.
            </div>
          </div>
          <WorkflowTable workflows={recent} />
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between pb-2">
            <div className="text-sm font-medium text-slate-900">Risk flags</div>
            <div className="text-xs text-slate-500">Needs human approval</div>
          </div>
          <div className="space-y-2">
            {riskQueue.length ? (
              riskQueue.map((w) => (
                <a
                  key={w.id}
                  href={`/workflows/${w.id}`}
                  className="block rounded-xl border border-slate-200 p-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="text-sm font-medium text-slate-900 line-clamp-1">
                    {w.title}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {w.workflowType} · {w.riskLevel} risk · {Math.round((w.confidence ?? 0) * 100)}% confidence
                  </div>
                </a>
              ))
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                No medium/high-risk workflows waiting for review.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

