import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/store/db";
import { generateManagerMessage } from "@/lib/ai";
import { createActionLog, updateWorkflow } from "@/lib/store/workflows";

export async function POST(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const db = await readDb();
  const wf = db.workflows.find((w) => w.id === id);
  if (!wf) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const message = await generateManagerMessage(wf);

  await createActionLog({
    workflowId: id,
    actionType: "message_generated",
    actor: wf.owner,
  });

  // keep updatedAt fresh for UI refresh
  await updateWorkflow(id, {}, wf.owner);

  return NextResponse.json({ message });
}

