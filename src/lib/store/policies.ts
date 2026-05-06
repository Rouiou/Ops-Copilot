import { Policy } from "@/lib/types";
import { updateDb } from "@/lib/store/db";
import { newId } from "@/lib/store/ids";

export async function addPolicy(params: {
  name: string;
  description: string;
  workflowType: Policy["workflowType"];
  ruleText: string;
  severity: Policy["severity"];
  enabled: boolean;
}) {
  const policy: Policy = {
    id: newId("policy"),
    name: params.name,
    description: params.description,
    workflowType: params.workflowType,
    ruleText: params.ruleText,
    severity: params.severity,
    enabled: params.enabled,
    createdAt: new Date().toISOString(),
  };

  await updateDb((db) => ({ ...db, policies: [policy, ...db.policies] }));
  return policy;
}

export async function updatePolicy(policyId: string, patch: Partial<Policy>) {
  let updated: Policy | null = null;
  await updateDb((db) => {
    const idx = db.policies.findIndex((p) => p.id === policyId);
    if (idx === -1) return db;
    const next = { ...db.policies[idx], ...patch };
    const policies = [...db.policies];
    policies[idx] = next;
    updated = next;
    return { ...db, policies };
  });
  return updated;
}

