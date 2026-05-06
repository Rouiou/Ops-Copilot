import { WorkflowType } from "@/lib/types";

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

