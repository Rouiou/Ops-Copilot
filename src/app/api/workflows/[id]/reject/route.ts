import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/store/db";
import { statusTransitionAllowed, updateWorkflow } from "@/lib/store/workflows";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const { reason } = (await req.json().catch(() => ({}))) as {
    reason?: string;
  };

  const db = await readDb();
  const wf = db.workflows.find((w) => w.id === id);
  if (!wf) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (wf.status === "rejected") {
    return NextResponse.json({ workflow: wf });
  }
  if (!statusTransitionAllowed(wf.status, "rejected")) {
    return NextResponse.json(
      { error: `Cannot reject from status ${wf.status}` },
      { status: 400 },
    );
  }

  const updated = await updateWorkflow(
    id,
    { status: "rejected" },
    wf.owner,
    {
      actionType: "rejected",
      previousStatus: wf.status,
      newStatus: "rejected",
      notes: reason,
    },
  );
  return NextResponse.json({ workflow: updated });
}

