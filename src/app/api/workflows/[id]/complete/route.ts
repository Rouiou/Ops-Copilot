import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/store/db";
import { statusTransitionAllowed, updateWorkflow } from "@/lib/store/workflows";

export async function POST(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const db = await readDb();
  const wf = db.workflows.find((w) => w.id === id);
  if (!wf) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (wf.status === "completed") {
    return NextResponse.json({ workflow: wf });
  }
  if (!statusTransitionAllowed(wf.status, "completed")) {
    return NextResponse.json(
      { error: `Cannot complete from status ${wf.status}` },
      { status: 400 },
    );
  }

  const updated = await updateWorkflow(
    id,
    { status: "completed", completedAt: new Date().toISOString() },
    wf.owner,
    {
      actionType: "completed",
      previousStatus: wf.status,
      newStatus: "completed",
    },
  );
  return NextResponse.json({ workflow: updated });
}

