import { ActionLog, RiskLevel, Workflow, WorkflowStatus, WorkflowType } from "@/lib/types";
import { updateDb } from "@/lib/store/db";
import { newId } from "@/lib/store/ids";

export function computeEstimatedCostSaved(
  estimatedTimeSavedMinutes: number,
  hourlyRate: number,
) {
  return (estimatedTimeSavedMinutes / 60) * hourlyRate;
}

export function defaultTimeSavedMinutesForType(workflowType: WorkflowType) {
  switch (workflowType) {
    case "invoice_review":
      return 14;
    case "employee_onboarding":
      return 22;
    case "customer_handoff":
      return 8;
    default:
      return 10;
  }
}

export async function createActionLog(params: {
  workflowId: string;
  actionType: ActionLog["actionType"];
  actor: string;
  previousStatus?: WorkflowStatus;
  newStatus?: WorkflowStatus;
  notes?: string;
}) {
  const log: ActionLog = {
    id: newId("log"),
    workflowId: params.workflowId,
    actionType: params.actionType,
    actor: params.actor,
    previousStatus: params.previousStatus,
    newStatus: params.newStatus,
    notes: params.notes,
    createdAt: new Date().toISOString(),
  };

  await updateDb((db) => ({
    ...db,
    actionLogs: [log, ...db.actionLogs],
  }));

  return log;
}

export async function createWorkflowRecord(params: {
  title: string;
  sourceType: Workflow["sourceType"];
  rawContent: string;
  owner?: string;
}) {
  const now = new Date().toISOString();
  const wf: Workflow = {
    id: newId("wf"),
    title: params.title || "Untitled workflow",
    workflowType: "unknown",
    sourceType: params.sourceType,
    rawContent: params.rawContent,
    status: "processing",
    riskLevel: "low",
    confidence: 0,
    extractedData: {},
    policyMatches: [],
    recommendedAction: "",
    requiresHumanApproval: true,
    estimatedTimeSavedMinutes: defaultTimeSavedMinutesForType("unknown"),
    estimatedCostSaved: 0,
    owner: params.owner || "Demo User",
    createdAt: now,
    updatedAt: now,
  };

  await updateDb((db) => ({
    ...db,
    workflows: [wf, ...db.workflows],
  }));

  await createActionLog({
    workflowId: wf.id,
    actionType: "created",
    actor: wf.owner,
    newStatus: "processing",
  });

  return wf;
}

export async function updateWorkflow(
  workflowId: string,
  patch: Partial<Workflow>,
  actor: string,
  log?: {
    actionType: ActionLog["actionType"];
    previousStatus?: WorkflowStatus;
    newStatus?: WorkflowStatus;
    notes?: string;
  },
) {
  let updated!: Workflow;
  await updateDb((db) => {
    const idx = db.workflows.findIndex((w) => w.id === workflowId);
    if (idx === -1) return db;
    const prev = db.workflows[idx];
    updated = {
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    const workflows = [...db.workflows];
    workflows[idx] = updated;
    return { ...db, workflows };
  });

  if (log) {
    await createActionLog({
      workflowId,
      actionType: log.actionType,
      actor,
      previousStatus: log.previousStatus,
      newStatus: log.newStatus,
      notes: log.notes,
    });
  }

  return updated;
}

export function statusTransitionAllowed(
  from: WorkflowStatus,
  to: WorkflowStatus,
) {
  const allowed: Record<WorkflowStatus, WorkflowStatus[]> = {
    new: ["processing", "needs_review"],
    processing: ["needs_review", "completed"],
    needs_review: ["approved", "rejected", "completed"],
    approved: ["exported", "completed"],
    rejected: [],
    exported: ["completed"],
    completed: [],
  };
  return allowed[from]?.includes(to) ?? false;
}

export function riskBadgeVariant(risk: RiskLevel) {
  switch (risk) {
    case "low":
      return "secondary";
    case "medium":
      return "default";
    case "high":
      return "destructive";
  }
}

export function workflowTypeLabel(t: WorkflowType) {
  switch (t) {
    case "invoice_review":
      return "Invoice review";
    case "employee_onboarding":
      return "Employee onboarding";
    case "customer_handoff":
      return "Customer handoff";
    default:
      return "Unknown";
  }
}

