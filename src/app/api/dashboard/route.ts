import { NextResponse } from "next/server";
import { readDb } from "@/lib/store/db";

export async function GET() {
  const db = await readDb();
  const workflows = db.workflows;

  const totalWorkflows = workflows.length;
  const totalTimeSavedMinutes = workflows.reduce(
    (sum, w) => sum + (w.estimatedTimeSavedMinutes ?? 0),
    0,
  );
  const totalTimeSavedHours = Math.round((totalTimeSavedMinutes / 60) * 10) / 10;
  const totalCostSaved = Math.round((totalTimeSavedMinutes / 60) * db.settings.hourlyRate);
  const averageTimeSavedMinutes =
    totalWorkflows === 0
      ? 0
      : Math.round((totalTimeSavedMinutes / totalWorkflows) * 10) / 10;

  const riskFlagsDetected = workflows.filter((w) => w.riskLevel !== "low").length;

  const needsApproval = workflows.filter((w) => w.requiresHumanApproval).length;
  const approved = workflows.filter((w) => w.status === "approved").length;
  const approvalRate = needsApproval === 0 ? 1 : Math.round((approved / needsApproval) * 100) / 100;

  const byType = Object.entries(
    workflows.reduce<Record<string, number>>((acc, w) => {
      acc[w.workflowType] = (acc[w.workflowType] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([type, count]) => ({ type, count }));

  const byStatus = Object.entries(
    workflows.reduce<Record<string, number>>((acc, w) => {
      acc[w.status] = (acc[w.status] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([status, count]) => ({ status, count }));

  return NextResponse.json({
    totalWorkflows,
    totalTimeSavedHours,
    totalCostSaved,
    averageTimeSavedMinutes,
    riskFlagsDetected,
    approvalRate,
    workflowsByType: byType,
    workflowsByStatus: byStatus,
    hourlyRate: db.settings.hourlyRate,
    currency: db.settings.currency,
  });
}

