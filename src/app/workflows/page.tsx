import { readDb } from "@/lib/store/db";
import { WorkflowInboxClient } from "@/components/workflow-inbox-client";

export default async function WorkflowsPage() {
  const db = await readDb();
  const workflows = [...db.workflows].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Workflow Inbox
        </h1>
        <p className="max-w-3xl text-sm text-slate-600">
          A real ops queue: search, filter, review risk, approve when needed, and export results.
        </p>
      </div>

      <WorkflowInboxClient initialWorkflows={workflows} />
    </div>
  );
}

