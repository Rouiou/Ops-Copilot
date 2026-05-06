export type WorkflowType =
  | "invoice_review"
  | "employee_onboarding"
  | "customer_handoff"
  | "unknown";

export type WorkflowStatus =
  | "new"
  | "processing"
  | "needs_review"
  | "approved"
  | "rejected"
  | "exported"
  | "completed";

export type RiskLevel = "low" | "medium" | "high";

export type PolicySeverity = "low" | "medium" | "high";

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | { [key: string]: JsonValue }
  | JsonValue[];

export type PolicyMatch = {
  policyId: string;
  policyText: string;
  matched: boolean;
  reason: string;
  severity: PolicySeverity;
};

export type Workflow = {
  id: string;
  title: string;
  workflowType: WorkflowType;
  sourceType: "text" | "file" | "demo";
  rawContent: string;
  status: WorkflowStatus;
  riskLevel: RiskLevel;
  confidence: number;
  classificationReason?: string;
  extractedData: Record<string, JsonValue>;
  policyMatches: PolicyMatch[];
  recommendedAction: string;
  requiresHumanApproval: boolean;
  estimatedTimeSavedMinutes: number;
  estimatedCostSaved: number;
  owner: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  aiDebug?: {
    classificationRaw?: string;
    extractionRaw?: string;
    policyRaw?: string;
    error?: string;
  };
};

export type Policy = {
  id: string;
  name: string;
  description: string;
  workflowType: WorkflowType | "all";
  ruleText: string;
  severity: PolicySeverity;
  enabled: boolean;
  createdAt: string;
};

export type ActionLog = {
  id: string;
  workflowId: string;
  actionType:
    | "created"
    | "classified"
    | "extracted"
    | "policy_checked"
    | "auto_completed"
    | "approved"
    | "rejected"
    | "exported"
    | "completed"
    | "message_generated"
    | "exception_marked";
  actor: string;
  previousStatus?: WorkflowStatus | string;
  newStatus?: WorkflowStatus | string;
  notes?: string;
  createdAt: string;
};

export type Settings = {
  hourlyRate: number;
  currency: "CAD" | "USD";
  defaultTimeSavedMinutes: {
    invoice_review: number;
    employee_onboarding: number;
    customer_handoff: number;
  };
  demoMode?: boolean;
};

