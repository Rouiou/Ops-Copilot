import { readDb } from "@/lib/store/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PoliciesClient } from "@/components/policies-client";

export default async function PoliciesPage() {
  const db = await readDb();
  const policies = db.policies;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Policies</h1>
        <p className="max-w-3xl text-sm text-slate-600">
          Enterprise-ready guardrails. Each workflow is checked against policies to surface risk, require approvals, and keep an audit trail.
        </p>
      </div>

      <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-sm">Policy rules</CardTitle>
        </CardHeader>
        <CardContent>
          <PoliciesClient initialPolicies={policies} />
        </CardContent>
      </Card>
    </div>
  );
}

